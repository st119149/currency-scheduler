import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getLatestRates, getMe } from '../services/api';

const Card: React.FC<{ title: string; icon: string; desc: string; to: string; color: string }> = ({ title, icon, desc, to, color }) => (
  <Link to={to} style={{ textDecoration: 'none' }}>
    <div style={{
      background: '#1e293b', border: `1px solid ${color}40`,
      borderRadius: 12, padding: 24, cursor: 'pointer',
      transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: 12,
    }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = color)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = color + '40')}
    >
      <div style={{ fontSize: 32 }}>{icon}</div>
      <div>
        <div style={{ color: '#f1f5f9', fontWeight: 600, fontSize: 16 }}>{title}</div>
        <div style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{desc}</div>
      </div>
    </div>
  </Link>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [latestRates, setLatestRates] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    getLatestRates().then(setLatestRates).catch(() => {});
    getMe().then(setProfile).catch(() => {});
  }, []);

  const roleColor = { admin: '#ef4444', moderator: '#f59e0b', viewer: '#22c55e' }[user?.role || 'viewer'];

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ color: '#f1f5f9', margin: 0, fontSize: 28, fontWeight: 700 }}>
          Welcome back, {user?.username} 👋
        </h1>
        <p style={{ color: '#64748b', margin: '8px 0 0' }}>
          You are logged in as <span style={{ color: roleColor, fontWeight: 600 }}>{user?.role}</span>
        </p>
      </div>

      {/* Feature cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 32 }}>
        <Card title="Digital Signature" icon="✍️" desc="RSA-2048 client/server signing & verification" to="/signature" color="#7c3aed" />
        <Card title="Exchange Rates" icon="💱" desc="CNB Czech koruna rates, sync & reports" to="/exchange-rates" color="#2563eb" />
        {(user?.role === 'admin' || user?.role === 'moderator') && (
          <Card title="User Management" icon="👥" desc="Manage users and roles" to="/users" color="#f59e0b" />
        )}
      </div>

      {/* Latest rates table */}
      {latestRates.length > 0 && (
        <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 24 }}>
          <h2 style={{ color: '#f1f5f9', margin: '0 0 16px', fontSize: 18 }}>
            Latest Exchange Rates (CZK per 1 unit)
            <span style={{ color: '#64748b', fontSize: 13, fontWeight: 400, marginLeft: 8 }}>
              {latestRates[0]?.date}
            </span>
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
            {latestRates.map(r => (
              <div key={r.id} style={{
                background: '#0f172a', borderRadius: 8, padding: '12px 16px',
                border: '1px solid #1e3a5f',
              }}>
                <div style={{ color: '#60a5fa', fontWeight: 700, fontSize: 16 }}>{r.currency}</div>
                <div style={{ color: '#f1f5f9', fontSize: 18, fontWeight: 600 }}>
                  {parseFloat(r.rate).toFixed(3)}
                </div>
                <div style={{ color: '#475569', fontSize: 11 }}>CZK</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {latestRates.length === 0 && (
        <div style={{
          background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 32,
          textAlign: 'center', color: '#64748b',
        }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
          No exchange rates in database yet.{' '}
          {(user?.role === 'admin' || user?.role === 'moderator') && (
            <Link to="/exchange-rates" style={{ color: '#60a5fa' }}>Sync rates →</Link>
          )}
        </div>
      )}

      {/* Role info */}
      <div style={{ marginTop: 24, background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 24 }}>
        <h3 style={{ color: '#f1f5f9', margin: '0 0 12px' }}>Role-Based Access Control</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {[
            { role: 'Admin', color: '#ef4444', perms: ['Full CRUD on users', 'Sync exchange rates', 'View all reports', 'Verify signatures'] },
            { role: 'Moderator', color: '#f59e0b', perms: ['View users', 'Sync exchange rates', 'View all reports', 'Verify signatures'] },
            { role: 'Viewer', color: '#22c55e', perms: ['View own profile', 'View reports', 'Use digital signature', 'View latest rates'] },
          ].map(({ role, color, perms }) => (
            <div key={role} style={{ background: '#0f172a', borderRadius: 8, padding: 16, border: `1px solid ${color}30` }}>
              <div style={{ color, fontWeight: 700, marginBottom: 8 }}>{role}</div>
              {perms.map(p => (
                <div key={p} style={{ color: '#94a3b8', fontSize: 12, marginBottom: 4 }}>✓ {p}</div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
