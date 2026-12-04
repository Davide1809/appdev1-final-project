import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function AuthPage({ mode, onAuth }) {
  const register = mode === 'register';
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (register && form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      if (register) {
        await api.register(form);
      }
      const body = await api.login({ username: form.username, password: form.password });
      onAuth(body.user);
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div className="brand auth-brand"><span className="brand-mark">I</span> Inventory</div>
        <div>
          <p className="eyebrow">Small shop, clear stock</p>
          <h1>Everything you sell, neatly accounted for.</h1>
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
          <p>{register ? 'Start organizing your inventory.' : 'Sign in to manage your inventory.'}</p>
          {error && <div className="alert" role="alert">{error}</div>}
          <label>Username<input name="username" value={form.username} onChange={update} required /></label>
          {register && <label>Email<input name="email" type="email" value={form.email} onChange={update} required /></label>}
          <label>Password<input name="password" type="password" minLength={6} value={form.password} onChange={update} required /></label>
          {register && <label>Confirm password<input name="confirmPassword" type="password" minLength={6} value={form.confirmPassword} onChange={update} required /></label>}
          <button className="primary" disabled={submitting}>{submitting ? 'Please wait...' : register ? 'Create account' : 'Sign in'}</button>
          <p className="auth-switch">{register ? 'Already have an account?' : 'New to Inventory?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></p>
        </form>
      </section>
    </div>
  );
}
