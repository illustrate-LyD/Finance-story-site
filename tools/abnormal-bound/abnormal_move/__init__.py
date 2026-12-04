"""Official A-share abnormal / severe-abnormal price-move calculation helpers.

Formulas follow the 2026 revisions of the SSE, SZSE and BSE trading rules.
This package does not implement a public website or visual design.
Product name (display only, not implemented here): 异动边界 / abnormal-bound / 异动计算.
"""

from .asof import AsofDecision, previous_trading_day, resolve_query_asof
from .engine import (
    EXCHANGE_DETERMINATION_DISCLAIMER_ZH,
    ORDINARY_ANNOUNCEMENT_RESETS_SEVERE_CUMULATIVES,
    ORDINARY_COUNT_KIND,
    ORDINARY_COUNT_LABEL_ZH,
    SEVERE_CUMULATIVES_RESET_POLICY,
    BoardSpec,
    LimitSnapshot,
    MoveSnapshot,
    PeriodDeviation,
    TriggerSpace,
    board_spec,
    count_ordinary_events_with_reset,
    cumulative_deviation,
    daily_deviation,
    evaluate_snapshot,
    limit_price,
    ordinary_3d_status_label,
    ordinary_end_days,
    ordinary_reached,
    severe_by_cumulative,
    severe_by_ordinary_count,
    trigger_space,
)
from .rules import BOARDS, PRICE_LIMITS

__all__ = [
    "AsofDecision",
    "BOARDS",
    "EXCHANGE_DETERMINATION_DISCLAIMER_ZH",
    "ORDINARY_ANNOUNCEMENT_RESETS_SEVERE_CUMULATIVES",
    "ORDINARY_COUNT_KIND",
    "ORDINARY_COUNT_LABEL_ZH",
    "PRICE_LIMITS",
    "SEVERE_CUMULATIVES_RESET_POLICY",
    "BoardSpec",
    "LimitSnapshot",
    "MoveSnapshot",
    "PeriodDeviation",
    "TriggerSpace",
    "board_spec",
    "count_ordinary_events_with_reset",
    "cumulative_deviation",
    "daily_deviation",
    "evaluate_snapshot",
    "limit_price",
    "ordinary_3d_status_label",
    "ordinary_end_days",
    "ordinary_reached",
    "previous_trading_day",
    "resolve_query_asof",
    "severe_by_cumulative",
    "severe_by_ordinary_count",
    "trigger_space",
]
