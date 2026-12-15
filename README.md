# Pmix_Catering — Catering → Prep & Pull prototype

Clickable HTML prototype (Growth theme). It shows how catering orders with menu items × quantity
can feed Zip Prep & Pull, so the kitchen sees catering-specific prep ahead of the event date.

No build step: open `index.html` in a browser.

| Screen | Link |
|---|---|
| Landing page (My Apps) — the start page | `index.html` or `index.html#/home` |
| Manage Account › App Settings | `index.html#/account`, `index.html#/settings` |
| App Settings › Zip Inventory (hub, Menu, Prep, Ingredients) | `index.html#/inv/hub`, `#/inv/menu`, `#/inv/prep`, `#/inv/ingredients` |
| Zip Inventory › Menu › item (General / **Recipe** / Used In Recipes / Ingredient Usage) | `index.html#/inv/menu-item?id=S-9001&tab=recipe` |
| App Settings › Zip Prep & Pull (hub, Prep Items, item, Prep Stations, Daypart) | `index.html#/prep/hub`, `#/prep/items`, `#/prep/item?id=P-101&tab=general` |
| App Settings › Zip Forecasting (hub) | `index.html#/forecast/hub` |
| Zip Forecasting › Catering Sales | `index.html#/forecast/catering`. Demo links: `?open=add` opens the Add drawer, `?open=c2` opens order c2 for edit, and adding `&mi=lasagna` also searches the menu |
| App Settings › Zip Forecasting › Forecast Settings | `index.html#/forecast/settings` |
| Zip Prep & Pull › Dashboard | `index.html#/prep/dashboard`. Demo: `?day=2` opens the dashboard on a day with catering |
| Zip Prep & Pull › Prep Sheet | `index.html#/prep/sheet`. `&incl=1` turns **Include Catering** on. Demo: `?day=2` opens the sheet 2 days ahead, `&cat=order` shows the By Order view, and `&view=daypart&dp=Lunch` opens the Daypart View on Lunch |

The app opens on the landing page. Click the logo to return to it. Switch apps or open App Settings from **My App ▾** in the top bar. **Reset demo data** there clears what the demo saved in the browser.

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
| `js/app.js` | Shell, hash router, Catering Sales, Forecast Settings, Prep Sheet |
| `js/settings.js` | Landing page, Manage Account, App Settings hubs, Menu / Prep / Ingredient lists and detail tabs, recipe editor |
| `js/ordstore.js` | Zip Ordering data + logic: suppliers, supplier items, delivery calendars, suggested order, catering ingredient need, cart / orders / invoices |
| `js/ordering.js` | Zip Ordering screens and Zip Ordering settings |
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
- [x] Settings screens (from the screenshots) — landing page, Manage Account, App Settings, and the Zip Forecasting / Zip Inventory / Zip Prep & Pull settings hubs. Tiles that are not part of this prototype show a toast.
  - **Zip Inventory › Menu**: list with search, filters (Catering items / With recipe / Without recipe), price, cost %, and a Recipe column. The item opens on the same tabs as the live app.
  - **Recipe tab is live.** "Search and add item by name or iden no" finds prep, ingredients and menu items. Edit quantities, delete lines, then Save. Below the table, **Catering Prep from this recipe** shows the exploded prep (nested included) for 1 item, live while editing. It also links to upcoming catering orders with that item, which open the Prep Sheet on the prep day. Lines that would make a loop are refused.
  - Saved recipes are what the Prep Sheet's Catering Prep uses, so you can configure the real customer's menu item recipes here and see the result. They are kept in the browser (`localStorage`, per data set). **Reset demo data** puts the exported recipes back.
  - **Prep item › General › Batch & Recipe Unit**: Enable Recipe Unit, Recipe Unit, and No. of Recipe Units in a Batch, giving batch size = `prepBatchQnt()`. This drives how nested prep is scaled.
  - **Ingredient Usage**: ingredients for 1 item through every prep level, with cost. This is the same explosion `RecipeExplodeService` uses for `EOCustFinalRecipe`.
  - Real data: batch sizes are not exported yet (query 04 now selects them), so they are 1. When a nested prep's parent has batch size 1, the recipe preview warns and links to that prep's General tab.
