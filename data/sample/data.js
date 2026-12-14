// SAMPLE data set - invented for the prototype. No customer data in this file; it is safe to commit.
// Same shape as data/real/data.js (written by tools/build_data.py). Catering trays have menu item
// recipes (MENU -> PREP), as set up in Zip Inventory > Menu > Recipe - that is where catering prep comes from.
(function () {
  // ---------- menu (prices in cents, like EOCustMenuItem.lastPrice) ----------
  var menuItems = [
    // catering trays
    { posId: 'S-9001', name: 'Lasagna Bolognese - Full Tray',      category: 'Catering', priceCents: 16500 },
    { posId: 'S-9002', name: 'Lasagna Bolognese - Half Tray',      category: 'Catering', priceCents: 8800 },
    { posId: 'S-9003', name: 'Eggplant Parmigiana - Full Tray',    category: 'Catering', priceCents: 14500 },
    { posId: 'S-9004', name: 'Eggplant Parmigiana - Half Tray',    category: 'Catering', priceCents: 7800 },
    { posId: 'S-9005', name: 'Spaghetti Bolognese Tray',           category: 'Catering', priceCents: 9600 },
    { posId: 'S-9006', name: 'Penne Pomodoro Tray',                category: 'Catering', priceCents: 7200 },
    { posId: 'S-9007', name: 'Rigatoni Carbonara Tray',            category: 'Catering', priceCents: 9900 },
    { posId: 'S-9008', name: 'Pesto Chicken Pasta Tray',           category: 'Catering', priceCents: 10400 },
    { posId: 'S-9009', name: 'Chicken Meatballs Tray (30 pc)',     category: 'Catering', priceCents: 8400 },
    { posId: 'S-9010', name: 'Short Rib Pappardelle Tray',         category: 'Catering', priceCents: 13800 },
    { posId: 'S-9011', name: 'Caesar Salad Tray',                  category: 'Catering', priceCents: 5400 },
    { posId: 'S-9012', name: 'Garden Salad Tray',                  category: 'Catering', priceCents: 4800 },
    { posId: 'S-9013', name: 'Focaccia Tray',                      category: 'Catering', priceCents: 3200 },
    { posId: 'S-9014', name: 'Tiramisu Tray',                      category: 'Catering', priceCents: 6800 },
    { posId: 'S-9015', name: 'Cannoli Tray (24 pc)',               category: 'Catering', priceCents: 7200 },
    // regular menu (shown so the list is not only trays)
    { posId: 'S-1001', name: 'Spaghetti Bolognese',                category: 'Pasta',    priceCents: 1900 },
    { posId: 'S-1002', name: 'Rigatoni Carbonara',                 category: 'Pasta',    priceCents: 2000 },
    { posId: 'S-1003', name: 'Penne Pomodoro',                     category: 'Pasta',    priceCents: 1600 },
    { posId: 'S-1004', name: 'Lasagna Bolognese',                  category: 'Pasta',    priceCents: 2100 },
    { posId: 'S-1005', name: 'Caesar Salad',                       category: 'Salad',    priceCents: 1200 },
    { posId: 'S-1006', name: 'Tiramisu',                           category: 'Dessert',  priceCents: 900 },
    { posId: 'S-1007', name: 'Cannoli',                            category: 'Dessert',  priceCents: 600 }
  ];

  // ---------- prep stations / items ----------
  var stations = [
    { name: 'Hot Line Prep', order: 1 },
    { name: 'Pasta Lab',     order: 2 },
    { name: 'Cold Prep',     order: 3 },
    { name: 'Pastry',        order: 4 }
  ];
  // perK = prep needed per $1,000 of forecasted sales (drives the sample prep sheet)
  // batchSize = units one batch of the prep's own recipe makes (EOCustIngrPrep.prepBatchQnt(), default 1)
  var prepItems = [
    { id: 'P-101', name: 'Bolognese Sauce',             station: 'Hot Line Prep', unit: 'QT',              perK: 1.10, batchSize: 4 },
    { id: 'P-102', name: 'Pomodoro Sauce',              station: 'Hot Line Prep', unit: 'QT',              perK: 1.35 },
    { id: 'P-103', name: 'Carbonara Sauce',             station: 'Hot Line Prep', unit: 'QT',              perK: 0.55 },
    { id: 'P-104', name: 'Short Rib Braise',            station: 'Hot Line Prep', unit: 'LB',              perK: 0.80 },
    { id: 'P-105', name: 'Chicken Meatball Prep',       station: 'Hot Line Prep', unit: 'Batch (30 pc)',   perK: 0.22 },
    { id: 'P-106', name: 'Roasted Chicken Breast',      station: 'Hot Line Prep', unit: 'LB',              perK: 0.95 },
    { id: 'P-107', name: 'Fried Eggplant Slices',       station: 'Hot Line Prep', unit: 'Sheet Pan',       perK: 0.30 },
    { id: 'P-108', name: 'Bechamel',                    station: 'Hot Line Prep', unit: 'QT',              perK: 0.30, batchSize: 4 },
    { id: 'P-109', name: 'Soffritto',                   station: 'Hot Line Prep', unit: 'QT',              perK: 0.25, batchSize: 2 },
    { id: 'P-201', name: 'Fresh Spaghetti',             station: 'Pasta Lab',     unit: 'LB',              perK: 2.40 },
    { id: 'P-202', name: 'Fresh Pappardelle',           station: 'Pasta Lab',     unit: 'LB',              perK: 0.90 },
    { id: 'P-203', name: 'Rigatoni (par-cooked)',       station: 'Pasta Lab',     unit: 'LB',              perK: 1.60 },
    { id: 'P-204', name: 'Penne (par-cooked)',          station: 'Pasta Lab',     unit: 'LB',              perK: 1.20 },
    { id: 'P-205', name: 'Lasagna Full Tray (catering)',station: 'Pasta Lab',     unit: 'Tray',            perK: 0.00 },
    { id: 'P-206', name: 'Lasagna Half Tray (catering)',station: 'Pasta Lab',     unit: 'Tray',            perK: 0.00 },
    { id: 'P-207', name: 'Lasagna Portions',            station: 'Pasta Lab',     unit: 'Hotel Pan',       perK: 0.18 },
    { id: 'P-208', name: 'Eggplant Parm Full Tray (catering)', station: 'Pasta Lab', unit: 'Tray',         perK: 0.00 },
    { id: 'P-209', name: 'Eggplant Parm Half Tray (catering)', station: 'Pasta Lab', unit: 'Tray',         perK: 0.00 },
    { id: 'P-210', name: 'Fresh Lasagna Sheets',        station: 'Pasta Lab',     unit: 'LB',              perK: 0.20 },
    { id: 'P-301', name: 'Basil Pesto',                 station: 'Cold Prep',     unit: 'QT',              perK: 0.40 },
    { id: 'P-302', name: 'Caesar Dressing',             station: 'Cold Prep',     unit: 'QT',              perK: 0.45 },
    { id: 'P-303', name: 'Romaine Chopped',             station: 'Cold Prep',     unit: 'LB',              perK: 1.30 },
    { id: 'P-304', name: 'Garden Salad Mix',            station: 'Cold Prep',     unit: 'LB',              perK: 0.85 },
    { id: 'P-305', name: 'Parmesan Grated',             station: 'Cold Prep',     unit: 'LB',              perK: 0.35 },
    { id: 'P-306', name: 'Croutons',                    station: 'Cold Prep',     unit: 'Batch (300 pc)',  perK: 0.12 },
    { id: 'P-401', name: 'Par-baked Focaccia',          station: 'Pastry',        unit: 'Half Sheet',      perK: 0.50 },
    { id: 'P-402', name: 'Tiramisu Half Tray (catering)', station: 'Pastry',      unit: 'Tray',            perK: 0.00 },
    { id: 'P-403', name: 'Tiramisu Portions',           station: 'Pastry',        unit: 'Hotel Pan',       perK: 0.15 },
    { id: 'P-404', name: 'Cannoli Filling',             station: 'Pastry',        unit: 'QT',              perK: 0.28 },
    { id: 'P-405', name: 'Cannoli Shells',              station: 'Pastry',        unit: 'Each',            perK: 3.20 },
    { id: 'P-406', name: 'Mascarpone Cream',            station: 'Pastry',        unit: 'QT',              perK: 0.20, batchSize: 4 },
    { id: 'P-407', name: 'Espresso Soak',               station: 'Pastry',        unit: 'QT',              perK: 0.10, batchSize: 2 }
  ];

  // ---------- menu item recipes for the trays: posId -> prep lines (qty per 1 tray, in the prep unit) ----------
  var trayRecipes = {
    'S-9001': [{ prepId: 'P-205', qty: 1 }],
    'S-9002': [{ prepId: 'P-206', qty: 1 }],
    'S-9003': [{ prepId: 'P-208', qty: 1 }],
    'S-9004': [{ prepId: 'P-209', qty: 1 }],
    'S-9005': [{ prepId: 'P-101', qty: 1.5 }, { prepId: 'P-201', qty: 3 }],
    'S-9006': [{ prepId: 'P-102', qty: 1.5 }, { prepId: 'P-204', qty: 3 }],
    'S-9007': [{ prepId: 'P-103', qty: 1 },   { prepId: 'P-203', qty: 3 }],
    'S-9008': [{ prepId: 'P-301', qty: 0.75 },{ prepId: 'P-106', qty: 2 }, { prepId: 'P-204', qty: 3 }],
    'S-9009': [{ prepId: 'P-105', qty: 1 },   { prepId: 'P-102', qty: 1 }],
    'S-9010': [{ prepId: 'P-104', qty: 3 },   { prepId: 'P-202', qty: 3 }],
    'S-9011': [{ prepId: 'P-303', qty: 2 },   { prepId: 'P-302', qty: 0.5 }, { prepId: 'P-306', qty: 0.25 }, { prepId: 'P-305', qty: 0.25 }],
    'S-9012': [{ prepId: 'P-304', qty: 2 }],
    'S-9013': [{ prepId: 'P-401', qty: 1 }],
    'S-9014': [{ prepId: 'P-402', qty: 1 }],
    'S-9015': [{ prepId: 'P-404', qty: 1 },   { prepId: 'P-405', qty: 24 }]
  };

  // ---------- prep recipes (PREP -> PREP), qty per ONE BATCH of the master prep ----------
  // This is what makes prep nested: a Lasagna tray is itself made from Bolognese, Bechamel and sheets,
  // and Bolognese is made from Soffritto. Ingredient lines are left out - they are not prep.
  var prepRecipes = {
    'P-205': [{ prepId: 'P-101', qty: 2 },    { prepId: 'P-108', qty: 1.5 },  { prepId: 'P-210', qty: 1.5 }, { prepId: 'P-305', qty: 0.25 }],
    'P-206': [{ prepId: 'P-101', qty: 1 },    { prepId: 'P-108', qty: 0.75 }, { prepId: 'P-210', qty: 0.75 }, { prepId: 'P-305', qty: 0.15 }],
    'P-208': [{ prepId: 'P-107', qty: 1 },    { prepId: 'P-102', qty: 1.5 },  { prepId: 'P-305', qty: 0.3 }],
    'P-209': [{ prepId: 'P-107', qty: 0.5 },  { prepId: 'P-102', qty: 0.75 }, { prepId: 'P-305', qty: 0.15 }],
    'P-101': [{ prepId: 'P-109', qty: 1 }],   // batch of 4 QT Bolognese needs 1 QT Soffritto
    'P-402': [{ prepId: 'P-406', qty: 2 },    { prepId: 'P-407', qty: 0.5 }]
  };

  // ---------- prep sheet: 30 days back, 60 days ahead, relative to today ----------
  var weekdaySales = [8600, 6200, 6400, 6900, 7400, 9800, 11200]; // Sun..Sat
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var prepSheet = [];
  var base = new Date(); base.setHours(0, 0, 0, 0);
  for (var off = -30; off <= 60; off++) {
    var d = new Date(base); d.setDate(d.getDate() + off);
    // small, stable wobble per date so days don't look identical
    var wobble = 1 + (((d.getDate() * 37 + d.getMonth() * 11) % 13) - 6) / 100;
    var sales = Math.round(weekdaySales[d.getDay()] * wobble * 100) / 100;
    prepItems.forEach(function (p) {
      prepSheet.push({
        date: iso(d), daypart: 'Day', prepId: p.id, prepName: p.name,
        neededQty: Math.round(p.perK * sales / 1000 * 100) / 100,
        onhandQty: 0, dayFctSales: sales, daypartFctSales: sales
      });
    });
  }

  window.PMIX_SAMPLE = {
    siteName: 'Demo Kitchen (Sample Data)',
    menuItems: menuItems,
    // MENU -> PREP rows, same fields as the real recipe export (03_recipes.csv)
    // MENU -> PREP and PREP -> PREP rows
    recipes: Object.keys(trayRecipes).reduce(function (out, pos) {
      var m = menuItems.find(function (x) { return x.posId === pos; });
      trayRecipes[pos].forEach(function (l) {
        var pr = prepItems.find(function (x) { return x.id === l.prepId; });
        out.push({ masterType: 'MENU', masterId: pos, masterName: m.name, childType: 'PREP', childId: l.prepId, childName: pr.name, qty: l.qty, unit: pr.unit });
      });
      return out;
    }, []).concat(Object.keys(prepRecipes).reduce(function (out, id) {
      var m = prepItems.find(function (x) { return x.id === id; });
      prepRecipes[id].forEach(function (l) {
        var pr = prepItems.find(function (x) { return x.id === l.prepId; });
        out.push({ masterType: 'PREP', masterId: id, masterName: m.name, childType: 'PREP', childId: l.prepId, childName: pr.name, qty: l.qty, unit: pr.unit });
      });
      return out;
    }, [])),
    prepItems: prepItems.map(function (p) { return { id: p.id, name: p.name, station: p.station, unit: p.unit, batchSize: p.batchSize || 1 }; }),
    stations: stations,
    dayparts: [{ name: 'Day', start: '00:00', end: '23:45' }],
    prepSheet: prepSheet,
    cateringSettings: { enabled: true, prepTime: '04:00', completionOffset: '01:00' },
    missing: []
  };
})();
