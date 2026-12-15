// Zip Ordering - data + suggested-order maths for the prototype (suppliers, supplier items, delivery calendars,
// cart, orders, invoices) and the CATERING demand that this prototype adds on top.
//
// Mirrors HubWorks (read-only analysis, 2026-12-15):
//   suggested (base units) = UPD x forecast $ (tomorrow .. horizon) + trfOut - (on hand + in transit + trfIn)
//                            EOSiteVit.suggestedQnt(Date, boolean)  (professional / ingredient-based edition)
//   PAR item              = on hand + in transit - usage > min par ? 0 : re-order qty
//   cases                 = ceil(base / base units per case)          EOSiteVit.suggestedQntInCase
//   horizon               = the delivery AFTER the one being ordered  EOSiteVendor.suggestedDate()
//   UPD                   = actual usage / actual sales $ over ~4 weeks of counts (EOInvMain.updateUpd)
// Catering (new): ingredient need = menu qty x recipe explosion (nested prep included, batch sizes applied),
// for orders whose PREP DATE falls in [this delivery, next delivery). Only the supplier item marked
// "catering primary" for an ingredient gets it, so two suppliers never both get the same catering need.
window.OrdStore = (function (S) {
  var KEY = 'pmix.ord.' + S.mode;
  function h01(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }
  function r2(n) { return Math.round((+n || 0) * 100) / 100; }
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function dow(iso) { return new Date(iso + 'T00:00').getDay(); }

  // ---------- suppliers (invented names, example.com contacts) ----------
  var SUPPLIERS = [
    { id: '01', name: 'Fresh Valley Produce',      cat: 'Produce',   days: [1, 3, 5],          minOrder: 100, email: 'orders@freshvalley.example.com', phone: '(312) 555-0120' },
    { id: '02', name: 'Prime Cut Meats',           cat: 'Protein',   days: [2, 5],             minOrder: 250, email: 'sales@primecut.example.com',     phone: '(312) 555-0133' },
    { id: '03', name: 'Dairy Fresh Distributors',  cat: 'Dairy',     days: [1, 4],             minOrder: 150, email: 'cs@dairyfresh.example.com',      phone: '(312) 555-0147' },
    { id: '04', name: 'Italian Pantry Imports',    cat: 'Pantry',    days: [3, 6],             minOrder: 200, email: 'ordini@italpantry.example.com',  phone: '(312) 555-0159' },
    { id: '05', name: 'PackRight Supply',          cat: 'Packaging', days: [2],                minOrder: 75,  email: 'orders@packright.example.com',   phone: '' },
    { id: '06', name: 'Metro Foodservice',         cat: 'Broadline', days: [1, 2, 3, 4, 5, 6], minOrder: 300, email: 'orders@metrofs.example.com',     phone: '(312) 555-0101' }
  ];
  function catOf(g) {
    var s = (g.id + ' ' + g.name).toLowerCase();
    if (/^pack|tray|lid|container|cup|foil|napkin|bag\b|box\b/.test(s)) return 'Packaging';
    if (/^protein|beef|pork|chicken|sausage|meat|veal|turkey|bacon|pancetta|guanciale|shrimp|salmon|fish/.test(s)) return 'Protein';
    if (/^dairy|milk|cream|butter|\beggs?\b|cheese|mozz|ricotta|parm|mascarpone|burrata|yogurt/.test(s)) return 'Dairy';
    if (/^produce|onion|carrot|celery|basil|eggplant|romaine|lettuce|tomato(?!es)|garlic|parsley|lemon|herb|spinach|arugula|mushroom|pepper\b|potato|zucchini/.test(s)) return 'Produce';
    return 'Pantry';
  }
  var SUP_FOR = { Produce: '01', Protein: '02', Dairy: '03', Pantry: '04', Packaging: '05' };
  // pack specs: [case description, packs per case, ingredient units per pack]
  var PACK = {
    lb: { Produce: ['Case', 2, 5], Protein: ['Case', 2, 5], Dairy: ['Case', 4, 5], Pantry: ['Case', 6, 2], Packaging: ['Case', 1, 10] },
    qt: { Pantry: ['Case', 4, 1], Dairy: ['Case', 6, 1], Produce: ['Case', 4, 1], Protein: ['Case', 4, 1], Packaging: ['Case', 4, 1] },
    ea: { Dairy: ['Case', 15, 12], Pantry: ['Case', 10, 24], Packaging: ['Case', 1, 50], Produce: ['Case', 1, 24], Protein: ['Case', 1, 24] }
  };
  var PACK_UNIT = { lb: 'lb', qt: 'qt', ea: 'ea' };
  function packFor(g, cat) {
    var u = String(g.unit || 'ea').toLowerCase(), t = PACK[u] || PACK.ea;
    var p = t[cat] || t.Pantry || ['Case', 1, 10];
    if (/eggs/i.test(g.name)) p = ['Case', 15, 12];
    if (/basil/i.test(g.name)) p = ['Case', 4, 0.5];
    if (/espresso/i.test(g.name)) p = ['Case', 6, 1];
    return { caseDesc: p[0], packs: p[1], packQty: p[2], packUnit: PACK_UNIT[u] || g.unit || 'ea' };
  }
  // Supplier items: one per ingredient at its category supplier, plus a second source at Metro for a few
  // staples (so "which supplier item gets the catering need" is a real question).
  var vits = [], vitBySku = {}, vitsByIngr = {};
  (function build() {
    S.ingredients.forEach(function (g, i) {
      var cat = catOf(g), sup = SUP_FOR[cat] || '04', pk = packFor(g, cat);
      function add(supId, skuPfx, priceMul, primary) {
        var base = pk.packs * pk.packQty, cost = g.cost != null ? g.cost : 1 + h01(g.id) * 6;
        var v = { sku: skuPfx + '-' + String(1000 + i).slice(-3) + String(Math.floor(h01(g.id + supId) * 90 + 10)), supplierId: supId, name: g.name + (pk.packs > 1 ? ' (' + pk.packs + '/' + pk.packQty + ' ' + pk.packUnit + ')' : ' (' + pk.packQty + ' ' + pk.packUnit + ')'),
          ingrId: g.id, ingrName: g.name, unit: g.unit || 'ea', caseDesc: pk.caseDesc, packs: pk.packs, packQty: pk.packQty, packUnit: pk.packUnit,
          baseUnitsPerCase: base, price: r2(cost * base * priceMul), category: cat, orderActive: true, invActive: true, active: true, cateringPrimary: primary };
        vits.push(v); vitBySku[v.sku] = v; (vitsByIngr[g.id] = vitsByIngr[g.id] || []).push(v);
      }
      add(sup, ['FV', 'PC', 'DF', 'IP', 'PR'][['01', '02', '03', '04', '05'].indexOf(sup)] || 'IP', 1, true);
      if (/beef|san marzano|mozzarella|eggs|parmigiano|flour|olive oil/i.test(g.name)) add('06', 'MF', 1.07, false);
    });
  })();

  // ---------- state ----------
  var st = load();
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 3) return s; } catch (e) { /* reseed */ }
    return seed();
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(st)); }
  function reset() { localStorage.removeItem(KEY); st = seed(); ensureExtra(); }

  // ---------- forecast $ by day (Zip Forecasting, via the prep sheet export) ----------
  var fctKnown = [];
  function fct(date) {
    var ps = S.prepSheet(date);
    if (!ps.projected && ps.dayFctSales) return ps.dayFctSales;
    if (!fctKnown.length) { for (var i = -30; i <= 60; i++) { var p = S.prepSheet(S.addDays(S.today(), i)); if (!p.projected && p.dayFctSales) fctKnown.push(p.dayFctSales); } }
    var avg = fctKnown.length ? fctKnown.reduce(function (a, b) { return a + b; }, 0) / fctKnown.length : 6500;
    return r2(avg * (0.85 + h01(date) * 0.3));
  }
  function fctBetween(from, to) { var t = 0; for (var d = from; d <= to; d = S.addDays(d, 1)) t += fct(d); return r2(t); }

  // ---------- usage per $1000 (UPT) per ingredient ----------
  // From the prep sheet: prep units needed per $1000 of sales x that prep's own INGREDIENT lines (per batch / batch size).
  // Child prep is left out on purpose - it has its own row on the sheet. x1.06 = actual vs theoretical (waste, trim).
  var upt = {};
  (function () {
    var sum = {}, sales = 0, days = 0;
    for (var i = -7; i <= 7; i++) {
      var d = S.addDays(S.today(), i), ps = S.prepSheet(d);
      if (ps.projected || !ps.dayFctSales) continue;
      days++; sales += ps.dayFctSales;
      ps.items.forEach(function (it) { sum[it.prepId] = (sum[it.prepId] || 0) + (+it.needs || 0); });
    }
    Object.keys(sum).forEach(function (pid) {
      var perK = sales ? sum[pid] / sales * 1000 : 0, b = S.batchSize(pid);
      S.recipeOf('PREP', pid).forEach(function (l) { if (l.type === 'INGREDIENT') upt[l.id] = (upt[l.id] || 0) + perK / b * l.qty * 1.06; });
    });
    S.ingredients.forEach(function (g) { if (upt[g.id] == null) upt[g.id] = /^pack/i.test(g.id) ? 0 : r2(0.2 + h01(g.id) * 1.5); });
  })();

  // ---------- delivery calendar ----------
  function calOf(sid) { return st.cal[sid]; }
  function siteNow() { return { date: S.today(), min: S.siteNowMin() }; }
  // Delivery dates still open for ordering: the cut-off (delivery day - offset days, at cut-off time) is not past.
  function deliveryDates(sid, n) {
    var cal = calOf(sid), out = [], now = siteNow();
    if (!cal || !cal.some(function (c) { return c.on; })) return out;
    for (var i = 1; i <= 28 && out.length < (n || 6); i++) {
      var d = S.addDays(now.date, i), c = cal[dow(d)];
      if (!c.on) continue;
      var cutDate = S.addDays(d, -c.offset), cutMin = c.cutMin;
      if (cutDate < now.date || (cutDate === now.date && cutMin <= now.min)) continue;
      out.push({ date: d, cutDate: cutDate, cutMin: cutMin, type: c.type });
    }
    return out;
  }
  // next delivery strictly after `date` (ignoring cut-off - it is the coverage end, not something to order)
  function deliveryAfter(sid, date) {
    var cal = calOf(sid);
    for (var i = 1; i <= 14; i++) { var d = S.addDays(date, i); if (cal[dow(d)].on) return d; }
    return S.addDays(date, 7);
  }
  function selDelivery(sid) {
    var list = deliveryDates(sid, 6), cur = st.deliv[sid];
    if (cur && list.some(function (x) { return x.date === cur; })) return cur;
    return list.length ? list[0].date : null;
  }
  function setDelivery(sid, d) { st.deliv[sid] = d; save(); }

  // ---------- site ingredient settings (on hand, order type, par) ----------
  function ingr(id) { return S.ingredients.find(function (g) { return g.id === id; }) || { id: id, name: id, unit: '' }; }
  function site(id) {
    var s = st.site[id];
    if (!s) {
      var daily = fct(S.today()) * (upt[id] || 0) / 1000;
      s = st.site[id] = { onHand: r2(daily * (0.4 + h01('oh' + id) * 3.2)), lastCount: S.addDays(S.today(), -1), orderType: 'FCT', minPar: 0, reorder: 1 };
    }
    return s;
  }
  function saveSite(id, patch) { Object.assign(site(id), patch); save(); }
  function primaryVit(ingrId) {
    var l = (vitsByIngr[ingrId] || []).filter(function (v) { return vitOn(v); });
    return l.find(function (v) { return vitCfg(v).cateringPrimary; }) || l[0] || null;
  }
  function vitCfg(v) { return Object.assign({}, v, st.vit[v.sku] || {}); }
  function vitOn(v) { var c = vitCfg(v); return c.active && c.orderActive; }
  function saveVit(sku, patch) {
    var v = vitBySku[sku];
    if (patch.cateringPrimary) (vitsByIngr[v.ingrId] || []).forEach(function (o) { if (o.sku !== sku) st.vit[o.sku] = Object.assign(st.vit[o.sku] || {}, { cateringPrimary: false }); });
    st.vit[sku] = Object.assign(st.vit[sku] || {}, patch); save();
  }

  // in transit: submitted, not yet received orders arriving on or before `to`
  function inTransit(ingrId, to) {
    var t = 0;
    st.orders.forEach(function (o) {
      if (o.status !== 'Submitted' || o.delivery > to || o.delivery <= S.today()) return;
      o.lines.forEach(function (l) { var v = vitBySku[l.sku]; if (v && v.ingrId === ingrId) t += l.qty * v.baseUnitsPerCase; });
    });
    return r2(t);
  }

  // ---------- catering demand ----------
  function catCfg() { return st.catCfg; }
  function saveCatCfg(c) { st.catCfg = c; save(); }
  // ingredient need of one catering order: { ingrId: { qty, lines:[{ item, trays, per, qty }] } }
  function orderIngredients(o) {
    var out = {};
    (o.items || []).forEach(function (it) {
      S.explode('MENU', String(it.posId)).ingredients.forEach(function (g) {
        var r = out[g.id] || (out[g.id] = { id: g.id, name: g.name, unit: g.unit, qty: 0, cost: 0, lines: [] });
        var q = g.qty * it.qty * (1 + (+st.catCfg.bufferPct || 0) / 100);
        r.qty += q; r.cost += (g.cost || 0) * it.qty;
        r.lines.push({ item: it.name, trays: it.qty, per: g.qty, qty: q });
      });
    });
    return out;
  }
  function cateringOrders() {
    return S.orders().filter(function (o) { return (o.items || []).length; }).map(function (o) { return Object.assign({ prepDate: S.prepDateOf(o) }, o); });
  }
  // catering per ingredient for orders with prep date in [from, to)
  function cateringNeed(from, to) {
    var need = {};
    cateringOrders().forEach(function (o) {
      if (o.prepDate < from || o.prepDate >= to) return;
      var oi = orderIngredients(o);
      Object.keys(oi).forEach(function (id) {
        var r = need[id] || (need[id] = { qty: 0, orders: [] });
        r.qty += oi[id].qty;
        r.orders.push({ id: o.id, name: o.name, prepDate: o.prepDate, when: o.when, qty: oi[id].qty, lines: oi[id].lines });
      });
    });
    return need;
  }

  // ---------- suggested order for one supplier ----------
  // Returns per-item rows + the catering orders it covers, for the selected delivery date.
  function suggest(sid) {
    var D = selDelivery(sid), today = S.today();
    if (!D) return { delivery: null, rows: [], orders: [], late: [] };
    var H = deliveryAfter(sid, D), fct$ = fctBetween(S.addDays(today, 1), H);
    var cat = st.catCfg.enabled ? cateringNeed(D, H) : {};
    var late = st.catCfg.enabled ? cateringNeed(S.addDays(today, 1), D) : {};
    var orderIds = {}, lateIds = {};
    var rows = vits.filter(function (v) { return v.supplierId === sid; }).map(function (v0) {
      var v = vitCfg(v0), s = site(v.ingrId), u = upt[v.ingrId] || 0, prim = primaryVit(v.ingrId);
      var isPrim = !!prim && prim.sku === v.sku;
      var usage = r2(u / 1000 * fct$), tr = inTransit(v.ingrId, H), oh = s.onHand;
      var c = isPrim && cat[v.ingrId] ? cat[v.ingrId] : null, cq = c ? c.qty : 0;
      var lt = isPrim && late[v.ingrId] ? late[v.ingrId] : null;
      if (c) c.orders.forEach(function (o) { orderIds[o.id] = true; });
      if (lt) lt.orders.forEach(function (o) { lateIds[o.id] = true; });
      var regBase, regCases, allCases;
      if (s.orderType === 'NONE') {          // "Suggest order based on: None" - no regular suggestion, catering still counts
        regCases = 0; regBase = 0;
        allCases = cq ? Math.ceil(r2(cq / v.baseUnitsPerCase)) : 0;
      } else if (s.orderType === 'PAR') {
        regCases = oh + tr - usage > s.minPar ? 0 : +s.reorder || 0;
        allCases = regCases + (cq ? Math.ceil(cq / v.baseUnitsPerCase) : 0);
        regBase = regCases * v.baseUnitsPerCase;
      } else {
        regBase = usage - (oh + tr);
        regCases = Math.max(0, Math.ceil(r2(regBase / v.baseUnitsPerCase)));
        allCases = Math.max(0, Math.ceil(r2((usage + cq - (oh + tr)) / v.baseUnitsPerCase)));
      }
      return {
        sku: v.sku, v: v, ingr: ingr(v.ingrId), site: s, upt: r2(u), usage: usage, onHand: oh, inTransit: tr,
        onHandCases: r2(oh / v.baseUnitsPerCase), regCases: regCases, catQty: r2(cq), catCases: Math.max(0, allCases - regCases),
        grossCatCases: cq ? Math.ceil(r2(cq / v.baseUnitsPerCase)) : 0, totalCases: allCases,
        cat: c, late: lt, isPrimary: isPrim, otherPrimary: !isPrim && prim ? prim : null,
        avgOrder: avgOrder(v.sku)
      };
    });
    var co = cateringOrders();
    return {
      delivery: D, horizon: H, fct: fct$, rows: rows,
      orders: co.filter(function (o) { return orderIds[o.id]; }),
      late: co.filter(function (o) { return lateIds[o.id]; }),
      windowOrders: co.filter(function (o) { return o.prepDate >= D && o.prepDate < H; })
    };
  }
  // ---------- usage & coverage (proposed algorithm, one ingredient) ----------
  // Splits what is on hand into DAILY use (UPT x forecast $) and CATERING use (orders by prep date), day by day:
  //   A = tomorrow .. day before the next delivery D   -> must be covered by on hand + in transit
  //   B = D .. H (the delivery after D)                -> must be covered by the order that arrives on D
  //   order (base) = dailyA + catA + dailyB + catB - (on hand + in transit)    (catering before D also eats on hand)
  //   regular cases = ceil(max(0, dailyA + dailyB - on hand - in transit) / case);  catering cases = total - regular
  function coverage(ingrId, withCat) {
    var v = primaryVit(ingrId); if (!v) return null;
    v = vitCfg(v);
    var sid = v.supplierId, D = selDelivery(sid); if (!D) return null;
    var H = deliveryAfter(sid, D), today = S.today(), tom = S.addDays(today, 1), u = upt[ingrId] || 0, s = site(ingrId), g = ingr(ingrId);
    var cal = deliveryDates(sid, 6).find(function (x) { return x.date === D; }) || {};
    var useCat = withCat && st.catCfg.enabled, catBy = {};
    if (useCat) cateringOrders().forEach(function (o) {
      if (o.prepDate < tom || o.prepDate > H) return;
      var oi = orderIngredients(o)[ingrId]; if (!oi) return;
      (catBy[o.prepDate] = catBy[o.prepDate] || []).push({ id: o.id, name: o.name, qty: oi.qty, when: o.when });
    });
    var arr = {};
    st.orders.forEach(function (o) {
      if (o.status !== 'Submitted' || o.delivery <= today || o.delivery > H) return;
      o.lines.forEach(function (l) { var x = vitBySku[l.sku]; if (x && x.ingrId === ingrId) arr[o.delivery] = (arr[o.delivery] || 0) + l.qty * x.baseUnitsPerCase; });
    });
    var days = [], A = { daily: 0, cat: 0, inTr: 0 }, B = { daily: 0, cat: 0, inTr: 0 }, runOut = null;
    for (var d = tom; d <= H; d = S.addDays(d, 1)) {
      var f = fct(d), du = r2(u * f / 1000), cl = catBy[d] || [], cu = r2(cl.reduce(function (t, x) { return t + x.qty; }, 0)), inn = r2(arr[d] || 0);
      var seg = d < D ? A : B;
      seg.daily += du; seg.inTr += inn;
      // catering prepped on H belongs to the next order, as in Suggested Qty
      if (d < H) seg.cat += cu; else { cu = 0; cl = []; }
      days.push({ date: d, fct: f, daily: du, cat: cu, catOrders: cl, inbound: inn, isD: d === D, isH: d === H });
    }
    ['daily', 'cat', 'inTr'].forEach(function (k) { A[k] = r2(A[k]); B[k] = r2(B[k]); });
    var avail = r2(s.onHand + A.inTr + B.inTr), cs = v.baseUnitsPerCase;
    var leftAtD = r2(s.onHand + A.inTr - A.daily - A.cat);
    var need = r2(A.daily + A.cat + B.daily + B.cat - avail), regNeed = r2(A.daily + B.daily - avail);
    var total = Math.max(0, Math.ceil(r2(need / cs))), reg = Math.max(0, Math.ceil(r2(regNeed / cs)));
    // running on hand: the suggested order arrives on D
    var bal = s.onHand;
    days.forEach(function (x) {
      x.order = x.isD ? r2(total * cs) : 0;
      bal = r2(bal + x.inbound + x.order - x.daily - x.cat); x.close = bal;
      if (bal < 0 && x.date < D && !runOut) runOut = x.date;
    });
    return { ingr: g, v: v, supplier: supplier(sid), D: D, H: H, cut: cal, onHand: s.onHand, upt: r2(u), A: A, B: B, avail: avail,
      leftAtD: leftAtD, need: need, totalCases: total, regCases: Math.min(reg, total), catCases: total - Math.min(reg, total),
      shortBeforeD: leftAtD < 0, runOut: runOut, days: days, hasCat: A.cat > 0 || B.cat > 0 };
  }
  function avgOrder(sku) {
    var from = S.addDays(S.today(), -28), n = 0, q = 0;
    st.orders.forEach(function (o) { if (o.orderedOn >= from) o.lines.forEach(function (l) { if (l.sku === sku) { n++; q += l.qty; } }); });
    return n ? r2(q / n) : null;
  }

  // Where a catering order's ingredients should come from: for each ingredient the primary supplier item and
  // the LAST delivery of that supplier that still arrives on or before the prep date (cut-off not passed).
  function planForOrder(o) {
    var oi = orderIngredients(o), out = [];
    Object.keys(oi).forEach(function (id) {
      var g = oi[id], v = primaryVit(id), s = site(id);
      if (!v) { out.push({ ingr: g, v: null }); return; }
      var dl = deliveryDates(v.supplierId, 10).filter(function (x) { return x.date <= o.prepDate; });
      var d = dl.length ? dl[dl.length - 1] : null;
      var inCart = st.cart.filter(function (c) { return c.sku === v.sku && (c.orders || []).indexOf(o.id) >= 0; }).reduce(function (t, c) { return t + (c.catQty || c.qty); }, 0);
      var ordered = st.orders.filter(function (x) { return x.status !== 'Cancelled'; }).reduce(function (t, x) {
        return t + x.lines.filter(function (l) { return l.sku === v.sku && (l.orders || []).indexOf(o.id) >= 0; }).reduce(function (a, l) { return a + (l.catQty || l.qty); }, 0);
      }, 0);
      out.push({ ingr: g, v: vitCfg(v), supplier: supplier(v.supplierId), delivery: d, cases: Math.ceil(r2(g.qty / v.baseUnitsPerCase)), onHand: s.onHand, inCart: inCart, ordered: ordered });
    });
    return out.sort(function (a, b) { return (a.supplier ? a.supplier.name : 'z').localeCompare(b.supplier ? b.supplier.name : 'z') || a.ingr.name.localeCompare(b.ingr.name); });
  }
  function orderStatus(o) {
    var p = planForOrder(o).filter(function (x) { return x.v; });
    if (!p.length) return { k: 'none', l: 'No recipe' };
    var done = p.filter(function (x) { return x.ordered >= x.cases; }).length, cart = p.filter(function (x) { return x.ordered + x.inCart >= x.cases; }).length;
    if (done === p.length) return { k: 'ok', l: 'Ordered' };
    if (cart === p.length) return { k: 'cart', l: 'In cart' };
    if (done || cart) return { k: 'part', l: 'Partly ordered' };
    return { k: 'todo', l: 'Not ordered' };
  }

  // ---------- cart ----------
  // line: { sku, supplierId, qty, kind: 'reg'|'cat'|'mix', catQty, orders:[catering order ids] }
  function cart() { return st.cart; }
  function cartAdd(line) {
    var ex = st.cart.find(function (c) { return c.sku === line.sku && c.kind === line.kind; });
    if (ex) { ex.qty = line.replace ? line.qty : ex.qty + line.qty; ex.catQty = (line.replace ? 0 : ex.catQty || 0) + (line.catQty || 0); ex.orders = uniq((ex.orders || []).concat(line.orders || [])); if (line.sugg != null) ex.sugg = line.sugg; }
    else st.cart.push({ sku: line.sku, supplierId: vitBySku[line.sku].supplierId, qty: line.qty, kind: line.kind || 'reg', catQty: line.catQty || 0, orders: line.orders || [], sugg: line.sugg == null ? null : line.sugg });
    if (line.delivery) st.deliv[vitBySku[line.sku].supplierId] = line.delivery;
    st.cart = st.cart.filter(function (c) { return c.qty > 0; });
    save();
  }
  function cartSet(i, q) { st.cart[i].qty = Math.max(0, q); if (st.cart[i].catQty > st.cart[i].qty) st.cart[i].catQty = st.cart[i].qty; st.cart = st.cart.filter(function (c) { return c.qty > 0; }); save(); }
  function cartRemove(i) { st.cart.splice(i, 1); save(); }
  function cartClear(sid) { st.cart = sid ? st.cart.filter(function (c) { return c.supplierId !== sid; }) : []; save(); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  // ---------- orders / invoices ----------
  var poSeq = function () { st.po = (st.po || 54200) + 1; return String(st.po).padStart(10, '0'); };
  function checkout(sid, note) {
    var lines = st.cart.filter(function (c) { return c.supplierId === sid; });
    if (!lines.length) return null;
    var D = selDelivery(sid);
    var o = { po: poSeq(), supplierId: sid, orderedOn: S.today(), delivery: D, status: 'Submitted', note: note || '', inv: 'Pending',
      lines: lines.map(function (c) { var v = vitCfg(vitBySku[c.sku]); return { sku: c.sku, name: v.name, price: v.price, caseDesc: v.caseDesc + ' (' + v.packs + ' x ' + v.packQty + ' ' + v.packUnit + ')', qty: c.qty, kind: c.kind, catQty: c.catQty || 0, orders: c.orders || [] }; }),
      audit: [{ at: new Date().toISOString(), by: 'You', what: 'Created' }] };
    o.total = r2(o.lines.reduce(function (t, l) { return t + l.price * l.qty; }, 0));
    st.orders.unshift(o); cartClear(sid); save();
    return o;
  }
  function receive(po) {
    var o = st.orders.find(function (x) { return x.po === po; });
    if (!o || o.inv === 'Finalized') return;
    o.inv = 'Finalized'; o.status = 'Received'; o.received = S.today();
    o.lines.forEach(function (l) { var v = vitBySku[l.sku]; if (v) site(v.ingrId).onHand = r2(site(v.ingrId).onHand + l.qty * v.baseUnitsPerCase); });
    o.audit.push({ at: new Date().toISOString(), by: 'You', what: 'Invoice received' });
    save();
  }
  function cancel(po, reason) { var o = st.orders.find(function (x) { return x.po === po; }); if (o) { o.status = 'Cancelled'; o.inv = '-'; o.cancelReason = reason || ''; o.audit.push({ at: new Date().toISOString(), by: 'You', what: 'Cancelled' }); save(); } }

  // ---------- seed ----------
  function seed() {
    var s = { v: 3, cal: {}, deliv: {}, site: {}, vit: {}, cart: [], orders: [], po: 54100,
      catCfg: { enabled: true, display: 'combined', bufferPct: 0, warnLate: true, prepBy: 'prep' },
      guides: [] };
    SUPPLIERS.forEach(function (x) {
      s.cal[x.id] = DOW.map(function (n, i) { return { on: x.days.indexOf(i) >= 0, type: 'AM', offset: 1, cutMin: 17 * 60 }; });
    });
    st = s;
    // history: ~6 weeks of orders, finalized, a couple still pending
    var t = S.today();
    for (var w = 6; w >= 0; w--) {
      SUPPLIERS.forEach(function (x, si) {
        if (x.id === '05' && w % 2) return;
        var od = S.addDays(t, -w * 7 - (si % 3) - 1), dd = S.addDays(od, 1 + (si % 2));
        var mine = vits.filter(function (v) { return v.supplierId === x.id; });
        var lines = mine.filter(function (v) { return h01(v.sku + w) < 0.65; }).map(function (v) {
          return { sku: v.sku, name: v.name, price: v.price, caseDesc: v.caseDesc + ' (' + v.packs + ' x ' + v.packQty + ' ' + v.packUnit + ')', qty: 1 + Math.floor(h01(v.sku + 'q' + w) * 3), kind: 'reg', catQty: 0, orders: [] };
        });
        if (!lines.length) return;
        var pending = dd >= t;
        s.orders.push({ po: String(++s.po).padStart(10, '0'), supplierId: x.id, orderedOn: od, delivery: dd, status: pending ? 'Submitted' : 'Received', inv: pending ? 'Pending' : 'Finalized', note: '', lines: lines,
          total: r2(lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0)), audit: [{ at: od + 'T15:02', by: 'Store Manager', what: 'Created' }] });
      });
    }
    s.orders.sort(function (a, b) { return a.orderedOn < b.orderedOn ? 1 : -1; });
    s.guides = [
      { id: 'g1', name: 'Weekly Produce', items: vits.filter(function (v) { return v.supplierId === '01'; }).slice(0, 8).map(function (v) { return { sku: v.sku, qty: 2 }; }) },
      { id: 'g2', name: 'Catering Essentials', isNew: true, items: vits.filter(function (v) { return /tray|mozzarella|parmigiano|ricotta|mascarpone/i.test(v.ingrName) && v.cateringPrimary; }).map(function (v) { return { sku: v.sku, qty: 1 }; }) }
    ];
    return s;
  }
  function supplier(id) { var x = SUPPLIERS.find(function (s) { return s.id === id; }); return x ? Object.assign({}, x, st.sup && st.sup[id] || {}) : null; }
  function saveSupplier(id, patch) { st.sup = st.sup || {}; st.sup[id] = Object.assign(st.sup[id] || {}, patch); save(); }
  function saveCal(id, cal) { st.cal[id] = cal; save(); }


  // ---------- order guides (edit) ----------
  function saveGuide(g) {
    var i = st.guides.findIndex(function (x) { return x.id === g.id; });
    if (!g.id) { st.gseq = (st.gseq || 10) + 1; g.id = 'g' + st.gseq; }
    if (i >= 0) st.guides[i] = g; else st.guides.push(g);
    save(); return g;
  }
  function deleteGuide(id) { st.guides = st.guides.filter(function (x) { return x.id !== id; }); save(); }
  function copyGuide(id) { var g = st.guides.find(function (x) { return x.id === id; }); if (!g) return null; return saveGuide({ name: g.name + ' (copy)', items: g.items.map(function (it) { return Object.assign({}, it); }) }); }

  // ---------- price history (deterministic, for the Price Trend report) ----------
  function priceOn(sku, iso) {
    var v = vitBySku[sku]; if (!v) return 0;
    var wk = Math.floor((new Date(S.today() + 'T00:00') - new Date(iso + 'T00:00')) / (7 * 864e5));
    if (wk <= 0) return vitCfg(v).price;
    return r2(vitCfg(v).price * (1 + (h01(sku + 'p' + wk) - 0.55) * 0.08));
  }

  // ---------- credit memos, low inventory alerts, users ----------
  function ensureExtra() {
    var ch = false;
    if (!st.credits) {
      var fin = st.orders.filter(function (o) { return o.inv === 'Finalized'; });
      st.creditSeq = 5900;
      st.credits = fin.length ? [{ id: 'cm1', no: 'AG-' + (++st.creditSeq), supplierId: fin[0].supplierId, po: fin[0].po, invoice: fin[0].po.replace(/^0+/, ''), auth: '', created: S.addDays(S.today(), -1), status: 'Created', type: 'Manual', note: 'Short delivered', lines: [{ sku: fin[0].lines[0].sku, qty: 1, price: fin[0].lines[0].price }], audit: [{ at: S.addDays(S.today(), -1) + 'T10:12', by: 'Store Manager', what: 'Created' }] }] : [];
      ch = true;
    }
    if (!st.alerts) { st.alerts = []; ch = true; }
    if (!st.users) {
      st.users = [
        { id: 'u1', first: 'Jordan', last: 'Reyes', email: 'jordan.reyes@example.com', phone: '', active: true, home: true },
        { id: 'u2', first: 'Priya', last: 'Nair', email: 'priya.nair@example.com', phone: '', active: true },
        { id: 'u3', first: 'Sam', last: 'Okafor', email: 'sam.okafor@example.com', phone: '', active: false }
      ];
      var d0 = S.addDays(S.today(), -12) + 'T11:35';
      st.uaudit = [
        { at: d0, user: 'u1', by: 'Admin User', what: 'User Created.', prev: '-', next: 'Jordan' },
        { at: d0, user: 'u1', by: 'Admin User', what: 'Employee Type Updated.', prev: '-', next: 'Manager' },
        { at: d0, user: 'u1', by: 'Admin User', what: 'Site Created.', prev: '-', next: S.siteName },
        { at: S.addDays(S.today(), -5) + 'T09:10', user: 'u2', by: 'Jordan Reyes', what: 'User Created.', prev: '-', next: 'Priya' },
        { at: S.addDays(S.today(), -3) + 'T16:40', user: 'u3', by: 'Jordan Reyes', what: 'User Deactivated.', prev: 'Active', next: 'Inactive' }
      ];
      ch = true;
    }
    if (ch) save();
  }
  function addCredit(sid, date) {
    st.creditSeq = (st.creditSeq || 5900) + 1;
    var c = { id: 'cm' + st.creditSeq, no: 'AG-' + st.creditSeq, supplierId: sid, po: '', invoice: '', auth: '', created: date || S.today(), status: 'Created', type: 'Manual', note: '', lines: [], audit: [{ at: new Date().toISOString(), by: 'You', what: 'Created' }] };
    st.credits.unshift(c); save(); return c;
  }
  function credit(id) { return st.credits.find(function (c) { return c.id === id; }); }
  function saveCredit(id, patch) { var c = credit(id); if (c) { Object.assign(c, patch); c.audit.push({ at: new Date().toISOString(), by: 'You', what: patch.status === 'Finalized' ? 'Finalized' : 'Updated' }); save(); } return c; }
  function deleteCredit(id) { st.credits = st.credits.filter(function (c) { return c.id !== id; }); save(); }
  function creditTotal(c) { return r2(c.lines.reduce(function (t, l) { return t + l.price * l.qty; }, 0)); }
  function saveAlerts(list) { st.alerts = list; save(); }
  function saveUser(u) { var i = st.users.findIndex(function (x) { return x.id === u.id; }); if (i >= 0) st.users[i] = u; else { u.id = 'u' + (st.users.length + 1 + Math.floor(Math.random() * 1000)); st.users.push(u); } st.uaudit.push({ at: new Date().toISOString().slice(0, 16), user: u.id, by: 'You', what: i >= 0 ? 'User Updated.' : 'User Created.', prev: '-', next: u.first }); save(); return u; }

  if (!st.guides) st = seed();
  ensureExtra();
  return {
    DOW: DOW, suppliers: function () { return SUPPLIERS.map(function (x) { return supplier(x.id); }); }, supplier: supplier, saveSupplier: saveSupplier,
    vits: function (sid) { return vits.filter(function (v) { return !sid || v.supplierId === sid; }).map(vitCfg); }, vit: function (sku) { return vitBySku[sku] ? vitCfg(vitBySku[sku]) : null; },
    saveVit: saveVit, vitsByIngr: function (id) { return (vitsByIngr[id] || []).map(vitCfg); }, primaryVit: primaryVit,
    cal: calOf, saveCal: saveCal, deliveryDates: deliveryDates, deliveryAfter: deliveryAfter, selDelivery: selDelivery, setDelivery: setDelivery,
    site: site, saveSite: saveSite, upt: function (id) { return upt[id] || 0; }, fct: fct, fctBetween: fctBetween,
    suggest: suggest, coverage: coverage, cateringOrders: cateringOrders, orderIngredients: orderIngredients, cateringNeed: cateringNeed, planForOrder: planForOrder, orderStatus: orderStatus,
    catCfg: catCfg, saveCatCfg: saveCatCfg,
    cart: cart, cartAdd: cartAdd, cartSet: cartSet, cartRemove: cartRemove, cartClear: cartClear,
    orders: function () { return st.orders; }, order: function (po) { return st.orders.find(function (o) { return o.po === po; }); }, checkout: checkout, receive: receive, cancel: cancel,
    guides: function () { return st.guides; }, guide: function (id) { return st.guides.find(function (g) { return g.id === id; }); }, saveGuide: saveGuide, deleteGuide: deleteGuide, copyGuide: copyGuide, inTransit: inTransit,
    priceOn: priceOn, credits: function () { return st.credits; }, credit: credit, addCredit: addCredit, saveCredit: saveCredit, deleteCredit: deleteCredit, creditTotal: creditTotal,
    alerts: function () { return st.alerts; }, saveAlerts: saveAlerts, users: function () { return st.users; }, saveUser: saveUser, uaudit: function () { return st.uaudit; },
    catOf: catOf,
    reset: reset
  };
})(window.Store);
