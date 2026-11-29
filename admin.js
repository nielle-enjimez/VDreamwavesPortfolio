/* ============================================================================
   Verdant Dreamwaves ADMIN ADD-ON  (one file: admin.js)
   Adds a working "Admin" entry to your site's three-line menu.
   Real Supabase login + database + image storage. Only your admin account can edit.

   1) Paste your two Supabase values below.  2) Upload this file next to index.html.
   3) Add ONE line before </body> in index.html:   <script src="admin.js"></script>
   ============================================================================ */
var VDA_SUPABASE_URL = "https://mondczviigwuauuyivnc.supabase.co/rest/v1/";        // looks like https://abcdxyz.supabase.co
var VDA_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1vbmRjenZpaWd3dWF1dXlpdm5jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDYzNjEsImV4cCI6MjExMTUyMjM2MX0.QMI86DLPP1VEj4siXkFsKJIwDKcX9tXca-1QzMg5NPg";    // long text starting with eyJ...  (NEVER the service_role key)

(function () {
  'use strict';
  var BUCKET = 'portfolio-images', LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  var cfg = window.SUPABASE_CONFIG || {}, URL_ = VDA_SUPABASE_URL.indexOf('PASTE') < 0 ? VDA_SUPABASE_URL : (cfg.url || VDA_SUPABASE_URL), KEY = VDA_SUPABASE_KEY.indexOf('PASTE') < 0 ? VDA_SUPABASE_KEY : (cfg.anonKey || VDA_SUPABASE_KEY);
  var configured = URL_.indexOf('PASTE') < 0 && KEY.indexOf('PASTE') < 0;
  var sb = null, W = null, BUILTIN = null, dbMap = {}, trash = [];
  var S = { ok: null, signedIn: false, email: '', inited: false, tab: 'works', edit: null, dirty: false, open: false };

  function q(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function okImg(u) { return /^(data:image\/(jpeg|png|webp|gif);base64,|https:\/\/|\/_blob\/)/.test(u || '') ? u : ''; }
  function paras(t) { return String(t || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function P() { try { return typeof SITE !== 'undefined' ? SITE : null; } catch (e) { return null; } }
  function errMsg(e) { var m = (e && e.message) || ''; return /row-level security|permission|not allowed|jwt/i.test(m) ? 'Not allowed. Make sure you are signed in as the administrator.' : (m || 'Something went wrong.'); }
  function refresh() { try { if (typeof renderAll === 'function') renderAll(); if (typeof route === 'function' && /^#work-/.test(location.hash)) route(); } catch (e) { console.error(e); } }

  /* ---------- load library + show database content on the public page ---------- */
  function loadLib() { return new Promise(function (res, rej) { if (window.supabase) return res(); var s = document.createElement('script'); s.src = LIB; s.onload = res; s.onerror = function () { rej(new Error('Could not load the Supabase library')); }; document.head.appendChild(s); }); }
  function fromRow(r) { return { id: r.id, title: r.title || '', tag: r.tagline || '', img: r.image_url || '', imgPath: r.image_path || '', alt: r.alt || '', desc: Array.isArray(r.description) ? r.description : [], code: r.code || '', credit: r.credit || '', f: r.details && typeof r.details === 'object' ? r.details : {}, pub: r.published }; }
  async function loadData() {
    var rs = await Promise.all([sb.from('works').select('*').order('position', { ascending: true }), sb.from('site_settings').select('key,value')]);
    if (rs[0].error) throw rs[0].error; if (rs[1].error) throw rs[1].error;
    S.inited = rs[0].data.length > 0 || rs[1].data.length > 0; dbMap = {};
    rs[0].data.forEach(function (r) { dbMap[r.id] = r.image_path || ''; });
    var site = P(); if (!site || !S.inited) return;
    var s = {}; rs[1].data.forEach(function (r) { s[r.key] = r.value; });
    site.works = rs[0].data.map(fromRow);
    if (s.about) site.about = s.about; if (Array.isArray(s.skills)) site.skills = s.skills; if (s.contact && Array.isArray(s.contact.links)) site.contact = s.contact;
    refresh();
  }
  function checkAdmin(sess) {
    S.signedIn = !!(sess && sess.user); S.email = S.signedIn ? sess.user.email : ''; S.ok = false;
    if (!S.signedIn) return Promise.resolve();
    return sb.from('admins').select('user_id').eq('user_id', sess.user.id).maybeSingle().then(function (r) { S.ok = !!r.data; }, function () { });
  }
  async function start() {
    var site = P(); if (site) BUILTIN = clone({ works: site.works, about: site.about, skills: site.skills, contact: site.contact });
    if (!configured) { S.ok = false; return; }
    try {
      await loadLib(); sb = window.supabase.createClient(URL_, KEY);
      var g = await sb.auth.getSession(); await checkAdmin(g.data.session); await loadData();
      sb.auth.onAuthStateChange(function (ev, sess) {
        if (ev !== 'SIGNED_IN' && ev !== 'SIGNED_OUT') return;
        setTimeout(function () { checkAdmin(sess).then(loadData).then(function () { if (S.open) { W = null; render(); } }); }, 0);
      });
    } catch (e) { console.error(e); S.ok = false; S.err = errMsg(e); }
    if (S.open) render();
  }

  /* ---------- admin screen ---------- */
  var CSS = '#vda-root{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:none;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;font:15px/1.5 Montserrat,Arial,sans-serif}' +
    '#vda-root.on{display:flex}.vda-box{background:#fdfdf6;color:#1b1b1b;border-radius:18px;width:min(920px,100%);padding:16px 18px 22px;box-shadow:0 12px 40px rgba(0,0,0,.4)}' +
    '.vda-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.vda-bar h2{margin:0;font-size:1.4rem}' +
    '.vda-b{background:#486f6c;color:#fff;border:2px solid #486f6c;border-radius:12px;padding:8px 16px;font:600 .85rem Montserrat,Arial,sans-serif;cursor:pointer;text-decoration:none;display:inline-block}' +
    '.vda-b.o{background:#fff;color:#1b1b1b}.vda-b.d{background:#fff;color:#c62828;border-color:#c62828}.vda-b:disabled{opacity:.45;cursor:not-allowed}' +
    '.vda-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.vda-card{border:1px solid rgba(0,0,0,.2);border-radius:14px;padding:14px;margin-top:12px;background:#fff}' +
    '.vda-l{display:block;font-weight:600;font-size:.85rem;margin-top:12px}.vda-l input[type=text],.vda-l input[type=email],.vda-l input[type=password],.vda-l textarea,.vda-l select{display:block;width:100%;margin-top:4px;padding:9px 10px;border:1px solid rgba(0,0,0,.3);border-radius:10px;font:400 .92rem Montserrat,Arial,sans-serif;background:#fff;color:#111}' +
    '.vda-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;border:1px solid rgba(0,0,0,.2);border-radius:12px;padding:8px;margin-top:10px}.vda-row>img{width:70px;height:48px;object-fit:cover;border-radius:8px;background:#ccc}' +
    '.vda-row .t{flex:1;min-width:140px}.vda-row small{display:block;opacity:.7}.vda-row .a{display:flex;gap:6px;flex-wrap:wrap}.vda-row .vda-b{padding:6px 12px}' +
    '.vda-img{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:4px}.vda-img img{width:110px;height:70px;object-fit:cover;border-radius:8px}.vda-msg{margin:6px 0;font-style:italic}' +
    '#vda-fab{position:fixed;left:14px;bottom:14px;z-index:9999}#adminbtn{display:none!important}';
  function fld(l, p, v, o) { o = o || {}; var a = ' data-vb="' + esc(p) + '"' + (o.t ? ' data-vt="' + o.t + '"' : ''); return '<label class="vda-l">' + l + (o.area ? '<textarea rows="' + (o.rows || 4) + '"' + a + '>' + esc(v) + '</textarea>' : '<input type="text"' + a + ' value="' + esc(v) + '">') + '</label>'; }
  function imgFld(l, p, u) { return '<div class="vda-l">' + l + '<div class="vda-img">' + (okImg(u) ? '<img src="' + esc(u) + '" alt="">' : '') + '<input type="file" accept="image/*" data-vimg="' + esc(p) + '" aria-label="' + esc(l) + '"></div></div>'; }
  function btn(a, t, i, c) { return '<button class="vda-b ' + (c || '') + '" data-va="' + a + '"' + (i != null ? ' data-i="' + i + '"' : '') + '>' + t + '</button>'; }
  function tabWorks() {
    if (S.edit != null && W.works[S.edit]) { var i = S.edit, w = W.works[i], p = 'works.' + i + '.', f = w.f || {};
      return btn('back', '&lt; Back to works', null, 'o') + fld('Title', p + 'title', w.title) + fld('Tagline', p + 'tag', w.tag) + fld('Description (blank line = new paragraph)', p + 'desc', (w.desc || []).join('\n\n'), { area: 1, t: 'paras' }) +
        fld('Category', p + 'f.Category', f.Category) + fld('Tools used', p + 'f.Tools Used', f['Tools Used']) + fld('Date / year created', p + 'f.Year Created', f['Year Created']) + fld('Credit (optional)', p + 'credit', w.credit) +
        fld('Code (optional)', p + 'code', w.code, { area: 1, rows: 6 }) + imgFld('Project image', p + 'img', w.img) + fld('Image description (for screen readers)', p + 'alt', w.alt) +
        '<label class="vda-l"><input type="checkbox" data-vb="' + p + 'pub"' + (w.pub !== false ? ' checked' : '') + '> Published (visible to visitors)</label>'; }
    return btn('addwork', '+ Add work') + W.works.map(function (w, i) { return '<div class="vda-row"><img src="' + esc(okImg(w.img)) + '" alt=""><div class="t"><b>' + esc(w.title) + '</b><small>' + (w.pub === false ? 'Draft (hidden from visitors)' : 'Published') + '</small></div><div class="a">' + btn('edit', 'Edit', i, 'o') + btn('up', '↑', i, 'o') + btn('down', '↓', i, 'o') + btn('toggle', w.pub === false ? 'Publish' : 'Hide', i, 'o') + btn('delwork', 'Delete', i, 'd') + '</div></div>'; }).join('');
  }
  function tabAbout() { var a = W.about || {}; return fld('Name', 'about.name', a.name) + fld('Role line (small text above name)', 'about.kicker', a.kicker) + fld('Short intro', 'about.intro', a.intro, { area: 1, rows: 3 }) + fld('Interests / Goals (blank line = new paragraph)', 'about.interests', a.interests, { area: 1, rows: 6 }) + fld('Biography', 'about.bio', a.bio, { area: 1, rows: 6 }) + imgFld('Photo', 'about.photo', a.photo); }
  function tabSkills() { return btn('addskill', '+ Add skill group') + W.skills.map(function (g, i) { var p = 'skills.' + i + '.'; return '<div class="vda-card">' + fld('Group title', p + 'title', g.title) + fld('Skills (one per line)', p + 'items', (g.items || []).join('\n'), { area: 1, t: 'lines', rows: 5 }) + btn('delskill', 'Delete group', i, 'd') + '</div>'; }).join(''); }
  function tabContact() { return btn('addlink', '+ Add contact / social link') + W.contact.links.map(function (c, i) { var p = 'contact.links.' + i + '.'; return '<div class="vda-card">' + fld('Name (e.g. Instagram)', p + 'k', c.k) + fld('Text shown', p + 'label', c.label) + fld('Link (must start with https:// or mailto:, or leave empty)', p + 'url', c.url) + '<label class="vda-l">Icon<select data-vb="' + p + 'icon">' + ['mail', 'facebook', 'instagram', 'linkedin', 'github', 'phone', 'pin'].map(function (n) { return '<option' + (c.icon === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' + btn('dellink', 'Delete', i, 'd') + '</div>'; }).join(''); }
  function render() {
    var b = q('#vda-body'); if (!b) return;
    if (!configured) { b.innerHTML = '<p>Not set up yet. Open <b>admin.js</b> and paste your Supabase URL and anon key at the top, then upload it again.</p>'; return; }
    if (S.err) { b.innerHTML = '<p>' + esc(S.err) + '</p>'; return; }
    if (S.ok === null || !sb) { b.innerHTML = '<p>Checking access…</p>'; return; }
    if (!S.signedIn) { b.innerHTML = '<h3>Admin sign in</h3><p>Only the site administrator can sign in here.</p><form id="vda-login"><label class="vda-l">Email<input type="email" name="email" autocomplete="username" required></label><label class="vda-l">Password<input type="password" name="password" autocomplete="current-password" required></label><p id="vda-lmsg" class="vda-msg" role="status"></p><button class="vda-b" type="submit">Sign in</button></form>'; return; }
    if (!S.ok) { b.innerHTML = '<h3>Not an administrator</h3><p>' + esc(S.email) + ' is signed in, but this account is not the site administrator.</p>' + btn('logout', 'Sign out'); return; }
    if (!W) { var s = P(); W = s ? clone({ works: s.works, about: s.about, skills: s.skills, contact: s.contact }) : { works: [], about: {}, skills: [], contact: { links: [] } }; trash = []; }
    var T = [['works', 'Works'], ['about', 'About'], ['skills', 'Skills'], ['contact', 'Contact']];
    b.innerHTML = '<div class="vda-bar"><h2>Admin Dashboard</h2><div>' + '<button class="vda-b" id="vda-save" data-va="save"' + (S.dirty ? '' : ' disabled') + '>Save changes</button> ' + btn('logout', 'Sign out', null, 'o') + '</div></div>' +
      '<p class="vda-msg" id="vda-msg" role="status">' + (S.dirty ? 'You have unsaved changes.' : 'Signed in as ' + esc(S.email) + '. Changes go live when you press Save changes.') + '</p>' +
      (S.inited ? '' : '<div class="vda-card"><b>You are viewing the built-in copy of your portfolio.</b> Press Save changes once to store it in Supabase.<br><br>' + btn('savefirst', 'Save built-in content to Supabase') + '</div>') +
      '<div class="vda-tabs">' + T.map(function (t) { return btn('tab', t[1], null, S.tab === t[0] ? '' : 'o').replace('data-va="tab"', 'data-va="tab" data-t="' + t[0] + '"'); }).join('') + '</div><div class="vda-card">' + ({ works: tabWorks, about: tabAbout, skills: tabSkills, contact: tabContact }[S.tab])() + '</div>' +
      (BUILTIN ? '<div class="vda-card"><p><b>Load the built-in version into the editor.</b> Fills the editor with the original works and info that came with the website. Nothing changes until you press Save changes.</p>' + btn('builtin', 'Load built-in version', null, 'o') + '</div>' : '');
  }
  function msg(t) { var m = q('#vda-msg'); if (m) m.textContent = t; }
  function dirty() { S.dirty = true; var s = q('#vda-save'); if (s) s.disabled = false; msg('You have unsaved changes. Press Save changes to put them on your live site.'); window.onbeforeunload = function () { return 'You have unsaved changes.'; }; }
  function setP(p, v) { var k = p.split('.'), o = W; for (var i = 0; i < k.length - 1; i++) { if (o[k[i]] == null) o[k[i]] = {}; o = o[k[i]]; } if (v === '' && k.length > 2 && k[k.length - 2] === 'f') delete o[k[k.length - 1]]; else o[k[k.length - 1]] = v; }
  function getP(p) { var k = p.split('.'), o = W; for (var i = 0; i < k.length; i++) { if (o == null) return undefined; o = o[k[i]]; } return o; }
  function shrink(f, max) { return new Promise(function (res, rej) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { var s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (bl) { bl ? res(bl) : rej(new Error('Could not process the image')); }, 'image/jpeg', .82); }; im.onerror = function () { rej(new Error('That file could not be read as an image')); }; im.src = u; }); }
  function upBlob(blob, folder) { var path = folder + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.jpg'; return sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(function (r) { if (r.error) throw r.error; return { path: path, url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl }; }); }
  async function persistImgs() {
    var seen = {}; async function one(d, f) { if (!seen[d]) seen[d] = await upBlob(await (await fetch(d)).blob(), f); return seen[d]; }
    for (var i = 0; i < W.works.length; i++) { var w = W.works[i]; if (w.img && w.img.indexOf('data:image') === 0) { var r = await one(w.img, 'works'); w.img = r.url; w.imgPath = r.path; } }
    var a = W.about; if (a && a.photo && a.photo.indexOf('data:image') === 0) { var p = await one(a.photo, 'about'); a.photo = p.url; a.photoPath = p.path; }
  }
  async function save() {
    var sv = q('#vda-save'); if (sv) sv.disabled = true; msg('Saving… (the first save uploads your images and can take a minute)');
    try {
      await persistImgs();
      var rows = W.works.map(function (w, i) { return { id: w.id, position: i, title: w.title || '', tagline: w.tag || '', description: w.desc || [], details: w.f || {}, code: w.code || null, credit: w.credit || null, image_url: w.img || null, image_path: w.imgPath || null, alt: w.alt || null, published: w.pub !== false }; });
      if (rows.length) { var r1 = await sb.from('works').upsert(rows, { onConflict: 'id' }); if (r1.error) throw r1.error; }
      var keep = {}; W.works.forEach(function (w) { keep[w.id] = 1; }); var gone = Object.keys(dbMap).filter(function (id) { return !keep[id]; });
      if (gone.length) { var r2 = await sb.from('works').delete().in('id', gone); if (r2.error) throw r2.error; gone.forEach(function (id) { if (dbMap[id]) trash.push(dbMap[id]); }); }
      var r3 = await sb.from('site_settings').upsert([{ key: 'about', value: W.about }, { key: 'skills', value: W.skills }, { key: 'contact', value: W.contact }], { onConflict: 'key' }); if (r3.error) throw r3.error;
      if (trash.length) try { await sb.storage.from(BUCKET).remove(trash); } catch (x) { }
      trash = []; dbMap = {}; W.works.forEach(function (w) { dbMap[w.id] = w.imgPath || ''; });
      var site = P(); if (site) { site.works = clone(W.works); site.about = clone(W.about); site.skills = clone(W.skills); site.contact = clone(W.contact); refresh(); }
      S.dirty = false; S.inited = true; window.onbeforeunload = null; render(); msg('Saved! Your public website now shows these changes.');
    } catch (e) { render(); msg('Could not save: ' + errMsg(e)); var s2 = q('#vda-save'); if (s2) s2.disabled = false; }
  }
  function onClick(e) {
    var t = e.target.closest('[data-va]'); if (!t) return; var a = t.dataset.va, i = +t.dataset.i, Wk = W && W.works, r = true;
    if (a === 'close') { openAdmin(false); return; }
    if (a === 'logout') { sb.auth.signOut(); return; }
    if (a === 'save' || a === 'savefirst') { save(); return; }
    if (!W) return;
    if (a === 'tab') { S.tab = t.dataset.t; S.edit = null; }
    else if (a === 'back') S.edit = null;
    else if (a === 'edit') S.edit = i;
    else if (a === 'addwork') { Wk.push({ id: 'w' + Date.now().toString(36), title: 'New work', tag: '', img: '', imgPath: '', alt: '', desc: [], f: {}, pub: false }); S.edit = Wk.length - 1; dirty(); }
    else if (a === 'up' && i > 0) { Wk.splice(i - 1, 0, Wk.splice(i, 1)[0]); dirty(); }
    else if (a === 'down' && i < Wk.length - 1) { Wk.splice(i + 1, 0, Wk.splice(i, 1)[0]); dirty(); }
    else if (a === 'toggle') { Wk[i].pub = Wk[i].pub === false; dirty(); }
    else if (a === 'delwork' || a === 'delskill' || a === 'dellink') { if (!t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'Tap again to confirm'; r = false; } else { if (a === 'delwork' && Wk[i].imgPath) trash.push(Wk[i].imgPath); ({ delwork: Wk, delskill: W.skills, dellink: W.contact.links }[a]).splice(i, 1); S.edit = null; dirty(); } }
    else if (a === 'addskill') { W.skills.push({ title: 'New group', items: [] }); dirty(); }
    else if (a === 'addlink') { W.contact.links.push({ k: 'New link', label: '', url: '', icon: 'mail' }); dirty(); }
    else if (a === 'builtin') { if (!t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'Tap again to confirm'; r = false; } else { W = clone(BUILTIN); S.edit = null; dirty(); } }
    else r = false;
    if (r) render();
  }
  function onInput(e) { var t = e.target, p = t.dataset && t.dataset.vb; if (!p || !W) return; var v = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.vt === 'lines') v = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (t.dataset.vt === 'paras') v = paras(v); setP(p, v); dirty(); }
  function onChange(e) {
    var t = e.target; if (!t.dataset || !t.dataset.vimg || !t.files[0] || !W) return; var p = t.dataset.vimg; msg('Uploading image…');
    shrink(t.files[0], 1200).then(function (b) { return upBlob(b, p.indexOf('about') === 0 ? 'about' : 'works'); }).then(function (r) { var old = getP(p + 'Path'); if (old) trash.push(old); setP(p, r.url); setP(p + 'Path', r.path); dirty(); render(); msg('Image uploaded. Press Save changes to keep it.'); }, function (err) { msg(errMsg(err)); });
  }
  function onSubmit(e) {
    if (e.target.id !== 'vda-login') return; e.preventDefault(); var f = e.target, m = q('#vda-lmsg'); m.textContent = 'Signing in…';
    sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }).then(function (r) { if (r.error) m.textContent = 'Sign-in failed: ' + (/invalid login/i.test(r.error.message) ? 'wrong email or password.' : r.error.message); else f.password.value = ''; });
  }
  function openAdmin(on) { S.open = on; var r = q('#vda-root'); r.classList.toggle('on', on); document.documentElement.style.overflow = on ? 'hidden' : ''; if (on) { W = null; render(); } }

  /* ---------- put the "Admin" entry in the three-line menu ---------- */
  function mount() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var root = document.createElement('div'); root.id = 'vda-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Admin');
    root.innerHTML = '<div class="vda-box"><div class="vda-bar"><b>Admin</b><button class="vda-b o" data-va="close">Close</button></div><div id="vda-body"></div></div>'; document.body.appendChild(root);
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); root.addEventListener('submit', onSubmit);
    var menu = q('#menu'), old = q('#menu a[href="#admin"]');
    if (old) old.id = old.id || 'vda-entry'; else if (menu) { var a = document.createElement('a'); a.href = '#admin'; a.id = 'vda-entry'; a.textContent = 'Admin'; menu.appendChild(a); }
    else { var f = document.createElement('a'); f.href = '#admin'; f.id = 'vda-fab'; f.className = 'vda-b'; f.textContent = 'Admin'; document.body.appendChild(f); }
    document.addEventListener('click', function (e) { var a = e.target.closest('a[href="#admin"],#adminbtn,#vda-entry'); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); var m = q('#menu'); if (m) m.hidden = true; openAdmin(true); }, true);
    function hashCheck() { if (location.hash === '#admin') { history.replaceState(null, '', location.pathname + location.search); openAdmin(true); } }
    window.addEventListener('hashchange', hashCheck); hashCheck();
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.open) openAdmin(false); });
  }
  function init() { mount(); start(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
