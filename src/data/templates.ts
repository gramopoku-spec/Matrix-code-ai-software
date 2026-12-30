import type { StarterTemplate } from '../types';

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'tpl_revstream_saas',
    name: 'RevStream Analytics',
    description: 'Revenue dashboard with timeframe tabs, MRR growth chart, and searchable customer ledger.',
    category: 'dashboard',
    promptHint: 'Build a SaaS revenue analytics dashboard with MRR chart, KPI summary row, and filterable accounts table.',
    imageUrl: '/src/assets/images/template_saas_analytics_1798633589567.jpg',
    previewSummary: 'Built an interactive SaaS revenue dashboard with period filters, live SVG line chart, and searchable accounts table.',
    files: {
      htmlContent: `<div class="app">
  <header class="topbar">
    <div class="brand">RevStream</div>
    <div class="tabs" role="tablist" aria-label="Time range">
      <button class="tab active" data-range="6m">6 Months</button>
      <button class="tab" data-range="12m">12 Months</button>
      <button class="tab" data-range="ytd">Year to Date</button>
    </div>
  </header>

  <section class="kpis" id="kpi-grid"></section>

  <div class="main-grid">
    <section class="panel chart-panel">
      <div class="panel-head">
        <h2>Recurring Revenue</h2>
        <span class="meta" id="chart-meta">Jan – Jun</span>
      </div>
      <div id="chart-wrap"></div>
    </section>

    <section class="panel breakdown-panel">
      <div class="panel-head">
        <h2>Plan Mix</h2>
        <span class="meta">Share of MRR</span>
      </div>
      <ul class="mix-list" id="mix-list"></ul>
    </section>
  </div>

  <section class="panel table-panel">
    <div class="panel-head">
      <h2>Customer Accounts</h2>
      <input id="account-search" type="search" placeholder="Filter by company or plan..." aria-label="Filter accounts" />
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Plan</th>
            <th>Status</th>
            <th class="num">ARR</th>
          </tr>
        </thead>
        <tbody id="accounts-body"></tbody>
      </table>
    </div>
  </section>
</div>`,
      cssContent: `:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --border: #e2e8f0;
  --text: #0f172a;
  --muted: #64748b;
  --accent: #059669;
  --accent-soft: #ecfdf5;
}
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
}
.app { max-width: 1120px; margin: 0 auto; padding: 28px 20px 48px; }
.topbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
.brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
.tabs { display: flex; gap: 4px; background: #e2e8f0; padding: 4px; border-radius: 10px; }
.tab { border: 0; background: transparent; padding: 7px 14px; border-radius: 7px; font-size: 13px; font-weight: 500; color: #334155; cursor: pointer; }
.tab.active { background: var(--surface); color: var(--text); box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px; }
.kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
.kpi-label { font-size: 12px; color: var(--muted); margin-bottom: 6px; }
.kpi-val { font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
.kpi-delta { font-size: 12px; color: var(--accent); margin-top: 4px; font-variant-numeric: tabular-nums; }
.main-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 18px; margin-bottom: 18px; }
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; }
.panel-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.panel-head h2 { margin: 0; font-size: 15px; font-weight: 600; }
.meta { font-size: 12px; color: var(--muted); }
.mix-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.mix-item { display: grid; gap: 6px; }
.mix-top { display: flex; justify-content: space-between; font-size: 13px; }
.bar { height: 8px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
.bar > span { display: block; height: 100%; background: var(--accent); border-radius: 999px; }
input[type="search"] { border: 1px solid var(--border); border-radius: 8px; padding: 7px 12px; font-size: 13px; width: 240px; max-width: 100%; outline: none; }
input[type="search"]:focus { border-color: var(--accent); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; padding: 11px 10px; border-bottom: 1px solid #f1f5f9; }
th { color: var(--muted); font-weight: 500; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
tr:last-child td { border-bottom: 0; }
@media (max-width: 768px) {
  .kpis { grid-template-columns: repeat(2, 1fr); }
  .main-grid { grid-template-columns: 1fr; }
}`,
      jsContent: `const datasets = {
  '6m': {
    label: 'Jan – Jun',
    kpis: [
      ['Monthly Recurring', '$48,200', '+14.2% vs prior'],
      ['Active Accounts', '118', '+12 new'],
      ['Net Retention', '112%', '+3.1 pts'],
      ['Churn Rate', '1.8%', '-0.4 pts'],
    ],
    points: [['Jan', 31], ['Feb', 34], ['Mar', 37], ['Apr', 41], ['May', 44], ['Jun', 48.2]],
    mix: [['Enterprise', 58], ['Growth', 29], ['Starter', 13]],
  },
  '12m': {
    label: 'Last 12 Months',
    kpis: [
      ['Monthly Recurring', '$48,200', '+64.0% YoY'],
      ['Active Accounts', '118', '+47 YoY'],
      ['Net Retention', '115%', '+5.4 pts'],
      ['Churn Rate', '2.1%', '-0.9 pts'],
    ],
    points: [['Jul', 24], ['Sep', 28], ['Nov', 31], ['Jan', 34], ['Mar', 40], ['Jun', 48.2]],
    mix: [['Enterprise', 61], ['Growth', 27], ['Starter', 12]],
  },
  'ytd': {
    label: 'Year to Date',
    kpis: [
      ['Annual Run Rate', '$578,400', '+22.8% YTD'],
      ['Expansion MRR', '$9,400', '+19.1%'],
      ['Avg Contract', '$4,901', '+6.2%'],
      ['Trial Convert', '24.6%', '+2.0 pts'],
    ],
    points: [['Jan', 31], ['Feb', 35], ['Mar', 38], ['Apr', 41], ['May', 45], ['Jun', 48.2]],
    mix: [['Enterprise', 55], ['Growth', 32], ['Starter', 13]],
  },
};

const accounts = [
  { company: 'Northwind Freight', plan: 'Enterprise', status: 'Active', arr: '$36,000' },
  { company: 'Harbor Health', plan: 'Enterprise', status: 'Active', arr: '$28,800' },
  { company: 'Cinder Labs', plan: 'Growth', status: 'Expanding', arr: '$14,400' },
  { company: 'Brightline Media', plan: 'Growth', status: 'Active', arr: '$12,000' },
  { company: 'Fieldwork Co.', plan: 'Starter', status: 'Active', arr: '$4,800' },
  { company: 'Redwood Systems', plan: 'Enterprise', status: 'Renewal', arr: '$42,000' },
];

function renderDashboard(key) {
  const ds = datasets[key] || datasets['6m'];
  const kpiGrid = document.getElementById('kpi-grid');
  const chartMeta = document.getElementById('chart-meta');
  const chartWrap = document.getElementById('chart-wrap');
  const mixList = document.getElementById('mix-list');
  if (chartMeta) chartMeta.textContent = ds.label;
  if (kpiGrid) {
    kpiGrid.innerHTML = ds.kpis.map(([l, v, d]) =>
      '<div class="kpi"><div class="kpi-label">' + l + '</div><div class="kpi-val">' + v + '</div><div class="kpi-delta">' + d + '</div></div>'
    ).join('');
  }
  if (chartWrap) {
    const w = 600, h = 210, pad = 28;
    const vals = ds.points.map(p => p[1]);
    const min = Math.min(...vals) * 0.88;
    const max = Math.max(...vals) * 1.06;
    const coords = ds.points.map((p, i) => {
      const x = pad + (i * (w - pad * 2)) / (ds.points.length - 1);
      const y = h - pad - ((p[1] - min) / (max - min)) * (h - pad * 2);
      return [x, y, p[0], p[1]];
    });
    const line = coords.map((c, i) => (i === 0 ? 'M' : 'L') + c[0].toFixed(1) + ' ' + c[1].toFixed(1)).join(' ');
    const area = line + ' L' + coords[coords.length - 1][0] + ' ' + (h - pad) + ' L' + coords[0][0] + ' ' + (h - pad) + ' Z';
    chartWrap.innerHTML =
      '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="210" aria-label="Revenue chart">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#059669" stop-opacity="0.22"/><stop offset="100%" stop-color="#059669" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#g)" />' +
      '<path d="' + line + '" fill="none" stroke="#059669" stroke-width="2.5" stroke-linejoin="round" />' +
      coords.map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="#ffffff" stroke="#059669" stroke-width="2" />' +
        '<text x="' + c[0] + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" fill="#64748b">' + c[2] + '</text>').join('') +
      '</svg>';
  }
  if (mixList) {
    mixList.innerHTML = ds.mix.map(([name, pct]) =>
      '<li class="mix-item"><div class="mix-top"><span>' + name + '</span><strong>' + pct + '%</strong></div><div class="bar"><span style="width:' + pct + '%"></span></div></li>'
    ).join('');
  }
}

function renderAccounts(filterText) {
  const q = (filterText || '').trim().toLowerCase();
  const tbody = document.getElementById('accounts-body');
  if (!tbody) return;
  const rows = accounts.filter(a => !q || a.company.toLowerCase().includes(q) || a.plan.toLowerCase().includes(q));
  tbody.innerHTML = rows.length
    ? rows.map(a => '<tr><td><strong>' + a.company + '</strong></td><td>' + a.plan + '</td><td>' + a.status + '</td><td class="num">' + a.arr + '</td></tr>').join('')
    : '<tr><td colspan="4" style="color:#64748b;text-align:center;padding:24px">No matching accounts.</td></tr>';
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderDashboard(btn.getAttribute('data-range'));
  });
});

const searchInput = document.getElementById('account-search');
if (searchInput) {
  searchInput.addEventListener('input', e => renderAccounts(e.target.value));
}

renderDashboard('6m');
renderAccounts('');`,
    },
  },
  {
    id: 'tpl_arch_studio',
    name: 'ArchStudio One',
    description: 'Minimalist architecture firm portfolio with filterable project archive and inquiry drawer.',
    category: 'portfolio',
    promptHint: 'Create an editorial architecture studio portfolio with limestone palette, category filter, and contact form.',
    imageUrl: '/src/assets/images/template_architecture_studio_1798633588781.jpg',
    previewSummary: 'Built an editorial architecture studio portfolio with interactive project filtering and an inline consultation form.',
    files: {
      htmlContent: `<div class="site">
  <header class="nav">
    <span class="logo">ArchStudio One</span>
    <nav class="links">
      <a href="#work">Selected Work</a>
      <a href="#practice">Practice</a>
      <a href="#contact">Inquire</a>
    </nav>
  </header>

  <section class="hero">
    <h1>Spaces shaped by stone, light, and quiet proportion.</h1>
    <p>An independent residential and civic architecture practice working across Lisbon, Zurich, and coastal Mallorca.</p>
    <div class="filters" id="filters">
      <button class="filter active" data-cat="All">All</button>
      <button class="filter" data-cat="Residential">Residential</button>
      <button class="filter" data-cat="Commercial">Commercial</button>
      <button class="filter" data-cat="Hospitality">Hospitality</button>
    </div>
  </section>

  <section class="archive" id="work"></section>

  <section class="split" id="practice">
    <div>
      <h2>Material Honesty</h2>
      <p>Every commission starts with local geology and solar path studies. We limit our studio to six active projects per year so principals stay close to every detail.</p>
    </div>
    <div class="stats">
      <div><strong>14</strong><span>Years in practice</span></div>
      <div><strong>38</strong><span>Completed buildings</span></div>
      <div><strong>6</strong><span>Active commissions</span></div>
    </div>
  </section>

  <section class="contact" id="contact">
    <h2>Start a Conversation</h2>
    <form id="inquiry-form" class="form">
      <input type="text" id="inq-name" placeholder="Your name" required />
      <input type="email" id="inq-email" placeholder="Email address" required />
      <textarea id="inq-brief" rows="3" placeholder="Tell us about the site, location, and timeline..." required></textarea>
      <button type="submit">Send Inquiry</button>
      <p id="inq-status" class="status" hidden></p>
    </form>
  </section>
</div>`,
      cssContent: `body { background: #f7f6f2; color: #1a1917; font-family: Georgia, "Times New Roman", serif; }
.site { max-width: 1080px; margin: 0 auto; padding: 28px 24px 72px; }
.nav { display: flex; justify-content: space-between; align-items: center; padding-bottom: 20px; border-bottom: 1px solid #dfddd6; font-family: -apple-system, sans-serif; }
.logo { font-weight: 700; font-size: 16px; letter-spacing: 0.04em; text-transform: uppercase; }
.links { display: flex; gap: 22px; font-size: 13px; }
.links a { color: #57534e; text-decoration: none; }
.links a:hover { color: #1a1917; }
.hero { padding: 56px 0 36px; max-width: 720px; }
.hero h1 { font-size: clamp(32px, 5vw, 52px); line-height: 1.08; margin: 0 0 18px; font-weight: 400; letter-spacing: -0.02em; }
.hero p { font-family: -apple-system, sans-serif; font-size: 16px; line-height: 1.6; color: #57534e; margin: 0 0 28px; }
.filters { display: flex; gap: 8px; flex-wrap: wrap; font-family: -apple-system, sans-serif; }
.filter { border: 1px solid #d6d3cb; background: transparent; padding: 7px 14px; border-radius: 6px; font-size: 13px; cursor: pointer; color: #44403c; }
.filter.active { background: #1a1917; color: #f7f6f2; border-color: #1a1917; }
.archive { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 56px; }
.card { background: #ffffff; border: 1px solid #e5e2da; padding: 24px; border-radius: 4px; display: flex; flex-direction: column; gap: 10px; }
.card .year { font-family: -apple-system, sans-serif; font-size: 12px; color: #78716c; }
.card h3 { margin: 0; font-size: 24px; font-weight: 400; }
.card p { margin: 0; font-family: -apple-system, sans-serif; font-size: 14px; color: #57534e; line-height: 1.5; }
.split { display: grid; grid-template-columns: 1.3fr 1fr; gap: 36px; padding: 40px 0; border-top: 1px solid #dfddd6; border-bottom: 1px solid #dfddd6; margin-bottom: 48px; }
.split h2 { margin: 0 0 12px; font-size: 28px; font-weight: 400; }
.split p { font-family: -apple-system, sans-serif; line-height: 1.65; color: #57534e; margin: 0; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; font-family: -apple-system, sans-serif; align-content: center; }
.stats strong { display: block; font-size: 32px; font-weight: 600; }
.stats span { font-size: 12px; color: #78716c; }
.contact h2 { font-size: 28px; font-weight: 400; margin: 0 0 16px; }
.form { display: grid; gap: 12px; max-width: 520px; font-family: -apple-system, sans-serif; }
.form input, .form textarea { padding: 11px 14px; border: 1px solid #d6d3cb; border-radius: 4px; background: #fff; font: inherit; font-size: 14px; }
.form button { justify-self: start; padding: 11px 22px; background: #1a1917; color: #fff; border: 0; border-radius: 4px; font-size: 14px; cursor: pointer; }
.status { font-size: 13px; color: #065f46; margin: 4px 0 0; }
@media (max-width: 720px) {
  .archive, .split { grid-template-columns: 1fr; }
}`,
      jsContent: `const projects = [
  { title: 'Villa Lumina', category: 'Residential', year: '2025 · Mallorca', note: 'Board-formed concrete courtyard home oriented around Mediterranean afternoon light.' },
  { title: 'Sea View Apartments', category: 'Residential', year: '2024 · Lisbon', note: 'Twelve coastal residences framed in limestone louvers and brushed oak.' },
  { title: 'Urban Canopy', category: 'Commercial', year: '2024 · Zurich', note: 'Timber-framed studio headquarters with a three-story winter garden atrium.' },
  { title: 'Desert Retreat', category: 'Hospitality', year: '2023 · Alentejo', note: 'Six rammed-earth guesthouses built to stay cool without heavy mechanical loads.' },
];

function renderArchive(cat) {
  const wrap = document.getElementById('work');
  if (!wrap) return;
  const list = cat === 'All' ? projects : projects.filter(p => p.category === cat);
  wrap.innerHTML = list.map(p =>
    '<article class="card"><span class="year">' + p.category + ' · ' + p.year + '</span><h3>' + p.title + '</h3><p>' + p.note + '</p></article>'
  ).join('');
}

document.querySelectorAll('.filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderArchive(btn.getAttribute('data-cat'));
  });
});

const form = document.getElementById('inquiry-form');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const status = document.getElementById('inq-status');
    const name = document.getElementById('inq-name')?.value || 'there';
    if (status) {
      status.hidden = false;
      status.textContent = 'Thank you, ' + name + '. Your studio inquiry has been logged for review.';
    }
    form.reset();
  });
}

renderArchive('All');`,
    },
  },
  {
    id: 'tpl_synth_launch',
    name: 'Synthesizers S1',
    description: 'Hardware product launch page with interactive finish selector, specs grid, and pre-order bag.',
    category: 'landing',
    promptHint: 'Build a boutique industrial audio speaker launch page with finish selector, specs table, and reserve drawer.',
    imageUrl: '/src/assets/images/template_product_launch_1798633589357.jpg',
    previewSummary: 'Built a hardware launch page featuring live finish selection, quantity pricing calculator, and reservation confirmation.',
    files: {
      htmlContent: `<div class="page">
  <header class="hdr">
    <span class="mark">S1 Studio</span>
    <span class="batch">First Batch · Ships Q4</span>
  </header>

  <main class="hero">
    <div class="visual" id="speaker-visual">
      <svg viewBox="0 0 260 280" width="240" height="260" aria-label="S1 speaker illustration">
        <rect id="chassis" x="45" y="26" width="170" height="224" rx="18" fill="#cbd5e1" stroke="#475569" stroke-width="2" />
        <rect x="64" y="46" width="132" height="132" rx="10" fill="#18181b" />
        <circle cx="130" cy="112" r="46" fill="#27272a" stroke="#52525b" stroke-width="2" />
        <circle cx="130" cy="112" r="18" fill="#09090b" />
        <circle cx="88" cy="212" r="12" fill="#94a3b8" stroke="#334155" stroke-width="1.5" />
        <circle cx="130" cy="212" r="12" fill="#94a3b8" stroke="#334155" stroke-width="1.5" />
        <circle cx="172" cy="212" r="12" fill="#94a3b8" stroke="#334155" stroke-width="1.5" />
      </svg>
    </div>

    <div class="details">
      <h1>Synthesizers S1</h1>
      <p class="lead">Reference-grade nearfield monitor housed in CNC-milled aluminum with zero plastic resonance.</p>

      <div class="spec-line">Active 2-Way · 100W Class-D · 40Hz – 22kHz · XLR / USB-C</div>

      <div class="picker">
        <span class="label">Finish</span>
        <div class="swatches">
          <button class="swatch active" data-finish="Raw Aluminum" data-hex="#cbd5e1">Raw Aluminum</button>
          <button class="swatch" data-finish="Graphite" data-hex="#475569">Graphite</button>
          <button class="swatch" data-finish="Sage Oxide" data-hex="#6ee7b7">Sage Oxide</button>
        </div>
      </div>

      <div class="buy-row">
        <div class="qty">
          <button id="qty-dec" aria-label="Decrease quantity">−</button>
          <span id="qty-val">1</span>
          <button id="qty-inc" aria-label="Increase quantity">+</button>
        </div>
        <button id="reserve-btn" class="cta">Reserve Pair · $<span id="total-price">1,250</span></button>
      </div>
      <p class="confirm" id="confirm-msg" hidden></p>
    </div>
  </main>
</div>`,
      cssContent: `body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #ffffff; color: #09090b; }
.page { max-width: 1040px; margin: 0 auto; padding: 28px 24px 64px; }
.hdr { display: flex; justify-content: space-between; align-items: center; padding-bottom: 18px; border-bottom: 1px solid #e4e4e7; margin-bottom: 42px; }
.mark { font-weight: 700; font-size: 17px; letter-spacing: -0.02em; }
.batch { font-size: 13px; color: #71717a; }
.hero { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
.visual { background: #f4f4f5; border-radius: 16px; padding: 48px; display: flex; justify-content: center; border: 1px solid #e4e4e7; }
h1 { font-size: 40px; margin: 0 0 12px; letter-spacing: -0.03em; }
.lead { font-size: 16px; line-height: 1.6; color: #52525b; margin: 0 0 18px; }
.spec-line { font-size: 13px; color: #71717a; padding: 12px 0; border-top: 1px solid #e4e4e7; border-bottom: 1px solid #e4e4e7; margin-bottom: 24px; }
.picker { margin-bottom: 24px; }
.label { display: block; font-size: 12px; color: #71717a; margin-bottom: 8px; }
.swatches { display: flex; gap: 8px; flex-wrap: wrap; }
.swatch { border: 1px solid #d4d4d8; background: #fff; padding: 8px 14px; border-radius: 8px; font-size: 13px; cursor: pointer; }
.swatch.active { border-color: #059669; background: #ecfdf5; color: #065f46; font-weight: 600; }
.buy-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.qty { display: flex; align-items: center; border: 1px solid #d4d4d8; border-radius: 8px; overflow: hidden; }
.qty button { border: 0; background: #fafafa; width: 36px; height: 42px; font-size: 18px; cursor: pointer; }
.qty span { padding: 0 14px; font-variant-numeric: tabular-nums; font-weight: 600; }
.cta { flex: 1; min-width: 190px; height: 44px; border: 0; border-radius: 8px; background: #059669; color: #fff; font-weight: 600; font-size: 14px; cursor: pointer; }
.cta:hover { background: #047857; }
.confirm { font-size: 13px; color: #065f46; margin-top: 14px; }
@media (max-width: 768px) {
  .hero { grid-template-columns: 1fr; gap: 28px; }
}`,
      jsContent: `let qty = 1;
let finish = 'Raw Aluminum';
const unitPrice = 1250;

function updatePrice() {
  const qEl = document.getElementById('qty-val');
  const pEl = document.getElementById('total-price');
  if (qEl) qEl.textContent = String(qty);
  if (pEl) pEl.textContent = (qty * unitPrice).toLocaleString();
}

document.querySelectorAll('.swatch').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    finish = btn.getAttribute('data-finish') || 'Raw Aluminum';
    const hex = btn.getAttribute('data-hex') || '#cbd5e1';
    const chassis = document.getElementById('chassis');
    if (chassis) chassis.setAttribute('fill', hex);
  });
});

document.getElementById('qty-inc')?.addEventListener('click', () => {
  qty = Math.min(8, qty + 1);
  updatePrice();
});

document.getElementById('qty-dec')?.addEventListener('click', () => {
  qty = Math.max(1, qty - 1);
  updatePrice();
});

document.getElementById('reserve-btn')?.addEventListener('click', () => {
  const msg = document.getElementById('confirm-msg');
  if (msg) {
    msg.hidden = false;
    msg.textContent = 'Reserved ' + qty + 'x S1 pair in ' + finish + ' ($' + (qty * unitPrice).toLocaleString() + ').';
  }
});`,
    },
  },
  {
    id: 'tpl_aether_tasks',
    name: 'Aether Task Board',
    description: 'Interactive kanban project planner with task creation, column progression, and live counts.',
    category: 'tool',
    promptHint: 'Build a clean kanban task planner with add-task form, move buttons between columns, and priority filter.',
    imageUrl: '/src/assets/images/template_task_workspace_1798633589436.jpg',
    previewSummary: 'Built a working kanban planner supporting task creation, stage movement across columns, and priority filtering.',
    files: {
      htmlContent: `<div class="board-app">
  <header class="bar">
    <h1>Website Launch Board</h1>
    <form id="add-form" class="add-form">
      <input id="task-input" type="text" placeholder="Add a new task..." required />
      <select id="task-prio" aria-label="Priority">
        <option value="Medium">Medium</option>
        <option value="High">High</option>
        <option value="Low">Low</option>
      </select>
      <button type="submit">Add Task</button>
    </form>
  </header>
  <main class="cols" id="columns"></main>
</div>`,
      cssContent: `body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f1f5f9; color: #0f172a; }
.board-app { max-width: 1120px; margin: 0 auto; padding: 24px 20px 48px; }
.bar { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
.bar h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
.add-form { display: flex; gap: 8px; flex-wrap: wrap; }
.add-form input, .add-form select { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; background: #fff; }
.add-form button { padding: 8px 16px; border: 0; border-radius: 8px; background: #0f172a; color: #fff; font-size: 13px; font-weight: 500; cursor: pointer; }
.cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.col { background: #e2e8f0; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; min-height: 360px; }
.col-head { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; color: #334155; padding: 2px 4px; }
.task { background: #fff; border: 1px solid #e2e8f0; border-radius: 9px; padding: 12px; display: grid; gap: 8px; }
.task-title { font-size: 14px; font-weight: 500; }
.task-foot { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #64748b; }
.move-btn { border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 6px; padding: 4px 8px; font-size: 12px; cursor: pointer; }
.move-btn:hover { background: #e2e8f0; }
@media (max-width: 768px) { .cols { grid-template-columns: 1fr; } }`,
      jsContent: `const stages = ['To Do', 'In Progress', 'Done'];
let tasks = [
  { id: 1, title: 'Finalize homepage copy', priority: 'High', stage: 'To Do' },
  { id: 2, title: 'Review mobile spacing', priority: 'Medium', stage: 'In Progress' },
  { id: 3, title: 'Publish pricing table', priority: 'Low', stage: 'Done' },
];
let nextId = 4;

function render() {
  const wrap = document.getElementById('columns');
  if (!wrap) return;
  wrap.innerHTML = stages.map(stage => {
    const items = tasks.filter(t => t.stage === stage);
    const nextStage = stages[(stages.indexOf(stage) + 1) % stages.length];
    return '<section class="col"><div class="col-head"><span>' + stage + '</span><span>' + items.length + '</span></div>' +
      items.map(t =>
        '<div class="task"><div class="task-title">' + t.title + '</div><div class="task-foot"><span>' + t.priority + '</span>' +
        '<button class="move-btn" data-id="' + t.id + '" data-next="' + nextStage + '">Move to ' + nextStage + '</button></div></div>'
      ).join('') +
      '</section>';
  }).join('');
  wrap.querySelectorAll('.move-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.getAttribute('data-id'));
      const ns = btn.getAttribute('data-next');
      tasks = tasks.map(t => t.id === id ? { ...t, stage: ns } : t);
      render();
    });
  });
}

document.getElementById('add-form')?.addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('task-input');
  const prio = document.getElementById('task-prio');
  const title = input?.value?.trim();
  if (!title) return;
  tasks.unshift({ id: nextId++, title, priority: prio?.value || 'Medium', stage: 'To Do' });
  input.value = '';
  render();
});

render();`,
    },
  },
];
