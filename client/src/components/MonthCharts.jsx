import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SLOT_LABELS } from '../constants.js';
import { formatDate, formatRange } from '../dates.js';
import { useApi } from '../useApi.js';
import { SlotIcon } from './Icons.jsx';

// Gives one item for every day from the 1st to the selected date, such as
// { day: 3, date: '2026-10-03', after_lunch: 140 }. A slot with no reading is
// left out, so the line has a gap there instead of an invented value.
function groupByDay(readings, date) {
  const month = date.slice(0, 7);
  const lastDay = Number(date.slice(8));
  const days = Array.from({ length: lastDay }, (_, index) => ({
    day: index + 1,
    date: `${month}-${String(index + 1).padStart(2, '0')}`,
  }));
  for (const { date: readingDate, slot, value } of readings) {
    days[Number(readingDate.slice(8)) - 1][slot] = value;
  }
  return days;
}

// All four charts use the same scale, so they can be compared fairly.
function sharedScale(readings) {
  const values = readings.map((reading) => reading.value);
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  return [Math.max(0, Math.floor(lowest / 20) * 20 - 20), Math.ceil(highest / 20) * 20 + 20];
}

function SlotChart({ slot, days, scale }) {
  const label = SLOT_LABELS[slot];
  return (
    <figure>
      <figcaption>
        <SlotIcon slot={slot} /> {label}
      </figcaption>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={days} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e4e9ed" />
          <XAxis
            dataKey="day"
            type="number"
            domain={[1, 'dataMax']}
            allowDecimals={false}
            tick={{ fontSize: 12, fill: '#5a6875' }}
            tickLine={false}
            stroke="#b8c2cb"
          />
          <YAxis
            domain={scale}
            width={36}
            tick={{ fontSize: 12, fill: '#5a6875' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            labelFormatter={(_day, items) => formatDate(items[0].payload.date)}
            formatter={(value) => `${value} mg/dl`}
            itemStyle={{ color: '#1f2933' }}
          />
          <Line
            dataKey={slot}
            name={label}
            stroke="#0b6e69"
            strokeWidth={2}
            dot={{ r: 2, fill: '#0b6e69' }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}

// Shows the month's readings as one small line chart for each time slot.
export default function MonthCharts({ date }) {
  const startDate = `${date.slice(0, 7)}-01`;
  const { data, error } = useApi(`/readings?from=${startDate}&to=${date}`);
  const readings = data?.readings ?? [];

  return (
    <section className="card">
      <h2>Readings over the month</h2>
      <p className="muted">
        {formatRange(startDate, date)}, in mg/dl. A gap means there was no reading that day.
      </p>
      {error && <p className="error" role="alert">{error.message}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && readings.length === 0 && <p className="empty">No readings in this period yet.</p>}
      {readings.length > 0 && (
        <div className="charts">
          {Object.keys(SLOT_LABELS).map((slot) => (
            <SlotChart
              key={slot}
              slot={slot}
              days={groupByDay(readings, date)}
              scale={sharedScale(readings)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
