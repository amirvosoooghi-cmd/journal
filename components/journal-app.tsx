'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, CalendarDays, Check, ChevronDown, CircleHelp, Filter, LineChart, Pencil, Plus, Search, Settings, SlidersHorizontal, Trash2, X, LayoutDashboard, TrendingUp, Bitcoin, Building2, ChevronRight, ShieldCheck, Home, Menu } from 'lucide-react';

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

const emptyForm = (market: Market = 'FOREX'): TradeForm => ({
  market, tradeDate: new Date().toISOString().slice(0, 16), symbol: '',
  session: market === 'FOREX' ? 'LONDON' : 'NEW YORK',
  position: 'LONG', rr: '', pnl: '', mfe: '',
  trendFollowing: market === 'FOREX' ? 'YES' : '',
  reactionFrom: market === 'FOREX' ? 'SUPPORT' : '',
  riskPct: market === 'FOREX' ? '0.5' : '0.25',
  tag: '', move: '', entry: market === 'CRYPTO' ? 'STOP B/S' : '',
  rangeTime: '', breakoutType: '', rangeQuality: '', touches: '',
  emotions: [], notes: ''
});
const n = (v: string | number | null | undefined) => Number(v || 0);
const money = (v: number) => `${v < 0 ? '−' : '+'}$${Math.abs(v).toFixed(2)}`;
const pct = (wins: number, losses: number) => wins + losses ? `${(wins / (wins + losses) * 100).toFixed(1)}%` : '—';
const fmtDate = (v: string) => new Date(v).toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const forexFlags: Record<string, string> = { GBPUSD: '🇬🇧 🇺🇸', EURUSD: '🇪🇺 🇺🇸', USDJPY: '🇺🇸 🇯🇵', GBPJPY: '🇬🇧 🇯🇵', EURJPY: '🇪🇺 🇯🇵', AUDUSD: '🇦🇺 🇺🇸', USDCAD: '🇺🇸 🇨🇦', USDCHF: '🇺🇸 🇨🇭', NZDUSD: '🇳🇿 🇺🇸', EURGBP: '🇪🇺 🇬🇧', XAUUSD: '🪙', GOLD: '🪙', XAGUSD: '🥈', SILVER: '🥈' };
const cryptoIcons: Record<string, string> = { BTC: '₿', ETH: '◆', SOL: '◎', LINK: '⬡', AVAX: '▲', ONDO: '◈', XRP: '✕', BNB: '◆', DOGE: 'Ð' };
const cryptoEmotions = [
  '😰 Stress', '🏃 FOMO', '💪 Confidence', '🎯 Plan Discipline',
  '🛑 Stop-Loss Fear', '😊 Happiness', '🌤️ Hope', '😤 Frustration',
  '😞 Disappointment', '⏳ Impatience', '🧘 Calm', '⚡ Overconfidence'
];
function SymbolMark({ symbol, market }: { symbol: string; market: Market }) {
  if (market === 'FOREX') return <span className="symbol-mark forex-mark">{forexFlags[symbol] || '🌐'}</span>;
  return <span className={`symbol-mark crypto-mark ${symbol.toLowerCase()}`}>{cryptoIcons[symbol] || symbol.slice(0, 1)}</span>;
}
function calcMetrics(list: Trade[]) {
  const wins = list.filter(t => n(t.rr) > 0).length;
  const losses = list.filter(t => n(t.rr) < 0).length;
  const pnl = list.reduce((s, t) => s + n(t.pnl), 0);
  const rr = list.reduce((s, t) => s + n(t.rr), 0);
  const grossWin = list.reduce((s, t) => s + Math.max(0, n(t.pnl)), 0);
  const grossLoss = Math.abs(list.reduce((s, t) => s + Math.min(0, n(t.pnl)), 0));
  return { wins, losses, pnl, rr, count: list.length, win: pct(wins, losses), avgR: list.length ? rr / list.length : 0, pf: grossLoss ? grossWin / grossLoss : grossWin ? Infinity : 0 };
}
function CumulativeChart({ trades, range }: { trades: Trade[]; range: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const points = useMemo(() => {
    const ordered = [...trades].filter(t => t.pnl != null).sort((a, b) => +new Date(a.tradeDate) - +new Date(b.tradeDate));
    const now = new Date();
    const cutoff = range === '3M' ? new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()) : range === '1M' ? new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()) : range === '1W' ? new Date(now.getTime() - 7 * 86400000) : null;
    const all = ordered.map(t => ({ date: new Date(t.tradeDate), value: n(t.pnl), symbol: t.symbol }));
    let base = 0;
    if (cutoff) for (const p of all) if (p.date < cutoff) base += p.value;
    const selected = all.filter(p => !cutoff || p.date >= cutoff);
    let sum = base;
    const curve = selected.map(p => ({ ...p, total: (sum += p.value) }));
    if (!curve.length) return [];
    return [{ ...curve[0], total: base, value: 0, symbol: 'Starting balance' }, ...curve];
  }, [trades, range]);
  const width = 720, height = 190, pad = 18;
  if (!points.length) return <div className="chart-empty">Your cumulative P&amp;L curve will appear after trades with a recorded P&amp;L.</div>;
  const vals = points.map(p => p.total);
  let min = Math.min(0, ...vals), max = Math.max(0, ...vals);
  if (min === max) { min -= 1; max += 1; }
  const x = (i: number) => pad + (points.length === 1 ? 0 : i / (points.length - 1)) * (width - pad * 2);
  const y = (v: number) => height - pad - ((v - min) / (max - min)) * (height - pad * 2);
  const line = points.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.total)}`).join(' ');
  const area = `${line} L ${x(points.length - 1)} ${height - pad} L ${x(0)} ${height - pad} Z`;
  const first = points[0].date, last = points[points.length - 1].date;
  const active = activeIndex == null ? null : points[activeIndex];
  function selectNearest(event: import('react').PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const ratio = Math.max(0, Math.min(1, (px - pad) / (width - pad * 2)));
    setActiveIndex(points.length < 2 ? 0 : Math.round(ratio * (points.length - 1)));
  }
  return <div className="chart-box">
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Cumulative profit and loss chart" onPointerMove={selectNearest} onPointerDown={selectNearest} onPointerLeave={(event) => { if (event.pointerType === 'mouse') setActiveIndex(null); }}>
      {[0, 1, 2, 3].map(i => { const v = min + (max - min) * i / 3; return <g key={i}><line x1={pad} x2={width - pad} y1={y(v)} y2={y(v)} className="chart-grid"/><text x={width - pad} y={y(v) - 5} textAnchor="end" className="chart-axis">{v.toFixed(0)}</text></g>; })}
      <path d={area} className="chart-area"/><path d={line} className="chart-line"/>
      {points.slice(1).map((p, i) => <circle key={`${p.date.toISOString()}-${i}`} cx={x(i + 1)} cy={y(p.total)} r="3.5" className={`chart-point ${activeIndex === i + 1 ? 'is-active' : ''}`} />)}
      {active && <g className="chart-crosshair"><line x1={x(activeIndex!)} x2={x(activeIndex!)} y1={pad} y2={height-pad}/><circle cx={x(activeIndex!)} cy={y(active.total)} r="6"/></g>}
      <rect x={pad} y={pad} width={width-pad*2} height={height-pad*2} fill="transparent" pointerEvents="all"/>
      <text x={pad} y={height - 2} className="chart-date">{first.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</text>
      <text x={width - pad} y={height - 2} textAnchor="end" className="chart-date">{last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</text>
    </svg>
    {active && <div className="chart-tooltip" style={{ left: `${Math.min(84, Math.max(16, x(activeIndex!) / width * 100))}%`, top: `${Math.max(4, y(active.total) / height * 100)}%` }}>
      <strong>{money(active.total)}</strong>
      <span>{active.symbol === 'Starting balance' ? 'Starting balance' : `${active.symbol} · Trade P&L ${money(active.value)}`}</span>
      <small>{active.date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</small>
    </div>}
  </div>;
}

export default function JournalApp() {
  const [rows, setRows] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'OVERVIEW' | Market | 'TOWER' | 'VILLA'>('OVERVIEW');
  const [chartRange, setChartRange] = useState('ALL');
  const [query, setQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [sideFilter, setSideFilter] = useState('ALL');
  const [sortNewest, setSortNewest] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Trade | null>(null);
  const [detail, setDetail] = useState<Trade | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<TradeForm>(emptyForm);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/trades', { cache: 'no-store' });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Could not load trades.'); }
      const data = await r.json(); setRows(Array.isArray(data) ? data : []); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load trades.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const allMetrics = useMemo(() => calcMetrics(rows), [rows]);
  const forexRows = useMemo(() => rows.filter(t => t.market === 'FOREX'), [rows]);
  const cryptoRows = useMemo(() => rows.filter(t => t.market !== 'FOREX'), [rows]);
  const forexMetrics = useMemo(() => calcMetrics(forexRows), [forexRows]);
  const cryptoMetrics = useMemo(() => calcMetrics(cryptoRows), [cryptoRows]);
  const visibleRows = useMemo(() => {
    const marketRows = tab === 'OVERVIEW' ? rows : (tab === 'TOWER' || tab === 'VILLA') ? [] : rows.filter(t => t.market === tab);
    return [...marketRows].filter(t => `${t.symbol} ${t.session || ''} ${t.position} ${t.trendFollowing || ''} ${t.reactionFrom || ''} ${t.tag || ''} ${t.move || ''} ${t.entry || ''} ${t.breakoutType || ''} ${t.rangeQuality || ''}`.toLowerCase().includes(query.toLowerCase()))
      .filter(t => sessionFilter === 'ALL' || t.session === sessionFilter)
      .filter(t => sideFilter === 'ALL' || t.position === sideFilter)
      .sort((a, b) => (sortNewest ? -1 : 1) * (+new Date(a.tradeDate) - +new Date(b.tradeDate)));
  }, [rows, tab, query, sessionFilter, sideFilter, sortNewest]);

  function openNew(market: Market = tab === 'CRYPTO' ? 'CRYPTO' : 'FOREX') {
    setEditing(null); setForm(emptyForm(market)); setError(''); setShowForm(true);
  }
  function openEdit(t: Trade) {
    const d = new Date(t.tradeDate); const p = (v: number) => String(v).padStart(2, '0');
    setEditing(t); setDetail(null);
    setForm({ market: t.market || 'CRYPTO', tradeDate: `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`, symbol: t.symbol, session: t.session || 'LONDON', position: t.position, rr: t.rr || '', pnl: t.pnl || '', mfe: t.mfe || '', trendFollowing: t.trendFollowing || '', reactionFrom: t.reactionFrom || '', riskPct: t.riskPct || (t.market === 'FOREX' ? '0.5' : '0.25'), tag: t.tag || '', move: t.move || '', entry: t.entry || '', rangeTime: t.rangeTime || '', breakoutType: t.breakoutType || '', rangeQuality: t.rangeQuality || '', touches: t.touches == null ? '' : String(t.touches), emotions: t.emotions || [], notes: t.notes || '' });
    setShowForm(true);
  }
  async function saveTrade(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const url = editing ? `/api/trades/${editing.id}` : '/api/trades';
      const r = await fetch(url, { method: editing ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...form, tradeDate: new Date(form.tradeDate).toISOString(), touches: form.touches === '' ? null : Number(form.touches) }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Unable to save trade.'); }
      setShowForm(false); setEditing(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save trade.'); }
    finally { setSaving(false); }
  }
  async function deleteTrade(t: Trade) {
    if (!window.confirm(`Delete ${t.symbol} trade from ${fmtDate(t.tradeDate)}? This cannot be undone.`)) return;
    try { const r = await fetch(`/api/trades/${t.id}`, { method: 'DELETE' }); if (!r.ok) throw new Error('Unable to delete trade.'); setDetail(null); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to delete trade.'); }
  }
  function setField<K extends keyof TradeForm>(key: K, value: TradeForm[K]) { setForm(prev => ({ ...prev, [key]: value })); }
  const rangeOptions = ['ALL', '3M', '1M', '1W'];

  return <main className={`journal-shell glass-app ${mobileSidebarOpen ? 'sidebar-open' : ''}`}>
    {mobileSidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileSidebarOpen(false)}/>}
    <aside className="app-sidebar">
      <div className="sidebar-brand"><div className="sidebar-logo">V</div><div className="sidebar-wordmark">VOSOOGHI<span>PRIVATE WORKSPACE</span></div></div>
      <div className="sidebar-caption">YOUR SPACE</div>
      <button className={`sidebar-link tower-link ${tab === 'TOWER' ? 'active' : ''}`} onClick={() => { setTab('TOWER'); setMobileSidebarOpen(false); }}><span className="sidebar-icon"><Building2 size={17}/></span><span>Tower</span><span className="sidebar-external">↗</span></button>
      <button className={`sidebar-link villa-link ${tab === 'VILLA' ? 'active' : ''}`} onClick={() => { setTab('VILLA'); setMobileSidebarOpen(false); }}><span className="sidebar-icon"><Home size={17}/></span><span>Villa</span><span className="sidebar-external">↗</span></button>
      <div className="sidebar-spacer"/>
      <div className="sidebar-status"><i/><span>ALL SYSTEMS NORMAL</span></div>
      <div className="sidebar-profile"><div className="profile-avatar">AV</div><div className="profile-copy"><b>Amir Vosoughi</b><span>Personal workspace</span></div><span className="profile-menu">···</span></div>
    </aside>
    <div className="main-content">
    <header className="brand-header">
      <button className="mobile-menu-trigger" aria-label="Toggle navigation" aria-expanded={mobileSidebarOpen} onClick={() => setMobileSidebarOpen(v => !v)}><Menu size={19}/></button>
      <button className="settings-trigger" aria-label="Settings" onClick={() => setSettingsOpen(v => !v)}><Settings size={17}/></button>
      <div className="wordmark">VOSOOGHI</div>
      <div className="brand-nav">{(['OVERVIEW', 'FOREX', 'CRYPTO'] as const).map(x => <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>{x === 'OVERVIEW' ? 'Overview' : x === 'FOREX' ? 'Forex' : 'Crypto'}</button>)}</div>
      {settingsOpen && <div className="settings-popover"><div className="popover-title">Display settings</div><label className="setting-row"><input type="checkbox" checked={showNotes} onChange={e => setShowNotes(e.target.checked)}/> Show notes column</label><label className="setting-row"><input type="checkbox" checked={sortNewest} onChange={e => setSortNewest(e.target.checked)}/> Newest trades first</label><button className="text-action" onClick={() => { setQuery(''); setSessionFilter('ALL'); setSideFilter('ALL'); setSettingsOpen(false); }}>Reset table filters</button></div>}
    </header>

    {error && !showForm && <div className="global-error">{error}<button onClick={() => setError('')}><X size={14}/></button></div>}

    {tab === 'OVERVIEW' && <section className="overview-panel">
      <div className="overview-stats"><div className="panel-kicker">TOTAL PERFORMANCE <span>FOREX + CRYPTO</span></div>
        <div className="metric-grid total-metrics">
          <Metric label="Net P&L" value={money(allMetrics.pnl)} tone={allMetrics.pnl >= 0 ? 'positive' : 'negative'}/>
          <Metric label="Win Rate" value={allMetrics.win}/><Metric label="Net R" value={`${allMetrics.rr >= 0 ? '+' : ''}${allMetrics.rr.toFixed(2)}R`}/>
          <Metric label="Total Trades" value={String(allMetrics.count)}/><Metric label="Average R" value={`${allMetrics.avgR >= 0 ? '+' : ''}${allMetrics.avgR.toFixed(2)}R`}/><Metric label="Profit Factor" value={Number.isFinite(allMetrics.pf) ? allMetrics.pf.toFixed(2) : '∞'}/>
        </div>
      </div>
      <div className="chart-panel"><div className="chart-head"><div><div className="panel-kicker">CUMULATIVE P&amp;L</div><div className="chart-subtitle">From your first recorded trade</div></div><div className="range-tabs">{rangeOptions.map(x => <button key={x} onClick={() => setChartRange(x)} className={chartRange === x ? 'selected' : ''}>{x}</button>)}</div></div><CumulativeChart trades={rows} range={chartRange}/></div>
    </section>}

    {tab === 'OVERVIEW' && <section className="market-cards"><MarketCard title="FOREX" metrics={forexMetrics} onClick={() => setTab('FOREX')}/><MarketCard title="CRYPTO" metrics={cryptoMetrics} onClick={() => setTab('CRYPTO')}/></section>}
    {tab === 'OVERVIEW' && <ActivityCalendar trades={rows}/>}

    {tab !== 'OVERVIEW' && tab !== 'TOWER' && tab !== 'VILLA' && <MonthlyPerformance market={tab} trades={tab === 'FOREX' ? forexRows : cryptoRows}/>}

    {tab === 'TOWER' && <section className="tower-section"><div className="tower-heading"><div><div className="section-eyebrow">VOSOOGHI REAL ESTATE</div><h1>Vosooghi Tower</h1><p>Exterior architecture · Private duplex penthouse</p></div><span className="tower-status">INTERACTIVE 3D EXPERIENCE</span></div><div className="tower-frame"><iframe src="/tower.html" title="Vosooghi Tower 3D experience" loading="lazy" allow="fullscreen" /></div></section>}

    {tab === 'VILLA' && <section className="tower-section villa-section"><div className="tower-heading"><div><div className="section-eyebrow">VOSOOGHI REAL ESTATE</div><h1>Vosooghi Villa</h1><p>The Green Estate · Mazandaran inspired private residence</p></div><span className="tower-status">INTERACTIVE 3D EXPERIENCE</span></div><div className="tower-frame"><iframe src="/villa.html" title="Vosooghi Villa 3D experience" loading="lazy" allow="fullscreen" /></div></section>}

    {tab !== 'TOWER' && tab !== 'VILLA' && <section className="history-section">
      <div className="history-head"><div><div className="section-eyebrow">{tab === 'OVERVIEW' ? 'ALL MARKETS' : `${tab} JOURNAL`}</div><h1>{tab === 'OVERVIEW' ? 'Trade History' : `${tab === 'FOREX' ? 'Forex' : 'Crypto'} Journal`}</h1></div><button className="cream-button" onClick={() => openNew()}><Plus size={16}/> Add trade</button></div>
      <div className="toolbar"><div className="search-control"><Search size={15}/><input placeholder="Search trades or symbols…" value={query} onChange={e => setQuery(e.target.value)}/></div><label className="filter-control"><Filter size={14}/><select value={sessionFilter} onChange={e => setSessionFilter(e.target.value)}><option value="ALL">All sessions</option><option>LONDON</option><option>NEW YORK</option><option>SHANGHAI</option><option>OTHER</option></select></label><label className="filter-control"><SlidersHorizontal size={14}/><select value={sideFilter} onChange={e => setSideFilter(e.target.value)}><option value="ALL">All sides</option><option>LONG</option><option>SHORT</option></select></label></div>
      {(() => {
        const cryptoView = tab === 'CRYPTO';
        const forexView = tab === 'FOREX';
        const headers = cryptoView
          ? ['DATE','TAG','SYMBOL','SESSION','MOVE','POSITION','ENTRY','RISK %','P&L','R:R','MFE (R)','RANGE TIME','BREAKOUT','RANGE QUALITY','TOUCHES','EMOTIONS',...(showNotes ? ['NOTES'] : []),'']
          : forexView
            ? ['DATE','SYMBOL','SESSION','SIDE','R:R','P&L','MFE (R)','TREND FOLLOWING','REACTION FROM',...(showNotes ? ['NOTES'] : []),'']
            : ['DATE','MARKET','SYMBOL','SESSION','SIDE','R:R','P&L','MFE (R)',...(showNotes ? ['NOTES'] : []),''];
        return <div className="table-scroll"><table className="trade-table"><thead><tr>{headers.map((h, i) => <th key={`${h}-${i}`}>{h === 'DATE' ? <button className="sort-button" onClick={() => setSortNewest(v => !v)}>DATE {sortNewest ? <ArrowDown size={12}/> : <ArrowUp size={12}/>}</button> : h}</th>)}</tr></thead>
          <tbody>{loading ? <tr><td colSpan={headers.length} className="empty-cell">Loading your journal…</td></tr> : visibleRows.length === 0 ? <tr><td colSpan={headers.length} className="empty-cell">No trades found. Add your first trade to begin.</td></tr> : visibleRows.map(t => <tr key={t.id} onClick={() => setDetail(t)} className="trade-row">
            <td className="date-cell">{fmtDate(t.tradeDate)}</td>
            {cryptoView ? <>
              <td>{t.tag || '—'}</td>
              <td><span className="symbol-cell"><SymbolMark symbol={t.symbol} market="CRYPTO"/><b>{t.symbol}</b></span></td>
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
              <td>{t.emotions?.length ? t.emotions.map(e => e.split(' ')[0]).join(' ') : '—'}</td>
              {showNotes && <td className="note-cell">{t.notes ? 'View note' : '—'}</td>}
            </> : <>
              {tab === 'OVERVIEW' && <td><span className="market-tag">{t.market || 'CRYPTO'}</span></td>}
              <td><span className="symbol-cell"><SymbolMark symbol={t.symbol} market={t.market || 'CRYPTO'}/><b>{t.symbol}</b></span></td>
              <td><span className="data-pill neutral">{t.session || '—'}</span></td>
              <td><span className={`data-pill ${t.position === 'LONG' ? 'long' : 'short'}`}>{t.position}</span></td>
              <td className={n(t.rr) >= 0 ? 'positive' : 'negative'}>{t.rr == null ? '—' : `${n(t.rr) > 0 ? '+' : ''}${n(t.rr).toFixed(2)}R`}</td>
              <td className={n(t.pnl) >= 0 ? 'positive' : 'negative'}>{t.pnl == null ? '—' : money(n(t.pnl))}</td>
              <td>{t.mfe == null ? '—' : `${n(t.mfe).toFixed(2)}R`}</td>
              {forexView && <><td><span className={`data-pill ${t.trendFollowing === 'YES' ? 'long' : t.trendFollowing === 'NO' ? 'short' : 'neutral'}`}>{t.trendFollowing || '—'}</span></td><td><span className="data-pill neutral">{t.reactionFrom || '—'}</span></td></>}
              {showNotes && <td className="note-cell">{t.notes ? 'View note' : '—'}</td>}
            </>}
            <td className="row-actions"><button title="Edit trade" onClick={e => { e.stopPropagation(); openEdit(t); }}><Pencil size={14}/></button><button title="Delete trade" onClick={e => { e.stopPropagation(); deleteTrade(t); }}><Trash2 size={14}/></button></td>
          </tr>)}</tbody></table></div>;
      })()}
      <div className="table-foot">Showing {visibleRows.length} of {tab === 'OVERVIEW' ? rows.length : tab === 'FOREX' ? forexRows.length : cryptoRows.length} trades <span>Click a trade for details · Use the pencil to edit</span></div>
    </section>}

    {showForm && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false); }}><form className="trade-modal" onSubmit={saveTrade}><div className="modal-heading"><div><div className="section-eyebrow">TRADE MANAGEMENT</div><h2>{editing ? 'Edit trade' : 'Add trade'}</h2></div><button type="button" className="close-button" onClick={() => setShowForm(false)}><X size={18}/></button></div>
      <div className="form-fields"><label>Market<select value={form.market} onChange={e => { const market = e.target.value as Market; setForm(prev => ({...prev, market, session: market === 'FOREX' ? 'LONDON' : 'NEW YORK', riskPct: market === 'FOREX' ? '0.5' : '0.25', trendFollowing: market === 'FOREX' ? 'YES' : '', reactionFrom: market === 'FOREX' ? 'SUPPORT' : '', tag: market === 'CRYPTO' ? prev.tag : '', move: market === 'CRYPTO' ? prev.move : '', entry: market === 'CRYPTO' ? (prev.entry || 'STOP B/S') : '', rangeTime: market === 'CRYPTO' ? prev.rangeTime : '', breakoutType: market === 'CRYPTO' ? prev.breakoutType : '', rangeQuality: market === 'CRYPTO' ? prev.rangeQuality : '', touches: market === 'CRYPTO' ? prev.touches : '', emotions: market === 'CRYPTO' ? prev.emotions : []})); }}><option value="FOREX">Forex</option><option value="CRYPTO">Crypto</option></select></label><label>Date &amp; time<input type="datetime-local" value={form.tradeDate} onChange={e => setField('tradeDate', e.target.value)} required/></label><label>Symbol<input value={form.symbol} onChange={e => setField('symbol', e.target.value.toUpperCase())} placeholder={form.market === 'FOREX' ? 'GBPUSD / XAUUSD' : 'BTC / ETH / SOL'} required/></label><label>Session<select value={form.session} onChange={e => setField('session', e.target.value)}>{['LONDON','NEW YORK','SHANGHAI','OTHER'].map(x => <option key={x}>{x}</option>)}</select></label><label>Side<select value={form.position} onChange={e => setField('position', e.target.value)}><option>LONG</option><option>SHORT</option></select></label><label>R:R<input type="number" step="0.01" value={form.rr} onChange={e => setField('rr', e.target.value)} placeholder="e.g. 2"/></label><label>P&amp;L ($)<input type="number" step="0.01" value={form.pnl} onChange={e => setField('pnl', e.target.value)} placeholder="e.g. 100"/></label><label>MFE (R)<input type="number" step="0.01" value={form.mfe} onChange={e => setField('mfe', e.target.value)}/></label>
      {form.market === 'FOREX' ? <><label>Trend following<select value={form.trendFollowing} onChange={e => setField('trendFollowing', e.target.value)}><option value="">Select</option><option>YES</option><option>NO</option><option>RANGE</option></select></label><label>Reaction from<select value={form.reactionFrom} onChange={e => setField('reactionFrom', e.target.value)}><option value="">Select</option>{['RESISTANCE','SUPPORT','NO REACTION','OPPOSITE FAKE','OPPOSITE'].map(x => <option key={x}>{x}</option>)}</select></label></> : <><label>Risk %<input type="number" step="0.01" value={form.riskPct} onChange={e => setField('riskPct', e.target.value)}/></label><label>Trade tag<input value={form.tag} onChange={e => setField('tag', e.target.value)} placeholder="f001"/></label><label>Move<input value={form.move} onChange={e => setField('move', e.target.value)}/></label><label>Entry<select value={form.entry} onChange={e => setField('entry', e.target.value)}><option value="">Select</option>{['STOP B/S','LIMIT','MARKET','CC','OTHER'].map(x => <option key={x}>{x}</option>)}</select></label><label>Range time<input value={form.rangeTime} onChange={e => setField('rangeTime', e.target.value)}/></label><label>Breakout type<select value={form.breakoutType} onChange={e => setField('breakoutType', e.target.value)}><option value="">Select</option>{['SHARP','NOISE','FAKE','EXPANSION'].map(x => <option key={x}>{x}</option>)}</select></label><label>Range quality<select value={form.rangeQuality} onChange={e => setField('rangeQuality', e.target.value)}><option value="">Select</option>{['GOOD','AVERAGE','INVALID','CLEAN & STRONG','MESSY'].map(x => <option key={x}>{x}</option>)}</select></label><label>Touches<input type="number" min="0" value={form.touches} onChange={e => setField('touches', e.target.value)}/></label>
        <div style={{gridColumn:'1 / -1',display:'grid',gap:9}}><span className="field-label">PRE-TRADE EMOTIONS</span><div style={{display:'flex',flexWrap:'wrap',gap:7}}>{cryptoEmotions.map(emotion => <label key={emotion} style={{display:'inline-flex',alignItems:'center',gap:6,border:'1px solid var(--line)',borderRadius:999,padding:'7px 10px',fontSize:12,cursor:'pointer'}}><input type="checkbox" checked={form.emotions.includes(emotion)} onChange={e => setField('emotions', e.target.checked ? [...form.emotions, emotion] : form.emotions.filter(x => x !== emotion))}/>{emotion}</label>)}</div></div>
      </>}
      </div><label className="notes-field">Notes<textarea rows={3} value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Trade context, execution and lessons…"/></label>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button className="cream-button" disabled={saving}>{saving ? 'Saving…' : <><Check size={15}/> {editing ? 'Save changes' : 'Save trade'}</>}</button></div>
    </form></div>}

    {detail && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDetail(null); }}><div className="detail-modal"><div className="modal-heading"><div><div className="section-eyebrow">{detail.market || 'CRYPTO'} TRADE · #{detail.tag || detail.id}</div><h2><SymbolMark symbol={detail.symbol} market={detail.market || 'CRYPTO'}/>{detail.symbol} <span className={`data-pill ${detail.position === 'LONG' ? 'long' : 'short'}`}>{detail.position}</span></h2><p>{fmtDate(detail.tradeDate)}</p></div><button className="close-button" onClick={() => setDetail(null)}><X size={18}/></button></div>
      <div className="detail-grid">{(detail.market === 'FOREX'
        ? [['Session',detail.session],['R:R',detail.rr],['P&L',detail.pnl == null ? null : money(n(detail.pnl))],['MFE',detail.mfe],['Trend following',detail.trendFollowing],['Reaction from',detail.reactionFrom]]
        : [['Tag',detail.tag],['Session',detail.session],['Move',detail.move],['Entry',detail.entry],['Risk',detail.riskPct ? `${detail.riskPct}%` : null],['R:R',detail.rr],['P&L',detail.pnl == null ? null : money(n(detail.pnl))],['MFE',detail.mfe],['Range time',detail.rangeTime],['Breakout',detail.breakoutType],['Range quality',detail.rangeQuality],['Touches',detail.touches]]
      ).map(([k,v]) => <div key={k as string}><span>{k}</span><b>{v == null || v === '' ? '—' : String(v)}</b></div>)}</div>
      {detail.market !== 'FOREX' && <div style={{marginTop:16}}><div className="section-eyebrow">PRE-TRADE EMOTIONS</div><div style={{display:'flex',flexWrap:'wrap',gap:7,marginTop:9}}>{detail.emotions?.length ? detail.emotions.map(e => <span key={e} className="data-pill neutral">{e}</span>) : <span className="note-cell">No emotions recorded.</span>}</div></div>}
      <div style={{marginTop:16}}><div className="section-eyebrow">TRADE NOTES</div><p className="note-cell">{detail.notes || 'No notes added for this trade.'}</p></div>
      <div className="modal-actions"><button className="secondary-button danger-button" onClick={() => deleteTrade(detail)}><Trash2 size={14}/> Delete</button><button className="cream-button" onClick={() => openEdit(detail)}><Pencil size={14}/> Edit trade</button></div></div></div>}
    <footer className="journal-footer"><span>VOSOOGHI</span><span>DISCIPLINE OVER IMPULSE · DATA OVER OPINION</span><span>{rows.length} RECORDED TRADES</span></footer>
    </div>
  </main>;
}
function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) { return <div className="metric"><span>{label}</span><b className={tone || ''}>{value}</b></div>; }
function MarketCard({ title, metrics, onClick }: { title: string; metrics: ReturnType<typeof calcMetrics>; onClick: () => void }) { return <button className="market-card" onClick={onClick}><div className="market-card-title">{title}<span>VIEW JOURNAL ↗</span></div><div className="market-card-metrics"><Metric label="Net P&L" value={money(metrics.pnl)} tone={metrics.pnl >= 0 ? 'positive' : 'negative'}/><Metric label="Win Rate" value={metrics.win}/><Metric label="Net R" value={`${metrics.rr >= 0 ? '+' : ''}${metrics.rr.toFixed(2)}R`}/><Metric label="Trades" value={String(metrics.count)}/></div></button>; }


function MonthlyPerformance({ market, trades }: { market: Market; trades: Trade[] }) {
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1));
  const stats = months.map(date => {
    const list = trades.filter(t => { const d = new Date(t.tradeDate); return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth(); });
    const m = calcMetrics(list);
    return { date, ...m };
  });
  const maxAbs = Math.max(1, ...stats.map(x => Math.abs(x.pnl)));
  return <section className="monthly-performance glass-panel">
    <div className="monthly-head"><div><div className="section-eyebrow">12-MONTH PERFORMANCE · {market}</div><h2>Monthly breakdown</h2><p>Realized P&amp;L, Net R, win rate and trade count from your journal.</p></div><span className="monthly-badge">LAST 12 MONTHS</span></div>
    <div className="monthly-table-wrap"><table className="monthly-table"><thead><tr><th>MONTH</th><th>NET P&amp;L</th><th>NET R</th><th>WIN RATE</th><th>TRADES</th><th>PERFORMANCE</th></tr></thead><tbody>{stats.map(m => <tr key={`${m.date.getFullYear()}-${m.date.getMonth()}`}><td>{m.date.toLocaleDateString('en-US',{month:'short',year:'2-digit'}).toUpperCase()}</td><td className={m.pnl >= 0 ? 'positive' : 'negative'}>{m.count ? money(m.pnl) : '—'}</td><td className={m.count ? (m.rr >= 0 ? 'positive' : 'negative') : ''}>{m.count ? `${m.rr >= 0 ? '+' : ''}${m.rr.toFixed(2)}R` : '—'}</td><td>{m.count ? m.win : '—'}</td><td>{m.count || '—'}</td><td><span className="monthly-track"><i className={m.pnl < 0 ? 'loss' : ''} style={{width:`${m.count ? Math.max(3,Math.abs(m.pnl)/maxAbs*100) : 0}%`}}/></span></td></tr>)}</tbody></table></div>
  </section>;
}


function ActivityCalendar({ trades }: { trades: Trade[] }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(() => new Date().toISOString().slice(0,10));
  const year = month.getFullYear(), monthIndex = month.getMonth();
  const offset = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const byDay = new Map<string, Trade[]>();
  for (const trade of trades) { const key = new Date(trade.tradeDate).toISOString().slice(0,10); byDay.set(key, [...(byDay.get(key) || []), trade]); }
  const cells = Array.from({length:Math.ceil((offset+days)/7)*7},(_,i)=>i-offset+1);
  const selectedTrades = byDay.get(selected) || [];
  const dayPnl = selectedTrades.reduce((sum,t)=>sum+n(t.pnl),0);
  return <section className="activity-calendar glass-panel">
    <div className="calendar-head"><div><div className="section-eyebrow">ACTIVITY OVERVIEW</div><h2>{month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h2></div><div className="calendar-controls"><button onClick={()=>setMonth(new Date(year,monthIndex-1,1))} aria-label="Previous month">‹</button><button onClick={()=>setMonth(new Date(year,monthIndex+1,1))} aria-label="Next month">›</button></div></div>
    <div className="calendar-grid">{['SUN','MON','TUE','WED','THU','FRI','SAT'].map(d=><span className="calendar-dow" key={d}>{d}</span>)}{cells.map((d,i)=>{const valid=d>0&&d<=days;const key=valid?`${year}-${String(monthIndex+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`:'';const dayTrades=key?(byDay.get(key)||[]):[];const pnl=dayTrades.reduce((sum,t)=>sum+n(t.pnl),0);return <button key={i} disabled={!valid} className={`calendar-day ${!valid?'empty':''} ${dayTrades.length?(pnl>=0?'profit':'loss'):''} ${key===selected?'selected':''}`} onClick={()=>valid&&setSelected(key)}><span>{valid?d:''}</span>{dayTrades.length>0&&<b>{money(pnl)}</b>}</button>})}</div>
    <div className="calendar-selected"><div><span className="section-eyebrow">SELECTED DAY</span><b>{new Date(`${selected}T12:00:00`).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</b></div><div className="calendar-selected-stats"><span>{selectedTrades.length} trades</span><strong className={dayPnl>=0?'positive':'negative'}>{selectedTrades.length?money(dayPnl):'—'}</strong></div></div>
    {selectedTrades.length>0&&<div className="calendar-trades">{selectedTrades.map(t=><div key={t.id}><span><b>{t.symbol}</b><small>{t.market} · {t.session||'—'} · {new Date(t.tradeDate).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}</small></span><strong className={n(t.pnl)>=0?'positive':'negative'}>{t.pnl==null?'—':money(n(t.pnl))}</strong></div>)}</div>}
  </section>;
}
