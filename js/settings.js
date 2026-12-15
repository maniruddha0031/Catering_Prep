// Landing page, Manage Account and App Settings (Zip Forecasting / Zip Inventory / Zip Prep & Pull hubs,
// Menu + Prep Items lists and their detail tabs). The Recipe tab is live: what you save there is the recipe
// the Catering Prep section on the Prep Sheet explodes (nested prep included).
// Loaded before app.js, which calls window.PmixSettings(ctx) and merges the routes.
window.PmixSettings = function (ctx) {
  var I = ctx.I, S = ctx.S, esc = ctx.esc, money = ctx.money, toast = ctx.toast;
  function P() { return ctx.params(); }
  function render() { ctx.render(); }
  function n2(n) { return (Math.round((+n || 0) * 100) / 100).toFixed(2); }
  function n4(n) { return (Math.round((+n || 0) * 10000) / 10000).toFixed(4); }
  function cost4(c) { return c == null ? '<span class="muted">—</span>' : '$ ' + n4(c); }
  var TYPE = { MENU: 'Menu Item', PREP: 'Prep', INGREDIENT: 'Ingredient' };
  function enc(s) { return encodeURIComponent(s); }

  // ======================================================================
  // Landing page (My Apps)
  // ======================================================================
  var APP_TILES = [
    { n: 'App Store', i: 'cart', white: true },
    { n: 'Zip Tunes', i: 'music', bg: 'linear-gradient(160deg,#63e0d6,#2b6f8c)', rib: 'Coming Soon', more: true },
    { n: 'Tip Pool & Share', i: 'invoice', bg: 'linear-gradient(160deg,#f7a39b,#c7354e)', rib: 'Coming Soon', more: true },
    { n: 'Zip Digital Signage', i: 'screen', bg: 'linear-gradient(160deg,#a477e6,#4a2a90)', rib: 'Newly Launched', ribCls: 'orange', more: true },
    { n: 'Zip Schedules', i: 'calendar', bg: '#4ea6f2' },
    { n: 'Zip Clock', i: 'clock', bg: '#4ea6f2' },
    { n: 'Zip POS Dashboard', i: 'analysis', bg: '#4fc4ec' },
    { n: 'Zip Forecasting', i: 'forecast', bg: '#24c1ad', route: 'forecast/catering', live: 'Catering Sales' },
    { n: 'Zip Inventory', i: 'sheet', bg: '#8f84f5', route: 'inv/hub', live: 'Menu & Recipes' },
    { n: 'Zip Ordering', i: 'cart', bg: '#6b1d7c', route: 'ord/ordering', live: 'Catering ordering' },
    { n: 'Zip Checklist', i: 'checkList', bg: '#e8232f' },
    { n: 'BI-Reporting', i: 'report', bg: '#11793d' },
    { n: 'Zip Prep & Pull', i: 'chef', bg: '#8a56f0', route: 'prep/sheet', live: 'Prep Sheet' },
    { n: 'AI Dashboard', i: 'screen', bg: '#4ea6f2' },
    { n: 'Zip Reports', i: 'layers', bg: '#4ea6f2', rib: 'Reporting 2', ribCls: 'green' },
    { n: 'Workflow', i: 'flow', bg: '#13397a' },
    { n: 'Any Connector', i: 'plug', bg: '#f7853a' }
  ];
  function orgName() { return S.siteName.replace(/\s*\(Sample Data\)\s*/, ''); }
  function renderHome() {
    var d = new Date();
    return '<div class="home">' +
      '<div class="home-head"><h1>Welcome, <span>' + esc(orgName()) + '</span></h1><span class="spacer"></span>' +
        '<b>' + d.toLocaleDateString('en-US', { weekday: 'long' }) + '</b><span class="muted">' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '</span></div>' +
      '<div class="home-tabs"><a class="on" href="#/home">' + I('grid') + 'My Apps</a><a href="#/account">' + I('gear') + 'Settings</a><span class="spacer"></span>' +
        '<div class="home-search">' + I('search', 'sm') + '<input id="appQ" placeholder="Search Apps..." autocomplete="off"></div>' +
        '<span class="view-tg"><b>' + I('grid', 'sm') + '</b><span>' + I('list', 'sm') + '</span></span></div>' +
      '<div class="app-tiles">' + APP_TILES.map(function (t) {
        var attrs = t.route ? 'href="#/' + t.route + '"' : 'href="#" data-act="na"';
        return '<a class="app-tile' + (t.white ? ' white' : '') + (t.route ? ' live' : '') + '" data-name="' + esc(t.n.toLowerCase()) + '" ' + attrs + (t.bg ? ' style="background:' + t.bg + '"' : '') + '>' +
          (t.rib ? '<span class="rib ' + (t.ribCls || '') + '">' + t.rib + '</span>' : '') +
          '<span class="at-ic">' + I(t.i) + '</span><span class="at-n">' + esc(t.n) + '</span>' +
          (t.more ? '<span class="at-more">Know More</span>' : '') +
          (t.live ? '<span class="at-live">' + t.live + '</span>' : '') + '</a>';
      }).join('') + '</div>' +
      '<div class="home-hint">' + I('star', 'sm') + '<span>In this prototype: <b>Zip Forecasting</b> › Catering Sales, <b>Zip Prep & Pull</b> › Prep Sheet, <b>Zip Ordering</b> › Ordering / Catering Orders (catering in the suggested order, 3 versions), and <b>Settings › App Settings</b> › Zip Inventory (Menu & recipes) / Zip Prep & Pull (Prep Items) / Zip Forecasting (Forecast Settings). Other tiles are placeholders.</span></div>' +
    '</div>';
  }

  // ======================================================================
  // Manage Account / App Settings
  // ======================================================================
  function bigTiles(list) {
    return '<div class="big-tiles">' + list.map(function (t) {
      var attrs = t.route ? 'href="#/' + t.route + '"' : 'href="#" data-act="na"';
      return '<a class="big-tile' + (t.route ? ' live' : '') + '" data-name="' + esc(t.n.toLowerCase()) + '" ' + attrs + '><span class="bt-ic" style="color:' + t.c + '">' + I(t.i) + '</span><span>' + esc(t.n) + '</span></a>';
    }).join('') + '</div>';
  }
  function renderAccount() {
    return '<div class="acct"><h2>Manage Account</h2>' + bigTiles([
      { n: 'My Organization', i: 'building', c: '#f08a2c' },
      { n: 'Sites', i: 'pin', c: '#f2c200' },
      { n: 'App Settings', i: 'gear', c: '#3d8bfd', route: 'settings' },
      { n: 'Billing & Subscription', i: 'invoice', c: '#2fc27a' },
      { n: 'Profile Settings', i: 'user', c: '#9b51c9' },
      { n: 'Franchise Groups', i: 'building', c: '#3d6bfd' },
      { n: 'Admin Users', i: 'users', c: '#555' },
      { n: 'Audit Logs', i: 'doc', c: '#1f6fb5' }
    ]) + '</div>';
  }
  function renderAppSettings() {
    return '<section class="card set-card"><div class="card-head">' + I('gear') + '<h1>App Settings</h1></div>' +
      '<div class="app-set-tiles">' + [
        { n: 'BI Reporting', i: 'report', c: '#11793d' },
        { n: 'Zip Checklist', i: 'checkList', c: '#e8232f' },
        { n: 'Zip Clock', i: 'clock', c: '#4ea6f2' },
        { n: 'Zip Forecasting', i: 'forecast', c: '#24c1ad', route: 'forecast/hub' },
        { n: 'Zip Inventory', i: 'sheet', c: '#8f84f5', route: 'inv/hub' },
        { n: 'Zip Ordering', i: 'cart', c: '#8e2a9c', route: 'ord/hub' },
        { n: 'Zip Prep & Pull', i: 'chef', c: '#8a56f0', route: 'prep/hub' },
        { n: 'Zip Schedules', i: 'calendar', c: '#3d8bfd' },
        { n: 'Workflow', i: 'flow', c: '#13397a' }
      ].map(function (t) {
        var attrs = t.route ? 'href="#/' + t.route + '"' : 'href="#" data-act="na"';
        return '<a class="as-tile' + (t.route ? ' live' : '') + '" ' + attrs + '><span class="bt-ic" style="color:' + t.c + '">' + I(t.i) + '</span><span>' + t.n + '</span></a>';
      }).join('') + '</div></section>';
  }

  // ======================================================================
  // Settings hubs
  // ======================================================================
  function hubTile(t) {
    var attrs = t.route ? 'href="#/' + t.route + '"' : 'href="#" data-act="na"';
    return '<a class="hub-tile' + (t.route ? ' live' : '') + '" data-name="' + esc((t.t + ' ' + t.d).toLowerCase()) + '" ' + attrs + '>' +
      '<span class="ht-ic">' + I(t.i) + '</span><span class="ht-body"><b>' + t.t + (t.tag ? ' <span class="live-tag">' + t.tag + '</span>' : '') + '</b><span>' + t.d + '</span></span>' +
      '<span class="ht-go">' + I('arrowRight', 'sm') + '</span></a>';
  }
  function hub(o) {
    function sec(icon, title, desc, tiles, right) {
      return '<section class="hub-sec"><div class="hub-sec-head"><span class="hub-sec-ic">' + I(icon) + '</span><div><b>' + title + '</b> <span class="cnt">' + tiles.length + '</span>' +
        (desc ? '<div class="muted">' + desc + '</div>' : '') + '</div><span class="spacer"></span>' + (right || '') + '</div>' +
        '<div class="hub-grid">' + tiles.map(hubTile).join('') + '</div></section>';
    }
    return '<div class="hub"><div class="hub-top"><span class="hub-ic">' + I(o.icon) + '</span><div><div class="hub-k">SETTINGS</div><div class="hub-t">' + o.title + '</div></div>' +
      '<span class="spacer"></span>' + (o.btns || '') + '<div class="hub-search">' + I('search', 'sm') + '<input class="hubQ" placeholder="Type to Search" autocomplete="off"></div></div>' +
      sec('globe', 'Global Settings', 'You can configure your organization\'s Global Settings from here only.', o.global) +
      sec('pin', 'Site Settings', '', o.site, '<select class="select site-sel"><option>' + esc(S.siteName) + '</option></select>') + '</div>';
  }
  function renderForecastHub() {
    return hub({ title: 'Zip Forecasting', icon: 'forecast',
      global: [
        { t: 'Forecast Settings', d: 'Set up your forecast as you want to see it in the schedule pad.', i: 'analysis', route: 'forecast/settings', tag: 'Catering' },
        { t: 'Matrix Settings', d: 'Setup your forecast matrix here as you want to see it on the schedule pad.', i: 'grid' }
      ],
      site: [
        { t: 'Operational Days', d: 'Set up the weekly operational days for this store.', i: 'calendar' },
        { t: 'Sales Import', d: 'Import Sales data at day level for your site for historical 15 months from site creation.', i: 'upload' },
        { t: 'Sales Export', d: 'Export day sales for your site for custom date range', i: 'download' }
      ] });
  }
  function renderPrepHub() {
    return hub({ title: 'Zip Prep & Pull', icon: 'chef',
      global: [
        { t: 'Daypart', d: 'Setup your organization Daypart.', i: 'sun', route: 'prep/dayparts' },
        { t: 'Prep Items', d: 'Configure your Recipe Video/Instructions & Labels For Prep', i: 'tag', route: 'prep/items', tag: 'Recipe & batch' },
        { t: 'Prep Stations', d: 'Configure your organization Prep Stations.', i: 'layers', route: 'prep/stations' },
        { t: 'Prep & Pull Settings', d: 'Setup your organization settings here.', i: 'gear' }
      ],
      site: [
        { t: 'Daypart', d: 'Manage your site Daypart here.', i: 'sun' },
        { t: 'Prep Stations', d: 'Manage your site Prep Stations here.', i: 'layers' }
      ] });
  }
  function renderInvHub() {
    return hub({ title: 'Zip Inventory', icon: 'sheet',
      btns: '<button class="btn hv" data-act="na">' + I('screen', 'sm') + 'Help Video</button><button class="btn primary" data-act="apply-recipes">' + I('flow', 'sm') + 'Apply Recipe Changes</button>',
      global: [
        { t: 'Suppliers', d: 'Add or Update the Suppliers and Supplier Items.', i: 'truck' },
        { t: 'Categories', d: 'Define the categories. Example: Bakery,Vegetables etc.', i: 'grid' },
        { t: 'Major Category', d: 'Configure Your Major Category', i: 'doc' },
        { t: 'Storage Locations', d: 'Set up your storage location at which you want to store them.', i: 'pin' },
        { t: 'Count Frequency', d: 'Set up the count frequency of your ingredients & preps.', i: 'list' },
        { t: 'Ingredients', d: 'Add or Update Ingredient that are used to make prep & menu items.', i: 'leaf', route: 'inv/ingredients' },
        { t: 'Prep', d: 'Configure your prep & recipe that are used to make prep & menu items.', i: 'tag', route: 'inv/prep', tag: 'Recipe' },
        { t: 'Menu Categories', d: 'Define the major categories of the menu categories.', i: 'layers' },
        { t: 'Menu', d: 'Configure your menu items & recipe.', i: 'utensils', route: 'inv/menu', tag: 'Recipe' },
        { t: 'Recipe', d: 'Upload prep and menu recipe.', i: 'upload' },
        { t: 'Configuration Warnings', d: 'Please adjust mismatches.', i: 'report' },
        { t: 'Miscellaneous Charges', d: 'Configure the tax on category.', i: 'invoice' },
        { t: 'Tags', d: 'Add tags for your organization', i: 'tag' },
        { t: 'Mass Item Update', d: 'Mass Item Update', i: 'sheet' },
        { t: 'Cloud Connection', d: 'Manage your cloud connections to store your data.', i: 'cloud' },
        { t: 'Waste Settings', d: 'Configure Your Waste Setting', i: 'trash' },
        { t: 'Variance Settings', d: 'Configure your variance settings', i: 'analysis' },
        { t: 'Unit Measurement Settings', d: 'Configure your Unit Measurement Settings', i: 'gear' },
        { t: 'Manage Food Items', d: 'To Manage the Food Items at Global level', i: 'doc' }
      ],
      site: [
        { t: 'Ingredients', d: 'Set up your ingredients at site level', i: 'leaf' },
        { t: 'Prep', d: 'Set up your prep at site level', i: 'tag' },
        { t: 'Menu', d: 'Activate or Deactivate the menu items.', i: 'utensils' },
        { t: 'Storage locations', d: 'Activate or Deactivate the storage locations.', i: 'pin' },
        { t: 'Suppliers', d: 'Set up your suppliers at site level.', i: 'truck' },
        { t: 'Configuration Warnings', d: 'Please adjust mismatches.', i: 'report' },
        { t: 'Manage Food Items', d: 'To Manage the Food Items at site level', i: 'doc' }
      ] });
  }

  // ======================================================================
  // Lists (search + filter chips + pager)
  // ======================================================================
  var lists = {};
  var PAGE = 20;
  function ls(k) { return lists[k] || (lists[k] = { q: '', page: 1, f: 'all' }); }
  function listCard(o) {   // { key, title, desc, chips:[[k,label]], head:[], rows:[html], total, right }
    var st = ls(o.key), pages = Math.max(1, Math.ceil(o.total / PAGE));
    if (st.page > pages) st.page = pages;
    return '<section class="card set-card"><div class="card-head"><h1>' + o.title + '</h1><span class="spacer"></span>' +
      '<div class="search sm"><span>' + I('search', 'sm') + '</span><input class="input" data-listq="' + o.key + '" id="lq-' + o.key.replace(/\W/g, '') + '" placeholder="Search by name or ID" value="' + esc(st.q) + '"></div>' + (o.right || '') + '</div>' +
      '<div class="list-sub"><span>' + o.desc + '</span><span class="spacer"></span>' + (o.chips || []).map(function (c) {
        return '<button class="chip' + (st.f === c[0] ? ' on' : '') + '" data-act="list-f" data-k="' + o.key + '" data-f="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr>' + o.head.map(function (h) { return '<th class="' + (h[1] || '') + '">' + h[0] + (h[2] === false ? '' : ' <span class="sort">⇅</span>') + '</th>'; }).join('') + '</tr></thead>' +
      '<tbody>' + (o.rows.length ? o.rows.join('') : '<tr><td colspan="' + o.head.length + '" class="empty">No records found.</td></tr>') + '</tbody></table></div>' +
      '<div class="pager2"><span class="muted">' + o.total + ' records</span><span class="spacer"></span>' +
        '<button data-act="list-pg" data-k="' + o.key + '" data-p="1"' + (st.page === 1 ? ' disabled' : '') + '>«</button>' +
        '<button data-act="list-pg" data-k="' + o.key + '" data-p="' + (st.page - 1) + '"' + (st.page === 1 ? ' disabled' : '') + '>‹</button>' +
        '<span class="pg">' + st.page + '/' + pages + '</span>' +
        '<button class="nx" data-act="list-pg" data-k="' + o.key + '" data-p="' + (st.page + 1) + '"' + (st.page === pages ? ' disabled' : '') + '>›</button>' +
        '<button class="nx" data-act="list-pg" data-k="' + o.key + '" data-p="' + pages + '"' + (st.page === pages ? ' disabled' : '') + '>»</button></div>' +
    '</section>';
  }
  function matchQ(st, name, id) {
    var w = st.q.toLowerCase().split(/\s+/).filter(Boolean), h = (name + ' ' + id).toLowerCase();
    return w.every(function (x) { return h.indexOf(x) >= 0; });
  }
  function pageOf(st, arr) { return arr.slice((st.page - 1) * PAGE, st.page * PAGE); }
  function recipeBadge(n, href) {
    return n ? '<a class="rc-badge ok" href="' + href + '">' + n + (n === 1 ? ' line' : ' lines') + '</a>' : '<a class="rc-badge none" href="' + href + '">No recipe</a>';
  }

  // ---------- Zip Inventory > Menu ----------
  function renderMenuList() {
    var st = ls('menu');
    var all = S.allMenu.filter(function (m) {
      if (!matchQ(st, m.name, m.posId)) return false;
      var n = S.recipeOf('MENU', m.posId).length;
      if (st.f === 'cat') return S.isCateringItem(m);
      if (st.f === 'norec') return !n && !m.isModifier;
      if (st.f === 'rec') return n > 0;
      return true;
    });
    var rows = pageOf(st, all).map(function (m) {
      var n = S.recipeOf('MENU', m.posId).length, price = m.priceCents == null ? null : m.priceCents / 100;
      var c = n ? S.itemCost('MENU', m.posId, 1) : null;
      var href = '#/inv/menu-item?id=' + enc(m.posId) + '&tab=recipe';
      return '<tr><td class="left">' + esc(m.posId) + '</td><td class="left"><a class="lnk" href="' + href + '">' + esc(m.name) + '</a>' + (S.isCateringItem(m) ? ' <span class="cat-tag">Catering</span>' : '') + '</td>' +
        '<td>' + esc(m.category || '-') + '</td><td class="right">' + (price == null ? '-' : money(price)) + '</td>' +
        '<td>' + (c != null && price ? n2(c / price * 100) + ' %' : '-') + '</td><td>' + (m.isModifier ? 'Yes' : 'No') + '</td>' +
        '<td>' + recipeBadge(n, href) + '</td><td>Active</td>' +
        '<td><a class="icon-btn edit" title="Edit" href="#/inv/menu-item?id=' + enc(m.posId) + '&tab=general">' + I('pencil', 'sm') + '</a></td></tr>';
    });
    return listCard({ key: 'menu', title: I('utensils') + ' Menu', desc: 'Configure your menu items & recipe.',
      right: '<button class="btn primary" data-act="na">' + I('plus', 'sm') + 'Add</button><button class="btn ghost" data-act="na">' + I('print', 'sm') + 'Tools</button>',
      chips: [['all', 'All'], ['cat', 'Catering items'], ['rec', 'With recipe'], ['norec', 'Without recipe']],
      head: [['POS ID', 'left'], ['Name', 'left'], ['Category'], ['Price', 'right'], ['Cost %'], ['Is Modifier'], ['Recipe <span class="new-tag">NEW</span>', '', false], ['Status'], ['Action(s)', '', false]],
      rows: rows, total: all.length });
  }

  // ---------- Prep Items (Zip Prep & Pull, and Zip Inventory > Prep) ----------
  function renderPrepList(from) {
    var key = 'prep', st = ls(key);
    var all = S.prepCatalog.filter(function (p) {
      if (!matchQ(st, p.name, p.id)) return false;
      var kids = S.recipeOf('PREP', p.id);
      if (st.f === 'nested') return kids.some(function (k) { return k.type === 'PREP'; });
      if (st.f === 'cat') return /catering|tray/i.test(p.name);
      if (st.f === 'norec') return !kids.length;
      return true;
    });
    var base = from === 'inv' ? 'inv/prep-item' : 'prep/item';
    var rows = pageOf(st, all).map(function (p) {
      var c = S.prepCfg(p.id), kids = S.recipeOf('PREP', p.id), nestedN = kids.filter(function (k) { return k.type === 'PREP'; }).length;
      var href = '#/' + base + '?id=' + enc(p.id) + '&tab=recipe';
      return '<tr><td class="left">' + esc(p.id) + '</td><td class="left"><a class="lnk" href="' + href + '">' + esc(p.name) + '</a></td>' +
        '<td class="left">' + esc(p.unit || '-') + '</td><td>' + esc(c.recipeUnitEnabled ? c.recipeUnit : '-') + '</td>' +
        '<td>' + (S.batchSize(p.id) === 1 ? '1' : n2(S.batchSize(p.id)).replace(/\.00$/, '') + ' ' + esc(c.recipeUnit)) + '</td>' +
        '<td>' + recipeBadge(kids.length, href) + (nestedN ? ' <span class="nest-tag">' + nestedN + ' PREP</span>' : '') + '</td>' +
        '<td>Active</td><td><a class="icon-btn edit" title="Edit" href="#/' + base + '?id=' + enc(p.id) + '&tab=general">' + I('pencil', 'sm') + '</a></td></tr>';
    });
    return listCard({ key: key, title: from === 'inv' ? I('tag') + ' Prep' : 'Prep Items', desc: 'Configure your prep & recipe that are used to make prep & menu items.',
      chips: [['all', 'All'], ['nested', 'Has prep inside'], ['cat', 'Catering trays'], ['norec', 'Without recipe']],
      head: [['Prep ID', 'left'], ['Name', 'left'], ['Batch Name', 'left'], ['Recipe Unit'], ['Batch Size <span class="new-tag">USED</span>', '', false], ['Recipe', '', false], ['Pull Configuration Status'], ['Action(s)', '', false]],
      rows: rows, total: all.length });
  }

  // ---------- Ingredients ----------
  function renderIngredients() {
    var st = ls('ingr');
    var all = S.ingredients.filter(function (g) { return matchQ(st, g.name, g.id); });
    var rows = pageOf(st, all).map(function (g) {
      var used = S.usedIn('INGREDIENT', g.id);
      return '<tr><td class="left">' + esc(g.id) + '</td><td class="left"><a class="lnk" href="#/inv/ingredient?id=' + enc(g.id) + '">' + esc(g.name) + '</a></td><td>' + esc(g.unit || '-') + '</td>' +
        '<td class="right">' + cost4(g.cost) + '</td><td class="left">' + (used.length ? used.slice(0, 3).map(function (u) { return '<a class="ord-chip" href="#/inv/prep-item?id=' + enc(u.id) + '&tab=recipe">' + esc(u.name) + '</a>'; }).join('') + (used.length > 3 ? ' <span class="muted">+' + (used.length - 3) + '</span>' : '') : '<span class="muted">—</span>') + '</td></tr>';
    });
    return listCard({ key: 'ingr', title: I('leaf') + ' Ingredients', desc: 'Add or Update Ingredient that are used to make prep & menu items. Open one to set Suggest order based on (None / Actual Usage / PAR Level) and its supplier items.',
      head: [['ID', 'left'], ['Name', 'left'], ['Unit'], ['Cost / Unit', 'right'], ['Used In Recipes', 'left', false]], rows: rows, total: all.length });
  }

  // ---------- Prep Stations / Dayparts ----------
  function renderStations() {
    var count = {};
    (S.raw.prepItems || []).forEach(function (p) { if (p.station) count[p.station] = (count[p.station] || 0) + 1; });
    var rows = (S.raw.stations || []).map(function (s) {
      return '<tr><td class="left">' + esc(s.name) + '</td><td>' + (s.order == null ? '-' : s.order) + '</td><td>' + (count[s.name] || 0) + '</td><td>' + I('pencil', 'sm') + '</td></tr>';
    });
    return simpleCard('Prep Stations', 'Setup your Organization Prep Stations', [['Prep Stations', 'left'], ['Order'], ['Prep Items'], ['Action(s)']], rows);
  }
  function renderDayparts() {
    function fm(m) { var h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + S.pad(m % 60) + (h >= 12 ? 'p' : 'a'); }
    var now = S.currentDaypart().name;
    var rows = S.dayparts.map(function (d) {
      return '<tr><td class="left">' + esc(d.name) + (d.name === now ? ' <span class="cat-tag">NOW</span>' : '') + '</td><td class="left">' + fm(d.start) + '</td><td class="left">' + fm(d.end) + '</td>' +
        '<td><span class="icon-btn edit">' + I('pencil', 'sm') + '</span> <span class="mini-sw on"></span></td></tr>';
    });
    return simpleCard('Daypart', 'Setup your Organization Daypart. The Prep Sheet shows one column group per daypart (Day View) or only the current one (Daypart View); catering is shown under the daypart it must be ready by.', [['Daypart Name', 'left'], ['Daypart Start Time', 'left'], ['Daypart End Time', 'left'], ['Action(s)']], rows);
  }
  function simpleCard(title, desc, head, rows) {
    return '<section class="card set-card"><div class="card-head"><h1>' + title + '</h1><span class="spacer"></span><button class="btn primary" data-act="na">' + I('plus', 'sm') + 'Add</button></div>' +
      '<div class="list-sub"><span>' + desc + '</span></div><div class="list-wrap"><table class="table set"><thead><tr>' +
      head.map(function (h) { return '<th class="' + (h[1] || '') + '">' + h[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td colspan="' + head.length + '" class="empty">No records found.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>';
  }

  // ======================================================================
  // Detail screens (tabs)
  // ======================================================================
  function tabs(list, cur, base, right) {
    return '<div class="dt-bar"><div class="dt-tabs">' + list.map(function (t) {
      if (t.na) return '<a href="#" data-act="na" class="dt-tab">' + I(t.i, 'sm') + t.l + '</a>';
      return '<a class="dt-tab' + (t.k === cur ? ' on' : '') + '" href="#/' + base + '&tab=' + t.k + '">' + I(t.i, 'sm') + t.l + '</a>';
    }).join('') + '</div><span class="spacer"></span>' + right + '</div>';
  }
  function closeBtn(route) { return '<a class="btn danger" href="#/' + route + '">' + I('x', 'sm') + 'Close</a>'; }

  // ---------- recipe editor (shared by menu items and preps) ----------
  var ed = null;   // { key, type, id, name, lines, dirty }
  function editor(type, id, name) {
    var key = S.mode + '|' + type + '|' + id;
    if (!ed || ed.key !== key) ed = { key: key, type: type, id: id, name: name, lines: S.recipeOf(type, id), dirty: false };
    return ed;
  }
  function lineUnit(l) { return l.unit || S.itemInfo(l.type, l.id).unit || ''; }
  function recipeTab(type, id, name) {
    var e = editor(type, id, name);
    var rows = e.lines.map(function (l, i) {
      return '<tr><td class="left">' + esc(l.id) + '</td><td class="left">' + esc(l.name) + '</td><td class="left"><span class="ty ty-' + l.type.toLowerCase() + '">' + TYPE[l.type] + '</span></td>' +
        '<td><input class="input qty-in" type="number" min="0" step="0.0001" data-rc-qty="' + i + '" value="' + n4(l.qty) + '"></td>' +
        '<td class="left">' + esc(lineUnit(l)) + '</td><td class="right" data-rc-cost="' + i + '">' + cost4(S.itemCost(l.type, l.id, l.qty)) + '</td>' +
        '<td><button class="icon-btn del" title="Remove" data-act="rc-del" data-i="' + i + '">' + I('trash', 'sm') + '</button></td></tr>';
    }).join('');
    return '<section class="card set-card rc-card">' +
      '<div class="rc-bar"><div class="rc-pick"><span class="ic">' + I('search', 'sm') + '</span><input id="rcQ" placeholder="Search and add item by name or iden no" autocomplete="off"><div class="rc-results" id="rcResults"></div></div>' +
        '<span class="spacer"></span>' + (e.dirty ? '<span class="dirty">● Unsaved changes</span><button class="btn ghost" data-act="rc-undo">Undo</button>' : '') +
        '<button class="btn success" data-act="rc-save">' + I('save', 'sm') + 'Save</button></div>' +
      '<div class="list-wrap"><table class="table set rc"><colgroup><col style="width:13%"><col style="width:27%"><col style="width:11%"><col style="width:15%"><col style="width:10%"><col style="width:12%"><col></colgroup>' +
        '<thead><tr><th class="left">ID</th><th class="left">Name</th><th class="left">Item Type</th><th>Quantity</th><th class="left">Unit</th><th class="right">Cost</th><th>Action(s)</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="7" class="empty">No recipe yet. Search above to add prep, ingredients or menu items.</td></tr>') + '</tbody>' +
        '<tfoot><tr><td colspan="5" class="right"><b>Total Cost :</b></td><td class="right" id="rcTotal"><b>' + totalCost(e.lines) + '</b></td><td></td></tr></tfoot></table></div>' +
      '<div id="rcPreview">' + preview(e) + '</div>' +
    '</section>';
  }
  function totalCost(lines) {
    var known = false, t = 0;
    lines.forEach(function (l) { var c = S.itemCost(l.type, l.id, l.qty); if (c != null) { known = true; t += c; } });
    return known ? '$ ' + n4(t) : '<span class="muted">—</span>';
  }
  // what this recipe means for catering prep (live, before saving)
  function preview(e) {
    var ex = S.explode(e.type, e.id, e.lines);
    var per = e.type === 'MENU' ? 'for 1 × ' + esc(e.name) : 'for 1 batch of ' + esc(e.name) + (S.batchSize(e.id) !== 1 ? ' (' + n2(S.batchSize(e.id)).replace(/\.00$/, '') + ' ' + esc(S.prepCfg(e.id).recipeUnit) + ')' : '');
    var list = ex.preps.length ? ex.preps.map(function (p) {
      return '<div class="pl' + (p.level > 1 ? ' nested' : '') + '" style="--lv:' + (p.level - 1) + '"><span>' + (p.level > 1 ? '↳ ' : '') + esc(p.name) + '</span><b>' + n2(p.qty) + '</b><span class="muted">' + esc(p.unit) + '</span><span class="muted calc">' + (p.level > 1 ? 'in ' + esc(p.via[p.via.length - 1]) : 'direct') + '</span></div>';
    }).join('') : '<div class="muted" style="padding:6px 0">No prep in this recipe' + (e.type === 'MENU' ? ' - a catering order with this item adds nothing to Catering Prep.' : '.') + '</div>';
    // a prep whose own recipe is used but whose batch size is still 1 - usually means it was not set / exported
    var unset = {};
    ex.preps.forEach(function (p) { if (p.level > 1) { var parent = p.via[p.via.length - 1]; var pp = S.prepCatalog.find(function (x) { return x.name === parent; }); if (pp && S.batchSize(pp.id) === 1) unset[pp.id] = pp.name; } });
    var ids = Object.keys(unset);
    var warn = ids.length ? '<div class="cat-note warn" style="margin:8px 0 0">Batch size is <b>1</b> for ' + ids.map(function (id) {
      return '<a class="lnk" href="#/inv/prep-item?id=' + enc(id) + '&tab=general">' + esc(unset[id]) + '</a>'; }).join(', ') +
      '. If that recipe is written for a whole batch, set <b>No. of Recipe Units in a Batch</b> on its General tab - otherwise nested prep is counted once per unit, not once per batch.</div>' : '';
    var orders = warn;
    if (e.type === 'MENU') {
      var today = S.today();
      var up = S.orders().filter(function (o) { return S.prepDateOf(o) >= today && (o.items || []).some(function (it) { return String(it.posId) === String(e.id); }); });
      orders += '<div class="pv-orders"><b>Upcoming catering with this item:</b> ' + (up.length ? up.map(function (o) {
        var d = S.prepDateOf(o), off = Math.round((new Date(d + 'T00:00') - new Date(today + 'T00:00')) / 864e5);
        var it = o.items.find(function (x) { return String(x.posId) === String(e.id); });
        return '<a class="ord-chip" href="?day=' + off + '&tab=catering#/prep/sheet" title="Open the Prep Sheet on the prep day">' + esc(o.name) + ' · ' + it.qty + ' × · prep ' + d.slice(5).replace('-', '/') + ' ›</a>';
      }).join('') : '<span class="muted">none</span>') + '</div>';
    }
    return '<div class="rc-preview"><div class="pv-head">' + I('chef', 'sm') + '<b>Catering Prep from this recipe</b><span class="muted">' + per + ' · nested prep included · ' + (ed && ed.dirty ? 'showing unsaved edits' : 'saved recipe') + '</span></div>' + list + orders + '</div>';
  }
  function refreshCalc() {
    if (!ed) return;
    ed.lines.forEach(function (l, i) { var c = document.querySelector('[data-rc-cost="' + i + '"]'); if (c) c.innerHTML = cost4(S.itemCost(l.type, l.id, l.qty)); });
    var t = document.getElementById('rcTotal'); if (t) t.innerHTML = '<b>' + totalCost(ed.lines) + '</b>';
    var p = document.getElementById('rcPreview'); if (p) p.innerHTML = preview(ed);
  }
  function pickResults(show) {
    var box = document.getElementById('rcResults'), q = document.getElementById('rcQ');
    if (!box || !q) return;
    if (!show || !q.value.trim()) { box.classList.remove('open'); box.innerHTML = ''; return; }
    var res = S.searchItems(q.value, 14).filter(function (r) { return !(r.type === ed.type && r.id === ed.id); });
    box.innerHTML = res.length ? res.map(function (r) {
      return '<div class="rc-opt" data-act="rc-add" data-type="' + r.type + '" data-id="' + esc(r.id) + '"><span class="ty ty-' + r.type.toLowerCase() + '">' + TYPE[r.type] + '</span><span class="nm">' + esc(r.name) + '</span><span class="muted">' + esc(r.id) + '</span><span class="muted">' + esc(r.unit) + '</span></div>';
    }).join('') : '<div class="rc-none">No item found for "' + esc(q.value) + '"</div>';
    box.classList.add('open');
  }
  function addLine(type, id) {
    if (ed.lines.some(function (l) { return l.type === type && l.id === id; })) { toast('Already in this recipe - change its quantity.'); return; }
    // no loops: the item must not (directly or nested) contain the recipe being edited
    if (type !== 'INGREDIENT') {
      var ex = S.explode(type, id), selfKey = ed.type + '|' + ed.id;
      var loops = (ed.type === 'PREP' && ex.preps.some(function (p) { return p.prepId === ed.id; })) || S.recipeOf(type, id).some(function (k) { return k.type + '|' + k.id === selfKey; });
      if (loops) { toast('Not added: that item already uses ' + ed.name + ' - it would make a loop.'); return; }
    }
    var info = S.itemInfo(type, id);
    ed.lines.push({ type: type, id: id, name: info.name, qty: 1, unit: info.unit });
    ed.dirty = true;
    render();
    var inp = document.querySelector('[data-rc-qty="' + (ed.lines.length - 1) + '"]');
    if (inp) { inp.focus(); inp.select(); }
  }
  function saveRecipe() {
    var lines = ed.lines.filter(function (l) { return +l.qty > 0; });
    S.saveRecipe(ed.type, ed.id, ed.name, lines);
    ed.lines = S.recipeOf(ed.type, ed.id); ed.dirty = false;
    toast('Recipe saved. Catering Prep on the Prep Sheet uses it now.');
    render();
  }

  function usedInTab(type, id) {
    var rows = S.usedIn(type, id).map(function (u) {
      var href = u.type === 'MENU' ? '#/inv/menu-item?id=' + enc(u.id) + '&tab=recipe' : '#/inv/prep-item?id=' + enc(u.id) + '&tab=recipe';
      return '<tr><td class="left">' + esc(u.id) + '</td><td class="left"><a class="lnk" href="' + href + '">' + esc(u.name) + '</a></td><td class="left"><span class="ty ty-' + u.type.toLowerCase() + '">' + TYPE[u.type] + '</span></td><td>' + n4(u.qty) + '</td><td class="left">' + esc(u.unit) + '</td></tr>';
    });
    return '<section class="card set-card"><div class="list-wrap" style="padding-top:12px"><table class="table set"><thead><tr><th class="left">ID</th><th class="left">Name</th><th class="left">Item Type</th><th>Quantity</th><th class="left">Unit</th></tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td colspan="5" class="empty">Not used in any recipe.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>';
  }
  function usageTab(type, id) {
    var ex = S.explode(type, id), known = ex.ingredients.some(function (g) { return g.cost != null; });
    var rows = ex.ingredients.sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (g) {
      return '<tr><td class="left">' + esc(g.id) + '</td><td class="left">' + esc(g.name) + '</td><td>' + n2(g.qty) + '</td><td>' + esc(g.unit) + '</td><td class="right">' + cost4(g.cost) + '</td></tr>';
    });
    var total = ex.ingredients.reduce(function (t, g) { return t + (g.cost || 0); }, 0);
    return '<section class="card set-card"><div class="list-sub"><span>Ingredients for ' + (type === 'MENU' ? '1 menu item' : '1 batch') + ', prep exploded through every level (qty ÷ batch size), the way RecipeExplodeService builds EOCustFinalRecipe.</span></div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">ID</th><th class="left">Name</th><th>Quantity</th><th>Unit</th><th class="right">Cost</th></tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td colspan="5" class="empty">No ingredients - this recipe has no ingredient lines (directly or inside its prep).</td></tr>') + '</tbody>' +
      '<tfoot><tr><td colspan="4" class="right"><b>Total Cost :</b></td><td class="right"><b>' + (known ? '$ ' + n4(total) : '—') + '</b></td></tr></tfoot></table></div><div style="height:12px"></div></section>';
  }

  // ---------- Zip Inventory > Menu > item ----------
  function menuItemOf() { var id = P().id; return S.allMenu.find(function (m) { return m.posId === id; }) || { posId: id, name: 'Menu ' + id, category: '', priceCents: null }; }
  function renderMenuItem() {
    var m = menuItemOf(), tab = P().tab || 'general', base = 'inv/menu-item?id=' + enc(m.posId);
    var save = (tab === 'general') ? '<button class="btn success" data-act="gen-save">' + I('save', 'sm') + 'Save</button>' : '';
    var head = tabs([
      { k: 'general', l: 'General', i: 'doc' }, { k: 'recipe', l: 'Recipe', i: 'sheet' }, { na: true, l: 'Recipe Modifiers', i: 'sheet' },
      { k: 'used', l: 'Used In Recipes', i: 'analysis' }, { k: 'usage', l: 'Ingredient Usage', i: 'flow' }
    ], tab, base, save + closeBtn('inv/menu'));
    var body;
    if (tab === 'recipe') body = recipeTab('MENU', m.posId, m.name);
    else if (tab === 'used') body = usedInTab('MENU', m.posId);
    else if (tab === 'usage') body = usageTab('MENU', m.posId);
    else body = '<section class="card set-card"><div class="gen">' +
      '<div class="gen-img">' + I('box') + '</div><div class="gen-grid">' +
        field('POS ID', '<input class="input" value="' + esc(m.posId) + '" disabled>', true) +
        field('Name', '<input class="input" value="' + esc(m.name) + '" disabled>', true) +
        field('Category', '<select class="select" disabled><option>' + esc(m.category || 'Select Category') + '</option></select>', true) +
        field('Is Active', '<span class="switch on sm"><span class="lbl">YES</span></span>') +
        field('Global Price', '<div class="input-group sm"><span class="addon">$</span><input value="' + (m.priceCents == null ? '' : n2(m.priceCents / 100)) + '" disabled></div>', true) +
        field('View Site Price', '<select class="select"><option>Select Site to view price</option><option>' + esc(S.siteName) + '</option></select>') +
        field('Is Modifier', '<span class="switch' + (m.isModifier ? ' on' : '') + ' sm"><span class="lbl">' + (m.isModifier ? 'YES' : 'NO') + '</span></span>') +
        field('Catering item', '<span class="muted">' + (S.isCateringItem(m) ? 'Yes - shows in the Catering Sales menu picker (category "Catering" or a Tray/Platter name).' : 'No') + '</span>') +
      '</div></div>' +
      '<div class="gen-note">' + I('star', 'sm') + 'Global Price is the latest price used to work out the catering <b>Amount</b>. The <a class="lnk" href="#/' + base + '&tab=recipe">Recipe</a> tab decides which prep a catering order of this item puts on the Prep Sheet.</div></section>';
    return head + body;
  }
  function field(label, ctl, req) { return '<label class="fld"><span>' + label + (req ? ' <i class="req">*</i>' : '') + '</span>' + ctl + '</label>'; }

  // ---------- Prep item ----------
  function prepOf() { var id = P().id; return S.prep(id) || { id: id, name: 'Prep ' + id, unit: '' }; }
  function renderPrepItem(from) {
    var p = prepOf(), tab = P().tab || 'general', route = from === 'inv' ? 'inv/prep-item' : 'prep/item', base = route + '?id=' + enc(p.id);
    var save = tab === 'general' ? '<button class="btn success" data-act="prep-save" data-id="' + esc(p.id) + '">' + I('save', 'sm') + 'Save</button>' : '';
    var head = tabs([
      { k: 'general', l: 'General', i: 'doc' }, { k: 'recipe', l: 'Recipe', i: 'sheet' },
      { k: 'used', l: 'Used In Recipes', i: 'analysis' }, { k: 'usage', l: 'Ingredient Usage', i: 'flow' },
      { na: true, l: 'Pull Configuration', i: 'flow' }
    ], tab, base, save + closeBtn(from === 'inv' ? 'inv/prep' : 'prep/items'));
    var body;
    if (tab === 'recipe') body = recipeTab('PREP', p.id, p.name);
    else if (tab === 'used') body = usedInTab('PREP', p.id);
    else if (tab === 'usage') body = usageTab('PREP', p.id);
    else {
      var c = S.prepCfg(p.id);
      body = '<section class="card set-card"><div class="gen">' +
        '<div class="gen-img">' + I('box') + '</div><div class="gen-grid">' +
          field('Prep ID', '<input class="input" value="' + esc(p.id) + '" disabled>') +
          field('Prep Name', '<input class="input" value="' + esc(p.name) + '" disabled>') +
          field('Batch Name', '<input class="input" value="' + esc(p.unit || 'Batch') + '" disabled>') +
          field('Prep Station', '<input class="input" value="' + esc(p.station || '-') + '" disabled>') +
        '</div></div>' +
        '<div class="gen-sec"><h4>Batch &amp; Recipe Unit <span class="new-tag">USED BY CATERING PREP</span></h4>' +
          '<div class="gen-grid">' +
            field('Enable Recipe Unit', '<label class="cb"><input type="checkbox" id="pcEnabled"' + (c.recipeUnitEnabled ? ' checked' : '') + '> isRecipeUnitEnabled</label>') +
            field('Recipe Unit', '<input class="input" id="pcUnit" value="' + esc(c.recipeUnit) + '" placeholder="e.g. QT, oz, spoon">') +
            field('No. of Recipe Units in a Batch', '<input class="input" id="pcUnits" type="number" min="0" step="0.01" value="' + (+c.unitsInBatch || 1) + '">') +
          '</div>' +
          '<div class="gen-note">' + I('star', 'sm') + '<span>Batch size = <b>' + n2(S.batchSize(p.id)).replace(/\.00$/, '') + '</b>' + (S.batchSize(p.id) !== 1 ? ' ' + esc(c.recipeUnit) : '') + ' (EOCustIngrPrep.prepBatchQnt(): recipe units in a batch when recipe unit is on, else 1). ' +
            'When this prep sits inside another recipe, its own recipe is run for <i>needed qty ÷ batch size</i> batches - that is how nested prep is counted.</span></div></div>' +
        '<div class="gen-sec"><h4>Label Management</h4><div class="gen-grid">' +
          field('Enable Shelf Life', '<input type="checkbox" checked disabled>') + field('Allowed Label Print', '<input type="checkbox" checked disabled>') +
          field('Exclude on Prep Sheet', '<input type="checkbox" disabled>') + field('Shelf Life in Day', '<input class="input" value="1" disabled>') +
        '</div></div></section>';
    }
    return head + body;
  }
  function savePrep(id) {
    var units = +document.getElementById('pcUnits').value;
    S.savePrepCfg(id, { recipeUnitEnabled: document.getElementById('pcEnabled').checked, recipeUnit: document.getElementById('pcUnit').value.trim(), unitsInBatch: units > 0 ? units : 1 });
    toast('Prep saved. Batch size is now ' + S.batchSize(id) + '.');
    render();
  }

  // ======================================================================
  // routes + events
  // ======================================================================
  var INV = [['Zip Inventory', 'inv/hub']], PP = [['Zip Prep & Pull', 'prep/hub']];
  var routes = {
    'home': { app: 'home', bare: true, render: renderHome },
    'account': { app: 'home', settings: true, top: true, crumb: [['Manage Account']], render: renderAccount },
    'settings': { app: 'home', settings: true, top: true, crumb: [['Manage Account', 'account'], ['App Settings']], render: renderAppSettings },
    'forecast/hub': { app: 'forecast', settings: true, crumb: [['Zip Forecasting']], render: renderForecastHub },
    'prep/hub': { app: 'prep', settings: true, crumb: [['Zip Prep & Pull']], render: renderPrepHub },
    'prep/items': { app: 'prep', settings: true, crumb: PP.concat([['Prep Items']]), render: function () { return renderPrepList('pp'); } },
    'prep/item': { app: 'prep', settings: true, crumb: function () { return PP.concat([['Prep Items', 'prep/items'], [prepOf().name]]); }, render: function () { return renderPrepItem('pp'); } },
    'prep/stations': { app: 'prep', settings: true, crumb: PP.concat([['Prep Stations']]), render: renderStations },
    'prep/dayparts': { app: 'prep', settings: true, crumb: PP.concat([['Daypart']]), render: renderDayparts },
    'inv/hub': { app: 'inv', settings: true, crumb: [['Zip Inventory']], render: renderInvHub },
    'inv/menu': { app: 'inv', settings: true, crumb: INV.concat([['Menu']]), render: renderMenuList },
    'inv/menu-item': { app: 'inv', settings: true, crumb: function () { return INV.concat([['Menu', 'inv/menu'], [menuItemOf().name]]); }, render: renderMenuItem },
    'inv/prep': { app: 'inv', settings: true, crumb: INV.concat([['Prep']]), render: function () { return renderPrepList('inv'); } },
    'inv/prep-item': { app: 'inv', settings: true, crumb: function () { return INV.concat([['Prep', 'inv/prep'], [prepOf().name]]); }, render: function () { return renderPrepItem('inv'); } },
    'inv/ingredients': { app: 'inv', settings: true, crumb: INV.concat([['Ingredients']]), render: renderIngredients }
  };

  function filterTiles(sel, q) {
    q = q.trim().toLowerCase();
    document.querySelectorAll(sel).forEach(function (t) { t.style.display = !q || t.dataset.name.indexOf(q) >= 0 ? '' : 'none'; });
  }
  return {
    routes: routes,
    // shared building blocks for js/ordering.js (same list / tab / hub look as these settings screens)
    ui: { listCard: listCard, simpleCard: simpleCard, tabs: tabs, field: field, hub: hub, ls: ls, matchQ: matchQ, pageOf: pageOf, closeBtn: closeBtn, PAGE: PAGE },
    apps: { inv: { title: 'Zip Inventory', icon: 'sheet', nav: [] } },
    closePick: function () { pickResults(false); },
    click: function (act, el, e) {
      switch (act) {
        case 'list-f': ls(el.dataset.k).f = el.dataset.f; ls(el.dataset.k).page = 1; render(); return true;
        case 'list-pg': ls(el.dataset.k).page = +el.dataset.p; render(); return true;
        case 'rc-add': addLine(el.dataset.type, el.dataset.id); return true;
        case 'rc-del': ed.lines.splice(+el.dataset.i, 1); ed.dirty = true; render(); return true;
        case 'rc-undo': ed.lines = S.recipeOf(ed.type, ed.id); ed.dirty = false; render(); return true;
        case 'rc-save': saveRecipe(); return true;
        case 'prep-save': savePrep(el.dataset.id); return true;
        case 'gen-save': toast('Prototype: General fields are read-only here - the Recipe tab is live.'); return true;
        case 'apply-recipes': e.preventDefault(); toast('In the prototype, recipe changes apply as soon as you Save.'); return true;
      }
      return false;
    },
    input: function (e) {
      var t = e.target;
      if (t.id === 'appQ') { filterTiles('.app-tile', t.value); return true; }
      if (t.classList && t.classList.contains('hubQ')) { filterTiles('.hub-tile', t.value); return true; }
      if (t.id === 'rcQ') { pickResults(true); return true; }
      var k = t.getAttribute && t.getAttribute('data-listq');
      if (k) {
        ls(k).q = t.value; ls(k).page = 1;
        var pos = t.selectionStart, id = t.id; render();
        var n = document.getElementById(id); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
        return true;
      }
      var qi = t.getAttribute && t.getAttribute('data-rc-qty');
      if (qi != null) { ed.lines[+qi].qty = Math.max(0, +t.value || 0); ed.dirty = true; refreshCalc(); return true; }
      return false;
    },
    change: function (e) {
      var qi = e.target.getAttribute && e.target.getAttribute('data-rc-qty');
      if (qi != null) { if (!document.querySelector('.rc-bar .dirty')) render(); return true; }    // shows the "Unsaved changes" bar once
      return false;
    },
    keydown: function (e) {
      if (e.target.id === 'rcQ' && e.key === 'Enter') {
        e.preventDefault();
        var first = document.querySelector('#rcResults .rc-opt');
        if (first) addLine(first.dataset.type, first.dataset.id);
        return true;
      }
      if (e.target.id === 'rcQ' && e.key === 'Escape') { pickResults(false); return true; }
      return false;
    }
  };
};
