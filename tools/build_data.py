"""Convert the exported query CSVs into data/real/data.js for the prototype.

Usage:  python -I tools/build_data.py <folder-with-csvs> <output-data.js>

Each CSV is recognised by its header row, not its file name, so a result saved under the
wrong name still lands in the right place. Portal exports use "-" for NULL and add an
"S No." column; both are cleaned here. Files are read as cp1252 (what the portal writes),
falling back to utf-8.
"""
import csv
import json
import os
import sys

KINDS = {
    "sites": {"site_name", "matches_site"},
    "menu": {"menu_pos_id", "menu_name", "global_last_price_raw"},
    "menuMix": {"menu_pos_id", "busi_date", "qty_sold"},
    "recipes": {"master_type", "master_id", "child_id"},
    "finalRecipes": {"menu_pos_id", "level_no", "child_id"},
    "prepItems": {"prep_id", "prep_station", "batch_label"},
    "stations": {"prep_station", "display_order"},
    "dayparts": {"daypart_id", "daypart_name"},
    "prepSheet": {"busi_date", "prep_id", "needed_qty"},
    "settings": {"catering_enabled", "prep_time_duration"},
}


def read_rows(path):
    for enc in ("cp1252", "utf-8-sig"):
        try:
            with open(path, encoding=enc, newline="") as fh:
                return list(csv.DictReader(fh))
        except UnicodeDecodeError:
            continue
    raise ValueError("cannot decode " + path)


def clean(row):
    out = {}
    for k, v in row.items():
        if k is None or k == "S No.":
            continue
        v = (v or "").strip()
        out[k] = None if v in ("", "-") else v
    return out


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def flag(v):
    return v in ("t", "true", "True", "1")


def kind_of(headers):
    hs = set(headers)
    best = None
    for kind, need in KINDS.items():
        if need <= hs and (best is None or len(need) > len(KINDS[best])):
            best = kind
    return best


def iso_date(d):
    # portal writes dd-mm-yyyy
    if d and len(d) == 10 and d[2] == "-" and d[5] == "-":
        return d[6:] + "-" + d[3:5] + "-" + d[:2]
    return d


def main(src, out):
    found = {}
    for name in sorted(os.listdir(src)):
        if not name.lower().endswith(".csv"):
            continue
        rows = read_rows(os.path.join(src, name))
        if not rows:
            continue
        kind = kind_of(rows[0].keys())
        if kind is None:
            print("skip (unknown columns):", name)
            continue
        if kind in found:
            print("skip (duplicate of", found[kind][0] + "):", name)
            continue
        found[kind] = (name, [clean(r) for r in rows])
        print(f"{name:32s} -> {kind} ({len(rows)} rows)")

    data = {"source": {k: v[0] for k, v in found.items()}}

    if "sites" in found:
        site = next((r for r in found["sites"][1] if flag(r["matches_site"])), None)
        data["siteName"] = site["site_name"] if site else None

    if "menu" in found:
        data["menuItems"] = [
            {
                "posId": r["menu_pos_id"],
                "name": r["menu_name"],
                "category": r.get("category"),
                "priceCents": num(r.get("site_last_price_raw")) or num(r.get("global_last_price_raw")),
                "isModifier": flag(r.get("is_modifier")),
            }
            for r in found["menu"][1]
            if r.get("menu_name")
        ]

    if "recipes" in found:
        data["recipes"] = [
            {
                "masterType": r["master_type"],
                "masterId": r["master_id"],
                "masterName": r["master_name"],
                "childType": r["child_type"],
                "childId": r["child_id"],
                "childName": r["child_name"],
                "qty": num(r["qty_base_unit"]),
                "unit": r.get("display_unit") or r.get("child_base_unit") or r.get("unit_str"),
            }
            for r in found["recipes"][1]
        ]

    if "finalRecipes" in found:
        data["finalRecipes"] = found["finalRecipes"][1]

    if "prepItems" in found:
        data["prepItems"] = [
            {
                "id": r["prep_id"],
                "name": r["prep_name"],
                "station": r.get("prep_station"),
                "unit": r.get("rpt_unit") or r.get("batch_label") or r.get("base_unit"),
                "baseUnit": r.get("base_unit"),
                # EOCustIngrPrep.prepBatchQnt(): recipe units in a batch when recipe unit is on, else 1
                "batchSize": (num(r.get("recipe_units_in_batch")) or 1) if flag(r.get("is_recipe_unit_enabled")) else 1,
            }
            for r in found["prepItems"][1]
        ]

    if "stations" in found:
        data["stations"] = [
            {"name": r["prep_station"], "order": num(r["display_order"]), "active": flag(r["is_active"])}
            for r in found["stations"][1]
        ]

    if "dayparts" in found:
        data["dayparts"] = [
            {
                "id": r["daypart_id"],
                "name": r["daypart_name"],
                "start": num(r["daypart_start_idx"]),
                "end": num(r["daypart_end_idx"]),
                "active": flag(r["is_active"]),
            }
            for r in found["dayparts"][1]
        ]

    if "prepSheet" in found:
        data["prepSheet"] = [
            {
                "date": iso_date(r["busi_date"]),
                "dayFctSales": num(r["day_fct_sales"]) or 0,
                "daypart": r["daypart_name"],
                "daypartFctSales": num(r["daypart_fct_sales"]) or 0,
                "prepId": r["prep_id"],
                "prepName": r["prep_name"],
                "upd": num(r["upd"]) or 0,
                "neededQty": num(r["needed_qty"]) or 0,
                "onhandQty": num(r["onhand_qty"]) or 0,
                "status": r.get("status"),
            }
            for r in found["prepSheet"][1]
        ]

    if "settings" in found:
        s = found["settings"][1][0]
        data["cateringSettings"] = {
            "enabled": flag(s["catering_enabled"]),
            "prepTime": s.get("prep_time_duration"),
            "completionOffset": s.get("completion_offset_duration"),
        }

    missing = [k for k in ("menu", "recipes", "prepItems", "prepSheet") if k not in found]
    data["missing"] = missing
    if missing:
        print("missing:", ", ".join(missing))

    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write("// Generated by tools/build_data.py - do not edit by hand.\n")
        fh.write("window.PMIX_DATA = ")
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print("wrote", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
