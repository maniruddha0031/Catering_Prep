// Pmix Catering prototype - Phase 1 (base: how the screens look today, in the Growth theme).
(function () {
  var I = window.ICONS, S = window.Store;
  var $app = document.getElementById('app');

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$ ' + (Math.round((n || 0) * 100) / 100).toFixed(2); }
  function qty(n) { return (Math.round((n || 0) * 100) / 100).toFixed(2); }
  function fmtDate(iso) { var p = iso.split('-'); return p[1] + '/' + p[2] + '/' + p[0]; }
  function fmtTime(d) { var h = d.getHours(), m = d.getMinutes(); var ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return S.pad(h) + ':' + S.pad(m) + ' ' + ap; }
  function fmtDateTime(d) { return fmtDate(S.isoDate(d)) + ' ' + fmtTime(d); }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function notInPrototype() { toast('Yeh screen prototype mein nahi hai'); }

  // ---------- apps & routes ----------
  var APPS = {
    home: { title: 'My Apps', icon: 'grid', color: 'var(--blue)', nav: [] },
    forecast: {
      title: 'Zip Forecasting', icon: 'forecast', color: 'var(--teal)',
      nav: [
        { label: 'Dashboard', icon: 'cloud' },
        { label: 'Actual Sales', icon: 'star' },
        { label: 'Catering Sales', icon: 'utensils', route: 'forecast/catering' },
        { label: 'Events', icon: 'calendar' },
        { label: 'User Management', icon: 'user' },
        { label: 'Workflow', icon: 'grid' },
        { label: 'Ai Dashboard', icon: 'list' },
        { label: 'Reporting', icon: 'report' }
      ]
    },
    prep: {
      title: 'Zip Prep & Pull', icon: 'chef', color: 'var(--purple)',
      nav: [
        { label: 'Dashboard', icon: 'home', route: 'prep/dashboard' },
        { label: 'Prep Sheet', icon: 'sheet', route: 'prep/sheet' },
        { label: 'Prep Item Analysis', icon: 'analysis' },
        { label: 'Custom Prep Sheet', icon: 'custom' },
        { label: 'Devices', icon: 'device' },
        { label: 'Employees', icon: 'user' }
      ]
    }
  };
  var ROUTES = {
    'forecast/catering': { app: 'forecast', render: renderCatering },
    'forecast/settings': { app: 'forecast', render: renderSettings, settings: true, crumb: [['Zip Forecasting', 'forecast/hub'], ['Forecast Settings']] },
    'prep/sheet': { app: 'prep', render: renderPrepSheet },
    'prep/dashboard': { app: 'prep', render: renderDashboard }
  };

  function currentRoute() {
    var r = location.hash.replace(/^#\/?/, '').split('?')[0];
    return ROUTES[r] ? r : 'home';
  }
  // #/inv/menu-item?id=S-9001&tab=recipe -> { id: 'S-9001', tab: 'recipe' }
  function routeParams() {
    var q = location.hash.split('?')[1] || '', out = {};
    new URLSearchParams(q).forEach(function (v, k) { out[k] = v; });
    return out;
  }
  // App Settings screens live in js/settings.js
  var EXT = window.PmixSettings({ I: I, S: S, esc: esc, money: money, qty: qty, toast: toast, notInPrototype: notInPrototype,
    params: routeParams, render: function () { render(); } });
  Object.keys(EXT.routes).forEach(function (k) { ROUTES[k] = EXT.routes[k]; });
  Object.keys(EXT.apps).forEach(function (k) { APPS[k] = EXT.apps[k]; });
  // Zip Ordering (js/ordstore.js + js/ordering.js)
  var ORD = window.PmixOrdering({ I: I, S: S, esc: esc, money: money, qty: qty, toast: toast, params: routeParams, render: function () { render(); } }, EXT.ui);
  Object.keys(ORD.routes).forEach(function (k) { ROUTES[k] = ORD.routes[k]; });
  Object.keys(ORD.apps).forEach(function (k) { APPS[k] = ORD.apps[k]; });

  // ---------- shell ----------
  function shell(route, inner) {
    var def = ROUTES[route], app = APPS[def.app];
    document.body.className = 'app-' + def.app;
    var now = new Date();
    var top =
      '<header class="topbar">' +
        '<a class="app-logo" href="#/home" title="My Apps">' + I(app.icon) + '</a>' +
        '<div class="dropdown" id="appMenu">' +
          '<button class="menu-btn" data-act="toggle-apps">' + I('grid') + 'My App<span class="caret"></span></button>' +
          '<div class="dropdown-menu">' +
            '<div class="dd-title">Apps</div>' +
            menuLink('home', 'My Apps (Home)', 'var(--blue)', route === 'home') +
            menuLink('forecast/catering', 'Zip Forecasting', 'var(--teal)', def.app === 'forecast' && !def.settings) +
            menuLink('prep/sheet', 'Zip Prep & Pull', 'var(--purple)', def.app === 'prep') +
            menuLink('ord/ordering', 'Zip Ordering', '#8e2a9c', def.app === 'ord' && !def.settings) +
            '<div class="dd-title">Settings</div>' +
            menuLink('settings', 'App Settings', '#9aa3b2', route === 'settings') +
            menuLink('inv/menu', 'Zip Inventory › Menu (recipes)', '#8a6cf0', /^inv\//.test(route)) +
            menuLink('prep/items', 'Zip Prep & Pull › Prep Items', 'var(--purple)', /^prep\/item/.test(route)) +
            menuLink('forecast/settings', 'Forecast Settings', 'var(--teal)', route === 'forecast/settings') +
            menuLink('ord/hub', 'Zip Ordering settings', '#8e2a9c', def.app === 'ord' && !!def.settings) +
            '<a href="#" data-act="reset-demo"><span class="dot" style="background:#ffc107"></span>Reset demo data</a>' +
          '</div>' +
        '</div>' +
        '<div class="site" title="' + esc(S.siteName) + '">' + I('pin') + '<span>' + esc(S.siteName) + '</span><span class="caret"></span></div>' +
        '<div class="clock"><span class="wx">' + I('weather') + '54°F<span class="caret"></span></span><span class="bar"></span>' + clockText(now) + '</div>' +
        '<div class="avatar">' + I('user') + '</div>' +
      '</header>';

    if (def.bare) return top + '<main class="main no-side page-' + route.replace(/\W/g, '-') + '">' + inner + '</main><div class="help-fab">' + I('headset') + '</div>' + dataSwitch();
    if (def.settings) {
      // full trail: Manage Account > App Settings > ... (def.top = trail already starts at Manage Account)
      var parts = typeof def.crumb === 'function' ? def.crumb() : def.crumb;
      if (!def.top) parts = [['Manage Account', 'account'], ['App Settings', 'settings']].concat(parts);
      var crumb =
        '<nav class="breadcrumb">' +
        parts.map(function (c, i) {
          var last = i === parts.length - 1;
          return (i ? ' <span class="sep">›</span> ' : '') + (last ? '<span class="current">' + esc(c[0]) + '</span>' : c[1] ? '<a href="#/' + c[1] + '">' + esc(c[0]) + '</a>' : esc(c[0]));
        }).join('') +
        '<span class="site-right">' + esc(S.siteName) + '</span></nav>';
      return top + crumb + '<main class="main no-side with-crumb' + (def.acc ? ' acc-' + def.acc : '') + '">' + inner + '</main><div class="help-fab">' + I('headset') + '</div>' + dataSwitch();
    }

    var side = '<nav class="sidebar">' + app.nav.map(function (n) {
      var cls = 'side-item' + (n.route && (n.route === route || n.route === def.nav) ? ' active' : '') + (n.route ? '' : ' disabled');
      return n.route
        ? '<a class="' + cls + '" href="#/' + n.route + '"><span class="ic">' + I(n.icon) + '</span><span class="side-label">' + n.label + '</span></a>'
        : '<a class="' + cls + '" href="#" data-act="na"><span class="ic">' + I(n.icon) + '</span><span class="side-label">' + n.label + '</span></a>';
    }).join('') + '</nav>';
    return top + side + '<main class="main">' + inner + '</main><div class="help-fab">' + I('headset') + '</div>' + dataSwitch();
  }
  // "04:02ᴬ America/Los Angeles" - the site's local time, as the live top bar shows it
  function clockText(d) {
    var t = d.toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit' });
    var m = t.match(/(\d+:\d+)\s*(A|P)M/);
    return '<span>' + (m ? m[1] + '<sup>' + m[2] + '</sup> America/Los Angeles' : t) + '</span>';
  }
  // Prototype-only switch between the invented sample set and the real customer export.
  function dataSwitch() {
    var real = S.mode === 'real';
    return '<div class="data-switch no-print" title="Prototype only - not part of the real app"><span class="lbl">DATA</span><span class="seg">' +
      '<button class="' + (real ? '' : 'on') + '" data-act="mode" data-m="sample">Sample</button>' +
      '<button class="' + (real ? 'on' : '') + '" data-act="mode" data-m="real"' + (S.hasReal ? '' : ' disabled title="data/real/data.js nahi mila - tools/build_data.py chalao"') + '>Real Data</button>' +
      '</span></div>';
  }
  function menuLink(route, label, color, active) {
    return '<a href="#/' + route + '" class="' + (active ? 'active' : '') + '"><span class="dot" style="background:' + color + '"></span>' + label + '</a>';
  }

  // ======================================================================
  // Zip Forecasting > Catering Sales
  // ======================================================================
  var cat = { from: S.addDays(S.today(), -30), to: S.addDays(S.today(), 30), q: '', page: 1 };

  function renderCatering() {
    var list = S.orders().filter(function (o) {
      var d = o.when.slice(0, 10);
      if (d < cat.from || d > cat.to) return false;
      if (!cat.q) return true;
      var q = cat.q.toLowerCase();
      return [o.name, o.email, o.phone, String(o.amount)].concat((o.items || []).map(function (it) { return it.name; })).join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var pageSize = 15, pages = Math.max(1, Math.ceil(list.length / pageSize));
    cat.page = Math.min(cat.page, pages);
    var rows = list.slice((cat.page - 1) * pageSize, cat.page * pageSize).map(function (o) {
      return '<tr>' +
        '<td>' + fmtDateTime(new Date(o.when)) + '</td>' +
        '<td>' + esc(o.name) + '</td>' +
        '<td>' + esc(o.email) + '</td>' +
        '<td>' + esc(o.phone) + '</td>' +
        '<td>' + itemsCell(o.items) + '</td>' +
        '<td>' + kitchenCell(o) + '</td>' +
        '<td class="num">' + Number(o.amount).toFixed(2) + '</td>' +
        '<td class="c"><button class="icon-btn edit" title="Edit" data-act="edit" data-id="' + o.id + '">' + I('pencil') + '</button>' +
        '<button class="icon-btn del" title="Delete" data-act="del" data-id="' + o.id + '">' + I('trash') + '</button></td>' +
      '</tr>';
    }).join('');
    var pager = '<div class="pager">' +
      '<button data-act="pg" data-p="1">«</button><button data-act="pg" data-p="' + Math.max(1, cat.page - 1) + '">‹</button>' +
      Array.from({ length: pages }, function (_, i) { return '<button data-act="pg" data-p="' + (i + 1) + '" class="' + (i + 1 === cat.page ? 'on' : '') + '">' + (i + 1) + '</button>'; }).join('') +
      '<button data-act="pg" data-p="' + Math.min(pages, cat.page + 1) + '">›</button><button data-act="pg" data-p="' + pages + '">»</button>' +
      '<select class="size"><option>15</option><option>25</option><option>50</option></select></div>';
    var sort = '<span class="sort">⇅</span>';

    return '<section class="card">' +
      '<div class="card-head"><h1>Catering Sales</h1><span class="spacer"></span>' +
        '<button class="btn primary" data-act="add">+Add Catering Sales</button></div>' +
      '<div class="inner">' +
        '<div class="toolbar">' +
          '<div class="range-pill">' + I('calendar', 'sm') +
            '<input type="date" id="catFrom" value="' + cat.from + '"> - <input type="date" id="catTo" value="' + cat.to + '"></div>' +
          '<button class="btn primary go" data-act="go">GO</button><span class="spacer"></span>' +
          '<button class="tool-btn" data-act="na">' + I('list', 'sm') + I('chevDown', 'xs') + '</button>' +
          '<div class="search">' + I('search', 'sm') + '<input class="input" id="catQ" placeholder="Search keyword" value="' + esc(cat.q) + '"></div>' +
        '</div>' +
        '<table class="table list"><thead><tr><th>Date &amp; Time' + sort + '</th><th>Name' + sort + '</th><th>Email' + sort + '</th><th>Mobile Number' + sort + '</th><th>Menu Items <span class="new-tag">NEW</span></th><th>Kitchen Prep <span class="new-tag">NEW</span></th><th>Amount($)' + sort + '</th><th>Actions</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="8" class="empty">No catering sales in this date range.</td></tr>') + '</tbody></table>' +
        pager +
      '</div></section>';
  }

  function kitchenCell(o) {
    var w = S.estWindow(o);
    if (!w) return '<span class="muted">—</span>';
    return '<div class="kp">' + fmtTime(w.start) + ' – ' + fmtTime(w.end) + '</div><small class="muted">ready by ' + esc(S.readyDaypart(o).dp.name) + (w.entered ? '' : ' · from settings') + '</small>';
  }
  function itemsCell(items) {
    if (!items || !items.length) return '<span class="muted">-</span>';
    var qtyTotal = items.reduce(function (t, it) { return t + (+it.qty || 0); }, 0);
    var tip = items.map(function (it) { return it.qty + ' x ' + it.name; }).join('\n');
    return '<span class="items-chip" title="' + esc(tip) + '">' + items.length + (items.length === 1 ? ' item' : ' items') + ' · ' + qtyTotal + ' qty</span>';
  }

  // ---------- Add / Edit drawer ----------
  function openDrawer(order) {
    var o = order ? Object.assign({}, order) : { when: S.today() + 'T18:00', name: '', email: '', phone: '', amount: '', notes: '' };
    var host = document.createElement('div');
    host.id = 'drawerHost';
    host.innerHTML =
      '<div class="overlay" data-act="close-drawer"></div>' +
      '<aside class="drawer" role="dialog" aria-label="' + (order ? 'Edit' : 'Add') + ' Catering Sales">' +
        '<div class="drawer-head"><h2>' + (order ? 'Edit' : 'Add') + ' Catering Sales</h2><span class="spacer"></span>' +
          '<button class="close" data-act="close-drawer" title="Close">' + I('x') + '</button></div>' +
        '<div class="drawer-body">' +
          '<div class="card">' +
            '<div class="sec-head"><span class="sec-ic blue">' + I('doc') + '</span>Event Details</div>' +
            '<div class="card-body">' +
              '<div class="est-edit">' +
                '<div class="field"><label>Date <span class="req">*</span></label><input class="input dt" type="date" id="fDate" value="' + esc((o.when || '').slice(0, 10)) + '"><div class="err" id="eDate"></div></div>' +
                '<div class="field"><label>Time Needed By <span class="req">*</span></label><input class="input dt" type="time" id="fTime" value="' + esc((o.when || '').slice(11, 16)) + '"><div class="err" id="eTime"></div></div>' +
              '</div>' +
              '<div class="est-edit">' +
                '<div class="field"><label>EST. START TIME <span class="req">*</span></label><input class="input dt" type="datetime-local" id="fStart" value="' + esc(o.estStart || '') + '"><div class="err" id="eStart"></div></div>' +
                '<div class="field"><label>EST. END TIME <span class="req">*</span></label><input class="input dt" type="datetime-local" id="fEnd" value="' + esc(o.estEnd || '') + '"><div class="err" id="eEnd"></div></div>' +
              '</div>' +
              '<div class="field"><label>Name <span class="req">*</span></label><div class="input-group"><span class="addon">' + I('contact', 'sm') + '</span><input id="fName" placeholder="e.g. Riverside Wedding" value="' + esc(o.name) + '"></div><div class="err" id="eName"></div></div>' +
              '<div class="field"><label>Email Address</label><div class="input-group"><span class="addon">' + I('mail', 'sm') + '</span><input id="fEmail" type="email" placeholder="e.g. adam@plumpos.com" value="' + esc(o.email) + '"></div><div class="err" id="eEmail"></div></div>' +
              '<div class="field"><label>Mobile Number</label><div class="input-group sm"><span class="addon"><span class="flag"></span>+1</span><input id="fPhone" placeholder="(123) 456-7890" value="' + esc(o.phone) + '"></div></div>' +
              '<div class="field"><label>Amount <span class="req">*</span><span class="auto-tag" id="amtAuto">AUTO · menu items total</span></label><div class="input-group" id="amtGroup"><span class="addon">$</span><input id="fAmount" type="number" min="0" step="0.01" placeholder="0.00" value="' + esc(o.amount) + '"></div><div class="err" id="eAmount"></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="sec-head"><span class="sec-ic green">' + I('utensils') + '</span>Menu Items<span class="new-tag">NEW</span><span class="opt">Optional</span></div>' +
            '<div class="card-body mi">' +
              '<div class="mi-pick">' +
                '<div class="search mi-search">' + I('search', 'sm') + '<input class="input" id="miQ" autocomplete="off" placeholder="Search menu item by name or POS ID"></div>' +
                '<label class="mi-only"><input type="checkbox" id="miOnly" checked> Catering items only</label>' +
                '<div class="mi-results" id="miResults"></div>' +
              '</div>' +
              '<table class="mi-table"><thead><tr><th class="left">Item</th><th class="right">Latest Price</th><th>Qty</th><th class="right">Total</th><th></th></tr></thead><tbody id="miRows"></tbody></table>' +
              '<div class="mi-foot"><span class="muted">Price = latest price in Zip Inventory › Menu</span><span class="spacer"></span>Items Total <b id="miTotal">$ 0.00</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="sec-head"><span class="sec-ic orange">' + I('pencil') + '</span>Notes<span class="opt">Optional</span></div>' +
            '<div class="card-body"><textarea class="input" id="fNotes" placeholder="Add your catering notes here.....">' + esc(o.notes) + '</textarea></div>' +
          '</div>' +
        '</div>' +
        '<div class="drawer-foot"><button class="btn ghost" data-act="close-drawer">Discard</button>' +
          '<button class="btn success" data-act="save-drawer">' + I('check') + 'Save Catering</button></div>' +
      '</aside>';
    document.body.appendChild(host);
    host._order = o;
    host._items = (o.items || []).map(function (it) { return Object.assign({}, it); });
    host._manualAmount = host._items.length ? '' : o.amount;
    host.querySelector('#fAmount').readOnly = host._items.length > 0;
    ['#fDate', '#fTime'].forEach(function (id) { host.querySelector(id).addEventListener('input', autoFillEst); });
    if (!o.estStart || !o.estEnd) autoFillEst();
    renderItems();
    host.querySelector('#fName').focus();
  }
  // EST. START / END are auto-filled from Forecast Settings: END = needed-by time - completion offset,
  // START = END - prep time. The manager can change them; the saved times decide prep date and ready-by daypart.
  function localInput(d) { return S.isoDate(d) + 'T' + S.pad(d.getHours()) + ':' + S.pad(d.getMinutes()); }
  function neededBy() { var d = document.getElementById('fDate').value, t = document.getElementById('fTime').value; return d && t ? d + 'T' + t : ''; }
  function autoFillEst() {
    var sg = S.suggestWindow(neededBy());
    if (!sg) return;
    document.getElementById('fStart').value = localInput(sg.start);
    document.getElementById('fEnd').value = localInput(sg.end);
  }
  // ---------- menu items picker ----------
  function drawerItems() { var h = document.getElementById('drawerHost'); return h ? h._items : null; }
  function renderResults(show) {
    var box = document.getElementById('miResults');
    if (!box) return;
    if (!show) { box.classList.remove('open'); return; }
    var q = document.getElementById('miQ').value, only = document.getElementById('miOnly').checked;
    var list = S.searchMenu(q, only, 8);
    var inOrder = {};
    drawerItems().forEach(function (it) { inOrder[it.posId] = it.qty; });
    box.innerHTML = list.length ? list.map(function (m) {
      return '<button type="button" class="mi-opt" data-act="mi-add" data-pos="' + esc(m.posId) + '">' +
        '<span class="nm">' + esc(m.name) + '<small>POS ' + esc(m.posId) + (inOrder[m.posId] ? ' · in order (' + inOrder[m.posId] + ')' : '') + '</small></span>' +
        '<span class="pr' + (m.priceCents ? '' : ' none') + '">' + (m.priceCents ? money(m.priceCents / 100) : 'No price') + '</span></button>';
    }).join('') : '<div class="mi-none">No menu item matches "' + esc(q) + '"' + (only ? ' in catering items. Untick "Catering items only" to search the full menu.' : '.') + '</div>';
    box.classList.add('open');
  }
  function renderItems() {
    var items = drawerItems(), tb = document.getElementById('miRows');
    tb.innerHTML = items.length ? items.map(function (it, i) {
      var cur = S.menuItem(it.posId);
      var changed = cur && cur.priceCents != null && cur.priceCents !== it.priceCents;
      return '<tr>' +
        '<td class="left"><div class="nm">' + esc(it.name) + '</div><small class="muted">POS ' + esc(it.posId) + '</small></td>' +
        '<td class="right">' + (it.priceCents ? money(it.priceCents / 100) : '<span class="warn" title="This item has no price in Zip Inventory › Menu">No price</span>') +
          (changed ? '<small class="warn" title="Price was taken when the item was added">now ' + money(cur.priceCents / 100) + '</small>' : '') + '</td>' +
        '<td><div class="stepper"><button type="button" data-act="mi-step" data-i="' + i + '" data-d="-1">−</button>' +
          '<input type="number" min="1" step="1" data-mi-qty="' + i + '" value="' + it.qty + '"><button type="button" data-act="mi-step" data-i="' + i + '" data-d="1">+</button></div></td>' +
        '<td class="right num" data-mi-line="' + i + '">' + money((it.priceCents || 0) * it.qty / 100) + '</td>' +
        '<td><button type="button" class="icon-btn del" title="Remove" data-act="mi-del" data-i="' + i + '">' + I('trash', 'sm') + '</button></td></tr>';
    }).join('') : '<tr><td colspan="5" class="mi-empty">No menu items yet. Search above to add trays to this catering - the amount is then calculated for you.</td></tr>';
    syncAmount();
  }
  function syncAmount() {
    var items = drawerItems(), total = S.itemsTotal(items);
    document.getElementById('miTotal').textContent = money(total);
    var amt = document.getElementById('fAmount'), auto = items.length > 0;
    var host = document.getElementById('drawerHost');
    if (!auto && amt.readOnly) amt.value = host._manualAmount;   // last item removed: back to the typed amount
    if (auto && !amt.readOnly) host._manualAmount = amt.value;   // first item added: remember what was typed
    amt.readOnly = auto;
    document.getElementById('amtGroup').classList.toggle('auto', auto);
    document.getElementById('amtAuto').style.display = auto ? '' : 'none';
    if (auto) amt.value = total.toFixed(2);
    items.forEach(function (it, i) {
      var c = document.querySelector('[data-mi-line="' + i + '"]');
      if (c) c.textContent = money((it.priceCents || 0) * it.qty / 100);
    });
  }
  function addItem(pos) {
    var m = S.menuItem(pos), items = drawerItems();
    if (!m) return;
    var ex = items.find(function (it) { return it.posId === m.posId; });
    if (ex) ex.qty += 1;
    else items.push({ posId: m.posId, name: m.name, priceCents: m.priceCents, qty: 1 });
    if (!m.priceCents) toast('"' + m.name + '" has no price in the menu - it adds $0.');
    var q = document.getElementById('miQ');
    q.value = ''; renderItems(); renderResults(false);
  }

  // Generic reminder after a catering order is saved: catering pulls on the same stock as daily sales.
  function onHandNote() {
    var n = document.createElement('div');
    n.id = 'ohNote'; n.className = 'oh-note';
    n.innerHTML = '<div class="box" role="dialog" aria-label="Check on hand"><div class="t">' + I('box', 'sm') + 'Check your On Hand</div>' +
      '<p>This catering order will use ingredients and prep items from your stock. Please check the <b>On Hand</b> of the items it uses - if it is not enough for daily sales <b>and</b> this catering, you may need to place an order.</p>' +
      '<div class="acts"><a class="btn ghost" href="#/ord/usage?cat=1" data-act="oh-note-x">' + I('analysis', 'sm') + 'View Usage &amp; Coverage</a><button class="btn primary" data-act="oh-note-x">OK</button></div></div>';
    document.body.appendChild(n);
  }
  function closeDrawer() { var h = document.getElementById('drawerHost'); if (h) h.remove(); }
  function saveDrawer() {
    var h = document.getElementById('drawerHost'), o = h._order;
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var errs = {};
    if (!v('fDate')) errs.eDate = 'Date is required.';
    if (!v('fTime')) errs.eTime = 'Enter the time the catering is needed by.';
    var when = v('fDate') && v('fTime') ? v('fDate') + 'T' + v('fTime') : '';
    if (!v('fName')) errs.eName = 'Name is required.';
    if (v('fEmail') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('fEmail'))) errs.eEmail = 'Enter a valid email.';
    if (v('fAmount') === '' || isNaN(+v('fAmount')) || +v('fAmount') < 0) errs.eAmount = 'Enter an amount.';
    if (!v('fStart')) errs.eStart = 'Enter when the kitchen starts this order.';
    if (!v('fEnd')) errs.eEnd = 'Enter when this order must be ready.';
    if (v('fStart') && v('fEnd') && v('fEnd') <= v('fStart')) errs.eEnd = 'End time must be after the start time.';
    else if (v('fEnd') && when && v('fEnd') > when) errs.eEnd = 'Must be ready before the needed-by time.';
    ['eDate', 'eTime', 'eName', 'eEmail', 'eAmount', 'eStart', 'eEnd'].forEach(function (k) { document.getElementById(k).textContent = errs[k] || ''; });
    if (errs.eStart || errs.eEnd) toast(!v('fStart') || !v('fEnd') ? 'Please enter EST. START TIME and EST. END TIME for this catering.' : errs.eEnd);
    if (Object.keys(errs).length) return;
    S.upsertOrder({ id: o.id, when: when, estStart: v('fStart'), estEnd: v('fEnd'), name: v('fName'), email: v('fEmail'), phone: v('fPhone'), amount: +v('fAmount'), notes: v('fNotes'),
      items: h._items.filter(function (it) { return it.qty > 0; }) });
    closeDrawer();
    toast(o.id ? 'Catering updated successfully.' : 'Catering sales created successfully.');
    onHandNote();
    render();
  }

  // ======================================================================
  // App Settings > Zip Forecasting > Forecast Settings (catering section only is live)
  // ======================================================================
  var timeOpts = (function () { var a = []; for (var m = 0; m <= 12 * 60; m += 15) a.push(S.pad(Math.floor(m / 60)) + ':' + S.pad(m % 60)); return a; })();
  function timeSelect(id, val) {
    return '<select class="select" id="' + id + '">' + timeOpts.map(function (t) { return '<option' + (t === val ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>';
  }
  function setRow(title, desc, ctl) {
    return '<div class="set-row"><div><div class="t">' + title + '</div><div class="d">' + desc + '</div></div><div class="ctl">' + ctl + '</div></div>';
  }
  function sw(id, on) { return '<button class="switch' + (on ? ' on' : '') + '" id="' + id + '" data-act="sw"><span class="lbl">' + (on ? 'YES' : 'NO') + '</span></button>'; }

  function renderSettings() {
    var st = S.settings(), cs = (S.raw.cateringSettings || {});
    var unsetNote = (!cs.prepTime || !cs.completionOffset)
      ? '<div class="note">Is customer ke production mein Preparation Time aur Completion Offset abhi set nahi hain. Prototype default 04:00 / 01:00 use kar raha hai.</div>'
      : '';
    return '<section class="card">' +
      '<div class="card-head"><h1 style="font-size:20px">Forecasts Settings</h1><span class="spacer"></span>' +
        '<button class="btn success" data-act="save-settings">' + I('save', 'sm') + 'Save</button></div>' +
      '<div class="card-body" style="padding-bottom:0">Setup your forecast matrix here as you want to see it on the schedule pad</div>' +
      '<div class="set-section"><h3>Configure the Forecast Algorithm</h3><div class="set-grid">' +
        setRow('Enable Advanced Forecast', 'Enable this for Advanced Forecast.', sw('swAdv', true)) +
        setRow('Enable Position Guide', 'By enabling this flag, your forecasted sales/transactions will be used to calculate forcasted hours for each position.', sw('swPg', true)) +
      '</div></div>' +
      '<div class="set-section"><h3>Configure Catering Options</h3><div class="set-grid">' +
        setRow('Enable Catering', 'Enable this to allow manual catering.', sw('swCat', st.cateringEnabled)) +
        setRow('Completion Time Offset', 'Set the time offset for catering orders by the time they should be completed..', timeSelect('selOffset', st.completionOffset)) +
        setRow('Preparation Time Duration', 'Set the preparation time duration for catering orders by the time it typically takes to prepare the order..', timeSelect('selPrep', st.prepTime)) +
      '</div></div>' +
      '<div class="note info"><b>New:</b> these two values <b>auto-fill</b> EST. START TIME and EST. END TIME in Add / Edit Catering (END = needed-by time − offset, START = END − prep time). The manager can change them on any order (kitchen may need 2 h or 6 h), and the Prep Sheet uses the saved times.</div>' + unsetNote +
    '</section>';
  }
  function saveSettings() {
    var st = Object.assign({}, S.settings());
    st.cateringEnabled = document.getElementById('swCat').classList.contains('on');
    st.prepTime = document.getElementById('selPrep').value;
    st.completionOffset = document.getElementById('selOffset').value;
    S.saveSettings(st);
    toast('Settings saved.');
  }

  // ======================================================================
  // Zip Prep & Pull > Prep Sheet
  // ======================================================================
  // inclCat: "Include Catering" toggle - on: catering needs are added into each daypart's quantities; off: separate Catering Prep card. Default ON
  var prep = { tab: 'daily', date: S.today(), view: 'day', catView: 'item', dp: null, inclCat: localStorage.getItem('pmix.inclCat2') !== '0', catOpen: true };

  function dayLabel(iso) {
    var d = new Date(iso + 'T00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase() + ' ' + fmtDate(iso).slice(0, 5);
  }
  // ---------- dayparts ----------
  // "7:00a" like the live Daypart screen
  function fmtMin(m) { var h = Math.floor(m / 60) % 24, mm = m % 60; return (h % 12 || 12) + ':' + S.pad(mm) + (h >= 12 ? 'p' : 'a'); }
  function dpRange(d) { return fmtMin(d.start) + ' – ' + fmtMin(d.end); }
  function dpByName(n) { return S.dayparts.find(function (d) { return d.name === n; }) || S.dayparts[0]; }
  // Daypart View shows the daypart running now (between dayparts: the next one) unless one was picked
  function activeDp() { return prep.dp && dpByName(prep.dp).name === prep.dp ? prep.dp : S.currentDaypart().name; }

  // Same column layout for the KPI row, the Catering table and the Daily Prep table, so each daypart card sits
  // right above its own Needs / On Hand / Prep Qty columns (as on the live sheet).
  function sheetCols(dv, n) {
    return '<colgroup><col style="width:' + (dv ? 16 : 13) + '%"><col style="width:' + (dv ? 14 : 10) + '%">' + new Array(n + 1).join('<col><col><col>') + '</colgroup>';
  }
  // Hover popup for a catering need: one block per order, each step on its own line.
  function catTip(bd, unit) {
    var tot = 0;
    var blocks = bd.map(function (b) {
      tot += +b.qty || 0;
      return '<div class="tip-ord"><div class="tip-h">' + esc(b.orderName) + '</div>' +
        '<div>' + esc(b.trays) + ' &times; ' + esc(b.item) + '</div>' +
        (b.via || []).map(function (v) { return '<div class="tip-via">&#8627; ' + esc(v) + '</div>'; }).join('') +
        (b.perTray != null ? '<div class="tip-via">&times; ' + esc(b.perTray) + ' per item</div>' : '') +
        '<div class="tip-q">= <b>' + qty(b.qty) + '</b> ' + esc(unit || '') + '</div></div>';
    }).join('');
    return '<div class="tip-t">Catering orders</div>' + blocks +
      (bd.length > 1 ? '<div class="tip-tot">Total <b>' + qty(tot) + '</b> ' + esc(unit || '') + '</div>' : '');
  }
  function sheetHead(dps, needsLabel) {
    return '<tr><th class="left">Prep Name</th><th class="left">Prep Unit</th>' + dps.map(function () {
      return '<th class="dp-first">' + needsLabel + '</th><th>On Hand</th><th>Prep Qty</th>'; }).join('') + '</tr>';
  }
  function cateringCard(cp, dv, cur) {
    var curDp = dpByName(cur);
    var sub = dv
      ? 'Catering that must be <b>ready by ' + esc(cur) + '</b> (' + dpRange(curDp) + ') on ' + fmtDate(cp.date)
      : 'Orders whose kitchen prep starts on ' + fmtDate(cp.date) + ', under the daypart each must be <b>ready by</b>';
    var head = '<div class="cat-head">' +
      '<span class="sec-ic blue">' + I('utensils') + '</span><div><div class="t">Catering Prep <span class="new-tag">NEW</span>' +
        (cp.orders.length ? ' <span class="cat-sum">' + money(cp.sales) + ' · ' + cp.orders.length + (cp.orders.length === 1 ? ' order' : ' orders') + '</span>' : '') + '</div>' +
      '<div class="muted">' + sub + ' · ready by = EST. END TIME saved on the catering order · prep from each menu item\'s recipe, nested prep included</div></div><span class="spacer"></span>' +
      (cp.orders.length ? '<div class="pill-toggle sm no-print"><button class="' + (prep.catView === 'item' ? 'on' : '') + '" data-act="catview" data-v="item">By Prep Item</button>' +
        '<button class="' + (prep.catView === 'order' ? 'on' : '') + '" data-act="catview" data-v="order">By Order</button></div>' : '') +
      '</div>';
    // which dayparts have catering on this date
    var strip = cp.allOrders.length ? '<div class="dp-strip no-print"><span class="muted">Ready by:</span>' + cp.byDp.map(function (d) {
      var on = dv && d.name === cur;
      return '<button class="dp-chip' + (d.count ? ' has' : '') + (on ? ' on' : '') + '" data-act="pick-dp" data-dp="' + esc(d.name) + '" title="Open the Daypart View for ' + esc(d.name) + '"><b>' + esc(d.name) + '</b><span>' + dpRange(d) + '</span>' +
        '<span class="n">' + (d.count ? d.count + (d.count === 1 ? ' order · ' : ' orders · ') + money(d.sales).replace('$ ', '$') : 'No catering') + '</span></button>';
    }).join('') + '</div>' : '';
    if (!cp.orders.length) {
      if (dv && cp.allOrders.length) {
        return '<div class="cat-card">' + head + strip + '<div class="cat-empty">No catering has to be ready by ' + esc(cur) + ' on this date. Pick another daypart above.</div></div>';
      }
      var next = S.upcomingCatering(S.addDays(prep.date, 1), 30).find(function (d) { return d.count; });
      return '<div class="cat-card">' + head + '<div class="cat-empty">No catering to prep on this date.' +
        (next ? ' Next: <a href="#" data-act="goto-day" data-date="' + next.date + '">' + dayLabel(next.date) + ' · ' + next.count + (next.count === 1 ? ' order' : ' orders') + '</a>' : '') + '</div></div>';
    }
    var notes = '';
    if (cp.noRecipe.length) {
      var names = {};
      cp.noRecipe.forEach(function (u) { names[u.item.name] = u.item.posId; });
      notes += '<div class="cat-note warn no-print"><b>' + Object.keys(names).length + ' menu item' + (Object.keys(names).length === 1 ? ' has' : 's have') + ' no recipe</b>, so their prep is not counted: ' +
        Object.keys(names).map(function (n) { return '<a class="lnk" href="#/inv/menu-item?id=' + encodeURIComponent(names[n]) + '&tab=recipe">' + esc(n) + '</a>'; }).join(', ') +
        '. Add the recipe in <b>Zip Inventory › Menu › Recipe</b> (click a name).</div>';
    }
    if (cp.orders.some(function (o) { return o.readyEarly; })) {
      notes += '<div class="cat-note warn no-print">An order must be ready before the first daypart (' + esc(S.dayparts[0].name) + ' starts ' + fmtMin(S.dayparts[0].start) + ') - it is shown under ' + esc(S.dayparts[0].name) + '; the kitchen may need to prep it the day before.</div>';
    }
    return '<div class="cat-card">' + head + strip + notes + (prep.catView === 'order' ? catByOrder(cp) : catByItem(cp, dv ? [dpByName(cur)] : S.dayparts, dv)) + '</div>';
  }
  function catByItem(cp, showDps, dv) {
    if (!cp.rows.length) return '<div class="cat-empty">None of the menu items on these orders has a recipe with prep items yet.</div>';
    // one row per prep item; the catering need sits in the daypart it must be ready by, "-" elsewhere
    var byPrep = {};
    cp.rows.forEach(function (r) {
      var x = byPrep[r.prepId] || (byPrep[r.prepId] = { name: r.name, unit: r.unit, station: r.station, cells: {}, bd: [] });
      x.cells[r.daypart] = r; x.bd = x.bd.concat(r.breakdown);
    });
    var groups = {};
    Object.keys(byPrep).forEach(function (k) { var r = byPrep[k], g = r.station || 'Catering Prep Items'; (groups[g] = groups[g] || []).push(r); });
    var cols = 2 + showDps.length * 3;
    var body = Object.keys(groups).sort(function (a, b) {
      var oa = S.stationOrder[a], ob = S.stationOrder[b];
      return (oa != null && ob != null) ? oa - ob : (a < b ? -1 : 1);
    }).map(function (g) {
      return '<tr class="group"><td colspan="' + cols + '">' + esc(g) + '</td></tr>' + groups[g].sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (x) {
        var parents = {};
        x.bd.forEach(function (b) { if (b.via.length) parents[b.via[b.via.length - 1]] = true; });
        var inside = Object.keys(parents), direct = x.bd.some(function (b) { return !b.via.length; });
        return '<tr><td class="left">' + esc(x.name) + (inside.length ? ' <span class="nest-tag" title="Made as part of another prep\'s recipe">NESTED</span><div class="nest-in">' + (direct ? 'direct + ' : '') + 'in ' + inside.map(esc).join(', ') + '</div>' : '') + '</td>' +
          '<td class="left">' + esc(x.unit) + '</td>' + showDps.map(function (d) {
            var r = x.cells[d.name];
            if (!r) return '<td class="num muted dp-first">-</td><td></td><td class="num muted">-</td>';
            var pq = Math.max(0, r.needs - (+r.onHand || 0));
            return '<td class="num dp-first has-cat" data-tip="' + esc(catTip(r.breakdown, x.unit || r.unit)) + '"><b>' + qty(r.needs) + '</b></td>' +
              '<td><input class="qty" type="number" step="0.01" min="0" data-oh="' + esc(r.key) + '" value="' + (+r.onHand || 0) + '"></td>' +
              '<td class="num" data-pq="' + esc(r.key) + '" data-needs="' + r.needs + '">' + qty(pq) + '</td>';
          }).join('') + '</tr>';
      }).join('');
    }).join('');
    return '<table class="table prep dpt cat">' + sheetCols(dv, showDps.length) + '<thead>' + sheetHead(showDps, dv ? 'Catering Needs' : 'Needs') + '</thead><tbody>' + body + '</tbody></table>' +
      '<div class="cat-foot muted">Hover a Catering Needs value to see which orders it is for, or switch to <b>By Order</b>.</div>';
  }
  function catByOrder(cp) {
    return cp.orders.map(function (o) {
      var w = S.estWindow(o), when = new Date(o.when), d = dpByName(o.readyDp);
      var nPrep = 0;
      var lines = (o.items || []).map(function (it) {
        var rec = S.menuRecipe(it.posId);
        var item = '<div class="oi-name">' + esc(it.name) + '</div><span class="oi-qty">Qty ' + it.qty + '</span>';
        if (!rec || !rec.length) {
          return '<tr class="oi-first"><td class="left oi">' + item + '</td><td class="left warn" colspan="4">No recipe - <a href="#/inv/menu-item?id=' + encodeURIComponent(it.posId) + '&tab=recipe">add it in Zip Inventory › Menu › Recipe</a></td></tr>';
        }
        nPrep += rec.length;
        return rec.map(function (l, i) {
          var calc = l.level === 1 ? it.qty + ' × ' + qty(l.qty) + ' per item' : 'in ' + l.via[l.via.length - 1];
          return '<tr class="' + (i === 0 ? 'oi-first' : '') + (l.level > 1 ? ' nested' : '') + '">' +
            (i === 0 ? '<td class="left oi" rowspan="' + rec.length + '">' + item + '</td>' : '') +
            '<td class="left pn" style="padding-left:' + (10 + (l.level - 1) * 18) + 'px">' + (l.level > 1 ? '<span class="arr">↳</span>' : '') + esc(l.name) +
              (l.level > 1 ? ' <span class="nest-tag">NESTED</span>' : '') + '</td>' +
            '<td class="left">' + esc(l.unit) + '</td>' +
            '<td class="num"><b>' + qty(l.qty * it.qty) + '</b></td>' +
            '<td class="left calc">' + esc(calc) + '</td></tr>';
        }).join('');
      }).join('');
      return '<div class="ord-block"><div class="ord-head"><b>' + esc(o.name) + '</b>' +
        '<span>' + I('clock', 'sm') + 'Event ' + fmtDate(o.when.slice(0, 10)) + ' ' + fmtTime(when) + '</span>' +
        '<span class="win">Prep ' + fmtTime(w.start) + ' – ' + fmtTime(w.end) + '</span>' +
        '<span class="ready">' + I('sun', 'sm') + 'Ready by <b>' + esc(d.name) + '</b> (' + dpRange(d) + ')</span><span class="spacer"></span><b>' + money(o.amount) + '</b>' +
        '<a class="icon-btn edit no-print" title="Open in Catering Sales" href="?open=' + esc(o.id) + '#/forecast/catering">' + I('pencil', 'sm') + '</a></div>' +
        (lines ? '<table class="table ord"><colgroup><col style="width:24%"><col style="width:30%"><col style="width:13%"><col style="width:11%"><col></colgroup>' +
          '<thead><tr><th class="left">Menu Item</th><th class="left">Prep Name</th><th class="left">Prep Unit</th><th class="num">Prep Qty</th><th class="left">How it\'s calculated</th></tr></thead><tbody>' + lines + '</tbody></table>' +
          '<div class="ord-foot">' + (o.items || []).length + ' menu item' + ((o.items || []).length === 1 ? '' : 's') + ' · ' + nPrep + ' prep lines · nested prep is made as part of the prep above it</div>'
               : '<div class="cat-empty">This order has no menu items - only an amount.</div>') + '</div>';
    }).join('');
  }

  function renderPrepSheet() {
    var dv = prep.view === 'daypart', cur = activeDp(), now = S.currentDaypart().name;
    var showDps = dv ? [dpByName(cur)] : S.dayparts;
    var sheet = S.prepSheet(prep.date);
    var cp = S.cateringPrep(prep.date, dv ? cur : null);
    var cpAll = dv ? S.cateringPrep(prep.date) : cp;
    var isCat = prep.tab === 'catering';
    var inc = !isCat && prep.inclCat;

    // one row per prep item, one cell group per daypart (as the live sheet: "-" where a prep is not in that daypart)
    var byPrep = {};
    sheet.items.forEach(function (it) {
      var r = byPrep[it.prepId] || (byPrep[it.prepId] = { name: it.name, unit: it.unit, station: it.station, cells: {} });
      r.cells[it.daypart] = Object.assign({ cat: 0, catBd: [] }, it);
    });
    // Include Catering ON: add each catering need into the daypart it must be ready by (same row, same cell)
    if (inc) {
      cp.rows.forEach(function (c) {
        var r = byPrep[c.prepId];
        if (!r) {
          var meta = S.prep(c.prepId) || {};
          r = byPrep[c.prepId] = { name: c.name, unit: c.unit || meta.unit || '', station: meta.station || c.station || null, cells: {} };
        }
        var cell = r.cells[c.daypart];
        if (!cell) {
          var k = prep.date + '|' + c.daypart + '|' + c.prepId;
          cell = r.cells[c.daypart] = { key: k, needs: 0, onHand: S.onHandOf(k), cat: 0, catBd: [] };
        }
        cell.cat = Math.round((cell.cat + c.needs) * 100) / 100;
        cell.catBd = cell.catBd.concat(c.breakdown);
        r.hasCat = true;
      });
    }
    var groups = {};
    Object.keys(byPrep).forEach(function (k) { var r = byPrep[k], g = r.station || 'All Prep Items'; (groups[g] = groups[g] || []).push(r); });
    var names = Object.keys(groups).sort(function (a, b) {
      var oa = S.stationOrder[a], ob = S.stationOrder[b];
      if (oa != null && ob != null) return oa - ob;
      return a < b ? -1 : 1;
    });
    var cols = 2 + showDps.length * 3;
    function cells(it, unit) {
      if (!it) return '<td class="num muted">-</td><td></td><td class="num muted">-</td>';
      var total = Math.round(((+it.needs || 0) + (it.cat || 0)) * 100) / 100;
      var pq = Math.max(0, total - (+it.onHand || 0));
      var catNote = it.cat ? '<div class="cat-in" data-tip="' + esc(catTip(it.catBd, unit)) + '">' +
        'incl. <b>' + qty(it.cat) + '</b> catering</div>' : '';
      return '<td class="num' + (it.cat ? ' has-cat' : '') + '">' + qty(total) + catNote + '</td>' +
        '<td><input class="qty" type="number" step="0.01" min="0" data-oh="' + esc(it.key) + '" value="' + (+it.onHand || 0) + '"></td>' +
        '<td class="num" data-pq="' + esc(it.key) + '" data-needs="' + total + '">' + qty(pq) + '</td>';
    }
    var body = names.map(function (g) {
      return '<tr class="group"><td colspan="' + cols + '">' + esc(g) + '</td></tr>' +
        groups[g].sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (r) {
          return '<tr' + (r.hasCat ? ' class="row-cat"' : '') + '><td class="left">' + esc(r.name) + (r.hasCat ? ' <span class="cat-dot" title="Includes catering">' + I('utensils', 'sm') + '</span>' : '') + '</td><td class="left">' + esc(r.unit) + '</td>' +
            showDps.map(function (d) { return cells(r.cells[d.name], r.unit); }).join('') + '</tr>';
        }).join('');
    }).join('');
    var head = sheetHead(showDps, 'Needs' + (inc ? ' <span class="th-sub">incl. catering</span>' : ''));
    var colg = sheetCols(dv, showDps.length);

    var missingNote = S.missing.indexOf('prepItems') >= 0
      ? '<div class="dev-note no-print">Prep stations aur units 04_prep_items.csv se aayenge — woh export abhi recipes wala data hai, isliye items "All Prep Items" mein hain.</div>' : '';
    var dpPick = dv ? '<label class="dp-pick no-print">' + I('sun', 'sm') + '<select id="dpSel">' + S.dayparts.map(function (d) {
      return '<option value="' + esc(d.name) + '"' + (d.name === cur ? ' selected' : '') + '>' + esc(d.name) + ' · ' + dpRange(d) + (d.name === now ? '  (now)' : '') + '</option>'; }).join('') + '</select></label>' : '';
    var catSw = '<label class="incl-cat no-print" title="On: catering needs are added into each daypart\'s Needs. Off: catering is shown in its own section.">' +
      '<span>Include Catering</span><button type="button" role="switch" aria-checked="' + inc + '" class="inc-sw' + (inc ? ' on' : '') + '" data-act="incl-cat"><span class="lbl">' + (inc ? 'ON' : 'OFF') + '</span></button></label>';

    // Include Catering ON: one summary line instead of the Catering Prep card
    var incSummary = '';
    if (inc) {
      var warn = cp.noRecipe.length ? ' <span class="warn-t">· ' + cp.noRecipe.length + ' menu item(s) without recipe not counted: ' + cp.noRecipe.map(function (u) {
        return '<a class="lnk" href="#/inv/menu-item?id=' + encodeURIComponent(u.item.posId) + '&tab=recipe">' + esc(u.item.name) + '</a>'; }).join(', ') + '</span>' : '';
      incSummary = '<div class="inc-sum">' + I('utensils', 'sm') + (cp.orders.length
        ? '<span><b>Catering included</b> in the quantities below: ' + cp.orders.map(function (o) { return '<span class="ord-chip">' + esc(o.name) + ' · ready by ' + esc(o.readyDp) + '</span>'; }).join('') + ' <b>' + money(cp.sales) + '</b>' + warn + '</span>'
        : '<span><b>Catering included</b> · no catering to prep' + (dv ? ' for ' + esc(cur) : '') + ' on this date.</span>') + '</div>';
    }
    function catOf(d) { var x = cpAll.byDp.find(function (b) { return b.name === d.name; }); return x && x.count ? '<div class="kpi-cat">+ ' + money(x.sales) + ' catering · ' + x.count + (x.count === 1 ? ' order' : ' orders') + '</div>' : ''; }

    var nCat = S.cateringPrep(prep.date).allOrders.length;
    var tabs = '<div class="dt-tabs prep-tabs no-print">' +
      '<button class="dt-tab' + (!isCat ? ' on' : '') + '" data-act="prep-tab" data-v="daily">' + I('sheet', 'sm') + 'Daily Prep</button>' +
      '<button class="dt-tab' + (isCat ? ' on' : '') + '" data-act="prep-tab" data-v="catering">' + I('utensils', 'sm') + 'Catering Prep' + (nCat ? ' <span class="tab-n">' + nCat + '</span>' : '') + ' <span class="new-tag">NEW</span></button></div>';
    return '<section class="card">' + tabs + '<div class="toolbar no-print">' +
        '<div class="date-nav"><button data-act="day" data-d="-1">' + I('chevLeft', 'sm') + '</button>' +
          '<input type="date" id="prepDate" value="' + prep.date + '"><button data-act="day" data-d="1">' + I('chevRight', 'sm') + '</button></div>' +
        '<span class="spacer"></span>' + (isCat ? '' : catSw) + dpPick +
        '<div class="pill-toggle"><button class="' + (!dv ? 'on' : '') + '" data-act="view" data-v="day">Day View</button>' +
          '<button class="' + (dv ? 'on' : '') + '" data-act="view" data-v="daypart">Daypart View</button></div>' +
        '<button class="btn success" data-act="recal">Recal Sheet</button>' +
        '<button class="btn ghost" data-act="print">' + I('print', 'sm') + 'Print ' + I('chevDown', 'sm') + '</button>' +
      '</div>' +
      '<div style="padding:0 14px">' +
        '<table class="kpi-tbl">' + colg + '<tr><td colspan="2"><div class="kpi teal"><span class="ic">' + I('percent') + '</span><div><div class="v">' + money(sheet.dayFctSales) + '</div><div class="l">FORECASTED SALES</div></div></div></td>' +
          showDps.map(function (d) {
            return '<td colspan="3"><div class="kpi purple"><span class="ic">' + I('sun') + '</span><div><div class="v">' + money(sheet.dpSales[d.name] || 0) + '</div><div class="l">' + esc(d.name) +
              ' <span class="dp-r">' + dpRange(d) + '</span>' + (dv && d.name === now ? ' · current daypart' : '') + '</div>' + catOf(d) + '</div></div></td>';
          }).join('') +
        '</tr></table>' +
        (isCat ? cateringCard(cp, dv, cur) :
          (inc ? incSummary : '') +
          '<div class="sheet-title">' + I('sheet', 'sm') + 'Daily Prep <span class="muted">· from the sales forecast' + (inc ? ' + catering' : '') + (dv ? ' · ' + esc(cur) + ' only' : ' · by daypart') + '</span></div>' +
          '<table class="table prep dpt">' + colg + '<thead>' + head + '</thead>' +
          '<tbody>' + (body || '<tr><td colspan="' + cols + '" class="empty">No prep items for this date.</td></tr>') + '</tbody></table>' +
          missingNote) +
      '</div><div style="height:14px"></div></section>';
  }

  // ======================================================================
  // Zip Prep & Pull > Dashboard
  // ======================================================================
  var dash = { date: S.today(), cmp: 'current', openH: null, openC: null };
  var BAR = ['#22c55e', '#f97316', '#2563eb', '#eab308', '#ef4444', '#8b5cf6'];

  // sample "actual sales": only for time that has passed (past dates, or today up to now)
  function actualFactor(iso) { var d = new Date(iso + 'T00:00'); return 0.9 + ((d.getDate() * 7 + d.getMonth()) % 17) / 100; }
  function compGraph(date) {
    var sheet = S.prepSheet(date), dps = S.dayparts, x0 = dps[0].start, x1 = dps[dps.length - 1].end;
    var W = 860, H = 300, L = 58, R = 16, T = 14, B = 52;
    var isPast = date < S.today(), isToday = date === S.today(), nowM = S.siteNowMin();
    // cumulative forecast: sales accrue evenly inside each daypart, flat between dayparts
    var pts = [[x0, 0]], cum = 0;
    dps.forEach(function (d) { pts.push([d.start, cum]); cum += sheet.dpSales[d.name] || 0; pts.push([d.end, cum]); });
    var total = cum, f = actualFactor(date);
    var maxY = Math.max(500, Math.ceil(total * 1.1 / 500) * 500);
    function X(m) { return L + (m - x0) / (x1 - x0) * (W - L - R); }
    function Y(v) { return T + (1 - v / maxY) * (H - T - B); }
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
    var area = line + ' L' + X(x1) + ' ' + Y(0) + ' L' + X(x0) + ' ' + Y(0) + ' Z';
    var act = '';
    if (isPast || isToday) {
      var until = isPast ? x1 : Math.min(x1, nowM);
      var ap = pts.filter(function (p) { return p[0] <= until; }).map(function (p) { return [p[0], p[1] * f]; });
      if (isToday && until > x0) { var c = 0; dps.forEach(function (d) { if (until >= d.end) c += sheet.dpSales[d.name] || 0; else if (until > d.start) c += (sheet.dpSales[d.name] || 0) * (until - d.start) / (d.end - d.start); }); ap.push([until, c * f]); }
      act = ap.length > 1 ? '<path d="' + ap.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ') + '" fill="none" stroke="#3b82f6" stroke-width="2.2"/>' : '';
    }
    var grid = '', yl = '';
    for (var v = 0; v <= maxY; v += maxY / 4) { grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e5e7eb"/>'; yl += '<text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + Math.round(v).toLocaleString() + '</text>'; }
    var xl = '';
    for (var m = x0; m <= x1; m += 180) xl += '<text x="' + X(m) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + fmtMin(m) + '</text>';
    // catering: a marker at each order's ready-by time (EST. END) on this prep date
    var cat = S.cateringPrep(date).orders.map(function (o) {
      var w = S.estWindow(o); if (!w) return '';
      var m = Math.max(x0, Math.min(x1, w.end.getHours() * 60 + w.end.getMinutes()));
      return '<g class="cat-mark"><line x1="' + X(m) + '" x2="' + X(m) + '" y1="' + T + '" y2="' + Y(0) + '" stroke="#005bc4" stroke-dasharray="4 4"/>' +
        '<circle cx="' + X(m) + '" cy="' + (T + 6) + '" r="5" fill="#005bc4"><title>' + esc(o.name) + ' - ready by ' + fmtTime(w.end) + ' (' + money(o.amount) + ')</title></circle></g>';
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Cumulative forecasted and actual sales through the day">' + grid +
      '<path d="' + area + '" fill="#86efac" fill-opacity=".6"/><path d="' + line + '" fill="none" stroke="#60a5fa" stroke-width="1.6"/>' + act + cat +
      '<g class="ax">' + yl + xl + '</g><text class="ax-t" transform="translate(16 ' + ((H - B) / 2 + T) + ') rotate(-90)" text-anchor="middle">Sales ($)</text></svg>' +
      '<div class="legend"><span><i style="background:#86efac"></i>Forecasted Sales</span><span><i style="background:#3b82f6"></i>Actual Sales</span><span><i class="dash"></i>Catering ready by <span class="new-tag">NEW</span></span></div>';
  }
  function accordion(kind, title, list, openName, rowsFn, headExtra) {
    return list.map(function (d) {
      var open = d.name === openName;
      return '<div class="acc' + (open ? ' open' : '') + '"><button class="acc-h" data-act="acc" data-k="' + kind + '" data-dp="' + esc(d.name) + '"><b>' + esc(d.name) + '</b>' + (headExtra ? headExtra(d) : '') +
        '<span class="spacer"></span><span class="acc-c">' + I(open ? 'chevDown' : 'chevRight', 'sm') + '</span></button>' + (open ? '<div class="acc-b">' + rowsFn(d) + '</div>' : '') + '</div>';
    }).join('');
  }
  function renderDashboard() {
    var date = dash.cmp === 'previous' ? S.addDays(dash.date, -7) : dash.date;
    var sheet = S.prepSheet(date), cp = S.cateringPrep(date), dps = S.dayparts;
    var nowDp = S.currentDaypart().name;
    // Historical Daypart Needs: the upcoming (current) daypart open by default
    var openH = dash.openH || (date === S.today() ? nowDp : dps[0].name);
    var hist = accordion('h', 'Historical', dps, openH, function (d) {
      var items = sheet.items.filter(function (it) { return it.daypart === d.name; });
      return items.length ? items.map(function (it, i) {
        var pq = Math.max(0, it.needs - (+it.onHand || 0));
        return '<div class="nrow"><i style="background:' + BAR[i % BAR.length] + '"></i><span>' + esc(it.name) + '</span><span>' + esc(it.unit) + '</span><span>' + qty(it.needs) + '</span><span>' + qty(pq) + '</span><span><em class="todo">' + (pq ? 'To Do' : 'Done') + '</em></span></div>';
      }).join('') : '<div class="muted nrow-empty">No prep items in this daypart.</div>';
    });
    // Catering Daypart Needs: catering prep grouped by the daypart it must be ready by
    var withCat = cp.byDp.filter(function (b) { return b.count; });
    var nextCat = withCat.find(function (b) { return date !== S.today() || b.end >= S.dayparts.find(function (x) { return x.name === nowDp; }).start; }) || withCat[0];
    var openC = dash.openC || (nextCat && nextCat.name);
    var catBody = withCat.length ? accordion('c', 'Catering', withCat, openC, function (d) {
      var rows = cp.rows.filter(function (r) { return r.daypart === d.name; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
      var ords = cp.orders.filter(function (o) { return o.readyDp === d.name; });
      return '<div class="acc-ords">' + ords.map(function (o) { var w = S.estWindow(o); return '<span class="ord-chip">' + esc(o.name) + ' · ready by ' + fmtTime(w.end) + ' · ' + money(o.amount) + '</span>'; }).join('') + '</div>' +
        (rows.length ? rows.map(function (r, i) {
          var pq = Math.max(0, r.needs - (+r.onHand || 0));
          return '<div class="nrow"><i style="background:' + BAR[i % BAR.length] + '"></i><span>' + esc(r.name) + (r.nested ? ' <span class="nest-tag">NESTED</span>' : '') + '</span><span>' + esc(r.unit) + '</span><span>' + qty(r.needs) + '</span><span>' + qty(pq) + '</span><span><em class="todo">' + (pq ? 'To Do' : 'Done') + '</em></span></div>';
        }).join('') : '<div class="muted nrow-empty">These menu items have no recipe yet - nothing to prep.</div>') +
        '<a class="acc-link" href="?day=' + Math.round((new Date(date + 'T00:00') - new Date(S.today() + 'T00:00')) / 864e5) + '&view=daypart&dp=' + encodeURIComponent(d.name) + '#/prep/sheet">Open on the Prep Sheet ›</a>';
    }, function (d) { return '<span class="acc-x">' + dpRange(d) + ' · ' + d.count + (d.count === 1 ? ' order' : ' orders') + ' · ' + money(d.sales) + '</span>'; }) : (function () {
      var next = S.upcomingCatering(S.addDays(date, 1), 30).find(function (d) { return d.count; });
      return '<div class="cat-empty">No catering to prep on ' + fmtDate(date) + '.' + (next ? ' Next: <a href="#" data-act="dash-day" data-date="' + next.date + '">' + fmtDate(next.date) + ' · ' + next.count + (next.count === 1 ? ' order' : ' orders') + '</a>' : '') + '</div>';
    })();
    var nhead = '<div class="nhead"><span></span><span>Prep Name</span><span>Unit</span><span>Avg. Needs</span><span>Prep Qty.</span><span>Status</span></div>';
    var chead = '<div class="nhead"><span></span><span>Prep Name</span><span>Unit</span><span>Catering Needs</span><span>Prep Qty.</span><span>Status</span></div>';

    // Daypart Summary (+ catering columns)
    var f = actualFactor(date), cumF = 0, cumA = 0, past = date < S.today();
    var sum = dps.map(function (d) {
      var fc = sheet.dpSales[d.name] || 0, ac = past ? fc * f : 0, c = cp.byDp.find(function (b) { return b.name === d.name; });
      cumF += fc; cumA += ac;
      return '<tr><td class="left"><span class="dp-bar"></span>' + esc(d.name) + '</td><td class="left"><span class="clk">' + I('clock', 'sm') + '</span>' + dpRange(d) + '</td>' +
        '<td>' + qty(fc) + '</td><td>' + qty(ac) + '</td><td>' + qty(past ? ac - fc : 0) + '</td><td>' + qty(cumF) + '</td><td>' + qty(cumA) + '</td>' +
        '<td class="cat-col">' + (c && c.count ? '<b>' + qty(c.sales) + '</b>' : '0.00') + '</td><td class="cat-col">' + (c && c.count ? c.count : '-') + '</td>' +
        '<td><span class="act-g">' + I('analysis', 'sm') + '</span><a class="act-b" title="Open on the Prep Sheet" href="?day=' + Math.round((new Date(date + 'T00:00') - new Date(S.today() + 'T00:00')) / 864e5) + '&view=daypart&dp=' + encodeURIComponent(d.name) + '#/prep/sheet">' + I('chevRight', 'sm') + '</a></td></tr>';
    }).join('');

    return '<div class="dash">' +
      '<section class="card dash-top"><div class="date-nav"><button data-act="dash-d" data-d="-1">' + I('chevLeft', 'sm') + '</button>' +
        '<input type="date" id="dashDate" value="' + dash.date + '"><button data-act="dash-d" data-d="1">' + I('chevRight', 'sm') + '</button></div></section>' +
      '<div class="dash-grid">' +
        '<section class="card"><div class="card-head"><h2>Comparison Graph</h2><span class="spacer"></span><div class="seg3">' +
          ['current', 'previous', 'wtd'].map(function (k) { return '<button class="' + (dash.cmp === k ? 'on' : '') + '" data-act="dash-cmp" data-k="' + k + '">' + { current: 'Current', previous: 'Previous', wtd: 'WTD' }[k] + '</button>'; }).join('') + '</div></div>' +
          '<div class="chart-wrap">' + compGraph(date) + '</div></section>' +
        '<div class="dash-right">' +
          '<section class="card"><div class="card-head"><h2>Historical Daypart Needs</h2></div>' + nhead + '<div class="acc-list">' + hist + '</div></section>' +
          '<section class="card cat-needs"><div class="card-head"><h2>' + I('utensils', 'sm') + ' Catering Daypart Needs <span class="new-tag">NEW</span></h2><span class="spacer"></span>' +
            (cp.orders.length ? '<span class="cat-sum">' + money(cp.sales) + ' · ' + cp.orders.length + (cp.orders.length === 1 ? ' order' : ' orders') + '</span>' : '') + '</div>' +
            (withCat.length ? chead : '') + '<div class="acc-list">' + catBody + '</div></section>' +
        '</div>' +
      '</div>' +
      '<section class="card"><div class="card-head"><h2>Daypart Summary</h2></div><div style="padding:0 10px 10px"><table class="table dsum"><thead><tr><th class="left">Daypart Name</th><th class="left">Daypart Duration</th><th>Forecasted Sales ($)</th><th>Actual Sales ($)</th><th>Variance ($)</th><th>Cumulative Forecast ($)</th><th>Cumulative Actual ($)</th>' +
        '<th class="cat-col">Catering ($) <span class="new-tag">NEW</span></th><th class="cat-col">Catering Orders</th><th>Actions</th></tr></thead><tbody>' + sum + '</tbody></table></div></section>' +
    '</div>';
  }

  // ---------- render + events ----------
  function render() {
    var r = currentRoute();
    $app.innerHTML = shell(r, ROUTES[r].render());
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    var menu = document.getElementById('appMenu');
    if (!e.target.closest('.mi-pick')) renderResults(false);
    if (!e.target.closest('.rc-pick')) EXT.closePick();
    if (menu && !e.target.closest('#appMenu')) menu.classList.remove('open');
    if (!el) return;
    var act = el.getAttribute('data-act');
    switch (act) {
      case 'toggle-apps': menu.classList.toggle('open'); break;
      case 'mode': if (el.dataset.m !== S.mode) S.setMode(el.dataset.m); break;
      case 'reset-demo': e.preventDefault(); S.reset(); ORD.reset(); toast('Demo data reset.'); render(); break;
      case 'na': e.preventDefault(); notInPrototype(); break;
      case 'add': openDrawer(null); break;
      case 'edit': openDrawer(S.orders().find(function (o) { return o.id === el.dataset.id; })); break;
      case 'del':
        if (confirm('Delete this catering sale?')) { S.deleteOrder(el.dataset.id); toast('Catering Sales deleted successfully.'); render(); }
        break;
      case 'close-drawer': closeDrawer(); break;
      case 'save-drawer': saveDrawer(); break;
      case 'mi-add': addItem(el.dataset.pos); break;
      case 'goto-day': e.preventDefault(); prep.date = el.dataset.date; render(); break;
      case 'catview': prep.catView = el.dataset.v; render(); break;
      case 'dash-d': dash.date = S.addDays(dash.date, +el.dataset.d); dash.openH = dash.openC = null; render(); break;
      case 'dash-day': e.preventDefault(); dash.date = el.dataset.date; dash.cmp = 'current'; dash.openH = dash.openC = null; render(); break;
      case 'dash-cmp': if (el.dataset.k === 'wtd') { toast('WTD is not in the prototype.'); break; } dash.cmp = el.dataset.k; render(); break;
      case 'acc': var key = el.dataset.k === 'h' ? 'openH' : 'openC'; dash[key] = el.parentNode.classList.contains('open') ? '__none' : el.dataset.dp; render(); break;
      case 'incl-cat': prep.inclCat = !prep.inclCat; localStorage.setItem('pmix.inclCat2', prep.inclCat ? '1' : '0'); render(); break;
      case 'prep-tab': prep.tab = el.dataset.v; render(); break;
      case 'oh-note-x': var ohn = document.getElementById('ohNote'); if (ohn) ohn.remove(); break;
      case 'mi-del': drawerItems().splice(+el.dataset.i, 1); renderItems(); break;
      case 'mi-step':
        var it = drawerItems()[+el.dataset.i];
        it.qty = Math.max(1, it.qty + (+el.dataset.d));
        document.querySelector('[data-mi-qty="' + el.dataset.i + '"]').value = it.qty;
        syncAmount(); break;
      case 'go':
        cat.from = document.getElementById('catFrom').value || cat.from;
        cat.to = document.getElementById('catTo').value || cat.to;
        cat.page = 1; render(); break;
      case 'pg': cat.page = +el.dataset.p; render(); break;
      case 'sw': el.classList.toggle('on'); el.querySelector('.lbl').textContent = el.classList.contains('on') ? 'YES' : 'NO'; break;
      case 'save-settings': saveSettings(); break;
      case 'day': prep.date = S.addDays(prep.date, +el.dataset.d); render(); break;
      case 'view': prep.view = el.dataset.v; prep.dp = null; render(); break;
      case 'pick-dp': prep.view = 'daypart'; prep.dp = el.dataset.dp; render(); break;
      case 'recal': toast('Sheet recalculated.'); render(); break;
      case 'print': window.print(); break;
      default: if (!ORD.click(act, el, e)) EXT.click(act, el, e);
    }
  });
  document.addEventListener('focusin', function (e) { if (e.target.id === 'miQ') renderResults(true); });
  document.addEventListener('input', function (e) {
    if (ORD.input(e) || EXT.input(e)) return;
    if (e.target.id === 'miQ') { renderResults(true); return; }
    var mq = e.target.getAttribute && e.target.getAttribute('data-mi-qty');
    if (mq != null) {
      var n = Math.max(0, Math.floor(+e.target.value || 0));
      drawerItems()[+mq].qty = n; syncAmount(); return;
    }
    if (e.target.id === 'catQ') {
      cat.q = e.target.value; cat.page = 1;
      var pos = e.target.selectionStart; render();
      var q = document.getElementById('catQ'); q.focus(); q.setSelectionRange(pos, pos);
    }
    var oh = e.target.getAttribute && e.target.getAttribute('data-oh');
    if (oh != null) {
      S.setOnHand(oh, +e.target.value || 0);
      var cell = document.querySelector('[data-pq="' + CSS.escape(oh) + '"]');
      if (cell) cell.textContent = qty(Math.max(0, +cell.dataset.needs - (+e.target.value || 0)));
    }
  });
  document.addEventListener('change', function (e) {
    if (ORD.change(e) || EXT.change(e)) return;
    if (e.target.id === 'miOnly') { renderResults(true); return; }
    var mq = e.target.getAttribute && e.target.getAttribute('data-mi-qty');
    if (mq != null && !(+e.target.value >= 1)) { drawerItems()[+mq].qty = 1; e.target.value = 1; syncAmount(); return; }
    if (e.target.id === 'prepDate' && e.target.value) { prep.date = e.target.value; render(); }
    if (e.target.id === 'dpSel') { prep.dp = e.target.value; render(); }
    if (e.target.id === 'dashDate' && e.target.value) { dash.date = e.target.value; dash.openH = dash.openC = null; render(); }
  });
  document.addEventListener('keydown', function (e) {
    if (EXT.keydown(e)) return;
    if (e.key === 'Escape') {
      var r = document.getElementById('miResults');
      if (r && r.classList.contains('open')) { renderResults(false); return; }
      closeDrawer();
    }
    if (e.key === 'Enter' && e.target.id === 'miQ') {   // Enter adds the first match
      e.preventDefault();
      var first = document.querySelector('#miResults .mi-opt');
      if (first) addItem(first.dataset.pos);
    }
  });
  // Floating tooltip for [data-tip] (formatted HTML, kept inside the viewport)
  var tipBox = document.createElement('div'); tipBox.className = 'tipbox'; document.body.appendChild(tipBox);
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tipBox.style.display = 'none'; return; }
    tipBox.innerHTML = t.getAttribute('data-tip'); tipBox.style.display = 'block';
    var rc = t.getBoundingClientRect(), w = tipBox.offsetWidth, h = tipBox.offsetHeight;
    var left = Math.min(Math.max(8, rc.left + rc.width / 2 - w / 2), window.innerWidth - w - 8);
    var top = rc.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, rc.top - h - 6);
    tipBox.style.left = left + 'px'; tipBox.style.top = top + 'px';
  });
  window.addEventListener('scroll', function () { tipBox.style.display = 'none'; }, true);
  window.addEventListener('hashchange', render);
  render();
  // Demo links on #/forecast/catering:
  //   ?open=add        opens the Add drawer       ?open=c2   opens order c2 for edit
  //   &mi=lasagna      also types "lasagna" into the menu item search
  var qs = new URLSearchParams(location.search);
  // ?day=2 opens the Prep Sheet two days ahead; &cat=order shows the By Order view
  if (qs.get('day') && currentRoute() === 'prep/sheet') { prep.date = S.addDays(S.today(), +qs.get('day') || 0); if (qs.get('cat')) { prep.catView = qs.get('cat'); prep.tab = 'catering'; } if (qs.get('tab')) prep.tab = qs.get('tab'); if (qs.get('view')) prep.view = qs.get('view'); if (qs.get('incl')) prep.inclCat = qs.get('incl') === '1'; if (qs.get('dp')) prep.dp = qs.get('dp'); render(); }
  if (qs.get('day') && currentRoute() === 'prep/dashboard') { dash.date = S.addDays(S.today(), +qs.get('day') || 0); render(); }
  if (qs.get('open') && currentRoute() === 'forecast/catering') {
    var oid = qs.get('open');
    openDrawer(oid === 'add' ? null : S.orders().find(function (o) { return o.id === oid; }) || null);
    if (qs.get('mi') != null) { var mq = document.getElementById('miQ'); mq.value = qs.get('mi'); mq.focus(); renderResults(true); }
  }
})();
