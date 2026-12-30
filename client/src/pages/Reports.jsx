import { lazy, Suspense, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { today } from '../dates.js';

// The chart library is large, so it is only downloaded when this page opens.
const MonthCharts = lazy(() => import('../components/MonthCharts.jsx'));

export default function Reports() {
  const [date, setDate] = useState(today);

  return (
    <>
      <PageHeader title="Reports" date={date} onDateChange={setDate} />
      {date ? (
        <>
          <ReportCard title="Daily" path={`/reports/daily?date=${date}`} />
          <div className="report-pair">
            <ReportCard title="Month to date" path={`/reports/month-to-date?date=${date}`} />
            <ReportCard title="Monthly (previous month)" path={`/reports/monthly?date=${date}`} />
          </div>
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
