import { Link, useParams } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { Bar, Loading } from '../components/Bits.jsx';
import References from '../components/References.jsx';
import { useI18n } from '../i18n/index.jsx';
import { LEVEL_BELOW, LEVEL_LABEL } from './ModuleLanding.jsx';

const pad2 = (n) => String(n).padStart(2, '0');

/** Lesson status as a word. A coloured pill per row would out-shout the titles. */
function ModuleState({ module: m }) {
  const { t } = useI18n();
  if (m.locked) return <span className="state state--locked">{t('state.locked')}</span>;
  if (m.state === 'completed') return <span className="state state--done">{t('state.done')}</span>;
  if (m.state === 'in_progress') return <span className="state state--progress">{t('state.progress')}</span>;
  return <span className="state state--open">{t('state.open')}</span>;
}

/** One step of the path: its lessons, and how many of them are done. */
function StepCard({ step: s, index, preview }) {
  const { t } = useI18n();
  const done = s.modules.filter((m) => m.state === 'completed').length;
  const allDone = s.modules.length > 0 && done === s.modules.length;

  return (
    <section className={`step-card${allDone ? ' is-done' : ''}`}>
      <div className="step-card__head">
        <div>
          <div className="step-card__eyebrow">{t('path.step')} {pad2(index + 1)}</div>
          <h3 className="step-card__title">{s.title}</h3>
        </div>
        <div className="step-card__count">{preview ? t('mod.modules', { n: s.modules.length }) : `${done}/${s.modules.length}`}</div>
        {/* Reasons speak about diagnostic results, which do not apply to a preview. */}
        {!preview && s.reason && <p className="step-card__reason">{s.reason}</p>}
      </div>

      <div className="step-card__modules">
        {s.modules.length === 0 && <p className="step-card__empty">{t('path.stepEmpty')}</p>}
        {s.modules.map((m) => {
          const inner = (
            <>
              <div className="step-module__title">
                <span className="step-module__num">{pad2(m.order)}</span>
                <span>{m.title}</span>
              </div>
              {/* Separators are drawn by CSS on each item after the first, so a
                  wrapped line never leaves a dot dangling behind it. */}
              <div className="step-module__meta">
                <span>{t(`bloom.${m.bloom_level}`)}</span>
                <span>{t('path.minutes', { n: m.estimated_minutes })}</span>
                <ModuleState module={m} />
              </div>
            </>
          );
          return m.locked
            ? <div key={m._id} className="step-module is-locked">{inner}</div>
            : <Link key={m._id} className="step-module" to={`/modules/${m._id}`}>{inner}</Link>;
        })}
      </div>

      {!preview && (
        <div className="step-card__foot">
          <div className="path-progress__row" style={{ marginBottom: 'var(--space-2)' }}>
            <span className="path-progress__label">{t('path.stepProgress')}</span>
            <span className="path-progress__value">{t('path.ofCount', { done, total: s.modules.length })}</span>
          </div>
          <Bar value={s.modules.length ? (done / s.modules.length) * 100 : 0} />
        </div>
      )}
    </section>
  );
}

/** The end of the learner's own path: how far the final exam is, or that it is open or passed. */
function ExamBlock({ exam }) {
  const { t } = useI18n();
  return (
    <section className="section">
      <h2 className="section-title" style={{ marginBottom: 'var(--space-3)' }}>{t('path.exam.title')}</h2>
      <p>{t(`path.exam.${exam.state}`, { n: exam.modules_left })}</p>
      {exam.state === 'open' && (
        <Link className="btn" style={{ marginTop: 'var(--space-3)' }} to="/assessment">{t('path.exam.start')}</Link>
      )}
    </section>
  );
}

