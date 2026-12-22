import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, pathMessage, useApi } from '../api.js';
import { Bar, LineChart, Loading, Metric, ScoreTrack } from '../components/Bits.jsx';
import { useI18n } from '../i18n/index.jsx';

/*
 * Overview = the old Overview plus the old Progress screen, read as one loop:
 * diagnostic -> skill gaps -> recommended module -> progress -> final exam.
 *
 * Two endpoints, loaded together: /overview carries the learning activity, path,
 * puzzle and retake; /progress carries the statistics, history, topic
 * breakdown and recent submissions. (The Bloom breakdown is still sent but no longer shown.) Every number and threshold shown here comes
 * from one of them; the client only formats.
 *
 * Layout: editorial sections with cards only where grouping helps — the puzzle
 * card in the hero, the two activity panels, the four stat cards and the three
 * analysis panels. The learning path and submissions stay as ruled rows.
 */

const LEVEL_LABEL = { new: 'New', beginner: 'Beginner', intermediate: 'Intermediate' };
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
  const { t } = useI18n();
  const { data, loading, error } = useApi(() => Promise.all([api.overview(), api.progress()]), []);
  if (error) return <div className="page"><p>{t('ov.loadError')}</p></div>;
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
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const actual = ov.actual_level;
  async function stop() {
    setBusy(true);
    await api.setAdminLevel(null);
    window.location.reload();
  }
  return (
    <div className="sim-bar" role="status">
      <span className="label label--green">{t('ov.sim.label', { level: LEVEL_LABEL[ov.simulated_level].toUpperCase() })}</span>
      <span className="sim-bar__text">
        {t('ov.sim.text')}
        {actual ? <> ({LEVEL_LABEL[actual]})</> : ''}.
      </span>
      <button type="button" className="btn--link label" onClick={stop} disabled={busy}>{t('ov.sim.end')}</button>
    </div>
  );
}

/* ---- empty state: nothing measured yet, so nothing is charted ---- */

const LOOP = ['diagnostic', 'gaps', 'learn', 'retake'];

function FirstDiagnostic({ ov }) {
  const { t } = useI18n();
  const { retake } = ov;
  return (
    <section className="dash-section">
      <div className="label label--green">{t('ov.first.label')}</div>
      <h1 style={{ marginTop: 'var(--space-2)' }}>{ov.headline}</h1>
      <p style={{ marginTop: 'var(--space-3)' }}>
        {t('ov.first.text')}
      </p>
      <ol className="loop">
        {LOOP.map((key, i) => (
          <li key={key}>
            <span className="label">{String(i + 1).padStart(2, '0')}</span>
            <div className="loop__title">{t(`ov.loop.${key}.title`)}</div>
            <div className="loop__text">{t(`ov.loop.${key}.text`)}</div>
          </li>
        ))}
      </ol>
      {retake?.allowed ? (
        <Link className="btn btn--lg" to="/assessment">{t('ov.startDiagnostic')}</Link>
      ) : (
        <>
          <button className="btn btn--lg" disabled>{t('ov.startDiagnostic')}</button>
          {retake?.reason && <p className="muted" style={{ marginTop: 'var(--space-2)' }}>{retake.reason}</p>}
        </>
      )}
    </section>
  );
}

/* ---- 01 hero: skill summary ---- */

/*
 * The level shown is the learner's own (a passed exam raises it); weighted_score
 * stays the diagnostic's, so the two are labelled apart. The headline says where
 * the final exam stands. The simulator moves neither.
 */
