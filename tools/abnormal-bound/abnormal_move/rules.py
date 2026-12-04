"""Board thresholds and price limits taken only from the 2026 exchange trading rules.

Do not replace these values with UI mockups, design-doc reading notes, or
the 002412 template screenshot. See /workspace/abnormal-move/RULES-AND-DATA.md.
"""

from decimal import Decimal
from typing import Dict, Tuple

# Price-limit ratios after the 2026-07-06 effective date of the three
# trading-rule revisions. Main-board ST / *ST uses 10%, same as other
# main-board stocks (SSE drafting note; SZSE revision explanation).
PRICE_LIMITS: Dict[str, Decimal] = {
    "sse_main": Decimal("0.10"),
    "sse_star": Decimal("0.20"),
    "szse_main": Decimal("0.10"),
    "szse_chinext": Decimal("0.20"),
    "bse": Decimal("0.30"),
}

# ordinary_3d is the official ± threshold for the 3-trading-day cumulative
# close-to-close deviation. severe_10d / severe_30d are the upside
# thresholds; the downside thresholds are the paired values in
# severe_10d_down / severe_30d_down (asymmetric in the official text).
# ordinary_times_in_10d is the official count of same-direction 3-day
# ordinary events needed for one of the severe-move types.
BOARDS: Dict[str, dict] = {
    "sse_main": {
        "name_zh": "沪主板",
        "index_name": "上证A股指数",
        "index_code": "000002",
        "limit": PRICE_LIMITS["sse_main"],
        "ordinary_3d": Decimal("0.20"),
        "severe_10d": Decimal("1.00"),
        "severe_10d_down": Decimal("0.50"),
        "severe_30d": Decimal("2.00"),
        "severe_30d_down": Decimal("0.70"),
        "ordinary_times_in_10d": 4,
    },
    "sse_star": {
        "name_zh": "科创板",
        "index_name": "上证科创板50成份指数",
        "index_code": "000688",
        "limit": PRICE_LIMITS["sse_star"],
        "ordinary_3d": Decimal("0.30"),
        "severe_10d": Decimal("1.00"),
        "severe_10d_down": Decimal("0.50"),
        "severe_30d": Decimal("2.00"),
        "severe_30d_down": Decimal("0.70"),
        "ordinary_times_in_10d": 3,
    },
    "szse_main": {
        "name_zh": "深主板",
        "index_name": "深证A股指数",
        "index_code": "399107",
        "limit": PRICE_LIMITS["szse_main"],
        "ordinary_3d": Decimal("0.20"),
        "severe_10d": Decimal("1.00"),
        "severe_10d_down": Decimal("0.50"),
        "severe_30d": Decimal("2.00"),
        "severe_30d_down": Decimal("0.70"),
        "ordinary_times_in_10d": 4,
    },
    "szse_chinext": {
        "name_zh": "创业板",
        "index_name": "创业板综合指数",
        "index_code": "399102",
        "limit": PRICE_LIMITS["szse_chinext"],
        "ordinary_3d": Decimal("0.30"),
        "severe_10d": Decimal("1.00"),
        "severe_10d_down": Decimal("0.50"),
        "severe_30d": Decimal("2.00"),
        "severe_30d_down": Decimal("0.70"),
        "ordinary_times_in_10d": 3,
    },
    "bse": {
        "name_zh": "北交所",
        "index_name": "北证50成份指数",
        "index_code": "899050",
        "limit": PRICE_LIMITS["bse"],
        "ordinary_3d": Decimal("0.40"),
        "severe_10d": Decimal("1.50"),
        "severe_10d_down": Decimal("0.60"),
        "severe_30d": Decimal("3.00"),
        "severe_30d_down": Decimal("0.75"),
        "ordinary_times_in_10d": 3,
    },
}

# Map a (board, st_flag) pair. Under the 2026 trading rules, ST/*ST on
# the same board use the same deviation thresholds and the same price
# limit as non-ST stocks of that board. Kept as a function so a later
# official carve-out can be added without guessing now.
ST_USES_BOARD_THRESHOLDS = True


def resolve_board(board_key: str) -> dict:
    if board_key not in BOARDS:
        raise KeyError(f"unknown board_key: {board_key}")
    return BOARDS[board_key]
