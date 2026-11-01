'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

// ── Types ────────────────────────────────────────────────────────────────────
interface BacktestRun {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  fee_percent: number;
  slippage_percent: number;
  created_at: string;
}

interface BacktestStats {
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
  avg_return: number;
  total_fees: number;
  total_slippage: number;
  max_return: number;
  min_return: number;
}

interface BacktestTrade {
  id: number;
  entry_timestamp: string;
  exit_timestamp: string | null;
  entry_price: number | null;
  exit_price: number | null;
  gross_return: number;
  net_return: number;
  fees_paid: number;
  slippage_impact: number;
  exit_reason: string;
}

interface EquityPoint {
  timestamp: string;
  equity: number;
  return: number;
}

// ── API ──────────────────────────────────────────────────────────────────────
const API_BASE = '/api/v1';

const fetchJson = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

const fetchRuns = async (): Promise<BacktestRun[]> => {
  const res = await fetch(`${API_BASE}/backtest/runs`);
  if (!res.ok) throw new Error('Failed to fetch runs');
  return res.json();
};

const fetchRunDetails = async (id: number): Promise<Record<string, any>> => {
  const res = await fetch(`${API_BASE}/backtest/runs/${id}`);
  if (!res.ok) throw new Error('Failed to fetch run');
  return res.json();
};

const fetchTrades = async (runId: number, limit: number = 50): Promise<BacktestTrade[]> => {
  const res = await fetch(`${API_BASE}/backtest/runs/${runId}/trades`);
  if (!res.ok) throw new Error('Failed to fetch trades');
  return res.json();
};

