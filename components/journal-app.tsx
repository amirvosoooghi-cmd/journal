'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Filter, Pencil, Plus, Search, Settings, SlidersHorizontal, Trash2, X } from 'lucide-react';

type Market = 'FOREX' | 'CRYPTO';
type Trade = {
  id: number; market: Market; tradeDate: string; tag: string | null; symbol: string;
  session: string | null; move: string | null; position: string; entry: string | null;
  riskPct: string | null; pnl: string | null; rr: string | null; mfe: string | null;
  rangeTime: string | null; breakoutType: string | null; rangeQuality: string | null;
  touches: number | null; trendFollowing: string | null; reactionFrom: string | null;
  emotions: string[] | null; notes: string | null;
};

type TradeForm = {
  market: Market; tradeDate: string; symbol: string; session: string; position: string;
  rr: string; pnl: string; mfe: string; trendFollowing: string; reactionFrom: string;
  riskPct: string; tag: string; move: string; entry: string; rangeTime: string;
  breakoutType: string; rangeQuality: string; touches: string; emotions: string[]; notes: string;
};

const emptyForm = (): TradeForm => ({
  market: 'FOREX', tradeDate: new Date().toISOString().slice(0, 16), symbol: '', session: 'LONDON',
  position: 'LONG', rr: '', pnl: '', mfe: '', trendFollowing: 'YES', reactionFrom: 'SUPPORT',
  riskPct: '0.5', tag: '', move: '', entry: '', rangeTime: '', breakoutType: '',
  rangeQuality: '', touches: '', emotions: [], notes: ''
});

const n = (v: string | number | null | undefined) => Number(v || 0);
const money = (v: number) => `${v < 0 ? '−' : '+'}$${Math.abs(v).toFixed(2)}`;
const pct = (wins: number, losses: number) => wins + losses ? `${(wins / (wins + losses) * 100).toFixed(1)}%` : '—';
const fmtDate = (v: string) => new Date(v).toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const forexFlags: Record<string, string> = {
  GBPUSD: '🇬🇧 🇺🇸', EURUSD: '🇪🇺 🇺🇸', USDJPY: '🇺🇸 🇯🇵',
  GBPJPY: '🇬🇧 🇯🇵', EURJPY: '🇪🇺 🇯🇵', AUDUSD: '🇦🇺 🇺🇸',
  USDCAD: '🇺🇸 🇨🇦', USDCHF: '🇺🇸 🇨🇭', NZDUSD: '🇳🇿 🇺🇸',
  EURGBP: '🇪🇺 🇬🇧', XAUUSD: '🪙', GOLD: '🪙', XAGUSD: '🥈', SILVER: '🥈'
};

const cryptoIcons: Record<string, string> = {
  BTC: '₿', ETH: '◆', SOL: '◎', LINK: '⬡', AVAX: '▲',
  ONDO: '◈', XRP: '✕', BNB: '◆', DOGE: 'Ð'
};

function SymbolMark({ symbol, market }: { symbol: string; market: Market }) {
  const [logoSource, setLogoSource] = useState(0);
  const clean = symbol.trim().toLowerCase();

  const logoUrls = [
    `https://assets.coincap.io/assets/icons/${clean}@2x.png`,
    `https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/128/color/${clean}.png`
  ];

  if (market === 'FOREX') {
    return <span className="symbol-mark forex-mark">{forexFlags[symbol] || '🌐'}</span>;
  }

  return (
    <span className={`symbol-mark crypto-mark ${clean}`}>
      {logoSource < logoUrls.length ? (
        <img
          src={logoUrls[logoSource]}
          alt={`${symbol} logo`}
          onError={() => setLogoSource(v => v + 1)}
        />
      ) : (
        cryptoIcons[symbol] || symbol.slice(0, 1)
      )}
    </span>
  );
}

