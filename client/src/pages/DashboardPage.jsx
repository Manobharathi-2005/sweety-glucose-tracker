import { useCallback, useEffect, useState } from 'react';
import {
  createReading,
  deleteReading,
  getReadingsByDate,
  updateReading,
} from '../api/readingsApi';
import ConfirmModal from '../components/ConfirmModal';
import ReadingCard from '../components/ReadingCard';
import ReadingForm from '../components/ReadingForm';
import { useAuth } from '../context/AuthContext';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils';
import { SLOT_OPTIONS } from '../utils/slotLabels';

function formatDisplayName(name) {
  if (!name || typeof name !== 'string') {
    return '';
  }
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function DashboardPage() {
  const { token, user, logout } = useAuth();
  const todayString = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(todayString);
  const [readings, setReadings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [defaultSlot, setDefaultSlot] = useState('morning');
  const [editingReading, setEditingReading] = useState(null);
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReadings = useCallback(
    async (dateToLoad) => {
      if (!dateToLoad) {
        return;
      }

      setIsLoading(true);
      setLoadError('');
      try {
        const data = await getReadingsByDate(token, dateToLoad);
        setReadings(data.readings || []);
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setLoadError(err.message);
      } finally {
        setIsLoading(false);
      }
    },
    [token, logout]
  );

  useEffect(() => {
    loadReadings(selectedDate);
  }, [selectedDate, loadReadings]);

  function handleDateChange(nextDate) {
    setSelectedDate(nextDate);
    setEditingReading(null);
    setFormError('');
    setFormSuccess('');
  }

  function handleAddClick(slotValue) {
    setEditingReading(null);
    setDefaultSlot(slotValue);
    setFormError('');
    setFormSuccess('');
  }

  function handleEditClick(reading) {
    setEditingReading(reading);
    setFormError('');
    setFormSuccess('');
  }

  function handleCancelEdit() {
    setEditingReading(null);
    setFormError('');
  }

  async function handleFormSubmit(payload) {
    setFormError('');
    setFormSuccess('');
    setIsSubmitting(true);

    try {
      if (editingReading) {
        await updateReading(token, editingReading.id, payload);
        setFormSuccess('Reading updated successfully.');
        setEditingReading(null);
      } else {
        await createReading(token, payload);
        setFormSuccess('Reading added successfully.');
      }

      if (payload.readingDate !== selectedDate) {
        setSelectedDate(payload.readingDate);
      } else {
        await loadReadings(selectedDate);
      }
      return true;
    } catch (err) {
      if (err.status === 401) {
        logout();
        return false;
      }
      setFormError(err.message);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRequestDelete(reading) {
    setFormError('');
    setFormSuccess('');
    setReadingToDelete(reading);
  }

  function handleCancelDelete() {
    setReadingToDelete(null);
  }

  async function handleConfirmDelete() {
    if (!readingToDelete) {
      return;
    }

    setFormError('');
    setFormSuccess('');
    setIsSubmitting(true);

    try {
      await deleteReading(token, readingToDelete.id);
      if (editingReading && editingReading.id === readingToDelete.id) {
        setEditingReading(null);
      }
      setReadingToDelete(null);
      setFormSuccess('Reading deleted successfully.');
      await loadReadings(selectedDate);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setReadingToDelete(null);
      setFormError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const readingsBySlot = Object.fromEntries(
    readings.map((reading) => [reading.slot, reading])
  );

  // Neutral daily numeric summary computed strictly from loaded readings.
  const values = readings.map((r) => r.valueMgDl);
  const dailyCount = values.length;
  const dailyAvg =
    dailyCount > 0
      ? Math.round((values.reduce((sum, v) => sum + v, 0) / dailyCount) * 10) / 10
      : null;
  const progressPercent = Math.min((dailyCount / 4) * 100, 100);

  const rawFirstName = user?.name?.trim()?.split(/\s+/)[0];
  const firstName = formatDisplayName(rawFirstName);
  const greeting = firstName ? `Good day, ${firstName}` : "Today's glucose journey";
  const isToday = selectedDate === todayString;

  return (
    <main className="page-container">
      {/* Slim frosted top toolbar */}
      <header className="top-toolbar glass-panel">
        <div className="toolbar-titles">
          <h1>{greeting}</h1>
          <p className="toolbar-subtitle">
            {selectedDate ? formatDisplayDate(selectedDate) : 'Choose a date'}
          </p>
        </div>

        <div className="toolbar-controls">
          <div className="segmented-control" role="group" aria-label="Quick date switch">
            <button
              type="button"
              className={`segmented-item ${isToday ? 'active' : ''}`}
              onClick={() => handleDateChange(todayString)}
            >
              Today
            </button>
          </div>

          <div className="toolbar-date-field">
            <label htmlFor="dashboard-date" className="visually-hidden">
              Selected date
            </label>
            <input
              id="dashboard-date"
              type="date"
              value={selectedDate}
              onChange={(event) => handleDateChange(event.target.value)}
            />
          </div>
        </div>
      </header>

      {/* Summary panel */}
      <section className="summary-grid" aria-label="Daily summary">
        <div className="card glass-panel summary-progress-card">
          <div className="progress-label-row">
            <span className="progress-title">Readings completed</span>
            <span className="progress-count">{dailyCount} of 4 readings</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={dailyCount}
            aria-valuemin={0}
            aria-valuemax={4}
            aria-label="Daily readings completed"
          >
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="summary-caption">
            {dailyCount === 4
              ? 'All four daily slots are recorded for this date.'
              : `${4 - dailyCount} slot${4 - dailyCount === 1 ? '' : 's'} remaining for this date.`}
          </p>
        </div>

        <div className="card glass-panel summary-avg-card">
          <span className="summary-avg-label">Day&apos;s average</span>
          {dailyAvg !== null ? (
            <p className="summary-avg-value">
              {dailyAvg.toFixed(1)} <span className="reading-unit">mg/dl</span>
            </p>
          ) : (
            <p className="summary-avg-empty">No readings yet</p>
          )}
          <span className="summary-caption">
            {dailyCount === 0
              ? 'Add a reading to calculate the average.'
              : `From ${dailyCount} ${dailyCount === 1 ? 'reading' : 'readings'}.`}
          </span>
        </div>
      </section>

      {loadError && (
        <p className="feedback feedback-error page-feedback" role="alert">
          {loadError}
        </p>
      )}

      {/* Main widgets + inspector panel */}
      <div className="dashboard-workspace">
        <section className="slots-section" aria-label="Daily reading slots">
          {isLoading ? (
            <div className="card glass-panel loading-state" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading readings...</span>
            </div>
          ) : (
            <div className="slots-grid">
              {SLOT_OPTIONS.map((slot) => {
                const slotReading = readingsBySlot[slot.value] || null;
                return (
                  <ReadingCard
                    key={slot.value}
                    slotValue={slot.value}
                    slotLabel={slot.label}
                    slotHint={slot.hint}
                    reading={slotReading}
                    isEditing={Boolean(
                      editingReading && slotReading && editingReading.id === slotReading.id
                    )}
                    onAddClick={handleAddClick}
                    onEditClick={handleEditClick}
                    onDeleteClick={handleRequestDelete}
                    isBusy={isSubmitting}
                  />
                );
              })}
            </div>
          )}
        </section>

        <aside className="form-column">
          <ReadingForm
            selectedDate={selectedDate}
            defaultSlot={defaultSlot}
            editingReading={editingReading}
            onSubmit={handleFormSubmit}
            onCancelEdit={handleCancelEdit}
            isSubmitting={isSubmitting}
            errorMessage={formError}
            successMessage={formSuccess}
          />
        </aside>
      </div>

      <ConfirmModal
        isOpen={Boolean(readingToDelete)}
        title="Delete this reading?"
        message={
          readingToDelete
            ? `Remove your ${readingToDelete.slotLabel} reading of ${readingToDelete.valueMgDl} mg/dl on ${readingToDelete.readingDate}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete reading"
        cancelLabel="Cancel"
        isBusy={isSubmitting}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </main>
  );
}
