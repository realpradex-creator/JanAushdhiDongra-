#!/usr/bin/env python3
"""Parse a GitHub Issue Form body and add/update a product in data/products.json."""
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "data" / "products.json"


def parse_issue_form(body: str) -> dict[str, str]:
    """GitHub issue forms render sections as '### Label\\n\\nvalue'."""
    sections: dict[str, str] = {}
    current_key = None
    buffer: list[str] = []

    for line in body.splitlines():
        if line.startswith("### "):
            if current_key is not None:
                sections[current_key] = "\n".join(buffer).strip()
            current_key = line[4:].strip().lower()
            buffer = []
        elif current_key is not None:
            buffer.append(line)

    if current_key is not None:
        sections[current_key] = "\n".join(buffer).strip()

    cleaned = {}
    for k, v in sections.items():
        if v == "_No response_":
            cleaned[k] = ""
        else:
            cleaned[k] = v
    return cleaned


def parse_float(value: str) -> float:
    cleaned = re.sub(r"[^\d.]", "", value or "")
    try:
        return round(float(cleaned), 2) if cleaned else 0.0
    except ValueError:
        return 0.0


def slugify(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").strip().lower()).strip("-") or "item"


def main() -> None:
    event_path = os.environ.get("GITHUB_EVENT_PATH")
    if not event_path or not Path(event_path).exists():
        print("GITHUB_EVENT_PATH missing.", file=sys.stderr)
        sys.exit(1)

    event = json.loads(Path(event_path).read_text(encoding="utf-8"))
    issue = event.get("issue", {})
    body = issue.get("body") or ""
    fields = parse_issue_form(body)

    def get(*prefixes: str) -> str:
        for k, v in fields.items():
            for p in prefixes:
                if p in k:
                    return v
        return ""

    name = get("product name", "दवाई का नाम")
    if not name:
        print("Missing product name in issue body.", file=sys.stderr)
        sys.exit(1)

    products: list[dict] = []
    if JSON_PATH.exists():
        products = json.loads(JSON_PATH.read_text(encoding="utf-8"))

    raw_code = get("drug code", "कोड").upper()
    drug_code = raw_code if raw_code else f"JA-{len(products) + 1:03d}"

    rx_raw = get("prescription", "पर्चा").lower()
    rx_required = "yes" in rx_raw or "हाँ" in rx_raw or "schedule h" in rx_raw

    stock_raw = get("in stock", "स्टॉक").lower()
    in_stock = "out" not in stock_raw and "no" not in stock_raw and "नहीं" not in stock_raw

    category = get("category", "श्रेणी") or "Other"
    schedule = get("schedule") or ("H" if rx_required else "OTC")

    new_product = {
        "id": f"pmbi-{slugify(drug_code)}",
        "drugCode": drug_code,
        "name": name,
        "nameHi": get("hindi name", "हिंदी नाम") or name,
        "composition": get("composition", "salt", "सॉल्ट") or "Generic formulation",
        "category": category,
        "packSize": get("pack size", "पैक") or "10 Tablets / Strip",
        "mrp": parse_float(get("mrp", "बाजार कीमत")),
        "price": parse_float(get("janaushadhi price", "store price", "जनऔषधि कीमत")),
        "prescriptionRequired": rx_required,
        "schedule": schedule,
        "inStock": in_stock,
        "manufacturer": get("manufacturer", "कंपनी") or "PMBI Generic",
        "storage": get("storage", "स्टोरेज") or "Store in a cool, dry place",
        "description": get("description", "विवरण") or f"Quality generic medicine ({name}) available at Jan Aushadhi Kendra Dongra.",
    }

    updated = False
    for i, item in enumerate(products):
        if str(item.get("drugCode", "")).strip().upper() == drug_code:
            new_product["id"] = item.get("id") or new_product["id"]
            products[i] = new_product
            updated = True
            break

    if not updated:
        products.append(new_product)

    JSON_PATH.write_text(
        json.dumps(products, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    action = "Updated" if updated else "Added"
    print(f"{action} product: {drug_code} - {name}")

    output_file = os.environ.get("GITHUB_OUTPUT")
    if output_file:
        with open(output_file, "a", encoding="utf-8") as out:
            out.write(f"action={action}\n")
            out.write(f"drug_code={drug_code}\n")
            out.write(f"product_name={name}\n")


if __name__ == "__main__":
    main()
