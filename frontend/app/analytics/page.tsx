'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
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
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts';

// ── Types ────────────────────────────────────────────────────────────────────
interface MomentumTrendData {
  time_bucket: string;
  avg_momentum_score: number;
  median_momentum_score: number;
  high_momentum_count: number;
  medium_momentum_count: number;
  low_momentum_count: number;
  total_tokens_scanned: number;
}

interface RiskTrendData {
  time_bucket: string;
  low_risk_count: number;
  medium_risk_count: number;
  high_risk_count: number;
  hard_blocked_count: number;
}

interface TopToken {
  id: number;
  chain: string;
  address: string;
  symbol?: string;
  name?: string;
  momentum_score?: number;
  risk_level?: string;
  liquidity_usd?: number;
  first_seen_at?: string;
}

// ── API ──────────────────────────────────────────────────────────────────────
const API_BASE = '/api/v1';

const fetchJson = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

// ── Helpers ──────────────────────────────────────────────────────────────────
const shortAddr = (addr: string, n = 6) =>
  `${addr.slice(0, n)}…${addr.slice(-4)}`;

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const timeframeLabels: Record<string, string> = { '1h': '1 Jam', '4h': '4 Jam', '24h': '24 Jam' };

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
        <Link href="/analytics" style={{ color: '#e8eaf0', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
          Analytics
        </Link>
        <Link href="/backtest" style={{ color: '#8b90a0', textDecoration: 'none', fontSize: '13px' }}>
          Backtest
        </Link>
      </div>
    </nav>
  );
}

