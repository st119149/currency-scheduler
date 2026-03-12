import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { syncDaily, syncPeriod, getReport, getCurrencies } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const COLORS = ['#60a5fa', '#34d399', '#f59e0b', '#f87171', '#a78bfa', '#fb7185', '#38bdf8'];

export default function ExchangeRatesPage() {
  const { user } = useAuth();
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [syncStatus, setSyncStatus] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [periodForm, setPeriodForm] = useState({ startDate: '2024-01-01', endDate: '2024-12-31' });
  const [reportForm, setReportForm] = useState({ startDate: '2024-01-01', endDate: '2024-12-31', currencies: 'USD,EUR,GBP' });
  const [report, setReport] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'sync' | 'report'>('sync');

  const canEdit = user?.role === 'admin' || user?.role === 'moderator';

  useEffect(() => {
    getCurrencies().then(d => setCurrencies(d.currencies)).catch(() => {});
  }, []);

  const handleSyncDaily = async () => {
    setSyncing(true); setSyncStatus('Syncing today\'s rates...');
    try {
      const r = await syncDaily();
      setSyncStatus(`✓ Synced ${r.synced} rates for ${r.date}`);
    } catch (e: any) {
      setSyncStatus('✗ ' + (e.response?.data?.message || 'Sync failed'));
    } finally { setSyncing(false); }
  };

  const handleSyncPeriod = async () => {
    setSyncing(true); setSyncStatus(`Syncing ${periodForm.startDate} → ${periodForm.endDate}...`);
    try {
      const r = await syncPeriod({ startDate: periodForm.startDate, endDate: periodForm.endDate });
      setSyncStatus(`✓ Synced ${r.synced} rates across ${r.days} year(s)`);
    } catch (e: any) {
      setSyncStatus('✗ ' + (e.response?.data?.message || 'Sync failed'));
    } finally { setSyncing(false); }
  };

  const handleGetReport = async () => {
    setReportLoading(true);
    try {
      const data = await getReport(reportForm.startDate, reportForm.endDate, reportForm.currencies);
      setReport(data);
    } catch (e: any) {
      setSyncStatus('✗ ' + (e.response?.data?.message || 'Report failed'));
    } finally { setReportLoading(false); }
  };

  const Tab = ({ id, label }: { id: 'sync' | 'report'; label: string }) => (
    <button onClick={() => setActiveTab(id)} style={{
      background: activeTab === id ? '#2563eb' : 'transparent',
      color: activeTab === id ? '#fff' : '#94a3b8',
      border: 'none', borderRadius: 8, padding: '8px 20px',
      cursor: 'pointer', fontWeight: 600, fontSize: 14, transition: 'all 0.2s',
    }}>{label}</button>
  );

  const inputStyle = {
    background: '#0f172a', border: '1px solid #334155', borderRadius: 8,
    padding: '9px 14px', color: '#f1f5f9', fontSize: 13,
  };

  const reportCurrencies = report ? Object.keys(report.currencies) : [];

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ color: '#f1f5f9', margin: 0, fontSize: 26, fontWeight: 700 }}>💱 CNB Exchange Rates</h1>
        <p style={{ color: '#64748b', margin: '8px 0 0' }}>Czech koruna rates from Česká národní banka</p>
      </div>

      {currencies.length > 0 && (
        <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 10, padding: '12px 16px', marginBottom: 20, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ color: '#64748b', fontSize: 12 }}>Configured currencies:</span>
          {currencies.map(c => (
            <span key={c} style={{ background: '#1e3a5f', color: '#60a5fa', padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{c}</span>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 8, display: 'flex', gap: 4, marginBottom: 20, width: 'fit-content' }}>
        <Tab id="sync" label="🔄 Sync Data" />
        <Tab id="report" label="📊 Reports" />
      </div>

      {/* Sync Tab */}
      {activeTab === 'sync' && (
        <div>
          {!canEdit && (
            <div style={{ background: '#f59e0b15', border: '1px solid #f59e0b40', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#fbbf24', fontSize: 13 }}>
              ⚠️ Sync requires Admin or Moderator role
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 20 }}>
              <h3 style={{ color: '#f1f5f9', margin: '0 0 12px', fontSize: 16 }}>Daily Sync</h3>
              <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 16px' }}>
                Sync today's exchange rates from CNB. Scheduled automatically at 00:01 daily.
              </p>
              <button onClick={handleSyncDaily} disabled={!canEdit || syncing} style={{
                background: canEdit ? '#2563eb' : '#334155', color: '#fff', border: 'none',
                borderRadius: 8, padding: '10px 20px', cursor: canEdit ? 'pointer' : 'not-allowed',
                fontWeight: 600, fontSize: 14, opacity: syncing ? 0.7 : 1,
              }}>
                {syncing ? '⏳ Syncing...' : '🔄 Sync Today'}
              </button>
            </div>

            <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 20 }}>
              <h3 style={{ color: '#f1f5f9', margin: '0 0 12px', fontSize: 16 }}>Historical Sync</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                {(['startDate', 'endDate'] as const).map(f => (
                  <div key={f}>
                    <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4 }}>
                      {f === 'startDate' ? 'From' : 'To'}
                    </label>
                    <input type="date" value={periodForm[f]}
                      onChange={e => setPeriodForm({ ...periodForm, [f]: e.target.value })}
                      style={inputStyle} />
                  </div>
                ))}
              </div>
              <button onClick={handleSyncPeriod} disabled={!canEdit || syncing} style={{
                background: canEdit ? '#7c3aed' : '#334155', color: '#fff', border: 'none',
                borderRadius: 8, padding: '10px 20px', cursor: canEdit ? 'pointer' : 'not-allowed',
                fontWeight: 600, fontSize: 14, opacity: syncing ? 0.7 : 1,
              }}>
                {syncing ? '⏳ Syncing...' : '📅 Sync Period'}
              </button>
            </div>
          </div>

          {syncStatus && (
            <div style={{
              marginTop: 14, padding: '12px 16px', background: syncStatus.startsWith('✓') ? '#16a34a20' : '#ef444420',
              border: `1px solid ${syncStatus.startsWith('✓') ? '#16a34a40' : '#ef444440'}`,
              borderRadius: 8, color: syncStatus.startsWith('✓') ? '#4ade80' : '#f87171', fontSize: 14,
            }}>{syncStatus}</div>
          )}
        </div>
      )}

      {/* Report Tab */}
      {activeTab === 'report' && (
        <div>
          <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 20, marginBottom: 20 }}>
            <h3 style={{ color: '#f1f5f9', margin: '0 0 16px', fontSize: 16 }}>Generate Report</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr auto', gap: 12, alignItems: 'end' }}>
              {(['startDate', 'endDate'] as const).map(f => (
                <div key={f}>
                  <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4 }}>
                    {f === 'startDate' ? 'Start Date' : 'End Date'}
                  </label>
                  <input type="date" value={reportForm[f]}
                    onChange={e => setReportForm({ ...reportForm, [f]: e.target.value })}
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} />
                </div>
              ))}
              <div>
                <label style={{ display: 'block', color: '#64748b', fontSize: 12, marginBottom: 4 }}>
                  Currencies (comma-separated)
                </label>
                <input type="text" value={reportForm.currencies}
                  onChange={e => setReportForm({ ...reportForm, currencies: e.target.value })}
                  placeholder="USD,EUR,GBP"
                  style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }} />
              </div>
              <button onClick={handleGetReport} disabled={reportLoading} style={{
                background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8,
                padding: '10px 20px', cursor: 'pointer', fontWeight: 600, fontSize: 14,
                opacity: reportLoading ? 0.7 : 1, whiteSpace: 'nowrap',
              }}>
                {reportLoading ? '⏳ Loading...' : '📊 Get Report'}
              </button>
            </div>
          </div>

          {report && (
            <div>
              {/* Stats table */}
              <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 20, marginBottom: 20 }}>
                <h3 style={{ color: '#f1f5f9', margin: '0 0 16px', fontSize: 16 }}>
                  Report: {report.period.startDate} → {report.period.endDate}
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #334155' }}>
                      {['Currency', 'Min (CZK)', 'Max (CZK)', 'Avg (CZK)', 'Data Points'].map(h => (
                        <th key={h} style={{ color: '#64748b', padding: '8px 12px', textAlign: 'left', fontWeight: 600, fontSize: 12 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportCurrencies.map((cur, i) => {
                      const d = report.currencies[cur];
                      return (
                        <tr key={cur} style={{ borderBottom: '1px solid #1e293b' }}>
                          <td style={{ padding: '10px 12px' }}>
                            <span style={{ color: COLORS[i % COLORS.length], fontWeight: 700 }}>{cur}</span>
                          </td>
                          <td style={{ padding: '10px 12px', color: '#4ade80' }}>{d.min ?? '—'}</td>
                          <td style={{ padding: '10px 12px', color: '#f87171' }}>{d.max ?? '—'}</td>
                          <td style={{ padding: '10px 12px', color: '#60a5fa' }}>{d.avg ?? '—'}</td>
                          <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{d.dataPoints}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Chart */}
              {reportCurrencies.some(c => report.currencies[c].dataPoints > 0) && (
                <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: 20 }}>
                  <h3 style={{ color: '#f1f5f9', margin: '0 0 16px', fontSize: 16 }}>Rate Comparison (Min / Avg / Max)</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={reportCurrencies.filter(c => report.currencies[c].dataPoints > 0).map((cur, i) => ({
                      name: cur,
                      min: report.currencies[cur].min,
                      avg: report.currencies[cur].avg,
                      max: report.currencies[cur].max,
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="name" stroke="#64748b" />
                      <YAxis stroke="#64748b" />
                      <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                      <Legend />
                      <Line type="monotone" dataKey="min" stroke="#4ade80" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="avg" stroke="#60a5fa" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="max" stroke="#f87171" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
