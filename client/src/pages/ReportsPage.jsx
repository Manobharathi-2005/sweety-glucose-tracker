import { useCallback, useEffect, useState } from 'react';
import { getReportsByDate } from '../api/reportsApi';
import BrandLogo from '../components/BrandLogo';
import ReportCard from '../components/ReportCard';
import { SlotDonutChart, TrendLineChart } from '../components/ReportCharts';
import { useAuth } from '../context/AuthContext';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils';
import { SLOT_LABELS } from '../utils/slotLabels';

const PERIOD_VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'daily', label: 'Daily' },
  { id: 'monthToDate', label: 'Month-to-date' },
  { id: 'monthly', label: 'Monthly' },
];

export default function ReportsPage() {
  const { token, logout } = useAuth();
  const todayString = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(todayString);
  const [periodView, setPeriodView] = useState('all');
  const [reports, setReports] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadReports = useCallback(
    async (dateToLoad) => {
      if (!dateToLoad) {
        return;
      }

      setIsLoading(true);
      setErrorMessage('');
      try {
        const data = await getReportsByDate(token, dateToLoad);
        setReports(data);
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setErrorMessage(err.message);
        setReports(null);
      } finally {
        setIsLoading(false);
      }
    },
    [token, logout]
  );

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  const dailyReadings = reports?.daily?.readings || [];
  const isSingleCard = periodView !== 'all';

  return (
    <main className="page-container">
      {/* Slim frosted top toolbar */}
      <header className="top-toolbar glass-panel">
        <div className="toolbar-titles">
          <h1>Reports</h1>
          <p className="toolbar-subtitle">
            {selectedDate
              ? `Summaries relative to ${formatDisplayDate(selectedDate)}`
              : 'Pick a date to generate reports'}
          </p>
        </div>

        <div className="toolbar-controls">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setSelectedDate(todayString)}
          >
            Today
          </button>

          <div className="toolbar-date-field">
            <label htmlFor="report-date" className="visually-hidden">
              Selected date
            </label>
            <input
              id="report-date"
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </div>
        </div>
      </header>

      {/* Segmented period filter (UI-only focus; keeps all calculations unchanged) */}
      <div className="reports-filter-row">
        <div className="segmented-control" role="tablist" aria-label="Report period view">
          {PERIOD_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              role="tab"
              aria-selected={periodView === view.id}
              className={`segmented-item ${periodView === view.id ? 'active' : ''}`}
              onClick={() => setPeriodView(view.id)}
            >
              {view.label}
            </button>
          ))}
        </div>
      </div>

      {errorMessage && (
        <p className="feedback feedback-error page-feedback" role="alert">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <div className="card glass-panel loading-state" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>Loading reports...</span>
        </div>
      ) : (
        reports && (
          <>
            <section
              className={`reports-grid ${isSingleCard ? 'reports-grid-single' : ''}`}
              aria-label="Summary reports"
            >
              {(periodView === 'all' || periodView === 'daily') && (
                <ReportCard
                  title="Daily"
                  subtitle="Selected date only"
                  report={reports.daily}
                  accent="teal"
                />
              )}
              {(periodView === 'all' || periodView === 'monthToDate') && (
                <ReportCard
                  title="Month-to-date"
                  subtitle="1st of month through selected date"
                  report={reports.monthToDate}
                  accent="coral"
                />
              )}
              {(periodView === 'all' || periodView === 'monthly') && (
                <ReportCard
                  title="Monthly"
                  subtitle="Complete previous calendar month"
                  report={reports.monthly}
                  accent="mint"
                />
              )}
            </section>

            <section className="card glass-panel daily-list-card" aria-labelledby="daily-list-title">
              <div className="section-header">
                <div>
                  <h2 id="daily-list-title">Daily readings</h2>
                  <p className="report-subtitle">{reports.daily.startDate}</p>
                </div>
                <span className="slot-badge badge-empty">
                  {dailyReadings.length} {dailyReadings.length === 1 ? 'reading' : 'readings'}
                </span>
              </div>

              {dailyReadings.length === 0 ? (
                <div className="report-empty">
                  <BrandLogo variant="muted" markOnly />
                  <p>No readings found for this period.</p>
                </div>
              ) : (
                <ul className="native-list">
                  {dailyReadings.map((reading) => (
                    <li key={reading.id} className="native-list-row">
                      <span className="daily-slot-label">
                        <span className={`daily-dot daily-dot-${reading.slot}`} aria-hidden="true" />
                        {reading.slotLabel || SLOT_LABELS[reading.slot] || reading.slot}
                      </span>
                      <span className="daily-reading-value">
                        {reading.valueMgDl} <span className="reading-unit">mg/dl</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="charts-grid" aria-label="Analysis charts">
              <TrendLineChart
                title="Month-to-date trend"
                subtitle="Daily average glucose (mg/dl)"
                points={reports.analysis?.monthToDateTrend || []}
              />
              <SlotDonutChart
                title="Readings by slot"
                subtitle="Share and average across month-to-date"
                breakdown={reports.analysis?.slotBreakdown || []}
              />
            </section>
          </>
        )
      )}
    </main>
  );
}
