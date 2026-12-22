import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { Loading } from '../components/Bits.jsx';
import LanguageSwitch from '../components/LanguageSwitch.jsx';
import { useI18n } from '../i18n/index.jsx';

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

/** The bare header of the screens shown before a session: no shell, a way back, the language switch. */
function FocusedPage({ children }) {
  const { t } = useI18n();
  return (
    <div className="assess">
      <header className="assess__head">
        <div className="wordmark"><span className="wordmark__mark" />gapcheck</div>
        <span style={{ marginLeft: 'auto' }}><LanguageSwitch /></span>
        <Link className="btn btn--ghost" to="/overview">{t('assess.backToOverview')}</Link>
      </header>
      <div className="page">{children}</div>
    </div>
  );
}

/**
 * Opening a session starts a 60-minute timer on the server, so a final exam waits
 * for an explicit Start. The diagnostic opens straight away, as before.
 */
export default function Assessment() {
  const { t } = useI18n();
  const { data, loading, error } = useApi(() => api.overview(), []);
  const [started, setStarted] = useState(false);

  if (loading) return <Loading />;
  if (error) return <FocusedPage><p>{t('exam.loadError')}</p></FocusedPage>;

  const isExam = data.retake?.allowed && data.retake.kind === 'final';
  if (!isExam || started) return <Runner />;

  return (
    <FocusedPage>
      <h1>{t('exam.intro.title', { level: cap(data.exam?.level) })}</h1>
      <ul className="stack" style={{ marginTop: 16, paddingLeft: 18 }}>
        {['time', 'pass', 'mcq', 'retake'].map((key) => <li key={key}>{t(`exam.intro.${key}`)}</li>)}
      </ul>
      <div style={{ marginTop: 24 }}><button className="btn" onClick={() => setStarted(true)}>{t('exam.intro.start')}</button></div>
    </FocusedPage>
  );
}

