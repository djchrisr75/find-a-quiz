'use strict';
/*
 * Visitor tracker: counts real people visiting the site, without cookies and without keeping anything personal.
 *
 * How it works: every web page gets a tiny script (/_v.js) added to the end. When a page opens in a real browser
 * the script sends one small "page viewed" note to /_v (search-engine robots and scanners mostly never run it, and
 * any that say they're a robot are ignored). A visitor is counted once a day from a one-way scrambled code made
 * from their connection and browser plus a secret that changes every day, so nobody can be traced or followed.
 * Only daily totals are saved (pages, where visitors came from, rough area from their time zone, phone or computer).
 *
 * Owner page: /admin/visitors (needs the site's admin login). It also has a button to stop counting your own devices.
 *
 *   const visits = createVisits({ dataDir, siteName, isAdmin: (req) => ..., auth: 'cookie' | 'header', loginUrl: '/admin' });
 *   at the top of the request handler:  if (await visits.handle(req, res)) return;
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BOT = /bot|crawl|spider|slurp|preview|fetch|scan|monitor|curl|wget|python|httpclient|java\/|go-http|axios|node|headless|phantom|lighthouse|pingdom|uptime|facebookexternalhit|whatsapp|telegram|discord|semrush|ahrefs|mj12|dotbot|petal|bytespider|gptbot|claude|anthropic|perplexity|yandex|baidu|seznam|sogou|applebot|google-|googleother|bingpreview/i;
const KEEP_DAYS = 400;
const MAX_KEYS = 300; // per list per day

function londonDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Where a visitor came from, in plain words */
function sourceOf(ref, ownHosts) {
  if (!ref) return { source: 'Direct / typed in', site: '' };
  let host = '';
  try { host = new URL(ref).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return { source: 'Other', site: '' }; }
  if (!host || ownHosts.some((h) => host === h || host.endsWith('.' + h))) return null; // moving around the site itself
  const rules = [
    [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)yahoo\./, 'Yahoo'],
    [/ecosia\.org$/, 'Ecosia'], [/(chatgpt\.com|openai\.com)$/, 'ChatGPT'], [/(claude\.ai)$/, 'Claude'], [/perplexity\.ai$/, 'Perplexity'],
    [/(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'Facebook'], [/instagram\.com$/, 'Instagram'], [/(t\.co|twitter\.com|x\.com)$/, 'X / Twitter'],
    [/tiktok\.com$/, 'TikTok'], [/linkedin\.com$|lnkd\.in$/, 'LinkedIn'], [/whatsapp\.com$/, 'WhatsApp'], [/reddit\.com$/, 'Reddit'],
    [/youtube\.com$/, 'YouTube'], [/(mail\.|outlook\.|gmail)/, 'Email'],
  ];
  for (const [re, name] of rules) if (re.test(host)) return { source: name, site: host };
  return { source: 'Other websites', site: host };
}

function areaOf(tz) {
  tz = String(tz || '').slice(0, 60);
  if (!/^[A-Za-z_]+\/[A-Za-z_\/-]+$/.test(tz)) return 'Unknown';
  const special = { 'Europe/London': 'UK', 'Europe/Belfast': 'UK', 'Europe/Dublin': 'Ireland', 'Europe/Isle_of_Man': 'Isle of Man', 'Europe/Jersey': 'Jersey', 'Europe/Guernsey': 'Guernsey' };
  if (special[tz]) return special[tz];
  const [region, ...rest] = tz.split('/');
  return rest.join(' / ').replace(/_/g, ' ') + ' (' + region.replace(/_/g, ' ') + ')';
}

function bump(obj, key, by = 1) {
  if (!key) return;
  if (!(key in obj) && Object.keys(obj).length >= MAX_KEYS) key = '(others)';
  obj[key] = (obj[key] || 0) + by;
}

