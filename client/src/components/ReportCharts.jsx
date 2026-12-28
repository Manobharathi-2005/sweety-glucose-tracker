import BrandLogo from './BrandLogo';

const SLOT_COLORS = {
  morning: '#D97706',
  after_breakfast: '#F97362',
  after_lunch: '#0F766E',
  after_dinner: '#E11D48',
};

function formatOneDecimal(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toFixed(1);
}

function formatShortDate(dateString) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString || '';
  }
  const [, month, day] = dateString.split('-');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(day)} ${monthNames[Number(month) - 1]}`;
}

export function TrendLineChart({ points = [], title, subtitle }) {
  if (!points.length) {
    return (
      <article className="card glass-panel chart-card">
        <div className="chart-header">
          <h2>{title}</h2>
          <p className="report-subtitle">{subtitle}</p>
        </div>
        <div className="report-empty">
          <BrandLogo variant="muted" markOnly />
          <p>No readings found for this period.</p>
        </div>
      </article>
    );
  }

  const width = 520;
  const height = 240;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 38;
  const innerWidth = width - padLeft - padRight;
  const innerHeight = height - padTop - padBottom;

  const averages = points.map((p) => p.average);
  const rawMin = Math.min(...averages);
  const rawMax = Math.max(...averages);
  // Keep clean round Y-axis bounds around the real data range and clearly label the scale.
  const yMin = Math.max(0, Math.floor((rawMin - 20) / 20) * 20);
  const yMax = Math.ceil((rawMax + 20) / 20) * 20;
  const yRange = Math.max(yMax - yMin, 20);
  const yMid = Math.round((yMin + yMax) / 2);

  const coords = points.map((point, index) => {
    const x =
      points.length === 1
        ? padLeft + innerWidth / 2
        : padLeft + (index / (points.length - 1)) * innerWidth;
    const y = padTop + innerHeight - ((point.average - yMin) / yRange) * innerHeight;
    return { ...point, x, y };
  });

  const linePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerHeight).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerHeight).toFixed(1)} Z`
      : '';

  const yTicks = [yMax, yMid, yMin];

  const xLabelIndices = new Set();
  if (coords.length <= 5) {
    coords.forEach((_, idx) => xLabelIndices.add(idx));
  } else {
    const step = (coords.length - 1) / 4;
    for (let i = 0; i < 5; i += 1) {
      xLabelIndices.add(Math.round(i * step));
    }
  }

  return (
    <article className="card glass-panel chart-card">
      <div className="chart-header">
        <h2>{title}</h2>
        <p className="report-subtitle">{subtitle}</p>
      </div>

      <div className="line-chart-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="line-chart-svg"
          role="img"
          aria-label={`Month-to-date average glucose line chart, vertical axis from ${yMin} to ${yMax} mg/dl`}
        >
          <defs>
            <linearGradient id="sweetyAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F766E" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0F766E" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = padTop + innerHeight - ((tick - yMin) / yRange) * innerHeight;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E7DDD2"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="chart-axis-text"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#sweetyAreaGradient)" />}

          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#0F766E"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((point, idx) => (
            <g key={point.date}>
              <circle
                cx={point.x}
                cy={point.y}
                r="5.2"
                fill="#FFFFFF"
                stroke="#0F766E"
                strokeWidth="2.6"
              >
                <title>
                  {`${formatShortDate(point.date)}: ${formatOneDecimal(point.average)} mg/dl avg (${point.count} ${point.count === 1 ? 'reading' : 'readings'})`}
                </title>
              </circle>
              {xLabelIndices.has(idx) && (
                <text
                  x={point.x}
                  y={height - 12}
                  textAnchor="middle"
                  className="chart-axis-text"
                >
                  {formatShortDate(point.date)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="chart-footnote">
        {yMin > 0
          ? `Y-axis shows ${yMin}–${yMax} mg/dl (does not start at 0) so daily changes stay readable. Hover any point for exact average and count.`
          : 'Y-axis starts at 0 mg/dl. Hover any point for exact average and count.'}
      </p>
    </article>
  );
}

export function SlotDonutChart({ breakdown = [], title, subtitle }) {
  const total = breakdown.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return (
      <article className="card glass-panel chart-card">
        <div className="chart-header">
          <h2>{title}</h2>
          <p className="report-subtitle">{subtitle}</p>
        </div>
        <div className="report-empty">
          <BrandLogo variant="muted" markOnly />
          <p>No readings found for this period.</p>
        </div>
      </article>
    );
  }

  const size = 180;
  const center = size / 2;
  const radius = 68;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = breakdown
    .filter((item) => item.count > 0)
    .map((item) => {
      const fraction = item.count / total;
      const segmentLength = fraction * circumference;
      const segment = {
        ...item,
        color: SLOT_COLORS[item.slot] || '#0F766E',
        percentage: Math.round(fraction * 100),
        dasharray: `${segmentLength} ${circumference - segmentLength}`,
        dashoffset: -cumulativeOffset,
      };
      cumulativeOffset += segmentLength;
      return segment;
    });

  return (
    <article className="card glass-panel chart-card">
      <div className="chart-header">
        <h2>{title}</h2>
        <p className="report-subtitle">{subtitle}</p>
      </div>

      <div className="donut-layout">
        <div className="donut-svg-wrap">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="donut-svg"
            role="img"
            aria-label="Readings distribution by time slot donut chart"
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#F1E8DE"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => (
              <circle
                key={seg.slot}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={seg.dasharray}
                strokeDashoffset={seg.dashoffset}
                transform={`rotate(-90 ${center} ${center})`}
              >
                <title>
                  {`${seg.slotLabel}: ${seg.count} (${seg.percentage}%), avg ${formatOneDecimal(seg.average)} mg/dl`}
                </title>
              </circle>
            ))}
            <text x={center} y={center - 4} textAnchor="middle" className="donut-total">
              {total}
            </text>
            <text x={center} y={center + 15} textAnchor="middle" className="donut-total-label">
              {total === 1 ? 'reading' : 'readings'}
            </text>
          </svg>
        </div>

        <ul className="donut-legend">
          {breakdown.map((item) => {
            const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
            return (
              <li key={item.slot} className="donut-legend-item">
                <div className="donut-legend-left">
                  <span
                    className="daily-dot"
                    style={{ backgroundColor: SLOT_COLORS[item.slot] || '#0F766E' }}
                    aria-hidden="true"
                  />
                  <span className="donut-legend-label">{item.slotLabel}</span>
                </div>
                <div className="donut-legend-right">
                  <span className="donut-legend-count">
                    {item.count} ({pct}%)
                  </span>
                  <span className="donut-legend-avg">
                    {item.average !== null ? `avg ${formatOneDecimal(item.average)} mg/dl` : '—'}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