const createBacktest = async (config: Record<string, any>): Promise<{ run_id: number }> => {
  const res = await fetch(`${API_BASE}/backtest/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!res.ok) throw new Error('Failed to create backtest');
  return res.json();
};

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}%`;

const riskBadge = (status: string) => {
  if (status === 'completed') return { bg: '#0f2a1a', text: '#22c55e', label: 'Selesai' };
  if (status === 'running') return { bg: '#2a1f0a', text: '#f59e0b', label: 'Berjalan' };
  if (status === 'pending') return { bg: '#1c1f2e', text: '#4f8ef7', label: 'Menunggu' };
  return { bg: '#2a0f0f', text: '#ef4444', label: 'Gagal' };
};

// ── Sub-components ───────────────────────────────────────────────────────────
function NavBar() {
  return (
    <nav
      style={{
        background: '#141720',
        borderBottom: '1px solid #252836',
        padding: '0 24px',
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Link href="/" style={{ color: '#e8eaf0', textDecoration: 'none', fontSize: '18px', fontWeight: 700 }}>
          PumpWatch
        </Link>
        <span
          style={{
            fontSize: '11px',
            color: '#555b6e',
            background: '#1c1f2e',
            padding: '2px 8px',
            borderRadius: '4px',
            fontWeight: 500,
          }}
        >
          SOLANA
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <Link href="/" style={{ color: '#8b90a0', textDecoration: 'none', fontSize: '13px' }}>
          Watchlist
        </Link>
        <Link href="/signals" style={{ color: '#8b90a0', textDecoration: 'none', fontSize: '13px' }}>
          Signals
        </Link>
        <Link href="/analytics" style={{ color: '#8b90a0', textDecoration: 'none', fontSize: '13px' }}>
          Analytics
        </Link>
        <Link href="/backtest" style={{ color: '#e8eaf0', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
          Backtest
        </Link>
      </div>
    </nav>
  );
}

function RunCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div
      style={{
        background: '#141720',
        border: '1px solid #252836',
        borderRadius: '10px',
        padding: '16px 20px',
      }}
    >
      <div
        style={{
          color: '#555b6e',
          fontSize: '11px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.6px',
          marginBottom: '8px',
        }}
      >
        {label}
      </div>
      <div style={{ color: '#e8eaf0', fontSize: '22px', fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ color: '#555b6e', fontSize: '11px', marginTop: '4px' }}>{sub}</div>}
    </div>
  );
}

function EquityChart({ data }: { data: EquityPoint[] }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8b90a0' }}>
        Data equity curve belum tersedia
      </div>
    );
  }

  return (
    <div style={{ height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
          <XAxis dataKey="timestamp" hide />
          <YAxis stroke="#8b90a0" fontSize={12} />
          <Tooltip
            contentStyle={{
              background: '#1c1f2e',
              border: '1px solid #252836',
              borderRadius: '6px',
            }}
            labelStyle={{ color: '#e8eaf0' }}
            itemStyle={{ color: '#4f8ef7' }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="equity"
            name="Equity"
            stroke="#4f8ef7"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function PnLDistributionChart({ stats }: { stats: BacktestStats }) {
  const data = [
    { name: 'Profitable', value: stats.winning_trades, color: '#22c55e' },
    { name: 'Loss', value: stats.losing_trades, color: '#ef4444' },
  ];

  if (data.every((d) => d.value === 0)) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8b90a0' }}>
        Belum ada trade untuk ditampilkan
      </div>
    );
  }

  return (
    <div style={{ height: 300 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
          <XAxis dataKey="name" stroke="#8b90a0" />
          <YAxis stroke="#8b90a0" />
          <Tooltip
            contentStyle={{
              background: '#1c1f2e',
              border: '1px solid #252836',
              borderRadius: '6px',
            }}
          />
          <Legend />
          <Bar dataKey="value" fill="#8884d8">
            {data.map((entry, index) => (
              <cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RunTable({ runs, onDetails }: { runs: BacktestRun[]; onDetails: (id: number) => void }) {
  if (!runs || runs.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8b90a0' }}>
        Belum ada backtest run
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#1c1f2e', color: '#555b6e', fontSize: '11px' }}>
            <th style={{ padding: '12px 16px', textAlign: 'left' }}>Name</th>
            <th style={{ padding: '12px 16px' }}>Status</th>
            <th style={{ padding: '12px 16px' }}>Dates</th>
            <th style={{ padding: '12px 16px' }}>Params</th>
            <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => {
            const badge = riskBadge(r.status);
            return (
              <tr key={r.id} style={{ borderBottom: '1px solid #252836' }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 600, color: '#e8eaf0' }}>{r.name}</div>
                  <div style={{ color: '#555b6e', fontSize: '11px' }}>ID: {r.id}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      background: badge.bg,
                      color: badge.text,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}
                  >
                    {badge.label}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#8b90a0', fontSize: '12px' }}>
                    {fmtDate(r.start_date)}
                  </div>
                  <div style={{ color: '#555b6e', fontSize: '11px' }}>→ {fmtDate(r.end_date)}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#8b90a0', fontSize: '12px' }}>
                    {r.fee_percent * 100}% fee, {r.slippage_percent * 100}% slippage
                  </div>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button
                    onClick={() => onDetails(r.id)}
                    style={{
                      padding: '6px 12px',
                      background: '#1c1f2e',
                      border: '1px solid #252836',
                      borderRadius: '4px',
                      color: '#4f8ef7',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    Details
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function BacktestPage() {
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const queryClient = useQueryClient();

  const { data: runs, isLoading: runsLoading } = useQuery({
    queryKey: ['backtest-runs'],
    queryFn: fetchRuns,
  });

  const createMutation = useMutation({
    mutationFn: createBacktest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backtest-runs'] });
      setIsCreating(false);
    },
  });

  const { data: runDetails, isLoading: detailsLoading } = useQuery({
    queryKey: ['backtest-details', selectedRunId],
    queryFn: () => fetchRunDetails(selectedRunId!),
    enabled: !!selectedRunId,
  });

  const { data: trades, isLoading: tradesLoading } = useQuery({
    queryKey: ['backtest-trades', selectedRunId],
    queryFn: () => fetchTrades(selectedRunId!, 50),
    enabled: !!selectedRunId,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const form = new FormData(e.target as HTMLFormElement);
    const config = {
      name: form.get('name') as string,
      start_date: form.get('start_date') as string,
      end_date: form.get('end_date') as string,
      fee_percent: parseFloat(form.get('fee_percent') as string),
      slippage_percent: parseFloat(form.get('slippage_percent') as string),
      strategy: form.get('strategy') as string,
      exit_hours: parseInt(form.get('exit_hours') as string),
    };
    createMutation.mutate(config);
  };

  const handleRunDetails = (id: number) => {
    setSelectedRunId(id);
  };

  if (runsLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#8b90a0' }}>
        Loading backtest runs...
      </div>
    );
  }

  if (selectedRunId && runDetails) {
    const stats = runDetails.stats || {};
    const equity = runDetails.equity_curve || [];
    const tradesList = trades || [];

    return (
      <div style={{ background: '#0d0f14', minHeight: '100vh' }}>
        <NavBar />
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
          <button
            onClick={() => setSelectedRunId(null)}
            style={{
              padding: '8px 16px',
              background: '#1c1f2e',
              border: '1px solid #252836',
              borderRadius: '6px',
              color: '#8b90a0',
              marginBottom: '24px',
              cursor: 'pointer',
            }}
          >
            ← Back to List
          </button>

          <h1 style={{ color: '#e8eaf0', fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>
            {runDetails.run?.name || `Backtest #${selectedRunId}`}
          </h1>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            <RunCard
              label="Total Trades"
              value={stats.total_trades}
            />
            <RunCard
              label="Win Rate"
              value={`${stats.win_rate?.toFixed(1) || '0'}%`}
              sub={`${stats.winning_trades} profit / ${stats.losing_trades} loss`}
            />
            <RunCard
              label="Avg Return"
              value={`$${stats.avg_return?.toFixed(2) || '0'}`}
              sub={`Max: $${stats.max_return?.toFixed(2) || '0'}`}
            />
            <RunCard
              label="Fees"
              value={`$${stats.total_fees?.toFixed(2) || '0'}`}
              sub={`Slippage: $${stats.total_slippage?.toFixed(2) || '0'}`}
            />
          </div>

          <div
            style={{
              background: '#141720',
              border: '1px solid #252836',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '24px',
            }}
          >
            <h2 style={{ color: '#e8eaf0', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
              Equity Curve
            </h2>
            <EquityChart data={equity} />
          </div>

          <div
            style={{
              background: '#141720',
              border: '1px solid #252836',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '24px',
            }}
          >
            <h2 style={{ color: '#e8eaf0', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
              Profit/Loss Distribution
            </h2>
            <PnLDistributionChart stats={stats} />
          </div>

          {tradesList.length > 0 && (
            <div
              style={{
                background: '#141720',
                border: '1px solid #252836',
                borderRadius: '12px',
                padding: '20px',
              }}
            >
              <h2 style={{ color: '#e8eaf0', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
                Trades ({tradesList.length})
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#1c1f2e', color: '#555b6e', fontSize: '11px' }}>
                      <th style={{ padding: '12px 16px' }}>Entry</th>
                      <th style={{ padding: '12px 16px' }}>Exit</th>
                      <th style={{ padding: '12px 16px' }}>PnL</th>
                      <th style={{ padding: '12px 16px' }}>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tradesList.map((t) => (
                      <tr key={t.id} style={{ borderBottom: '1px solid #252836' }}>
                        <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '12px' }}>
                          {fmtDate(t.entry_timestamp)}
                        </td>
                        <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '12px' }}>
                          {t.exit_timestamp ? fmtDate(t.exit_timestamp) : '—'}
                        </td>
                        <td
                          style={{
                            padding: '12px 16px',
                            fontWeight: 700,
                            color: t.net_return >= 0 ? '#22c55e' : '#ef4444',
                          }}
                        >
                          {fmtPct(t.net_return)}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#8b90a0', fontSize: '12px' }}>
                          {t.exit_reason.replace('time_', '')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#0d0f14', minHeight: '100vh' }}>
      <NavBar />
      <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        <h1 style={{ color: '#e8eaf0', fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>
          Backtesting Engine
        </h1>

        <div
          style={{
            background: '#141720',
            border: '1px solid #252836',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '32px',
          }}
        >
          <h2 style={{ color: '#e8eaf0', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
            Run New Backtest
          </h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: '#8b90a0', fontSize: '13px' }}>
                Backtest Name
              </label>
              <input
                type="text"
                name="name"
                required
                placeholder="e.g., Test 7 Days"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: '#1c1f2e',
                  border: '1px solid #252836',
                  borderRadius: '6px',
                  color: '#e8eaf0',
                  fontSize: '14px',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#8b90a0', fontSize: '13px' }}>
                  Start Date
                </label>
                <input
                  type="date"
                  name="start_date"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: '#1c1f2e',
                    border: '1px solid #252836',
                    borderRadius: '6px',
                    color: '#e8eaf0',
                    fontSize: '14px',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#8b90a0', fontSize: '13px' }}>
                  End Date
                </label>
                <input
                  type="date"
                  name="end_date"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: '#1c1f2e',
                    border: '1px solid #252836',
                    borderRadius: '6px',
                    color: '#e8eaf0',
                    fontSize: '14px',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#8b90a0', fontSize: '13px' }}>
                  Exit Hours
                </label>
                <select
                  name="exit_hours"
                  defaultValue="4"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: '#1c1f2e',
                    border: '1px solid #252836',
                    borderRadius: '6px',
                    color: '#e8eaf0',
                    fontSize: '14px',
                  }}
                >
                  <option value="1">1 jam</option>
                  <option value="4">4 jam</option>
                  <option value="24">24 jam</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#8b90a0', fontSize: '13px' }}>
                  Fee (%)
                </label>
                <input
                  type="number"
                  name="fee_percent"
                  step="0.001"
                  defaultValue="0.01"
                  min="0"
                  max="1"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: '#1c1f2e',
                    border: '1px solid #252836',
                    borderRadius: '6px',
                    color: '#e8eaf0',
                    fontSize: '14px',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: '#8b90a0', fontSize: '13px' }}>
                  Slippage (%)
                </label>
                <input
                  type="number"
                  name="slippage_percent"
                  step="0.001"
                  defaultValue="0.005"
                  min="0"
                  max="1"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: '#1c1f2e',
                    border: '1px solid #252836',
                    borderRadius: '6px',
                    color: '#e8eaf0',
                    fontSize: '14px',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="submit"
                disabled={createMutation.isPending}
                style={{
                  flex: 1,
                  padding: '12px 20px',
                  background: '#4f8ef7',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: createMutation.isPending ? 0.7 : 1,
                }}
              >
                {createMutation.isPending ? 'Running...' : 'Run Backtest'}
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                style={{
                  padding: '12px 20px',
                  background: '#1c1f2e',
                  border: '1px solid #252836',
                  borderRadius: '6px',
                  color: '#8b90a0',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        <div style={{ background: '#141720', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid #252836' }}>
            <h2 style={{ color: '#e8eaf0', fontSize: '16px', fontWeight: 600 }}>Run History</h2>
          </div>
          <RunTable runs={runs || []} onDetails={handleRunDetails} />
        </div>

        <div style={{ marginTop: '24px', padding: '16px', background: '#1c1f2e', borderRadius: '6px' }}>
          <p style={{ color: '#555b6e', fontSize: '12px', margin: 0 }}>
            <strong>Cara menggunakan backtest:</strong>
            <br />
            1. Pilih periode (start/end date)
            <br />
            2. Set exit hours (time-based exit)
            <br />
            3. Set fee & slippage (default: 1% fee, 0.5% slippage)
            <br />
            4. Klik "Run Backtest" dan tunggu hasil
          </p>
        </div>
      </div>
    </div>
  );
}
