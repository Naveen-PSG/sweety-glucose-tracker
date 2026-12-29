// Dates are handled as 'YYYY-MM-DD' text, so they never shift between timezones.
// This format also sorts correctly, so dates can be compared with < and >.

export function isValidDate(text) {
  if (typeof text !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  // JavaScript turns 30 Feb into 2 Mar, so check that the date did not change.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

export function todayIn(timezone, now = new Date()) {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function monthToDateRange(date) {
  return { startDate: `${date.slice(0, 7)}-01`, endDate: date };
}

export function previousMonthRange(date) {
  const [year, month] = date.split('-').map(Number);
  const toText = (d) => d.toISOString().slice(0, 10);
  return {
    // JavaScript months start at 0, so "month - 2" is the previous month.
    startDate: toText(new Date(Date.UTC(year, month - 2, 1))),
    // Day 0 of a month is the last day of the month before it.
    endDate: toText(new Date(Date.UTC(year, month - 1, 0))),
  };
}
