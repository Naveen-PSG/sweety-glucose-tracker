// Small line icons. They are decoration only, so screen readers skip them.
function Icon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const SLOT_SHAPES = {
  // Sunrise
  morning_fasting: (
    <path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.6 9.6l2 1.6M19.4 9.6l-2 1.6" />
  ),
  // Cup
  after_breakfast: (
    <path d="M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 4v2.5M12.5 4v2.5" />
  ),
  // Midday sun
  after_lunch: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </>
  ),
  // Moon
  after_dinner: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
};

export function SlotIcon({ slot }) {
  return (
    <span className={`slot-icon ${slot}`}>
      <Icon>{SLOT_SHAPES[slot]}</Icon>
    </span>
  );
}

export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path d="M12 2.5s7 7.4 7 12.1a7 7 0 0 1-14 0C5 9.9 12 2.5 12 2.5z" fill="currentColor" />
      <path
        d="M8 15h2l1.4-3 1.8 5 1.2-2H16"
        fill="none"
        stroke="var(--logo-line)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