function calcMetrics(list: Trade[]) {
  const wins = list.filter(t => n(t.rr) > 0).length;
  const losses = list.filter(t => n(t.rr) < 0).length;
  const pnl = list.reduce((s, t) => s + n(t.pnl), 0);
  const rr = list.reduce((s, t) => s + n(t.rr), 0);
  const grossWin = list.reduce((s, t) => s + Math.max(0, n(t.pnl)), 0);
  const grossLoss = Math.abs(list.reduce((s, t) => s + Math.min(0, n(t.pnl)), 0));

  return {
    wins, losses, pnl, rr, count: list.length,
    win: pct(wins, losses),
    avgR: list.length ? rr / list.length : 0,
    pf: grossLoss ? grossWin / grossLoss : grossWin ? Infinity : 0
  };
}

function CumulativeChart({ trades, range }: { trades: Trade[]; range: string }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const points = useMemo(() => {
    const ordered = [...trades]
      .filter(t => t.pnl != null)
      .sort((a, b) => +new Date(a.tradeDate) - +new Date(b.tradeDate));

    const now = new Date();
    const cutoff =
      range === '3M' ? new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()) :
      range === '1M' ? new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()) :
      range === '1W' ? new Date(now.getTime() - 7 * 86400000) : null;

    const all = ordered.map(t => ({
      date: new Date(t.tradeDate),
      value: n(t.pnl)
    }));

    let base = 0;
    if (cutoff) {
      for (const point of all) {
        if (point.date < cutoff) base += point.value;
      }
    }

    const selected = all.filter(point => !cutoff || point.date >= cutoff);
    let sum = base;

    const curve = selected.map(point => ({
      ...point,
      total: (sum += point.value)
    }));

    if (!curve.length) return [];

    return [{ ...curve[0], total: base }, ...curve];
  }, [trades, range]);

  const width = 720;
  const height = 190;
  const pad = 18;

  if (!points.length) {
    return <div className="chart-empty">Your cumulative P&amp;L curve will appear after trades with a recorded P&amp;L.</div>;
  }

  const vals = points.map(point => point.total);
  let min = Math.min(0, ...vals);
  let max = Math.max(0, ...vals);

  if (min === max) {
    min -= 1;
    max += 1;
  }

  const x = (i: number) =>
    pad + (points.length === 1 ? 0 : i / (points.length - 1)) * (width - pad * 2);

  const y = (v: number) =>
    height - pad - ((v - min) / (max - min)) * (height - pad * 2);

  const line = points
    .map((point, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(point.total)}`)
    .join(' ');

  const area = `${line} L ${x(points.length - 1)} ${height - pad} L ${x(0)} ${height - pad} Z`;

  const first = points[0].date;
  const last = points[points.length - 1].date;
  const active = hoverIndex == null ? null : points[hoverIndex];

  function handleMove(event: React.MouseEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const svgX = ((event.clientX - rect.left) / rect.width) * width;
    const ratio = Math.max(0, Math.min(1, (svgX - pad) / (width - pad * 2)));
    setHoverIndex(Math.round(ratio * (points.length - 1)));
  }

  return (
    <div className="chart-box">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Cumulative profit and loss chart"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIndex(null)}
      >
        {[0, 1, 2, 3].map(i => {
          const v = min + (max - min) * i / 3;
          return (
            <g key={i}>
              <line x1={pad} x2={width - pad} y1={y(v)} y2={y(v)} className="chart-grid" />
              <text x={width - pad} y={y(v) - 5} textAnchor="end" className="chart-axis">
                {v.toFixed(0)}
              </text>
            </g>
          );
        })}

        <path d={area} className="chart-area" />
        <path d={line} className="chart-line" />

        {active && (
          <>
            <line
              x1={x(hoverIndex!)}
              x2={x(hoverIndex!)}
              y1={pad}
              y2={height - pad}
              className="chart-crosshair"
            />
            <circle
              cx={x(hoverIndex!)}
              cy={y(active.total)}
              r="4.5"
              className="chart-hover-dot"
            />
          </>
        )}

        <text x={pad} y={height - 2} className="chart-date">
          {first.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
        </text>
        <text x={width - pad} y={height - 2} textAnchor="end" className="chart-date">
          {last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
        </text>
      </svg>

      {active && (
        <div className="chart-tooltip">
          <b>{money(active.total)}</b>
          <span>{active.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      )}
    </div>
  );
}

function MonthlyPerformance({ trades, market }: { trades: Trade[]; market: Market }) {
  const months = useMemo(() => {
    const now = new Date();

    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
      const year = date.getFullYear();
      const month = date.getMonth();

      const monthTrades = trades.filter(t => {
        const d = new Date(t.tradeDate);
        return d.getFullYear() === year && d.getMonth() === month;
      });

      const stats = calcMetrics(monthTrades);

      return {
        key: `${year}-${month}`,
        label: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        ...stats
      };
    }).reverse();
  }, [trades]);

  return (
    <section className="monthly-performance">
      <div className="monthly-heading">
        <div>
          <div className="section-eyebrow">{market} · MONTHLY BREAKDOWN</div>
          <h2>Last 12 Months</h2>
        </div>
        <span>Monthly trading statistics</span>
      </div>

      <div className="monthly-scroll">
        <table className="monthly-table">
          <thead>
            <tr>
              <th>MONTH</th>
              <th>WIN RATE</th>
              <th>TRADES</th>
              <th>NET R</th>
              <th>NET P&amp;L</th>
            </tr>
          </thead>
          <tbody>
            {months.map(m => (
              <tr key={m.key}>
                <td>{m.label}</td>
                <td>{m.win}</td>
                <td>{m.count}</td>
                <td className={m.rr > 0 ? 'positive' : m.rr < 0 ? 'negative' : ''}>
                  {m.rr > 0 ? '+' : ''}{m.rr.toFixed(2)}R
                </td>
                <td className={m.pnl > 0 ? 'positive' : m.pnl < 0 ? 'negative' : ''}>
                  {money(m.pnl)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function JournalApp() {
  const [rows, setRows] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'OVERVIEW' | Market>('OVERVIEW');
  const [chartRange, setChartRange] = useState('ALL');
  const [query, setQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [sideFilter, setSideFilter] = useState('ALL');
  const [sortNewest, setSortNewest] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Trade | null>(null);
  const [detail, setDetail] = useState<Trade | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<TradeForm>(emptyForm);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/trades', { cache: 'no-store' });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Could not load trades.');
      }
      const data = await r.json();
      setRows(Array.isArray(data) ? data : []);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load trades.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const allMetrics = useMemo(() => calcMetrics(rows), [rows]);
  const forexRows = useMemo(() => rows.filter(t => t.market === 'FOREX'), [rows]);
  const cryptoRows = useMemo(() => rows.filter(t => t.market !== 'FOREX'), [rows]);
  const forexMetrics = useMemo(() => calcMetrics(forexRows), [forexRows]);
  const cryptoMetrics = useMemo(() => calcMetrics(cryptoRows), [cryptoRows]);

  const visibleRows = useMemo(() => {
    const marketRows = tab === 'OVERVIEW' ? rows : rows.filter(t => t.market === tab);

    return [...marketRows]
      .filter(t => `${t.symbol} ${t.session || ''} ${t.position} ${t.trendFollowing || ''} ${t.reactionFrom || ''} ${t.tag || ''} ${t.move || ''} ${t.entry || ''} ${t.breakoutType || ''} ${t.rangeQuality || ''}`
        .toLowerCase().includes(query.toLowerCase()))
      .filter(t => sessionFilter === 'ALL' || t.session === sessionFilter)
      .filter(t => sideFilter === 'ALL' || t.position === sideFilter)
      .sort((a, b) => (sortNewest ? -1 : 1) * (+new Date(a.tradeDate) - +new Date(b.tradeDate)));
  }, [rows, tab, query, sessionFilter, sideFilter, sortNewest]);

  function openNew(market: Market = tab === 'CRYPTO' ? 'CRYPTO' : 'FOREX') {
    setEditing(null);
    setForm({ ...emptyForm(), market, session: market === 'FOREX' ? 'LONDON' : 'NEW YORK' });
    setError('');
    setShowForm(true);
  }

  function openEdit(t: Trade) {
    const d = new Date(t.tradeDate);
    const p = (v: number) => String(v).padStart(2, '0');

    setEditing(t);
    setDetail(null);

    setForm({
      market: t.market || 'CRYPTO',
      tradeDate: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`,
      symbol: t.symbol,
      session: t.session || 'LONDON',
      position: t.position,
      rr: t.rr || '',
      pnl: t.pnl || '',
      mfe: t.mfe || '',
      trendFollowing: t.trendFollowing || '',
      reactionFrom: t.reactionFrom || '',
      riskPct: t.riskPct || '0.5',
      tag: t.tag || '',
      move: t.move || '',
      entry: t.entry || '',
      rangeTime: t.rangeTime || '',
      breakoutType: t.breakoutType || '',
      rangeQuality: t.rangeQuality || '',
      touches: t.touches == null ? '' : String(t.touches),
      emotions: t.emotions || [],
      notes: t.notes || ''
    });

    setShowForm(true);
  }

  async function saveTrade(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const url = editing ? `/api/trades/${editing.id}` : '/api/trades';

      const r = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...form,
          tradeDate: new Date(form.tradeDate).toISOString(),
          touches: form.touches === '' ? null : Number(form.touches)
        })
      });

      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Unable to save trade.');
      }

      setShowForm(false);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save trade.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteTrade(t: Trade) {
    if (!window.confirm(`Delete ${t.symbol} trade from ${fmtDate(t.tradeDate)}? This cannot be undone.`)) return;

    try {
      const r = await fetch(`/api/trades/${t.id}`, { method: 'DELETE' });
      if (!r.ok) throw new Error('Unable to delete trade.');
      setDetail(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to delete trade.');
    }
  }

  function setField<K extends keyof TradeForm>(key: K, value: TradeForm[K]) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  const rangeOptions = ['ALL', '3M', '1M', '1W'];

  return (
    <main className="journal-shell">
      <header className="brand-header">
        <button className="settings-trigger" aria-label="Settings" onClick={() => setSettingsOpen(v => !v)}>
          <Settings size={17} />
        </button>
        <div className="wordmark text-center">VOSOOGHI</div>
        
        <div className="brand-nav">
          {(['OVERVIEW', 'FOREX', 'CRYPTO'] as const).map(x => (
            <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>
              {x === 'OVERVIEW' ? 'Overview' : x === 'FOREX' ? 'Forex' : 'Crypto'}
            </button>
          ))}
        </div>

        {settingsOpen && (
          <div className="settings-popover">
            <div className="popover-title">Display settings</div>
            <label className="setting-row">
              <input type="checkbox" checked={showNotes} onChange={e => setShowNotes(e.target.checked)} />
              Show notes column
            </label>
            <label className="setting-row">
              <input type="checkbox" checked={sortNewest} onChange={e => setSortNewest(e.target.checked)} />
              Newest trades first
            </label>
            <button className="text-action" onClick={() => {
              setQuery('');
              setSessionFilter('ALL');
              setSideFilter('ALL');
              setSettingsOpen(false);
            }}>Reset table filters</button>
          </div>
        )}
      </header>

      {error && !showForm && (
        <div className="global-error">
          {error}
          <button onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}

      {tab === 'OVERVIEW' && (
        <section className="overview-panel">
          <div className="overview-stats">
            <div className="panel-kicker">TOTAL PERFORMANCE <span>FOREX + CRYPTO</span></div>
            <div className="metric-grid total-metrics">
              <Metric label="Net P&L" value={money(allMetrics.pnl)} tone={allMetrics.pnl >= 0 ? 'positive' : 'negative'} />
              <Metric label="Win Rate" value={allMetrics.win} />
              <Metric label="Net R" value={`${allMetrics.rr >= 0 ? '+' : ''}${allMetrics.rr.toFixed(2)}R`} />
              <Metric label="Total Trades" value={String(allMetrics.count)} />
              <Metric label="Average R" value={`${allMetrics.avgR >= 0 ? '+' : ''}${allMetrics.avgR.toFixed(2)}R`} />
              <Metric label="Profit Factor" value={Number.isFinite(allMetrics.pf) ? allMetrics.pf.toFixed(2) : '∞'} />
            </div>
          </div>

          <div className="chart-panel">
            <div className="chart-head">
              <div>
                <div className="panel-kicker">CUMULATIVE P&amp;L</div>
                <div className="chart-subtitle">From your first recorded trade</div>
              </div>
              <div className="range-tabs">
                {rangeOptions.map(x => (
                  <button key={x} onClick={() => setChartRange(x)} className={chartRange === x ? 'selected' : ''}>{x}</button>
                ))}
              </div>
            </div>
            <CumulativeChart trades={rows} range={chartRange} />
          </div>
        </section>
      )}

      {tab === 'OVERVIEW' && (
        <section className="market-cards">
          <MarketCard title="FOREX" metrics={forexMetrics} onClick={() => setTab('FOREX')} />
          <MarketCard title="CRYPTO" metrics={cryptoMetrics} onClick={() => setTab('CRYPTO')} />
        </section>
      )}

      {tab === 'FOREX' && <MonthlyPerformance trades={forexRows} market="FOREX" />}
      {tab === 'CRYPTO' && <MonthlyPerformance trades={cryptoRows} market="CRYPTO" />}

      <section className="history-section">
        <div className="history-head">
          <div>
            <div className="section-eyebrow">{tab === 'OVERVIEW' ? 'ALL MARKETS' : `${tab} JOURNAL`}</div>
            <h1>{tab === 'OVERVIEW' ? 'Trade History' : `${tab === 'FOREX' ? 'Forex' : 'Crypto'} Journal`}</h1>
          </div>
          <button className="cream-button" onClick={() => openNew()}><Plus size={16} /> Add trade</button>
        </div>

        <div className="toolbar">
          <div className="search-control">
            <Search size={15} />
            <input placeholder="Search trades or symbols…" value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <label className="filter-control">
            <Filter size={14} />
            <select value={sessionFilter} onChange={e => setSessionFilter(e.target.value)}>
              <option value="ALL">All sessions</option>
              <option>LONDON</option>
              <option>NEW YORK</option>
              <option>SHANGHAI</option>
              <option>OTHER</option>
            </select>
          </label>
          <label className="filter-control">
            <SlidersHorizontal size={14} />
            <select value={sideFilter} onChange={e => setSideFilter(e.target.value)}>
              <option value="ALL">All sides</option>
              <option>LONG</option>
              <option>SHORT</option>
            </select>
          </label>
        </div>

        <div className="table-scroll">
          <table className="trade-table">
            <thead>
              <tr>
                <th>
                  <button className="sort-button" onClick={() => setSortNewest(v => !v)}>
                    DATE {sortNewest ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
                  </button>
                </th>

                {tab === 'OVERVIEW' && <th>MARKET</th>}

                {tab === 'CRYPTO' ? (
                  <>
                    <th>TAG</th><th>SYMBOL</th><th>SESSION</th><th>MOVE</th><th>SIDE</th>
                    <th>ENTRY</th><th>RISK %</th><th>P&amp;L</th><th>R:R</th><th>MFE (R)</th>
                    <th>RANGE TIME</th><th>BREAKOUT</th><th>RANGE QUALITY</th><th>TOUCHES</th><th>EMOTIONS</th>
                  </>
                ) : (
                  <>
                    <th>SYMBOL</th><th>SESSION</th><th>SIDE</th><th>R:R</th><th>P&amp;L</th><th>MFE (R)</th>
                    {tab === 'FOREX' && <><th>TREND FOLLOWING</th><th>REACTION FROM</th></>}
                  </>
                )}

                {showNotes && <th>NOTES</th>}
                <th></th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={tab === 'CRYPTO' ? (showNotes ? 18 : 17) : tab === 'OVERVIEW' ? (showNotes ? 10 : 9) : (showNotes ? 11 : 10)} className="empty-cell">
                    Loading your journal…
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={tab === 'CRYPTO' ? (showNotes ? 18 : 17) : tab === 'OVERVIEW' ? (showNotes ? 10 : 9) : (showNotes ? 11 : 10)} className="empty-cell">
                    No trades found. Add your first trade to begin.
                  </td>
                </tr>
              ) : visibleRows.map(t => (
                <tr key={t.id} onClick={() => setDetail(t)} className="trade-row">
                  <td className="date-cell">{fmtDate(t.tradeDate)}</td>

                  {tab === 'OVERVIEW' && <td><span className="market-tag">{t.market || 'CRYPTO'}</span></td>}

                  {tab === 'CRYPTO' ? (
                    <>
                      <td>{t.tag || '—'}</td>
                      <td>
                        <span className="symbol-cell">
                          <SymbolMark symbol={t.symbol} market="CRYPTO" />
                          <b>{t.symbol}</b>
                        </span>
                      </td>
                      <td><span className="data-pill neutral">{t.session || '—'}</span></td>
                      <td>{t.move || '—'}</td>
                      <td><span className={`data-pill ${t.position === 'LONG' ? 'long' : 'short'}`}>{t.position}</span></td>
                      <td>{t.entry || '—'}</td>
                      <td>{t.riskPct == null ? '—' : `${t.riskPct}%`}</td>
                      <td className={n(t.pnl) >= 0 ? 'positive' : 'negative'}>{t.pnl == null ? '—' : money(n(t.pnl))}</td>
                      <td className={n(t.rr) >= 0 ? 'positive' : 'negative'}>{t.rr == null ? '—' : `${n(t.rr) > 0 ? '+' : ''}${n(t.rr).toFixed(2)}R`}</td>
                      <td>{t.mfe == null ? '—' : `${n(t.mfe).toFixed(2)}R`}</td>
                      <td>{t.rangeTime || '—'}</td>
                      <td>{t.breakoutType || '—'}</td>
                      <td>{t.rangeQuality || '—'}</td>
                      <td>{t.touches ?? '—'}</td>
                      <td>{t.emotions?.length ? t.emotions.map(emotion => emotion.split(' ')[0]).join(' ') : '—'}</td>
                    </>
                  ) : (
                    <>
                      <td>
                        <span className="symbol-cell">
                          <SymbolMark symbol={t.symbol} market={t.market || 'CRYPTO'} />
                          <b>{t.symbol}</b>
                        </span>
                      </td>
                      <td><span className="data-pill neutral">{t.session || '—'}</span></td>
                      <td><span className={`data-pill ${t.position === 'LONG' ? 'long' : 'short'}`}>{t.position}</span></td>
                      <td className={n(t.rr) >= 0 ? 'positive' : 'negative'}>{t.rr == null ? '—' : `${n(t.rr) > 0 ? '+' : ''}${n(t.rr).toFixed(2)}R`}</td>
                      <td className={n(t.pnl) >= 0 ? 'positive' : 'negative'}>{t.pnl == null ? '—' : money(n(t.pnl))}</td>
                      <td>{t.mfe == null ? '—' : `${n(t.mfe).toFixed(2)}R`}</td>

                      {tab === 'FOREX' && (
                        <>
                          <td><span className={`data-pill ${t.trendFollowing === 'YES' ? 'long' : t.trendFollowing === 'NO' ? 'short' : 'neutral'}`}>{t.trendFollowing || '—'}</span></td>
                          <td><span className="data-pill neutral">{t.reactionFrom || '—'}</span></td>
                        </>
                      )}
                    </>
                  )}

                  {showNotes && <td className="note-cell">{t.notes ? 'View note' : '—'}</td>}

                  <td className="row-actions">
                    <button title="Edit trade" onClick={e => { e.stopPropagation(); openEdit(t); }}><Pencil size={14} /></button>
                    <button title="Delete trade" onClick={e => { e.stopPropagation(); deleteTrade(t); }}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-foot">
          Showing {visibleRows.length} of {tab === 'OVERVIEW' ? rows.length : tab === 'FOREX' ? forexRows.length : cryptoRows.length} trades
          <span>Click a trade for details · Use the pencil to edit</span>
        </div>
      </section>

      {showForm && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <form className="trade-modal" onSubmit={saveTrade}>
            <div className="modal-heading">
              <div>
                <div className="section-eyebrow">TRADE MANAGEMENT</div>
                <h2>{editing ? 'Edit trade' : 'Add trade'}</h2>
              </div>
              <button type="button" className="close-button" onClick={() => setShowForm(false)}><X size={18} /></button>
            </div>

            <div className="form-fields">
              <label>Market
                <select value={form.market} onChange={e => setField('market', e.target.value as Market)}>
                  <option value="FOREX">Forex</option><option value="CRYPTO">Crypto</option>
                </select>
              </label>
              <label>Date &amp; time
                <input type="datetime-local" value={form.tradeDate} onChange={e => setField('tradeDate', e.target.value)} required />
              </label>
              <label>Symbol
                <input value={form.symbol} onChange={e => setField('symbol', e.target.value.toUpperCase())} placeholder={form.market === 'FOREX' ? 'GBPUSD / XAUUSD' : 'BTC / ETH / SOL'} required />
              </label>
              <label>Session
                <select value={form.session} onChange={e => setField('session', e.target.value)}>
                  {['LONDON', 'NEW YORK', 'SHANGHAI', 'OTHER'].map(x => <option key={x}>{x}</option>)}
                </select>
              </label>
              <label>Side
                <select value={form.position} onChange={e => setField('position', e.target.value)}>
                  <option>LONG</option><option>SHORT</option>
                </select>
              </label>
              <label>R:R
                <input type="number" step="0.01" value={form.rr} onChange={e => setField('rr', e.target.value)} placeholder="e.g. 2" />
              </label>
              <label>P&amp;L ($)
                <input type="number" step="0.01" value={form.pnl} onChange={e => setField('pnl', e.target.value)} placeholder="e.g. 100" />
              </label>
              <label>MFE (R)
                <input type="number" step="0.01" value={form.mfe} onChange={e => setField('mfe', e.target.value)} />
              </label>

              {form.market === 'FOREX' ? (
                <>
                  <label>Trend following
                    <select value={form.trendFollowing} onChange={e => setField('trendFollowing', e.target.value)}>
                      <option value="">Select</option><option>YES</option><option>NO</option><option>RANGE</option>
                    </select>
                  </label>
                  <label>Reaction from
                    <select value={form.reactionFrom} onChange={e => setField('reactionFrom', e.target.value)}>
                      <option value="">Select</option>
                      {['RESISTANCE', 'SUPPORT', 'NO REACTION', 'OPPOSITE FAKE', 'OPPOSITE'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label>Risk %
                    <input type="number" step="0.01" value={form.riskPct} onChange={e => setField('riskPct', e.target.value)} />
                  </label>
                  <label>Trade tag
                    <input value={form.tag} onChange={e => setField('tag', e.target.value)} placeholder="f001" />
                  </label>
                  <label>Move
                    <input value={form.move} onChange={e => setField('move', e.target.value)} />
                  </label>
                  <label>Entry
                    <input value={form.entry} onChange={e => setField('entry', e.target.value)} />
                  </label>
                  <label>Range time
                    <input value={form.rangeTime} onChange={e => setField('rangeTime', e.target.value)} />
                  </label>
                  <label>Breakout type
                    <select value={form.breakoutType} onChange={e => setField('breakoutType', e.target.value)}>
                      <option value="">Select</option>
                      {['SHARP', 'NOISE', 'FAKE', 'EXPANSION'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </label>
                  <label>Range quality
                    <select value={form.rangeQuality} onChange={e => setField('rangeQuality', e.target.value)}>
                      <option value="">Select</option>
                      {['GOOD', 'AVERAGE', 'INVALID', 'CLEAN & STRONG', 'MESSY'].map(x => <option key={x}>{x}</option>)}
                    </select>
                  </label>
                  <label>Touches
                    <input type="number" min="0" value={form.touches} onChange={e => setField('touches', e.target.value)} />
                  </label>
                </>
              )}
            </div>

            <label className="notes-field">Notes
              <textarea rows={3} value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Trade context, execution and lessons…" />
            </label>

            {error && <div className="form-error">{error}</div>}

            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="cream-button" disabled={saving}>
                {saving ? 'Saving…' : <><Check size={15} /> {editing ? 'Save changes' : 'Save trade'}</>}
              </button>
            </div>
          </form>
        </div>
      )}

      {detail && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDetail(null); }}>
          <div className="detail-modal">
            <div className="modal-heading">
              <div>
                <div className="section-eyebrow">{detail.market} TRADE · #{detail.tag || detail.id}</div>
                <h2>
                  <SymbolMark symbol={detail.symbol} market={detail.market || 'CRYPTO'} />
                  {detail.symbol}
                  <span className={`data-pill ${detail.position === 'LONG' ? 'long' : 'short'}`}>{detail.position}</span>
                </h2>
                <p>{fmtDate(detail.tradeDate)}</p>
              </div>
              <button className="close-button" onClick={() => setDetail(null)}><X size={18} /></button>
            </div>

            <div className="detail-grid">
              {[
                ['Session', detail.session],
                ['R:R', detail.rr],
                ['P&L', detail.pnl == null ? null : money(n(detail.pnl))],
                ['MFE', detail.mfe],
                ['Trend following', detail.trendFollowing],
                ['Reaction from', detail.reactionFrom],
                ['Risk', detail.riskPct],
                ['Notes', detail.notes]
              ].map(([k, v]) => (
                <div key={k as string}><span>{k}</span><b>{v || '—'}</b></div>
              ))}
            </div>

            <div className="modal-actions">
              <button className="secondary-button danger-button" onClick={() => deleteTrade(detail)}><Trash2 size={14} /> Delete</button>
              <button className="cream-button" onClick={() => openEdit(detail)}><Pencil size={14} /> Edit trade</button>
            </div>
          </div>
        </div>
      )}

      <footer className="journal-footer">
        <span>VOSOOGHI</span>
        <span>DISCIPLINE OVER IMPULSE · DATA OVER OPINION</span>
        <span>{rows.length} RECORDED TRADES</span>
      </footer>
    </main>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return <div className="metric"><span>{label}</span><b className={tone || ''}>{value}</b></div>;
}

function MarketCard({ title, metrics, onClick }: { title: string; metrics: ReturnType<typeof calcMetrics>; onClick: () => void }) {
  return (
    <button className="market-card" onClick={onClick}>
      <div className="market-card-title">{title}<span>VIEW JOURNAL ↗</span></div>
      <div className="market-card-metrics">
        <Metric label="Net P&L" value={money(metrics.pnl)} tone={metrics.pnl >= 0 ? 'positive' : 'negative'} />
        <Metric label="Win Rate" value={metrics.win} />
        <Metric label="Net R" value={`${metrics.rr >= 0 ? '+' : ''}${metrics.rr.toFixed(2)}R`} />
        <Metric label="Trades" value={String(metrics.count)} />
      </div>
    </button>
  );
}