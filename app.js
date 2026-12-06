'use strict';

/* ══════════════════════════════════════════════════════════════
   SkillHub — front-end application
   ══════════════════════════════════════════════════════════════ */

const PAGE_SIZE = 12;
const state = {
  skills: [],
  meta: {},
  q: '',
  sort: 'updated',
  dim: 'category',
  filter: '',
  page: 1,
  view: 'home',
  detailId: null
};

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => { try { const p = new URL(u, location.href); return ['http:', 'https:'].includes(p.protocol) ? p.href : '#'; } catch (_) { return '#'; } };

/* ---------- theme: fixed ink mode ---------- */
(function initTheme() {
  document.documentElement.setAttribute('data-mode', 'ink');
})();

/* ---------- admin gate ---------- */
const ADMIN_PASSWORD = 'FOCUS2026';

function requireAdmin(action) {
  openModal(`
    <div class="modal-head"><h2>管理验证</h2><button class="modal-close" data-close>×</button></div>
    <div class="modal-body">
      <p style="color:var(--ink-soft);margin-bottom:12px">请输入管理密码后继续。</p>
      <input id="admin-pwd" type="password" placeholder="管理密码" autocomplete="current-password">
    </div>
    <div class="modal-foot"><button class="btn ghost" data-close>取消</button><button class="btn" id="admin-ok">确认</button></div>`);
  const input = $('#admin-pwd');
  if (input) input.focus();
  const submit = () => {
    if (!input || input.value !== ADMIN_PASSWORD) {
      toast('密码错误');
      if (input) { input.value = ''; input.focus(); }
      return;
    }
    closeModal();
    action();
  };
  $('#admin-ok').addEventListener('click', submit);
  if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  $$('[data-close]', $('#modal-root')).forEach(b => b.addEventListener('click', closeModal));
}

/* ---------- data layer: server API with localStorage fallback ---------- */
const STORAGE_KEY = 'skillhub-data';
let memoryData = null; // 内存后备：file:// 或隐私模式下 localStorage 不可用时仍可检索
let MODE = 'server'; // 'server' | 'standalone'

function lsRead() {
  if (memoryData && Array.isArray(memoryData.skills)) return memoryData;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const d = JSON.parse(raw); if (Array.isArray(d.skills)) { memoryData = d; return d; } }
  } catch (_) { /* storage unavailable or corrupt -> seed */ }
  const d = JSON.parse(JSON.stringify(typeof SEED_DATA !== 'undefined' ? SEED_DATA : { meta: {}, skills: [] }));
  memoryData = d;
  lsWrite(d);
  return d;
}
function lsWrite(d) {
  d.meta = d.meta || {};
  d.meta.updatedAt = new Date().toISOString().slice(0, 10);
  memoryData = d;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch (_) { /* storage unavailable */ }
}
function localId() { return 'sk-' + Math.random().toString(16).slice(2, 10); }
function localApi(path, options) {
  const method = (options && options.method) || 'GET';
  const body = options && options.body ? JSON.parse(options.body) : {};
  const d = lsRead();
  let out = { ok: true };
  if (path === '/api/skills' && method === 'GET') {
    out = { ok: true, meta: d.meta, skills: d.skills };
  } else if (path === '/api/skills' && method === 'POST') {
    const s = Object.assign({ id: localId(), createdAt: new Date().toISOString().slice(0, 10) }, body);
    s.updatedAt = s.createdAt;
    d.skills.unshift(s); lsWrite(d); out = { ok: true, skill: s };
  } else if (path === '/api/data' && method === 'PUT') {
    d.meta = body.meta || {}; d.skills = Array.isArray(body.skills) ? body.skills : d.skills;
    lsWrite(d); out = { ok: true, count: d.skills.length };
  } else if (path.startsWith('/api/skills/')) {
    const id = decodeURIComponent(path.slice('/api/skills/'.length));
    const idx = d.skills.findIndex(s => s.id === id);
    if (method === 'GET') {
      if (idx === -1) throw new Error('Not found');
      out = { ok: true, skill: d.skills[idx] };
    } else if (method === 'PUT') {
      if (idx === -1) throw new Error('Not found');
      const s = Object.assign({}, d.skills[idx], body);
      s.id = id; s.updatedAt = new Date().toISOString().slice(0, 10);
      d.skills[idx] = s; lsWrite(d); out = { ok: true, skill: s };
    } else if (method === 'DELETE') {
      if (idx === -1) throw new Error('Not found');
      d.skills.splice(idx, 1); lsWrite(d); out = { ok: true };
    }
  }
  return out;
}

