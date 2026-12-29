// Dates are 'YYYY-MM-DD' text, the same as on the server and in date inputs.
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// Must match APP_TIMEZONE on the server, so both agree on what "today" is.
const TIMEZONE = 'Asia/Kolkata';

export function today() {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// '2026-10-15' becomes '15 Oct 2026'.
export function formatDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// Gives '1 Oct – 15 Oct 2026', or just '15 Oct 2026' for a single day.
export function formatRange(startDate, endDate) {
  if (startDate === endDate) return formatDate(endDate);
  const startWithoutYear = formatDate(startDate).slice(0, -5);
  return `${startWithoutYear} – ${formatDate(endDate)}`;
}
