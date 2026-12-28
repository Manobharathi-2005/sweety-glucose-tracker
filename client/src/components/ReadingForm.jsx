import { useEffect, useState } from 'react';
import { SLOT_OPTIONS } from '../utils/slotLabels';

export default function ReadingForm({
  selectedDate,
  defaultSlot,
  editingReading,
  onSubmit,
  onCancelEdit,
  isSubmitting,
  errorMessage,
  successMessage,
}) {
  const [readingDate, setReadingDate] = useState(selectedDate);
  const [slot, setSlot] = useState(defaultSlot || 'morning');
  const [valueInput, setValueInput] = useState('');

  // Keep form synced when user clicks Edit on a card, picks a slot, or changes the date picker.
  useEffect(() => {
    if (editingReading) {
      setReadingDate(editingReading.readingDate);
      setSlot(editingReading.slot);
      setValueInput(String(editingReading.valueMgDl));
    } else {
      setReadingDate(selectedDate);
      setSlot(defaultSlot || 'morning');
      setValueInput('');
    }
  }, [editingReading, selectedDate, defaultSlot]);

  async function handleSubmit(event) {
    event.preventDefault();

    // Pass empty string as "" so the backend returns its exact missing-value message.
    // Non-empty strings are sent cleanly so backend validates integers and 40-600 range.
    const trimmedValue = valueInput.trim();
    const payload = {
      readingDate,
      slot,
      valueMgDl: trimmedValue === '' ? '' : trimmedValue,
    };

    const succeeded = await onSubmit(payload);
    if (succeeded && !editingReading) {
      setValueInput('');
    }
  }

  return (
    <section
      className={`card glass-panel inspector-card form-card ${editingReading ? 'form-card-editing' : ''}`}
      aria-labelledby="reading-form-title"
    >
      <div className="section-header">
        <div className="form-title-wrap">
          <h2 id="reading-form-title">
            {editingReading ? 'Edit reading' : 'Add reading'}
          </h2>
          {editingReading && <span className="editing-pill">Editing</span>}
        </div>
        {editingReading && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onCancelEdit}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
      </div>

      <p className="form-intro">
        {editingReading
          ? 'Update the date, slot, or value below and save your changes.'
          : 'Log a reading for any of the four daily slots.'}
      </p>

      <div className="hairline-divider inspector-divider" />

      {/* noValidate allows every invalid input to reach the backend and show exact API errors */}
      <form className="reading-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            name="readingDate"
            type="date"
            value={readingDate}
            onChange={(event) => setReadingDate(event.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            name="slot"
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
          >
            {SLOT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="reading-value">Glucose value</label>
          <div className="input-suffix-wrap">
            <input
              id="reading-value"
              name="valueMgDl"
              type="number"
              step="any"
              placeholder="e.g. 120"
              value={valueInput}
              onChange={(event) => setValueInput(event.target.value)}
            />
            <span className="input-suffix" aria-hidden="true">
              mg/dl
            </span>
          </div>
          <span className="helper-text">Whole numbers from 40 to 600 mg/dl.</span>
        </div>

        {errorMessage && (
          <p className="feedback feedback-error" role="alert">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p className="feedback feedback-success" role="status">
            {successMessage}
          </p>
        )}

        <div className="form-actions-stack">
          <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <span className="spinner spinner-sm spinner-light" aria-hidden="true" />
                <span>{editingReading ? 'Saving...' : 'Adding...'}</span>
              </>
            ) : editingReading ? (
              'Save changes'
            ) : (
              'Add reading'
            )}
          </button>

          {editingReading && (
            <button
              type="button"
              className="btn btn-outline btn-block"
              onClick={onCancelEdit}
              disabled={isSubmitting}
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
