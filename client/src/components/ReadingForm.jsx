import { useState } from 'react';
import { api } from '../api.js';
import { SLOT_LABELS } from '../constants.js';
import { useForm } from '../useForm.js';
import Field from './Field.jsx';

// Adds a reading for the given date, or edits an existing reading.
export default function ReadingForm({ reading, date: selectedDate, onSaved, onCancel }) {
  const [editedDate, setEditedDate] = useState(reading?.date);
  const [slot, setSlot] = useState(reading?.slot ?? 'morning_fasting');
  const [value, setValue] = useState(reading ? String(reading.value) : '');
  const date = reading ? editedDate : selectedDate;

  const { saving, handleSubmit, errorFor } = useForm(async () => {
    await api(reading ? `/readings/${reading.id}` : '/readings', {
      method: reading ? 'PUT' : 'POST',
      body: { date, slot, value },
    });
    if (!reading) setValue('');
    onSaved();
  });

  // The add form has no date field, so its date errors go above the form.
  const formError = errorFor(undefined) || (!reading && errorFor('date'));

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && <p className="error" role="alert">{formError}</p>}
      <div className="form-row">
        {reading && (
          <Field
            label="Date"
            type="date"
            value={editedDate}
            onChange={(e) => setEditedDate(e.target.value)}
            error={errorFor('date')}
          />
        )}
        <Field
          label="Time slot"
          as="select"
          value={slot}
          onChange={(e) => setSlot(e.target.value)}
          error={errorFor('slot')}
        >
          {Object.entries(SLOT_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Field>
        <Field
          label="Glucose (mg/dl)"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={errorFor('value')}
        />
      </div>
      <div className="actions">
        <button disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
