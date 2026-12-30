import { useState } from 'react';
import { SlotIcon } from '../components/Icons.jsx';
import { SLOT_LABELS } from '../constants.js';
import { formatDate } from '../dates.js';
import { useApi } from '../useApi.js';

const PAGE_SIZE = 20;

// Lists all readings, newest first, one page at a time.
export default function History() {
  const [page, setPage] = useState(1);
  const { data, error } = useApi(`/readings?page=${page}&limit=${PAGE_SIZE}`);
  const pageCount = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : null;

  return (
    <>
      <h1>History</h1>
      <section className="card">
        {error && <p className="error" role="alert">{error.message}</p>}
        {!data && !error && <p className="muted">Loading…</p>}
        {data?.total === 0 && <p className="empty">You have not added any readings yet.</p>}
        {data?.total > 0 && (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Time slot</th>
                <th className="number">mg/dl</th>
              </tr>
            </thead>
            <tbody>
              {data.readings.map((reading) => (
                <tr key={reading.id}>
                  <td>{formatDate(reading.date)}</td>
                  <td>
                    <span className="slot-cell">
                      <SlotIcon slot={reading.slot} /> {SLOT_LABELS[reading.slot]}
                    </span>
                  </td>
                  <td className="number">
                    <strong>{reading.value}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="pager">
        <button
          className="secondary"
          disabled={!data || page === 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </button>
        <span>{data ? `Page ${page} of ${pageCount}` : `Page ${page}`}</span>
        <button
          className="secondary"
          disabled={!data || page >= pageCount}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
