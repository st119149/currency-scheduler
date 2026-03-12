import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function RegisterPage() {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const data = await register(form);
      setAuth(data.access_token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const fields = [
    { key: 'username', label: 'Username', type: 'text' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'password', label: 'Password', type: 'password' },
  ];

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
          <div style={{ fontSize: 40, marginBottom: 8 }}>👤</div>
          <h1 style={{ color: '#f1f5f9', margin: 0, fontSize: 24 }}>Register</h1>
          <p style={{ color: '#64748b', margin: '8px 0 0' }}>Create your account (Viewer role)</p>
        </div>
        {error && (
          <div style={{ background: '#ef444420', border: '1px solid #ef444440', color: '#fca5a5', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 14 }}>
            {Array.isArray(error) ? error.join(', ') : String(error)}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          {fields.map(({ key, label, type }) => (
            <div key={key} style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: 13, marginBottom: 6 }}>{label}</label>
              <input
                type={type}
                value={(form as any)[key]}
                onChange={e => setForm({ ...form, [key]: e.target.value })}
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
            width: '100%', background: '#7c3aed', color: '#fff',
            border: 'none', borderRadius: 8, padding: '12px',
            fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, marginTop: 8,
          }}>
            {loading ? 'Registering...' : 'Create Account'}
          </button>
        </form>
        <p style={{ color: '#64748b', textAlign: 'center', marginTop: 20, fontSize: 13 }}>
          Have an account? <Link to="/login" style={{ color: '#60a5fa' }}>Login</Link>
        </p>
      </div>
    </div>
  );
}
