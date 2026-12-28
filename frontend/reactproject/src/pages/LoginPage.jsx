import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './LoginPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });
  const set = (k, v) => { setForm({ ...form, [k]: v }); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/login/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email.trim().toLowerCase(), password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Invalid email or password.'); return; }
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);
      navigate('/dashboard');
    } catch { setError('Could not connect to the server.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      <aside className="login-left">
        <div className="logo"><span className="logo-icon">⛨</span> ShipSure</div>
        <div>
          <h1>Stop paying for parcels that come back.</h1>
          <p>Every COD order that returns costs you twice. ShipSure predicts which orders will fail, before you pack them.</p>
        </div>
        <div className="left-stats">
          <div><strong>3 models</strong><span>RTO · Return · Fraud</span></div>
          <div><strong>Seller-only</strong><span>GST-verified accounts</span></div>
        </div>
      </aside>
      <main className="login-right">
        <form className="login-card" onSubmit={submit}>
          <p className="step-text">WELCOME BACK</p>
          <h2>Log in to your account</h2>
          <p className="card-sub">Enter your email and password to continue.</p>
          <div className="field">
            <label>Work email</label>
            <input type="email" placeholder="you@business.in" value={form.email} onChange={e => set('email', e.target.value)} required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" placeholder="Enter your password" value={form.password} onChange={e => set('password', e.target.value)} required />
          </div>
          {error && <span className="error">{error}</span>}
          <button className="login-btn" disabled={loading}>{loading ? 'Logging in...' : 'Log in'}</button>
          <p className="signup-text">New to ShipSure? <Link to="/signup">Create account</Link></p>
        </form>
      </main>
    </div>
  );
}