function Summary({ ov, pr }) {
  const { t } = useI18n();
  const latest = pr.latest_session;
  return (
    <div className="dash-summary">
      <div className="dash-summary__top">
        <span className="label">{t('ov.summary.label')}</span>
        {pr.simulated_level && (
          <span className="badge badge--green">{t('ov.sim.label', { level: LEVEL_LABEL[pr.simulated_level].toUpperCase() })}</span>
        )}
      </div>

      <div className="dash-level">
        <h1 className="dash-level__name">{LEVEL_LABEL[pr.actual_level]}</h1>
        <Metric value={pr.weighted_score} unit="%" />
        <span className="label">{t('ov.summary.score')}</span>
      </div>
      <p className="dash-level__lead">{ov.headline}</p>

      <ScoreTrack score={pr.weighted_score} band={pr.band} />

      <div className="dash-summary__meta">
        <span className="label">
          {latest.label} · {day(latest.taken_at)}
          {latest.answered_count !== null && <> · {t('ov.summary.answered', { a: latest.answered_count, q: latest.question_count })}</>}
        </span>
        <Retake retake={ov.retake} />
      </div>

      {latest.answered_count === 0 && (
        <div className="callout" style={{ marginTop: 'var(--space-4)', marginBottom: 0 }}>
          {t('ov.summary.noAnswers', { zero: '0%' })}
        </div>
      )}
    </div>
  );
}

function Retake({ retake }) {
  const { t } = useI18n();
  if (!retake) return null;
  const label = retake.kind === 'diagnostic' ? t('ov.startDiagnosticLower') : t('ov.retake');
  if (retake.allowed) return <Link className="btn btn--ghost btn--sm" to="/assessment">{label} →</Link>;
  return <span className="dash-retake-note" title={retake.reason ?? undefined}>{retake.reason ?? t('ov.notOpen', { label })}</span>;
}

/* ---- hero card: daily puzzle ---- */

const WEEK_IDX = [0, 1, 2, 3, 4, 5, 6]; // Monday .. Sunday

/*
 * week_strip is the last seven days, oldest first, ending on the puzzle's date
 * (seven true values sit beside a seven-day streak). Shown as the calendar week
 * Monday to Sunday that holds that date: days up to it read from the strip, days
 * after it are upcoming. Nothing beyond the strip is assumed.
 */
