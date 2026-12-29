import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Field from '../components/Field.jsx';
import { useForm } from '../useForm.js';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { saving, handleSubmit, errorFor } = useForm(() => register(name, email, password));

  const formError = errorFor(undefined);

  return (
    <form className="card auth" onSubmit={handleSubmit} noValidate>
      <h1>Create your account</h1>
      {formError && <p className="error" role="alert">{formError}</p>}
      <Field
        label="Name"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errorFor('name')}
      />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errorFor('email')}
      />
      <Field
        label="Password (at least 8 characters)"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errorFor('password')}
      />
      <button disabled={saving}>{saving ? 'Creating account…' : 'Sign up'}</button>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </form>
  );
}
