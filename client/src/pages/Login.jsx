import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import Field from '../components/Field.jsx';
import { useForm } from '../useForm.js';

export default function Login() {
  const { login, notice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { saving, handleSubmit, errorFor } = useForm(() => login(email, password));

  const formError = errorFor(undefined);

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate>
        <h1>Log in</h1>
        {notice && !formError && <p className="notice">{notice}</p>}
        {formError && <p className="error" role="alert">{formError}</p>}
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="wide" disabled={saving}>{saving ? 'Logging in…' : 'Log in'}</button>
        <p>
          New to Sweety? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
