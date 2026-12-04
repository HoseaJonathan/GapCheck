import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, pathMessage, useApi } from '../api.js';
import { Bar, LineChart, Loading, Metric, ScoreTrack } from '../components/Bits.jsx';

/*
 * Overview = the old Overview plus the old Progress screen, read as one loop:
 * diagnostic -> skill gaps -> recommended module -> progress -> reassessment.
 *
 * Two endpoints, loaded together: /overview carries the learning activity, path,
 * puzzle and retake; /progress carries the statistics, history, topic and Bloom
 * breakdowns and recent submissions. Every number and threshold shown here comes
 * from one of them; the client only formats.
 *
 * Layout: editorial sections with cards only where grouping helps — the puzzle
 * card in the hero, the two activity panels, the four stat cards and the three
 * analysis panels. The learning path and submissions stay as ruled rows.
 */

// Bloom levels as the verbs the Indonesian copy uses, matching PathOverview.
const BLOOM_ID = {
  remember: 'Mengingat', understand: 'Memahami', apply: 'Menerapkan',
  analyze: 'Menganalisis', evaluate: 'Mengevaluasi', create: 'Mencipta',
};
const LEVEL_LABEL = { new: 'New', beginner: 'Beginner', intermediate: 'Intermediate' };
const NEXT_LEVEL = { new: 'beginner', beginner: 'intermediate' };
const RECENT_INITIAL = 3;

const pct = (ratio) => Math.round(ratio * 100);
const day = (d) => new Date(d).toISOString().slice(0, 10);
const signed = (n) => `${n >= 0 ? '▲' : '▼'} ${Math.abs(n)}`;
const tone = (n) => (n >= 0 ? 'green' : 'amber');

function Head({ n, title, aside }) {
  return (
    <div className="dash-head">
      <span className="label">{n}</span>
      <h2 className="section-title">{title}</h2>
      {aside && <span className="dash-head__aside">{aside}</span>}
    </div>
  );
}

export default function Overview() {
  const { data, loading, error } = useApi(() => Promise.all([api.overview(), api.progress()]), []);
  if (error) return <div className="page"><p>Gagal memuat ringkasan. Muat ulang halaman untuk mencoba lagi.</p></div>;
  if (loading || !data) return <Loading />;

  const [ov, pr] = data;
  const hasScore = pr.weighted_score !== null;
  const hasLevel = ov.effective_level !== null;

  return (
    <div className="page dash">
      {ov.simulated_level && <SimulationBar ov={ov} pr={pr} />}
      {hasScore ? (
        <section className="dash-hero">
          <Summary ov={ov} pr={pr} />
          {ov.puzzle && <Puzzle puzzle={ov.puzzle} />}
        </section>
      ) : (
        <FirstDiagnostic ov={ov} />
      )}

      {hasLevel && <Activity ov={ov} pr={pr} />}
      {hasScore && <Statistics pr={pr} />}
      {hasScore && <Analysis pr={pr} retake={ov.retake} />}
      {hasLevel && <LearningPath ov={ov} />}
      {(hasScore || pr.recent_submissions.length > 0) && <RecentSubmissions rows={pr.recent_submissions} />}
    </div>
  );
}

/*
 * Admin level simulator. Three levels, never mixed:
 *   actual_level    — user.level, from the admin's real sittings
 *   simulated_level — the level picked in the top bar (admin only)
 *   effective_level — what the path, recommendation, gating and Bloom locks follow
 * Score, classification, history, topics, submissions and retake stay real.
 */
function SimulationBar({ ov, pr }) {
  const [busy, setBusy] = useState(false);
  const actual = pr.assessed_level ?? ov.actual_level;
  async function stop() {
    setBusy(true);
    await api.setAdminLevel(null);
    window.location.reload();
  }
  return (
    <div className="sim-bar" role="status">
      <span className="label label--green">SIMULASI: {LEVEL_LABEL[ov.simulated_level].toUpperCase()}</span>
      <span className="sim-bar__text">
        Jalur, rekomendasi dan kunci dipratinjau. Skor dan riwayat tetap asli
        {actual ? <> ({LEVEL_LABEL[actual]})</> : ''}.
      </span>
      <button type="button" className="btn--link label" onClick={stop} disabled={busy}>AKHIRI SIMULASI</button>
    </div>
  );
}