function weekDays(puzzle, t) {
  const today = (new Date(`${puzzle.date}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  return WEEK_IDX.map((i) => {
    const letter = t(`week.letter.${i}`);
    const name = t(`week.day.${i}`);
    if (i > today) return { letter, name, state: 'upcoming' };
    const done = puzzle.week_strip[puzzle.week_strip.length - 1 - (today - i)];
    return { letter, name, state: i === today ? (done ? 'today-done' : 'today') : done ? 'done' : 'missed' };
  });
}

function Puzzle({ puzzle }) {
  const { t } = useI18n();
  const days = weekDays(puzzle, t);
  const dayState = (d) => t(`week.state.${d.state}`);
  return (
    <aside className="puzzle-card" aria-label={t('ov.puzzle.title')}>
      <div className="puzzle-card__top">
        <span className="label">{t('ov.puzzle.title').toUpperCase()}</span>
        <span className="label puzzle-card__bonus">{t('ov.puzzle.bonus', { n: puzzle.bonus_points })}</span>
      </div>
      <div className="puzzle-card__topic">{puzzle.topic}</div>
      <div className="puzzle-card__streak mono">
        <span className="puzzle-card__streak-n">{puzzle.streak_days}</span> {t('ov.puzzle.streakDays')}
        {puzzle.solved && <span className="label puzzle-card__done"> · {t('ov.puzzle.doneToday')}</span>}
      </div>
      <ol className="week week--labelled" aria-label={t('ov.puzzle.weekAria', { date: puzzle.date })}>
        {days.map((d) => (
          <li key={d.name} className={`week__cell is-${d.state}`} title={`${d.name}: ${dayState(d)}`}>
            <span className="week__day" aria-hidden="true" />
            <span className="week__letter mono" aria-hidden="true">{d.letter}</span>
            <span className="sr-only">{d.name}: {dayState(d)}</span>
          </li>
        ))}
      </ol>
      <Link className="btn puzzle-card__btn" to="/puzzle">{puzzle.solved ? t('ov.puzzle.view') : t('ov.puzzle.solve')}</Link>
    </aside>
  );
}

/* ---- 02 learning activity ---- */

function Activity({ ov, pr }) {
  const { t, tcText } = useI18n();
  const weakest = pr.topic_accuracy.filter((t) => t.status !== 'unanswered').at(-1)?.topic;
  const next = ov.next_up?.module;
  return (
    <section className="dash-section">
      <Head n="02" title={t('ov.activity.title')} />
      <div className="dash-grid-2">
        <div className="panel">
          <div className="panel__head">
            <span className="label">{t('ov.activity.next')}</span>
            {ov.simulated_level && <span className="badge badge--green">{t('ov.activity.preview', { level: LEVEL_LABEL[ov.simulated_level].toUpperCase() })}</span>}
          </div>
          {next ? (
            <>
              <h3 className="dash-next__title">{next.title}</h3>
              <p className="panel__text">{ov.next_up.reason}</p>
              <div className="dash-meta">
                {next.topic && <span className={`badge${next.topic === weakest ? ' badge--amber' : ''}`}>{next.topic}</span>}
                <span className="badge">{t('ov.activity.minutes', { n: next.estimated_minutes })}</span>
              </div>
              <Link className="btn" to={`/modules/${next._id}`}>{t('ov.activity.open')}</Link>
            </>
          ) : (
            // Has a level but nothing to open: sending them back to the diagnostic would loop.
            <p className="panel__text">{tcText(pathMessage(ov))}</p>
          )}
        </div>

        <div className="panel">
          <div className="panel__head">
            <span className="label">{t('ov.activity.inProgress')}</span>
            <span className="mono faint" style={{ fontSize: 'var(--text-sm)' }}>{ov.in_progress.length}</span>
          </div>
          {ov.in_progress.length === 0 ? (
            <p className="muted panel__text">{t('ov.activity.none')}</p>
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

/** Where the final exam of this level stands, in one line. */
function ExamCaption({ exam }) {
  const { t } = useI18n();
  return t(`ov.exam.${exam.state}`, { n: exam.modules_left });
}

function Statistics({ pr }) {
  const { t } = useI18n();
  const previous = pr.sessions.at(-2);
  // While an admin simulates another level, its exam says nothing about the real one.
  return (
    <section className="dash-section">
      <Head n="03" title={t('ov.stats.title')} />
      <div className="stats">
        <Stat label={t('ov.stats.weighted')}
          caption={pr.delta_since_previous === null ? t('ov.stats.oneSession') : (
            <span className="mono">
              <span className={tone(pr.delta_since_previous)}>{signed(pr.delta_since_previous)}</span> {t('ov.stats.since', { label: previous.label })}
              {pr.sessions.length > 2 && (
                <><br /><span className={tone(pr.delta_since_first)}>{signed(pr.delta_since_first)}</span> {t('ov.stats.since', { label: pr.sessions[0].label })}</>
              )}
            </span>
          )}>
          <Metric value={pr.weighted_score} unit="%" />
        </Stat>
        <Stat label={t('ov.stats.level')}
          badge={pr.simulated_level && <span className="badge badge--green">{t('ov.stats.sim', { level: LEVEL_LABEL[pr.simulated_level].toUpperCase() })}</span>}
          caption={pr.exam?.level === pr.actual_level && <ExamCaption exam={pr.exam} />}>
          <span className="metric">{LEVEL_LABEL[pr.actual_level]}</span>
        </Stat>
        <Stat label={t('ov.stats.modules')}
          caption={`${t('ov.stats.path', { level: LEVEL_LABEL[pr.effective_level] })}${pr.simulated_level ? ` ${t('ov.stats.simSuffix')}` : ''}${
            pr.modules_completed_other ? ` · ${t('ov.stats.otherPaths', { n: pr.modules_completed_other })}` : ''}`}>
          <Metric value={pr.modules_completed} unit={`/ ${pr.modules_total}`} />
        </Stat>
        <Stat label={t('ov.stats.acceptance')} caption={t('ov.stats.accepted')}>
          <Metric value={pct(pr.acceptance_rate)} unit="%" />
        </Stat>
      </div>
    </section>
  );
}

/* ---- 04 skill analysis ---- */

/*
 * Two panels side by side: accuracy by topic (the main read, so it gets the wider
 * column) and the score history. They stack on narrow screens.
 */
function Analysis({ pr, retake }) {
  const { t } = useI18n();
  const only = pr.sessions.length === 1 ? pr.sessions[0] : null;
  const olderBreakdown = pr.breakdown_session_id && String(pr.breakdown_session_id) !== String(pr.latest_session._id);
  const breakdownLabel = pr.sessions.find((s) => String(s._id) === String(pr.breakdown_session_id))?.label;
  const hasTopics = pr.topic_accuracy.length > 0;
  return (
    <section className="dash-section">
      <Head n="04" title={t('ov.analysis.title')}
            aside={olderBreakdown && hasTopics && breakdownLabel && <>{t('ov.analysis.topicsFrom', { label: breakdownLabel })}</>} />

      <div className={`dash-analysis${hasTopics ? '' : ' dash-analysis--solo'}`}>
        {hasTopics && <Topics topics={pr.topic_accuracy} gap={pr.topic_gap_threshold} />}

        <div className="panel dash-history">
          <div className="panel__head">
            <span className="label">{t('ov.analysis.scoreTitle')}</span>
            <span className="label">- - - INTERMEDIATE {pr.intermediate_threshold}</span>
          </div>
          {only ? (
            // One sitting has nothing to compare against; a one-point line would only look like a trend.
            <div className="dash-history__empty">
              <div className="label">{t('ov.analysis.needSecond')}</div>
              <p style={{ margin: 'var(--space-2) 0' }}>
                {t('ov.analysis.oneSession', { score: `${only.percentage}%`, date: day(only.taken_at) })}
              </p>
              <p className="muted" style={{ fontSize: 'var(--text-sm)', margin: 0 }}>
                {retake?.allowed
                  ? <Link to="/assessment">{t('ov.analysis.doRetake')}</Link>
                  : retake?.reason ?? t('ov.analysis.retakeLocked')}
              </p>
            </div>
          ) : (
            <LineChart points={pr.sessions} threshold={pr.intermediate_threshold} />
          )}
          <table className="data dash-sessions">
            <thead><tr><th>{t('ov.analysis.session')}</th><th>{t('ov.analysis.date')}</th><th>{t('ov.analysis.score')}</th><th>Δ</th></tr></thead>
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
          {pr.exam_attempts.length > 0 && <ExamAttempts attempts={pr.exam_attempts} />}
        </div>
      </div>
    </section>
  );
}

/** Exam scores are a different measure from the diagnostic, so they are listed, not charted. */
function ExamAttempts({ attempts }) {
  const { t } = useI18n();
  return (
    <>
      <div className="label" style={{ marginTop: 'var(--space-4)' }}>{t('ov.exams.title')}</div>
      <table className="data dash-sessions">
        <thead><tr><th>{t('ov.exams.level')}</th><th>{t('ov.analysis.date')}</th><th>{t('ov.analysis.score')}</th><th>{t('ov.exams.result')}</th></tr></thead>
        <tbody>
          {attempts.map((a) => (
            <tr key={a._id}>
              <td><Link to={`/exam/${a._id}`}>{LEVEL_LABEL[a.exam_level]}</Link></td>
              <td className="num faint">{day(a.taken_at)}</td>
              <td className="num">{a.percentage}</td>
              <td className={a.passed ? 'green' : 'amber'}>{t(a.passed ? 'ov.exams.passed' : 'ov.exams.failed')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/*
 * Server order: strongest first, weakest last. A topic whose questions were all
 * left unanswered scored 0 without being measured, so it is listed apart in grey
 * instead of as an amber 0%. 'limited' keeps its figure but says it rests on one answer.
 */
function Topics({ topics, gap }) {
  const { t: tr } = useI18n();
  const answered = topics.filter((t) => t.status !== 'unanswered');
  const unanswered = topics.filter((t) => t.status === 'unanswered');
  const weakest = answered.at(-1);
  const callout = topics.find((t) => t.callout)?.callout;
  return (
    <div className="panel">
      <div className="panel__head">
        <span className="label">{tr('ov.topics.title')}</span>
        <span className="label">{tr('ov.topics.gap', { n: pct(gap) })}</span>
      </div>
      {answered.length === 0 && (
        <p className="muted panel__text">{tr('ov.topics.empty')}</p>
      )}
      <div className="stack" style={{ gap: 'var(--space-3)' }}>
        {answered.map((t) => {
          const isGap = t.accuracy < gap;
          return (
            <div key={t.topic}>
              <div className="dash-topic">
                <span className="mono dash-topic__name">
                  {t.topic}
                  {t === weakest && isGap && <span className="badge badge--amber">{tr('ov.topics.weakest')}</span>}
                  {t.status === 'limited' && <span className="badge">{tr('ov.topics.limited')}</span>}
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
              <span className="mono dash-topic__figure locked">{tr('ov.topics.unmeasured', { q: t.question_count })}</span>
            </div>
            <Bar value={0} tone="locked" />
          </div>
        ))}
      </div>
      {callout && (
        <div className="callout" style={{ marginTop: 'var(--space-4)', marginBottom: 0 }}>
          {callout.text}{' '}
          <Link to={`/modules/${callout.module_id}`}>{tr('ov.topics.openModule')}</Link>
        </div>
      )}
    </div>
  );
}

/* ---- 05 learning path ---- */

function LearningPath({ ov }) {
  const { t } = useI18n();
  const total = ov.path_steps.reduce((a, s) => a + s.module_count, 0);
  const done = ov.path_steps.reduce((a, s) => a + s.completed_count, 0);
  return (
    <section className="dash-section">
      <Head n="05" title={`${t('ov.path.title', { level: LEVEL_LABEL[ov.effective_level] })}${ov.simulated_level ? ` · ${t('ov.path.sim')}` : ''}`}
            aside={<><span className="mono">{t('ov.path.done', { done, total })}</span> · <Link to={`/paths/${ov.effective_level}`}>{t('ov.path.all')}</Link></>} />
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
                  <span className={complete ? 'green' : ''}>{t('ov.path.done', { done: s.completed_count, total: s.module_count })}</span>
                  {open > 0 && <span className="faint">{t('ov.path.open', { n: open })}</span>}
                  {s.locked_count > 0 && <span className="locked">{t('ov.path.locked', { n: s.locked_count })}</span>}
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
  const { t } = useI18n();
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, RECENT_INITIAL);
  return (
    <section className="dash-section">
      <Head n="06" title={t('ov.recent.title')}
            aside={rows.length > 0 && <span className="mono">{shown.length} / {rows.length}</span>} />
      {rows.length === 0 ? (
        <p className="muted">{t('ov.recent.none')}</p>
      ) : (
      <div className="table-scroll">
        <table className="data">
          <thead>
            <tr>
              <th>{t('ov.recent.question')}</th><th>{t('ov.recent.difficulty')}</th><th>{t('ov.recent.verdict')}</th>
              <th>{t('ov.recent.runtime')}</th><th>{t('ov.recent.memory')}</th><th>{t('ov.recent.points')}</th><th>{t('ov.recent.submitted')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s._id}>
                <td>{s.question_title ?? <span className="muted">{t('ov.recent.deleted')}</span>}</td>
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
          {all ? t('ov.recent.less') : t('ov.recent.all', { n: rows.length })}
        </button>
      )}
    </section>
  );
}
