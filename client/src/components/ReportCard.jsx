import { formatRange } from '../dates.js';
import { useApi } from '../useApi.js';
import ReadingList from './ReadingList.jsx';

function Stat({ label, value, main }) {
  return (
    <div className={main ? 'main-stat' : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Loads one report and shows its numbers. Only the daily report has a list.
export default function ReportCard({ title, path }) {
  const { data: report, error } = useApi(path);

  return (
    <section className="card">
      <h2>{title}</h2>
      {error && <p className="error" role="alert">{error.message}</p>}
      {!report && !error && <p className="muted">Loading…</p>}
      {report && (
        <>
          <p className="muted">{formatRange(report.startDate, report.endDate)}</p>
          {report.count === 0 ? (
            <p className="empty">No readings in this period yet.</p>
          ) : (
            <dl className="stats">
              <Stat main label="Average (mg/dl)" value={report.average.toFixed(1)} />
              <Stat label="Highest" value={report.highest} />
              <Stat label="Lowest" value={report.lowest} />
              <Stat label="Readings" value={report.count} />
            </dl>
          )}
          {report.readings && <ReadingList readings={report.readings} />}
        </>
      )}
    </section>
  );
}