function TimeframeSelector({
  selected,
  onChange,
}: {
  selected: string;
  onChange: (tf: string) => void;
}) {
  const timeframes = ['1h', '4h', '24h'];
  return (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
      {timeframes.map((tf) => {
        const label = timeframeLabels[tf] || tf;
        return (
          <button
            key={tf}
            onClick={() => onChange(tf)}
            style={{
              padding: '6px 14px',
              background: selected === tf ? '#4f8ef7' : '#1c1f2e',
              color: selected === tf ? '#fff' : '#8b90a0',
              border: selected === tf ? 'none' : '1px solid #252836',
              borderRadius: '6px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function OverviewCard({
  label,
  value,
  sub,
  trend,
}: {
  label: string;
  value: string | number;
  sub?: string;
  trend?: { value: number; up: boolean };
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
      <div style={{ color: '#e8eaf0', fontSize: '22px', fontWeight: 700 }}>
        {value}
      </div>
      {sub && <div style={{ color: '#555b6e', fontSize: '11px', marginTop: '4px' }}>{sub}</div>}
      {trend && (
        <div
          style={{
            color: trend.up ? '#22c55e' : '#ef4444',
            fontSize: '12px',
            marginTop: '4px',
            fontWeight: 600,
          }}
        >
          {trend.up ? '↑' : '↓'} {Math.abs(trend.value)}%
        </div>
      )}
    </div>
  );
}

// ── Chart Components ─────────────────────────────────────────────────────────
function MomentumTrendChart({ data }: { data: MomentumTrendData[] }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8b90a0' }}>
        Data momentum trend belum tersedia
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: new Date(d.time_bucket).toLocaleTimeString('id-ID', { hour: '2-digit' }),
    avg: d.avg_momentum_score,
    median: d.median_momentum_score,
    high: d.high_momentum_count,
    medium: d.medium_momentum_count,
    low: d.low_momentum_count,
  }));

  return (
    <div style={{ height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
          <XAxis dataKey="name" stroke="#8b90a0" fontSize={12} />
          <YAxis domain={[0, 100]} stroke="#8b90a0" fontSize={12} />
          <Tooltip
            contentStyle={{
              background: '#1c1f2e',
              border: '1px solid #252836',
              borderRadius: '6px',
            }}
            itemStyle={{ color: '#e8eaf0' }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="avg"
            name="Rata-rata"
            stroke="#4f8ef7"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="median"
            name="Median"
            stroke="#a855f7"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="step"
            dataKey="high"
            name="High Momentum (≥80)"
            stroke="#22c55e"
            strokeWidth={2}
          />
          <Line
            type="step"
            dataKey="medium"
            name="Watchlist (65-79)"
            stroke="#f59e0b"
            strokeWidth={2}
          />
          <Line
            type="step"
            dataKey="low"
            name="Di bawah Threshold (<65)"
            stroke="#555b6e"
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function RiskDistributionChart({ data }: { data: RiskTrendData[] }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8b90a0' }}>
        Data risk trend belum tersedia
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: new Date(d.time_bucket).toLocaleTimeString('id-ID', { hour: '2-digit' }),
    low: d.low_risk_count,
    medium: d.medium_risk_count,
    high: d.high_risk_count + d.hard_blocked_count,
  }));

  return (
    <div style={{ height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
          <XAxis dataKey="name" stroke="#8b90a0" fontSize={12} />
          <YAxis stroke="#8b90a0" fontSize={12} />
          <Tooltip
            contentStyle={{
              background: '#1c1f2e',
              border: '1px solid #252836',
              borderRadius: '6px',
            }}
          />
          <Legend />
          <Bar dataKey="low" name="Low Risk" fill="#22c55e" />
          <Bar dataKey="medium" name="Medium Risk" fill="#f59e0b" />
          <Bar dataKey="high" name="High/Critical Risk" fill="#ef4444" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function TopTokensTable({ tokens, category }: { tokens: TopToken[]; category: string }) {
  const categoryLabels = {
    high_momentum: 'Momentum Tinggi',
    watchlist: 'Watchlist',
    high_liquidity: 'Likuiditas Tinggi',
    new_pools: 'Pool Baru',
  };

  if (!tokens || tokens.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#8b90a0' }}>
        Tidak ada token di kategori {categoryLabels[category as keyof typeof categoryLabels]}
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#1c1f2e', color: '#555b6e', fontSize: '11px' }}>
            <th style={{ padding: '12px 16px', textAlign: 'left' }}>Token</th>
            <th style={{ padding: '12px 16px', textAlign: 'left' }}>Chain</th>
            {category === 'high_momentum' && <th style={{ padding: '12px 16px' }}>Score</th>}
            {category === 'high_momentum' && <th style={{ padding: '12px 16px' }}>Risk</th>}
            {category === 'high_liquidity' && <th style={{ padding: '12px 16px' }}>Likuiditas</th>}
            <th style={{ padding: '12px 16px' }}>Addr</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((t) => (
            <tr key={t.id} style={{ borderBottom: '1px solid #252836' }}>
              <td style={{ padding: '12px 16px' }}>
                <div style={{ fontWeight: 600, color: '#e8eaf0' }}>
                  {t.symbol ?? shortAddr(t.address)}
                </div>
                {t.name && <div style={{ color: '#8b90a0', fontSize: '11px' }}>{t.name}</div>}
              </td>
              <td style={{ padding: '12px 16px' }}>
                <span
                  style={{
                    background: '#1c1f2e',
                    color: '#8b90a0',
                    padding: '2px 7px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                >
                  {t.chain.toUpperCase()}
                </span>
              </td>
              {category === 'high_momentum' && (
                <>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        color: t.momentum_score! >= 80 ? '#22c55e' : '#4f8ef7',
                        fontWeight: 700,
                      }}
                    >
                      {t.momentum_score}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        color:
                          t.risk_level === 'low'
                            ? '#22c55e'
                            : t.risk_level === 'medium'
                            ? '#f59e0b'
                            : '#ef4444',
                      }}
                    >
                      {t.risk_level?.toUpperCase()}
                    </span>
                  </td>
                </>
              )}
              {category === 'high_liquidity' && (
                <td style={{ padding: '12px 16px', color: '#4f8ef7', fontWeight: 600 }}>
                  ${Number(t.liquidity_usd).toLocaleString()}
                </td>
              )}
              <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '11px' }}>
                {shortAddr(t.address)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AnalyticsPage() {
  const [timeframe, setTimeframe] = useState<string>('1h');
  const [topTokensCategory, setTopTokensCategory] = useState<string>('high_momentum');

  const { data: momentumTrend, isLoading: momentumLoading } = useQuery({
    queryKey: ['analytics', 'momentum', timeframe],
    queryFn: () => fetchJson<MomentumTrendData[]>(`${API_BASE}/analytics/momentum/trend?timeframe=${timeframe}&hours=${timeframe === '1h' ? 24 : timeframe === '4h' ? 72 : 168}`),
  });

  const { data: riskTrend, isLoading: riskLoading } = useQuery({
    queryKey: ['analytics', 'risk', timeframe],
    queryFn: () => fetchJson<RiskTrendData[]>(`${API_BASE}/analytics/risk/trend?timeframe=${timeframe}&hours=${timeframe === '1h' ? 24 : timeframe === '4h' ? 72 : 168}`),
  });

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: () => fetchJson<Record<string, any>>(`${API_BASE}/analytics/overview`),
  });

  const { data: topTokens } = useQuery({
    queryKey: ['analytics', 'top-tokens', topTokensCategory],
    queryFn: () => fetchJson<TopToken[]>(`${API_BASE}/analytics/top-tokens?category=${topTokensCategory}&limit=10`),
  });

  if (momentumLoading || riskLoading || overviewLoading) {
    return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#8b90a0' }}>
        Loading analytics...
      </div>
    );
  }

  const handleTimeframeChange = (tf: string) => setTimeframe(tf);
  const handleCategoryChange = (c: string) => setTopTokensCategory(c);

  return (
    <div style={{ background: '#0d0f14', minHeight: '100vh' }}>
      <NavBar />

      <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        <h1 style={{ color: '#e8eaf0', fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>
          Dashboard Analytics
        </h1>

        {/* Overview Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          <OverviewCard
            label="Total Tokens"
            value={overview?.total_tokens ?? 0}
            sub="Tokens yang di-track"
          />
          <OverviewCard
            label="Scanned (24h)"
            value={overview?.scanned_24h ?? 0}
            sub="Tokens baru dalam 24 jam"
          />
          <OverviewCard
            label="Avg Momentum Score"
            value={overview?.avg_momentum_score?.toFixed(1) ?? '—'}
            sub="Rata-rata skor momentum"
          />
          <OverviewCard
            label="Low Risk"
            value={overview?.risk_distribution?.low ?? 0}
            sub="Token dengan risiko rendah"
          />
          <OverviewCard
            label="High Risk"
            value={overview?.risk_distribution?.high ?? 0}
            sub="Token dengan risiko tinggi"
          />
        </div>

        {/* Timeframe Selector */}
        <TimeframeSelector selected={timeframe} onChange={handleTimeframeChange} />

        {/* Momentum Trend Chart */}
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
            Momentum Trend
          </h2>
          <MomentumTrendChart data={momentumTrend || []} />
        </div>

        {/* Risk Distribution Chart */}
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
            Risk Distribution
          </h2>
          <RiskDistributionChart data={riskTrend || []} />
        </div>

        {/* Top Tokens */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ color: '#e8eaf0', fontSize: '16px', fontWeight: 600 }}>Top Tokens</h2>
            <TimeframeSelector selected={topTokensCategory} onChange={handleCategoryChange} />
          </div>
          <TopTokensTable tokens={topTokens || []} category={topTokensCategory} />
        </div>

        {/* Disclaimer */}
        <div style={{ padding: '16px', background: '#1c1f2e', borderRadius: '6px' }}>
          <p style={{ color: '#555b6e', fontSize: '12px', margin: 0 }}>
            <strong>Catatan:</strong> Data analitik di-refresh setiap 60 menit. Trend charts menampilkan
            agregat momentum/risk berdasarkan timeframe yang dipilih. Skor momentum dan distribusi risiko
            dihitung dari snapshot yang tersimpan dalam archive.
          </p>
        </div>
      </div>
    </div>
  );
}
