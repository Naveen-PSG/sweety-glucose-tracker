import { useState } from 'react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingList from '../components/ReadingList.jsx';
import { SLOT_LABELS } from '../constants.js';
import { formatDate, today } from '../dates.js';
import { useApi } from '../useApi.js';

function DayReadings({ date }) {
  const { data, error, reload } = useApi(`/readings?date=${date}`);
  const [editingId, setEditingId] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  async function handleDelete(reading) {
    if (!window.confirm(`Delete the ${SLOT_LABELS[reading.slot]} reading?`)) return;
    setDeleteError('');
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
    } catch (err) {
      setDeleteError(err.message);
    }
    reload();
  }

  function handleEdited() {
    setEditingId(null);
    reload();
  }

  const renderEditor = (reading) =>
    reading.id === editingId && (
      <ReadingForm
        reading={reading}
        onSaved={handleEdited}
        onCancel={() => setEditingId(null)}
      />
    );

  return (
    <>
      <section className="card">
        <h2>Add a reading for {formatDate(date)}</h2>
        <ReadingForm date={date} onSaved={reload} />
      </section>

      <section className="card">
        <h2>Readings on {formatDate(date)}</h2>
        {deleteError && <p className="error" role="alert">{deleteError}</p>}
        {error && <p className="error" role="alert">{error.message}</p>}
        {!data && !error && <p className="muted">Loading…</p>}
        {data?.readings.length === 0 && (
          <p className="muted">No readings for this date yet.</p>
        )}
        {data && (
          <ReadingList
            readings={data.readings}
            onEdit={(reading) => setEditingId(reading.id)}
            onDelete={handleDelete}
            renderEditor={renderEditor}
          />
        )}
      </section>
    </>
  );
}

export default function Readings() {
  const [date, setDate] = useState(today);

  return (
    <>
      <h1>Readings</h1>
      <div className="date-picker">
        <Field
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      {/* The key gives each date a fresh form, with no leftover errors. */}
      {date ? <DayReadings key={date} date={date} /> : <p>Please choose a date.</p>}
    </>
  );
}
