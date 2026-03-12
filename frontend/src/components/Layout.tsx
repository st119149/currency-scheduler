import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      style={{
        color: location.pathname === to ? '#fff' : '#adb5bd',
        textDecoration: 'none', fontWeight: location.pathname === to ? 600 : 400,
        padding: '8px 16px', borderRadius: 6,
        background: location.pathname === to ? '#2563eb' : 'transparent',
        transition: 'all 0.2s',
      }}
    >{label}</Link>
  );

  const roleColors: Record<string, string> = {
    admin: '#ef4444', moderator: '#f59e0b', viewer: '#22c55e',
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', fontFamily: 'system-ui, sans-serif' }}>
      <nav style={{
        background: '#1e293b', borderBottom: '1px solid #334155',
        padding: '0 24px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', height: 56,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20, marginRight: 16 }}>🔐</span>
          {navLink('/', 'Dashboard')}
          {navLink('/signature', 'Digital Signature')}
          {navLink('/exchange-rates', 'Exchange Rates')}
          {(user?.role === 'admin' || user?.role === 'moderator') && navLink('/users', 'Users')}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: '#94a3b8', fontSize: 14 }}>{user?.username}</span>
          <span style={{
            background: roleColors[user?.role || 'viewer'] + '20',
            color: roleColors[user?.role || 'viewer'],
            padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600,
            border: `1px solid ${roleColors[user?.role || 'viewer']}40`,
          }}>{user?.role}</span>
          <button onClick={handleLogout} style={{
            background: '#ef4444', color: '#fff', border: 'none',
            padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 13,
          }}>Logout</button>
        </div>
      </nav>
      <main style={{ padding: 24 }}>
        <Outlet />
      </main>
    </div>
  );
}
