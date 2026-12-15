// Zip Ordering app + its App Settings, with CATERING added to the suggested order in three versions:
//   V1 "separate"  - regular Suggested Qty untouched; a Catering section per delivery lists what to add
//   V2 "combined"  - Include Catering toggle: ON = catering folded into Suggested Qty (with breakdown),
//                    OFF = the V1 section (same pattern as the Prep Sheet)
//   V3 "first"     - catering-first: Catering Orders page, one order -> ingredients -> supplier/delivery -> cart
// The version is the "Show catering as" setting (Zip Ordering settings > Catering Ordering); the VERSION pill
// at the bottom of every ordering screen switches it for a demo. Loaded after settings.js, before app.js.
window.PmixOrdering = function (ctx, UI) {
  var I = ctx.I, S = ctx.S, O = window.OrdStore, esc = ctx.esc, money = ctx.money, toast = ctx.toast;
  function P() { return ctx.params(); }
  function render() { ctx.render(); }
  function n2(n) { return (Math.round((+n || 0) * 100) / 100).toFixed(2); }
  function q2(n) { var x = Math.round((+n || 0) * 100) / 100; return String(x % 1 ? x.toFixed(2) : x); }
  function enc(s) { return encodeURIComponent(s); }
  function fd(iso) { if (!iso) return '-'; var p = iso.split('-'); return p[1] + '/' + p[2] + '/' + p[0]; }
  function dl(iso) { return O.DOW[new Date(iso + 'T00:00').getDay()].slice(0, 3) + ' ' + fd(iso).slice(0, 5); }
  function dlong(iso) { return O.DOW[new Date(iso + 'T00:00').getDay()] + ' - ' + fd(iso); }
  function tm(min) { var h = Math.floor(min / 60), m = min % 60; return (h % 12 || 12) + ':' + S.pad(m) + (h >= 12 ? ' PM' : ' AM'); }
  function ver() { return O.catCfg().display; }                      // 'separate' | 'combined' | 'first'
  var VER = { separate: 'V1', combined: 'V2', first: 'V3' };
  var VNAME = { separate: 'Separate section', combined: 'Combined + toggle', first: 'Catering-first' };
  var newTag = '<span class="new-tag">NEW</span>';

  // ---------- screen state ----------
  var ui = { catOff: {}, catDDOpen: false, qOpen: false, sid: '01', tab: 'suppliers', guide: 'g1', q: '', qty: {}, inclCat: localStorage.getItem('pmix.ordIncl') !== '0', catOpen: true, modal: null, invView: 'items', rep: 'next7' };
  function sel() { var p = P(); if (p.sid) ui.sid = p.sid; return ui.sid; }

  // ======================================================================
  // shared bits
  // ======================================================================
  function verSwitch() {
    var v = ver();
    return '<div class="ver-switch no-print" title="Prototype only - switches Zip Ordering settings > Catering Ordering > Show catering as"><span class="lbl">CATERING VERSION</span><span class="seg">' +
      ['separate', 'combined', 'first'].map(function (k) { return '<button class="' + (k === v ? 'on' : '') + '" data-act="ord-ver" data-v="' + k + '"><b>' + VER[k] + '</b> ' + VNAME[k] + '</button>'; }).join('') + '</span></div>';
  }
  function modal() {
    if (!ui.modal) return '';
    return '<div class="overlay" data-act="ord-modal-x"></div><div class="ord-modal' + (ui.modal.wide ? ' wide' : '') + (ui.modal.cls ? ' ' + ui.modal.cls : '') + '">' + (ui.modal.title ? '<div class="om-head">' + (ui.modal.cls === 'warn' ? I('clock', 'sm') : '') + '<b>' + ui.modal.title + '</b><span class="spacer"></span><button class="om-x" data-act="ord-modal-x">' + I('x', 'sm') + '</button></div>' : '') + '<div class="om-body">' + ui.modal.body + '</div>' + (ui.modal.foot ? '<div class="om-foot">' + ui.modal.foot + '</div>' : '') + '</div>';
  }
  function page(inner) { return inner + modal() + verSwitch(); }
  function catChip(n, title) { return n ? '<span class="cat-chip"' + (title ? ' data-tip="' + esc(title) + '"' : '') + '>' + I('utensils', 'xs') + q2(n) + ' catering</span>' : ''; }
  function supName(id) { var s = O.supplier(id); return s ? s.name : id; }
  function head(icon, title, right) { return '<div class="card-head">' + I(icon) + '<h1>' + title + '</h1><span class="spacer"></span>' + (right || '') + '</div>'; }
  function stChip(s) { return '<span class="st-chip ' + s.k + '">' + s.l + '</span>'; }

  // breakdown popup for a catering need (same look as the Prep Sheet popup)
  function needTip(r) {
    if (!r.cat) return '';
    var rows = r.cat.orders.map(function (o) {
      return '<div class="tip-ord"><div class="tip-h">' + esc(o.name) + ' <span class="muted">· prep ' + dl(o.prepDate) + '</span></div>' +
        o.lines.map(function (l) { return '<div>' + l.trays + ' &times; ' + esc(l.item) + ' <span class="muted">&times; ' + q2(l.per) + '</span> = ' + q2(l.qty) + ' ' + esc(r.ingr.unit) + '</div>'; }).join('') + '</div>';
    }).join('');
    return '<div class="tip-t">Catering need · ' + esc(r.ingr.name) + '</div>' + rows +
      '<div class="tip-tot">Need <b>' + q2(r.catQty) + ' ' + esc(r.ingr.unit) + '</b> · case = ' + q2(r.v.baseUnitsPerCase) + ' ' + esc(r.ingr.unit) + '</div>' +
      '<div class="tip-tot">Regular <b>' + r.regCases + '</b> + Catering <b>' + r.catCases + '</b> = <b>' + r.totalCases + '</b> case(s)' + (r.grossCatCases !== r.catCases ? '<div class="muted">On hand left over after regular usage covers ' + (r.grossCatCases - r.catCases) + ' case(s) of catering</div>' : '') + '</div>';
  }

  // ======================================================================
  // Ordering (Suppliers / Order Guides) + Order Summary
  // ======================================================================
  function renderOrdering() {
    var p = P(); if (p.tab) ui.tab = p.tab; if (p.g) ui.guide = p.g;
    var main = ui.tab === 'guides' ? guideTable() : supplierTable();
    return page('<div class="ord-wrap"><section class="card ord-main">' + main + '</section>' + cartPanel() + '</div>');
  }
  function topTabs(right) {
    return '<div class="ord-tabs"><a class="dt-tab' + (ui.tab === 'suppliers' ? ' on' : '') + '" href="#/ord/ordering?tab=suppliers">' + I('truck', 'sm') + 'Suppliers</a>' +
      '<a class="dt-tab' + (ui.tab === 'guides' ? ' on' : '') + '" href="#/ord/ordering?tab=guides">' + I('cart', 'sm') + 'Order Guides</a><span class="spacer"></span>' + (right || '') + '</div>';
  }
  function supplierTable() {
    var sid = sel(), sup = O.supplier(sid), sg = O.suggest(sid), v = ver(), incl = v === 'combined' && ui.inclCat && O.catCfg().enabled;
    var dates = O.deliveryDates(sid, 6), cur = dates.find(function (d) { return d.date === sg.delivery; });
    var catRows = sg.rows.filter(function (r) { return r.cat; });
    var allRows = sg.rows.filter(function (r) { return r.v.active && r.v.orderActive; });
    var catList = []; allRows.forEach(function (r) { if (catList.indexOf(r.v.category) < 0) catList.push(r.v.category); }); catList.sort();
    var rows = allRows.filter(function (r) { return !ui.catOff[r.v.category] && (!ui.q || (r.v.name + ' ' + r.sku).toLowerCase().indexOf(ui.q.toLowerCase()) >= 0); });
    var nSel = catList.filter(function (c) { return !ui.catOff[c]; }).length;
    var catDD = '<div class="cat-dd"><button class="cat-dd-btn" data-act="ord-catdd">' + nSel + ' Category selected<span>' + I('filter', 'xs') + '</span></button>' + (ui.catDDOpen ? '<div class="cat-dd-menu"><label><input type="checkbox" data-ocat="__all"' + (nSel === catList.length ? ' checked' : '') + '> Select All</label>' + catList.map(function (c) { return '<label><input type="checkbox" data-ocat="' + esc(c) + '"' + (ui.catOff[c] ? '' : ' checked') + '> ' + esc(c) + '</label>'; }).join('') + '</div>' : '') + '</div>';
    var cart = O.cart();
    var supSel = '<select class="select sup-sel" id="ordSup">' + O.suppliers().filter(function (s) { return O.vits(s.id).length; }).map(function (s) { return '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>';
    var inclSw = v === 'combined' ? '<label class="incl-cat no-print" title="On: catering is added into Suggested Qty. Off: catering is shown in its own section."><span>Include Catering</span><button type="button" class="inc-sw' + (ui.inclCat ? ' on' : '') + '" data-act="ord-incl"><span class="lbl">' + (ui.inclCat ? 'ON' : 'OFF') + '</span></button></label>' : '';
    var right = inclSw + '<button class="btn primary" data-act="ord-last">' + I('plus', 'sm') + 'Last Order</button><button class="btn primary" data-act="ord-addall">' + I('cart', 'sm') + 'Add All</button><button class="btn ghost" data-act="na">' + I('gear', 'sm') + '</button>';
    var banner = '';
    if (O.catCfg().enabled && v === 'first' && sg.windowOrders.length) {
      banner = '<div class="cat-banner">' + I('utensils', 'sm') + '<span><b>' + sg.windowOrders.length + ' catering order' + (sg.windowOrders.length > 1 ? 's' : '') + '</b> prepped in this delivery window need ingredients from ' + esc(sup.name) + '. Catering is ordered from <a class="lnk" href="#/ord/catering">Catering Orders</a> (not added to Suggested Qty here).</span>' + lateWarn(sg) + '</div>';
    } else if (O.catCfg().enabled && v === 'first' && sg.late.length) {
      banner = '<div class="cat-banner">' + lateWarn(sg) + '</div>';
    }
    var catSec = (O.catCfg().enabled && (v === 'separate' || (v === 'combined' && !ui.inclCat))) ? catSection(sg, catRows) : '';
    if (incl && (sg.orders.length || sg.late.length)) {
      catSec = '<div class="inc-sum">' + I('utensils', 'sm') + '<span><b>Catering included</b> in Suggested Qty:</span>' + sg.orders.map(function (o) { return '<span class="ord-chip">' + esc(o.name) + ' · prep ' + dl(o.prepDate) + '</span>'; }).join('') +
        '<span class="muted">' + catRows.length + ' item' + (catRows.length === 1 ? '' : 's') + ' affected - hover a highlighted Suggested Qty</span>' + lateWarn(sg) + '</div>';
    }
    var body = rows.map(function (r) {
      var inCart = cart.find(function (c) { return c.sku === r.sku && c.kind !== 'cat'; });
      var sugg = incl ? r.totalCases : r.regCases;
      var val = ui.qty[r.sku] != null ? ui.qty[r.sku] : sugg;
      var tip = '<div class="tip-t">Analysis</div><table class="tip-tbl"><tr><th>UPD</th><th>On hand</th><th>Last count</th><th>Count date</th></tr><tr><td>' + n2(r.upt / 1000) + '</td><td>' + q2(r.onHandCases) + ' ' + esc(r.v.caseDesc) + '</td><td>' + q2(r.onHand) + ' ' + esc(r.ingr.unit) + '</td><td>' + fd(r.site.lastCount) + '</td></tr></table>' +
        (r.cat ? '<div class="tip-tot">Catering need ' + q2(r.catQty) + ' ' + esc(r.ingr.unit) + '</div>' : '') + (r.otherPrimary ? '<div class="tip-tot muted">Catering for this ingredient goes to ' + esc(supName(r.otherPrimary.supplierId)) + ' (primary supplier item)</div>' : '');
      var sCell = incl && r.catCases ? '<td class="num has-cat" data-tip="' + esc(needTip(r)) + '"><b>' + sugg + '</b><div class="cat-in">incl. <b>' + r.catCases + '</b> catering</div></td>'
        : '<td class="num">' + sugg + (r.site.orderType === 'PAR' ? ' <span class="par-tag">PAR</span>' : '') + '</td>';
      return '<tr' + (incl && r.catCases ? ' class="row-cat"' : '') + '><td class="left">' + esc(r.v.category) + '</td>' +
        '<td class="left desc"><span class="thumb">' + I(r.v.category === 'Packaging' ? 'box' : r.v.category === 'Produce' ? 'leaf' : 'tag', 'sm') + '</span><span data-tip="' + esc(tip) + '"><span class="nm">' + esc(r.v.name) + '</span><i>' + esc(r.sku) + '</i></span>' + (incl && r.cat ? ' <span class="cat-dot" title="Has catering need">' + I('utensils', 'sm') + '</span>' : '') + '</td>' +
        '<td class="right">' + money(r.v.price) + '</td><td class="num">' + q2(r.onHandCases) + ' <span class="muted">' + esc(r.v.caseDesc) + '</span></td><td class="num">' + n2(r.upt) + '</td>' +
        '<td class="num">' + (r.avgOrder == null ? '-' : n2(r.avgOrder)) + '</td>' + sCell +
        '<td><input class="qty-box" type="number" min="0" step="1" data-oq="' + esc(r.sku) + '" value="' + val + '"></td>' +
        '<td class="nowrap">' + (inCart ? '<button class="btn added" data-act="ord-add" data-sku="' + esc(r.sku) + '">' + I('check', 'sm') + 'Added</button>' : '<button class="btn primary" data-act="ord-add" data-sku="' + esc(r.sku) + '">' + I('plus', 'sm') + 'Add</button>') +
          ' <button class="icon-btn" title="How this was calculated" data-act="ord-why" data-sku="' + esc(r.sku) + '">' + I('analysis', 'sm') + '</button></td></tr>';
    }).join('');
    return topTabs('') +
      '<div class="ord-bar">' + supSel + '<span class="spacer"></span>' + catDD + right + '</div>' +
      banner + catSec +
      '<div class="ord-tbl-wrap"><table class="table ord-tbl"><thead><tr><th class="left">Category</th><th class="left">Description</th><th class="right">Price</th><th>On Hand</th><th>UPT</th><th>Avg. Order</th>' +
      '<th data-tip="' + esc('<div class="tip-t">Suggested Qty</div>Based on horizon date <b>' + fd(sg.horizon) + '</b> (next delivery)<br>Order by <b>' + (cur ? dl(cur.cutDate) + ' ' + tm(cur.cutMin) : '-') + '</b> · forecast ' + money(sg.fct) + (incl ? '<div class="tip-tot">Includes catering prepped ' + fd(sg.delivery) + ' – ' + fd(S.addDays(sg.horizon || sg.delivery, -1)) + '</div>' : '')) + '">Suggested Qty ' + I('analysis', 'xs') + (incl ? '<div class="th-sub">incl. catering</div>' : '') + '</th><th>Quantity</th><th class="atc-h">' + (ui.qOpen ? '<span class="atc-q"><input class="input" id="ordQ" placeholder="Search item" value="' + esc(ui.q) + '"><button class="icon-btn" data-act="ord-qtg">' + I('x', 'xs') + '</button></span>' : 'Add to Cart <button class="icon-btn atc-s" data-act="ord-qtg" title="Search item">' + I('search', 'xs') + '</button>') + '</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="9" class="empty">No items.</td></tr>') + '</tbody></table></div>';
  }
  function lateWarn(sg) {
    if (!O.catCfg().enabled || !O.catCfg().warnLate || !sg.late.length) return '';
    return '<div class="late-line">' + I('clock', 'sm') + '<span><b>Arrives too late for ' + sg.late.length + ' catering order' + (sg.late.length > 1 ? 's' : '') + ':</b> ' + sg.late.map(function (o) { return esc(o.name) + ' (prep ' + dl(o.prepDate) + ')'; }).join(', ') +
      ' is prepped before this delivery. Use on hand, or order it from another supplier item' + (ver() === 'first' ? ' on <a class="lnk" href="#/ord/catering">Catering Orders</a>' : '') + '.</span></div>';
  }
  // V1 (and V2 with the toggle OFF): catering in its own collapsible section
  function catSection(sg, catRows) {
    var open = ui.catOpen;
    var head = '<div class="cat-head" data-act="ord-cat-open">' + I('utensils') + '<b>Catering for this delivery</b>' + newTag +
      '<span class="cat-sum">' + sg.orders.length + ' order' + (sg.orders.length === 1 ? '' : 's') + ' · ' + catRows.length + ' item' + (catRows.length === 1 ? '' : 's') + '</span>' +
      '<span class="muted">Orders prepped ' + dl(sg.delivery) + ' – ' + dl(S.addDays(sg.horizon, -1)) + ' · not added to Suggested Qty</span><span class="spacer"></span>' +
      (catRows.length ? '<button class="btn success" data-act="ord-cat-all">' + I('cart', 'sm') + 'Add all catering</button>' : '') +
      '<button class="icon-btn">' + I(open ? 'chevDown' : 'chevRight') + '</button></div>';
    if (!open) return '<div class="cat-card ord-cat closed">' + head + '</div>';
    if (!catRows.length) return '<div class="cat-card ord-cat">' + head + '<div class="cat-empty">No catering orders need items from this supplier for this delivery.</div></div>';
    var cart = O.cart();
    var body = catRows.map(function (r) {
      var inCart = cart.find(function (c) { return c.sku === r.sku && c.kind === 'cat'; });
      return '<tr><td class="left"><span class="nm">' + esc(r.v.name) + '</span> <i class="muted">' + esc(r.sku) + '</i></td><td class="left">' + esc(r.ingr.name) + '</td>' +
        '<td class="num has-cat" data-tip="' + esc(needTip(r)) + '"><b>' + q2(r.catQty) + '</b> ' + esc(r.ingr.unit) + '</td>' +
        '<td class="num">' + r.grossCatCases + '</td><td class="num">' + r.regCases + '</td><td class="num"><b>' + r.catCases + '</b>' + (r.catCases < r.grossCatCases ? ' <span class="muted" title="Left-over on hand covers part of it">(' + (r.grossCatCases - r.catCases) + ' from on hand)</span>' : '') + '</td>' +
        '<td class="left">' + r.cat.orders.map(function (o) { return '<span class="ord-chip">' + esc(o.name) + '</span>'; }).join('') + '</td>' +
        '<td>' + (inCart ? '<span class="st-chip cart">' + I('check', 'xs') + inCart.qty + ' in cart</span>' : r.catCases ? '<button class="btn primary sm" data-act="ord-cat-add" data-sku="' + esc(r.sku) + '">' + I('plus', 'sm') + 'Add ' + r.catCases + '</button>' : '<span class="muted">Covered</span>') + '</td></tr>';
    }).join('');
    return '<div class="cat-card ord-cat">' + head + '<table class="table cat-tbl"><thead><tr><th class="left">Supplier Item</th><th class="left">Ingredient</th><th>Catering Need</th><th>Cases (need)</th><th>Regular Sugg.</th><th>Cases to add</th><th class="left">For Orders</th><th></th></tr></thead><tbody>' + body + '</tbody></table>' +
      '<div class="cat-foot">Cases to add = (regular usage + catering) − on hand − in transit, minus the regular Suggested Qty. Hover a need to see which orders and menu items it is for.' + lateWarn(sg) + '</div></div>';
  }
  function guideTable() {
    var gs = O.guides(), g = gs.find(function (x) { return x.id === ui.guide; }) || gs[0];
    var cart = O.cart();
    var body = g.items.map(function (it) {
      var v = O.vit(it.sku); if (!v) return '';
      var inCart = cart.find(function (c) { return c.sku === v.sku && c.kind !== 'cat'; });
      var val = ui.qty['g' + v.sku] != null ? ui.qty['g' + v.sku] : it.qty;
      return '<tr><td class="left">' + esc(v.category) + '</td><td class="left desc"><span class="thumb">' + I('tag', 'sm') + '</span><span><span class="nm">' + esc(v.name) + '</span><i>' + esc(v.sku) + ' · ' + esc(supName(v.supplierId)) + '</i></span></td>' +
        '<td class="right">' + money(v.price) + '</td><td class="num">' + q2(O.site(v.ingrId).onHand / v.baseUnitsPerCase) + '</td><td class="num">' + it.qty + '</td>' +
        '<td><input class="qty-box" type="number" min="0" data-oq="g' + esc(v.sku) + '" value="' + val + '"></td>' +
        '<td>' + (inCart ? '<button class="btn added" data-act="ord-add-g" data-sku="' + esc(v.sku) + '">' + I('check', 'sm') + 'Added</button>' : '<button class="btn primary" data-act="ord-add-g" data-sku="' + esc(v.sku) + '">' + I('plus', 'sm') + 'Add</button>') + '</td></tr>';
    }).join('');
    return topTabs('') + '<div class="ord-bar"><select class="select sup-sel" id="ordGuide">' + gs.map(function (x) { return '<option value="' + x.id + '"' + (x.id === g.id ? ' selected' : '') + '>' + esc(x.name) + (x.isNew ? ' (new)' : '') + '</option>'; }).join('') + '</select><span class="spacer"></span><a class="btn ghost" href="#/ord/guides">' + I('list', 'sm') + 'Manage Order Guides</a></div>' +
      (g.isNew ? '<div class="cat-banner">' + I('utensils', 'sm') + '<span>Order guides have <b>fixed</b> quantities - they never change with catering. Use the supplier view or Catering Orders for catering-driven quantities.</span></div>' : '') +
      '<div class="ord-tbl-wrap"><table class="table ord-tbl"><thead><tr><th class="left">Category</th><th class="left">Description</th><th class="right">Price</th><th>On Hand</th><th>Guide Qty</th><th>Quantity</th><th>Add to Cart</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function cartPanel() {
    var cart = O.cart(), groups = {};
    cart.forEach(function (c, i) { (groups[c.supplierId] = groups[c.supplierId] || []).push({ c: c, i: i }); });
    var ids = Object.keys(groups);
    var inner = ids.length ? ids.map(function (sid) {
      var s = O.supplier(sid), lines = groups[sid], total = 0;
      var dates = O.deliveryDates(sid, 6), d = O.selDelivery(sid);
      var rows = lines.map(function (x) {
        var v = O.vit(x.c.sku); total += v.price * x.c.qty;
        return '<div class="cs-line"><span class="nm">' + esc(v.name) + (x.c.kind === 'cat' ? ' <span class="cat-chip">' + I('utensils', 'xs') + 'Catering</span>' : x.c.catQty ? ' ' + catChip(x.c.catQty) : '') + '</span>' +
          '<input class="qty-mini" type="number" min="0" data-cq="' + x.i + '" value="' + x.c.qty + '"><span class="pr">' + money(v.price * x.c.qty) + '</span><button class="icon-btn del" data-act="ord-cart-del" data-i="' + x.i + '">' + I('x', 'sm') + '</button></div>';
      }).join('');
      var minWarn = total < s.minOrder ? '<div class="cs-warn">Below minimum order ' + money(s.minOrder) + '</div>' : '';
      return '<div class="cs-sup"><div class="cs-head"><b>' + esc(s.name) + '</b><span class="spacer"></span><select class="select xs" data-cdlv="' + sid + '">' + dates.map(function (x) { return '<option value="' + x.date + '"' + (x.date === d ? ' selected' : '') + '>' + dlong(x.date) + '</option>'; }).join('') + '</select></div>' + rows +
        '<div class="cs-foot"><span>Item Count: <b>' + lines.length + '</b></span><span class="spacer"></span><span>Total: <b>' + money(total) + '</b></span><a class="btn primary" href="#/ord/checkout?sid=' + sid + '">Checkout ' + I('arrowRight', 'sm') + '</a></div>' + minWarn + '</div>';
    }).join('') : '<div class="cs-empty">' + I('box') + '<div>Cart is empty.</div></div>';
    return '<aside class="card ord-cart"><div class="cs-title">' + I('cart', 'sm') + 'Order Summary<span class="spacer"></span>' + (cart.length ? '<button class="btn danger sm" data-act="ord-cart-clear">Clear All</button>' : '') + '</div>' + inner + '</aside>';
  }
  function whyModal(sku) {
    var v = O.vit(sku), sg = O.suggest(v.supplierId), r = sg.rows.find(function (x) { return x.sku === sku; });
    var catBlock = r.cat ? r.cat.orders.map(function (o) {
      return '<tr><td class="left">' + esc(o.name) + '</td><td>' + fd(o.prepDate) + '</td><td class="left">' + o.lines.map(function (l) { return l.trays + ' × ' + esc(l.item); }).join('<br>') + '</td><td class="num">' + q2(o.qty) + ' ' + esc(r.ingr.unit) + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">' + (r.otherPrimary ? 'Catering for ' + esc(r.ingr.name) + ' is ordered on ' + esc(supName(r.otherPrimary.supplierId)) + ' (primary supplier item).' : 'No catering prepped in this delivery window.') + '</td></tr>';
    var u = r.ingr.unit;
    var body = '<div class="why-grid">' +
      '<div class="why-sec"><div class="why-h">1 · Regular usage (today\'s logic)</div><table class="why"><tr><td>Forecast sales ' + fd(S.addDays(S.today(), 1)) + ' – ' + fd(sg.horizon) + '</td><td>' + money(sg.fct) + '</td></tr>' +
        '<tr><td>UPD (usage per $1, from inventory counts)</td><td>' + (r.upt / 1000).toFixed(5) + ' ' + esc(u) + '</td></tr><tr class="b"><td>Regular usage</td><td>' + q2(r.usage) + ' ' + esc(u) + '</td></tr></table></div>' +
      '<div class="why-sec"><div class="why-h">2 · Stock</div><table class="why"><tr><td>On hand (last count ' + fd(r.site.lastCount) + ')</td><td>' + q2(r.onHand) + ' ' + esc(u) + '</td></tr><tr><td>In transit until ' + fd(sg.horizon) + '</td><td>' + q2(r.inTransit) + ' ' + esc(u) + '</td></tr>' +
        '<tr><td>Order type</td><td>' + (r.site.orderType === 'PAR' ? 'PAR (min ' + q2(r.site.minPar) + ' ' + esc(u) + ', re-order ' + r.site.reorder + ')' : r.site.orderType === 'NONE' ? 'None (only catering is suggested)' : 'Forecasted') + '</td></tr></table></div>' +
      '<div class="why-sec full"><div class="why-h">3 · Catering ' + newTag + ' <span class="muted">orders prepped ' + fd(sg.delivery) + ' – ' + fd(S.addDays(sg.horizon, -1)) + '</span></div><table class="table why-t"><thead><tr><th class="left">Order</th><th>Prep date</th><th class="left">Menu items</th><th>Need</th></tr></thead><tbody>' + catBlock + '</tbody></table></div>' +
      '<div class="why-sec full res"><div class="why-h">4 · Result in cases <span class="muted">(1 case = ' + q2(v.baseUnitsPerCase) + ' ' + esc(u) + ')</span></div>' +
        '<div class="why-eq"><span>Regular: ceil((' + q2(r.usage) + ' − ' + q2(r.onHand) + ' − ' + q2(r.inTransit) + ') ÷ ' + q2(v.baseUnitsPerCase) + ') = <b>' + r.regCases + '</b></span>' +
        '<span>With catering: ceil((' + q2(r.usage) + ' + ' + q2(r.catQty) + ' − ' + q2(r.onHand) + ' − ' + q2(r.inTransit) + ') ÷ ' + q2(v.baseUnitsPerCase) + ') = <b>' + r.totalCases + '</b></span>' +
        '<span class="hl">Catering adds <b>' + r.catCases + '</b> case(s)</span></div></div></div>';
    ui.modal = { title: 'Suggested Qty · ' + esc(v.name), body: body, wide: true };
  }

  // ======================================================================
  // Checkout
  // ======================================================================
  // ======================================================================
  // Historical Orders / Order / Invoices / Invoice
  // ======================================================================
  function catOfOrder(o) { var n = 0; o.lines.forEach(function (l) { n += l.kind === 'cat' ? l.qty : l.catQty || 0; }); return n; }
  function renderOrder() {
    var o = O.order(P().po); if (!o) return page('<section class="card"><div class="card-body empty">Order not found.</div></section>');
    var s = O.supplier(o.supplierId), cats = {};
    o.lines.forEach(function (l) { (l.orders || []).forEach(function (id) { cats[id] = true; }); });
    var rows = o.lines.map(function (l) {
      return '<tr><td class="left">' + esc(l.sku) + '</td><td class="left">' + esc(l.name) + '</td><td class="right">' + money(l.price) + '</td><td>' + esc(l.caseDesc) + '</td><td class="num">' + l.qty + '</td><td>' + (l.kind === 'cat' ? '<span class="cat-chip">' + I('utensils', 'xs') + l.qty + ' catering</span>' : l.catQty ? catChip(l.catQty) : '<span class="muted">-</span>') + '</td><td class="right">' + money(l.price * l.qty) + '</td></tr>';
    }).join('');
    return page('<section class="card">' + head('report', 'Order', (o.status === 'Submitted' ? '<button class="btn" style="background:#f08a2c;color:#fff" data-act="ord-cancel" data-po="' + o.po + '">Cancel Order</button>' : '') + '<button class="btn primary" data-act="ord-audit" data-po="' + o.po + '">' + I('users', 'sm') + 'Audit Trail</button><a class="btn danger" href="#/ord/history">' + I('x', 'sm') + 'Close</a>') +
      '<div class="o-note"><b>Order Note:</b> ' + esc(o.note || '') + '</div>' +
      '<div class="co-meta"><div><span>Submitted To</span><b class="lnk">' + esc(s.name) + '</b></div><div><span>Order Date</span><b>' + fd(o.orderedOn) + '</b></div><div><span>P.O No.</span><b>' + o.po + '</b></div><div><span>Delivery Date</span><b>' + fd(o.delivery) + '</b></div><div><span>Status</span><b>' + o.status + '</b></div>' +
      (Object.keys(cats).length ? '<div><span>Catering ' + newTag + '</span><b>' + Object.keys(cats).map(function (id) { var c = S.orders().find(function (x) { return x.id === id; }); return c ? esc(c.name) : id; }).join(', ') + '</b></div>' : '') + '</div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">SKU No.</th><th class="left">Supplier Item Name</th><th class="right">Price (per case)</th><th>Case Description</th><th>Order Qty.</th><th>Catering</th><th class="right">Total Price</th></tr></thead><tbody>' + rows +
      '<tr class="tot"><td colspan="4"></td><td class="num">Total Cases: <b>' + o.lines.reduce(function (t, l) { return t + l.qty; }, 0) + '</b></td><td></td><td class="right">Total Amount: <b>' + money(o.total) + '</b></td></tr></tbody></table></div><div style="height:12px"></div></section>');
  }
  function renderInvoices() {
    var st = UI.ls('oinv'), all = O.orders().filter(function (o) { return o.status !== 'Cancelled' && UI.matchQ(st, supName(o.supplierId), o.po) && (st.f === 'all' || o.inv === st.f); })
      .sort(function (a, b) { return (a.inv === 'Pending' ? 0 : 1) - (b.inv === 'Pending' ? 0 : 1) || (a.delivery < b.delivery ? 1 : -1); });
    var rows = UI.pageOf(st, all).map(function (o) {
      return '<tr><td class="left"><span class="st-t ' + (o.inv === 'Pending' ? 'submitted' : 'received') + '">' + o.inv + '</span></td><td class="left">' + (o.inv === 'Pending' ? '-' : o.po) + '</td><td class="left">' + esc(supName(o.supplierId)) + '</td>' +
        '<td>' + (o.inv === 'Pending' ? fd(o.delivery) + ' (Exp. Delivery Date)' : fd(o.received || o.delivery)) + '</td><td>' + (o.inv === 'Pending' ? '-' : fd(o.received || o.delivery)) + '</td><td>' + fd(o.delivery) + '</td><td class="right">$ 0.00</td><td class="right">' + money(o.total) + '</td>' +
        '<td><a class="icon-btn edit" href="#/ord/invoice?po=' + o.po + '">' + I('pencil', 'sm') + '</a></td></tr>';
    });
    return page(UI.listCard({ key: 'oinv', title: I('invoice') + ' Invoices', desc: 'Receive deliveries here - receiving adds the cases to on hand, which the next suggested order uses.',
      right: '<button class="btn primary" data-act="na">' + I('plus', 'sm') + 'Add Invoice</button>',
      chips: [['all', 'All'], ['Pending', 'Pending'], ['Finalized', 'Finalized']],
      head: [['Status', 'left'], ['Invoice No.', 'left'], ['Supplier Name', 'left'], ['Received On'], ['Finalized On'], ['Delivery Date'], ['Credit Amount', 'right'], ['Total Amount', 'right'], ['Action(s)', '', false]], rows: rows, total: all.length }));
  }
  function renderInvoice() {
    var o = O.order(P().po); if (!o) return page('<section class="card"><div class="card-body empty">Invoice not found.</div></section>');
    var s = O.supplier(o.supplierId), byCat = ui.invView === 'category';
    var body;
    if (byCat) {
      var g = {};
      o.lines.forEach(function (l) { var v = O.vit(l.sku) || {}; var k = v.category || 'Other'; g[k] = g[k] || { n: 0, t: 0 }; g[k].n++; g[k].t += l.price * l.qty; });
      body = '<table class="table set"><thead><tr><th class="left">GL Code</th><th class="left">Category Name</th><th class="left">Major Category Name</th><th>Total Items</th><th class="right">Total Price($)</th></tr></thead><tbody>' +
        Object.keys(g).map(function (k, i) { return '<tr><td class="left">' + (3200 + i * 7) + '</td><td class="left">' + esc(k) + '</td><td class="left">' + (k === 'Packaging' ? 'Supplies' : 'Food') + '</td><td>' + g[k].n + '</td><td class="right">' + n2(g[k].t) + '</td></tr>'; }).join('') + '</tbody></table>';
    } else {
      body = '<table class="table set"><thead><tr><th class="left">SKU No.</th><th class="left">Supplier Item Name</th><th class="left">Category</th><th class="right">Ordered Price (per case)</th><th>Case Description</th><th>Order Qty.</th><th>Received Qty.</th><th>Catering</th><th class="right">Total Price</th></tr></thead><tbody>' +
        o.lines.map(function (l) { var v = O.vit(l.sku) || {}; return '<tr><td class="left">' + esc(l.sku) + '</td><td class="left">' + esc(l.name) + '</td><td class="left">' + esc(v.category || '') + '</td><td class="right">' + money(l.price) + '</td><td>' + esc(l.caseDesc) + '</td><td class="num">' + l.qty + '</td><td class="num">' + (o.inv === 'Pending' ? '<input class="qty-mini" value="' + l.qty + '.0000" disabled>' : l.qty) + '</td><td>' + (l.kind === 'cat' ? '<span class="cat-chip">' + I('utensils', 'xs') + 'Catering</span>' : l.catQty ? catChip(l.catQty) : '-') + '</td><td class="right">' + money(l.price * l.qty) + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    return page('<section class="card"><div class="dt-bar" style="padding:8px 10px"><span class="dt-tab on">' + I('invoice', 'sm') + 'Invoice</span><span class="spacer"></span><span class="pill-toggle sm"><button class="' + (byCat ? '' : 'on') + '" data-act="ord-invview" data-v="items">View By Items</button><button class="' + (byCat ? 'on' : '') + '" data-act="ord-invview" data-v="category">View By Category</button></span><span class="spacer"></span>' +
      (o.inv === 'Pending' ? '<button class="btn primary" data-act="ord-receive" data-po="' + o.po + '">' + I('check', 'sm') + 'Receive</button>' : '<span class="st-chip ok">Finalized</span>') + '<a class="btn danger" href="#/ord/invoices">' + I('x', 'sm') + 'Close</a></div>' +
      '<div class="co-meta"><div><span>Supplier Name</span><b class="lnk">' + esc(s.name) + '</b></div><div><span>Delivery Date</span><b>' + fd(o.delivery) + '</b></div><div><span>Status</span><b>' + o.inv + '</b></div><div><span>P.O No.</span><b>' + o.po + '</b></div></div>' +
      '<div class="list-wrap">' + body + '</div><div class="inv-tot"><div>Sub Total Amount: <b>' + money(o.total) + '</b></div><div>Fuel Surcharge <span class="mini-in">$ 0.00</span></div><div>Delivery Fee <span class="mini-in">$ 0.00</span></div><div class="big">Total Amount: <b>' + money(o.total) + '</b></div></div></section>');
  }

  // ======================================================================
  // Dashboard
  // ======================================================================
  function renderDash() {
    var all = O.orders().filter(function (o) { return o.status !== 'Cancelled'; });
    var spend = all.reduce(function (t, o) { return t + o.total; }, 0);
    var weeks = [];
    for (var w = 6; w >= 0; w--) {
      var from = S.addDays(S.today(), -w * 7 - 6), to = S.addDays(S.today(), -w * 7);
      weeks.push({ l: fd(to).slice(0, 5), v: all.filter(function (o) { return o.delivery >= from && o.delivery <= to; }).reduce(function (t, o) { return t + o.total; }, 0) });
    }
    var mx = Math.max.apply(null, weeks.map(function (x) { return x.v; }).concat([1])), W = 560, Hh = 170;
    var bars = weeks.map(function (x, i) { var bh = x.v / mx * (Hh - 20), bx = 40 + i * ((W - 50) / weeks.length); return '<rect x="' + bx + '" y="' + (Hh - bh) + '" width="' + ((W - 50) / weeks.length - 8) + '" height="' + bh + '" rx="2" fill="#9be59b"/><text x="' + (bx + 14) + '" y="' + (Hh + 14) + '" font-size="9" text-anchor="middle" fill="#555">' + x.l + '</text>'; }).join('');
    var recent = all.filter(function (o) { return o.inv === 'Finalized'; }).slice(0, 8).map(function (o) { return '<tr><td>' + fd(o.received || o.delivery) + '</td><td>' + fd(o.delivery) + '</td><td class="left">' + esc(supName(o.supplierId)) + '</td><td class="right">' + money(o.total) + '</td><td><span class="st-t received">Finalized</span></td></tr>'; }).join('');
    var alq = {}; O.alerts().forEach(function (a) { alq[a.ingrId] = a.qty; });
    var low = S.ingredients.filter(function (g) { if (alq[g.id] != null) return O.site(g.id).onHand < alq[g.id]; var u = O.upt(g.id) / 1000 * O.fct(S.today()); return u > 0 && O.site(g.id).onHand < u; }).slice(0, 6);
    var up = O.cateringOrders().filter(function (o) { return o.prepDate >= S.today() && o.prepDate <= S.addDays(S.today(), 7); }).sort(function (a, b) { return a.prepDate < b.prepDate ? -1 : 1; });
    var catRows = up.map(function (o) {
      var oi = O.orderIngredients(o), cost = Object.keys(oi).reduce(function (t, k) { return t + oi[k].cost; }, 0);
      return '<tr><td class="left"><a class="lnk" href="#/ord/catering-order?id=' + enc(o.id) + '">' + esc(o.name) + '</a></td><td>' + dl(o.prepDate) + '</td><td>' + Object.keys(oi).length + '</td><td class="right">' + money(cost) + '</td><td>' + stChip(O.orderStatus(o)) + '</td></tr>';
    }).join('');
    return page('<div class="od-kpis">' +
      '<div class="od-kpi"><span class="ic" style="background:#3d8bfd">#</span><div><b>' + all.length + '</b><span>Invoice(s)</span></div></div>' +
      '<div class="od-kpi"><span class="ic" style="background:#f5a623">$</span><div><b>' + money(spend) + '</b><span>Spending</span></div></div>' +
      '<div class="od-kpi"><span class="ic" style="background:#e5484d">' + I('box') + '</span><div><b>' + O.vits().length + '</b><span>Product(s)</span></div></div>' +
      '<div class="od-kpi"><span class="ic" style="background:#2fc27a">' + I('truck') + '</span><div><b>' + O.suppliers().length + '</b><span>Supplier(s)</span></div></div></div>' +
      '<div class="od-grid"><section class="card"><div class="card-head"><h2>Dollars Spent ($)</h2><span class="spacer"></span><span class="muted">last 7 weeks</span></div><div class="card-body"><svg viewBox="0 0 ' + W + ' ' + (Hh + 20) + '" class="od-chart">' + bars + '</svg></div></section>' +
      '<section class="card"><div class="card-head"><h2>Recent Invoice(s)</h2></div><table class="table set"><thead><tr><th>Receive date</th><th>Delivery Date</th><th class="left">Suppliers</th><th class="right">Total Amount</th><th>Status</th></tr></thead><tbody>' + recent + '</tbody></table></section>' +
      '<section class="card"><div class="card-head">' + I('utensils') + '<h2>Upcoming Catering · Ingredients</h2>' + newTag + '<span class="spacer"></span><a class="btn ghost sm" href="#/ord/catering">Catering Orders ' + I('arrowRight', 'sm') + '</a></div>' +
        (catRows ? '<table class="table set"><thead><tr><th class="left">Catering order</th><th>Prep date</th><th>Ingredients</th><th class="right">Ingredient cost</th><th>Ingredients status</th></tr></thead><tbody>' + catRows + '</tbody></table>' : '<div class="card-body muted">No catering in the next 7 days.</div>') + '</section>' +
      '<section class="card"><div class="card-head">' + I('clock') + '<h2>Alerts</h2></div><div class="od-al"><b>Low Inventory Alert</b>' + (low.length ? low.map(function (g) { return '<div>' + esc(g.name) + ' <span class="muted">on hand ' + q2(O.site(g.id).onHand) + ' ' + esc(g.unit) + ' &lt; 1 day of usage</span></div>'; }).join('') : '<div class="muted">No data to display</div>') +
        '<b>High Order Quantity Alert</b><div class="muted">No data to display</div></div></section></div>');
  }

  // ======================================================================
  // V3: Catering Orders (catering-first)
  // ======================================================================
  function renderCatOrders() {
    var list = O.cateringOrders().filter(function (o) { return o.prepDate >= S.today(); }).sort(function (a, b) { return a.prepDate < b.prepDate ? -1 : 1; });
    var rows = list.map(function (o) {
      var oi = O.orderIngredients(o), cost = Object.keys(oi).reduce(function (t, k) { return t + oi[k].cost; }, 0), r = S.readyDaypart(o);
      return '<tr><td class="left"><a class="lnk" href="#/ord/catering-order?id=' + enc(o.id) + '">' + esc(o.name) + '</a></td><td>' + fd(o.when.slice(0, 10)) + ' ' + o.when.slice(11, 16) + '</td><td><b>' + dl(o.prepDate) + '</b></td><td>' + esc(r.dp.name) + '</td>' +
        '<td class="left">' + o.items.map(function (it) { return it.qty + ' × ' + esc(it.name); }).join('<br>') + '</td><td>' + Object.keys(oi).length + '</td><td class="right">' + money(cost) + '</td><td class="right">' + money(o.amount) + '</td><td>' + stChip(O.orderStatus(o)) + '</td>' +
        '<td><a class="btn primary sm" href="#/ord/catering-order?id=' + enc(o.id) + '">Order ingredients</a></td></tr>';
    }).join('');
    var hint = ver() === 'first' ? '' : '<div class="cat-note">' + I('analysis', 'sm') + '<span>This page is the <b>V3 catering-first</b> flow. With ' + VER[ver()] + ' the same catering is also shown on the Ordering screen.</span></div>';
    return page('<section class="card">' + head('utensils', 'Catering Orders · Ingredients ' + newTag, '<a class="btn ghost" href="#/forecast/catering">' + I('calendar', 'sm') + 'Catering Sales</a>') +
      '<div class="list-sub"><span>Upcoming catering orders and the ingredients they need (menu item recipes, nested prep included). Each ingredient is ordered from its <b>primary supplier item</b>, on the last delivery that arrives by the <b>prep date</b>.</span></div>' + hint +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Catering order</th><th>Event</th><th>Prep date</th><th>Ready by</th><th class="left">Menu items</th><th>Ingredients</th><th class="right">Ingredient cost</th><th class="right">Order amount</th><th>Ingredients status</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="10" class="empty">No upcoming catering orders.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>');
  }
  function renderCatOrder() {
    var o = O.cateringOrders().find(function (x) { return x.id === P().id; });
    if (!o) return page('<section class="card"><div class="card-body empty">Catering order not found.</div></section>');
    var plan = O.planForOrder(o), groups = {}, r = S.readyDaypart(o);
    plan.forEach(function (x) { var k = x.supplier ? x.supplier.id : '-'; (groups[k] = groups[k] || []).push(x); });
    var todo = plan.filter(function (x) { return x.v && x.delivery && x.ordered + x.inCart < x.cases; }).length;
    var body = Object.keys(groups).map(function (k) {
      var g = groups[k], s = g[0].supplier;
      return '<tr class="group"><td colspan="9">' + (s ? esc(s.name) : 'No supplier item mapped') + '</td></tr>' + g.map(function (x, i) {
        var left = Math.max(0, x.cases - x.ordered - x.inCart);
        var dcell = !x.v ? '-' : x.delivery ? dlong(x.delivery.date) + '<div class="muted">order by ' + dl(x.delivery.cutDate) + ' ' + tm(x.delivery.cutMin) + '</div>' : '<span class="warn-t">No delivery before ' + dl(o.prepDate) + '</span><div class="muted">use on hand (' + q2(x.onHand) + ' ' + esc(x.ingr.unit) + ')</div>';
        return '<tr><td class="left">' + esc(x.ingr.name) + '</td><td class="num"><span data-tip="' + esc('<div class="tip-t">' + esc(x.ingr.name) + '</div>' + x.ingr.lines.map(function (l) { return '<div>' + l.trays + ' × ' + esc(l.item) + ' × ' + q2(l.per) + ' = ' + q2(l.qty) + '</div>'; }).join('')) + '"><b>' + q2(x.ingr.qty) + '</b> ' + esc(x.ingr.unit) + '</span></td>' +
          '<td class="left">' + (x.v ? esc(x.v.name) + '<div class="muted">' + esc(x.v.sku) + '</div>' : '<span class="warn-t">No primary supplier item</span>') + '</td><td>' + (x.v ? q2(x.v.baseUnitsPerCase) + ' ' + esc(x.ingr.unit) : '-') + '</td>' +
          '<td class="num"><b>' + (x.v ? x.cases : '-') + '</b></td><td>' + dcell + '</td><td class="num">' + (x.ordered || '-') + '</td><td class="num">' + (x.inCart || '-') + '</td>' +
          '<td>' + (x.v && x.delivery && left ? '<button class="btn primary sm" data-act="ord-plan-add" data-oid="' + esc(o.id) + '" data-sku="' + esc(x.v.sku) + '" data-q="' + left + '" data-d="' + x.delivery.date + '">' + I('plus', 'sm') + 'Add ' + left + '</button>' : x.v && x.delivery ? '<span class="st-chip ok">' + I('check', 'xs') + 'Done</span>' : '') + '</td></tr>';
      }).join('');
    }).join('');
    return page('<section class="card">' + head('utensils', esc(o.name) + ' · Ingredients', (todo ? '<button class="btn success" data-act="ord-plan-all" data-oid="' + esc(o.id) + '">' + I('cart', 'sm') + 'Add all to cart (' + todo + ')</button>' : '') + '<a class="btn primary" href="#/ord/ordering">' + I('cart', 'sm') + 'Go to cart</a><a class="btn danger" href="#/ord/catering">' + I('x', 'sm') + 'Close</a>') +
      '<div class="co-meta"><div><span>Event</span><b>' + fd(o.when.slice(0, 10)) + ' ' + o.when.slice(11, 16) + '</b></div><div><span>Prep date</span><b>' + dlong(o.prepDate) + '</b><i>ready by ' + esc(r.dp.name) + '</i></div><div><span>Menu items</span><b>' + o.items.map(function (it) { return it.qty + ' × ' + esc(it.name); }).join(', ') + '</b></div><div><span>Status</span><b>' + stChip(O.orderStatus(o)) + '</b></div></div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Ingredient</th><th>Need</th><th class="left">Primary supplier item</th><th>Case</th><th>Cases</th><th>Delivery (by prep date)</th><th>Ordered</th><th>In cart</th><th></th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="cat-foot">Cases are for this order alone (rounded up per order) - on the supplier view, V1/V2 net catering against on hand and other orders in the same delivery. Hover a need to see the menu items.</div></section>');
  }

  // ======================================================================
  // Order Guides / Price list / Reports
  // ======================================================================
  function renderPrices() {
    var st = UI.ls('oprice'), all = O.vits().filter(function (v) { return UI.matchQ(st, v.name + ' ' + supName(v.supplierId), v.sku); }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var rows = UI.pageOf(st, all).map(function (v) { return '<tr><td class="left">' + v.supplierId + '</td><td class="left">' + esc(supName(v.supplierId)) + '</td><td>' + esc(v.sku) + '</td><td class="left">' + esc(v.name) + '</td><td>' + fd(S.addDays(S.today(), -Math.floor((v.price * 7) % 40))) + '</td><td class="right">' + money(v.price) + '</td></tr>'; });
    return page(UI.listCard({ key: 'oprice', title: I('tag') + ' Supplier Item Price List', desc: 'Price per case for every supplier item.', head: [['Supplier ID', 'left'], ['Supplier Name', 'left'], ['SKU No.'], ['Supplier Item Name', 'left'], ['Last Updated On'], ['Price (Per Case)', 'right']], rows: rows, total: all.length }));
  }
  function renderCatReport() {
    var r = ui.rep, t = S.today(), from = r === 'last14' ? S.addDays(t, -14) : t, to = r === 'next14' ? S.addDays(t, 14) : r === 'last14' ? t : S.addDays(t, 7);
    var need = O.cateringNeed(from, to), fct = O.fctBetween(from, S.addDays(to, -1));
    var ids = Object.keys(need).sort(function (a, b) { return need[b].qty - need[a].qty; });
    var totCat = 0, totReg = 0;
    var rows = ids.map(function (id) {
      var g = S.ingredients.find(function (x) { return x.id === id; }) || { name: id, unit: '', cost: 0 };
      var reg = O.upt(id) / 1000 * fct, c = need[id].qty, cost = (g.cost || 0) * c; totCat += cost; totReg += (g.cost || 0) * reg;
      var pct = c + reg ? c / (c + reg) * 100 : 0;
      return '<tr><td class="left">' + esc(g.name) + '</td><td>' + esc(g.unit) + '</td><td class="num">' + q2(reg) + '</td><td class="num has-cat" data-tip="' + esc('<div class="tip-t">' + esc(g.name) + '</div>' + need[id].orders.map(function (o) { return '<div class="tip-ord"><div class="tip-h">' + esc(o.name) + ' · prep ' + fd(o.prepDate) + '</div>' + q2(o.qty) + ' ' + esc(g.unit) + '</div>'; }).join('')) + '"><b>' + q2(c) + '</b></td>' +
        '<td><div class="pct-bar"><span style="width:' + Math.min(100, pct).toFixed(0) + '%"></span><em>' + pct.toFixed(0) + ' %</em></div></td><td class="right">' + money(cost) + '</td><td class="left">' + need[id].orders.map(function (o) { return '<span class="ord-chip">' + esc(o.name) + '</span>'; }).join('') + '</td></tr>';
    }).join('');
    return page('<section class="card">' + head('utensils', 'Catering Ingredient Usage ' + newTag, '<span class="seg3">' + [['last14', 'Last 14 days'], ['next7', 'Next 7 days'], ['next14', 'Next 14 days']].map(function (x) { return '<button class="' + (r === x[0] ? 'on' : '') + '" data-act="ord-rep" data-r="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</span>') +
      '<div class="list-sub"><span>Catering usage is <b>theoretical</b>: catering menu qty × recipe (nested prep, batch sizes). Regular usage = UPD × forecast sales for the same days (' + fd(from) + ' – ' + fd(S.addDays(to, -1)) + ', ' + money(fct) + '). After a count, catering shows up inside actual usage - this report is how you see its share.</span></div>' +
      '<div class="od-kpis sm"><div class="od-kpi"><span class="ic" style="background:#8e2a9c">' + I('utensils') + '</span><div><b>' + money(totCat) + '</b><span>Catering ingredient cost</span></div></div><div class="od-kpi"><span class="ic" style="background:#3d8bfd">' + I('forecast') + '</span><div><b>' + money(totReg) + '</b><span>Regular usage cost (same days)</span></div></div><div class="od-kpi"><span class="ic" style="background:#2fc27a">%</span><div><b>' + (totCat + totReg ? (totCat / (totCat + totReg) * 100).toFixed(1) : '0.0') + ' %</b><span>Catering share</span></div></div></div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Ingredient</th><th>Unit</th><th>Regular usage</th><th>Catering usage</th><th>Catering share</th><th class="right">Catering cost</th><th class="left">Orders</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="empty">No catering in this period.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>');
  }
  function renderAnalysis() {
    var sid = sel(), sg = O.suggest(sid);
    var sup = '<select class="select sup-sel" id="anaSup">' + O.suppliers().map(function (s) { return '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>';
    var rows = sg.rows.map(function (r) {
      return '<tr><td class="left">' + esc(r.v.name) + '</td><td>' + (r.site.orderType === 'PAR' ? 'PAR' : r.site.orderType === 'NONE' ? 'None' : 'Forecasted') + '</td><td class="right">' + money(sg.fct) + '</td><td class="num">' + (r.upt / 1000).toFixed(5) + '</td><td class="num">' + q2(r.usage) + '</td><td class="num">' + q2(r.onHand) + '</td><td class="num">' + q2(r.inTransit) + '</td>' +
        '<td class="num">' + q2(Math.max(0, r.usage - r.onHand - r.inTransit)) + '</td><td class="num' + (r.cat ? ' has-cat' : '') + '"' + (r.cat ? ' data-tip="' + esc(needTip(r)) + '"' : '') + '>' + (r.cat ? '<b>' + q2(r.catQty) + '</b>' : r.otherPrimary ? '<span class="muted" title="primary is ' + esc(supName(r.otherPrimary.supplierId)) + '">→ other</span>' : '-') + '</td><td>' + esc(r.ingr.unit) + '</td><td class="num">' + q2(r.v.baseUnitsPerCase) + '</td>' +
        '<td class="num">' + r.regCases + '</td><td class="num"><b>' + r.catCases + '</b></td><td class="num"><b>' + r.totalCases + '</b></td></tr>';
    }).join('');
    return page('<section class="card">' + head('analysis', 'Suggested Order Analysis ' + newTag, sup) +
      '<div class="list-sub"><span>Delivery <b>' + (sg.delivery ? dlong(sg.delivery) : '-') + '</b> · horizon <b>' + fd(sg.horizon) + '</b>. Same numbers as UISuggestedVit (support analysis) plus the catering column. Quantities in the ingredient unit until "cases".</span></div>' +
      '<div class="list-wrap"><table class="table set ana"><thead><tr><th class="left">Supplier Item</th><th>Order Type</th><th class="right">Sales till date</th><th>UPD</th><th>Usage</th><th>On Hand</th><th>In Transit</th><th>Regular need</th><th>Catering need ' + newTag + '</th><th>Unit</th><th>Units / case</th><th>Regular cases</th><th>+ Catering</th><th>Total cases</th></tr></thead><tbody>' + rows + '</tbody></table></div><div style="height:12px"></div></section>');
  }

  // ======================================================================
  // App Settings > Zip Ordering
  // ======================================================================
  function renderHub() {
    return UI.hub({ title: 'Zip Ordering', icon: 'cart',
      global: [
        { t: 'Suppliers', d: 'Add or Update the Suppliers and Supplier Items.', i: 'truck', route: 'ord/set-suppliers' },
        { t: 'Catering Ordering', d: 'How catering orders feed the suggested order.', i: 'utensils', route: 'ord/set-catering', tag: 'NEW' },
        { t: 'Cloud Connection', d: 'Manage your cloud connections to store your data related ...', i: 'cloud', route: 'ord/set-cloud' }
      ],
      site: [
        { t: 'Suppliers', d: 'Set up your suppliers at site level: delivery calendar, items, catering primary.', i: 'truck', route: 'ord/set-site-suppliers', tag: 'Calendar' }
      ] });
  }
  function supList(site) {
    var rows = O.suppliers().map(function (s) {
      var n = O.vits(s.id).length, route = site ? 'ord/set-site-supplier?id=' + s.id + '&tab=info' : 'ord/set-supplier?id=' + s.id + '&tab=info';
      return '<tr><td class="left">' + s.id + '</td><td class="left"><a class="lnk" href="#/' + route + '">' + esc(s.name) + '</a></td><td>' + n + '</td><td class="left">' + esc(s.email) + '</td><td class="right">' + (s.phone || '-') + '</td>' + (site ? '<td>' + O.cal(s.id).filter(function (c) { return c.on; }).length + ' day(s)</td>' : '<td>Active</td>') + '<td><a class="icon-btn edit" href="#/' + route + '">' + I('pencil', 'sm') + '</a></td></tr>';
    });
    return page(UI.simpleCard(I('truck') + ' Suppliers', site ? 'Manage the suppliers at site level.' : 'Add or Update the Suppliers and Supplier Items.', [['Supplier ID', 'left'], ['Supplier Name', 'left'], ['Item Count'], ['Email ID', 'left'], ['Phone Number', 'right'], [site ? 'Delivery Days' : 'Status'], ['Action(s)']], rows));
  }
  function sw(on, act, data) { return '<button class="mini-sw2' + (on ? ' on' : '') + '" data-act="' + act + '" ' + (data || '') + '></button>'; }
  function supInfo(s, site) {
    var ro = site ? ' disabled' : '';
    var cal = O.cal(s.id);
    var calRows = cal.map(function (c, i) {
      return '<tr><td class="left"><label class="cb-l"><input type="checkbox" data-cal="' + i + '" data-k="on"' + (c.on ? ' checked' : '') + '> ' + O.DOW[i] + '</label></td>' +
        '<td><select class="select" data-cal="' + i + '" data-k="type"><option value="AM"' + (c.type === 'AM' ? ' selected' : '') + '>Morning (8a-4p)</option><option value="PM"' + (c.type === 'PM' ? ' selected' : '') + '>Evening (4p-10p)</option></select></td>' +
        '<td><select class="select" data-cal="' + i + '" data-k="offset">' + [1, 2, 3].map(function (n) { var d = (i - n + 7) % 7; return '<option value="' + n + '"' + (c.offset === n ? ' selected' : '') + '>' + O.DOW[d] + '</option>'; }).join('') + '</select></td>' +
        '<td><select class="select" data-cal="' + i + '" data-k="cutMin">' + [10, 12, 14, 15, 17, 19].map(function (hh) { return '<option value="' + hh * 60 + '"' + (c.cutMin === hh * 60 ? ' selected' : '') + '>' + tm(hh * 60) + '</option>'; }).join('') + '</select></td></tr>';
    }).join('');
    return '<div class="card-body"><div class="sec-t">Contact Information</div><div class="set-grid3">' +
      UI.field('Supplier ID', '<input class="input" value="' + s.id + '" disabled>', true) + UI.field('Supplier Name', '<input class="input" value="' + esc(s.name) + '"' + ro + '>', true) + UI.field('Email ID', '<input class="input" value="' + esc(s.email) + '"' + ro + '>') +
      UI.field('Phone No.', '<input class="input" value="' + esc(s.phone) + '"' + ro + '>') + UI.field('Is Active', sw(true, 'na')) + UI.field('Mandate Invoice Attachment', sw(false, 'na')) + '</div>' +
      '<div class="sec-t">Order Settings</div><div class="set-grid3">' + UI.field('Minimum Order Price', '<input class="input" value="$ ' + n2(s.minOrder) + '"' + ro + '>') + UI.field('Send auto mail to the site configured email id.', sw(true, 'na')) + UI.field('Send mail automatically for the Credit Memo.', sw(true, 'na')) + '</div>' +
      (site ? '<div class="sec-t">Delivery Calendar <span class="muted">· drives the delivery dates, cut-off and the suggested-order horizon (and which deliveries catering can use)</span></div>' +
        '<table class="table set cal-t"><thead><tr><th class="left">Delivery Day</th><th>Delivery Type</th><th>Cut Off Day</th><th>Cut Off Time</th></tr></thead><tbody>' + calRows + '</tbody></table>' +
        '<div class="ord-info" style="margin-top:8px">' + I('truck', 'sm') + 'Next deliveries: ' + (O.deliveryDates(s.id, 4).map(function (d) { return '<b>' + dl(d.date) + '</b> (order by ' + dl(d.cutDate) + ' ' + tm(d.cutMin) + ')'; }).join(' · ') || 'none') + '</div>' : '') + '</div>';
  }
  function catalogTab(s, site) {
    var rows = O.vits(s.id).map(function (v) {
      var st = O.site(v.ingrId), others = O.vitsByIngr(v.ingrId).length > 1;
      return '<tr><td class="left">' + esc(v.sku) + '</td><td class="left">' + esc(v.name) + '</td><td class="left">' + esc(v.ingrName) + '</td><td>' + v.packs + ' ' + (v.packs > 1 ? 'Packs' : esc(v.caseDesc)) + '</td><td>' + q2(v.packQty) + ' ' + esc(v.packUnit) + '</td><td class="right">' + money(v.price) + '</td>' +
        (site ? '<td>' + (st.orderType === 'PAR' ? 'PAR · min ' + q2(st.minPar) : st.orderType === 'NONE' ? 'None' : 'Forecasted') + '</td><td>' + sw(v.orderActive, 'ord-vit-tg', 'data-sku="' + esc(v.sku) + '" data-k="orderActive"') + '</td><td>' + sw(v.invActive, 'ord-vit-tg', 'data-sku="' + esc(v.sku) + '" data-k="invActive"') + '</td>' : '') +
        '<td>' + (v.cateringPrimary ? '<span class="prim on" title="Gets the catering need for ' + esc(v.ingrName) + '">' + I('star', 'sm') + 'Primary</span>' : '<button class="prim" data-act="ord-prim" data-sku="' + esc(v.sku) + '" title="Make this the item that gets catering for ' + esc(v.ingrName) + '">' + I('star', 'sm') + (others ? 'Make primary' : 'Set') + '</button>') + (others ? '<div class="muted xs">' + (O.vitsByIngr(v.ingrId).length) + ' suppliers</div>' : '') + '</td>' +
        '<td><button class="icon-btn edit" data-act="ord-vit-edit" data-sku="' + esc(v.sku) + '">' + I('pencil', 'sm') + '</button></td></tr>';
    }).join('');
    return '<div class="list-wrap" style="padding-top:8px"><table class="table set"><thead><tr><th class="left">SKU No.</th><th class="left">Supplier Item Name</th><th class="left">Ingredient</th><th>Case Size</th><th>Pack Size</th><th class="right">Price (per case)</th>' +
      (site ? '<th>Order Type</th><th>Is Ordering Active</th><th>Is Inventory Active</th>' : '') + '<th>Catering Primary ' + newTag + '</th><th>Action(s)</th></tr></thead><tbody>' + rows + '</tbody></table></div><div style="height:12px"></div>';
  }
  function renderSupplier(site) {
    var p = P(), s = O.supplier(p.id) || O.suppliers()[0], tab = p.tab || 'info';
    var base = (site ? 'ord/set-site-supplier' : 'ord/set-supplier') + '?id=' + s.id;
    var list = site ? [{ k: 'info', l: 'Supplier Info', i: 'user' }, { k: 'items', l: 'Supplier Items', i: 'tag' }, { k: 'misc', l: 'Misc. Charges', i: 'invoice' }]
      : [{ k: 'info', l: 'Supplier Info', i: 'user' }, { k: 'catalog', l: 'Catalog', i: 'tag' }, { k: 'misc', l: 'Misc. Charges', i: 'invoice' }, { k: 'sites', l: 'Sites', i: 'pin' }];
    var inner = tab === 'info' ? supInfo(s, site) : tab === 'catalog' || tab === 'items' ? catalogTab(s, site)
      : tab === 'sites' ? '<div class="list-wrap" style="padding-top:8px"><table class="table set"><thead><tr><th class="left">Site</th><th>Is Active</th></tr></thead><tbody><tr><td class="left">' + esc(S.siteName) + '</td><td>' + sw(true, 'na') + '</td></tr></tbody></table></div><div style="height:12px"></div>'
      : '<div class="list-wrap" style="padding-top:8px"><table class="table set"><thead><tr><th class="left">Description</th><th class="left">Misc. Charges</th><th>Action(s)</th></tr></thead><tbody><tr><td class="left">Delivery Fee</td><td class="left">Misc Vendor Charges</td><td>' + sw(false, 'na') + '</td></tr><tr><td class="left">Fuel Surcharge</td><td class="left">Misc Vendor Charges</td><td>' + sw(false, 'na') + '</td></tr></tbody></table></div><div style="height:12px"></div>';
    return page(UI.tabs(list, tab, base, '<button class="btn success" data-act="ord-sup-save">' + I('save', 'sm') + 'Save</button>' + UI.closeBtn(site ? 'ord/set-site-suppliers' : 'ord/set-suppliers')) + '<section class="card set-card">' + inner + '</section>');
  }
  function vitModal(sku) {
    var v = O.vit(sku), st = O.site(v.ingrId), all = O.vitsByIngr(v.ingrId);
    var ingSel = '<select class="select" disabled><option>' + esc(v.ingrName) + '</option></select>';
    ui.modal = { title: esc(supName(v.supplierId)), wide: true, body:
      '<div class="set-grid3">' + UI.field('Supplier Item Name', '<input class="input" value="' + esc(v.name) + '" disabled>', true) + UI.field('SKU No.', '<input class="input" value="' + esc(v.sku) + '" disabled>', true) + UI.field('Is Active', sw(v.active, 'na')) +
      UI.field('Ingredient', ingSel) + UI.field('How many Pack in a Case', '<input class="input" value="' + v.packs + '" disabled>', true) + UI.field('How many ' + esc(v.packUnit) + ' are in a Pack', '<input class="input" value="' + q2(v.packQty) + '" disabled>', true) +
      UI.field('Price Per Case', '<input class="input" value="$ ' + n2(v.price) + '" disabled>', true) + UI.field('Conversion', '<input class="input" value="1 case = ' + q2(v.baseUnitsPerCase) + ' ' + esc(v.unit) + ' of ' + esc(v.ingrName) + '" disabled>') + UI.field('Is Catch Weight Item', sw(false, 'na')) + '</div>' +
      '<div class="sec-t">Site ordering <span class="muted">(' + esc(S.siteName) + ')</span></div><div class="set-grid3">' +
      UI.field('Suggest order based on', '<select class="select" id="vmType"><option value="NONE"' + (st.orderType === 'NONE' ? ' selected' : '') + '>None</option><option value="FCT"' + (st.orderType === 'FCT' ? ' selected' : '') + '>Actual Usage (Per $1000)</option><option value="PAR"' + (st.orderType === 'PAR' ? ' selected' : '') + '>PAR Level</option></select>') +
      UI.field('Min PAR (' + esc(v.unit) + ')', '<input class="input" id="vmPar" type="number" min="0" value="' + st.minPar + '">') + UI.field('Re-order Qty (cases)', '<input class="input" id="vmRe" type="number" min="0" value="' + st.reorder + '">') +
      UI.field('Catering Primary ' + newTag, '<label class="cb-l"><input type="checkbox" id="vmPrim"' + (v.cateringPrimary ? ' checked' : '') + '> This supplier item gets the catering need for <b>' + esc(v.ingrName) + '</b></label>' + (all.length > 1 ? '<div class="muted">Also sold by: ' + all.filter(function (x) { return x.sku !== v.sku; }).map(function (x) { return esc(supName(x.supplierId)) + (x.cateringPrimary ? ' (primary now)' : ''); }).join(', ') + '</div>' : '')) +
      UI.field('On hand (last count)', '<input class="input" id="vmOh" type="number" min="0" step="0.01" value="' + st.onHand + '"><span class="muted">' + esc(v.unit) + ' · prototype: edit to try the suggestion</span>') + '</div>',
      foot: '<button class="btn success" data-act="ord-vit-save" data-sku="' + esc(sku) + '">' + I('save', 'sm') + 'Save</button>' };
  }
  function renderCatSettings() {
    var c = O.catCfg();
    function opt(k, t, d) { return '<label class="ver-opt' + (c.display === k ? ' on' : '') + '"><input type="radio" name="csDisp" value="' + k + '"' + (c.display === k ? ' checked' : '') + '><b>' + VER[k] + ' · ' + t + '</b><span>' + d + '</span></label>'; }
    return page('<section class="card set-card">' + head('utensils', 'Catering Ordering ' + newTag, '<button class="btn success" data-act="ord-cs-save">' + I('save', 'sm') + 'Save</button>' + UI.closeBtn('ord/hub')) + '<div class="card-body">' +
      '<div class="set-row2"><div><b>Use catering orders in the suggested order</b><div class="muted">Catering menu items × recipe (nested prep, batch sizes) become ingredient demand on the supplier delivery that arrives before the order\'s prep date.</div></div>' + sw(c.enabled, 'ord-cs-tg', 'data-k="enabled"') + '</div>' +
      '<div class="sec-t">Show catering on the Ordering screen as</div><div class="ver-opts">' +
        opt('separate', 'Separate section', 'Suggested Qty stays exactly as today. A "Catering for this delivery" section lists the extra cases, with Add / Add all catering. Catering lines are tagged in the cart and on the order.') +
        opt('combined', 'Combined + Include Catering toggle', 'Suggested Qty includes catering (highlighted, hover for the breakdown). The Include Catering toggle turns it off and shows the separate section instead - same as the Prep Sheet.') +
        opt('first', 'Catering-first', 'Suggested Qty stays as today. Catering is ordered per catering order from Catering Orders: each ingredient → primary supplier item → last delivery before prep → cart.') + '</div>' +
      '<div class="sec-t">Rules</div><div class="set-grid3">' +
        UI.field('Order catering by', '<select class="select" disabled><option>Prep date (EST. START) - must arrive before prep</option></select>') +
        UI.field('Safety buffer on catering need (%)', '<input class="input" id="csBuf" type="number" min="0" max="50" value="' + (+c.bufferPct || 0) + '">') +
        UI.field('Which supplier item gets the catering need', '<select class="select" disabled><option>Catering Primary item (set in Supplier Items)</option></select>') +
        UI.field('Warn when a delivery arrives after a catering prep date', sw(c.warnLate, 'ord-cs-tg', 'data-k="warnLate"')) + '</div>' +
      '<div class="cat-note">' + I('analysis', 'sm') + '<span>Catering $ is not in the forecast used for Suggested Qty (manager sales forecast), so adding catering demand does not double count the forecast. Past catering that went through the POS is inside UPD (actual usage ÷ actual sales) - shown on the Catering Ingredient Usage report.</span></div>' +
      '</div></section>');
  }

  // ======================================================================
  // Screens added from the second set of live screenshots
  // ======================================================================
  // is this recipe parent a catering tray, or a prep that goes into one?
  function catUse(u, depth) {
    if (u.type === 'MENU') { var m = S.allMenu.find(function (x) { return x.posId === u.id; }); return !!(m && S.isCateringItem(m)); }
    if (u.type !== 'PREP' || (depth || 0) > 3) return false;
    return S.usedIn('PREP', u.id).some(function (p) { return catUse(p, (depth || 0) + 1); });
  }
  // Order Exception(s): the supplier's per-line acknowledgement. "Schedule Date Pending" = delivery date not confirmed yet,
  // which matters most for lines bought for a catering order.
  function orderExceptions(o) {
    if (o.status === 'Cancelled') return [];
    return o.lines.map(function (l) {
      var cats = (l.orders || []).map(function (id) { return S.orders().find(function (x) { return x.id === id; }); }).filter(Boolean);
      return { sku: l.sku, name: l.name, msg: 'SP-Item Accepted - Schedule Date Pending', cats: (l.kind === 'cat' || l.catQty) ? cats : [] };
    });
  }
  function excBadge(o) {
    var ex = orderExceptions(o); if (!ex.length) return '';
    var nCat = ex.filter(function (x) { return x.cats.length; }).length;
    var tip = '<div class="exc-pop"><div class="exc-t">Order Exception(s)</div><table class="exc-tbl"><thead><tr><th>SKU No.</th><th>Item Name</th><th>Exception</th></tr></thead><tbody>' +
      ex.map(function (x) { return '<tr><td>' + esc(x.sku) + '</td><td>' + esc(x.name) + '</td><td>' + esc(x.msg) + (x.cats.length ? '<div class="exc-cat">Catering: ' + x.cats.map(function (c) { return esc(c.name) + ' (prep ' + dl(S.prepDateOf(c)) + ')'; }).join(', ') + '</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
      (nCat ? '<div class="exc-note">' + nCat + ' catering line' + (nCat > 1 ? 's' : '') + ' still waiting for a confirmed delivery date.</div>' : '') + '</div>';
    return '<span class="exc-b' + (nCat ? ' cat' : '') + '" data-tip="' + esc(tip) + '">' + I('clock', 'xs') + ex.length + '</span>';
  }
  function stDisp(o) { return o.status === 'Submitted' ? 'Acknowledged' : o.status === 'Received' ? 'Completed' : o.status; }
  function rangePill(from, to) { return '<span class="rng-pill">' + I('calendar', 'sm') + fd(from) + '-' + fd(to) + '</span>'; }
  function okModal(msg) {
    ui.modal = { cls: 'success', body: '<div class="ok-big">' + I('check') + '</div><div class="ok-t">Success!!</div><div class="ok-s">' + msg + '</div>', foot: '<button class="btn success wide" data-act="ord-modal-x">Ok</button>' };
  }

  // ---------- Confirm Order (checkout) ----------
  function renderConfirm() {
    var sid = P().sid, s = O.supplier(sid), lines = [];
    O.cart().forEach(function (c, i) { if (c.supplierId === sid) lines.push({ c: c, i: i }); });
    if (!s || !lines.length) return page('<section class="card">' + head('invoice', 'Confirm Order', '<a class="btn ghost" href="#/ord/ordering">' + I('back', 'sm') + 'Back</a>') + '<div class="card-body empty">Nothing in the cart for this supplier.</div></section>');
    var d = O.selDelivery(sid), total = 0, qty = 0, cats = {};
    var rows = lines.map(function (x) {
      var c = x.c, v = O.vit(c.sku), t = v.price * c.qty; total += t; qty += c.qty;
      (c.orders || []).forEach(function (id) { cats[id] = true; });
      var tag = c.kind === 'cat' ? ' <span class="cat-chip">' + I('utensils', 'xs') + 'Catering</span>' : c.catQty ? ' ' + catChip(c.catQty) : '';
      return '<tr><td class="left">' + esc(v.sku) + '</td><td class="left">' + esc(v.name) + tag + '</td><td class="num">' + (c.sugg == null ? 0 : c.sugg) + '</td>' +
        '<td><input class="qty-box" type="number" min="0" data-cq="' + x.i + '" value="' + c.qty + '"></td><td class="right">' + money(v.price) + '</td><td class="right">' + money(t) + '</td>' +
        '<td><button class="icon-btn del" data-act="ord-cart-del" data-i="' + x.i + '">' + I('trash', 'sm') + '</button></td></tr>';
    }).join('');
    var co = Object.keys(cats).map(function (id) { return S.orders().find(function (o) { return o.id === id; }); }).filter(Boolean);
    return page('<section class="card">' + head('invoice', 'Confirm Order', '<a class="btn grey" href="#/ord/ordering?sid=' + sid + '">' + I('back', 'sm') + 'Back</a><button class="btn success" data-act="ord-confirm" data-sid="' + sid + '">Confirm</button>') +
      '<div class="co-sum"><b>' + esc(s.name) + ' - Order Summary</b><span class="spacer"></span>' + I('doc', 'sm') + '<span>Delivery Date: ' + fd(d) + '</span></div>' +
      (co.length ? '<div class="inc-sum">' + I('utensils', 'sm') + '<span><b>Includes catering</b> ' + newTag + ':</span>' + co.map(function (o) { return '<span class="ord-chip">' + esc(o.name) + ' · prep ' + dl(S.prepDateOf(o)) + '</span>'; }).join('') + '<span class="muted">added to the order note for the supplier</span></div>' : '') +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">SKU No.</th><th class="left">Product Name</th><th data-tip="Suggested Qty when the item was added to the cart">Suggested Quantity ' + I('analysis', 'xs') + '</th><th>Quantity</th><th class="right">Price(per case)</th><th class="right">Total Price($)</th><th>Action(s)</th></tr></thead><tbody>' + rows +
      '<tr class="tot"><td colspan="3" class="right">Total Quantity :</td><td class="num"><b>' + qty + '</b></td><td class="right">Total Amount :</td><td class="right"><b>' + money(total) + '</b></td><td></td></tr></tbody></table></div><div style="height:12px"></div></section>');
  }

  // ---------- Historical Orders ----------
  function renderHistory2() {
    var st = UI.ls('ohist'), all = O.orders().filter(function (o) { return UI.matchQ(st, supName(o.supplierId), o.po) && (st.f === 'all' || (st.f === 'cat' ? catOfOrder(o) : o.status === st.f)); });
    var rows = UI.pageOf(st, all).map(function (o) {
      var c = catOfOrder(o), cx = o.status === 'Cancelled';
      return '<tr><td class="left nowrap"><span class="st-t ' + (cx ? 'cancelled' : o.status === 'Received' ? 'received' : 'ack') + '">' + stDisp(o) + '</span>' + excBadge(o) + '</td><td class="left">' + o.po + '</td><td class="left">' + esc(supName(o.supplierId)) + '</td><td>' + fd(o.orderedOn) + '</td><td>' + fd(o.delivery) + '</td>' +
        '<td class="right">' + money(o.total) + '</td><td>' + (cx ? '-' : '<span class="int-ok">Processed</span>') + '</td><td class="left">' + (cx ? esc(o.cancelReason || '-') : '-') + '</td><td>' + (c ? catChip(c) : '<span class="muted">-</span>') + '</td>' +
        '<td class="nowrap"><a class="icon-btn edit" href="#/ord/order?po=' + o.po + '">' + I('pencil', 'sm') + '</a>' + (o.status === 'Submitted' ? ' <button class="icon-btn del" data-act="ord-cancel" data-po="' + o.po + '">' + I('trash', 'sm') + '</button>' : '') + ' <button class="icon-btn" data-act="ord-audit" data-po="' + o.po + '">' + I('list', 'sm') + '</button></td></tr>';
    });
    var tot = all.reduce(function (t, o) { return t + (o.status === 'Cancelled' ? 0 : o.total); }, 0);
    var first = O.orders().length ? O.orders()[O.orders().length - 1].orderedOn : S.today();
    return page(UI.listCard({ key: 'ohist', title: I('report') + ' Historical Orders', desc: rangePill(first, S.today()) + '<span class="kpi-pill">#&nbsp;<b>' + all.length + '</b></span><span class="kpi-pill g">$&nbsp;<b>' + n2(tot) + '</b></span>',
      chips: [['all', 'All'], ['Submitted', 'Acknowledged'], ['Received', 'Completed'], ['Cancelled', 'Cancelled'], ['cat', 'With catering']],
      head: [['Status', 'left'], ['P.O No.', 'left'], ['Supplier Name', 'left'], ['Ordered On'], ['Delivery Date'], ['Total Amount', 'right'], ['Integration Status'], ['Cancellation Reason', 'left'], ['Catering ' + newTag, '', false], ['Action(s)', '', false]], rows: rows, total: all.length }));
  }

  // ---------- Order Guides list + editor ----------
  function renderGuides2() {
    var rows = O.guides().map(function (g) {
      return '<tr><td class="left"><span class="grip">' + I('list', 'xs') + '</span><a class="lnk" href="#/ord/guide?id=' + g.id + '">' + esc(g.name) + '</a>' + (g.isNew ? ' ' + newTag : '') + '</td><td class="right">' + g.items.length + '</td>' +
        '<td><a class="icon-btn edit" href="#/ord/guide?id=' + g.id + '">' + I('pencil', 'sm') + '</a> <button class="icon-btn del" data-act="ord-g-del" data-id="' + g.id + '">' + I('trash', 'sm') + '</button></td></tr>';
    }).join('');
    return page('<section class="card">' + head('cart', 'Order Guides', '<button class="btn warn" data-act="ord-g-copy">' + I('copy', 'sm') + 'Copy Order Guide(s)</button><a class="btn primary" href="#/ord/guide?id=new">' + I('plus', 'sm') + 'Add</a>') +
      '<div class="list-sub"><span>Order guides are fixed lists with fixed quantities. They do not use the suggested order, so catering does not change them - use the supplier view or Catering Orders for catering quantities.</span></div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Order Guides</th><th class="right">No. of Item(s)</th><th>Action(s)</th></tr></thead><tbody>' + (rows || '<tr><td colspan="3" class="empty">No order guides.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>');
  }
  function guideDraft() {
    var id = P().id || 'new';
    if (!ui.gEdit || ui.gEdit.key !== id) {
      var g = id === 'new' ? null : O.guide(id);
      ui.gEdit = { key: id, id: g ? g.id : null, name: g ? g.name : '', isNew: g ? g.isNew : false, items: g ? g.items.map(function (x) { return { sku: x.sku, qty: x.qty }; }) : [], sup: 'all', cat: 'all' };
    }
    return ui.gEdit;
  }
  function renderGuideEdit() {
    var ge = guideDraft(), incl = ver() === 'combined' && ui.inclCat && O.catCfg().enabled, sug = {};
    O.suppliers().forEach(function (s) { O.suggest(s.id).rows.forEach(function (r) { sug[r.sku] = incl ? r.totalCases : r.regCases; }); });
    var vits = O.vits().filter(function (v) { return v.orderActive !== false && (ge.sup === 'all' || v.supplierId === ge.sup); });
    var cats = []; vits.forEach(function (v) { if (cats.indexOf(v.category) < 0) cats.push(v.category); }); cats.sort();
    var shown = vits.filter(function (v) { return ge.cat === 'all' || v.category === ge.cat; }).sort(function (a, b) { return a.category.localeCompare(b.category) || a.name.localeCompare(b.name); });
    var inG = {}; ge.items.forEach(function (x) { inG[x.sku] = x; });
    var rows = shown.map(function (v) {
      var q = ui.qty['ge' + v.sku] != null ? ui.qty['ge' + v.sku] : inG[v.sku] ? inG[v.sku].qty : 0;
      return '<tr><td class="left">' + esc(v.category.toUpperCase()) + '</td><td class="left desc"><span class="thumb">' + I('tag', 'sm') + '</span><span><span class="nm">' + esc(v.name) + '</span><i>' + esc(supName(v.supplierId)) + ' | ' + esc(v.sku) + '</i></span></td><td class="right">' + n2(v.price) + '</td><td class="num">' + (sug[v.sku] || 0) + '</td>' +
        '<td><input class="qty-box" type="number" min="0" data-oq="ge' + esc(v.sku) + '" value="' + q + '"></td><td>' + (inG[v.sku] ? '<button class="btn added" data-act="ord-g-add" data-sku="' + esc(v.sku) + '">' + I('check', 'sm') + 'Added</button>' : '<button class="btn primary" data-act="ord-g-add" data-sku="' + esc(v.sku) + '">' + I('plus', 'sm') + 'Add</button>') + '</td></tr>';
    }).join('');
    var groups = {}; ge.items.forEach(function (x, i) { var v = O.vit(x.sku); if (v) (groups[v.supplierId] = groups[v.supplierId] || []).push({ x: x, v: v, i: i }); });
    var summary = Object.keys(groups).length ? Object.keys(groups).map(function (sid) {
      return '<div class="gs-sup">' + I('minus', 'xs') + '<b>' + esc(supName(sid)) + '</b></div>' + groups[sid].map(function (y) {
        return '<div class="cs-line"><span class="grip">' + I('list', 'xs') + '</span><span class="nm">' + esc(y.v.name) + '</span><input class="qty-mini" type="number" min="0" data-gs="' + y.i + '" value="' + y.x.qty + '"><button class="icon-btn del" data-act="ord-g-rm" data-i="' + y.i + '">' + I('x', 'sm') + '</button></div>';
      }).join('');
    }).join('') + '<div class="cs-foot"><span>Item Count : <b>' + ge.items.length + '</b></span></div>' : '<div class="cs-empty">' + I('box') + '<div>Cart is empty.</div></div>';
    var bar = '<div class="ge-bar"><label class="ge-name">Order Guide Name<i class="req">*</i><input class="input" id="gName" placeholder="Order guide name" value="' + esc(ge.name) + '"></label>' +
      '<select class="select sup-sel" id="gSup"><option value="all">All Suppliers</option>' + O.suppliers().map(function (s) { return '<option value="' + s.id + '"' + (ge.sup === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select><span class="spacer"></span>' +
      '<button class="btn success" data-act="ord-g-save">' + I('save', 'sm') + 'Save</button><a class="btn danger" href="#/ord/guides">' + I('x', 'sm') + 'Close</a></div>';
    return page('<section class="card">' + bar + '<div class="ord-wrap ge-wrap"><div class="ord-main"><div class="ord-bar"><select class="select sup-sel" id="gCat"><option value="all">' + cats.length + ' Category selected</option>' + cats.map(function (c) { return '<option value="' + esc(c) + '"' + (ge.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<div class="ord-tbl-wrap"><table class="table ord-tbl"><thead><tr><th class="left">Category</th><th class="left">Description</th><th class="right">Price(per case)</th><th>Suggested Quantity</th><th>Quantity</th><th>Add Item</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<aside class="ord-cart"><div class="cs-title">' + I('cart', 'sm') + 'Order Guide Summary</div>' + summary + '</aside></div></section>');
  }

  // ---------- Reports ----------
  function renderReports2() {
    function tile(t, d, i, route, tag) { return '<a class="hub-tile' + (route ? ' live' : '') + '" ' + (route ? 'href="#/' + route + '"' : 'href="#" data-act="na"') + '><span class="ht-ic">' + I(i) + '</span><span class="ht-body"><b>' + t + (tag ? ' <span class="live-tag">' + tag + '</span>' : '') + '</b><span>' + d + '</span></span><span class="ht-go">' + I('arrowRight', 'sm') + '</span></a>'; }
    return page('<div class="hub"><section class="hub-sec"><div class="hub-sec-head"><span class="hub-sec-ic">' + I('report') + '</span><div><b>Reports</b></div></div><div class="hub-grid">' +
      tile('Price Trend Report', 'Review Price Trend for Supplier Items', 'analysis', 'ord/report-price') +
      tile('LTO Item Status Report', 'Review Suggested Qty VS Order Qty', 'report') +
      tile('Ingredient Usage Report', 'View all Menu Items associated with ingredients with their cost and price analysis.', 'doc', 'ord/report-usage', 'Catering') +
      tile('Catering Ingredient Usage', 'How much of each ingredient catering uses, next to regular usage.', 'utensils', 'ord/report-catering', 'NEW') +
      tile('Suggested Order Analysis', 'Every number behind Suggested Qty for one supplier (regular + catering).', 'analysis', 'ord/analysis', 'NEW') + '</div></section></div>');
  }
  function renderPriceTrend() {
    var pt = ui.pt = ui.pt || { sid: '01', view: 'item', key: null, wk: 4 };
    var items = O.vits(pt.sid).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var cats = []; items.forEach(function (v) { if (cats.indexOf(v.category) < 0) cats.push(v.category); });
    if (pt.view === 'item' && !items.some(function (v) { return v.sku === pt.key; })) pt.key = items[0] && items[0].sku;
    if (pt.view === 'category' && cats.indexOf(pt.key) < 0) pt.key = cats[0];
    var pts = [], set = pt.view === 'item' ? items.filter(function (v) { return v.sku === pt.key; }) : items.filter(function (v) { return v.category === pt.key; });
    for (var w = pt.wk; w >= 0; w--) {
      var d = S.addDays(S.today(), -w * 7), avg = set.length ? set.reduce(function (t, v) { return t + O.priceOn(v.sku, d); }, 0) / set.length : 0;
      pts.push({ d: d, p: Math.round(avg * 100) / 100 });
    }
    var mx = Math.max.apply(null, pts.map(function (x) { return x.p; }).concat([1])) * 1.15, W = 1400, H = 330, L = 70, B = 34;
    function X(i) { return L + i * ((W - L - 20) / Math.max(1, pts.length - 1)); }
    function Y(p) { return H - B - p / mx * (H - B - 10); }
    var grid = [0, 1, 2, 3, 4, 5].map(function (k) { var v = mx / 5 * k; return '<line x1="' + L + '" x2="' + (W - 20) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#eee"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" font-size="11" text-anchor="end" fill="#333">$ ' + v.toFixed(v < 10 ? 2 : 0) + '</text>'; }).join('');
    var xl = pts.map(function (x, i) { return '<line x1="' + X(i) + '" x2="' + X(i) + '" y1="10" y2="' + (H - B) + '" stroke="#f2f2f2"/><text x="' + X(i) + '" y="' + (H - 12) + '" font-size="11" text-anchor="middle" fill="#333">' + new Date(x.d + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) + '</text>'; }).join('');
    var line = '<polyline fill="none" stroke="#e5484d" stroke-width="2" points="' + pts.map(function (x, i) { return X(i) + ',' + Y(x.p); }).join(' ') + '"/>' + pts.map(function (x, i) { return '<circle cx="' + X(i) + '" cy="' + Y(x.p) + '" r="3.5" fill="#e5484d"><title>' + fd(x.d) + ' · $ ' + n2(x.p) + '</title></circle>'; }).join('');
    var keySel = pt.view === 'item' ? items.map(function (v) { return '<option value="' + esc(v.sku) + '"' + (v.sku === pt.key ? ' selected' : '') + '>' + esc(v.sku) + ' | ' + esc(v.name) + '</option>'; }).join('') : cats.map(function (c) { return '<option' + (c === pt.key ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
    var tbl = pts.map(function (x, i) { var ch = i ? x.p - pts[i - 1].p : 0; return '<tr><td>' + fd(x.d) + '</td><td class="right">' + money(x.p) + '</td><td class="right ' + (ch > 0 ? 'neg' : ch < 0 ? 'pos' : '') + '">' + (i ? (ch > 0 ? '+' : '') + n2(ch) : '-') + '</td></tr>'; }).join('');
    return page('<section class="card">' + head('analysis', 'Price Trend Report', '<button class="btn ghost" data-act="na">' + I('print', 'sm') + 'Print</button>') +
      '<div class="ord-bar"><select class="select sup-sel" id="ptSup">' + O.suppliers().map(function (s) { return '<option value="' + s.id + '"' + (s.id === pt.sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<select class="select sup-sel" id="ptView"><option value="item"' + (pt.view === 'item' ? ' selected' : '') + '>View by Item</option><option value="category"' + (pt.view === 'category' ? ' selected' : '') + '>View by Category</option></select>' +
      '<select class="select sup-sel" id="ptKey">' + keySel + '</select><select class="select" id="ptWk" style="width:110px">' + [4, 8, 12].map(function (n) { return '<option value="' + n + '"' + (pt.wk === n ? ' selected' : '') + '>' + n + ' Week</option>'; }).join('') + '</select>' +
      '<button class="btn success" data-act="ord-pt-view">' + I('eye', 'sm') + 'View</button></div>' +
      '<div class="card-body"><svg viewBox="0 0 ' + W + ' ' + H + '" class="pt-chart">' + grid + xl + line + '<text x="14" y="' + (H / 2) + '" font-size="12" font-weight="700" transform="rotate(-90 14 ' + (H / 2) + ')" text-anchor="middle">Price ($)</text></svg><div class="pt-x">Delivery Dates</div>' +
      '<table class="table set pt-tbl"><thead><tr><th>Delivery Date</th><th class="right">Price (per case)</th><th class="right">Change</th></tr></thead><tbody>' + tbl + '</tbody></table></div></section>');
  }
  function renderUsageReport() {
    var iu = ui.iu = ui.iu || { cat: '', open: {} };
    var cats = []; S.ingredients.forEach(function (g) { var c = O.catOf(g); if (cats.indexOf(c) < 0) cats.push(c); }); cats.sort();
    var list = iu.cat ? S.ingredients.filter(function (g) { return O.catOf(g) === iu.cat && S.usedIn('INGREDIENT', g.id).length; }) : [];
    var body = list.map(function (g) {
      var open = iu.open[g.id], used = S.usedIn('INGREDIENT', g.id), cost = g.cost || 0;
      var kids = open ? used.map(function (u) {
        var isMenu = u.type === 'MENU', m = isMenu ? S.allMenu.find(function (x) { return x.posId === u.id; }) : null, price = m && m.priceCents ? m.priceCents / 100 : 0, rc = u.qty * cost;
        var isCat = catUse(u);
        return '<tr class="iu-kid"><td class="left">' + esc(u.id) + '</td><td class="left">' + esc(u.name) + (isCat ? ' <span class="cat-chip">' + I('utensils', 'xs') + 'Catering</span>' : '') + '</td><td class="left">' + (isMenu ? 'Menu Item' : 'Prep Item') + '</td><td class="num">' + Number(u.qty).toFixed(4) + '</td><td class="right">' + money(price) + '</td><td>' + esc(u.unit || g.unit) + '</td>' +
          '<td class="right">$ ' + rc.toFixed(7) + ' | ' + (price ? (rc / price * 100).toFixed(2) : '0.00') + '%</td><td class="right">$ ' + rc.toFixed(7) + ' | ' + (price ? (rc / price * 100).toFixed(2) : '0.00') + ' %</td></tr>';
      }).join('') : '';
      return '<tr class="iu-head' + (open ? ' on' : '') + '" data-act="ord-iu-tg" data-id="' + esc(g.id) + '"><td colspan="7" class="left">Ingr. ID: ' + esc(g.id) + ' | Ingr. Name: ' + esc(g.name) + ' | Base Unit : ' + esc(g.unit) + ' | Unit Cost : $ ' + cost.toFixed(7) + '</td><td class="right"><span class="iu-chev">' + I(open ? 'chevUp' : 'chevDown', 'sm') + '</span></td></tr>' + kids;
    }).join('');
    return page('<section class="card">' + head('doc', 'Ingredient Usage Report', '<button class="btn ghost" data-act="na">' + I('print', 'sm') + 'Print</button>') +
      '<div class="ord-bar"><select class="select sup-sel" id="iuCat"><option value="">Select Ingredient Category</option>' + cats.map(function (c) { return '<option' + (c === iu.cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select><button class="btn success" data-act="ord-pt-view">' + I('eye', 'sm') + 'View</button><span class="spacer"></span><button class="btn primary" data-act="ord-iu-all">Expand All</button></div>' +
      (iu.cat ? '<div class="list-sub"><span>Catering trays are tagged ' + newTag + ' so you can see which ingredients catering pulls on.</span></div><div class="list-wrap"><table class="table set iu-t"><thead><tr><th class="left">POS ID</th><th class="left">Item Name</th><th class="left">Item Type</th><th>Recipe Qnt</th><th class="right">Price</th><th>Unit</th><th class="right">Recipe Cost ( Ideal )</th><th class="right">Recipe Cost ( Actual )</th></tr></thead><tbody>' + (body || '<tr><td colspan="8" class="empty">No ingredients in this category are used in a recipe.</td></tr>') + '</tbody></table></div>'
        : '<div class="cs-empty big">' + I('box') + '<div>No data to display</div></div>') + '<div style="height:12px"></div></section>');
  }

  // ---------- Usage & Coverage (NEW) ----------
  // Per ingredient: what is on hand, how much DAILY use (forecast $ x UPT) and CATERING use will take until the next
  // delivery, what is left when it arrives, and what the order arriving then must cover. Row click = day by day.
  function renderUsage() {
    var us = ui.us = ui.us || { sid: '', cat: localStorage.getItem('pmix.usCat') !== '0', only: false, q: '', open: {} };
    var p = P(); if (p.cat === '1' && !us._p) { us.only = true; us.cat = true; us._p = 1; } if (p.id && !us._i) { us.open[p.id] = true; us._i = 1; }
    var wc = us.cat && O.catCfg().enabled, q = us.q.toLowerCase();
    var list = S.ingredients.map(function (g) { return O.coverage(g.id, wc); }).filter(function (c) {
      if (!c || (!c.upt && !c.hasCat)) return false;
      if (us.sid && c.supplier.id !== us.sid) return false;
      if (wc && us.only && !c.hasCat) return false;
      return !q || c.ingr.name.toLowerCase().indexOf(q) >= 0;
    });
    function rank(c) { return c.shortBeforeD ? 0 : c.totalCases ? 1 : 2; }
    list.sort(function (a, b) { return rank(a) - rank(b) || (b.hasCat - a.hasCat) || a.ingr.name.localeCompare(b.ingr.name); });
    var nShort = list.filter(function (c) { return c.shortBeforeD; }).length, nOrder = list.filter(function (c) { return c.totalCases; }).length, nCat = list.filter(function (c) { return c.hasCat; }).length;
    function u(c, n) { return q2(n) + ' <span class="muted">' + esc(c.ingr.unit) + '</span>'; }
    function catCell(c, n, seg) {
      if (!n) return '<td class="num muted">-</td>';
      var names = c.days.filter(function (d) { return d.cat && (seg === 'A' ? d.date < c.D : d.date >= c.D); }).map(function (d) { return d.catOrders.map(function (o) { return esc(o.name) + ' · prep ' + dl(d.date) + ' · ' + q2(o.qty) + ' ' + esc(c.ingr.unit); }).join('<br>'); }).join('<br>');
      return '<td class="num has-cat" data-tip="' + esc('<div class="tip-t">Catering use</div>' + names) + '"><b>' + q2(n) + '</b></td>';
    }
    function status(c) {
      if (c.shortBeforeD) return '<span class="st-chip todo">Runs out ' + dl(c.runOut) + '</span>';
      if (c.totalCases) return '<span class="st-chip part">Order ' + c.totalCases + ' case' + (c.totalCases > 1 ? 's' : '') + '</span>';
      return '<span class="st-chip ok">Covered</span>';
    }
    var nCols = wc ? 11 : 8;
    var body = list.map(function (c) {
      var open = us.open[c.ingr.id];
      var row = '<tr class="us-row' + (open ? ' on' : '') + (c.hasCat ? ' row-cat' : '') + '" data-act="us-open" data-id="' + esc(c.ingr.id) + '">' +
        '<td class="left"><span class="us-car">' + I(open ? 'chevDown' : 'chevRight', 'xs') + '</span><b>' + esc(c.ingr.name) + '</b>' + (c.hasCat ? ' <span class="cat-chip">' + I('utensils', 'xs') + 'Catering</span>' : '') + '<div class="muted sm">' + esc(c.supplier.name) + '</div></td>' +
        '<td class="left nowrap"><b>' + dl(c.D) + '</b><div class="muted sm">order by ' + (c.cut.cutDate ? dl(c.cut.cutDate) + ' ' + tm(c.cut.cutMin) : '-') + '</div></td>' +
        '<td class="num">' + u(c, c.onHand) + '</td><td class="num">' + (c.A.inTr + c.B.inTr ? q2(c.A.inTr + c.B.inTr) : '<span class="muted">-</span>') + '</td>' +
        '<td class="num us-a">' + q2(c.A.daily) + '</td>' + (wc ? catCell(c, c.A.cat, 'A') : '') +
        '<td class="num us-a' + (c.leftAtD < 0 ? ' neg' : '') + '"><b>' + q2(c.leftAtD) + '</b></td>' +
        '<td class="num">' + q2(c.B.daily) + '</td>' + (wc ? catCell(c, c.B.cat, 'B') : '') +
        '<td class="num"><b>' + c.totalCases + '</b>' + (wc && c.catCases ? '<div class="muted sm">' + c.regCases + ' + ' + c.catCases + ' catering</div>' : '') + '</td>' +
        '<td>' + status(c) + '</td></tr>';
      return row + (open ? '<tr class="us-kid"><td colspan="' + nCols + '">' + usageDetail(c, wc) + '</td></tr>' : '');
    }).join('');
    var sups = O.suppliers().map(function (x) { return '<option value="' + x.id + '"' + (x.id === us.sid ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
    var bar = '<div class="ord-bar"><select class="select sup-sel" id="usSup"><option value="">All suppliers</option>' + sups + '</select>' +
      '<input class="input us-q" id="usQ" placeholder="Search item…" value="' + esc(us.q) + '">' + '<span class="spacer"></span>' +
      (wc ? '<label class="us-only"><input type="checkbox" id="usOnly"' + (us.only ? ' checked' : '') + '> Catering items only</label>' : '') +
      '<label class="incl-cat no-print" title="On: catering orders are counted in the usage. Off: daily use only, as today."><span>Show Catering</span><button type="button" class="inc-sw' + (us.cat ? ' on' : '') + '" data-act="us-cat"><span class="lbl">' + (us.cat ? 'ON' : 'OFF') + '</span></button></label></div>';
    var kpis = '<div class="us-kpis"><div class="us-k red"><b>' + nShort + '</b><span>run out before the next delivery</span></div><div class="us-k amber"><b>' + nOrder + '</b><span>need an order for the next delivery</span></div>' +
      (wc ? '<div class="us-k purple"><b>' + nCat + '</b><span>used by catering orders</span></div>' : '') +
      '<div class="us-k note">Daily use = usage per $1000 (UPT) × forecast sales. Catering use = menu qty × recipe, on the catering order\'s prep date. Click a row to see it day by day.</div></div>';
    var th = '<thead><tr class="us-grp"><th rowspan="2" class="left">Item</th><th rowspan="2" class="left">Next delivery</th><th rowspan="2">On Hand</th><th rowspan="2">In Transit</th>' +
      '<th colspan="' + (wc ? 3 : 2) + '" class="us-a">Until next delivery</th><th colspan="' + (wc ? 2 : 1) + '">Next delivery window</th><th rowspan="2">Suggested<br>cases</th><th rowspan="2">Status</th></tr>' +
      '<tr><th class="us-a">Daily use</th>' + (wc ? '<th class="us-a">Catering use</th>' : '') + '<th class="us-a">Left at delivery</th><th>Daily use</th>' + (wc ? '<th>Catering use</th>' : '') + '</tr></thead>';
    return page('<section class="card">' + head('analysis', 'Usage &amp; Coverage ' + newTag) + bar + kpis +
      '<div class="list-wrap"><table class="table set us-t">' + th + '<tbody>' + (body || '<tr><td colspan="' + nCols + '" class="empty">No items.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>');
  }
  function usageDetail(c, wc) {
    var un = esc(c.ingr.unit), cs = c.v.baseUnitsPerCase;
    var rows = c.days.map(function (d) {
      var tag = d.isD ? '<span class="us-tag d">Next delivery</span>' : d.isH ? '<span class="us-tag h">Following delivery</span>' : '';
      return '<tr class="' + (d.isD ? 'us-d' : '') + (d.close < 0 ? ' us-neg' : '') + '"><td class="left nowrap">' + dl(d.date) + ' ' + tag + '</td><td class="num">' + money(d.fct) + '</td><td class="num">' + q2(d.daily) + '</td>' +
        (wc ? '<td class="left">' + (d.cat ? '<b>' + q2(d.cat) + '</b> <span class="muted">' + d.catOrders.map(function (o) { return esc(o.name); }).join(', ') + '</span>' : '<span class="muted">-</span>') + '</td>' : '') +
        '<td class="num">' + (d.inbound || d.order ? '+' + q2(d.inbound + d.order) + (d.order ? '<div class="muted sm">suggested order (' + c.totalCases + ' case' + (c.totalCases === 1 ? '' : 's') + ')</div>' : '') : '<span class="muted">-</span>') + '</td><td class="num"><b>' + q2(d.close) + '</b></td></tr>';
    }).join('');
    var f = '<div class="us-f"><div class="t">How the suggestion is worked out</div>' +
      '<div>Daily use = ' + q2(c.upt) + ' ' + un + ' per $1000 × forecast $</div>' +
      '<div>Until ' + dl(c.D) + ': on hand ' + q2(c.onHand) + (c.A.inTr ? ' + in transit ' + q2(c.A.inTr) : '') + ' − daily ' + q2(c.A.daily) + (wc ? ' − catering ' + q2(c.A.cat) : '') + ' = <b' + (c.leftAtD < 0 ? ' class="neg"' : '') + '>' + q2(c.leftAtD) + ' ' + un + ' left</b></div>' +
      '<div>' + dl(c.D) + ' → ' + dl(c.H) + ': daily ' + q2(c.B.daily) + (wc ? ' + catering ' + q2(c.B.cat) : '') + ' ' + un + '</div>' +
      '<div>Order = ' + q2(c.A.daily + c.B.daily) + ' daily' + (wc ? ' + ' + q2(c.A.cat + c.B.cat) + ' catering' : '') + ' − ' + q2(c.avail) + ' on hand &amp; in transit = <b>' + q2(Math.max(0, c.need)) + ' ' + un + '</b> → ' + q2(Math.max(0, c.need)) + ' ÷ ' + q2(cs) + ' per case, rounded up = <b>' + c.totalCases + ' case' + (c.totalCases === 1 ? '' : 's') + '</b>' + (wc && c.catCases ? ' (' + c.regCases + ' regular + ' + c.catCases + ' for catering)' : '') + '</div>' +
      (c.shortBeforeD ? '<div class="neg"><b>Runs out on ' + dl(c.runOut) + ', before the next delivery.</b> An order cannot arrive in time: transfer from another site, buy locally, or order from another supplier item.</div>' : '') +
      '<div class="muted">Order by ' + (c.cut.cutDate ? dl(c.cut.cutDate) + ' ' + tm(c.cut.cutMin) : '-') + ' (supplier cut-off) for delivery ' + dl(c.D) + '.</div></div>';
    return '<div class="us-detail">' + f + '<table class="table us-days"><thead><tr><th class="left">Day</th><th>Forecast $</th><th>Daily use</th>' + (wc ? '<th class="left">Catering use</th>' : '') + '<th>Arriving</th><th>On hand at day end</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  // ---------- Credit Memo ----------
  function renderCredits() {
    var st = UI.ls('ocm'), all = O.credits().filter(function (c) { return UI.matchQ(st, supName(c.supplierId), c.no + ' ' + c.po + ' ' + c.invoice); });
    var rows = UI.pageOf(st, all).map(function (c) {
      return '<tr><td class="left"><span class="st-t ' + (c.status === 'Finalized' ? 'received' : 'created') + '">' + c.status + '</span></td><td class="left">' + esc(c.po || '-') + '</td><td class="left">' + esc(c.invoice || '-') + '</td><td class="left">' + esc(c.auth || '-') + '</td><td>' + fd(c.created) + '</td><td>' + esc(supName(c.supplierId)) + '</td><td class="right">' + money(O.creditTotal(c)) + '</td>' +
        '<td class="nowrap"><a class="icon-btn edit" href="#/ord/credit?id=' + c.id + '">' + I('pencil', 'sm') + '</a>' + (c.status !== 'Finalized' ? ' <button class="icon-btn del" data-act="ord-cm-del" data-id="' + c.id + '">' + I('trash', 'sm') + '</button>' : '') + ' <button class="icon-btn" data-act="ord-cm-audit" data-id="' + c.id + '">' + I('list', 'sm') + '</button></td></tr>';
    });
    return page(UI.listCard({ key: 'ocm', title: I('doc') + ' Credit Memo', desc: rangePill(S.addDays(S.today(), -90), S.today()), right: '<button class="btn primary" data-act="ord-cm-add">Add Credit</button>',
      head: [['Status', 'left'], ['P.O No.', 'left'], ['Invoice No.', 'left'], ['Authorization No.', 'left'], ['Created Date'], ['Supplier'], ['Credit Amount', 'right'], ['Action(s)', '', false]], rows: rows, total: all.length }));
  }
  function renderCredit() {
    var c = O.credit(P().id); if (!c) return page('<section class="card"><div class="card-body empty">Credit memo not found.</div></section>');
    var s = O.supplier(c.supplierId), ro = c.status === 'Finalized' ? ' disabled' : '';
    var rows = c.lines.map(function (l, i) { var v = O.vit(l.sku) || {}; return '<tr><td class="left">' + esc(l.sku) + '</td><td class="left">' + esc(v.name || l.sku) + '</td><td class="right">' + money(l.price) + '</td><td><input class="qty-box" type="number" min="0" data-cml="' + i + '" value="' + l.qty + '"' + ro + '></td><td class="right">' + money(l.price * l.qty) + '</td><td>' + (ro ? '' : '<button class="icon-btn del" data-act="ord-cm-ldel" data-i="' + i + '">' + I('trash', 'sm') + '</button>') + '</td></tr>'; }).join('');
    var items = O.vits(c.supplierId).map(function (v) { return '<option value="' + esc(v.sku) + '">' + esc(v.name) + ' (' + esc(v.sku) + ')</option>'; }).join('');
    return page('<section class="card"><div class="dt-bar" style="padding:8px 10px"><span class="dt-tab on">' + I('doc', 'sm') + 'Credit Memo</span><span class="spacer"></span>' +
      (ro ? '<span class="st-chip ok">Finalized</span>' : '<button class="btn primary" data-act="ord-cm-fin">' + I('save', 'sm') + 'Finalize</button><button class="btn success" data-act="ord-cm-save">' + I('save', 'sm') + 'Save</button>') +
      '<button class="btn primary" data-act="ord-cm-audit" data-id="' + c.id + '">' + I('users', 'sm') + 'Audit Trail</button><a class="btn danger" href="#/ord/credits">' + I('x', 'sm') + 'Close</a></div>' +
      '<div class="card-body"><label class="cm-note"><i>Credit Note: <b class="req">*</b></i><input class="input" id="cmNote" placeholder="Add Credit Note..." value="' + esc(c.note) + '"' + ro + '></label>' +
      '<div class="cm-grid"><div><b>Submitted to:</b> <span class="lnk">' + esc(s.name) + '</span></div><div><b>Credit Type:</b> ' + c.type + '</div><div><b>Order No: <i class="req">*</i></b> <input class="input" id="cmPo" placeholder="Order Number" value="' + esc(c.po) + '"' + ro + '></div><div><b>Invoice No.: <i class="req">*</i></b> <input class="input" id="cmInv" placeholder="Invoice" value="' + esc(c.invoice) + '"' + ro + '></div>' +
      '<div><b>Phone:</b> ' + esc(s.phone || '') + '</div><div><b>Created Date:</b> ' + fd(c.created) + '</div><div><b>Credit No.:</b> ' + c.no + '</div><div><b>Authorization No.:</b> <input class="input" id="cmAuth" placeholder="Authorization" value="' + esc(c.auth) + '"' + ro + '></div>' +
      '<div><b>Status:</b> ' + c.status + '</div></div>' +
      (ro ? '' : '<select class="select sup-sel" id="cmItem"><option value="">Search and Add Item</option>' + items + '</select>') + '</div>' +
      '<div class="list-wrap">' + (rows ? '<table class="table set"><thead><tr><th class="left">SKU No.</th><th class="left">Supplier Item Name</th><th class="right">Price (per case)</th><th>Credit Qty.</th><th class="right">Credit Amount</th><th>Action(s)</th></tr></thead><tbody>' + rows + '<tr class="tot"><td colspan="4" class="right">Total Credit :</td><td class="right"><b>' + money(O.creditTotal(c)) + '</b></td><td></td></tr></tbody></table>' : '<div class="nodata">No data to display</div>') + '</div><div style="height:12px"></div></section>');
  }

  // ---------- Alert Setup: Low Inventory Alert ----------
  function renderAlerts() {
    var al = ui.al = ui.al || O.alerts().map(function (a) { return Object.assign({}, a); });
    var have = {}; al.forEach(function (a) { have[a.ingrId] = true; });
    var opts = S.ingredients.filter(function (g) { return !have[g.id] && O.vitsByIngr(g.id).length; }).sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (g) { return '<option value="' + esc(g.id) + '">' + esc(g.name) + '</option>'; }).join('');
    var nx = O.cateringNeed(S.today(), S.addDays(S.today(), 7));
    var rows = al.map(function (a, i) {
      var g = S.ingredients.find(function (x) { return x.id === a.ingrId; }) || { name: a.ingrId, unit: '' }, oh = O.site(a.ingrId).onHand, low = oh < a.qty, cn = nx[a.ingrId] ? nx[a.ingrId].qty : 0;
      return '<tr><td class="left">' + esc(g.name) + '</td><td>' + esc(g.unit) + '</td><td><input class="qty-box" type="number" min="0" step="0.01" data-alq="' + i + '" value="' + a.qty + '"></td><td class="num">' + q2(oh) + (low ? ' <span class="st-chip todo">Low</span>' : '') + '</td><td class="num">' + (cn ? '<span class="cat-chip">' + I('utensils', 'xs') + q2(cn) + '</span>' : '-') + '</td><td><button class="icon-btn del" data-act="ord-al-del" data-i="' + i + '">' + I('trash', 'sm') + '</button></td></tr>';
    }).join('');
    return page('<section class="card">' + head('clock', 'Low Inventory Alert', '<button class="btn success" data-act="ord-al-save">' + I('save', 'sm') + 'Save</button>') +
      '<div class="ord-bar"><select class="select sup-sel" id="alItem"><option value="">Search Item</option>' + opts + '</select></div>' +
      '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Ingredient</th><th>Reporting Unit</th><th>Alert Quantity</th><th>On Hand</th><th>Catering next 7 days ' + newTag + '</th><th>Action</th></tr></thead><tbody>' + (rows || '<tr><td colspan="6" class="empty">Search an item to add an alert.</td></tr>') + '</tbody></table></div><div style="height:12px"></div></section>');
  }

  // ---------- User Management ----------
  function ini(u) { return (u.first[0] || '') + (u.last[0] || ''); }
  function renderUsers() {
    var tab = P().tab || 'users', tabsH = [['users', 'Users', 'users'], ['inactive', 'Deactivated Users', 'user'], ['audit', 'Audit Trail', 'report']].map(function (t) { return '<a class="dt-tab' + (tab === t[0] ? ' on' : '') + '" href="#/ord/users?tab=' + t[0] + '">' + I(t[2], 'sm') + t[1] + '</a>'; }).join('');
    var inner;
    if (tab === 'audit') {
      var uid = ui.uaUser || '', list = O.uaudit().filter(function (a) { return a.user === uid; });
      var uname = function (id) { var u = O.users().find(function (x) { return x.id === id; }); return u ? u.first + ' ' + u.last : id; };
      inner = '<div class="ord-bar"><select class="select sup-sel" id="uaUser"><option value="">Select User</option>' + O.users().map(function (u) { return '<option value="' + u.id + '"' + (u.id === uid ? ' selected' : '') + '>' + esc(u.first + ' ' + u.last) + '</option>'; }).join('') + '</select></div>' +
        (uid ? '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Date &amp; Time</th><th class="left">Action Performed For</th><th class="left">Action Performed By</th><th class="left">Action</th><th>Previous Value</th><th class="left">Updated Value</th></tr></thead><tbody>' +
          (list.map(function (a) { return '<tr><td class="left">' + fd(a.at.slice(0, 10)) + ' ' + tm(+a.at.slice(11, 13) * 60 + +a.at.slice(14, 16)) + '</td><td class="left">' + esc(uname(a.user)) + '</td><td class="left">' + esc(a.by) + '</td><td class="left">' + esc(a.what) + '</td><td>' + esc(a.prev) + '</td><td class="left">' + esc(a.next) + '</td></tr>'; }).join('') || '<tr><td colspan="6" class="empty">No data to display</td></tr>') + '</tbody></table></div>'
          : '<div class="cs-empty big">' + I('box') + '<div>No data to display</div></div>');
    } else {
      var act = tab === 'users';
      inner = '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Name</th><th class="left">Contact Details</th><th>Action(s)</th></tr></thead><tbody>' +
        (O.users().filter(function (u) { return u.active === act; }).map(function (u) {
          return '<tr><td class="left"><span class="av">' + ini(u) + '</span><b>' + esc(u.first + ' ' + u.last) + '</b></td><td class="left">' + esc(u.email) + '<div class="muted">' + esc(u.phone || '-') + '</div></td><td class="nowrap">' +
            (act ? '<button class="icon-btn edit" data-act="ord-u-edit" data-id="' + u.id + '">' + I('pencil', 'sm') + '</button> <button class="icon-btn" data-act="na">' + I('key', 'sm') + '</button> <button class="icon-btn del" data-act="ord-u-act" data-id="' + u.id + '">' + I('trash', 'sm') + '</button>' : '<button class="btn sm primary" data-act="ord-u-act" data-id="' + u.id + '">Activate</button>') + '</td></tr>';
        }).join('') || '<tr><td colspan="3" class="empty">No users.</td></tr>') + '</tbody></table></div>';
    }
    return page('<section class="card"><div class="dt-bar" style="padding:8px 10px">' + tabsH + '<span class="spacer"></span>' + (tab === 'users' ? '<button class="btn primary" data-act="ord-u-edit" data-id="">' + I('plus', 'sm') + 'Add User</button>' : '') + '</div>' + inner + '<div style="height:12px"></div></section>');
  }
  function userModal(id) {
    var u = id ? O.users().find(function (x) { return x.id === id; }) : { first: '', last: '', email: '', phone: '', active: true };
    ui.uEdit = Object.assign({}, u); ui.uTab = ui.uTab || 'gen';
    var gen = '<div class="um-gen"><div class="um-ph">' + I('user') + '</div><div class="set-grid2">' + UI.field('First Name', '<input class="input" id="umFirst" value="' + esc(u.first) + '">', true) + UI.field('Last Name', '<input class="input" id="umLast" value="' + esc(u.last) + '">') +
      UI.field('Email ID', '<input class="input" id="umEmail" value="' + esc(u.email) + '">') + UI.field('Phone Number', '<input class="input" id="umPhone" placeholder="+1 Phone Number" value="' + esc(u.phone || '') + '">') + '</div></div>';
    var sites = '<div class="um-sites"><div class="um-sh"><span>Assign Sites</span><a class="lnk" href="#" data-act="na">Add All</a></div><select class="select"><option>Select Site</option></select><div class="um-site"><b>' + esc(S.siteName) + '</b><span class="home-tag">Home Site</span><input class="input" placeholder="PIN" style="width:100px"><span class="icon-btn">' + I('home', 'sm') + '</span></div></div>';
    ui.modal = { title: '<span class="av sm">' + (u.first ? ini(u) : I('user', 'xs')) + '</span>' + esc(u.first ? u.first + ' ' + u.last : 'Add User'), wide: true,
      body: '<div class="um"><div class="um-nav"><button class="' + (ui.uTab === 'gen' ? 'on' : '') + '" data-act="ord-u-tab" data-t="gen" data-id="' + (id || '') + '">General Information</button><button class="' + (ui.uTab === 'sites' ? 'on' : '') + '" data-act="ord-u-tab" data-t="sites" data-id="' + (id || '') + '">Site(s)</button></div><div class="um-body">' + (ui.uTab === 'gen' ? gen : sites) + '</div></div>',
      foot: (id ? '<button class="btn danger" data-act="ord-u-act" data-id="' + id + '">' + I('trash', 'sm') + 'Delete</button><span class="spacer"></span>' : '<span class="spacer"></span>') + '<button class="btn primary" data-act="ord-u-save" data-id="' + (id || '') + '">' + I('pencil', 'sm') + (id ? 'Update' : 'Save') + '</button>' };
  }

  // ---------- Settings: Cloud Connection ----------
  function renderCloud() {
    function c(name, ic) { return '<div class="cc-card"><div class="cc-ic">' + I(ic) + '</div><b>' + name + '</b><button class="btn primary sm" data-act="ord-cloud" data-n="' + name + '">Connect</button></div>'; }
    return page('<section class="card set-card"><div class="card-head"><h1>Setup your Cloud Connection</h1></div><div class="card-body"><p>Manage your cloud connections to store your organization\'s data related to this application.</p>' +
      '<div class="cc-grid">' + c('Dropbox', 'box') + c('Amazon S3', 'cloud') + '</div><p class="muted"><i>Note: After you switch cloud connections, you will no longer be able to access file uploaded from the current cloud storage.</i></p></div></section>');
  }

  // ---------- Zip Inventory > Ingredients > ingredient (General / Supplier Item / UoM / Storage / Used In Recipes) ----------
  function ingrOf() { var id = P().id; return S.ingredients.find(function (g) { return g.id === id; }) || S.ingredients[0]; }
  function renderIngredient() {
    var g = ingrOf(), tab = P().tab || 'general', st = O.site(g.id), base = 'inv/ingredient?id=' + enc(g.id), vits = O.vitsByIngr(g.id);
    var list = [{ k: 'general', l: 'General', i: 'doc' }, { k: 'supplier', l: 'Supplier Item', i: 'user' }, { k: 'uom', l: 'Unit Of Measurement', i: 'user' }, { k: 'storage', l: 'Site Storage Location', i: 'list' }, { k: 'used', l: 'Used In Recipes', i: 'doc' }];
    var inner;
    if (tab === 'general') {
      var sob = ui.igSob != null && ui.igFor === g.id ? ui.igSob : st.orderType;
      inner = '<div class="card-body"><div class="ig-top"><div class="ig-img">' + I('leaf') + '</div><div class="set-grid4">' +
        UI.field('Ingredient Id', '<input class="input" value="' + esc(g.id) + '" disabled>', true) + UI.field('Ingredient Name', '<input class="input" value="' + esc(g.name) + '">', true) +
        UI.field('Category', '<select class="select"><option>' + esc(O.catOf(g)) + '</option></select>', true) + UI.field('Storage Location', '<select class="select"><option>Assign Storage Location</option></select><span class="chip-b">' + (O.catOf(g) === 'Dairy' ? 'Walk-in Cooler' : O.catOf(g) === 'Produce' ? 'Produce Cooler' : 'Dry Storage') + ' ×</span>') +
        UI.field('Count Frequency', '<span class="cf"><span>Daily</span><span class="on">' + I('check', 'xs') + 'Weekly</span><span class="on">' + I('check', 'xs') + 'Monthly</span></span>') + UI.field('Is Active', sw(true, 'na')) +
        UI.field('Variance Count Limit', '<span class="input-group"><input class="input"><span class="addon">%</span></span>') + '</div></div>' +
        '<div class="sec-t">Reporting Unit Configuration</div><div class="set-grid4">' + UI.field('Item Type', '<input class="input" value="' + (/lb|oz|kg|g$/.test(g.unit) ? 'Weight' : /qt|gal|l$|ml|fl/.test(g.unit) ? 'Volume' : 'Count') + ' (' + esc(g.unit) + ')" disabled>') + UI.field('Is Custom Reporting Unit', sw(false, 'na')) + UI.field('Custom Reporting Unit', '<select class="select" disabled><option>-</option></select>') + UI.field('Conversion Multiplier From Base Unit', '<input class="input" value="1" disabled>') + '</div>' +
        '<div class="sec-t">Advanced Settings</div><div class="set-grid4">' + UI.field('Copy Actual to ideal', sw(false, 'na')) +
        UI.field('Suggest order based on', '<select class="select" id="igSob"><option value="NONE"' + (sob === 'NONE' ? ' selected' : '') + '>None</option><option value="FCT"' + (sob === 'FCT' ? ' selected' : '') + '>Actual Usage (Per $1000)</option><option value="PAR"' + (sob === 'PAR' ? ' selected' : '') + '>PAR Level</option></select>') +
        (sob === 'PAR' ? UI.field('Min PAR (' + esc(g.unit) + ')', '<input class="input" id="igPar" type="number" min="0" value="' + st.minPar + '">') + UI.field('Re-order Qty (cases)', '<input class="input" id="igRe" type="number" min="0" value="' + st.reorder + '">') : '') + '</div>' +
        '<div class="cat-note">' + I('utensils', 'sm') + '<span><b>Catering</b> ' + newTag + ' is added on top of this setting: with <b>None</b> or <b>PAR Level</b>, upcoming catering for ' + esc(g.name) + ' is still suggested on its Catering Primary supplier item (' + esc((O.primaryVit(g.id) || {}).name || 'not set') + ').</span></div></div>';
    } else if (tab === 'supplier') {
      inner = '<div class="ord-bar"><span class="spacer"></span><select class="select sup-sel"><option>Select Site to view price</option><option>' + esc(S.siteName) + '</option></select><button class="btn primary" data-act="na">' + I('plus', 'sm') + 'Add New</button></div><div class="list-wrap"><table class="table set"><thead><tr><th>SKU No.</th><th class="left">Supplier Name</th><th class="left">Name</th><th>Enable Packs</th><th>Case Size</th><th>Pack Size</th><th>Conversion</th><th class="right">Invoice Price(per case)</th><th>Catering Primary ' + newTag + '</th><th>Action(s)</th></tr></thead><tbody>' +
        (vits.map(function (v) { return '<tr><td>' + esc(v.sku) + '</td><td class="left">' + esc(supName(v.supplierId)) + '</td><td class="left">' + esc(v.name) + '</td><td>' + (v.packs > 1 ? 'Yes' : 'No') + '</td><td>' + v.packs + ' Packs</td><td class="lnk">' + q2(v.packQty) + ' ' + esc(v.packUnit) + '</td><td>' + q2(v.baseUnitsPerCase) + ' ' + esc(g.unit) + '</td><td class="right">' + money(v.price) + '</td>' +
          '<td>' + (v.cateringPrimary ? '<span class="prim on">' + I('star', 'sm') + 'Primary</span>' : '<button class="prim" data-act="ord-prim" data-sku="' + esc(v.sku) + '">' + I('star', 'sm') + 'Make primary</button>') + '</td><td><button class="icon-btn edit" data-act="ord-vit-edit" data-sku="' + esc(v.sku) + '">' + I('pencil', 'sm') + '</button></td></tr>'; }).join('') || '<tr><td colspan="10" class="empty">No supplier items.</td></tr>') + '</tbody></table></div>';
    } else if (tab === 'uom') {
      var v0 = vits[0];
      inner = '<div class="ord-bar"><span class="spacer"></span><button class="btn primary" data-act="na">' + I('plus', 'sm') + 'Add New</button></div><div class="list-wrap"><table class="table set"><thead><tr><th class="left">Unit</th><th class="left">Inventory Count(Max 6)</th><th class="left">Recipe Unit</th><th>Conversion Value</th><th class="left">Status</th><th>Action(s)</th></tr></thead><tbody>' +
        [['Supplier - Case Unit', 'Yes', 'No', v0 ? q2(v0.baseUnitsPerCase) : 1], ['Supplier - Pack Unit', 'Yes', 'No', v0 ? q2(v0.packQty) : 1], ['Supplier - Base Unit', 'Yes', 'Yes', 1]].map(function (r) { return '<tr><td class="left">' + r[0] + '</td><td class="left">' + r[1] + '</td><td class="left">' + r[2] + '</td><td>' + r[3] + '</td><td class="left">Active</td><td>' + I('pencil', 'sm') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    } else if (tab === 'storage') {
      inner = '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Site</th><th class="left">Storage Location</th></tr></thead><tbody><tr><td class="left">' + esc(S.siteName) + '</td><td class="left">' + (O.catOf(g) === 'Dairy' ? 'Walk-in Cooler' : O.catOf(g) === 'Produce' ? 'Produce Cooler' : 'Dry Storage') + '</td></tr></tbody></table></div>';
    } else {
      inner = '<div class="list-wrap"><table class="table set"><thead><tr><th class="left">Item</th><th class="left">Type</th><th>Recipe Qty</th><th>Unit</th></tr></thead><tbody>' +
        (S.usedIn('INGREDIENT', g.id).map(function (u) { var m = u.type === 'MENU' ? S.allMenu.find(function (x) { return x.posId === u.id; }) : null; return '<tr><td class="left">' + esc(u.name) + (catUse(u) ? ' <span class="cat-chip">' + I('utensils', 'xs') + 'Catering</span>' : '') + '</td><td class="left">' + (u.type === 'MENU' ? 'Menu Item' : 'Prep Item') + '</td><td>' + q2(u.qty) + '</td><td>' + esc(u.unit || g.unit) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="empty">Not used in any recipe.</td></tr>') + '</tbody></table></div>';
    }
    return page(UI.tabs(list, tab, base, (tab === 'general' ? '<button class="btn success" data-act="ord-ig-save" data-id="' + esc(g.id) + '">' + I('save', 'sm') + 'Save</button>' : '') + UI.closeBtn('inv/ingredients')) + '<section class="card set-card">' + inner + '<div style="height:12px"></div></section>');
  }

  // ======================================================================
  // routes + events
  // ======================================================================
  var SET = [['Zip Ordering', 'ord/hub']];
  function supCrumb(site) { return function () { var s = O.supplier(P().id) || {}; return SET.concat([['Suppliers', site ? 'ord/set-site-suppliers' : 'ord/set-suppliers'], [s.name || '']]); }; }
  var routes = {
    'ord/dashboard': { app: 'ord', render: renderDash },
    'ord/ordering': { app: 'ord', render: renderOrdering },
    'ord/usage': { app: 'ord', render: renderUsage },
    'ord/checkout': { app: 'ord', render: renderConfirm, nav: 'ord/ordering' },
    'ord/history': { app: 'ord', render: renderHistory2 },
    'ord/credits': { app: 'ord', render: renderCredits },
    'ord/credit': { app: 'ord', render: renderCredit, nav: 'ord/credits' },
    'ord/alerts': { app: 'ord', render: renderAlerts },
    'ord/users': { app: 'ord', render: renderUsers },
    'ord/order': { app: 'ord', render: renderOrder, nav: 'ord/history' },
    'ord/invoices': { app: 'ord', render: renderInvoices },
    'ord/invoice': { app: 'ord', render: renderInvoice, nav: 'ord/invoices' },
    'ord/guides': { app: 'ord', render: renderGuides2 },
    'ord/guide': { app: 'ord', render: renderGuideEdit, nav: 'ord/guides' },
    'ord/catering': { app: 'ord', render: renderCatOrders },
    'ord/catering-order': { app: 'ord', render: renderCatOrder, nav: 'ord/catering' },
    'ord/prices': { app: 'ord', render: renderPrices },
    'ord/reports': { app: 'ord', render: renderReports2 },
    'ord/report-price': { app: 'ord', render: renderPriceTrend, nav: 'ord/reports' },
    'ord/report-usage': { app: 'ord', render: renderUsageReport, nav: 'ord/reports' },
    'ord/report-catering': { app: 'ord', render: renderCatReport, nav: 'ord/reports' },
    'ord/analysis': { app: 'ord', render: renderAnalysis, nav: 'ord/reports' },
    'ord/hub': { app: 'ord', settings: true, crumb: SET, render: function () { return renderHub() + verSwitch(); } },
    'ord/set-suppliers': { app: 'ord', settings: true, crumb: SET.concat([['Suppliers']]), render: function () { return supList(false); } },
    'ord/set-supplier': { app: 'ord', settings: true, crumb: supCrumb(false), render: function () { return renderSupplier(false); } },
    'ord/set-site-suppliers': { app: 'ord', settings: true, crumb: SET.concat([['Suppliers (site)']]), render: function () { return supList(true); } },
    'ord/set-site-supplier': { app: 'ord', settings: true, crumb: supCrumb(true), render: function () { return renderSupplier(true); } },
    'ord/set-catering': { app: 'ord', settings: true, crumb: SET.concat([['Catering Ordering']]), render: renderCatSettings },
    'ord/set-cloud': { app: 'ord', settings: true, crumb: SET.concat([['Cloud Connection']]), render: renderCloud },
    'inv/ingredient': { app: 'inv', settings: true, crumb: function () { return [['Zip Inventory', 'inv/hub'], ['Ingredients', 'inv/ingredients'], [ingrOf().name]]; }, render: renderIngredient }
  };
  var apps = { ord: { title: 'Zip Ordering', icon: 'cart', nav: [
    { label: 'Dashboard', icon: 'home', route: 'ord/dashboard' },
    { label: 'Ordering', icon: 'cart', route: 'ord/ordering' },
    { label: 'Usage & Coverage', icon: 'analysis', route: 'ord/usage' },
    { label: 'Catering Orders', icon: 'utensils', route: 'ord/catering' },
    { label: 'Historical Orders', icon: 'report', route: 'ord/history' },
    { label: 'Invoices', icon: 'invoice', route: 'ord/invoices' },
    { label: 'Credit Memo', icon: 'doc', route: 'ord/credits' },
    { label: 'Order Guides', icon: 'list', route: 'ord/guides' },
    { label: 'Alert Setup', icon: 'clock', route: 'ord/alerts' },
    { label: 'Supplier Item Price List', icon: 'tag', route: 'ord/prices' },
    { label: 'Reports', icon: 'analysis', route: 'ord/reports' },
    { label: 'User Management', icon: 'users', route: 'ord/users' }
  ] } };

  function qtyOf(key, def) { var x = ui.qty[key]; return x == null ? def : +x || 0; }
  function addRow(sku) {
    var v = O.vit(sku), sg = O.suggest(v.supplierId), r = sg.rows.find(function (x) { return x.sku === sku; });
    var incl = ver() === 'combined' && ui.inclCat && O.catCfg().enabled;
    var q = qtyOf(sku, incl ? r.totalCases : r.regCases);
    if (!q) { toast('Enter a quantity first.'); return; }
    var catPart = incl ? Math.min(q, r.catCases) : 0;
    O.cartAdd({ sku: sku, qty: q, kind: 'reg', catQty: catPart, orders: catPart && r.cat ? r.cat.orders.map(function (o) { return o.id; }) : [], replace: true, sugg: incl ? r.totalCases : r.regCases });
    delete ui.qty[sku];
    toast('Product(s) added to cart.');
  }
  function addCat(sku) {
    var v = O.vit(sku), r = O.suggest(v.supplierId).rows.find(function (x) { return x.sku === sku; });
    if (!r || !r.catCases) return 0;
    O.cartAdd({ sku: sku, qty: r.catCases, kind: 'cat', catQty: r.catCases, orders: r.cat.orders.map(function (o) { return o.id; }), replace: true, sugg: r.catCases });
    return 1;
  }
  return {
    routes: routes, apps: apps,
    click: function (act, el, e) {
      switch (act) {
        case 'ord-ver': var c = O.catCfg(); c.display = el.dataset.v; O.saveCatCfg(c); toast(VER[c.display] + ' · ' + VNAME[c.display]); render(); return true;
        case 'us-cat': ui.us.cat = !ui.us.cat; localStorage.setItem('pmix.usCat', ui.us.cat ? '1' : '0'); render(); return true;
        case 'us-open': ui.us.open[el.dataset.id] = !ui.us.open[el.dataset.id]; render(); return true;
        case 'ord-catdd': ui.catDDOpen = !ui.catDDOpen; render(); return true;
        case 'ord-qtg': ui.qOpen = !ui.qOpen; if (!ui.qOpen) ui.q = ''; render(); if (ui.qOpen) { var qi = document.getElementById('ordQ'); if (qi) qi.focus(); } return true;
        case 'ord-incl': ui.inclCat = !ui.inclCat; localStorage.setItem('pmix.ordIncl', ui.inclCat ? '1' : '0'); ui.qty = {}; render(); return true;
        case 'ord-cat-open': if (!e.target.closest('button.btn')) { ui.catOpen = !ui.catOpen; render(); } return true;
        case 'ord-add': addRow(el.dataset.sku); render(); return true;
        case 'ord-add-g': var q = qtyOf('g' + el.dataset.sku, 1); if (q) { O.cartAdd({ sku: el.dataset.sku, qty: q, kind: 'reg', replace: true }); toast('Product(s) added to cart.'); } render(); return true;
        case 'ord-addall':
          var sg = O.suggest(sel()), incl = ver() === 'combined' && ui.inclCat, n = 0;
          sg.rows.forEach(function (r) { var q2_ = qtyOf(r.sku, incl ? r.totalCases : r.regCases); if (q2_ > 0) { O.cartAdd({ sku: r.sku, qty: q2_, kind: 'reg', catQty: incl ? Math.min(q2_, r.catCases) : 0, orders: incl && r.cat ? r.cat.orders.map(function (o) { return o.id; }) : [], replace: true, sugg: incl ? r.totalCases : r.regCases }); n++; } });
          ui.qty = {}; toast(n ? n + ' product(s) added to cart.' : 'No suggested quantities to add.'); render(); return true;
        case 'ord-last':
          var last = O.orders().find(function (o) { return o.supplierId === sel() && o.status !== 'Cancelled'; });
          if (!last) { toast('No last order for this supplier.'); return true; }
          last.lines.forEach(function (l) { ui.qty[l.sku] = l.qty; }); toast('Quantities from P.O ' + last.po + ' - press Add or Add All.'); render(); return true;
        case 'ord-cat-add': addCat(el.dataset.sku); toast('Catering added to cart.'); render(); return true;
        case 'ord-cat-all': e.stopPropagation(); var cnt = 0; O.suggest(sel()).rows.forEach(function (r) { if (r.catCases) cnt += addCat(r.sku); }); toast(cnt + ' catering item(s) added to cart.'); render(); return true;
        case 'ord-why': whyModal(el.dataset.sku); render(); return true;
        case 'ord-modal-x': ui.modal = null; render(); return true;
        case 'ord-cart-del': O.cartRemove(+el.dataset.i); render(); return true;
        case 'ord-cart-clear': O.cartClear(); render(); return true;
        case 'ord-confirm':
          ui.modal = { cls: 'warn', title: 'Confirmation', body: '<p class="cf-p">Once an order is submitted to ' + esc(supName(el.dataset.sid)) + ' it cannot be modified. Do you want to submit the order?</p>', foot: '<span class="spacer"></span><button class="btn success" data-act="ord-submit" data-sid="' + el.dataset.sid + '">Yes</button><button class="btn danger" data-act="ord-modal-x">No</button>' };
          render(); return true;
        case 'ord-submit':
          var cats = {}; O.cart().forEach(function (c) { if (c.supplierId === el.dataset.sid) (c.orders || []).forEach(function (id) { cats[id] = true; }); });
          var note = Object.keys(cats).map(function (id) { var x = S.orders().find(function (y) { return y.id === id; }); return x ? x.name + ' (prep ' + fd(S.prepDateOf(x)) + ')' : ''; }).filter(Boolean).join(', ');
          var o = O.checkout(el.dataset.sid, note ? 'Includes catering: ' + note : '');
          if (o) { okModal('Your order(s) has been submitted to your Supplier(s)'); location.hash = '#/ord/history'; }
          return true;
        case 'ord-cancel': var why = prompt('Cancellation reason', 'Ordered by mistake'); if (why != null) { O.cancel(el.dataset.po, why); toast('Order cancelled.'); render(); } return true;
        case 'ord-g-del': if (confirm('Delete this order guide?')) { O.deleteGuide(el.dataset.id); toast('Order guide deleted.'); render(); } return true;
        case 'ord-g-copy': var gs0 = O.guides()[0]; if (gs0) { O.copyGuide(gs0.id); toast('Copied "' + gs0.name + '".'); render(); } return true;
        case 'ord-g-add':
          var ge = guideDraft(), sk = el.dataset.sku, ix = ge.items.findIndex(function (x) { return x.sku === sk; });
          if (ix >= 0 && ui.qty['ge' + sk] == null) ge.items.splice(ix, 1);
          else { var gq = qtyOf('ge' + sk, 0); if (ix >= 0) ge.items[ix].qty = gq; else ge.items.push({ sku: sk, qty: gq }); }
          delete ui.qty['ge' + sk]; render(); return true;
        case 'ord-g-rm': guideDraft().items.splice(+el.dataset.i, 1); render(); return true;
        case 'ord-g-save':
          var gd = guideDraft(); gd.name = (document.getElementById('gName') || {}).value || gd.name;
          if (!gd.name.trim()) { toast('Enter the order guide name.'); return true; }
          var saved = O.saveGuide({ id: gd.id, name: gd.name.trim(), isNew: gd.isNew, items: gd.items });
          ui.gEdit = null; toast('Order guide saved.'); location.hash = '#/ord/guides'; return saved && true;
        case 'ord-pt-view': render(); return true;
        case 'ord-iu-tg': ui.iu.open[el.dataset.id] = !ui.iu.open[el.dataset.id]; render(); return true;
        case 'ord-iu-all':
          if (!ui.iu || !ui.iu.cat) { toast('Select an ingredient category first.'); return true; }
          var allOpen = true; S.ingredients.forEach(function (g) { if (O.catOf(g) === ui.iu.cat && !ui.iu.open[g.id]) allOpen = false; });
          S.ingredients.forEach(function (g) { if (O.catOf(g) === ui.iu.cat) ui.iu.open[g.id] = !allOpen; }); render(); return true;
        case 'ord-cm-add':
          ui.modal = { title: 'Add Credit Memo', body: '<div class="set-grid1">' + UI.field('Supplier', '<select class="select" id="cmSup"><option value="">Select a supplier</option>' + O.suppliers().map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') + '</select>', true) + UI.field('Date', '<input class="input" type="date" id="cmDate" value="' + S.today() + '">') + '</div>', foot: '<span class="spacer"></span><button class="btn success" data-act="ord-cm-create">Ok</button>' };
          render(); return true;
        case 'ord-cm-create':
          var csid = document.getElementById('cmSup').value; if (!csid) { toast('Select a supplier.'); return true; }
          var cm = O.addCredit(csid, document.getElementById('cmDate').value || S.today()); ui.modal = null; toast('Manual Credit Memo created successfully.'); location.hash = '#/ord/credit?id=' + cm.id; return true;
        case 'ord-cm-del': if (confirm('Delete this credit memo?')) { O.deleteCredit(el.dataset.id); render(); } return true;
        case 'ord-cm-ldel': var cl = O.credit(P().id); cl.lines.splice(+el.dataset.i, 1); O.saveCredit(cl.id, {}); render(); return true;
        case 'ord-cm-save': case 'ord-cm-fin':
          var cf = { note: document.getElementById('cmNote').value, po: document.getElementById('cmPo').value, invoice: document.getElementById('cmInv').value, auth: document.getElementById('cmAuth').value };
          if (act === 'ord-cm-fin') { if (!cf.note || !cf.po || !cf.invoice) { toast('Credit Note, Order No and Invoice No. are required.'); return true; } if (!O.credit(P().id).lines.length) { toast('Add at least one item.'); return true; } cf.status = 'Finalized'; }
          O.saveCredit(P().id, cf); toast(act === 'ord-cm-fin' ? 'Credit memo finalized.' : 'Saved.'); render(); return true;
        case 'ord-cm-audit':
          var cma = O.credit(el.dataset.id);
          ui.modal = { title: 'Audit Trail Report', body: '<table class="table set"><thead><tr><th class="left">Date</th><th class="left">Action Performed By</th><th class="left">Actions</th></tr></thead><tbody>' + cma.audit.map(function (a) { return '<tr><td class="left">' + fd(a.at.slice(0, 10)) + '</td><td class="left">' + esc(a.by) + '</td><td class="left">' + esc(a.what) + '</td></tr>'; }).join('') + '</tbody></table>' };
          render(); return true;
        case 'ord-al-del': ui.al.splice(+el.dataset.i, 1); render(); return true;
        case 'ord-al-save': O.saveAlerts(ui.al.map(function (a) { return Object.assign({}, a); })); toast('Low inventory alerts saved.'); render(); return true;
        case 'ord-u-edit': ui.uTab = 'gen'; userModal(el.dataset.id); render(); return true;
        case 'ord-u-tab': ui.uTab = el.dataset.t; userModal(el.dataset.id); render(); return true;
        case 'ord-u-save':
          var uu = ui.uEdit, f = document.getElementById('umFirst');
          if (f) { uu.first = f.value.trim(); uu.last = document.getElementById('umLast').value.trim(); uu.email = document.getElementById('umEmail').value.trim(); uu.phone = document.getElementById('umPhone').value.trim(); }
          if (!uu.first) { toast('First Name is required.'); return true; }
          O.saveUser(uu); ui.modal = null; toast(el.dataset.id ? 'User updated.' : 'User added.'); render(); return true;
        case 'ord-u-act':
          var ua = O.users().find(function (x) { return x.id === el.dataset.id; });
          if (ua.active && !confirm('Deactivate ' + ua.first + ' ' + ua.last + '?')) return true;
          ua.active = !ua.active; O.saveUser(ua); ui.modal = null; toast(ua.active ? 'User activated.' : 'User deactivated.'); render(); return true;
        case 'ord-cloud': toast(el.dataset.n + ' connection is not part of the prototype.'); return true;
        case 'ord-ig-save':
          var igv = document.getElementById('igSob').value, igp = { orderType: igv };
          if (igv === 'PAR') { igp.minPar = +document.getElementById('igPar').value || 0; igp.reorder = +document.getElementById('igRe').value || 0; }
          O.saveSite(el.dataset.id, igp); ui.igSob = null; toast('Ingredient saved - suggested order updated.'); render(); return true;
        case 'ord-audit':
          var od = O.order(el.dataset.po);
          ui.modal = { title: 'Audit Trail Report', body: '<table class="table set"><thead><tr><th class="left">Date</th><th class="left">Action Performed By</th><th class="left">Actions</th></tr></thead><tbody>' + od.audit.map(function (a) { return '<tr><td class="left">' + fd(a.at.slice(0, 10)) + '</td><td class="left">' + esc(a.by) + '</td><td class="left">' + esc(a.what) + ' at ' + fd(a.at.slice(0, 10)) + ' ' + a.at.slice(11, 16) + '</td></tr>'; }).join('') + '</tbody></table>' };
          render(); return true;
        case 'ord-invview': ui.invView = el.dataset.v; render(); return true;
        case 'ord-receive': O.receive(el.dataset.po); toast('Invoice received - on hand updated.'); render(); return true;
        case 'ord-plan-add': O.cartAdd({ sku: el.dataset.sku, qty: +el.dataset.q, kind: 'cat', catQty: +el.dataset.q, orders: [el.dataset.oid], delivery: el.dataset.d, sugg: +el.dataset.q }); toast('Added to cart for ' + fd(el.dataset.d) + '.'); render(); return true;
        case 'ord-plan-all':
          var co = O.cateringOrders().find(function (x) { return x.id === el.dataset.oid; }), k = 0;
          O.planForOrder(co).forEach(function (x) { var left = x.v && x.delivery ? Math.max(0, x.cases - x.ordered - x.inCart) : 0; if (left) { O.cartAdd({ sku: x.v.sku, qty: left, kind: 'cat', catQty: left, orders: [co.id], delivery: x.delivery.date, sugg: left }); k++; } });
          toast(k + ' item(s) added to cart.'); render(); return true;
        case 'ord-rep': ui.rep = el.dataset.r; render(); return true;
        case 'ord-prim': O.saveVit(el.dataset.sku, { cateringPrimary: true }); toast('Catering primary set.'); render(); return true;
        case 'ord-vit-tg': var vv = O.vit(el.dataset.sku), pt = {}; pt[el.dataset.k] = !vv[el.dataset.k]; O.saveVit(el.dataset.sku, pt); render(); return true;
        case 'ord-vit-edit': vitModal(el.dataset.sku); render(); return true;
        case 'ord-vit-save':
          var sku = el.dataset.sku, vt = O.vit(sku);
          O.saveSite(vt.ingrId, { orderType: document.getElementById('vmType').value, minPar: +document.getElementById('vmPar').value || 0, reorder: +document.getElementById('vmRe').value || 0, onHand: +document.getElementById('vmOh').value || 0 });
          if (document.getElementById('vmPrim').checked && !vt.cateringPrimary) O.saveVit(sku, { cateringPrimary: true });
          ui.modal = null; toast('Supplier item saved.'); render(); return true;
        case 'ord-sup-save': toast('Saved.'); return true;
        case 'ord-cs-tg': var cc = O.catCfg(); cc[el.dataset.k] = !cc[el.dataset.k]; O.saveCatCfg(cc); render(); return true;
        case 'ord-cs-save':
          var cs = O.catCfg(), r = document.querySelector('input[name=csDisp]:checked');
          if (r) cs.display = r.value; cs.bufferPct = Math.max(0, Math.min(50, +document.getElementById('csBuf').value || 0));
          O.saveCatCfg(cs); toast('Catering Ordering saved.'); render(); return true;
      }
      return false;
    },
    input: function (e) {
      var t = e.target, k = t.getAttribute && t.getAttribute('data-oq');
      if (k != null) { ui.qty[k] = Math.max(0, Math.floor(+t.value || 0)); return true; }
      if (t.id === 'gName' && ui.gEdit) { ui.gEdit.name = t.value; return true; }
      if (t.id === 'ordQ') { ui.q = t.value; var pos = t.selectionStart; render(); var n = document.getElementById('ordQ'); n.focus(); n.setSelectionRange(pos, pos); return true; }
      return false;
    },
    change: function (e) {
      var t = e.target;
      if (t.id === 'ordSup') { ui.sid = t.value; ui.qty = {}; ui.q = ''; ui.catOff = {}; ui.catDDOpen = false; location.hash = '#/ord/ordering?tab=suppliers&sid=' + t.value; return true; }
      if (t.id === 'anaSup') { ui.sid = t.value; location.hash = '#/ord/analysis?sid=' + t.value; return true; }
      if (t.id === 'ordDlv') { O.setDelivery(sel(), t.value); ui.qty = {}; render(); return true; }
      var oc = t.getAttribute && t.getAttribute('data-ocat');
      if (oc != null) {
        if (oc === '__all') { var rs = O.suggest(sel()).rows; ui.catOff = {}; if (!t.checked) rs.forEach(function (r) { ui.catOff[r.v.category] = true; }); }
        else { if (t.checked) delete ui.catOff[oc]; else ui.catOff[oc] = true; }
        render(); return true;
      }
      if (t.id === 'gSup') { guideDraft().sup = t.value; guideDraft().cat = 'all'; render(); return true; }
      if (t.id === 'gCat') { guideDraft().cat = t.value; render(); return true; }
      var gs = t.getAttribute && t.getAttribute('data-gs');
      if (gs != null) { guideDraft().items[+gs].qty = Math.max(0, Math.floor(+t.value || 0)); render(); return true; }
      if (t.id === 'ptSup') { ui.pt.sid = t.value; ui.pt.key = null; render(); return true; }
      if (t.id === 'ptView') { ui.pt.view = t.value; ui.pt.key = null; render(); return true; }
      if (t.id === 'ptKey') { ui.pt.key = t.value; render(); return true; }
      if (t.id === 'ptWk') { ui.pt.wk = +t.value; render(); return true; }
      if (t.id === 'usSup') { ui.us.sid = t.value; render(); return true; }
      if (t.id === 'usOnly') { ui.us.only = t.checked; render(); return true; }
      if (t.id === 'usQ') { ui.us.q = t.value; render(); return true; }
      if (t.id === 'iuCat') { ui.iu.cat = t.value; ui.iu.open = {}; render(); return true; }
      if (t.id === 'cmItem' && t.value) { var cmc = O.credit(P().id), vv0 = O.vit(t.value); cmc.lines.push({ sku: vv0.sku, qty: 1, price: vv0.price }); O.saveCredit(cmc.id, {}); render(); return true; }
      var cml = t.getAttribute && t.getAttribute('data-cml');
      if (cml != null) { var cmd = O.credit(P().id); cmd.lines[+cml].qty = Math.max(0, +t.value || 0); O.saveCredit(cmd.id, {}); render(); return true; }
      if (t.id === 'alItem' && t.value) { ui.al.push({ ingrId: t.value, qty: 0 }); render(); return true; }
      var alq = t.getAttribute && t.getAttribute('data-alq');
      if (alq != null) { ui.al[+alq].qty = Math.max(0, +t.value || 0); render(); return true; }
      if (t.id === 'uaUser') { ui.uaUser = t.value; render(); return true; }
      if (t.id === 'igSob') { ui.igSob = t.value; ui.igFor = ingrOf().id; render(); return true; }
      if (t.id === 'ordGuide') { ui.guide = t.value; location.hash = '#/ord/ordering?tab=guides&g=' + t.value; return true; }
      var cd = t.getAttribute && t.getAttribute('data-cdlv');
      if (cd) { O.setDelivery(cd, t.value); render(); return true; }
      var cq = t.getAttribute && t.getAttribute('data-cq');
      if (cq != null) { O.cartSet(+cq, Math.floor(+t.value || 0)); render(); return true; }
      var ci = t.getAttribute && t.getAttribute('data-cal');
      if (ci != null) {
        var s = O.supplier(P().id), cal = O.cal(s.id).map(function (x) { return Object.assign({}, x); }), kk = t.dataset.k;
        cal[+ci][kk] = kk === 'on' ? t.checked : kk === 'type' ? t.value : +t.value;
        O.saveCal(s.id, cal); render(); return true;
      }
      return false;
    },
    keydown: function () { return false; },
    reset: function () { O.reset(); ui.qty = {}; ui.modal = null; ui.gEdit = null; ui.al = null; ui.pt = null; ui.iu = null; }
  };
};
