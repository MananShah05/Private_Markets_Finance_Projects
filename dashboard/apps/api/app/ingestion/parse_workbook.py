"""Structural parse only -- no validation, no type coercion.

Reads the first worksheet and returns raw header + row values keyed by
header text, matching the shape of the original Node/exceljs implementation
this module replaces.
"""

from dataclasses import dataclass, field
from typing import Any, Dict, List

import openpyxl


@dataclass
class ParsedRow:
    row_number: int  # 1-based, matches Excel row (header = row 1)
    values: Dict[str, Any] = field(default_factory=dict)


@dataclass
class ParsedSheet:
    headers: List[str]
    rows: List[ParsedRow]


def parse_workbook(file_path: str) -> ParsedSheet:
    wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]

    rows_iter = ws.iter_rows(values_only=True)
    try:
        header_values = next(rows_iter)
    except StopIteration:
        return ParsedSheet(headers=[], rows=[])

    headers = [str(h).strip() if h is not None else "" for h in header_values]

    rows: List[ParsedRow] = []
    row_number = 1
    for line in rows_iter:
        row_number += 1
        if line is None or all(v is None or v == "" for v in line):
            continue
        values = {headers[idx]: line[idx] if idx < len(line) else None for idx in range(len(headers))}
        rows.append(ParsedRow(row_number=row_number, values=values))

    wb.close()
    return ParsedSheet(headers=headers, rows=rows)
