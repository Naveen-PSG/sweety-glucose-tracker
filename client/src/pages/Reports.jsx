import { lazy, Suspense, useState } from 'react';
import Field from '../components/Field.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { today } from '../dates.js';

// The chart library is large, so it is only downloaded when this page opens.
const MonthCharts = lazy(() => import('../components/MonthCharts.jsx'));

export default function Reports() {
  const [date, setDate] = useState(today);

  return (
    <>
      <h1>Reports</h1>
      <div className="date-picker">
        <Field
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      {date ? (
        <>
          <p className="muted">Glucose values are in mg/dl.</p>
          <ReportCard title="Daily" path={`/reports/daily?date=${date}`} />
          <ReportCard title="Month to date" path={`/reports/month-to-date?date=${date}`} />
          <ReportCard title="Monthly (previous month)" path={`/reports/monthly?date=${date}`} />
          <Suspense fallback={<p className="muted">Loading charts…</p>}>
            <MonthCharts date={date} />
          </Suspense>
        </>
      ) : (
        <p>Please choose a date.</p>
      )}
    </>
  );
}
