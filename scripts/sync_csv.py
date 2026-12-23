#!/usr/bin/env python3
"""Merge/sync data/products.csv into data/products.json safely."""
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "data" / "products.csv"
JSON_PATH = ROOT / "data" / "products.json"


def parse_bool(value: str, default: bool = False) -> bool:
    if value is None:
        return default
    return str(value).strip().lower() in {"true", "1", "yes", "y", "हाँ"}


def parse_float(value: str, default: float = 0.0) -> float:
    try:
        cleaned = re.sub(r"[^\d.]", "", str(value or ""))
        return round(float(cleaned), 2) if cleaned else default
    except ValueError:
        return default


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").strip().lower()).strip("-")
    return s or "item"


def main() -> None:
    if not CSV_PATH.exists():
        print("No data/products.csv found. Skipping.")
        return

    existing: list[dict] = []
    if JSON_PATH.exists():
        try:
            existing = json.loads(JSON_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            existing = []

    by_code: dict[str, dict] = {}
    for item in existing:
        code = str(item.get("drugCode", "")).strip().upper()
        if code:
            by_code[code] = item

    updated_count = 0
    added_count = 0

    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            name = (row.get("name") or "").strip()
            if not name:
                continue

            drug_code = (row.get("drugCode") or "").strip().upper()
            if not drug_code:
                drug_code = f"JA-{len(existing) + added_count + 1:03d}"

            product = {
                "id": by_code.get(drug_code, {}).get("id") or f"pmbi-{slugify(drug_code)}",
                "drugCode": drug_code,
                "name": name,
                "nameHi": (row.get("nameHi") or name).strip(),
                "composition": (row.get("composition") or "").strip(),
                "category": (row.get("category") or "Other").strip(),
                "packSize": (row.get("packSize") or "1 Unit").strip(),
                "mrp": parse_float(row.get("mrp")),
                "price": parse_float(row.get("price")),
                "prescriptionRequired": parse_bool(row.get("prescriptionRequired"), False),
                "schedule": (row.get("schedule") or ("H" if parse_bool(row.get("prescriptionRequired")) else "OTC")).strip(),
                "inStock": parse_bool(row.get("inStock"), True),
                "manufacturer": (row.get("manufacturer") or "PMBI Generic").strip(),
                "storage": (row.get("storage") or "Store in a cool, dry place").strip(),
                "description": (row.get("description") or "").strip(),
            }

            if drug_code in by_code:
                by_code[drug_code].update(product)
                updated_count += 1
            else:
                existing.append(product)
                by_code[drug_code] = product
                added_count += 1

    JSON_PATH.write_text(
        json.dumps(existing, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Synced CSV -> JSON successfully. Added: {added_count}, Updated: {updated_count}, Total: {len(existing)}")


if __name__ == "__main__":
    main()