function createVisits(opts) {
  const file = path.join(opts.dataDir, 'visits.json');
  const siteName = opts.siteName || 'the website';
  const isAdmin = typeof opts.isAdmin === 'function' ? opts.isAdmin : () => false;
  const auth = opts.auth || 'cookie';
  const loginUrl = opts.loginUrl || '/admin';
  const ownHosts = (opts.ownHosts || []).map((h) => h.replace(/^www\./, '').toLowerCase());
  const skipPath = opts.skipPath || ((p) => /^\/(admin|api)(\/|$)/.test(p));

  let data = { since: londonDate(), days: {}, salt: {}, seen: {} };
  try { data = Object.assign(data, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) { /* first run */ }
  let dirty = false;
  function save() {
    if (!dirty) return;
    dirty = false;
    try {
      fs.mkdirSync(opts.dataDir, { recursive: true });
      fs.writeFileSync(file + '.tmp', JSON.stringify(data));
      fs.renameSync(file + '.tmp', file);
    } catch (e) { console.error('[visits] could not save', e.message); }
  }
  setInterval(save, 30_000).unref();
  process.on('SIGTERM', save);
  process.on('beforeExit', save);

  function today() {
    const d = londonDate();
    if (data.salt.day !== d) { // a fresh secret every day: yesterday's visitor codes can't be matched to today's
      data.salt = { day: d, key: crypto.randomBytes(16).toString('hex') };
      data.seen = {};
      const cutoff = londonDate(new Date(Date.now() - KEEP_DAYS * 86400000));
      for (const k of Object.keys(data.days)) if (k < cutoff) delete data.days[k];
      dirty = true;
    }
    return data.days[d] || (data.days[d] = { views: 0, visitors: 0, pages: {}, sources: {}, sites: {}, areas: {}, devices: {} });
  }

  function record(req, body) {
    const ua = String(req.headers['user-agent'] || '');
    if (!ua || BOT.test(ua)) return;
    if (/(^|;\s*)_vx=1/.test(String(req.headers.cookie || ''))) return; // owner's device, switched off on the visitors page
    try { if (isAdmin(req)) return; } catch (e) { /* not logged in */ }
    let b = {};
    try { b = JSON.parse(body || '{}'); } catch (e) { return; }
    let p = String(b.p || '/').split('?')[0].slice(0, 120) || '/';
    if (skipPath(p)) return;
    p = p.replace(/\/+$/, '') || '/';
    const day = today();
    day.views++;
    bump(day.pages, p);
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const id = crypto.createHash('sha256').update(data.salt.key + '|' + ip + '|' + ua).digest('hex').slice(0, 16);
    if (!data.seen[id]) {
      data.seen[id] = 1;
      day.visitors++;
      const src = sourceOf(String(b.r || '').slice(0, 300), ownHosts) || { source: 'Direct / typed in', site: '' };
      bump(day.sources, src.source);
      if (src.site) bump(day.sites, src.site);
      bump(day.areas, areaOf(b.t));
      const w = Number(b.w) || 0;
      bump(day.devices, /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'Tablet' : /Mobi|iPhone|Android/i.test(ua) || (w && w < 700) ? 'Phone' : 'Computer');
    }
    dirty = true;
  }

  function summary(days) {
    const dates = Object.keys(data.days).sort();
    const end = londonDate();
    const start = days ? londonDate(new Date(Date.now() - (days - 1) * 86400000)) : (dates[0] || end);
    const out = { site: siteName, since: data.since, from: start, to: end, views: 0, visitors: 0, daily: [], pages: {}, sources: {}, sites: {}, areas: {}, devices: {} };
    // one point per day, including days nobody came
    for (let t = Date.parse(start + 'T12:00:00Z'); londonDate(new Date(t)) <= end; t += 86400000) {
      const k = londonDate(new Date(t));
      const d = data.days[k];
      out.daily.push({ date: k, views: d ? d.views : 0, visitors: d ? d.visitors : 0 });
      if (!d) continue;
      out.views += d.views; out.visitors += d.visitors;
      for (const f of ['pages', 'sources', 'sites', 'areas', 'devices']) for (const [k2, v] of Object.entries(d[f] || {})) out[f][k2] = (out[f][k2] || 0) + v;
    }
    for (const f of ['pages', 'sources', 'sites', 'areas', 'devices']) out[f] = Object.entries(out[f]).sort((a, b) => b[1] - a[1]).slice(0, 25);
    const t = data.days[end];
    out.today = { views: t ? t.views : 0, visitors: t ? t.visitors : 0 };
    return out;
  }

  const SCRIPT = `(function(){try{if(navigator.webdriver||window.__v)return;window.__v=1;var d=JSON.stringify({p:location.pathname,r:document.referrer,t:(Intl.DateTimeFormat().resolvedOptions().timeZone||''),w:screen.width});if(navigator.sendBeacon)navigator.sendBeacon('/_v',d);else fetch('/_v',{method:'POST',body:d,keepalive:true});}catch(e){}})();`;
  const TAG = '<script src="/_v.js" defer></script>';

  /** Adds the little counting script to the end of every web page this request sends back */
  function inject(req, res) {
    if (req.method !== 'GET') return;
    const p = String(req.url || '/').split('?')[0];
    if (skipPath(p) || p === '/_v.js') return;
    const ow = res.writeHead, wr = res.write, en = res.end;
    let html = null;
    const check = () => {
      if (html === null && !res.headersSent) {
        html = res.statusCode === 200 && /text\/html/i.test(String(res.getHeader('content-type') || ''));
        if (html) res.removeHeader('content-length');
      }
      return html;
    };
    res.writeHead = function (status, a, b) {
      const headers = typeof a === 'object' && a ? a : (typeof b === 'object' && b ? b : null);
      if (typeof a === 'string') res.statusMessage = a;
      res.statusCode = status;
      if (headers) for (const [k, v] of Object.entries(headers)) if (v !== undefined) res.setHeader(k, v);
      check();
      return ow.call(res, status);
    };
    res.write = function (...args) { check(); return wr.apply(res, args); };
    res.end = function (chunk, enc, cb) {
      check();
      if (!html) return en.call(res, chunk, enc, cb);
      if (typeof chunk === 'function') { cb = chunk; chunk = undefined; }
      if (typeof enc === 'function') { cb = enc; enc = undefined; }
      if (chunk !== undefined && chunk !== null) wr.call(res, chunk, enc);
      return en.call(res, TAG, cb);
    };
  }

  function readBody(req, limit = 2000) {
    return new Promise((ok) => {
      let s = '';
      req.on('data', (c) => { s += c; if (s.length > limit) { s = ''; req.destroy(); } });
      req.on('end', () => ok(s));
      req.on('error', () => ok(''));
    });
  }

  /** Handles /_v.js, /_v and /admin/visitors(.json). Returns true if it answered the request. */
  async function handle(req, res) {
    const u = String(req.url || '/');
    const p = u.split('?')[0];
    if (p === '/_v.js' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=86400' });
      res.end(SCRIPT);
      return true;
    }
    if (p === '/_v' && req.method === 'POST') {
      const body = await readBody(req);
      try { record(req, body); } catch (e) { console.error('[visits]', e.message); }
      res.writeHead(204, { 'Cache-Control': 'no-store' });
      res.end();
      return true;
    }
    if (p === '/admin/visitors.json' && req.method === 'GET') {
      let ok = false;
      try { ok = isAdmin(req); } catch (e) { ok = false; }
      if (!ok) { res.writeHead(401, { 'Content-Type': 'application/json' }); res.end('{"error":"Please log in."}'); return true; }
      const days = Number(new URL(u, 'http://x').searchParams.get('days')) || 0;
      const body = JSON.stringify(summary(days ? Math.min(days, KEEP_DAYS) : 0));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(body);
      return true;
    }
    if ((p === '/admin/visitors' || p === '/admin/visitors/') && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
      res.end(page());
      return true;
    }
    inject(req, res);
    return false;
  }

  function page() {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Visitors · ${esc(siteName)}</title>
<style>
:root{--bg:#0f1020;--card:#1a1b33;--line:#2c2e52;--text:#f3f3fb;--muted:#a3a5c8;--a:#ff4fa3;--b:#4fc3ff;--ok:#41d98b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:1100px;margin:0 auto;padding:20px}h1{margin:0 0 4px;font-size:26px}h2{font-size:16px;margin:0 0 10px}.muted{color:var(--muted)}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0}
button,.btn{background:var(--line);color:var(--text);border:0;border-radius:99px;padding:8px 14px;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}
button.on{background:var(--a)}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0 16px}
.tile,.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px}.tile b{display:block;font-size:30px}.tile small{color:var(--muted)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-top:12px}
table{width:100%;border-collapse:collapse}td{padding:5px 0;border-bottom:1px solid var(--line);vertical-align:top}td:last-child{text-align:right;font-variant-numeric:tabular-nums;padding-left:10px}
td .meter{height:4px;background:var(--b);border-radius:3px;margin-top:3px;opacity:.7}
svg text{fill:var(--muted);font-size:11px}.legend span{display:inline-flex;align-items:center;gap:6px;margin-right:14px}.legend i{width:12px;height:12px;border-radius:3px;display:inline-block}
input{font:inherit;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:#0b0c19;color:var(--text)}
.note{font-size:13px;color:var(--muted);margin-top:18px}
</style></head><body><main>
<h1>👀 Visitors</h1><div class="muted">${esc(siteName)} · real people only (robots and search engines aren't counted)</div>
<div id="login" hidden class="card" style="margin-top:16px"></div>
<div id="app" hidden>
<div class="bar" id="ranges"><button data-d="7">Last 7 days</button><button data-d="30">Last 30 days</button><button data-d="90">Last 90 days</button><button data-d="0">Everything</button></div>
<div class="tiles" id="tiles"></div>
<div class="card"><h2>Visitors per day</h2><div class="legend"><span><i style="background:var(--a)"></i>Visitors</span><span><i style="background:var(--b)"></i>Pages viewed</span></div><div id="chart"></div></div>
<div class="grid">
<div class="card"><h2>Most viewed pages</h2><table id="pages"></table></div>
<div class="card"><h2>Where visitors came from</h2><table id="sources"></table></div>
<div class="card"><h2>Websites that sent visitors</h2><table id="sites"></table></div>
<div class="card"><h2>Rough area (from their time zone)</h2><table id="areas"></table></div>
<div class="card"><h2>Phone or computer</h2><table id="devices"></table></div>
</div>
<p class="note">Counting started <span id="since"></span>. A visitor is counted once per day. No cookies are used and nothing personal is kept.
Your own visits aren't counted while you're logged in as admin. <button id="me" type="button"></button></p>
</div>
<script>
(function(){
var AUTH=${JSON.stringify(auth)},LOGIN=${JSON.stringify(loginUrl)},KEY='visits.pw',pw=sessionStorage.getItem(KEY)||sessionStorage.getItem('gnl.admin')||'',days=30;
var $=function(id){return document.getElementById(id)};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
function load(){
 fetch('/admin/visitors.json?days='+days,{credentials:'same-origin',headers:AUTH==='header'?{'x-admin-password':pw}:{}})
 .then(function(r){if(r.status===401)throw 401;return r.json()}).then(function(d){if(AUTH==='header')sessionStorage.setItem(KEY,pw);$('login').hidden=true;$('app').hidden=false;show(d)})
 .catch(function(e){if(e!==401)return;$('app').hidden=true;$('login').hidden=false;
  $('login').innerHTML=AUTH==='header'?'<h2>Owner password</h2><form id="f"><input type="password" id="pw" placeholder="Admin password" autofocus> <button>Show visitors</button></form>'
   :'<h2>Please log in first</h2><p>Log in on the <a class="btn" href="'+LOGIN+'">admin page</a>, then come back here.</p>';
  var f=$('f');if(f)f.onsubmit=function(ev){ev.preventDefault();pw=$('pw').value;load()};});
}
function tile(n,l){return '<div class="tile"><b>'+Number(n).toLocaleString('en-GB')+'</b><small>'+l+'</small></div>'}
function table(id,rows,fmt){var max=rows.length?rows[0][1]:1;$(id).innerHTML=rows.length?rows.map(function(r){return '<tr><td>'+esc(fmt?fmt(r[0]):r[0])+'<div class="meter" style="width:'+Math.max(2,r[1]/max*100)+'%"></div></td><td>'+r[1]+'</td></tr>'}).join(''):'<tr><td class="muted">Nothing yet</td><td></td></tr>'}
function chart(daily){
 var W=1000,H=220,pad=28,n=daily.length,max=1;daily.forEach(function(d){max=Math.max(max,d.views,d.visitors)});
 var bw=(W-pad)/n,s='<svg viewBox="0 0 '+W+' '+(H+24)+'" width="100%">';
 for(var g=0;g<=4;g++){var y=H-g*(H-10)/4;s+='<line x1="'+pad+'" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="#2c2e52"/><text x="0" y="'+(y+4)+'">'+Math.round(max*g/4)+'</text>'}
 daily.forEach(function(d,i){var x=pad+i*bw,h1=d.views/max*(H-10),h2=d.visitors/max*(H-10),w=Math.max(1,bw*.8);
  s+='<rect x="'+x+'" y="'+(H-h1)+'" width="'+w+'" height="'+h1+'" fill="#4fc3ff" opacity=".45"><title>'+d.date+': '+d.views+' pages</title></rect>';
  s+='<rect x="'+(x+w*.2)+'" y="'+(H-h2)+'" width="'+(w*.6)+'" height="'+h2+'" fill="#ff4fa3"><title>'+d.date+': '+d.visitors+' visitors</title></rect>';
  if(n<=31||i%Math.ceil(n/15)===0)s+='<text x="'+(x+w/2)+'" y="'+(H+16)+'" text-anchor="middle">'+d.date.slice(8)+'/'+d.date.slice(5,7)+'</text>'});
 $('chart').innerHTML=s+'</svg>';
}
function show(d){
 var days7=d.daily.slice(-7).reduce(function(a,x){return a+x.visitors},0);
 $('tiles').innerHTML=tile(d.today.visitors,'visitors today')+tile(d.visitors,'visitors in this period')+tile(d.views,'pages viewed in this period')+tile(d.visitors?(d.views/d.visitors).toFixed(1):0,'pages per visitor');
 chart(d.daily);table('pages',d.pages);table('sources',d.sources);table('sites',d.sites);table('areas',d.areas);table('devices',d.devices);
 $('since').textContent=new Date(d.since+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
 [].forEach.call(document.querySelectorAll('#ranges button'),function(b){b.className=Number(b.dataset.d)===days?'on':''});
}
[].forEach.call(document.querySelectorAll('#ranges button'),function(b){b.onclick=function(){days=Number(b.dataset.d);load()}});
function meLabel(){var off=/(^|;\\s*)_vx=1/.test(document.cookie);$('me').textContent=off?'✅ This device isn\\'t counted (count it again)':'Don\\'t count this device';$('me').onclick=function(){document.cookie=off?'_vx=; path=/; max-age=0':'_vx=1; path=/; max-age=63072000; samesite=lax';meLabel()}}
meLabel();load();
})();
</script></main></body></html>`;
  }

  return { handle, summary, record, save, _data: () => data };
}

module.exports = { createVisits, sourceOf, areaOf };
