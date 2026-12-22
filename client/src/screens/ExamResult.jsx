import { Link, useParams } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { Bar, Loading } from '../components/Bits.jsx';
import { useI18n } from '../i18n/index.jsx';

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const ABOVE = { new: 'beginner', beginner: 'intermediate' };

/** One finished final exam: the verdict, what it changed and the topics to revisit. */
export default function ExamResult() {
  const { id } = useParams();
  const { t } = useI18n();
  const { data, loading, error } = useApi(() => api.examResult(id), [id]);

  if (error) {
    const running = error.body?.reason === 'session_in_progress';
    return (
      <div className="page">
        <p>{t(running ? 'exam.result.running' : 'exam.result.missing')}</p>
        <div style={{ marginTop: 16 }}>
          <Link className="btn" to={running ? '/assessment' : '/overview'}>
            {t(running ? 'exam.result.resume' : 'assess.backToOverview')}
          </Link>
        </div>
      </div>
    );
  }
  if (loading || !data) return <Loading />;

  const { exam } = data;
  // Only a pass that moved the level up counts as a step: the admin can sit an exam above their own.
  const movedUp = exam.passed && exam.level === ABOVE[exam.exam_level];
  const finishedAll = exam.passed && exam.exam_level === 'intermediate' && exam.level === 'intermediate';
  const outcome = movedUp ? 'up' : finishedAll ? 'top' : 'stay';

  return (
    <div className="page">
      <div className="label label--ink">{t('exam.result.title', { level: exam.exam_level.toUpperCase() })}</div>
      <h1 style={{ marginTop: 8 }}>
        {t(exam.passed ? 'exam.result.pass' : 'exam.result.fail')}{' '}
        <span className="mono faint" style={{ fontSize: 'var(--text-xl)' }}>{exam.percentage}%</span>
      </h1>
      <p style={{ marginTop: 'var(--space-4)' }}>{t('exam.result.points', { earned: exam.earned, possible: exam.possible })}</p>
      <p style={{ marginTop: 8 }}>{t(`exam.result.${outcome}`, { level: cap(exam.level) })}</p>

      <hr className="rule" />

      <section className="section">
        <div className="section__head"><h2>{t('exam.result.topics')}</h2></div>
        {exam.topics.map((topic) => (
          <div key={topic.topic} style={{ borderTop: '1px solid var(--rule)', padding: '14px 0' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 500 }}>{topic.topic}</span>
              <span className="mono">{Math.round(topic.accuracy * 100)}%</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Bar value={topic.accuracy * 100} tone={topic.modules.length ? 'amber' : 'green'} />
            </div>
            {topic.modules.length > 0 && (
              <div className="muted" style={{ fontSize: 'var(--text-sm)', marginTop: 8 }}>
                {t('exam.result.review')}{' '}
                {topic.modules.map((m, i) => (
                  <span key={m._id}>{i > 0 && ' · '}<Link to={`/modules/${m._id}`}>{m.title}</Link></span>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      <div className="row" style={{ gap: 'var(--space-4)', marginTop: 20 }}>
        {!exam.passed && <Link className="btn" to="/assessment">{t('exam.result.retake')}</Link>}
        {movedUp && <Link className="btn" to={`/paths/${exam.level}`}>{t('exam.result.next', { level: cap(exam.level) })}</Link>}
        <Link className="btn btn--ghost" to="/overview">{t('assess.backToOverview')}</Link>
      </div>
    </div>
  );
}
