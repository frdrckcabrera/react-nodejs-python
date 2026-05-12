from report_worker.exporters.csv_exporter import write_csv_report


def test_write_csv_report_creates_file(tmp_path):
    path, row_count = write_csv_report(
        tmp_path,
        "job-1",
        "sales_summary",
        [
            {
                "region_code": "NE",
                "order_count": 12,
                "revenue": "1200.00",
            }
        ],
    )

    assert row_count == 1
    assert path.exists()
    assert path.read_text(encoding="utf-8").splitlines() == [
        "region_code,order_count,revenue",
        "NE,12,1200.00",
    ]


def test_write_csv_report_handles_empty_results(tmp_path):
    path, row_count = write_csv_report(tmp_path, "job-2", "product_mix", [])

    assert row_count == 0
    assert "No rows matched" in path.read_text(encoding="utf-8")