- [x] **Prep Sheet tabs: Daily Prep / Catering Prep** (senior's suggestion). `&tab=catering` opens the Catering Prep tab; `&cat=order` also opens it.
  - **Catering Prep tab**: the catering setup on its own tab. Same dayparts and the same Day View / Daypart View; catering needs sit under the daypart each order must be ready by. By Prep Item / By Order. No Include Catering flag here. The tab shows the number of catering orders on the date.
- [x] **Include Catering** flag, on the Daily Prep tab only
  - **Off**: plain Daily Prep, exactly as production today, with no catering on this tab.
  - **On** (default): there is no separate section. Each catering need is added into the Needs of the daypart it must be ready by, on the same prep row, so Prep Qty = forecast need + catering − on hand. Cells that include catering are tinted and show "incl. X catering", with a tooltip giving the order breakdown. Rows are marked with a fork/knife icon. A prep that appears only through catering gets its own row. A summary line lists the included orders, and also any menu items that have no recipe.
  - The choice is remembered (`localStorage`). The daypart KPI cards show "+ $X catering · N orders" in both modes.
  - The "Catering prep · next 7 days" strip was removed.
  - Layout: each daypart KPI card sits directly above its own Needs / On Hand / Prep Qty columns. The separate Catering Prep section (By Prep Item) uses the **same columns** as Daily Prep: one row per prep, with a Needs / On Hand / Prep Qty group per daypart, and "-" where there is no catering. The "For Orders" column was removed; hover a Needs value to see the orders behind it.
  - Hovering a catering Needs value (or an "incl. X catering" note) opens a formatted popup: one block per order, with the order name, menu item × qty, each nested step on its own line (↳), per-item qty, the result in the prep unit, and a total when there is more than one block. The popup stays inside the screen.
  - **By Order** view: one table per order with columns Menu Item (with a Qty badge, spanning its prep lines) | Prep Name (nested prep indented with ↳ and a NESTED tag) | Prep Unit | Prep Qty | How it's calculated ("3 × 1.50 per item" or "in Bolognese Sauce"), and a footer that counts menu items and prep lines.
- [x] **Prep & Pull Dashboard** (from the live screenshot): date nav; **Comparison Graph** (cumulative forecast area, actual line for time already passed, Current / Previous week); **Historical Daypart Needs** (an accordion per daypart, current daypart open); **Daypart Summary**.
  - Catering added: a **Catering Daypart Needs** panel in the same accordion style. It has one panel per daypart that catering must be ready by, showing orders, prep needs (nested included), prep qty, status, and a link to the Prep Sheet's Daypart View. The next daypart with catering is open by default.
  - The Daypart Summary gets Catering ($) and Catering Orders columns, and the graph marks each order's ready-by time with a dashed line.
- [x] Dayparts on the Prep Sheet (as in the live app)
  - Sample data has 4 dayparts, the same as the live Daypart screen: Morning 2:00a–6:00a, Breakfast 7:00a–10:00a, Lunch 11:00a–4:00p, Dinner 7:00p–11:00p. Each has its own share of the day's forecast and its own needs. Some preps are only in some dayparts and show "-" in the others.
  - **Day View**: the Forecasted Sales card, then one card per daypart. The Daily Prep table has one Needs / On Hand / Prep Qty group per daypart.
  - **Daypart View**: only the **current** daypart, by site time (America/Los Angeles). Between dayparts it is the next one, which is why 06:59 shows Breakfast. A picker next to the toggle lets you look at another daypart, and "(now)" marks the current one.
  - **Catering by daypart.** Each order is shown under the daypart it must be **ready by**: the daypart that holds the EST. END TIME saved on the order. If EST. END falls between dayparts, the order goes under the last daypart that started before it. For example, a 6:00 PM event with a 1 h offset is ready by 5:00 PM, so it goes under Lunch. If EST. END is before the first daypart, the order is shown under the first one with a warning.
    - Day View: a "Ready by" strip with order count and $ per daypart. By Prep Item is grouped "READY BY LUNCH …". By Order shows a "Ready by Lunch" chip on each order.
    - Daypart View: only the catering that must be ready by that daypart. Click a daypart chip to open it.
  - Real data has a single "Full Day" daypart, so it shows one group.
- [x] Phase 3 — Prep & Pull
  - **Prep Sheet**
    - A third KPI card shows the day's catering sales and order count.
    - A "Catering prep · next 7 days" strip lists upcoming catering days; click a day to open it.
    - The **Catering Prep** tab shows catering prep separately from the forecast prep (Daily Prep tab):
      - *By Prep Item*: needs, on hand, prep qty, and which orders each prep is for.
      - *By Order*: each order's event time, prep window, and menu item → prep lines with the math (trays × per tray).
  - **Add / Edit Catering has a separate Date and Time Needed By.** **EST. START TIME and EST. END TIME are auto-filled** from Forecast Settings: END = needed-by time − completion offset, START = END − preparation time (needed by 5:00 PM, offset 1 h, prep 4 h → 12:00 – 4:00 PM). They refill when the date or time changes, and the manager can change them (one order may need 2 h, another 6 h). Saving checks: date, time and both EST times are required, END after START, END not after the needed-by time. The Catering Sales list has a **Kitchen Prep** column.
  - **Prep date** is the day of the saved EST. START TIME. The **ready-by daypart** comes from the saved EST. END TIME.
  - **Where the prep comes from:** each menu item's **recipe** in Zip Inventory › Menu › Recipe (`EOCustRecipe`, MENU → PREP lines), the same recipe Prep & Pull already uses for MENUITEM UPD. Catering prep = qty ordered × recipe qty of each prep. There is no separate mapping setup.
    - **Nested prep is counted.** A prep can have its own recipe with prep in it (Lasagna tray → Bolognese Sauce → Soffritto). `EOCustFinalRecipe` cannot give these: `RecipeExplodeService` stores only the INGREDIENT leaves there and passes through the prep levels without saving them. So the prototype walks the `EOCustRecipe` tree the same way `RecipeExplodeService.explode()` does: need of a prep = parent qty × recipe qty, and its own recipe runs for need ÷ batch size batches. Batch size = `EOCustIngrPrep.prepBatchQnt()`, which is `noOfRecipeUnitsInBatch` when recipe units are on, otherwise 1. There is a cycle guard and a depth limit of 10. Ingredient lines are skipped because they are not prep.
    - On the Prep Sheet, nested prep has a **NESTED** tag and "in <parent prep>" under its name (By Prep Item). In By Order it is indented with ↳ under the prep it belongs to.
    - A menu item without a recipe is listed as a warning on the Prep Sheet ("Add the recipe in Zip Inventory › Menu › Recipe"), and its prep is not counted.
    - The real customer has no menu item recipes yet, so in Real Data mode the section only shows these warnings. Each name links to that item's Recipe tab, where the recipe can be added. Sample data has recipes for every tray.

## Zip Ordering — catering ingredients (3 versions)

Open from the app menu: **Zip Ordering** (`#/ord/ordering`) and **Zip Ordering settings** (`#/ord/hub`). The pill at the bottom of the screen switches the version. The same choice is under Settings → Catering Ordering.

| Version | What the ordering screen shows |
|---|---|
| **V1 · Separate section** | Suggested Qty is the same as today. A "Catering for this delivery" section lists the extra cases for catering, with Add / Add all catering buttons. Catering lines are tagged in the cart. |
| **V2 · Combined + toggle** (default) | Suggested Qty includes catering. Those cells are highlighted; hover them for the order breakdown. The **Include Catering** toggle turns this off and shows the V1 section instead. |
| **V3 · Catering-first** | Suggested Qty is the same as today. **Catering Orders** lists each order with its ingredients. For every ingredient it shows the primary supplier item and the last delivery that arrives by the prep date, then Add to cart. |

**Logic**
- Regular suggested qty = usage per $ (UPT) × forecast $ from the delivery to the next delivery (the horizon) − on hand − in transit, rounded up to whole cases.
- Catering need = the catering menu item's recipe (nested prep included) × the order quantity, plus an optional safety buffer %. It counts for orders whose prep date falls between the delivery date and the horizon.
- Only the ingredient's **Catering Primary** supplier item gets the catering need. You set this in Site Suppliers → Supplier Items.
- Catering cases = ceil((usage + catering − on hand − in transit) ÷ case size) − regular cases.
- If a catering order is prepped before the delivery arrives, the screen shows a "too late" warning.

**Screens**
- Dashboard.
- Ordering: Suppliers and Order Guides tabs, cart, and a "How this was calculated" view.
- Confirm Order, with the confirmation and success popups. Catering orders in the cart are added to the order note.
- Catering Orders and the catering order plan.
- Historical Orders (Acknowledged / Completed / Cancelled with a reason, integration status), with order detail and audit trail.
- Invoices, with View By Items / Category and Receive.
- Credit Memo: list, Add Credit popup, and the memo with items, Save, Finalize and Audit Trail.
- Order Guides: list (copy, delete) and the editor with the Order Guide Summary.
- Alert Setup: Low Inventory Alert. It also shows on-hand and the next 7 days of catering. The alerts show on the Dashboard.
- Supplier Item Price List.
- Reports:
  - Price Trend (by item or category, 4/8/12 weeks)
  - Ingredient Usage, with catering trays and the prep that goes into them tagged
  - Catering Ingredient Usage
  - Suggested Order Analysis
  - LTO Item Status (placeholder)
- User Management: Users, Deactivated Users, Audit Trail, and the user popup.
- Settings:
  - Suppliers (Info / Catalog / Misc / Sites)
  - Site Suppliers (delivery calendar, supplier items with Catering Primary)
  - Catering Ordering
  - Cloud Connection
- **Usage & Coverage** (`#/ord/usage`, NEW). One row per ingredient (its catering-primary supplier item): on hand, in transit, next delivery and its order-by cut-off.
  - **Until next delivery**: daily use (UPT × forecast $), catering use (catering orders by prep date), left at delivery.
  - **Next delivery window** (delivery → the following delivery): daily use and catering use.
  - **Suggested cases** (regular + catering), and a status: Runs out (before the next delivery) / Order N cases / Covered.
  - **Show Catering** flag. Off: daily use only, as today. On: catering columns, plus a **Catering items only** filter.
  - Click a row to see the working and a day-by-day on-hand projection. The suggested order arrives on the delivery day.
  - Algorithm: order = daily (tomorrow → following delivery) + catering (prep tomorrow → before the following delivery) − (on hand + in transit). Catering before the next delivery also uses up on hand. Regular cases = the same without catering; catering cases = total − regular. If on hand runs out before the next delivery, an order cannot fix it, so the row shows a warning instead.
  - `?cat=1` opens the screen with Catering items only.
- **Add Catering on-hand reminder**: after a catering order is saved, a generic popup asks the manager to check the On Hand of the items it uses, with a link to Usage & Coverage.
- Zip Inventory › Ingredients › an ingredient: General, Supplier Item, Unit Of Measurement, Site Storage Location, Used In Recipes. "Suggest order based on" (None / Actual Usage (Per $1000) / PAR Level) drives the regular Suggested Qty. Catering is still suggested with None or PAR.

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