/** /paths/:level: what the path covers, shown before its first module. */
export default function PathOverview() {
  const { t } = useI18n();
  const { level } = useParams();
  const { data, loading, error } = useApi(() => api.path(level), [level]);
  if (loading) return <Loading />;
  if (error) {
    return (
      <div className="page">
        <Link to="/modules" className="crumb">{t('path.all')}</Link>
        <h1>{t('path.notFound')}</h1>
        <p style={{ marginTop: 'var(--space-4)' }}>{t('path.notFoundText')}</p>
      </div>
    );
  }

  const { path: p, next_module: next } = data;
  const modules = p.steps.flatMap((s) => s.modules);
  const done = modules.filter((m) => m.state === 'completed').length;
  const percent = p.module_count ? Math.round((done / p.module_count) * 100) : 0;
  const preview = p.access === 'preview';
  const needsDiagnostic = modules[0]?.unlock_rule === 'diagnostic';

  return (
    <div className="page">
      <Link to="/modules" className="crumb">{t('path.all')}</Link>

      <section className="path-hero">
        <div className="eyebrow">{t('path.label')} {pad2(p.order)} · {LEVEL_LABEL[p.level]}</div>
        <h1 className="path-hero__title">{p.title}</h1>
        <p className="path-hero__lead">{p.overview || p.description}</p>

        <div className="path-hero__actions">
          {preview ? (
            <>
              <span className="callout">
                {needsDiagnostic ? t('mod.preview.none') : t('mod.preview.above', { level: LEVEL_LABEL[LEVEL_BELOW[p.level]] })}
              </span>
              {needsDiagnostic && <Link className="btn btn--lg" to="/assessment">{t('mod.startDiagnostic')}</Link>}
            </>
          ) : next ? (
            <>
              <Link className="btn btn--lg" to={`/modules/${next._id}`}>
                {next.started ? t('path.continue', { n: pad2(next.order) }) : t('path.begin', { n: pad2(next.order) })}
              </Link>
              <span className="path-hero__next">{next.title}</span>
            </>
          ) : p.exam ? (
            p.exam.state === 'open' && <Link className="btn btn--lg" to="/assessment">{t('path.exam.start')}</Link>
          ) : (
            <span className="callout callout--green">{t('path.allDone')}</span>
          )}
        </div>

        {!preview && (
          <div className="path-progress">
            <div className="path-progress__row">
              <span className="path-progress__label">{t('path.progress')}</span>
              <span className="path-progress__value">{t('path.progressValue', { done, total: p.module_count, pct: percent })}</span>
            </div>
            <Bar value={percent} />
          </div>
        )}

        <div className="statline">
          <div className="statline__item">
            <div className="statline__k">{t('path.statModules')}</div>
            <div className="statline__v">{p.module_count}</div>
          </div>
          <div className="statline__item">
            <div className="statline__k">{t('path.statTime')}</div>
            <div className="statline__v">{p.estimated_minutes}<small>{t('path.minUnit')}</small></div>
          </div>
          <div className="statline__item">
            <div className="statline__k">{t('path.statCognitive')}</div>
            <div className="statline__v" style={{ fontSize: 'var(--text-lg)' }}>
              {p.bloom_from ? `${t(`bloom.${p.bloom_from}`)} → ${t(`bloom.${p.bloom_to}`)}` : '—'}
            </div>
          </div>
        </div>
      </section>

      {p.outcomes.length > 0 && (
        <section className="section" style={{ marginTop: 'var(--space-7)' }}>
          <h2 className="section-title">{t('path.outcomes')}</h2>
          <ul className="outcomes">
            {p.outcomes.map((o) => <li key={o}>{o}</li>)}
          </ul>
        </section>
      )}

      <section className="section">
        <h2 className="section-title" style={{ marginBottom: 'var(--space-4)' }}>{t('path.stepsTitle')}</h2>
        <div className="steps">
          {p.steps.map((s, i) => <StepCard key={s.topic ?? 'extra'} step={s} index={i} preview={preview} />)}
        </div>
      </section>

      {p.exam && <ExamBlock exam={p.exam} />}

      {p.sources.length > 0 && <References items={p.sources} />}
    </div>
  );
}
