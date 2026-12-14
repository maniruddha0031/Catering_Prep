// Data access + prototype state (kept in localStorage so a demo survives a reload).
window.Store = (function () {
  // ---------- data source flag ----------
  // 'sample' = data/sample/data.js (invented, full numbers)   'real' = data/real/data.js (real customer export, git-ignored)
  // Switch from the "Data" pill on screen, or with ?data=sample / ?data=real in the URL.
  var MODE_KEY = 'pmix.mode';
  var hasReal = !!window.PMIX_DATA;
  var urlMode = (location.search.match(/[?&]data=(sample|real)\b/) || [])[1];
  if (urlMode) localStorage.setItem(MODE_KEY, urlMode);
  var mode = localStorage.getItem(MODE_KEY) || 'sample';
  if (mode === 'real' && !hasReal) mode = 'sample';
  var RAW = (mode === 'real' ? window.PMIX_DATA : window.PMIX_SAMPLE) || {};
  var KEY = 'pmix.v2.' + mode;            // demo orders / on-hand kept separately per data set
  function setMode(m) { localStorage.setItem(MODE_KEY, m); location.replace(location.pathname + location.hash); }

  // ---------- dates ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parseIso(s); d.setDate(d.getDate() + n); return isoDate(d); }
  function today() { return isoDate(new Date()); }
  // "hh:mm" -> minutes
  function hhmmToMin(s) {
    if (!s) return 0;
    var p = String(s).split(':');
    return (+p[0] || 0) * 60 + (+p[1] || 0);
  }

  // ---------- menu (Zip Inventory menu items; price = latest price, in cents) ----------
  var menu = (RAW.menuItems || []).filter(function (m) { return !m.isModifier && m.name; }).map(function (m) {
    return { posId: String(m.posId), name: m.name, category: m.category || '', priceCents: m.priceCents == null ? null : +m.priceCents };
  }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  var menuByPos = {};
  menu.forEach(function (m) { menuByPos[m.posId] = m; });
  function isCateringItem(m) { return m.category === 'Catering' || /\b(tray|platter|catering)\b/i.test(m.name); }
  function searchMenu(q, cateringOnly, limit) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < menu.length && out.length < (limit || 8); i++) {
      var m = menu[i];
      if (cateringOnly && !isCateringItem(m)) continue;
      var hay = (m.name + ' ' + m.posId).toLowerCase();
      if (words.every(function (w) { return hay.indexOf(w) >= 0; })) out.push(m);
    }
    return out;
  }
  // amount in $ of order lines [{posId, name, priceCents, qty}]
  function itemsTotal(items) {
    return Math.round((items || []).reduce(function (t, it) { return t + (it.priceCents || 0) * (+it.qty || 0); }, 0)) / 100;
  }

  // ---------- seed ----------
  // Sample catering orders - invented names, example.com contacts. Dates are relative to today.
  // Menu lines are picked by name from whichever data set is loaded, so they work for both.
  function pickItems(spec) {
    var used = {};
    return spec.map(function (s) {
      var m = menu.find(function (x) { return !used[x.posId] && x.priceCents && isCateringItem(x) && s[0].test(x.name); });
      if (!m) return null;
      used[m.posId] = true;
      return { posId: m.posId, name: m.name, priceCents: m.priceCents, qty: s[1] };
    }).filter(Boolean);
  }
  var SEED_ITEMS = {
    c1: [[/caesar|insalata|garden salad/i, 2], [/bolognese/i, 2], [/focaccia/i, 2]],
    c2: [[/lasagna.*full/i, 4], [/(eggplant|parmigiana).*full/i, 3], [/carbonara/i, 2], [/tiramisu/i, 4], [/cannol/i, 2]],
    c3: [[/pomodoro|arrabbiata/i, 3], [/garden|caprese/i, 1]],
    c4: [[/meatball|polpett/i, 2], [/short rib/i, 2], [/tiramisu/i, 1]]
  };
  function seedOrders() {
    var t = today();
    function at(dayOffset, hh, mm) { return addDays(t, dayOffset) + 'T' + pad(hh) + ':' + pad(mm); }
    return withItems([
      { id: 'c1', when: at(1, 12, 0),  name: 'Lakeview Office Lunch',    email: 'events@lakeview.example.com', phone: '(312) 555-0141', amount: 640,  notes: 'Delivery to 4th floor reception.' },
      { id: 'c2', when: at(2, 18, 0),  name: 'Riverside Wedding',        email: 'planner@riverside.example.com', phone: '(312) 555-0187', amount: 2150, notes: '' },
      { id: 'c3', when: at(2, 11, 30), name: 'Lincoln School PTA',       email: 'pta@lincoln.example.com', phone: '', amount: 420, notes: 'Vegetarian options needed.' },
      { id: 'c4', when: at(5, 19, 0),  name: 'Northside Birthday Party', email: '', phone: '(773) 555-0112', amount: 980, notes: '' }
    ]);
  }
  function withItems(list) {
    return list.map(function (o) {
      o.items = pickItems(SEED_ITEMS[o.id] || []);
      if (o.items.length) o.amount = itemsTotal(o.items);
      return o;
    });
  }

  var state = load();
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.orders) return s;
    } catch (e) { /* fall through */ }
    var cs = RAW.cateringSettings || {};
    return {
      orders: seedOrders(),
      settings: {
        cateringEnabled: cs.enabled !== false,
        // The real customer has these unset in production; the prototype uses the values from the
        // Forecast Settings screenshot (Prep 04:00, Offset 01:00) until someone sets them.
        prepTime: cs.prepTime || '04:00',
        completionOffset: cs.completionOffset || '01:00'
      },
      onHand: {}
    };
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function reset() { localStorage.removeItem(KEY); state = load(); }

  // ---------- catering ----------
  function orders() { return state.orders.slice().sort(function (a, b) { return a.when < b.when ? -1 : 1; }); }
  function upsertOrder(o) {
    if (!o.id) { o.id = 'c' + Date.now(); state.orders.push(o); }
    else {
      var i = state.orders.findIndex(function (x) { return x.id === o.id; });
      if (i >= 0) state.orders[i] = o; else state.orders.push(o);
    }
    save();
  }
  function deleteOrder(id) { state.orders = state.orders.filter(function (x) { return x.id !== id; }); save(); }

  // Est. start / end of kitchen work for a catering order:
  //   end   = scheduled time - completion offset   (order must be ready this long before)
  //   start = end - preparation duration
  function estWindow(whenIso) {
    if (!whenIso) return null;
    var d = new Date(whenIso);
    if (isNaN(d)) return null;
    var end = new Date(d.getTime() - hhmmToMin(state.settings.completionOffset) * 60000);
    var start = new Date(end.getTime() - hhmmToMin(state.settings.prepTime) * 60000);
    return { start: start, end: end };
  }

  // ---------- prep sheet ----------
  var stationOrder = {};
  (RAW.stations || []).forEach(function (s) { stationOrder[s.name] = s.order; });
  var prepById = {};
  (RAW.prepItems || []).forEach(function (p) { prepById[p.id] = p; });
  // Unit fallback while 04_prep_items.csv is missing: the unit a prep has where it is used as a child in a recipe.
  var unitFromRecipes = {};
  (RAW.recipes || []).forEach(function (r) { if (r.childType === 'PREP' && r.unit && !unitFromRecipes[r.childId]) unitFromRecipes[r.childId] = r.unit; });

  var sheetDates = {};
  (RAW.prepSheet || []).forEach(function (r) { (sheetDates[r.date] = sheetDates[r.date] || []).push(r); });
  var latestDate = Object.keys(sheetDates).sort().pop();

  // Prep sheet rows for a date. Dates without a sheet in the export reuse the item list of the
  // latest exported day with zero needs - enough to show the layout for any date.
  function prepSheet(date) {
    var rows = sheetDates[date];
    var projected = false;
    if (!rows) { rows = (sheetDates[latestDate] || []).map(function (r) { return Object.assign({}, r, { neededQty: 0, onhandQty: 0, dayFctSales: 0, daypartFctSales: 0 }); }); projected = true; }
    var seen = {};
    var items = [];
    rows.forEach(function (r) {
      var k = r.daypart + '|' + r.prepId;
      if (seen[k]) return;
      seen[k] = true;
      var meta = prepById[r.prepId] || {};
      var ohKey = date + '|' + k;
      items.push({
        key: ohKey,
        prepId: r.prepId,
        name: r.prepName,
        daypart: r.daypart,
        station: meta.station || null,
        unit: meta.unit || unitFromRecipes[r.prepId] || '',
        needs: r.neededQty,
        onHand: state.onHand[ohKey] != null ? state.onHand[ohKey] : r.onhandQty
      });
    });
    var first = rows[0] || {};
    return { items: items, dayFctSales: first.dayFctSales || 0, daypartFctSales: first.daypartFctSales || 0, projected: projected };
  }
  function setOnHand(key, v) { state.onHand[key] = v; save(); }

  // ======================================================================
  // Phase 3 - catering prep
  // ======================================================================
  // Prep catalogue: prep items file when there is one, else every prep seen on the exported sheets.
  var prepCatalog = [];
  (function () {
    var seen = {};
    (RAW.prepItems || []).forEach(function (p) { seen[p.id] = true; prepCatalog.push({ id: String(p.id), name: p.name, station: p.station || null, unit: p.unit || unitFromRecipes[p.id] || '' }); });
    (RAW.prepSheet || []).forEach(function (r) {
      if (seen[r.prepId]) return;
      seen[r.prepId] = true;
      prepCatalog.push({ id: String(r.prepId), name: r.prepName, station: null, unit: unitFromRecipes[r.prepId] || '' });
    });
    prepCatalog.sort(function (a, b) { return a.name.localeCompare(b.name); });
  })();
  var prepCat = {};
  prepCatalog.forEach(function (p) { prepCat[p.id] = p; });

  // Which prep a menu item needs comes from its RECIPE (Zip Inventory > Menu > Recipe, EOCustRecipe) -
  // the same recipe Prep & Pull uses for MENUITEM UPD. No separate mapping is kept.
  //
  // Nested prep: a prep can have its own recipe with prep in it (Lasagna tray -> Bolognese -> Soffritto).
  // EOCustFinalRecipe cannot give us those - RecipeExplodeService only stores the INGREDIENT leaves there.
  // So we walk the EOCustRecipe tree the same way RecipeExplodeService.explode() does:
  //   MENU child : need = parentQty * qnt
  //   PREP child : need = parentQty * qnt, then its own recipe runs for need / batchSize batches
  // and record every PREP we pass through (ingredients are skipped - they are not prep).
  var recipeKids = {};            // 'MENU|pos' / 'PREP|id' -> [{ prepId, name, qty, unit }]
  (RAW.recipes || []).forEach(function (r) {
    if (r.childType !== 'PREP' || (r.masterType !== 'MENU' && r.masterType !== 'PREP')) return;
    var k = r.masterType + '|' + r.masterId;
    (recipeKids[k] = recipeKids[k] || []).push({ prepId: String(r.childId), name: r.childName, qty: +r.qty || 0, unit: r.unit || '' });
  });
  var batchOf = {};
  (RAW.prepItems || []).forEach(function (p) { batchOf[String(p.id)] = +p.batchSize > 0 ? +p.batchSize : 1; });
  function batchSize(id) { return batchOf[id] || 1; }

  var MAX_DEPTH = 10;
  // All prep needed for ONE of a menu item: [{ prepId, name, unit, qty, level (1 = direct), via: [names] }]
  // null when the menu item has no recipe with prep in it.
  function menuRecipe(pos) {
    var top = recipeKids['MENU|' + pos];
    if (!top) return null;
    var out = [];
    (function walk(kids, mult, level, via, seen) {
      kids.forEach(function (c) {
        if (seen.indexOf(c.prepId) >= 0) return;          // cycle guard, like RecipeExplodeService
        var p = prepCat[c.prepId] || {};
        var name = p.name || c.name || 'Prep ' + c.prepId, q = mult * c.qty;
        out.push({ prepId: c.prepId, name: name, unit: p.unit || c.unit, qty: Math.round(q * 1000) / 1000, level: level, via: via });
        var sub = recipeKids['PREP|' + c.prepId];
        if (sub && level < MAX_DEPTH) walk(sub, q / batchSize(c.prepId), level + 1, via.concat(name), seen.concat(c.prepId));
      });
    })(top, 1, 1, [], []);
    return out;
  }

  // The day the kitchen preps an order = the day its EST. START TIME falls on.
  function prepDateOf(o) { var w = estWindow(o.when); return w ? isoDate(w.start) : o.when.slice(0, 10); }

  // Catering prep for one prep date: rows per prep item with a per-order breakdown.
  function cateringPrep(date) {
    var list = orders().filter(function (o) { return prepDateOf(o) === date; });
    var rows = {}, noRecipe = [];
    list.forEach(function (o) {
      (o.items || []).forEach(function (it) {
        var lines = menuRecipe(it.posId);
        if (!lines) { noRecipe.push({ order: o, item: it }); return; }
        lines.forEach(function (l) {
          var p = prepCat[l.prepId] || { id: l.prepId, name: l.name || 'Prep ' + l.prepId, unit: l.unit };
          var r = rows[p.id] || (rows[p.id] = { prepId: p.id, name: p.name, station: p.station, unit: p.unit, needs: 0, breakdown: [] });
          var q = Math.round(l.qty * it.qty * 1000) / 1000;
          r.needs = Math.round((r.needs + q) * 100) / 100;
          if (l.level > 1) r.nested = true;
          r.breakdown.push({ orderId: o.id, orderName: o.name, item: it.name, trays: it.qty, perTray: l.qty, qty: q, level: l.level, via: l.via });
        });
      });
    });
    var out = Object.keys(rows).map(function (k) {
      var r = rows[k], key = 'cat|' + date + '|' + r.prepId;
      r.key = key;
      r.onHand = state.onHand[key] || 0;
      return r;
    });
    return {
      date: date, orders: list, rows: out, noRecipe: noRecipe,
      sales: list.reduce(function (t, o) { return t + (+o.amount || 0); }, 0)
    };
  }
  // Orders by prep date for the days starting at `from`.
  function upcomingCatering(from, days) {
    var out = [];
    for (var i = 0; i < days; i++) {
      var d = addDays(from, i);
      var list = orders().filter(function (o) { return prepDateOf(o) === d; });
      out.push({ date: d, count: list.length, amount: list.reduce(function (t, o) { return t + (+o.amount || 0); }, 0) });
    }
    return out;
  }

  return {
    prepCatalog: prepCatalog, prep: function (id) { return prepCat[id]; },
    menuRecipe: menuRecipe, batchSize: batchSize, prepDateOf: prepDateOf,
    cateringPrep: cateringPrep, upcomingCatering: upcomingCatering,
    raw: RAW,
    mode: mode, hasReal: hasReal, setMode: setMode,
    siteName: RAW.siteName || 'Customer Site',
    missing: RAW.missing || ['menu', 'recipes', 'prepItems', 'prepSheet'],
    today: today, addDays: addDays, isoDate: isoDate, pad: pad,
    settings: function () { return state.settings; },
    saveSettings: function (s) { state.settings = s; save(); },
    menu: menu, menuItem: function (pos) { return menuByPos[String(pos)]; }, searchMenu: searchMenu, itemsTotal: itemsTotal, isCateringItem: isCateringItem,
    orders: orders, upsertOrder: upsertOrder, deleteOrder: deleteOrder, estWindow: estWindow,
    prepSheet: prepSheet, setOnHand: setOnHand, stationOrder: stationOrder,
    dayparts: RAW.dayparts || [{ name: 'Full Day' }],
    reset: reset
  };
})();