function Runner() {
  const navigate = useNavigate();
  const { t, tc } = useI18n();
  // POST /sessions resumes the open session, so a refresh keeps the timer.
  const { data, loading, error } = useApi(() => api.startSession(), []);
  const [choice, setChoice] = useState(null);
  // Exam multiple choice: the answer the server has for each question, so going back shows it.
  const picks = useRef(new Map());
  const finishing = useRef(false);
  const [index, setIndex] = useState(0);
  const [code, setCode] = useState('');
  const [dirty, setDirty] = useState(false);
  const [run, setRun] = useState(null);
  // Which button is waiting for the judge ('run' | 'submit'), so a second click cannot send twice.
  const [running, setRunning] = useState(null);
  // Judge0 did not answer: nothing was graded or stored, the student sends again.
  const [judgeDown, setJudgeDown] = useState(false);
  const [left, setLeft] = useState(null);

  const questions = useMemo(() => data?.questions ?? [], [data]);
  const q = questions[index];
  const sessionId = data?.session?._id;
  const isExam = data?.session?.kind === 'final';
  const resultPath = isExam ? `/exam/${sessionId}` : '/result';

  // The submit being graded right now: finishing waits for it, so an answer sent before the
  // deadline is stored before the session is scored (the server rejects it once finished).
  const inFlight = useRef(null);

  // Guarded by a ref because both the timer and the button can trigger it.
  const finish = async () => {
    if (finishing.current) return;
    finishing.current = true;
    try { await inFlight.current; } catch { /* its own handler already reported it */ }
    try { await api.finishSession(sessionId); } catch { /* already finished or expired: the result page decides */ }
    navigate(resultPath);
  };

  // Keyed by session, not by data: switching language makes a new data object, which
  // must not send the clock back to the time the screen was loaded.
  useEffect(() => { if (data) setLeft(data.remaining_seconds); }, [sessionId]);
  useEffect(() => {
    if (!data) return undefined;
    const t = setInterval(() => setLeft((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [data]);
  useEffect(() => { if (left !== null && left <= 0) finish(); }, [left]);
  // A resumed exam: the picks the server already holds. Declared before the effect below, which reads them.
  useEffect(() => { if (data?.answers) picks.current = new Map(Object.entries(data.answers)); }, [sessionId]);
  useEffect(() => {
    if (q) { setCode(q.base_code || ''); setChoice(picks.current.get(q._id) ?? null); setDirty(false); setRun(null); setJudgeDown(false); }
    // Keyed by id: switching language makes a new question object, which must not wipe typed code.
  }, [q?._id]);

  if (error?.status === 403 && error.body?.reason === 'retake_locked') {
    return (
      <div className="page">
        <p>{error.body.retake?.reason}</p>
        <div style={{ marginTop: 16 }}><Link to="/overview">{t('assess.backToOverview')}</Link></div>
      </div>
    );
  }
  if (error?.body?.reason === 'exam_unavailable') return <FocusedPage><p>{t('exam.unavailable')}</p></FocusedPage>;
  if (error) return <FocusedPage><p>{t('exam.loadError')}</p></FocusedPage>;
  if (loading || !q) return <Loading />;

  const isMcq = q.type === 'mcq';
  const runT = run && tc(run);

  // Returns false when the answer was not graded (session over, or the judge is down) so callers stay put.
  const send = async (kind) => {
    setRunning(kind);
    try {
      const payload = { session_id: sessionId, question_id: q._id };
      inFlight.current = api.submit(isMcq ? { ...payload, answer: choice } : { ...payload, submitted_code: code });
      const res = await inFlight.current;
      setRun(res);
      if (isExam && isMcq) picks.current.set(q._id, choice);
      setDirty(false);
      setJudgeDown(false);
      return true;
    } catch (e) {
      if (e.status === 409) { navigate(resultPath); return false; }
      if (e.status === 503 && e.body?.reason === 'judge_unavailable') { setJudgeDown(true); return false; }
      throw e;
    } finally {
      inFlight.current = null;
      setRunning(null);
    }
  };
  // Judge0 is down: the student may leave this question unanswered and come back later.
  const skip = () => setIndex((i) => Math.min(i + 1, questions.length - 1));
  const runTests = () => { if (!running && (!isMcq || choice)) send('run'); };
  const submitAndContinue = async () => {
    if (running) return;
    if ((!isMcq || choice) && !(await send('submit'))) return;
    setIndex((i) => Math.min(i + 1, questions.length - 1));
  };

  return (
    <div className="assess">
      <header className="assess__head">
        <div className="wordmark"><span className="wordmark__mark" />gapcheck</div>
        <span className="label label--ink">
          {isExam ? t('assess.final', { level: data.session.exam_level.toUpperCase() }) : t('assess.diagnostic')}
        </span>
        <span className="mono faint" style={{ fontSize: 'var(--text-sm)' }}>
          {String(index + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
        </span>
        <div className="dots">
          {questions.map((_, i) => (
            <span key={i} className={`dot${i < index ? ' is-done' : i === index ? ' is-current' : ''}`} />
          ))}
        </div>
        <span className="mono" style={{ marginLeft: 'auto' }}>{left === null ? "--:--" : mmss(left)}</span>
        <LanguageSwitch />
        <Link className="btn btn--ghost" to="/overview">{t('assess.saveExit')}</Link>
      </header>

      <div className="assess__body">
        <div className="assess__left">
          <div className="row" style={{ gap: 'var(--space-4)' }}>
            <span className="label label--ink">{q.difficulty.toUpperCase()}</span>
            <span className="label">{q.points} {t('assess.pts')}</span>
            <span className="label">{(q.tags || [])[0]?.toUpperCase()}</span>
            <span className="label">BLOOM: {q.bloom_level.toUpperCase()}</span>
          </div>
          <h2 style={{ marginTop: 12 }}>{q.title}</h2>
          <p style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{q.description}</p>

          {q.requirements && (
            <>
              <div className="label label--ink">{t('assess.requirements')}</div>
              <ul style={{ marginTop: 8, paddingLeft: 18 }}>
                {q.requirements.map((r) => <li key={r} className="muted" style={{ fontSize: 'var(--text-sm)' }}>{r}</li>)}
              </ul>
            </>
          )}

          {q.sample && (
            <>
              <div className="label label--ink" style={{ marginTop: 20 }}>{t('assess.sample')}</div>
              <pre className="code" style={{ marginTop: 8 }}>{`${q.sample.request}\n// -> ${q.sample.expected}`}</pre>
            </>
          )}

          <div className="callout" style={{ marginTop: 20 }}>
            {isExam ? t('assess.examHint') : t('assess.hintOff')}
          </div>
        </div>

        <div className="assess__right">
          {isMcq ? (
            <div className="stack" style={{ padding: 'var(--space-5)' }}>
              {(q.options || []).map((o) => {
                const picked = choice === o.key;
                return (
                  <button key={o.key} onClick={() => setChoice(o.key)} aria-pressed={picked}
                    style={{ textAlign: 'left', background: picked ? 'var(--green-soft)' : 'var(--surface)', border: `1px solid ${picked ? 'var(--green)' : 'var(--rule)'}`, borderRadius: 6, padding: '10px 14px', cursor: 'pointer', font: 'inherit' }}>
                    <span className="mono" style={{ marginRight: 10 }}>{o.key.toUpperCase()}</span>{o.text}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
          <div className="tabs">
            <span className="tab is-active">solution.js{dirty ? ' ●' : ''}</span>
            <span className="tab">README.md</span>
            <span className="tab" style={{ marginLeft: 'auto' }}>NODE 22 · JUDGE0</span>
          </div>

          <div className="editor">
            <div className="editor__gutter">
              {code.split('\n').map((_, i) => <div key={i}>{i + 1}</div>)}
            </div>
            <textarea className="editor__area" spellCheck={false} value={code}
              onChange={(e) => { setCode(e.target.value); setDirty(true); }} />
          </div>
            </>
          )}

          <div className="cases">
            <div className="label" style={{ color: 'var(--code-dim)' }}>{t('assess.testCases')}</div>
            {(runT?.cases?.length ? runT.cases : (q.test_cases || []).map((c) => ({ name: c.name, passed: null, runtime_ms: null }))).map((c, i) => (
              <div key={c.name} className="case">
                <span className={`case__state${c.passed === true ? ' is-pass' : c.passed === false ? ' is-fail' : ''}`} />
                <span>{t('assess.case')} {String(i + 1).padStart(2, '0')} · {c.name}</span>
                <span style={{ marginLeft: 'auto' }}>{c.runtime_ms != null ? `${c.runtime_ms} ms` : '—'}</span>
              </div>
            ))}
            {q.hidden_case_count > 0 && (
              <div className="case"><span className="case__state" />
                <span>{t('assess.hidden', { n: q.hidden_case_count })}</span></div>
            )}
            {judgeDown ? (
              <div className="case" role="alert" style={{ marginTop: 8, color: '#c9803f' }}>
                {t('assess.judgeDown')}
              </div>
            ) : runT?.verdict && (
              <>
                <div className="case" style={{ marginTop: 8, color: runT.verdict === 'Accepted' ? 'var(--code-key)' : '#c9803f' }}>
                  {runT.verdict} · {runT.points_earned} {t('assess.pts').toLowerCase()} · {(runT.runtime_ms / 1000).toFixed(2)} s
                </div>
                {runT.error_message && <pre className="case__error">{runT.error_message}</pre>}
              </>
            )}
          </div>
        </div>
      </div>

      <footer className="assess__foot">
        <button className="btn btn--ghost" disabled={index === 0 || !!running} onClick={() => setIndex((i) => i - 1)}>{t('assess.previous')}</button>
        {!(isExam && isMcq) && (
          <button className="btn btn--ghost" disabled={!!running} onClick={runTests}>
            {running === 'run' ? t('assess.running') : t('assess.run')}
          </button>
        )}
        <button className="btn btn--ghost" style={{ marginLeft: 'auto' }} disabled={!!running} onClick={finish}>{t('assess.finish')}</button>
        {judgeDown && index < questions.length - 1 && (
          <button className="btn btn--ghost" disabled={!!running} onClick={skip}>{t('assess.skip')}</button>
        )}
        <button className="btn" disabled={!!running} onClick={submitAndContinue}>
          {running === 'submit' ? t('assess.running') : t('assess.submit')}
        </button>
      </footer>
    </div>
  );
}