async function api(path, options) {
  if (MODE === 'standalone') return localApi(path, options);
  try {
    const res = await fetch(path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, options || {}));
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) throw new Error('non-JSON response');
    let body;
    try { body = await res.json(); } catch (_) { throw new Error('invalid JSON'); }
    if (!res.ok || !body.ok) throw new Error(body.error || ('HTTP ' + res.status));
    return body;
  } catch (err) {
    MODE = 'standalone'; // static hosting: no backend available
    const indicator = $('#mode-indicator');
    if (indicator) indicator.textContent = 'LOCAL';
    return localApi(path, options);
  }
}

async function loadSkills() {
  const r = await api('/api/skills');
  state.skills = r.skills;
  state.meta = r.meta || {};
}

/* ---------- shell rendering ---------- */
function renderHeader() {
  $('#header').innerHTML = `
    <header class="site-header">
      <img class="header-logo" src="./assets/brand-logo-crop.png" alt="FOCUS TMT&DT 赵见网络法" title="FOCUS TMT&DT 赵见网络法">
      <div class="logo" id="home-logo">FOCUS</div>
      <nav class="site-nav">
        <a href="#" class="active" data-nav="home">首页</a>
      </nav>
      <div class="header-right">
        <span class="header-meta">WB INFRA · <span id="header-count">0</span> SKILLS</span>
      </div>
    </header>`;

  $('#home-logo').addEventListener('click', () => goHome());
  $('[data-nav="home"]').addEventListener('click', e => { e.preventDefault(); goHome(); });
}

function renderFooter() {
  $('#footer').innerHTML = `
    <footer class="site-footer">
      <div class="footer-brand">
        <div class="qr-box">
          <img src="./assets/wechat-qr.jpg" alt="微信公众号二维码">
          <span>扫码关注 · 赵见网络法</span>
        </div>
        <div class="footer-info">
          <span>Focus · 让工作流更懂律师</span>
          <span class="footer-links">
            <span id="footer-updated"></span>
            <span id="mode-indicator" title="SERVER = 数据存于服务端 · LOCAL = 数据存于本浏览器">SERVER</span>
          </span>
        </div>
      </div>
    </footer>`;
}

function typeHero() {
  const out = $('#hero-out');
  const lines = [
    'FOCUS SKILL',
    '<span class="dim">$</span> discover --skills',
    '<span class="ok">✓</span> ' + state.skills.length + ' skills. One place.',
    '<span class="ok">✓</span> Less searching. More building.'
  ];
  // Precompute one HTML fragment per visible character so typing never exposes raw tags.
  const prepared = lines.map(line => {
    const frags = [];
    let tagBuf = '';
    for (let i = 0; i < line.length;) {
      if (line[i] === '<') {
        const j = line.indexOf('>', i);
        if (j !== -1) {
          const tag = line.slice(i, j + 1);
          if (tag.startsWith('</') && frags.length) frags[frags.length - 1] += tag;
          else tagBuf += tag;
          i = j + 1;
          continue;
        }
      }
      const ch = line[i];
      frags.push(tagBuf + (ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch));
      tagBuf = '';
      i++;
    }
    return frags;
  });
  let li = 0, ci = 0;
  out.innerHTML = '';
  function step() {
    if (li >= prepared.length) return;
    const done = prepared.slice(0, li).map(f => f.join('')).join('\n');
    out.innerHTML = (li ? done + '\n' : '') + prepared[li].slice(0, ci).join('');
    if (ci < prepared[li].length) { ci++; setTimeout(step, 12); }
    else { li++; ci = 0; setTimeout(step, 90); }
  }
  step();
}

