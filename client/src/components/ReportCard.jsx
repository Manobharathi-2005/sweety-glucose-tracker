import BrandLogo from './BrandLogo';

function PeriodIcon({ accent }) {
  if (accent === 'coral') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="m7 15 4-4 3 3 6-7" />
      </svg>
    );
  }
  if (accent === 'mint') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="4" rx="3" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function formatRange(startDate, endDate) {
  if (!startDate || !endDate) {
    return '';
  }
  return startDate === endDate ? startDate : `${startDate} to ${endDate}`;
}

function formatOneDecimal(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toFixed(1);
}

export default function ReportCard({ title, subtitle, report, accent = 'teal' }) {
  const hasReadings = report && report.count > 0;

  let avgPosition = 50;
  if (hasReadings && report.highest > report.lowest) {
    avgPosition = ((report.average - report.lowest) / (report.highest - report.lowest)) * 100;
    avgPosition = Math.max(0, Math.min(100, avgPosition));
  }

  return (
    <article className={`card glass-panel report-card report-accent-${accent}`}>
      <div className="report-card-header">
        <div className="report-title-row">
          <span className={`report-squircle report-squircle-${accent}`} aria-hidden="true">
            <PeriodIcon accent={accent} />
          </span>
          <div>
            <h2>{title}</h2>
            <p className="report-subtitle">{subtitle}</p>
          </div>
        </div>
        {report && (
          <span className="report-range">{formatRange(report.startDate, report.endDate)}</span>
        )}
      </div>

      <div className="hairline-divider" />

      {hasReadings ? (
        <>
          <div className="report-average-hero">
            <span className="report-average-label">Average</span>
            <p className="report-average-value">
              {formatOneDecimal(report.average)} <span className="reading-unit">mg/dl</span>
            </p>
          </div>

          {/* Honest range marker showing where the average sits between lowest and highest */}
          <div className="range-bar-wrap" aria-hidden="true">
            <div className="range-bar-track">
              <span className="range-bar-dot" style={{ left: `${avgPosition}%` }} />
            </div>
            <div className="range-bar-labels">
              <span>Low: {report.lowest}</span>
              <span>High: {report.highest}</span>
            </div>
          </div>

          <dl className="report-stats-mini">
            <div className="mini-stat-box">
              <dt>Highest</dt>
              <dd>
                {report.highest} <span>mg/dl</span>
              </dd>
            </div>
            <div className="mini-stat-box">
              <dt>Lowest</dt>
              <dd>
                {report.lowest} <span>mg/dl</span>
              </dd>
            </div>
            <div className="mini-stat-box">
              <dt>Count</dt>
              <dd>
                {report.count}{' '}
                <span>{report.count === 1 ? 'reading' : 'readings'}</span>
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <div className="report-empty">
          <BrandLogo variant="muted" markOnly />
          <p>No readings found for this period.</p>
          <span className="helper-text">Count: 0</span>
        </div>
      )}
    </article>
  );
}
