import { SLOT_LABELS } from '../constants.js';

// Shows readings by slot. The edit and delete buttons only appear when
// onEdit and onDelete are given. renderEditor can replace a row with a form.
export default function ReadingList({ readings, onEdit, onDelete, renderEditor }) {
  return (
    <ul className="readings">
      {readings.map((reading) => {
        const label = SLOT_LABELS[reading.slot];
        const editor = renderEditor?.(reading);
        return (
          <li key={reading.id}>
            {editor || (
              <div className="reading">
                <span className="slot">{label}</span>
                <strong>{reading.value} mg/dl</strong>
                {onEdit && (
                  <button
                    className="secondary"
                    aria-label={`Edit ${label}`}
                    onClick={() => onEdit(reading)}
                  >
                    Edit
                  </button>
                )}
                {onDelete && (
                  <button
                    className="danger"
                    aria-label={`Delete ${label}`}
                    onClick={() => onDelete(reading)}
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
