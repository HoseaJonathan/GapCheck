import { Link } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { Loading } from '../components/Bits.jsx';
import { useI18n } from '../i18n/index.jsx';

export const LEVEL_LABEL = { new: 'New', beginner: 'Beginner', intermediate: 'Intermediate' };
/** The level whose final exam opens a higher path. */
export const LEVEL_BELOW = { beginner: 'new', intermediate: 'beginner' };
const pad2 = (n) => String(n).padStart(2, '0');
/** Whole hours, rounded; a path with any content shows at least 1 hour. */
const hours = (minutes) => (minutes > 0 ? Math.max(1, Math.round(minutes / 60)) : 0);

/** One sentence under the heading that explains the lock state of the cards below it. */
function intro(paths, t) {
  if (api.user?.is_admin) return t('mod.intro.admin');
  const current = paths.find((p) => p.current);
  if (!current) return t('mod.intro.none');
  return t('mod.intro.placed', { level: LEVEL_LABEL[current.level], n: pad2(current.order) });
}

/** /modules: the three level paths as cards, each in one of three access states (spec A5b). All three open. */
export default function ModuleLanding() {
  const { t } = useI18n();
  const { data, loading, error } = useApi(() => api.paths(), []);
  if (loading) return <Loading />;
  if (error || !data) return <div className="page"><p>{t('mod.loadError')}</p></div>;
  const { paths } = data;
  const noLevel = !api.user?.is_admin && !paths.some((p) => p.current);

  return (
    <div className="page">
      <div className="eyebrow">{t('mod.eyebrow')}</div>
      <h1 style={{ marginTop: 'var(--space-2)' }}>{t('mod.title')}</h1>
      <p style={{ marginTop: 'var(--space-4)', fontSize: 'var(--text-lg)', maxWidth: '62ch' }}>{intro(paths, t)}</p>
      {noLevel && <Link className="btn" to="/assessment">{t('mod.startDiagnostic')}</Link>}

      <div className="paths">
        {paths.map((p) => <PathCard key={p.level} path={p} noLevel={noLevel} />)}
      </div>
    </div>
  );
}

/** Wording per access state, so the card and its screen-reader label never disagree. */
const STATE = {
  current: { note: null, aria: '', cta: 'mod.cta.read' },
  review: { note: 'mod.state.review', aria: 'mod.aria.review', cta: 'mod.cta.repeat' },
  preview: { note: 'mod.state.preview', aria: 'mod.aria.preview', cta: 'mod.cta.preview' },
};

function PathCard({ path: p, noLevel }) {
  const { t } = useI18n();
  const { access } = p;
  const state = STATE[access] ?? STATE.preview;
  const cls = `path-card path-card--${p.level} is-${access}`;
  return (
    <section className={cls} aria-label={`${t('mod.pathAria', { n: pad2(p.order), level: LEVEL_LABEL[p.level] })}${state.aria ? t(state.aria) : ''}`}>
      <div className="path-card__head">
        <div className="path-card__num">{pad2(p.order)}</div>
        <div className="path-card__level">{LEVEL_LABEL[p.level]}</div>
        {/* One, two or three bars: the level is readable without relying on colour. */}
        <div className="path-card__meter" aria-hidden="true">
          {[1, 2, 3].map((n) => <i key={n} className={n <= p.order ? 'is-on' : undefined} />)}
        </div>
        {access === 'current' && <span className="path-card__here">{t('mod.here')}</span>}
      </div>
      <div className="path-card__body">
        {state.note && (
          <span className="path-card__meta" style={access === 'review' ? { color: 'var(--green)' } : undefined}>
            {t(state.note)}
          </span>
        )}
        <h2>{p.title}</h2>
        <p>{p.description}</p>
        {access === 'preview' && (
          <div className="callout path-card__notice">
            {noLevel ? t('mod.preview.none') : t('mod.preview.above', { level: LEVEL_LABEL[LEVEL_BELOW[p.level]] })}
          </div>
        )}
        {p.steps?.length > 0 && (
          <div>
            <div className="path-card__meta" style={{ marginTop: 'var(--space-2)' }}>{t('mod.learn')}</div>
            <ol className="path-card__steps">
              {p.steps.map((s) => (
                <li key={s.title}>
                  <span>{s.title}</span>
                  <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{t('mod.modules', { n: s.module_count })}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="path-card__foot">
          <div className="path-card__meta">{t('mod.modules', { n: p.module_count })} · {t('mod.hours', { n: hours(p.estimated_minutes) })}</div>
          <Link className={access === 'preview' ? 'btn btn--ghost' : 'btn'} to={`/paths/${p.level}`}>{t(state.cta)}</Link>
        </div>
      </div>
    </section>
  );
}
