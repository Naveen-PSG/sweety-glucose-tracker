import { Logo } from './Icons.jsx';

// The login and sign up pages: a brand panel beside the form.
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth-brand">
        <p className="brand">
          <Logo /> Sweety
        </p>
        <div>
          <p className="tagline">Four readings a day. One clear picture.</p>
          <p>Record your blood glucose and see how your day and month are going.</p>
        </div>
        <svg className="auth-line" viewBox="0 0 400 120" aria-hidden="true">
          <path d="M0 84C25 84 30 40 60 40S110 88 150 88S200 26 240 26S290 66 330 66S380 50 400 50" />
          <circle cx="60" cy="40" r="6" />
          <circle cx="150" cy="88" r="6" />
          <circle cx="240" cy="26" r="6" />
          <circle cx="330" cy="66" r="6" />
        </svg>
      </section>
      <section className="auth-form">{children}</section>
    </div>
  );
}
