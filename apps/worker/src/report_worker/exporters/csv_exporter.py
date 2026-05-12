import csv
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import Any


def write_csv_report(
    export_dir: Path,
    job_id: str,
    report_type: str,
    rows: Sequence[Mapping[str, Any]],
) -> tuple[Path, int]:
    export_dir.mkdir(parents=True, exist_ok=True)
    file_path = export_dir / f"{report_type}-{job_id}.csv"

    if rows:
        fieldnames = list(rows[0].keys())
        output_rows = rows
    else:
        fieldnames = ["message"]
        output_rows = [{"message": "No rows matched the requested report parameters"}]

    with file_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(output_rows)

    return file_path, len(rows)