/* ---- empty state: nothing measured yet, so nothing is charted ---- */

const LOOP = [
  ['Diagnostik', 'Soal Easy, Medium, Hard menentukan skor dan level awal.'],
  ['Celah terdeteksi', 'Akurasi per topik dan Bloom menunjukkan bagian yang lemah.'],
  ['Belajar', 'Jalur dimulai dari topik terlemah yang sudah terbuka.'],
  ['Asesmen ulang', 'Checkpoint mengukur apakah celahnya sudah tertutup.'],
];

function FirstDiagnostic({ ov }) {
  const { retake } = ov;
  return (
    <section className="dash-section">
      <div className="label label--green">BELUM ADA DIAGNOSTIK</div>
      <h1 style={{ marginTop: 'var(--space-2)' }}>{ov.headline}</h1>
      <p style={{ marginTop: 'var(--space-3)' }}>
        Skor, level, akurasi topik dan submission muncul setelah diagnostik pertama selesai.
      </p>
      <ol className="loop">
        {LOOP.map(([title, text], i) => (
          <li key={title}>
            <span className="label">{String(i + 1).padStart(2, '0')}</span>
            <div className="loop__title">{title}</div>
            <div className="loop__text">{text}</div>
          </li>
        ))}
      </ol>
      {retake?.allowed ? (
        <Link className="btn btn--lg" to="/assessment">Mulai Diagnostik</Link>
      ) : (
        <>
          <button className="btn btn--lg" disabled>Mulai Diagnostik</button>
          {retake?.reason && <p className="muted" style={{ marginTop: 'var(--space-2)' }}>{retake.reason}</p>}
        </>
      )}
    </section>
  );
}

/* ---- 01 hero: skill summary ---- */

/*
 * assessed_level is what the latest sitting scored: weighted_score, the headline
 * and points_to_next_level all belong to it, and the simulator never moves it.
 */
function Summary({ ov, pr }) {
  const assessed = pr.assessed_level;
  const next = NEXT_LEVEL[assessed];
  const latest = pr.latest_session;
  return (
    <div className="dash-summary">
      <div className="dash-summary__top">
        <span className="label">01 · LEVEL DIAGNOSTIK</span>
        {pr.simulated_level && (
          <span className="badge badge--green">SIMULASI: {LEVEL_LABEL[pr.simulated_level].toUpperCase()}</span>
        )}
      </div>

      <div className="dash-level">
        <h1 className="dash-level__name">{LEVEL_LABEL[assessed]}</h1>
        <Metric value={pr.weighted_score} unit="%" />
      </div>
      <p className="dash-level__lead">
        {ov.headline}
        {next && <span className="mono faint nowrap"> · ambang {pr.band[next]}%</span>}
      </p>

      <ScoreTrack score={pr.weighted_score} band={pr.band} />

      <div className="dash-summary__meta">
        <span className="label">
          {latest.label} · {day(latest.taken_at)}
          {latest.answered_count !== null && <> · {latest.answered_count}/{latest.question_count} DIJAWAB</>}
        </span>
        <Retake retake={ov.retake} />
      </div>

      {latest.answered_count === 0 && (
        <div className="callout" style={{ marginTop: 'var(--space-4)', marginBottom: 0 }}>
          Tidak ada jawaban terkirim di sesi ini, jadi <span className="mono">0%</span> belum mengukur kemampuanmu.
        </div>
      )}
    </div>
  );
}

function Retake({ retake }) {
  if (!retake) return null;
  const label = retake.kind === 'diagnostic' ? 'Mulai diagnostik' : 'Asesmen ulang';
  if (retake.allowed) return <Link className="btn btn--ghost btn--sm" to="/assessment">{label} →</Link>;
  return <span className="dash-retake-note" title={retake.reason ?? undefined}>{retake.reason ?? `${label} belum terbuka`}</span>;
}

/* ---- hero card: daily puzzle ---- */

const WEEKDAY = ['S', 'S', 'R', 'K', 'J', 'S', 'M']; // Senin .. Minggu
const WEEKDAY_FULL = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/*
 * week_strip is the last seven days, oldest first, ending on the puzzle's date
 * (seven true values sit beside a seven-day streak). Shown as the calendar week
 * Monday to Sunday that holds that date: days up to it read from the strip, days
 * after it are upcoming. Nothing beyond the strip is assumed.
 */
