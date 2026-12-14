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
        { label: 'Dashboard', icon: 'home' },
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
    'forecast/settings': { app: 'forecast', render: renderSettings, settings: true },
    'prep/sheet': { app: 'prep', render: renderPrepSheet },
    'prep/settings': { app: 'prep', render: renderPrepSettings, settings: true, crumb: [['Zip Prep & Pull']] },
    'prep/mapping': { app: 'prep', render: renderMapping, settings: true, crumb: [['Zip Prep & Pull', 'prep/settings'], ['Catering Prep Mapping']] }
  };

  function currentRoute() {
    var r = location.hash.replace(/^#\/?/, '');
    return ROUTES[r] ? r : 'forecast/catering';
  }

  // ---------- shell ----------
  function shell(route, inner) {
    var def = ROUTES[route], app = APPS[def.app];
    document.body.className = 'app-' + def.app;
    var now = new Date();
    var top =
      '<header class="topbar">' +
        '<a class="app-logo" href="#/' + (def.app === 'prep' ? 'prep/sheet' : 'forecast/catering') + '" title="' + app.title + '">' + I(app.icon) + '</a>' +
        '<div class="dropdown" id="appMenu">' +
          '<button class="menu-btn" data-act="toggle-apps">' + I('grid') + 'My App<span class="caret"></span></button>' +
          '<div class="dropdown-menu">' +
            '<div class="dd-title">Apps</div>' +
            menuLink('forecast/catering', 'Zip Forecasting', 'var(--teal)', def.app === 'forecast' && !def.settings) +
            menuLink('prep/sheet', 'Zip Prep & Pull', 'var(--purple)', def.app === 'prep') +
            '<div class="dd-title">Settings</div>' +
            menuLink('forecast/settings', 'Forecast Settings', '#9aa3b2', route === 'forecast/settings') +
            menuLink('prep/settings', 'Prep & Pull Settings', '#9aa3b2', route === 'prep/settings' || route === 'prep/mapping') +
            '<a href="#" data-act="reset-demo"><span class="dot" style="background:#ffc107"></span>Reset demo data</a>' +
          '</div>' +
        '</div>' +
        '<div class="site" title="' + esc(S.siteName) + '">' + I('pin') + '<span>' + esc(S.siteName) + '</span><span class="caret"></span></div>' +
        '<div class="clock"><span class="wx">' + I('weather') + '54°F<span class="caret"></span></span><span class="bar"></span>' + clockText(now) + '</div>' +
        '<div class="avatar">' + I('user') + '</div>' +
      '</header>';

    if (def.settings) {
      var parts = def.crumb || [['Zip Forecasting'], ['Forecast Settings']];
      var crumb =
        '<nav class="breadcrumb">Manage Account <span class="sep">›</span> App Settings' +
        parts.map(function (c, i) {
          var last = i === parts.length - 1;
          return ' <span class="sep">›</span> ' + (last ? '<span class="current">' + c[0] + '</span>' : c[1] ? '<a href="#/' + c[1] + '">' + c[0] + '</a>' : c[0]);
        }).join('') +
        '<span class="site-right">' + esc(S.siteName) + '</span></nav>';
      return top + crumb + '<main class="main no-side with-crumb">' + inner + '</main>' + dataSwitch();
    }

    var side = '<nav class="sidebar">' + app.nav.map(function (n) {
      var cls = 'side-item' + (n.route === route ? ' active' : '') + (n.route ? '' : ' disabled');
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
        '<table class="table list"><thead><tr><th>Date &amp; Time' + sort + '</th><th>Name' + sort + '</th><th>Email' + sort + '</th><th>Mobile Number' + sort + '</th><th>Menu Items <span class="new-tag">NEW</span></th><th>Amount($)' + sort + '</th><th>Actions</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="7" class="empty">No catering sales in this date range.</td></tr>') + '</tbody></table>' +
        pager +
      '</div></section>';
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
              '<div class="field"><label>Date <span class="req">*</span></label><input class="input dt" type="datetime-local" id="fWhen" value="' + esc(o.when) + '"><div class="err" id="eWhen"></div></div>' +
              '<div class="est"><div>EST. START TIME<span id="estStart">--:--</span></div><div>EST. END TIME<span id="estEnd">--:--</span></div></div>' +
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
    var when = host.querySelector('#fWhen');
    when.addEventListener('input', updateEst);
    updateEst();
    renderItems();
    host.querySelector('#fName').focus();
  }
  function updateEst() {
    var v = document.getElementById('fWhen').value;
    var w = S.estWindow(v);
    document.getElementById('estStart').textContent = w ? fmtTime(w.start) : '--:--';
    document.getElementById('estEnd').textContent = w ? fmtTime(w.end) : '--:--';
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

  function closeDrawer() { var h = document.getElementById('drawerHost'); if (h) h.remove(); }
  function saveDrawer() {
    var h = document.getElementById('drawerHost'), o = h._order;
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var errs = {};
    if (!v('fWhen')) errs.eWhen = 'Date is required.';
    if (!v('fName')) errs.eName = 'Name is required.';
    if (v('fEmail') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('fEmail'))) errs.eEmail = 'Enter a valid email.';
    if (v('fAmount') === '' || isNaN(+v('fAmount')) || +v('fAmount') < 0) errs.eAmount = 'Enter an amount.';
    ['eWhen', 'eName', 'eEmail', 'eAmount'].forEach(function (k) { document.getElementById(k).textContent = errs[k] || ''; });
    if (Object.keys(errs).length) return;
    S.upsertOrder({ id: o.id, when: v('fWhen'), name: v('fName'), email: v('fEmail'), phone: v('fPhone'), amount: +v('fAmount'), notes: v('fNotes'),
      items: h._items.filter(function (it) { return it.qty > 0; }) });
    closeDrawer();
    toast(o.id ? 'Catering updated successfully.' : 'Catering sales created successfully.');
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
      ? '<div class="note">Is customer ke production mein Preparation Time aur Completion Offset abhi set nahi hain. Prototype default 04:00 / 01:00 use kar raha hai — yahan badal kar Save karo, Add Catering ka EST. START / END usi se banega.</div>'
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
      '</div></div>' + unsetNote +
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
  var prep = { date: S.today(), view: 'day', catView: 'item' };

  function dayLabel(iso) {
    var d = new Date(iso + 'T00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase() + ' ' + fmtDate(iso).slice(0, 5);
  }
  // "Catering prep - next 7 days": which days have catering to prep, click to jump there.
  function upcomingStrip() {
    var days = S.upcomingCatering(S.today(), 7);
    return '<div class="upcoming no-print"><div class="up-title">' + I('calendar', 'sm') + '<span>Catering prep<br><span class="muted">next 7 days</span></span></div>' +
      days.map(function (d) {
        var cls = 'up-day' + (d.date === prep.date ? ' on' : '') + (d.count ? ' has' : '');
        return '<button class="' + cls + '" data-act="goto-day" data-date="' + d.date + '"><b>' + (d.date === S.today() ? 'TODAY' : dayLabel(d.date)) + '</b>' +
          (d.count ? '<span>' + d.count + (d.count === 1 ? ' order' : ' orders') + ' · ' + money(d.amount).replace('$ ', '$') + '</span>' : '<span class="muted">No catering</span>') + '</button>';
      }).join('') + '</div>';
  }
  function statusChip(st) {
    var map = { confirmed: ['ok', 'Confirmed'], suggested: ['sug', 'Suggested'], sample: ['smp', 'Sample'], none: ['none', 'Not mapped'] };
    var m = map[st || 'none'];
    return '<span class="st-chip ' + m[0] + '">' + m[1] + '</span>';
  }
  function cateringCard(cp) {
    var head = '<div class="cat-head">' +
      '<span class="sec-ic blue">' + I('utensils') + '</span><div><div class="t">Catering Prep <span class="new-tag">NEW</span></div>' +
      '<div class="muted">Orders whose kitchen prep starts on ' + fmtDate(cp.date) + ' (EST. START TIME)</div></div><span class="spacer"></span>' +
      (cp.orders.length ? '<div class="pill-toggle sm no-print"><button class="' + (prep.catView === 'item' ? 'on' : '') + '" data-act="catview" data-v="item">By Prep Item</button>' +
        '<button class="' + (prep.catView === 'order' ? 'on' : '') + '" data-act="catview" data-v="order">By Order</button></div>' : '') +
      '<a class="btn ghost no-print" href="#/prep/mapping">' + I('edit', 'sm') + 'Catering Prep Mapping</a></div>';
    if (!cp.orders.length) {
      var next = S.upcomingCatering(S.addDays(prep.date, 1), 30).find(function (d) { return d.count; });
      return '<div class="cat-card">' + head + '<div class="cat-empty">No catering to prep on this date.' +
        (next ? ' Next: <a href="#" data-act="goto-day" data-date="' + next.date + '">' + dayLabel(next.date) + ' · ' + next.count + (next.count === 1 ? ' order' : ' orders') + '</a>' : '') + '</div></div>';
    }
    var notes = '';
    if (cp.suggested) notes += '<div class="cat-note sug no-print">Some quantities come from a <b>' + (S.mode === 'sample' ? 'sample' : 'suggested') + '</b> tray → prep mapping. Confirm them on <a href="#/prep/mapping">Catering Prep Mapping</a>.</div>';
    if (cp.unmapped.length) notes += '<div class="cat-note warn no-print"><b>' + cp.unmapped.length + ' menu item' + (cp.unmapped.length === 1 ? '' : 's') + ' not in the prep</b> - no mapping yet: ' +
      cp.unmapped.map(function (u) { return '<a href="#/prep/mapping" data-act="map-item" data-pos="' + esc(u.item.posId) + '">' + esc(u.item.name) + '</a>'; }).join(', ') + '</div>';
    return '<div class="cat-card">' + head + notes + (prep.catView === 'order' ? catByOrder(cp) : catByItem(cp)) + '</div>';
  }
  function catByItem(cp) {
    if (!cp.rows.length) return '<div class="cat-empty">The orders on this date have no mapped menu items.</div>';
    var groups = {};
    cp.rows.forEach(function (r) { var g = r.station || 'Catering Prep Items'; (groups[g] = groups[g] || []).push(r); });
    var body = Object.keys(groups).sort(function (a, b) {
      var oa = S.stationOrder[a], ob = S.stationOrder[b];
      return (oa != null && ob != null) ? oa - ob : (a < b ? -1 : 1);
    }).map(function (g) {
      return '<tr class="group"><td colspan="6">' + esc(g.toUpperCase()) + '</td></tr>' + groups[g].sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (r) {
        var pq = Math.max(0, r.needs - (+r.onHand || 0));
        var byOrder = {};
        r.breakdown.forEach(function (b) { byOrder[b.orderName] = (byOrder[b.orderName] || 0) + b.qty; });
        var tip = r.breakdown.map(function (b) { return b.orderName + ': ' + b.trays + ' x ' + b.item + ' x ' + b.perTray + ' = ' + qty(b.qty); }).join('\n');
        return '<tr><td class="left">' + esc(r.name) + '</td><td class="left">' + esc(r.unit) + '</td>' +
          '<td class="num" title="' + esc(tip) + '"><b>' + qty(r.needs) + '</b></td>' +
          '<td><input class="qty" type="number" step="0.01" min="0" data-oh="' + esc(r.key) + '" value="' + (+r.onHand || 0) + '"></td>' +
          '<td class="num" data-pq="' + esc(r.key) + '" data-needs="' + r.needs + '">' + qty(pq) + '</td>' +
          '<td class="left">' + Object.keys(byOrder).map(function (n) { return '<span class="ord-chip">' + esc(n) + ' <b>' + qty(byOrder[n]).replace(/\.00$/, '') + '</b></span>'; }).join('') + '</td></tr>';
      }).join('');
    }).join('');
    return '<table class="table prep cat"><colgroup><col style="width:17%"><col style="width:9%"><col style="width:11%"><col style="width:15%"><col style="width:11%"><col></colgroup>' +
      '<thead><tr><th class="left">Prep Name</th><th>Prep Unit</th><th>Catering Needs</th><th>On Hand</th><th>Prep Qty</th><th class="left">For Orders</th></tr></thead><tbody>' + body + '</tbody></table>';
  }
  function catByOrder(cp) {
    return cp.orders.map(function (o) {
      var w = S.estWindow(o.when), when = new Date(o.when);
      var lines = (o.items || []).map(function (it) {
        var mp = S.mapping(it.posId);
        var preps = mp && mp.lines.length ? mp.lines.map(function (l) {
          var p = S.prep(l.prepId) || { name: 'Prep ' + l.prepId, unit: '' };
          return '<div class="pl"><span>' + esc(p.name) + '</span><b>' + qty(l.qty * it.qty) + '</b><span class="muted">' + esc(p.unit) + '</span><span class="muted calc">' + it.qty + ' × ' + l.qty + '</span></div>';
        }).join('') : '<div class="pl warn">No prep mapping - <a href="#/prep/mapping" data-act="map-item" data-pos="' + esc(it.posId) + '">add one</a></div>';
        return '<tr><td class="left"><b>' + it.qty + ' ×</b> ' + esc(it.name) + (mp ? ' ' + statusChip(mp.status) : '') + '</td><td class="left">' + preps + '</td></tr>';
      }).join('');
      return '<div class="ord-block"><div class="ord-head"><b>' + esc(o.name) + '</b>' +
        '<span>' + I('clock', 'sm') + 'Event ' + fmtDate(o.when.slice(0, 10)) + ' ' + fmtTime(when) + '</span>' +
        '<span class="win">Prep ' + fmtTime(w.start) + ' – ' + fmtTime(w.end) + '</span><span class="spacer"></span><b>' + money(o.amount) + '</b>' +
        '<a class="icon-btn edit no-print" title="Open in Catering Sales" href="?open=' + esc(o.id) + '#/forecast/catering">' + I('pencil', 'sm') + '</a></div>' +
        (lines ? '<table class="table ord"><colgroup><col style="width:38%"><col></colgroup><thead><tr><th class="left">Menu Item</th><th class="left">Prep for this order</th></tr></thead><tbody>' + lines + '</tbody></table>'
               : '<div class="cat-empty">This order has no menu items - only an amount.</div>') + '</div>';
    }).join('');
  }

  function renderPrepSheet() {
    var sheet = S.prepSheet(prep.date);
    var cp = S.cateringPrep(prep.date);
    var groups = {};
    sheet.items.forEach(function (it) {
      var g = prep.view === 'daypart' ? it.daypart : (it.station || 'All Prep Items');
      (groups[g] = groups[g] || []).push(it);
    });
    var names = Object.keys(groups).sort(function (a, b) {
      var oa = S.stationOrder[a], ob = S.stationOrder[b];
      if (oa != null && ob != null) return oa - ob;
      return a < b ? -1 : 1;
    });
    var body = names.map(function (g) {
      return '<tr class="group"><td colspan="5">' + esc(g.toUpperCase()) + '</td></tr>' +
        groups[g].sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (it) {
          var pq = Math.max(0, it.needs - (+it.onHand || 0));
          return '<tr><td class="left">' + esc(it.name) + '</td><td class="left">' + esc(it.unit) + '</td>' +
            '<td class="num">' + qty(it.needs) + '</td>' +
            '<td><input class="qty" type="number" step="0.01" min="0" data-oh="' + esc(it.key) + '" value="' + (+it.onHand || 0) + '"></td>' +
            '<td class="num" data-pq="' + esc(it.key) + '" data-needs="' + it.needs + '">' + qty(pq) + '</td></tr>';
        }).join('');
    }).join('');
    var daypartName = (S.dayparts[0] && S.dayparts[0].name) || 'Day';
    var missingNote = S.missing.indexOf('prepItems') >= 0
      ? '<div class="dev-note no-print">Prep stations aur units 04_prep_items.csv se aayenge — woh export abhi recipes wala data hai, isliye items "All Prep Items" mein hain.</div>' : '';

    return '<section class="card"><div class="toolbar no-print">' +
        '<div class="date-nav"><button data-act="day" data-d="-1">' + I('chevLeft', 'sm') + '</button>' +
          '<input type="date" id="prepDate" value="' + prep.date + '"><button data-act="day" data-d="1">' + I('chevRight', 'sm') + '</button></div>' +
        '<span class="spacer"></span>' +
        '<div class="pill-toggle"><button class="' + (prep.view === 'day' ? 'on' : '') + '" data-act="view" data-v="day">Day View</button>' +
          '<button class="' + (prep.view === 'daypart' ? 'on' : '') + '" data-act="view" data-v="daypart">Daypart View</button></div>' +
        '<button class="btn success" data-act="recal">Recal Sheet</button>' +
        '<button class="btn ghost" data-act="print">' + I('print', 'sm') + 'Print ' + I('chevDown', 'sm') + '</button>' +
      '</div>' +
      '<div style="padding:0 14px">' +
        '<div class="kpis three">' +
          '<div class="kpi teal"><span class="ic">' + I('percent') + '</span><div><div class="v">' + money(sheet.dayFctSales) + '</div><div class="l">FORECASTED SALES</div></div></div>' +
          '<div class="kpi purple"><span class="ic">' + I('sun') + '</span><div><div class="v">' + money(sheet.daypartFctSales) + '</div><div class="l">' + esc(daypartName) + '</div></div></div>' +
          '<div class="kpi blue"><span class="ic">' + I('utensils') + '</span><div><div class="v">' + money(cp.sales) + '</div><div class="l">Catering · ' + cp.orders.length + (cp.orders.length === 1 ? ' order' : ' orders') + ' to prep</div></div></div>' +
        '</div>' +
        upcomingStrip() +
        cateringCard(cp) +
        '<div class="sheet-title">' + I('sheet', 'sm') + 'Daily Prep <span class="muted">· from the sales forecast</span></div>' +
        '<table class="table prep"><colgroup><col style="width:13.3%"><col style="width:12.2%"><col style="width:23.3%"><col style="width:23.3%"><col></colgroup>' +
        '<thead><tr><th class="left">Prep Name</th><th>Prep Unit</th><th>Needs</th><th>On Hand</th><th>Prep Qty</th></tr></thead>' +
        '<tbody>' + (body || '<tr><td colspan="5" class="empty">No prep items for this date.</td></tr>') + '</tbody></table>' +
        missingNote +
      '</div><div style="height:14px"></div></section>';
  }

  // ======================================================================
  // App Settings > Zip Prep & Pull  (tiles; only "Catering Prep Mapping" is live)
  // ======================================================================
  function tile(icon, title, desc, route, isNew) {
    return '<a class="set-tile' + (route ? ' live' : '') + '" href="' + (route ? '#/' + route : '#') + '"' + (route ? '' : ' data-act="na"') + '>' +
      '<span class="ti">' + I(icon) + '</span><span class="tx"><b>' + title + (isNew ? ' <span class="new-tag">NEW</span>' : '') + '</b><span>' + desc + '</span></span>' + I('chevRight', 'sm') + '</a>';
  }
  function renderPrepSettings() {
    return '<div class="set-hero"><span class="hero-ic">' + I('chef') + '</span><div><div class="k">SETTINGS</div><div class="h">Zip Prep &amp; Pull</div></div></div>' +
      '<section class="card set-group"><div class="sg-head"><span class="sg-ic">' + I('cloud', 'sm') + '</span><div><b>Global Settings</b> <span class="cnt">5</span>' +
        '<div class="muted">You can configure your organization\'s Global Settings from here only.</div></div></div>' +
        '<div class="tiles">' +
          tile('sun', 'Daypart', 'Setup your organization Daypart.') +
          tile('custom', 'Prep Items', 'Configure your Recipe Video/Instructions &amp; Labels For Prep') +
          tile('device', 'Prep Stations', 'Configure your organization Prep Stations.') +
          tile('analysis', 'Prep &amp; Pull Settings', 'Setup your organization settings here.') +
          tile('utensils', 'Catering Prep Mapping', 'Link catering menu items (trays) to the prep they need.', 'prep/mapping', true) +
        '</div></section>' +
      '<section class="card set-group"><div class="sg-head"><span class="sg-ic">' + I('pin', 'sm') + '</span><div><b>Site Settings</b> <span class="cnt">2</span></div><span class="spacer"></span>' +
        '<span class="site-sel">' + esc(S.siteName) + ' ▾</span></div>' +
        '<div class="tiles">' + tile('sun', 'Daypart', 'Manage your site Daypart here.') + tile('device', 'Prep Stations', 'Manage your site Prep Stations here.') + '</div></section>';
  }

  // ---------- Catering Prep Mapping ----------
  var mapUi = { sel: null, q: '', filter: 'all', draft: null };
  function mapStatus(pos) { var m = S.mapping(pos); return m && m.lines.length ? m.status : 'none'; }
  function renderMapping() {
    var items = S.menu.filter(S.isCateringItem);
    var counts = { all: items.length, mapped: 0, none: 0 };
    items.forEach(function (m) { if (mapStatus(m.posId) === 'none') counts.none++; else counts.mapped++; });
    var q = mapUi.q.toLowerCase();
    var list = items.filter(function (m) {
      var st = mapStatus(m.posId);
      if (mapUi.filter === 'mapped' && st === 'none') return false;
      if (mapUi.filter === 'none' && st !== 'none') return false;
      return !q || (m.name + ' ' + m.posId).toLowerCase().indexOf(q) >= 0;
    });
    if (!mapUi.sel || !S.menuItem(mapUi.sel)) mapUi.sel = (list[0] || items[0] || {}).posId || null;
    var left = '<div class="map-left">' +
      '<div class="search">' + I('search', 'sm') + '<input class="input" id="mapQ" placeholder="Search catering item" value="' + esc(mapUi.q) + '"></div>' +
      '<div class="seg-filter">' + [['all', 'All'], ['mapped', 'Mapped'], ['none', 'Not mapped']].map(function (f) {
        return '<button class="' + (mapUi.filter === f[0] ? 'on' : '') + '" data-act="map-filter" data-f="' + f[0] + '">' + f[1] + ' <span>' + counts[f[0]] + '</span></button>';
      }).join('') + '</div>' +
      '<div class="map-list">' + (list.map(function (m) {
        var mp = S.mapping(m.posId), st = mapStatus(m.posId);
        return '<button class="map-row' + (m.posId === mapUi.sel ? ' on' : '') + '" data-act="map-sel" data-pos="' + esc(m.posId) + '">' +
          '<span class="nm">' + esc(m.name) + '<small>POS ' + esc(m.posId) + (m.priceCents ? ' · ' + money(m.priceCents / 100) : '') + '</small></span>' +
          statusChip(st) + '<span class="n">' + (mp && mp.lines.length ? mp.lines.length + ' prep' : '') + '</span></button>';
      }).join('') || '<div class="cat-empty">No catering items match.</div>') + '</div></div>';

    var m = S.menuItem(mapUi.sel), right = '<div class="map-right"><div class="cat-empty">Select a catering item.</div></div>';
    if (m) {
      var cur = S.mapping(m.posId);
      if (!mapUi.draft || mapUi.draft.pos !== m.posId) mapUi.draft = { pos: m.posId, lines: (cur ? cur.lines : []).map(function (l) { return { prepId: l.prepId, qty: l.qty }; }) };
      var opts = function (sel) {
        return '<option value="">Select prep item…</option>' + S.prepCatalog.map(function (p) {
          return '<option value="' + esc(p.id) + '"' + (p.id === String(sel) ? ' selected' : '') + '>' + esc(p.name) + '</option>';
        }).join('');
      };
      var rows = mapUi.draft.lines.map(function (l, i) {
        var p = S.prep(l.prepId);
        return '<tr><td class="left"><select class="select" data-map-prep="' + i + '">' + opts(l.prepId) + '</select></td>' +
          '<td><input class="input qty-in" type="number" min="0" step="0.25" data-map-qty="' + i + '" value="' + l.qty + '"></td>' +
          '<td class="left muted" data-map-unit="' + i + '">' + esc(p ? p.unit || '-' : '') + '</td>' +
          '<td><button class="icon-btn del" data-act="map-del" data-i="' + i + '" title="Remove">' + I('trash', 'sm') + '</button></td></tr>';
      }).join('');
      right = '<div class="map-right">' +
        '<div class="map-title"><div><div class="h">' + esc(m.name) + '</div><div class="muted">POS ' + esc(m.posId) + (m.priceCents ? ' · latest price ' + money(m.priceCents / 100) : ' · no price') + '</div></div>' +
          '<span class="spacer"></span>' + statusChip(mapStatus(m.posId)) + '</div>' +
        (cur && cur.status === 'suggested' ? '<div class="cat-note sug">Suggested from matching names. These quantities are guesses (half tray = 1, full tray = 2): <b>check them with the kitchen</b>, then Save to confirm.</div>' : '') +
        (cur && cur.status === 'sample' ? '<div class="cat-note sug">Sample mapping (invented data).</div>' : '') +
        '<div class="map-q">For <b>1</b> × ' + esc(m.name) + ' the kitchen preps:</div>' +
        '<table class="table map"><colgroup><col><col style="width:130px"><col style="width:120px"><col style="width:50px"></colgroup>' +
          '<thead><tr><th class="left">Prep Item</th><th>Qty per tray</th><th class="left">Prep Unit</th><th></th></tr></thead>' +
          '<tbody>' + (rows || '<tr><td colspan="4" class="cat-empty">No prep linked yet. Add the prep items this tray needs.</td></tr>') + '</tbody></table>' +
        '<div class="map-actions"><button class="btn ghost" data-act="map-add">' + I('plus', 'sm') + 'Add Prep Item</button><span class="spacer"></span>' +
          '<button class="btn ghost" data-act="map-revert">Discard changes</button>' +
          '<button class="btn success" data-act="map-save">' + I('save', 'sm') + 'Save Mapping</button></div>' +
      '</div>';
    }
    return '<section class="card">' +
      '<div class="card-head"><h1>Catering Prep Mapping <span class="new-tag">NEW</span></h1><span class="muted" style="margin-left:6px">Which prep each catering menu item needs - used by the Catering Prep section of the Prep Sheet.</span></div>' +
      '<div class="map-wrap">' + left + right + '</div></section>';
  }
  function readDraft() {
    if (!mapUi.draft) return;
    mapUi.draft.lines.forEach(function (l, i) {
      var sel = document.querySelector('[data-map-prep="' + i + '"]'), q = document.querySelector('[data-map-qty="' + i + '"]');
      if (sel) l.prepId = sel.value;
      if (q) l.qty = +q.value || 0;
    });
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
    if (menu && !e.target.closest('#appMenu')) menu.classList.remove('open');
    if (!el) return;
    var act = el.getAttribute('data-act');
    switch (act) {
      case 'toggle-apps': menu.classList.toggle('open'); break;
      case 'mode': if (el.dataset.m !== S.mode) S.setMode(el.dataset.m); break;
      case 'reset-demo': e.preventDefault(); S.reset(); toast('Demo data reset.'); render(); break;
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
      case 'map-item': mapUi.sel = el.dataset.pos; mapUi.draft = null; break;   // link then navigates
      case 'map-sel': readDraft(); mapUi.sel = el.dataset.pos; mapUi.draft = null; render(); break;
      case 'map-filter': mapUi.filter = el.dataset.f; render(); break;
      case 'map-add': readDraft(); mapUi.draft.lines.push({ prepId: '', qty: 1 }); render(); break;
      case 'map-del': readDraft(); mapUi.draft.lines.splice(+el.dataset.i, 1); render(); break;
      case 'map-revert': mapUi.draft = null; render(); break;
      case 'map-save':
        readDraft();
        var bad = mapUi.draft.lines.filter(function (l) { return !l.prepId || !(l.qty > 0); });
        if (bad.length) { toast('Pick a prep item and a quantity above 0 on every line.'); break; }
        S.saveMapping(mapUi.draft.pos, mapUi.draft.lines.map(function (l) { return { prepId: l.prepId, qty: l.qty }; }));
        mapUi.draft = null; toast('Mapping saved.'); render(); break;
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
      case 'view': prep.view = el.dataset.v; render(); break;
      case 'recal': toast('Sheet recalculated.'); render(); break;
      case 'print': window.print(); break;
    }
  });
  document.addEventListener('focusin', function (e) { if (e.target.id === 'miQ') renderResults(true); });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'miQ') { renderResults(true); return; }
    var mq = e.target.getAttribute && e.target.getAttribute('data-mi-qty');
    if (mq != null) {
      var n = Math.max(0, Math.floor(+e.target.value || 0));
      drawerItems()[+mq].qty = n; syncAmount(); return;
    }
    if (e.target.id === 'mapQ') {
      readDraft(); mapUi.q = e.target.value;
      var p2 = e.target.selectionStart; render();
      var mq2 = document.getElementById('mapQ'); mq2.focus(); mq2.setSelectionRange(p2, p2);
      return;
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
    if (e.target.id === 'miOnly') { renderResults(true); return; }
    var mp = e.target.getAttribute && e.target.getAttribute('data-map-prep');
    if (mp != null) { var pr = S.prep(e.target.value); var u = document.querySelector('[data-map-unit="' + mp + '"]'); if (u) u.textContent = pr ? pr.unit || '-' : ''; return; }
    var mq = e.target.getAttribute && e.target.getAttribute('data-mi-qty');
    if (mq != null && !(+e.target.value >= 1)) { drawerItems()[+mq].qty = 1; e.target.value = 1; syncAmount(); return; }
    if (e.target.id === 'prepDate' && e.target.value) { prep.date = e.target.value; render(); }
  });
  document.addEventListener('keydown', function (e) {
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
  window.addEventListener('hashchange', render);
  render();
  // Demo links on #/forecast/catering:
  //   ?open=add        opens the Add drawer       ?open=c2   opens order c2 for edit
  //   &mi=lasagna      also types "lasagna" into the menu item search
  var qs = new URLSearchParams(location.search);
  // ?day=2 opens the Prep Sheet two days ahead; &cat=order shows the By Order view
  if (qs.get('day') && currentRoute() === 'prep/sheet') { prep.date = S.addDays(S.today(), +qs.get('day') || 0); if (qs.get('cat')) prep.catView = qs.get('cat'); render(); }
  if (qs.get('open') && currentRoute() === 'forecast/catering') {
    var oid = qs.get('open');
    openDrawer(oid === 'add' ? null : S.orders().find(function (o) { return o.id === oid; }) || null);
    if (qs.get('mi') != null) { var mq = document.getElementById('miQ'); mq.value = qs.get('mi'); mq.focus(); renderResults(true); }
  }
})();