function renderStats() {
  const n = state.skills.length;
  const heroCount = $('#hero-count');
  if (heroCount) heroCount.textContent = n;
  const headerCount = $('#header-count');
  if (headerCount) headerCount.textContent = n;
  const strip = $('#stat-strip');
  if (strip) strip.innerHTML = '';
  const footerUpdated = $('#footer-updated');
  if (footerUpdated) footerUpdated.textContent = 'updated ' + esc(state.meta.updatedAt || '—');
}

/* ---------- filtering ---------- */
function searchableText(s) {
  const inst = s.install && typeof s.install === 'object' ? s.install : {};
  const methods = Array.isArray(inst.methods) ? inst.methods : [];
  const parts = [
    s.id, s.name, s.displayName, s.folder, s.summary, s.category, s.author, s.license,
    s.source, s.licenseNote, s.contentPreview,
    Array.isArray(s.tags) ? s.tags.join(' ') : '',
    Array.isArray(s.scenarios) ? s.scenarios.join(' ') : '',
    Array.isArray(s.pros) ? s.pros.join(' ') : '',
    Array.isArray(s.cons) ? s.cons.join(' ') : '',
    inst.platform, inst.coord, inst.url, inst.command,
    methods.map(m => (m && (m.title || '')) + ' ' + (m && (m.code || ''))).join(' '),
    Array.isArray(s.examples) ? s.examples.map(e => [e.title, e.prompt, e.note].filter(Boolean).join(' ')).join(' ') : '',
    Array.isArray(s.github) ? s.github.join(' ') : '',
    Array.isArray(s.links) ? s.links.map(l => [l.label, l.url].filter(Boolean).join(' ')).join(' ') : ''
  ];
  return parts.filter(Boolean).join(' ').toLowerCase();
}

function filtered() {
  const terms = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let list = state.skills.filter(s => {
    if (state.filter) {
      if (state.dim === 'category' && s.category !== state.filter) return false;
      if (state.dim === 'tag' && !(s.tags || []).includes(state.filter)) return false;
    }
    if (!terms.length) return true;
    const hay = searchableText(s);
    return terms.every(t => hay.includes(t));
  });
  if (state.sort === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  else if (state.sort === 'name') list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  else list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return list;
}

function renderPills() {
  const counts = new Map();
  state.skills.forEach(s => {
    const keys = state.dim === 'category' ? [s.category || '未分类'] : (s.tags || []);
    keys.forEach(k => counts.set(k, (counts.get(k) || 0) + 1));
  });
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  $('#pills').innerHTML = `<button class="pill ${state.filter === '' ? 'on' : ''}" data-filter="">全部<span class="pcnt">${state.skills.length}</span></button>` +
    sorted.map(([k, c]) => `<button class="pill ${state.filter === k ? 'on' : ''}" data-filter="${esc(k)}">${esc(k)}<span class="pcnt">${c}</span></button>`).join('');
  $$('#pills .pill').forEach(b => b.addEventListener('click', () => {
    state.filter = b.dataset.filter; state.page = 1; renderPills(); renderList();
  }));
}

function renderFeatured() {
  const top = state.skills.filter(s => s.featured).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);
  const zone = $('#top-zone');
  if (!top.length) { zone.style.display = 'none'; return; }
  zone.style.display = '';
  $('#top-grid').innerHTML = top.map(s => `
    <div class="top-card" data-id="${esc(s.id)}">
      <div class="tc-score">${'★'.repeat(s.rating || 5)}</div>
      <div class="tc-name">${esc(s.displayName || s.name)}</div>
      <div class="tc-desc">${esc(s.summary)}</div>
      <div class="tc-date">收录 ${esc(s.createdAt || '—')}</div>
    </div>`).join('');
  $$('#top-grid .top-card').forEach(c => c.addEventListener('click', () => goDetail(c.dataset.id)));
}

function licenseClass(lic) {
  const l = (lic || '').toLowerCase();
  if (l.includes('mit') || l.includes('apache') || l.includes('safe') || l.includes('open')) return 'lic';
  if (l.includes('未声明') || l.includes('unknown')) return 'warn';
  return 'lic';
}

