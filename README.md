# Pmix_Catering — Catering → Prep & Pull prototype

Clickable HTML prototype (Growth theme). It shows how catering orders with menu items × quantity
can feed Zip Prep & Pull, so the kitchen sees catering-specific prep ahead of the event date.

No build step: open `index.html` in a browser.

| Screen | Link |
|---|---|
| Zip Forecasting › Catering Sales | `index.html#/forecast/catering`. Demo links: `?open=add` opens the Add drawer, `?open=c2` opens order c2 for edit, and adding `&mi=lasagna` also searches the menu |
| App Settings › Zip Forecasting › Forecast Settings | `index.html#/forecast/settings` |
| Zip Prep & Pull › Prep Sheet | `index.html#/prep/sheet`. Demo: `?day=2` opens the sheet 2 days ahead, and `&cat=order` shows the By Order view |

Switch apps from **My App ▾** in the top bar. **Reset demo data** there clears what the demo saved in the browser.

### Data switch (Sample / Real Data)

The dashed **DATA** pill at the bottom right is for the prototype only and is not part of the real app.

- **Sample** loads `data/sample/data.js`. This is an invented kitchen ("Demo Kitchen") with full prep needs, stations, units, catering trays with prices, and a menu item recipe (tray → prep) for every tray. It is safe to commit. This is the default.
- **Real Data** loads `data/real/data.js`, generated from the production CSVs. It is git-ignored. The button is disabled when that file is missing.

You can also set the source from the URL with `index.html?data=sample#/prep/sheet` or `?data=real`. The choice is remembered in the browser. Each data set keeps its own demo orders and on-hand values.

## Code

| File | What |
|---|---|
| `css/app.css` | Growth theme, colours sampled from the live screens (navy `#082047`, teal `#24c1ad` = Zip Forecasting, purple `#7345d8` = Zip Prep & Pull), Inter font |
| `data/sample/data.js` | Invented sample data set (committed) |
| `js/icons.js` | Inline SVG icons |
| `js/store.js` | Data access + demo state in `localStorage` (catering orders, settings, on-hand) |
| `js/app.js` | Shell, hash router, screens |
| `tools/build_data.py` | Turns the exported CSVs into `data/real/data.js` |

Catering orders in the demo are invented (example.com contacts); no real customer records are used.

## Status

- [x] Data queries (`queries/`)
- [x] Phase 1 — Base: Growth shell + current Catering Sales list, Add Catering drawer, Forecast Settings (catering), Prep Sheet
- [x] Phase 2 — Catering + Menu: a "Menu Items" section in Add/Edit Catering, and a "Menu Items" column in the list
  - Search the menu by name or POS ID. "Catering items only" is on by default; it matches trays, platters and the Catering category. Modifiers are left out.
  - Line total = latest price (Zip Inventory menu `lastPrice`, in cents) × qty. With at least one item, **Amount is calculated automatically** and is read-only. With no items, Amount is typed by hand, as it is today.
  - The price is copied onto the order line when the item is added. If the menu price changes later, the line shows "now $X".
  - An item with no menu price is allowed and adds $0, with a warning.
- [x] Phase 3 — Prep & Pull
  - **Prep Sheet**
    - A third KPI card shows the day's catering sales and order count.
    - A "Catering prep · next 7 days" strip lists upcoming catering days; click a day to open it.
    - A **Catering Prep** card shows catering prep separately from the forecast prep, which is now headed "Daily Prep":
      - *By Prep Item*: needs, on hand, prep qty, and which orders each prep is for.
      - *By Order*: each order's event time, prep window, and menu item → prep lines with the math (trays × per tray).
  - **Prep date** is the day of the order's EST. START TIME (event time − completion offset − preparation time), taken from Forecast Settings.
  - **Where the prep comes from:** each menu item's **recipe** in Zip Inventory › Menu › Recipe (`EOCustRecipe`, MENU → PREP lines), the same recipe Prep & Pull already uses for MENUITEM UPD. Catering prep = qty ordered × recipe qty of each prep. There is no separate mapping setup.
    - **Nested prep is counted.** A prep can have its own recipe with prep in it (Lasagna tray → Bolognese Sauce → Soffritto). `EOCustFinalRecipe` cannot give these: `RecipeExplodeService` stores only the INGREDIENT leaves there and passes through the prep levels without saving them. So the prototype walks the `EOCustRecipe` tree the same way `RecipeExplodeService.explode()` does: need of a prep = parent qty × recipe qty, and its own recipe runs for need ÷ batch size batches. Batch size = `EOCustIngrPrep.prepBatchQnt()`, which is `noOfRecipeUnitsInBatch` when recipe units are on, otherwise 1. There is a cycle guard and a depth limit of 10. Ingredient lines are skipped because they are not prep.
    - On the Prep Sheet, nested prep has a **NESTED** tag and "in <parent prep>" under its name (By Prep Item). In By Order it is indented with ↳ under the prep it belongs to.
    - A menu item without a recipe is listed as a warning on the Prep Sheet ("Add the recipe in Zip Inventory › Menu › Recipe"), and its prep is not counted.
    - The real customer has no menu item recipes yet, so in Real Data mode the section only shows these warnings. Sample data has recipes for every tray.

## Data

The prototype loads its data from `data/`. The source rows come from the queries below.
Run them in PostgreSQL and save each result as a CSV with the name shown.

| Query | CSV | What it holds |
|---|---|---|
| `queries/00_check_sites.sql` | `00_check_sites.csv` | Run first: checks the customer is found and exactly one site matches `site_like` |
| `queries/01_menu_items.sql` | `01_menu_items.csv` | Active menu items, category, global/site price, site UPD |
| `queries/02_menu_mix_recent.sql` | `02_menu_mix_recent.csv` | Last 56 days of menu mix per item per day (qty, amount, price) |
| `queries/03_recipes.sql` | `03_recipes.csv` | One-level recipes: menu → prep/ingredient and prep → prep/ingredient |
| `queries/04_prep_items.sql` | `04_prep_items.csv` | Prep items, station, units, pull config, controlling ingredient |
| `queries/05_prep_stations.sql` | `05_prep_stations.csv` | Prep stations |
| `queries/06_dayparts.sql` | `06_dayparts.csv` | Prep dayparts (times as 15-min index, 0 = 12:00a) |
| `queries/07_prep_sheet_recent.sql` | `07_prep_sheet_recent.csv` | Prep Sheet rows, last 14 days + next 7 |
| `queries/08_catering_settings.sql` | `08_catering_settings.csv` | Catering enabled, prep time, completion offset |

The queries use plain `SELECT … JOIN … WHERE` (no `WITH`), because the query portal does not run CTEs.
Each `WHERE` has two placeholders. Replace them before running a query:
`'<customer-login-email>'` (the customer's login email, in lower case) and
`'%<site-name>%'` (part of the site name). The real values are left out of this repository on purpose.

The queries select no personal data (no emails, phone numbers, people's names) and no
database primary keys. Rows are linked by the business IDs the UI already shows
(menu POS ID, prep ID).

## Refreshing data

```
python -I tools/build_data.py "<folder with the CSVs>" data/real/data.js
```

Each CSV is recognised by its columns, not its file name. Run it again whenever a CSV is re-exported.

## Git

`.gitignore` keeps raw CSVs and `data/real/` out of the repository by default.
Decide with your lead whether customer menu/recipe data may be committed before changing that.
