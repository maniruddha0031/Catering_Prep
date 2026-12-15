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
      // estStart / estEnd = the kitchen window the manager entered (Lincoln: manager shortened it to 2 h)
      { id: 'c1', when: at(1, 12, 0),  estStart: at(1, 7, 0),  estEnd: at(1, 11, 0),  name: 'Lakeview Office Lunch',    email: 'events@lakeview.example.com', phone: '(312) 555-0141', amount: 640,  notes: 'Delivery to 4th floor reception.' },
      { id: 'c2', when: at(2, 18, 0),  estStart: at(2, 13, 0), estEnd: at(2, 17, 0),  name: 'Riverside Wedding',        email: 'planner@riverside.example.com', phone: '(312) 555-0187', amount: 2150, notes: '' },
      { id: 'c3', when: at(2, 11, 30), estStart: at(2, 8, 30), estEnd: at(2, 10, 30), name: 'Lincoln School PTA',       email: 'pta@lincoln.example.com', phone: '', amount: 420, notes: 'Vegetarian options needed.' },
      { id: 'c4', when: at(5, 20, 30), estStart: at(5, 15, 30), estEnd: at(5, 19, 30), name: 'Northside Birthday Party', email: '', phone: '(773) 555-0112', amount: 980, notes: '' }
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
      if (s && s.orders) {
        // demo orders saved before EST. START / END were entered by the manager: take them from the seed
        var seed = {}; seedOrders().forEach(function (x) { seed[x.id] = x; });
        s.orders.forEach(function (o) { var x = seed[o.id]; if (!o.estStart && x && x.when === o.when) { o.estStart = x.estStart; o.estEnd = x.estEnd; } });
        return s;
      }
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
  function reset() { localStorage.removeItem(KEY); state = load(); state.prepCfg = {}; indexRecipes(); }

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

  // SUGGESTED kitchen window from Forecast Settings (shown as a hint in the drawer, never pre-filled):
  //   end   = scheduled time - completion offset   (order must be ready this long before)
  //   start = end - preparation duration
  function suggestWindow(whenIso) {
    if (!whenIso) return null;
    var d = new Date(whenIso);
    if (isNaN(d)) return null;
    var end = new Date(d.getTime() - hhmmToMin(state.settings.completionOffset) * 60000);
    var start = new Date(end.getTime() - hhmmToMin(state.settings.prepTime) * 60000);
    return { start: start, end: end };
  }
  // The kitchen window USED for prep: the EST. START / EST. END the manager entered on the order.
  // Orders saved before these fields existed fall back to the suggestion (entered: false).
  function estWindow(o) {
    if (!o) return null;
    if (typeof o === 'string') return suggestWindow(o);
    if (o.estStart && o.estEnd) {
      var a = new Date(o.estStart), b = new Date(o.estEnd);
      if (!isNaN(a) && !isNaN(b)) return { start: a, end: b, entered: true };
    }
    var w = suggestWindow(o.when);
    if (w) w.entered = false;
    return w;
  }

  // ---------- dayparts (Zip Prep & Pull > Daypart) ----------
  // start/end come as minutes (real export) or "hh:mm" (sample). Sorted by start.
  function toMin(v) { if (v == null || v === '') return null; return typeof v === 'number' ? v : hhmmToMin(v); }
  var dayparts = (RAW.dayparts || []).filter(function (d) { return d.active !== false; }).map(function (d) {
    var st = toMin(d.start), en = toMin(d.end);
    return { name: d.name, start: st == null ? 0 : st, end: en == null ? 1439 : en };
  }).sort(function (a, b) { return a.start - b.start; });
  if (!dayparts.length) dayparts = [{ name: 'Full Day', start: 0, end: 1439 }];
  function minOf(d) { return d.getHours() * 60 + d.getMinutes(); }
  // site-local time (the top bar shows America/Los Angeles)
  function siteNowMin() {
    var t = new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour12: false, hour: '2-digit', minute: '2-digit' }).split(':');
    return (+t[0] % 24) * 60 + (+t[1] || 0);
  }
  // Daypart View shows "what to do now": the daypart running now; between dayparts, the next one; after the last, the last.
  function currentDaypart() {
    var m = siteNowMin();
    return dayparts.find(function (d) { return m >= d.start && m <= d.end; }) ||
      dayparts.find(function (d) { return d.start > m; }) || dayparts[dayparts.length - 1];
  }
  // The daypart a catering order must be READY BY on its prep day: the daypart holding its EST. END
  // (event - completion offset); in a gap, the last daypart that started before it (prep has to be done there);
  // before the first daypart, the first. EST. END on a later day than the prep day -> the last daypart.
  function readyDaypart(o) {
    var w = estWindow(o);
    if (!w) return { dp: dayparts[0], end: null };
    var crossed = isoDate(w.end) > isoDate(w.start), m = crossed ? 1439 : minOf(w.end);
    var dp = dayparts.find(function (d) { return m >= d.start && m <= d.end; }) ||
      dayparts.filter(function (d) { return d.start <= m; }).pop() || dayparts[0];
    return { dp: dp, end: w.end, early: m < dayparts[0].start };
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
    var first = rows[0] || {}, dpSales = {};
    rows.forEach(function (r) { if (dpSales[r.daypart] == null) dpSales[r.daypart] = r.daypartFctSales || 0; });
    return { items: items, dayFctSales: first.dayFctSales || 0, daypartFctSales: first.daypartFctSales || 0, dpSales: dpSales, projected: projected };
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
    // preps that only show up inside recipes (not on an exported prep sheet)
    (RAW.recipes || []).forEach(function (r) {
      [[r.masterType, r.masterId, r.masterName], [r.childType, r.childId, r.childName]].forEach(function (x) {
        if (x[0] !== 'PREP' || seen[x[1]]) return;
        seen[x[1]] = true;
        prepCatalog.push({ id: String(x[1]), name: x[2] || 'Prep ' + x[1], station: null, unit: unitFromRecipes[x[1]] || '' });
      });
    });
    prepCatalog.sort(function (a, b) { return a.name.localeCompare(b.name); });
  })();
  var prepCat = {};
  prepCatalog.forEach(function (p) { prepCat[p.id] = p; });

  // Which prep a menu item needs comes from its RECIPE (Zip Inventory > Menu > Recipe, EOCustRecipe) -
  // the same recipe Prep & Pull uses for MENUITEM UPD. No separate mapping is kept.
  // Recipes can be edited in App Settings (Zip Inventory > Menu > item > Recipe, Zip Prep & Pull > Prep Items >
  // item > Recipe). Edits live in this prototype's localStorage; until then the exported recipes are used.
  //
  // Nested prep: a prep can have its own recipe with prep in it (Lasagna tray -> Bolognese -> Soffritto).
  // EOCustFinalRecipe cannot give us those - RecipeExplodeService only stores the INGREDIENT leaves there.
  // So we walk the EOCustRecipe tree the same way RecipeExplodeService.explode() does:
  //   MENU child       : need = parentQty * qnt, then its own recipe at that multiplier
  //   PREP child       : need = parentQty * qnt, then its own recipe runs for need / batchSize batches
  //   INGREDIENT child : leaf, need = parentQty * qnt
  if (!state.prepCfg) state.prepCfg = {};
  function recipes() { return state.recipes || RAW.recipes || []; }
  var recipeKids = {};            // 'MENU|pos' / 'PREP|id' -> [{ type, id, name, qty, unit }]
  function indexRecipes() {
    recipeKids = {};
    recipes().forEach(function (r) {
      var k = r.masterType + '|' + r.masterId;
      (recipeKids[k] = recipeKids[k] || []).push({ type: r.childType, id: String(r.childId), name: r.childName, qty: +r.qty || 0, unit: r.unit || '' });
    });
  }
  indexRecipes();
  function recipeOf(type, id) { return (recipeKids[type + '|' + id] || []).map(function (l) { return Object.assign({}, l); }); }
  function saveRecipe(type, id, masterName, lines) {
    var all = recipes().filter(function (r) { return !(r.masterType === type && String(r.masterId) === String(id)); });
    lines.forEach(function (l) {
      all.push({ masterType: type, masterId: String(id), masterName: masterName, childType: l.type, childId: l.id, childName: l.name, qty: +l.qty || 0, unit: l.unit || '' });
    });
    state.recipes = all; save(); indexRecipes();
  }
  function recipesEdited() { return !!state.recipes; }
  function resetRecipes() { delete state.recipes; state.prepCfg = {}; save(); indexRecipes(); }

  // ---------- prep batch size: EOCustIngrPrep.prepBatchQnt() = isRecipeUnitEnabled ? noOfRecipeUnitsInBatch : 1 ----------
  function prepCfg(id) {
    var c = state.prepCfg[id], raw = prepById[id] || {};
    if (c) return c;
    var b = +raw.batchSize > 0 ? +raw.batchSize : 1;
    return { recipeUnitEnabled: b !== 1, recipeUnit: raw.recipeUnit || (prepCat[id] || {}).unit || '', unitsInBatch: b };
  }
  function savePrepCfg(id, c) { state.prepCfg[id] = c; save(); }
  function batchSize(id) { var c = prepCfg(id); return c.recipeUnitEnabled && +c.unitsInBatch > 0 ? +c.unitsInBatch : 1; }

  // ---------- catalogue of everything a recipe line can point at ----------
  var allMenu = (RAW.menuItems || []).map(function (m) {
    return { posId: String(m.posId), name: m.name, category: m.category || '', priceCents: m.priceCents == null ? null : +m.priceCents, isModifier: !!m.isModifier };
  }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  var allMenuByPos = {};
  allMenu.forEach(function (m) { allMenuByPos[m.posId] = m; });
  var ingredients = [], ingrById = {};
  (RAW.ingredients || []).forEach(function (g) { var x = { id: String(g.id), name: g.name, unit: g.unit || '', cost: g.cost == null ? null : +g.cost }; ingrById[x.id] = x; ingredients.push(x); });
  (RAW.recipes || []).forEach(function (r) {
    if (r.childType !== 'INGREDIENT' || ingrById[r.childId]) return;
    var x = { id: String(r.childId), name: r.childName, unit: r.unit || '', cost: null };
    ingrById[x.id] = x; ingredients.push(x);
  });
  ingredients.sort(function (a, b) { return a.name.localeCompare(b.name); });
  function itemInfo(type, id) {
    if (type === 'MENU') { var m = allMenuByPos[id] || {}; return { type: type, id: id, name: m.name || 'Menu ' + id, unit: 'ea' }; }
    if (type === 'PREP') { var p = prepCat[id] || {}, c = prepCfg(id); return { type: type, id: id, name: p.name || 'Prep ' + id, unit: (c.recipeUnitEnabled && c.recipeUnit) || p.unit || '' }; }
    var g = ingrById[id] || {}; return { type: type, id: id, name: g.name || id, unit: g.unit || '', cost: g.cost };
  }
  // search all three for the "Search and add item by name or iden no" box
  function searchItems(q, limit) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), out = [];
    if (!words.length) return out;
    function hit(name, id) { var h = (name + ' ' + id).toLowerCase(); return words.every(function (w) { return h.indexOf(w) >= 0; }); }
    prepCatalog.forEach(function (p) { if (hit(p.name, p.id)) out.push(itemInfo('PREP', p.id)); });
    ingredients.forEach(function (g) { if (hit(g.name, g.id)) out.push(itemInfo('INGREDIENT', g.id)); });
    allMenu.forEach(function (m) { if (hit(m.name, m.posId)) out.push(itemInfo('MENU', m.posId)); });
    return out.slice(0, limit || 12);
  }

  var MAX_DEPTH = 10;
  // Explode a recipe. `lines` overrides the root's own lines (unsaved edits); otherwise the saved recipe.
  // Returns { preps: [{ prepId, name, unit, qty, level, via }], ingredients: [{ id, name, unit, qty, cost }] }
  function explode(type, id, lines) {
    var preps = [], ingr = {};
    (function walk(kids, mult, level, via, seen) {
      kids.forEach(function (c) {
        var key = c.type + '|' + c.id;
        if (seen.indexOf(key) >= 0) return;                 // cycle guard, like RecipeExplodeService
        var q = mult * c.qty;
        if (c.type === 'INGREDIENT') {
          var g = ingrById[c.id] || { name: c.name, unit: c.unit, cost: null };
          var r = ingr[c.id] || (ingr[c.id] = { id: c.id, name: g.name || c.name, unit: g.unit || c.unit, qty: 0, cost: g.cost == null ? null : 0 });
          r.qty += q; if (r.cost != null) r.cost += q * g.cost;
          return;
        }
        var sub = recipeKids[key];
        if (c.type === 'PREP') {
          var info = itemInfo('PREP', c.id);
          preps.push({ prepId: c.id, name: info.name, unit: info.unit || c.unit, qty: Math.round(q * 1000) / 1000, level: level, via: via });
          if (sub && level < MAX_DEPTH) walk(sub, q / batchSize(c.id), level + 1, via.concat(info.name), seen.concat(key));
        } else if (c.type === 'MENU' && sub && level < MAX_DEPTH) {
          walk(sub, q, level, via.concat(itemInfo('MENU', c.id).name), seen.concat(key));
        }
      });
    })(lines || recipeKids[type + '|' + id] || [], 1, 1, [], [type + '|' + id]);
    return { preps: preps, ingredients: Object.keys(ingr).map(function (k) { return ingr[k]; }) };
  }
  // cost of `qty` of one item (ingredient cost; prep = its batch cost / batch size); null when unknown
  function itemCost(type, id, q) {
    if (type === 'INGREDIENT') { var g = ingrById[id]; return g && g.cost != null ? g.cost * q : null; }
    var ex = explode(type, id), known = ex.ingredients.filter(function (x) { return x.cost != null; });
    if (!known.length) return null;
    var total = known.reduce(function (t, x) { return t + x.cost; }, 0);
    return type === 'PREP' ? total / batchSize(id) * q : total * q;
  }
  // which recipes use this item
  function usedIn(type, id) {
    return recipes().filter(function (r) { return r.childType === type && String(r.childId) === String(id); })
      .map(function (r) { return { type: r.masterType, id: String(r.masterId), name: itemInfo(r.masterType, String(r.masterId)).name, qty: +r.qty, unit: r.unit }; });
  }

  // All prep needed for ONE of a menu item, nested prep included. null when it has no prep in its recipe.
  function menuRecipe(pos) {
    if (!recipeKids['MENU|' + pos]) return null;
    var p = explode('MENU', String(pos)).preps;
    return p.length ? p : null;
  }

  // The day the kitchen preps an order = the day its EST. START TIME falls on.
  function prepDateOf(o) { var w = estWindow(o); return w ? isoDate(w.start) : o.when.slice(0, 10); }

  // Catering prep for one prep date: rows per prep item with a per-order breakdown.
  // dpName = only orders that must be ready by that daypart (Daypart View); omit for the whole day.
  function cateringPrep(date, dpName) {
    var all = orders().filter(function (o) { return prepDateOf(o) === date; }).map(function (o) {
      var r = readyDaypart(o);
      return Object.assign({}, o, { readyDp: r.dp.name, readyBy: r.end, readyEarly: r.early });
    });
    var byDp = dayparts.map(function (d) {
      var l = all.filter(function (o) { return o.readyDp === d.name; });
      return { name: d.name, start: d.start, end: d.end, count: l.length, sales: l.reduce(function (t, o) { return t + (+o.amount || 0); }, 0) };
    });
    var list = dpName ? all.filter(function (o) { return o.readyDp === dpName; }) : all;
    var rows = {}, noRecipe = [];
    list.forEach(function (o) {
      (o.items || []).forEach(function (it) {
        var lines = menuRecipe(it.posId);
        if (!lines) { noRecipe.push({ order: o, item: it }); return; }
        lines.forEach(function (l) {
          var p = prepCat[l.prepId] || { id: l.prepId, name: l.name || 'Prep ' + l.prepId, unit: l.unit };
          var rk = o.readyDp + '|' + p.id;
          var r = rows[rk] || (rows[rk] = { prepId: p.id, daypart: o.readyDp, name: p.name, station: p.station, unit: p.unit, needs: 0, breakdown: [] });
          var q = Math.round(l.qty * it.qty * 1000) / 1000;
          r.needs = Math.round((r.needs + q) * 100) / 100;
          if (l.level > 1) r.nested = true;
          r.breakdown.push({ orderId: o.id, orderName: o.name, item: it.name, trays: it.qty, perTray: l.qty, qty: q, level: l.level, via: l.via });
        });
      });
    });
    var out = Object.keys(rows).map(function (k) {
      var r = rows[k], key = 'cat|' + date + '|' + r.daypart + '|' + r.prepId;
      r.key = key;
      r.onHand = state.onHand[key] || 0;
      return r;
    });
    return {
      date: date, orders: list, allOrders: all, byDp: byDp, rows: out, noRecipe: noRecipe,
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
    allMenu: allMenu, ingredients: ingredients, itemInfo: itemInfo, searchItems: searchItems,
    recipeOf: recipeOf, saveRecipe: saveRecipe, recipesEdited: recipesEdited, resetRecipes: resetRecipes,
    prepCfg: prepCfg, savePrepCfg: savePrepCfg, explode: explode, itemCost: itemCost, usedIn: usedIn,
    cateringPrep: cateringPrep, upcomingCatering: upcomingCatering,
    raw: RAW,
    mode: mode, hasReal: hasReal, setMode: setMode,
    siteName: RAW.siteName || 'Customer Site',
    missing: RAW.missing || ['menu', 'recipes', 'prepItems', 'prepSheet'],
    today: today, addDays: addDays, isoDate: isoDate, pad: pad,
    settings: function () { return state.settings; },
    saveSettings: function (s) { state.settings = s; save(); },
    menu: menu, menuItem: function (pos) { return menuByPos[String(pos)]; }, searchMenu: searchMenu, itemsTotal: itemsTotal, isCateringItem: isCateringItem,
    orders: orders, upsertOrder: upsertOrder, deleteOrder: deleteOrder, estWindow: estWindow, suggestWindow: suggestWindow,
    prepSheet: prepSheet, setOnHand: setOnHand, onHandOf: function (k) { return state.onHand[k] || 0; }, stationOrder: stationOrder,
    dayparts: dayparts, currentDaypart: currentDaypart, readyDaypart: readyDaypart, siteNowMin: siteNowMin,
    reset: reset
  };
})();
