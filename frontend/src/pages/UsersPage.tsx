import React, { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, deleteUser } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const ROLES = ['admin', 'moderator', 'viewer'];
const ROLE_COLORS: Record<string, string> = { admin: '#ef4444', moderator: '#f59e0b', viewer: '#22c55e' };

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'viewer' });
  const [status, setStatus] = useState('');

  const isAdmin = me?.role === 'admin';

  const load = () => {
    setLoading(true);
    getUsers().then(setUsers).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    try {
      await createUser(form);
      setStatus('✓ User created'); setShowCreate(false); setForm({ username: '', email: '', password: '', role: 'viewer' }); load();
    } catch (e: any) { setStatus('✗ ' + (e.response?.data?.message || 'Error')); }
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    try {
      const payload: any = { role: editUser.role };
      if (editUser.newPassword) payload.password = editUser.newPassword;
      await updateUser(editUser.id, payload);
      setStatus('✓ User updated'); setEditUser(null); load();
    } catch (e: any) { setStatus('✗ ' + (e.response?.data?.message || 'Error')); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this user?')) return;
    try {
      await deleteUser(id); setStatus('✓ User deleted'); load();
    } catch (e: any) { setStatus('✗ ' + (e.response?.data?.message || 'Error')); }
  };

  const inputStyle = {
    background: '#0f172a', border: '1px solid #334155', borderRadius: 8,
    padding: '9px 14px', color: '#f1f5f9', fontSize: 13, width: '100%', boxSizing: 'border-box' as const,
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ color: '#f1f5f9', margin: 0, fontSize: 26, fontWeight: 700 }}>👥 User Management</h1>
          <p style={{ color: '#64748b', margin: '8px 0 0' }}>Manage system users and roles</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowCreate(!showCreate)} style={{
            background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8,
            padding: '10px 20px', cursor: 'pointer', fontWeight: 600, fontSize: 14,
          }}>+ Add User</button>
        )}
      </div>

      {status && (
        <div style={{
          marginBottom: 16, padding: '10px 14px', background: status.startsWith('✓') ? '#16a34a20' : '#ef444420',
          border: `1px solid ${status.startsWith('✓') ? '#16a34a40' : '#ef444440'}`,
          borderRadius: 8, color: status.startsWith('✓') ? '#4ade80' : '#f87171', fontSize: 14,
        }}>{status}</div>
      )}

      {/* Create form */}
      {showCreate && isAdmin && (
        <div style={{ background: '#1e293b', border: '1px solid #2563eb40', borderRadius: 12, padding: 20, marginBottom: 20 }}>
          <h3 style={{ color: '#f1f5f9', margin: '0 0 16px' }}>Create New User</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
            {['username', 'email', 'password'].map(f => (
              <div key={f}>
                <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4, textTransform: 'capitalize' }}>{f}</label>
                <input type={f === 'password' ? 'password' : 'text'} value={(form as any)[f]}
                  onChange={e => setForm({ ...form, [f]: e.target.value })} style={inputStyle} />
              </div>
            ))}
            <div>
              <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4 }}>Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
                style={{ ...inputStyle }}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleCreate} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', cursor: 'pointer', fontWeight: 600 }}>Create</button>
            <button onClick={() => setShowCreate(false)} style={{ background: '#334155', color: '#94a3b8', border: 'none', borderRadius: 8, padding: '8px 18px', cursor: 'pointer' }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Users table */}
      <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ background: '#0f172a' }}>
              {['ID', 'Username', 'Email', 'Role', 'Created', ...(isAdmin ? ['Actions'] : [])].map(h => (
                <th key={h} style={{ color: '#64748b', padding: '12px 16px', textAlign: 'left', fontWeight: 600, fontSize: 12 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>Loading...</td></tr>
            ) : users.map(u => (
              <tr key={u.id} style={{ borderTop: '1px solid #334155' }}>
                <td style={{ padding: '12px 16px', color: '#475569' }}>{u.id}</td>
                <td style={{ padding: '12px 16px', color: '#f1f5f9', fontWeight: 500 }}>
                  {u.username} {u.id === me?.id && <span style={{ color: '#60a5fa', fontSize: 11 }}>(you)</span>}
                </td>
                <td style={{ padding: '12px 16px', color: '#94a3b8' }}>{u.email}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{
                    background: ROLE_COLORS[u.role] + '20', color: ROLE_COLORS[u.role],
                    padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                  }}>{u.role}</span>
                </td>
                <td style={{ padding: '12px 16px', color: '#64748b', fontSize: 12 }}>
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                {isAdmin && (
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => setEditUser({ ...u, newPassword: '' })} style={{
                        background: '#1d4ed820', color: '#60a5fa', border: '1px solid #1d4ed840',
                        borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 12,
                      }}>Edit</button>
                      {u.id !== me?.id && (
                        <button onClick={() => handleDelete(u.id)} style={{
                          background: '#ef444420', color: '#f87171', border: '1px solid #ef444440',
                          borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 12,
                        }}>Delete</button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit modal */}
      {editUser && (
        <div style={{
          position: 'fixed', inset: 0, background: '#000a', display: 'flex',
          alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 28, width: 400 }}>
            <h3 style={{ color: '#f1f5f9', margin: '0 0 16px' }}>Edit User: {editUser.username}</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4 }}>Role</label>
              <select value={editUser.role} onChange={e => setEditUser({ ...editUser, role: e.target.value })} style={inputStyle}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4 }}>New Password (leave blank to keep)</label>
              <input type="password" value={editUser.newPassword}
                onChange={e => setEditUser({ ...editUser, newPassword: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={handleUpdate} style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', cursor: 'pointer', fontWeight: 600 }}>Save</button>
              <button onClick={() => setEditUser(null)} style={{ background: '#334155', color: '#94a3b8', border: 'none', borderRadius: 8, padding: '9px 18px', cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
