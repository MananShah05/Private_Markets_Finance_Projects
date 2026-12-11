"""Create multi-period dashboard test workbooks from the supplied sample files.

The originals are left untouched.  For every source asset, the generated workbook
contains six monthly snapshots ending at its supplied analysis date.  The position,
return, risk, and contribution metrics vary deterministically by month so charts,
history logs, rankings, and attribution can all be exercised after ingestion.
"""

from __future__ import annotations

from copy import copy
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[5]
SAMPLES_DIR = ROOT / "data" / "samples"
OUTPUT_DIR = ROOT / "data" / "history-tests"
PERIODS = 6


def month_shift(date_value: datetime, months_back: int) -> datetime:
    month_index = date_value.year * 12 + (date_value.month - 1) - months_back
    year, month_zero = divmod(month_index, 12)
    return date_value.replace(year=year, month=month_zero + 1, day=min(date_value.day, 28))


def enrich_workbook(source: Path) -> Path:
    workbook = load_workbook(source)
    sheet = workbook.active
    headers = [cell.value for cell in sheet[1]]
    indexes = {header: index for index, header in enumerate(headers)}
    required = {
        "Analysis Date",
        "Holdings",
        "Market Value",
        "Return (%)",
        "Contribution to Return",
        "Risk (%)",
        "Contribution to Risk",
    }
    missing = required - indexes.keys()
    if missing:
        raise ValueError(f"{source.name} is missing required columns: {sorted(missing)}")

    source_rows = list(sheet.iter_rows(min_row=2, values_only=True))
    style_template = [
        (copy(cell._style), cell.number_format, copy(cell.alignment), copy(cell.protection))
        for cell in sheet[2]
    ]
    sheet.delete_rows(2, sheet.max_row)

    for row in source_rows:
        base = list(row)
        original_date = base[indexes["Analysis Date"]]
        if isinstance(original_date, str):
            original_date = datetime.fromisoformat(original_date)
        if not isinstance(original_date, datetime):
            raise ValueError(f"Invalid analysis date in {source.name}: {original_date!r}")

        for period in range(PERIODS):
            months_back = PERIODS - 1 - period
            growth_factor = 1 - months_back * 0.018
            risk_factor = 1 + months_back * 0.025
            values = base.copy()
            values[indexes["Analysis Date"]] = month_shift(original_date, months_back)
            values[indexes["Holdings"]] = round(float(base[indexes["Holdings"]]) * growth_factor, 2)
            values[indexes["Market Value"]] = round(float(base[indexes["Market Value"]]) * growth_factor, 2)
            values[indexes["Return (%)"]] = round(float(base[indexes["Return (%)"]]) - months_back * 0.16, 2)
            values[indexes["Risk (%)"]] = round(float(base[indexes["Risk (%)"]]) * risk_factor, 2)
            values[indexes["Contribution to Return"]] = round(
                float(base[indexes["Contribution to Return"]]) * growth_factor,
                4,
            )
            values[indexes["Contribution to Risk"]] = round(
                float(base[indexes["Contribution to Risk"]]) * risk_factor,
                4,
            )
            sheet.append(values)
            for column, (style, number_format, alignment, protection) in enumerate(style_template, start=1):
                target_cell = sheet.cell(sheet.max_row, column)
                target_cell._style = copy(style)
                target_cell.number_format = number_format
                target_cell.alignment = copy(alignment)
                target_cell.protection = copy(protection)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    output = OUTPUT_DIR / (source.stem.replace("_Sample", "_History_Test") + source.suffix)
    workbook.save(output)
    return output


if __name__ == "__main__":
    sources = sorted(SAMPLES_DIR.glob("*_Enterprise_Sample.xlsx"))
    if not sources:
        raise SystemExit("No enterprise sample workbooks were found.")
    for source_file in sources:
        generated = enrich_workbook(source_file)
        print(f"{generated.name}")
