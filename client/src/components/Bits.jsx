import { useI18n } from '../i18n/index.jsx';

export function Metric({ value, unit, delta }) {
  return (
    <div>
      <span className="metric">{value}</span>
      {unit && <span className="metric__unit mono">{unit}</span>}
      {delta !== undefined && (
        <div className="mono" style={{ fontSize: 'var(--text-sm)', color: delta >= 0 ? 'var(--green)' : 'var(--amber)', marginTop: 4 }}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}
        </div>
      )}
    </div>
  );
}

export function Tile({ label, children, caption }) {
  return (
    <div className="tile">
      <div className="label">{label}</div>
      <div style={{ marginTop: 'var(--space-3)' }}>{children}</div>
      {caption && <div className="tile__caption">{caption}</div>}
    </div>
  );
}

export function Bar({ value, tone = 'green' }) {
  return (
    <div className="bar">
      <div className={`bar__fill${tone === 'amber' ? ' bar__fill--amber' : tone === 'locked' ? ' bar__fill--locked' : ''}`}
           style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/**
 * Score track with the band edges the server sends (views.js BAND, built from
 * scoring.js THRESHOLDS), so the client never carries its own copy of 41 / 71.
 */
export function ScoreTrack({ score, band }) {
  return (
    <div>
      <div className="track">
        <div className="track__fill" style={{ width: `${score}%` }} />
        <div className="track__edge" style={{ left: `${band.beginner}%` }} />
        <div className="track__edge" style={{ left: `${band.intermediate}%` }} />
        <div className="track__mark" style={{ left: `${score}%` }} />
      </div>
      <div className="track__labels">
        <span className="label">NEW 0–{band.new}</span>
        <span className="label">BEGINNER {band.beginner}</span>
        <span className="label">INTERMEDIATE {band.intermediate}</span>
      </div>
    </div>
  );
}

/** Score over time, with the Intermediate 71 threshold as a dashed rule. */
export function LineChart({ points, threshold = 71 }) {
  const { t } = useI18n();
  const w = 620, h = 200, pad = 28;
  const max = 100;
  const x = (i) => pad + (i * (w - pad * 2)) / Math.max(points.length - 1, 1);
  const y = (v) => h - pad - ((v / max) * (h - pad * 2));
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.percentage)}`).join(' ');
  // A centred label on the first or last point overflows the viewBox and gets
  // clipped, so the ends anchor inward instead.
  const anchor = (i) => (i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img"
         aria-label={t('chart.aria', { from: points[0]?.percentage, to: points.at(-1)?.percentage })}>
      <line x1={pad} x2={w - pad} y1={y(threshold)} y2={y(threshold)}
            stroke="var(--rule-strong)" strokeDasharray="4 4" />
      <text x={w - pad} y={y(threshold) - 6} textAnchor="end"
            fontFamily="var(--font-mono)" fontSize="10" fill="var(--ink-faint)"
            letterSpacing="0.12em">INTERMEDIATE {threshold}</text>
      <path d={path} fill="none" stroke="var(--green)" strokeWidth="1.5" />
      {points.map((p, i) => (
        <g key={p._id}>
          <circle cx={x(i)} cy={y(p.percentage)} r="3" fill="var(--green)" />
          <text x={x(i)} y={h - 8} textAnchor={anchor(i)} fontFamily="var(--font-mono)"
                fontSize="9" fill="var(--ink-faint)" letterSpacing="0.08em">
            {p.label.toUpperCase()}
          </text>
          <text x={x(i)} y={y(p.percentage) - 9} textAnchor="middle" fontFamily="var(--font-mono)"
                fontSize="10" fill="var(--ink-muted)">{p.percentage}</text>
        </g>
      ))}
    </svg>
  );
}

export function Loading() {
  const { t } = useI18n();
  return <div className="page label">{t('common.loading')}</div>;
}
