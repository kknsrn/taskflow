import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLoginMutation, useRegisterMutation } from '../features/auth/authApi';
import { setCredentials } from '../features/auth/authSlice';
import { useAppDispatch } from '../app/store';
import { errorMessage } from '../app/api';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const [form, setForm] = useState<Record<string, string>>({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [login, loginState] = useLoginMutation();
  const [register, registerState] = useRegisterMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from || '/';

  const update = (k: string) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const data = isLogin
        ? await login({ email: form.email, password: form.password }).unwrap()
        : await register(form).unwrap();
      dispatch(setCredentials(data));
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const loading = loginState.isLoading || registerState.isLoading;

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={onSubmit}>
        <h1>{isLogin ? 'Welcome back' : 'Create account'}</h1>
        {!isLogin && (
          <label>
            Name
            <input value={form.name} onChange={update('name')} required minLength={2} />
          </label>
        )}
        <label>
          Email
          <input type="email" value={form.email} onChange={update('email')} required />
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={update('password')} required minLength={6} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={loading}>
          {loading ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
        </button>
        <p className="muted">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <Link to={isLogin ? '/register' : '/login'}>{isLogin ? 'Sign up' : 'Log in'}</Link>
        </p>
      </form>
    </div>
  );
}
