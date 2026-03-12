import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const data = await login(form);
      setAuth(data.access_token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#0f172a',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif',
    }}>
      <div style={{
        background: '#1e293b', border: '1px solid #334155',
        borderRadius: 12, padding: 40, width: 380,
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>🔐</div>
          <h1 style={{ color: '#f1f5f9', margin: 0, fontSize: 24 }}>Sign In</h1>
          <p style={{ color: '#64748b', margin: '8px 0 0' }}>Three-Tier Secure App</p>
        </div>
        {error && (
          <div style={{ background: '#ef444420', border: '1px solid #ef444440', color: '#fca5a5', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 14 }}>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          {['username', 'password'].map(field => (
            <div key={field} style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: 13, marginBottom: 6, textTransform: 'capitalize' }}>{field}</label>
              <input
                type={field === 'password' ? 'password' : 'text'}
                value={(form as any)[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
                style={{
                  width: '100%', background: '#0f172a', border: '1px solid #334155',
                  borderRadius: 8, padding: '10px 14px', color: '#f1f5f9',
                  fontSize: 14, boxSizing: 'border-box',
                }}
                required
              />
            </div>
          ))}
          <button type="submit" disabled={loading} style={{
            width: '100%', background: '#2563eb', color: '#fff',
            border: 'none', borderRadius: 8, padding: '12px',
            fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, marginTop: 8,
          }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={{ color: '#64748b', textAlign: 'center', marginTop: 20, fontSize: 13 }}>
          No account? <Link to="/register" style={{ color: '#60a5fa' }}>Register</Link>
        </p>
        <div style={{ borderTop: '1px solid #334155', marginTop: 20, paddingTop: 16, fontSize: 12, color: '#475569' }}>
          <strong style={{ color: '#64748b' }}>Default admin:</strong> admin / admin123
        </div>
      </div>
    </div>
  );
}
