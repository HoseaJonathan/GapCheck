import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PUZZLE_ANSWERED, api, useApi } from '../api.js';
import { Loading } from '../components/Bits.jsx';
import { useI18n } from '../i18n/index.jsx';

const hhmm = (s) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;

/*
 * Daily Puzzle: one multiple-choice item a day (WIB) from the quiz of a module the
 * learner completed. Answered once; the key and explanation arrive only with the answer.
 * Server text (question, options, explanation) is translated by tc(), like every screen.
 */
export default function Puzzle() {
  const { t, tc } = useI18n();
  const [reloadKey, setReloadKey] = useState(0);
  const { data, loading, error } = useApi(() => api.puzzle(), [reloadKey]);
  // The POST response is kept raw and translated at render, so switching language still applies.
  const [answer, setAnswer] = useState(null);
  const [choice, setChoice] = useState(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // Why the puzzle on screen was swapped after a 409: 'no_puzzle_today' | 'already_answered' | null.
  const [notice, setNotice] = useState(null);

  if (error && !data) return <div className="page"><p className="amber">{t('puzzle.loadError')}</p></div>;
  if (loading || !data) return <Loading />;

  const view = answer ? tc(answer) : data;
  const p = view.puzzle;
  const s = view.stats;

  const reload = () => {
    setNotice(null);
    setAnswer(null);
    setChoice(null);
    setReloadKey((k) => k + 1);
  };

  async function submit() {
    setSending(true);
    setFailed(false);
    try {
      const res = await api.answerPuzzle(choice, p);
      setAnswer(res);
      window.dispatchEvent(new CustomEvent(PUZZLE_ANSWERED));
    } catch (err) {
      // 409: the day turned over or it was answered elsewhere. Show the current state, and say why it changed.
      if (err.status === 409) {
        reload();
        setNotice(err.body?.reason === 'already_answered' ? 'already_answered' : 'no_puzzle_today');
      } else setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="page puzzle-layout">
      <div>
        <div className="row" style={{ gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          <span className="label label--ink">{p?.date ?? ''}</span>
          {p && <span className="label">{p.topic.toUpperCase()}</span>}
          {p && <span className="label label--green">{t('puzzle.bonus', { n: p.bonus_points })}</span>}
        </div>
        <h1 style={{ marginTop: 12 }}>{t('ov.puzzle.title')}</h1>

        {notice && (
          <div className="callout" style={{ marginTop: 16 }} role="status">
            {t(notice === 'already_answered' ? 'puzzle.alreadyAnswered' : 'puzzle.dayTurned')}
          </div>
        )}

        {!p && (
          <div className="callout" style={{ marginTop: 16 }}>
            <p style={{ margin: '0 0 var(--space-3)' }}>{t('puzzle.locked')}</p>
            <Link className="btn btn--sm" to="/modules">{t('puzzle.toModules')}</Link>
          </div>
        )}

        {p && (
          <>
            {p.module.title && <p className="faint" style={{ marginTop: 8 }}>{t('puzzle.fromModule', { title: p.module.title })}</p>}
            {p.question ? <p className="puzzle-question">{p.question}</p> : <p className="faint">{t('puzzle.missingItem')}</p>}

            <div className="stack" role={p.answered ? undefined : 'group'} aria-label={p.answered ? undefined : t('ov.puzzle.title')}>
              {p.options.map((o) => (
                <button key={o.key} type="button" className={`puzzle-option ${optionTone(p, choice, o.key)}`}
                  aria-pressed={p.answered ? undefined : choice === o.key}
                  disabled={p.answered || sending} onClick={() => setChoice(o.key)}>
                  <span className="mono faint puzzle-option__key">{o.key.toUpperCase()}</span>{o.text}
                  {/* Not by colour alone: the state is also written out. */}
                  {p.answered && o.key === p.correct_answer && <span className="puzzle-option__mark green">{t('puzzle.mark.correct')}</span>}
                  {p.answered && o.key === p.chosen && o.key !== p.correct_answer && <span className="puzzle-option__mark amber">{t('puzzle.mark.yours')}</span>}
                </button>
              ))}
            </div>

            {!p.answered && (
              <div className="row" style={{ marginTop: 16, gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                <button type="button" className="btn" disabled={!choice || sending} onClick={submit}>
                  {sending ? t('puzzle.sending') : t('puzzle.submit')}
                </button>
                {failed && <span className="amber" role="alert">{t('puzzle.error')}</span>}
              </div>
            )}

            {p.answered && (
              <div className={`callout${p.correct ? ' callout--green' : ''}`} style={{ marginTop: 16 }} role="status">
                <strong>
                  {p.correct
                    ? t('puzzle.correct', { n: p.earned_points })
                    : t('puzzle.wrong', { key: (p.correct_answer ?? '?').toUpperCase() })}
                </strong>
                {p.explanation && <p style={{ margin: 'var(--space-2) 0 0' }}>{p.explanation}</p>}
              </div>
            )}
          </>
        )}

        <p className="faint" style={{ marginTop: 16, fontSize: 'var(--text-sm)' }}>{t('puzzle.levelNote')}</p>
      </div>

      <aside>
        <div className="label label--ink">{t('puzzle.thisWeek')}</div>
        <div className="metric" style={{ fontSize: 'var(--text-lg)', marginTop: 8 }}>{t('puzzle.streak', { n: s.streak_days })}</div>
        <div className="week" style={{ marginTop: 10 }}>
          {s.week_strip.map((on, i) => (
            <span key={i} className="week__day" style={{ background: on ? 'var(--green)' : 'var(--locked-soft)' }} />
          ))}
        </div>
        <div className="faint mono" style={{ fontSize: 'var(--text-sm)', marginTop: 10 }}>
          {t('puzzle.nextReset', { time: hhmm(s.next_reset_in_seconds) })}
        </div>

        <hr className="rule" />
        <div className="label label--ink">{t('puzzle.totalBonus')}</div>
        <div className="metric" style={{ fontSize: 'var(--text-xl)', marginTop: 8 }}>{s.total_bonus_points}</div>

        {s.bonus_by_topic.length > 0 && (
          <>
            <div className="label label--ink" style={{ marginTop: 24 }}>{t('puzzle.byTopic')}</div>
            <div className="stack" style={{ marginTop: 10, gap: 'var(--space-2)' }}>
              {s.bonus_by_topic.map((b) => (
                <div key={b.topic} className="row" style={{ justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                  <span className="mono">{b.topic}</span><span className="mono faint">{b.points}</span>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="label label--ink" style={{ marginTop: 24 }}>{t('puzzle.recent')}</div>
        <div className="stack" style={{ marginTop: 10, gap: 'var(--space-2)' }}>
          {s.recent.length === 0 && <span className="faint" style={{ fontSize: 'var(--text-sm)' }}>{t('puzzle.noHistory')}</span>}
          {s.recent.map((r) => (
            <div key={r.date} className="row" style={{ justifyContent: 'space-between', gap: 'var(--space-3)', fontSize: 'var(--text-sm)' }}>
              <span className="mono faint">{r.date}</span>
              <span className="mono">{r.topic}</span>
              <span className={`mono ${r.correct ? 'green' : 'amber'}`}>{t(r.correct ? 'puzzle.result.right' : 'puzzle.result.wrong')}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

/** Before answering: the picked option is highlighted. After: the key is green, a wrong pick amber. */
function optionTone(p, choice, key) {
  if (!p.answered) return choice === key ? 'is-picked' : '';
  if (key === p.correct_answer) return 'is-correct';
  if (key === p.chosen) return 'is-wrong';
  return '';
}
