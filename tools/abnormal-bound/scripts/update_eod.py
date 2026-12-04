#!/usr/bin/env python3
"""Weekday after-close update for the static 异动边界 page.

Safe default: ``--source none`` prints how Salt should run this later and
writes nothing.

This script never writes raw OHLCV into the repo. A local trial
(``--source sina``) may download bars into memory, run
``evaluate_snapshot``, and write a derived record only. Sina, East Money,
and Tencent are not a public primary source. Do not commit that output.

Query as-of (decided):
  During the session, use the previous trading day's close.
  After this job has stored today's derived record, pass
  close_update_complete=True to abnormal_move.asof.resolve_query_asof.
  The caller declares that the update finished. This script does not invent
  a data vendor for the public site.

Preferred public inputs, when Salt wires them, are official exchange and
index-company end-of-day files. Put any token in the environment, never in
argv or in the repo.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from abnormal_move.engine import evaluate_snapshot  # noqa: E402
from abnormal_move.export import derived_record  # noqa: E402
from abnormal_move.rules import BOARDS  # noqa: E402

SH = ZoneInfo("Asia/Shanghai")
REPO = ROOT.parents[1]
SAMPLE = REPO / "src" / "data" / "abnormal-bound" / "sample-derived.json"
DEFAULT_OUT = ROOT / "data" / "derived"
SINA_KLINE = (
    "https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/"
    "CN_MarketData.getKLineData?symbol={symbol}&scale=240&ma=no&datalen={n}"
)
INDEX_PREFIX = {
    "000002": "sh",
    "000688": "sh",
    "399107": "sz",
    "399102": "sz",
    "899050": "bj",
}


def now_sh() -> datetime:
    return datetime.now(SH)


def refuse_public_output(out_dir: Path) -> None:
    resolved = out_dir.resolve()
    for banned in (REPO / "src", REPO / "docs", REPO / "content"):
        if resolved == banned.resolve() or banned.resolve() in resolved.parents:
            raise SystemExit(f"refusing to write market output under {banned}")


def sina_symbol(code: str, board_key: str) -> str:
    if board_key.startswith("sse"):
        return "sh" + code
    if board_key == "bse":
        return "bj" + code
    return "sz" + code


def fetch_sina_daily(symbol: str, datalen: int = 80, timeout: int = 20) -> list[dict]:
    url = SINA_KLINE.format(symbol=urllib.parse.quote(symbol), n=int(datalen))
    req = urllib.request.Request(url, headers={"User-Agent": "abnormal-bound-eod-local/0.1"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    if not isinstance(data, list):
        raise RuntimeError(f"unexpected payload for {symbol}")
    return data


def bars_to_maps(rows: list[dict]) -> tuple[list[str], dict[str, Decimal]]:
    dates = sorted(row["day"] for row in rows)
    prices = {row["day"]: Decimal(str(row["close"])) for row in rows}
    return dates, prices


def load_universe() -> list[dict]:
    if not SAMPLE.is_file():
        return []
    payload = json.loads(SAMPLE.read_text(encoding="utf-8"))
    return list(payload.get("universe") or [])


def write_derived(out_dir: Path, asof: str, record: dict) -> Path:
    if "bars" in record or "series" in record:
        raise SystemExit("refusing to write a record that still has bars")
    refuse_public_output(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{asof}-{record['code']}.json"
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path


def compute_one(code: str, name: str, board_key: str, stock_rows: list[dict], index_rows: list[dict]) -> dict:
    stock_dates, stock = bars_to_maps(stock_rows)
    index_dates, index = bars_to_maps(index_rows)
    dates = [day for day in stock_dates if day in index]
    if len(dates) < 32:
        raise RuntimeError(f"{code} does not have 32 shared closes")
    snap = evaluate_snapshot(stock, index, dates, len(dates) - 1, board_key)
    board = BOARDS[board_key]
    return derived_record(snap, code=code, name=name, board_label=board["name_zh"])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", choices=["none", "sina"], default="none")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--code", default="002412", help="Six-digit code present in the sample universe")
    parser.add_argument("--expect-date", default="", help="YYYY-MM-DD; default is today in Asia/Shanghai")
    parser.add_argument("--retries", type=int, default=6)
    parser.add_argument("--retry-seconds", type=int, default=600)
    args = parser.parse_args(argv)

    today = args.expect_date or now_sh().date().isoformat()
    print(f"[update_eod] Asia/Shanghai now={now_sh().isoformat()} expect={today} source={args.source}")
    if args.source == "none":
        print(
            "[update_eod] No source selected. This is the safe default.\n"
            "  Wire an official exchange / index-company end-of-day file, or a\n"
            "  licensed feed whose token stays in the environment.\n"
            "  Do not use Sina, East Money, or Tencent as the public primary source.\n"
            "  --source sina is a local trial only. It writes a derived record\n"
            "  under tools/abnormal-bound/data/ (gitignored) and drops the bars.\n"
            "  Review that record before copying display strings into\n"
            "  src/data/abnormal-bound/sample-derived.json.\n"
            "  After a successful weekday write, queries may switch as-of to the\n"
            "  session that just closed (resolve_query_asof close_update_complete=True).\n"
            "  During the session, keep the previous trading day's close.\n"
            "  Do not invent announcement dates. Pass severe_reset_from only when\n"
            "  a real severe-move announcement's next session, or a resume date, is known."
        )
        return 0

    universe = {item["code"]: item for item in load_universe()}
    item = universe.get(args.code)
    if not item:
        print(f"[update_eod] {args.code} is not in the sample universe", file=sys.stderr)
        return 2
    board_key = item["board"]
    index_code = BOARDS[board_key]["index_code"]
    stock_symbol = sina_symbol(item["code"], board_key)
    index_symbol = INDEX_PREFIX.get(index_code, "sz") + index_code
    print(
        "[update_eod] local trial only. Sina is not the public primary source.\n"
        f"  fetching {stock_symbol} and {index_symbol}; bars will not be saved."
    )
    last_err = "not started"
    for attempt in range(1, args.retries + 1):
        try:
            stock_rows = fetch_sina_daily(stock_symbol)
            index_rows = fetch_sina_daily(index_symbol)
            stock_days = {row["day"] for row in stock_rows}
            index_days = {row["day"] for row in index_rows}
            if today not in stock_days or today not in index_days:
                last_err = f"close for {today} is not in the download yet"
                print(f"[update_eod] attempt {attempt}/{args.retries}: {last_err}")
            else:
                record = compute_one(item["code"], item["name"], board_key, stock_rows, index_rows)
                record["kind"] = "derived-local-trial"
                record["notLiveOfficialFeed"] = True
                record["sourceNote"] = "Local trial download. Not an official end-of-day file. Do not commit."
                if record.get("asof") != today:
                    last_err = f"computed as-of {record.get('asof')} != {today}"
                    print(f"[update_eod] attempt {attempt}/{args.retries}: {last_err}")
                else:
                    path = write_derived(args.out, today, record)
                    print(f"[update_eod] wrote derived record {path}")
                    return 0
        except Exception as exc:  # noqa: BLE001 — keep retrying the job
            last_err = str(exc)
            print(f"[update_eod] attempt {attempt}/{args.retries} failed: {last_err}")
        if attempt < args.retries:
            time.sleep(args.retry_seconds)
    print(f"[update_eod] today's close was not written: {last_err}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