function renderList() {
  const all = filtered();
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  if (state.page > pages) state.page = pages;
  const start = (state.page - 1) * PAGE_SIZE;
  const rows = all.slice(start, start + PAGE_SIZE);

  $('#count-row').innerHTML = `匹配 <b>${all.length}</b> 个 Skill` +
    (state.filter ? ` · 筛选：${esc(state.filter)}` : '') + (state.q ? ` · 关键词：${esc(state.q)}` : '');

  $('#empty').style.display = rows.length ? 'none' : '';
  $('#list').innerHTML = rows.map(s => `
    <article class="skill-row" data-id="${esc(s.id)}">
      <div class="row-main">
        <div class="row-title">
          <span class="prompt">&gt;</span>
          <span class="sname">${esc(s.displayName || s.name)}</span>
          ${s.rating ? `<span class="score">${'★'.repeat(s.rating)}</span>` : ''}
        </div>
        <p class="row-desc">${esc(s.summary)}</p>
        <div class="row-meta">
          <span class="badge-st ${licenseClass(s.license)}">${esc(s.license || '未声明')}</span>
          <span class="impact">${esc(s.category || '未分类')}</span>
          <span class="collected">收录 ${esc(s.createdAt || '—')}</span>
          ${(s.tags || []).slice(0, 4).map(t => `<span class="hash">#${esc(t)}</span>`).join('')}
        </div>
      </div>
      <div class="row-side">
        <span class="lang-tag">${esc(s.version || 'v1')}</span>
      </div>
    </article>`).join('');

  $$('#list .skill-row').forEach(row => row.addEventListener('click', e => {
    if (e.target.closest('[data-act]')) return;
    goDetail(row.dataset.id);
  }));

  $('#pager').innerHTML = pages <= 1 ? '' : `
    <button id="prev-page" ${state.page === 1 ? 'disabled' : ''}>← prev</button>
    <span>${state.page} / ${pages}</span>
    <button id="next-page" ${state.page === pages ? 'disabled' : ''}>next →</button>`;
  const prev = $('#prev-page'), next = $('#next-page');
  if (prev) prev.addEventListener('click', () => { state.page--; renderList(); window.scrollTo({ top: $('#browse-anchor') ? 0 : 0, behavior: 'smooth' }); });
  if (next) next.addEventListener('click', () => { state.page++; renderList(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
}

/* ---------- views ---------- */
function goHome() {
  state.view = 'home'; state.detailId = null;
  $('#detail-root').style.display = 'none';
  $('#detail-root').innerHTML = '';
  $$('body > *').forEach(el => { if (el.id !== 'detail-root' && el.id !== 'modal-root' && el.id !== 'toast') el.style.display = ''; });
  $$('.site-nav [data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === 'home'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goDetail(id) {
  const s = state.skills.find(x => x.id === id);
  if (!s) return toast('未找到该条目');
  state.view = 'detail'; state.detailId = id;
  [...$$('body > section'), ...$$('body > main')].forEach(el => { if (el && el.id !== 'detail-root') el.style.display = 'none'; });
  ['#footer'].forEach(sel => { const el = $(sel); if (el) el.style.display = 'none'; });
  $$('.site-nav [data-nav]').forEach(b => b.classList.remove('active'));

  const inst = s.install || {};
  const fileBase = 'skills/' + encodeURIComponent(s.folder || s.id) + '/';
  const links = (s.links || []).slice();
  if (inst.url && inst.url !== '#') links.unshift({ label: '安装来源', url: inst.url });

  const root = $('#detail-root');
  root.style.display = '';
  root.innerHTML = `
    <div class="detail">
      <button class="back-link" id="back-btn">← BACK TO INDEX</button>
      <div class="detail-head">
        <div class="d-name">&gt; ${esc(s.name)}${s.version ? '  v' + esc(s.version) : ''}</div>
        <h1>${esc(s.displayName || s.name)}</h1>
        <p class="detail-summary">${esc(s.summary)}</p>
        <div class="badge-row">
          <span class="badge blue">${esc(s.category || '未分类')}</span>
          <span class="badge yellow">授权 ${esc(s.license || '未声明')}</span>
          <span class="badge green">安装SKILL</span>
          ${(s.tags || []).map(t => `<span class="badge">#${esc(t)}</span>`).join('')}
          ${s.rating ? `<span class="badge yellow">${'★'.repeat(s.rating)}</span>` : ''}
        </div>
      </div>

      ${section('安装方式 / INSTALL', `
        <dl class="kv-grid">
          <dt>安装平台</dt><dd>${esc(inst.platform || '待补充')}</dd>
          ${inst.coord ? `<dt>技能坐标</dt><dd>${esc(inst.coord)}</dd>` : ''}
          ${inst.url && inst.url !== '#' ? `<dt>安装链接</dt><dd><a class="link-chip" href="${esc(safeUrl(inst.url))}" target="_blank" rel="noopener">${esc(inst.url)} ↗</a></dd>` : ''}
        </dl>
        <div class="cmd-area">
          ${(Array.isArray(inst.methods) && inst.methods.length
            ? inst.methods
            : [{ title: '安装命令 / 方式', code: inst.command || '待补充' }]
          ).map(m => `
            <div class="cmd-block">
              <div class="cmd-head"><span>${esc(m.title || '安装方式')}</span><button type="button" class="copy-btn">复制</button></div>
              <pre>${esc(m.code || '')}</pre>
            </div>`).join('')}
        </div>
        ${!inst.verified ? `<div class="license-note">该安装方式来自原文件或可访问目录元数据；原作者页面当前不可访问，执行前请再次核对。</div>` : ''}
      `)}

      ${section('原作者授权声明 / LICENSE', `
        ${s.licenseNote ? `<div class="license-note">${esc(s.licenseNote)}</div>` : ''}
        <dl class="kv-grid">
          <dt>原作者</dt><dd>${esc(s.author || '未署名')}</dd>
          <dt>授权类型</dt><dd>${esc(s.license || '未声明')}</dd>
          ${s.licenseFile ? `<dt>授权文件</dt><dd><a class="link-chip" href="${esc(fileBase + encodeURIComponent(s.licenseFile))}" target="_blank">${esc(s.licenseFile)} ↗</a></dd>` : ''}
          ${s.github && s.github.length ? `<dt>核验页面</dt><dd>${s.github.map(u => `<a class="link-chip" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">原作者页面 ↗</a>`).join(' ')}</dd>` : ''}
          <dt>来源</dt><dd>${esc(s.source || '本地技能目录')}</dd>
        </dl>
      `)}

      ${s.scenarios && s.scenarios.length ? section('适用场景 / SCENARIOS', `<ul>${s.scenarios.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}
      ${s.examples && s.examples.length ? section('使用示例 / EXAMPLES', s.examples.map(e => `
        <div class="example-card">
          <h3>${esc(e.title || '示例')}</h3>
          <pre>${esc(e.prompt || '')}</pre>
          ${e.note ? `<div class="note">↳ ${esc(e.note)}</div>` : ''}
        </div>`).join('')) : ''}
      ${(s.pros && s.pros.length) || (s.cons && s.cons.length) ? section('评价 / REVIEW', `
        <div class="pros-cons">
          <div class="pc-card"><h3>✓ 优点</h3><ul>${(s.pros || []).map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul></div>
          <div class="pc-card neg"><h3>△ 不足</h3><ul>${(s.cons || []).map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul></div>
        </div>`) : ''}
      ${links.length ? section('相关链接 / LINKS', `<div class="link-list">${links.map(l => `<a class="link-chip" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label || '链接')} ↗</a>`).join('')}</div>`) : ''}

      ${section('元信息 / META', `<dl class="kv-grid">
        <dt>目录名</dt><dd>${esc(s.folder || s.id)}</dd>
        <dt>版本</dt><dd>${esc(s.version || '—')}</dd>
        <dt>来源</dt><dd>${esc(s.source || '—')}</dd>
        <dt>收录日期</dt><dd>${esc(s.createdAt || '—')}</dd>
        <dt>更新日期</dt><dd>${esc(s.updatedAt || '—')}</dd>
      </dl>`)}
    </div>`;

  $('#back-btn').addEventListener('click', goHome);
  $$('#detail-root .copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const pre = btn.closest('.cmd-block') && btn.closest('.cmd-block').querySelector('pre');
      if (!pre) return;
      const text = pre.textContent;
      try {
        await navigator.clipboard.writeText(text);
        toast('已复制安装命令');
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); toast('已复制安装命令'); }
        catch (e) { toast('复制失败，请手动选择'); }
        document.body.removeChild(ta);
      }
    });
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  function section(title, content) { return `<section class="section"><h2>${esc(title)}</h2>${content}</section>`; }
}

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- modal helper ---------- */
function openModal(html) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal">${html}</div></div>`;
  const bd = $('.modal-backdrop', root);
  bd.addEventListener('click', e => { if (e.target === bd) closeModal(); });
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  $('#modal-root').innerHTML = '';
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal-root').innerHTML) closeModal(); });

/* ---------- form ---------- */
function repeaterHtml(kind, items) {
  const rows = (items || []).map((it, i) => repeaterItemHtml(kind, it, i)).join('');
  return `<div class="repeater" data-kind="${kind}">${rows}</div><button type="button" class="add-line" data-add="${kind}">+ 添加一行</button>`;
}
function repeaterItemHtml(kind, it, idx) {
  if (kind === 'examples') {
    return `<div class="repeater-item">
      <div class="mini-row"><input data-k="title" placeholder="示例标题" value="${esc(it.title || '')}"><button type="button" data-rm>✕</button></div>
      <div class="mini-row"><input data-k="prompt" placeholder="提示词 / 指令" value="${esc(it.prompt || '')}"></div>
      <div class="mini-row"><input data-k="note" placeholder="说明（可选）" value="${esc(it.note || '')}"></div>
    </div>`;
  }
  if (kind === 'links') {
    return `<div class="repeater-item"><div class="mini-row">
      <input data-k="label" placeholder="名称" value="${esc(it.label || '')}">
      <input data-k="url" placeholder="https://..." value="${esc(it.url || '')}">
      <button type="button" data-rm>✕</button></div></div>`;
  }
  return `<div class="repeater-item"><div class="mini-row">
    <input data-k="value" placeholder="输入内容" value="${esc(typeof it === 'string' ? it : (it.value || ''))}">
    <button type="button" data-rm>✕</button></div></div>`;
}

function openForm(id) {
  const editing = !!id;
  const s = editing ? state.skills.find(x => x.id === id) : {};
  if (editing && !s) return toast('未找到该条目');
  const categories = Array.from(new Set(state.skills.map(x => x.category).filter(Boolean)));

  openModal(`
    <div class="modal-head"><h2>${editing ? '编辑' : '添加'} Skill</h2><button class="modal-close" data-close>×</button></div>
    <form id="skill-form">
      <div class="modal-body">
        <div class="field-row">
          <div class="field"><label>标识名 name</label><input name="name" required value="${esc(s.name || '')}" placeholder="legal-diagram"><small>英文短名，用作唯一标识</small></div>
          <div class="field"><label>显示名称</label><input name="displayName" value="${esc(s.displayName || '')}" placeholder="法律图表生成器"></div>
        </div>
        <div class="field"><label>简介 summary</label><textarea name="summary" required placeholder="一句话说明这个 Skill 做什么">${esc(s.summary || '')}</textarea></div>
        <div class="field-row">
          <div class="field"><label>分类</label><input name="category" list="cat-list" value="${esc(s.category || '')}" placeholder="可视化"><datalist id="cat-list">${categories.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
          <div class="field"><label>标签（逗号分隔）</label><input name="tags" value="${esc((s.tags || []).join(', '))}" placeholder="图表, Mermaid, 诉讼"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>版本</label><input name="version" value="${esc(s.version || '')}" placeholder="1.2.0"></div>
          <div class="field"><label>授权 / 状态</label><input name="license" value="${esc(s.license || '')}" placeholder="SAFE / NC-ONLY"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>评分 1–5</label><input name="rating" type="number" min="1" max="5" value="${esc(s.rating || 4)}"></div>
          <div class="field"><label>精选</label><select name="featured"><option value="false" ${!s.featured ? 'selected' : ''}>否</option><option value="true" ${s.featured ? 'selected' : ''}>是</option></select></div>
        </div>
        <div class="field"><label>适用场景（每行一条）</label><textarea name="scenarios" rows="4" placeholder="诉前梳理案情&#10;向当事人汇报复杂结构">${esc((s.scenarios || []).join('\n'))}</textarea></div>
        <div class="field"><label>优点（每行一条）</label><textarea name="pros" rows="3">${esc((s.pros || []).join('\n'))}</textarea></div>
        <div class="field"><label>不足（每行一条）</label><textarea name="cons" rows="3">${esc((s.cons || []).join('\n'))}</textarea></div>
        <div class="field"><label>使用示例</label>${repeaterHtml('examples', s.examples)}</div>
        <div class="field"><label>相关链接</label>${repeaterHtml('links', s.links)}</div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn ghost" data-close>取消</button>
        <button type="submit" class="btn">${editing ? '保存修改' : '添加条目'}</button>
      </div>
    </form>`);

  $$('[data-close]', $('#modal-root')).forEach(b => b.addEventListener('click', closeModal));
  bindRepeaters();

  $('#skill-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const lines = v => v.split('\n').map(x => x.trim()).filter(Boolean);
    const payload = {
      name: f.name.value.trim(),
      displayName: f.displayName.value.trim(),
      summary: f.summary.value.trim(),
      category: f.category.value.trim() || '未分类',
      tags: f.tags.value.split(',').map(x => x.trim()).filter(Boolean),
      version: f.version.value.trim(),
      license: f.license.value.trim(),
      rating: f.rating.value,
      featured: f.featured.value === 'true',
      scenarios: lines(f.scenarios.value),
      pros: lines(f.pros.value),
      cons: lines(f.cons.value),
      examples: collectRepeater('examples'),
      links: collectRepeater('links')
    };
    try {
      if (editing) await api('/api/skills/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/api/skills', { method: 'POST', body: JSON.stringify(payload) });
      await loadSkills(); renderStats(); renderPills(); renderFeatured(); renderList();
      closeModal(); toast(editing ? '已保存修改' : '已添加条目');
      if (state.view === 'detail') goDetail(state.detailId);
    } catch (err) { toast('保存失败：' + err.message); }
  });
}

function bindRepeaters() {
  $$('[data-add]', $('#modal-root')).forEach(btn => btn.addEventListener('click', () => {
    const kind = btn.dataset.add;
    const box = $(`.repeater[data-kind="${kind}"]`, $('#modal-root'));
    box.insertAdjacentHTML('beforeend', repeaterItemHtml(kind, kind === 'examples' ? { title: '', prompt: '', note: '' } : { label: '', url: '' }, box.children.length));
    bindRepeaterRemoves(box);
  }));
  $$('.repeater', $('#modal-root')).forEach(bindRepeaterRemoves);
}
function bindRepeaterRemoves(box) {
  $$('[data-rm]', box).forEach(b => { if (b._bound) return; b._bound = true; b.addEventListener('click', () => b.closest('.repeater-item').remove()); });
}
function collectRepeater(kind) {
  const box = $(`.repeater[data-kind="${kind}"]`, $('#modal-root'));
  if (!box) return [];
  return $$('.repeater-item', box).map(item => {
    const o = {};
    $$('input[data-k]', item).forEach(i => { o[i.dataset.k] = i.value.trim(); });
    return o;
  }).filter(o => Object.values(o).some(Boolean));
}

/* ---------- manage / delete / import / export ---------- */
function openManage() {
  openModal(`
    <div class="modal-head"><h2>管理条目</h2><button class="modal-close" data-close>×</button></div>
    <div class="modal-body">
      <div class="detail-actions" style="margin:0 0 16px">
        <button class="btn" id="mg-add">+ 添加新 Skill</button>
      </div>
      <p style="color:var(--muted);font-size:.85rem;margin-bottom:14px">共 ${state.skills.length} 条。数据保存在服务端 JSON 文件中。</p>
      <div class="section" style="padding-top:0">
        ${state.skills.map(s => `<div class="repeater-item"><div class="mini-row">
          <span style="flex:1;color:var(--ink);font-size:.9rem">${esc(s.displayName || s.name)} <span style="color:var(--muted-2);font: .72rem var(--mono)">${esc(s.name)}</span></span>
          <button class="icon-btn" data-mg-edit="${esc(s.id)}">编辑</button>
          <button class="icon-btn danger" data-mg-del="${esc(s.id)}">删除</button>
        </div></div>`).join('')}
      </div>
    </div>
    <div class="modal-foot"><button class="btn ghost" data-close>关闭</button></div>`);
  $$('[data-close]', $('#modal-root')).forEach(b => b.addEventListener('click', closeModal));
  $('#mg-add').addEventListener('click', () => openForm(null));
  $$('[data-mg-edit]', $('#modal-root')).forEach(b => b.addEventListener('click', () => openForm(b.dataset.mgEdit)));
  $$('[data-mg-del]', $('#modal-root')).forEach(b => b.addEventListener('click', () => confirmDelete(b.dataset.mgDel)));
}

function confirmDelete(id) {
  const s = state.skills.find(x => x.id === id);
  if (!s) return;
  openModal(`
    <div class="modal-head"><h2>确认删除</h2><button class="modal-close" data-close>×</button></div>
    <div class="modal-body"><p style="color:var(--ink-soft)">确定删除「${esc(s.displayName || s.name)}」吗？此操作不可撤销。</p></div>
    <div class="modal-foot"><button class="btn ghost" data-close>取消</button><button class="btn danger" id="do-delete">确认删除</button></div>`);
  $$('[data-close]', $('#modal-root')).forEach(b => b.addEventListener('click', closeModal));
  $('#do-delete').addEventListener('click', async () => {
    try {
      await api('/api/skills/' + encodeURIComponent(id), { method: 'DELETE' });
      await loadSkills(); renderStats(); renderPills(); renderFeatured(); renderList();
      closeModal();
      if (state.view === 'detail' && state.detailId === id) goHome();
      toast('已删除');
    } catch (err) { toast('删除失败：' + err.message); }
  });
}

/* ---------- wiring ---------- */
function bindControls() {
  const qEl = $('#q');
  const clearEl = $('#clear-q');

  const apply = () => {
    state.q = (qEl ? qEl.value : '').trim();
    state.page = 1;
    renderList();
  };

  if (qEl) {
    // 即时检索：不依赖定时器，兼容 file:// 预览与静态托管
    ['input', 'keyup', 'change', 'search'].forEach(evt => qEl.addEventListener(evt, apply));
    qEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
  }
  if (clearEl) clearEl.addEventListener('click', () => {
    if (qEl) { qEl.value = ''; qEl.focus(); }
    apply();
  });

  $$('#sortrow .sort-opt').forEach(b => b.addEventListener('click', () => {
    $$('#sortrow .sort-opt').forEach(x => x.classList.remove('on'));
    b.classList.add('on'); state.sort = b.dataset.sort; state.page = 1; renderList();
  }));
  $$('#dim-tabs .dim-tab[data-dim]').forEach(b => b.addEventListener('click', () => {
    $$('#dim-tabs .dim-tab[data-dim]').forEach(x => x.classList.remove('on'));
    b.classList.add('on'); state.dim = b.dataset.dim; state.filter = ''; state.page = 1;
    renderPills(); renderList();
  }));
  const reset = $('#reset-all');
  if (reset) reset.addEventListener('click', () => {
    state.q = ''; state.filter = ''; state.page = 1;
    if (qEl) qEl.value = '';
    renderPills(); renderList();
  });
}

async function init() {
  renderHeader();
  renderFooter();
  bindControls();
  try {
    await loadSkills();
    renderStats(); typeHero(); renderPills(); renderFeatured(); renderList();
  } catch (err) {
    $('#count-row').innerHTML = '<span style="color:var(--red)">加载失败：' + esc(err.message) + '</span>';
  }
  if (location.hash.startsWith('#skill/')) {
    const id = decodeURIComponent(location.hash.slice(7));
    if (state.skills.some(s => s.id === id)) goDetail(id);
  }
}

init();
