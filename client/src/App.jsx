import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { Logo } from './components/Icons.jsx';
import History from './pages/History.jsx';
import Login from './pages/Login.jsx';
import Readings from './pages/Readings.jsx';
import Register from './pages/Register.jsx';
import Reports from './pages/Reports.jsx';

function Header() {
  const { user, logout } = useAuth();
  // The login and sign up pages show the brand in their own panel.
  if (!user) return null;

  return (
    <header>
      <strong className="brand">
        <Logo /> Sweety
      </strong>
      <nav>
        <NavLink to="/readings">Readings</NavLink>
        <NavLink to="/history">History</NavLink>
        <NavLink to="/reports">Reports</NavLink>
        <span className="user">{user.name}</span>
        <button className="secondary" onClick={logout}>
          Log out
        </button>
      </nav>
    </header>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <>
      <Header />
      <main className={user ? undefined : 'full'}>
        {user ? (
          // The key reloads the page's data if the user changes.
          <Routes key={user.id}>
            <Route path="/readings" element={<Readings />} />
            <Route path="/history" element={<History />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="/readings" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        )}
      </main>
    </>
  );
}
