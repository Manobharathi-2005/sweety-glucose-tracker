function SlotIcon({ slot }) {
  switch (slot) {
    case 'morning':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v2" />
          <path d="m4.93 10.93 1.41 1.41" />
          <path d="M2 18h20" />
          <path d="m19.07 10.93-1.41 1.41" />
          <path d="M22 22H2" />
          <path d="M8 18a4 4 0 0 1 8 0" />
        </svg>
      );
    case 'after_breakfast':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <line x1="6" x2="6" y1="2" y2="4" />
          <line x1="10" x2="10" y1="2" y2="4" />
          <line x1="14" x2="14" y1="2" y2="4" />
        </svg>
      );
    case 'after_lunch':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      );
  }
}

export default function ReadingCard({
  slotLabel,
  slotHint,
  slotValue,
  reading,
  isEditing,
  onAddClick,
  onEditClick,
  onDeleteClick,
  isBusy,
}) {
  return (
    <article
      className={`slot-card slot-tint-${slotValue} ${reading ? 'slot-card-filled' : 'slot-card-empty'} ${isEditing ? 'slot-card-editing' : ''}`}
    >
      <div className="slot-card-header">
        <div className="slot-title-group">
          <span className={`slot-icon-pill slot-icon-${slotValue}`} aria-hidden="true">
            <SlotIcon slot={slotValue} />
          </span>
          <div>
            <h3>{slotLabel}</h3>
            {slotHint && <p className="slot-hint">{slotHint}</p>}
          </div>
        </div>

        <span className={`slot-badge ${reading ? 'badge-saved' : 'badge-empty'}`}>
          {reading ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Recorded</span>
            </>
          ) : (
            <span>Not added yet</span>
          )}
        </span>
      </div>

      {reading ? (
        <div className="slot-body">
          <p className="reading-value">
            {reading.valueMgDl} <span className="reading-unit">mg/dl</span>
          </p>
          <div className="slot-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onEditClick(reading)}
              disabled={isBusy}
              aria-label={`Edit ${slotLabel} reading`}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDeleteClick(reading)}
              disabled={isBusy}
              aria-label={`Delete ${slotLabel} reading`}
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="slot-body">
          <p className="empty-slot-text">Tap below to record this slot for the day.</p>
          <div className="slot-actions">
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onAddClick(slotValue)}
              disabled={isBusy}
              aria-label={`Add ${slotLabel} reading`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Add reading</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