function weekDays(puzzle) {
  const today = (new Date(`${puzzle.date}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  return WEEKDAY.map((letter, i) => {
    if (i > today) return { letter, name: WEEKDAY_FULL[i], state: 'upcoming' };
    const done = puzzle.week_strip[puzzle.week_strip.length - 1 - (today - i)];
    return { letter, name: WEEKDAY_FULL[i], state: i === today ? (done ? 'today-done' : 'today') : done ? 'done' : 'missed' };
  });
}
const DAY_STATE = { done: 'selesai', missed: 'terlewat', today: 'hari ini, belum', 'today-done': 'hari ini, selesai', upcoming: 'belum tiba' };

function Puzzle({ puzzle }) {
  const days = weekDays(puzzle);
  return (
    <aside className="puzzle-card" aria-label="Daily puzzle">
      <div className="puzzle-card__top">
        <span className="label">DAILY PUZZLE</span>
        <span className="label puzzle-card__bonus">+{puzzle.bonus_points} BONUS</span>
      </div>
      <div className="puzzle-card__topic">{puzzle.topic}</div>
      <div className="puzzle-card__streak mono">
        <span className="puzzle-card__streak-n">{puzzle.streak_days}</span> hari streak
        {puzzle.solved && <span className="label puzzle-card__done"> · SELESAI HARI INI</span>}
      </div>
      <ol className="week week--labelled" aria-label={`Minggu ini, sampai ${puzzle.date}`}>
        {days.map((d) => (
          <li key={d.name} className={`week__cell is-${d.state}`} title={`${d.name}: ${DAY_STATE[d.state]}`}>
            <span className="week__day" aria-hidden="true" />
            <span className="week__letter mono" aria-hidden="true">{d.letter}</span>
            <span className="sr-only">{d.name}: {DAY_STATE[d.state]}</span>
          </li>
        ))}
      </ol>
      <Link className="btn puzzle-card__btn" to="/puzzle">{puzzle.solved ? 'Lihat Puzzle' : 'Kerjakan Puzzle'}</Link>
    </aside>
  );
}

/* ---- 02 learning activity ---- */

function Activity({ ov, pr }) {
  const weakest = pr.topic_accuracy.filter((t) => t.status !== 'unanswered').at(-1)?.topic;
  const next = ov.next_up?.module;
  return (
    <section className="dash-section">
      <Head n="02" title="Aktivitas belajar" />
      <div className="dash-grid-2">
        <div className="panel">
          <div className="panel__head">
            <span className="label">MODUL BERIKUTNYA</span>
            {ov.simulated_level && <span className="badge badge--green">PRATINJAU {LEVEL_LABEL[ov.simulated_level].toUpperCase()}</span>}
          </div>
          {next ? (
            <>
              <h3 className="dash-next__title">{next.title}</h3>
              <p className="panel__text">{ov.next_up.reason}</p>
              <div className="dash-meta">
                {next.topic && <span className={`badge${next.topic === weakest ? ' badge--amber' : ''}`}>{next.topic}</span>}
                <span className="badge">BLOOM: {(BLOOM_ID[next.bloom_level] ?? next.bloom_level).toUpperCase()}</span>
                <span className="badge">{next.estimated_minutes} MENIT</span>
              </div>
              <Link className="btn" to={`/modules/${next._id}`}>Buka modul</Link>
            </>
          ) : (
            // Has a level but nothing to open: sending them back to the diagnostic would loop.
            <p className="panel__text">{pathMessage(ov)}</p>
          )}
        </div>

        <div className="panel">
          <div className="panel__head">
            <span className="label">SEDANG DIKERJAKAN</span>
            <span className="mono faint" style={{ fontSize: 'var(--text-sm)' }}>{ov.in_progress.length}</span>
          </div>
          {ov.in_progress.length === 0 ? (
            <p className="muted panel__text">Belum ada modul yang sedang dikerjakan.</p>
          ) : (
            <div className="stack" style={{ gap: 'var(--space-3)' }}>
              {ov.in_progress.map((m) => (
                <Link key={m._id} to={`/modules/${m._id}`} className="dash-resume">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="dash-resume__title">{m.title}</span>
                    <span className="mono faint" style={{ fontSize: 'var(--text-sm)' }}>{m.progress_percent}%</span>
                  </div>
                  <Bar value={m.progress_percent} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---- 03 learning statistics ---- */

function Stat({ label, children, caption, badge }) {
  return (
    <div className="stat">
      <div className="stat__head">
        <span className="label">{label}</span>
        {badge}
      </div>
      <div className="stat__value">{children}</div>
      {caption && <div className="stat__caption">{caption}</div>}
    </div>
  );
}

function Statistics({ pr }) {
  const previous = pr.sessions.at(-2);
  const next = NEXT_LEVEL[pr.assessed_level];
  return (
    <section className="dash-section">
      <Head n="03" title="Statistik belajar" />
      <div className="stats">
        <Stat label="WEIGHTED SCORE"
          caption={pr.delta_since_previous === null ? 'Satu sesi dinilai' : (
            <span className="mono">
              <span className={tone(pr.delta_since_previous)}>{signed(pr.delta_since_previous)}</span> sejak {previous.label}
              {pr.sessions.length > 2 && (
                <><br /><span className={tone(pr.delta_since_first)}>{signed(pr.delta_since_first)}</span> sejak {pr.sessions[0].label}</>
              )}
            </span>
          )}>
          <Metric value={pr.weighted_score} unit="%" />
        </Stat>
        <Stat label="CURRENT LEVEL"
          badge={pr.simulated_level && <span className="badge badge--green">SIM: {LEVEL_LABEL[pr.simulated_level].toUpperCase()}</span>}
          caption={next ? `${pr.points_to_next_level} poin ke ${LEVEL_LABEL[next]}` : 'Level tertinggi'}>
          <span className="metric">{LEVEL_LABEL[pr.assessed_level]}</span>
        </Stat>
        <Stat label="MODULES COMPLETED"
          caption={`Jalur ${LEVEL_LABEL[pr.effective_level]}${pr.simulated_level ? ' (simulasi)' : ''}${
            pr.modules_completed_other ? ` · +${pr.modules_completed_other} jalur lain` : ''}`}>
          <Metric value={pr.modules_completed} unit={`/ ${pr.modules_total}`} />
        </Stat>
        <Stat label="ACCEPTANCE RATE" caption="Submission Accepted">
          <Metric value={pct(pr.acceptance_rate)} unit="%" />
        </Stat>
      </div>
    </section>
  );
}

/* ---- 04 skill analysis ---- */

function Analysis({ pr, retake }) {
  const only = pr.sessions.length === 1 ? pr.sessions[0] : null;
  const olderBreakdown = pr.breakdown_session_id && String(pr.breakdown_session_id) !== String(pr.latest_session._id);
  const breakdownLabel = pr.sessions.find((s) => String(s._id) === String(pr.breakdown_session_id))?.label;
  return (
    <section className="dash-section">
      <Head n="04" title="Analisis skill"
            aside={olderBreakdown && breakdownLabel && <>Topik & Bloom dari {breakdownLabel}</>} />

      <div className="panel dash-history">
        <div>
          <div className="panel__head">
            <span className="label">A · SKOR DARI WAKTU KE WAKTU</span>
            <span className="label">- - - INTERMEDIATE {pr.intermediate_threshold}</span>
          </div>
          {only ? (
            // One sitting has nothing to compare against; a one-point line would only look like a trend.
            <div className="dash-history__empty">
              <div className="label">BUTUH SESI KEDUA</div>
              <p style={{ margin: 'var(--space-2) 0' }}>
                Baru satu sesi: <span className="mono">{only.percentage}%</span> pada{' '}
                <span className="mono">{day(only.taken_at)}</span>. Grafik muncul setelah sesi berikutnya.
              </p>
              <p className="muted" style={{ fontSize: 'var(--text-sm)', margin: 0 }}>
                {retake?.allowed
                  ? <Link to="/assessment">Kerjakan asesmen ulang →</Link>
                  : retake?.reason ?? 'Asesmen ulang belum terbuka.'}
              </p>
            </div>
          ) : (
            <LineChart points={pr.sessions} threshold={pr.intermediate_threshold} />
          )}
        </div>
        <table className="data dash-sessions">
          <thead><tr><th>Sesi</th><th>Tanggal</th><th>Skor</th><th>Δ</th></tr></thead>
          <tbody>
            {pr.sessions.map((s) => (
              <tr key={s._id}>
                <td>{s.label}</td>
                <td className="num faint">{day(s.taken_at)}</td>
                <td className="num">{s.percentage}</td>
                <td className={`num ${s.delta_from_previous === null ? 'faint' : tone(s.delta_from_previous)}`}>
                  {s.delta_from_previous === null ? '—' : signed(s.delta_from_previous)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(pr.topic_accuracy.length > 0 || pr.bloom_levels.length > 0) && (
        <div className="dash-grid-2 dash-breakdown" style={{ marginTop: 'var(--space-4)' }}>
          {pr.topic_accuracy.length > 0 && <Topics topics={pr.topic_accuracy} gap={pr.topic_gap_threshold} />}
          {pr.bloom_levels.length > 0 && <Bloom levels={pr.bloom_levels} simulated={pr.simulated_level} />}
        </div>
      )}
    </section>
  );
}

/*
 * Server order: strongest first, weakest last. A topic whose questions were all
 * left unanswered scored 0 without being measured, so it is listed apart in grey
 * instead of as an amber 0%. 'limited' keeps its figure but says it rests on one answer.
 */
function Topics({ topics, gap }) {
  const answered = topics.filter((t) => t.status !== 'unanswered');
  const unanswered = topics.filter((t) => t.status === 'unanswered');
  const weakest = answered.at(-1);
  const callout = topics.find((t) => t.callout)?.callout;
  return (
    <div className="panel">
      <div className="panel__head">
        <span className="label">B · AKURASI PER TOPIK</span>
        <span className="label">CELAH &lt; {pct(gap)}%</span>
      </div>
      {answered.length === 0 && (
        <p className="muted panel__text">Belum ada topik yang bisa dinilai: tidak ada soal yang dijawab.</p>
      )}
      <div className="stack" style={{ gap: 'var(--space-3)' }}>
        {answered.map((t) => {
          const isGap = t.accuracy < gap;
          return (
            <div key={t.topic}>
              <div className="dash-topic">
                <span className="mono dash-topic__name">
                  {t.topic}
                  {t === weakest && isGap && <span className="badge badge--amber">TERLEMAH</span>}
                  {t.status === 'limited' && <span className="badge">DATA TERBATAS</span>}
                </span>
                <span className="mono dash-topic__figure">
                  <span className="faint">{t.answered_count}/{t.question_count} · </span>
                  <span className={isGap ? 'amber' : ''}>{pct(t.accuracy)}%</span>
                </span>
              </div>
              <Bar value={t.accuracy * 100} tone={isGap ? 'amber' : 'green'} />
            </div>
          );
        })}
        {unanswered.map((t) => (
          <div key={t.topic}>
            <div className="dash-topic">
              <span className="mono dash-topic__name locked">{t.topic}</span>
              <span className="mono dash-topic__figure locked">0/{t.question_count} · belum dinilai</span>
            </div>
            <Bar value={0} tone="locked" />
          </div>
        ))}
      </div>
      {callout && (
        <div className="callout" style={{ marginTop: 'var(--space-4)', marginBottom: 0 }}>
          {callout.text}{' '}
          <Link to={`/modules/${callout.module_id}`}>Buka modulnya →</Link>
        </div>
      )}
    </div>
  );
}

/** States come straight from the server fields: locked, question_count, answered_count, accuracy. */
function bloomState(b) {
  if (b.locked) return 'locked';
  if (b.question_count === 0) return 'untested';
  if (b.answered_count === 0) return 'unanswered';
  return b.accuracy > 0 ? 'ok' : 'zero';
}
const BLOOM_NOTE = { locked: 'TERKUNCI', untested: 'TIDAK DIUJI', unanswered: 'TIDAK DIJAWAB' };

function Bloom({ levels, simulated }) {
  const lockHint = levels.find((b) => b.locked)?.unlock_hint;
  return (
    <div className="panel">
      <div className="panel__head">
        <span className="label">C · LEVEL KOGNITIF (BLOOM)</span>
      </div>
      <div className="bloom">
        {levels.map((b) => {
          const state = bloomState(b);
          return (
            <div key={b.level} className={`bloom__col is-${state}`}>
              <span className="bloom__value mono">
                {state === 'ok' || state === 'zero' ? `${pct(b.accuracy)}%` : '—'}
              </span>
              <div className="bloom__track">
                {state === 'ok' && <div className="bloom__fill" style={{ height: `${Math.max(b.accuracy * 100, 3)}%` }} />}
              </div>
              <span className="bloom__name">{BLOOM_ID[b.level]}</span>
              <span className="label bloom__en">{BLOOM_NOTE[state] ?? b.level}</span>
            </div>
          );
        })}
      </div>
      <ul className="bloom-legend" aria-label="Keterangan">
        <li><span className="bloom-key is-ok" />akurasi</li>
        <li><span className="bloom-key is-zero" />0%</li>
        <li><span className="bloom-key is-untested" />belum dinilai</li>
        <li><span className="bloom-key is-locked" />terkunci</li>
      </ul>
      {(lockHint || simulated) && (
        <p className="muted panel__note">
          {lockHint && <>Mengevaluasi &amp; Mencipta: <span className="mono">{lockHint}</span>. </>}
          {simulated && <>Kunci mengikuti simulasi {LEVEL_LABEL[simulated]}.</>}
        </p>
      )}
    </div>
  );
}

/* ---- 05 learning path ---- */

function LearningPath({ ov }) {
  const total = ov.path_steps.reduce((a, s) => a + s.module_count, 0);
  const done = ov.path_steps.reduce((a, s) => a + s.completed_count, 0);
  return (
    <section className="dash-section">
      <Head n="05" title={`Jalur belajar ${LEVEL_LABEL[ov.effective_level]}${ov.simulated_level ? ' · simulasi' : ''}`}
            aside={<><span className="mono">{done}/{total} selesai</span> · <Link to={`/paths/${ov.effective_level}`}>Lihat semua modul →</Link></>} />
      <div className="dash-steps">
        {ov.path_steps.map((s, i) => {
          const complete = s.module_count > 0 && s.completed_count === s.module_count;
          const open = Math.max(0, s.module_count - s.completed_count - s.locked_count);
          return (
            <div key={s.title} className="dash-step">
              <span className="mono faint">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <div style={{ fontWeight: 500 }}>{s.title}</div>
                <div className="muted" style={{ fontSize: 'var(--text-sm)' }}>{s.reason}</div>
              </div>
              <div className="dash-step__count">
                <div className="dash-step__nums mono">
                  <span className={complete ? 'green' : ''}>{s.completed_count}/{s.module_count} selesai</span>
                  {open > 0 && <span className="faint">{open} terbuka</span>}
                  {s.locked_count > 0 && <span className="locked">{s.locked_count} terkunci</span>}
                </div>
                {s.module_count > 0 && <Bar value={(s.completed_count / s.module_count) * 100} />}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---- 06 recent submissions ---- */

function RecentSubmissions({ rows }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, RECENT_INITIAL);
  return (
    <section className="dash-section">
      <Head n="06" title="Submission terakhir"
            aside={rows.length > 0 && <span className="mono">{shown.length} / {rows.length}</span>} />
      {rows.length === 0 ? (
        <p className="muted">Belum ada submission.</p>
      ) : (
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>Question</th><th>Difficulty</th><th>Verdict</th>
              <th>Runtime</th><th>Memory</th><th>Points</th><th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s._id}>
                <td>{s.question_title ?? <span className="muted">Soal dihapus</span>}</td>
                <td className="num faint">{s.difficulty ?? '—'}</td>
                <td className={`num ${s.verdict === 'Accepted' ? 'green' : 'amber'}`}>{s.verdict}</td>
                <td className="num">{s.runtime_ms == null ? '—' : `${(s.runtime_ms / 1000).toFixed(2)} s`}</td>
                <td className="num faint">{s.memory_kb == null ? '—' : `${(s.memory_kb / 1024).toFixed(1)} MB`}</td>
                <td className="num">{s.points_earned ?? '—'}</td>
                <td className="num faint">{day(s.submitted_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
      {rows.length > RECENT_INITIAL && (
        <button className="btn btn--ghost btn--sm" style={{ marginTop: 'var(--space-3)' }} onClick={() => setAll(!all)}>
          {all ? 'Tampilkan lebih sedikit' : `Tampilkan semua ${rows.length}`}
        </button>
      )}
    </section>
  );
}
