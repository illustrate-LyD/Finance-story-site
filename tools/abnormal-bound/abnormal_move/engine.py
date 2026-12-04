"""Official cumulative-deviation and T+1/T+2 space formulas.

The cumulative figure is the official period formula, not the sum of
daily deviations:

    (P_end / P_startprev - 1) - (I_end / I_startprev - 1)

P_startprev / I_startprev are the closes on the trading day immediately
before the first day of the N-day window (期初前收盘价 / 期初前收盘点数).
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Mapping, Optional, Sequence

from .rules import BOARDS, resolve_board

PriceMap = Mapping[str, Decimal]


def _d(value) -> Decimal:
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value))


def _require_dates(dates: Sequence[str]) -> list[str]:
    out = list(dates)
    if out != sorted(out):
        raise ValueError("dates must be sorted ascending trading days")
    return out


@dataclass(frozen=True)
class BoardSpec:
    key: str
    name_zh: str
    index_name: str
    index_code: str
    limit: Decimal
    ordinary_3d: Decimal
    severe_10d: Decimal
    severe_10d_down: Decimal
    severe_30d: Decimal
    severe_30d_down: Decimal
    ordinary_times_in_10d: int


def board_spec(board_key: str) -> BoardSpec:
    raw = resolve_board(board_key)
    return BoardSpec(key=board_key, **{k: raw[k] for k in raw})


@dataclass(frozen=True)
class PeriodDeviation:
    n: int
    end: str
    start_prev: str
    window_first: str
    stock_start_prev: Decimal
    stock_end: Decimal
    index_start_prev: Decimal
    index_end: Decimal
    stock_return: Decimal  # decimal, e.g. 0.7053
    index_return: Decimal
    deviation: Decimal  # decimal, e.g. 0.7334


@dataclass(frozen=True)
class LimitSnapshot:
    prev_close: Decimal
    ratio: Decimal
    up: Decimal
    down: Decimal


@dataclass(frozen=True)
class TriggerSpace:
    horizon: int  # 1 = T+1, 2 = T+2
    n: int
    theta: Decimal
    start_prev: str
    trigger_price: Decimal
    flat_trigger_return: Decimal  # vs as-of close, assuming days before horizon stay flat
    # Limit-up path: T+1 ... T+horizon-1 all limit-up, then the return needed
    # on the horizon day from that path's previous close. None if horizon==1
    # (same as flat vs as-of is not quite right; for h=1 this is vs as-of).
    limit_path_prev: Decimal
    limit_trigger_return: Decimal
    # Max close on the horizon day that stays strictly below the threshold
    # along the consecutive limit-up path, expressed as a return from
    # limit_path_prev. Capped at the day's price limit. None if already
    # at or through the threshold before any move that day.
    max_safe_return: Optional[Decimal]
    already_through: bool


def daily_deviation(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    day_index: int,
) -> Decimal:
    """Close-to-close daily 涨跌幅偏离值: stock return minus index return."""
    dates = _require_dates(dates)
    if day_index < 1:
        raise IndexError("daily deviation needs a previous trading day")
    d0, d1 = dates[day_index - 1], dates[day_index]
    return (_d(stock[d1]) / _d(stock[d0])) - (_d(index[d1]) / _d(index[d0]))


def cumulative_deviation(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    end_index: int,
    n: int,
) -> PeriodDeviation:
    """Official N-day cumulative close-to-close deviation ending at end_index.

    Requires n+1 prices (the window plus 期初前). Does not apply ex-right
    adjustment; callers must pass prices already adjusted inside the window
    when a dividend or split occurred.
    """
    dates = _require_dates(dates)
    if n < 1:
        raise ValueError("n must be >= 1")
    start_prev_i = end_index - n
    if start_prev_i < 0:
        raise IndexError(f"need {n + 1} trading-day prices to compute a {n}-day window")
    d_prev = dates[start_prev_i]
    d_first = dates[start_prev_i + 1]
    d_end = dates[end_index]
    p0, p1 = _d(stock[d_prev]), _d(stock[d_end])
    i0, i1 = _d(index[d_prev]), _d(index[d_end])
    if p0 <= 0 or i0 <= 0:
        raise ValueError("期初前 closes must be positive")
    stock_ret = p1 / p0 - 1
    index_ret = i1 / i0 - 1
    return PeriodDeviation(
        n=n,
        end=d_end,
        start_prev=d_prev,
        window_first=d_first,
        stock_start_prev=p0,
        stock_end=p1,
        index_start_prev=i0,
        index_end=i1,
        stock_return=stock_ret,
        index_return=index_ret,
        deviation=stock_ret - index_ret,
    )


def ordinary_reached(deviation: Decimal, threshold: Decimal) -> bool:
    """Official '达到' includes equality (SSE 11.6 / BSE 10.3)."""
    return abs(deviation) >= threshold


def severe_by_cumulative(
    deviation: Decimal,
    upside_threshold: Decimal,
    downside_threshold: Decimal,
) -> Optional[str]:
    if deviation >= upside_threshold:
        return "up"
    if deviation <= -downside_threshold:
        return "down"
    return None


def limit_price(prev_close: Decimal, ratio: Decimal, side: str = "up") -> Decimal:
    """Official: 涨跌幅限制价格 = 前收盘价 × (1 ± 比例), rounded half-up to 0.01."""
    prev_close, ratio = _d(prev_close), _d(ratio)
    if side == "up":
        raw = prev_close * (1 + ratio)
    elif side == "down":
        raw = prev_close * (1 - ratio)
    else:
        raise ValueError("side must be 'up' or 'down'")
    px = raw.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    # SSE 3.3.17 / SZSE 3.3.19: if the gap to prev_close is below one tick,
    # move by one tick; if the limit is below one tick, use one tick.
    tick = Decimal("0.01")
    if abs(px - prev_close) < tick:
        px = prev_close + tick if side == "up" else prev_close - tick
    if px < tick:
        px = tick
    return px


def limit_snapshot(prev_close: Decimal, ratio: Decimal) -> LimitSnapshot:
    prev_close, ratio = _d(prev_close), _d(ratio)
    return LimitSnapshot(
        prev_close=prev_close,
        ratio=ratio,
        up=limit_price(prev_close, ratio, "up"),
        down=limit_price(prev_close, ratio, "down"),
    )


def trigger_price_for_window(
    stock_start_prev: Decimal,
    index_start_prev: Decimal,
    index_end: Decimal,
    theta: Decimal,
) -> Decimal:
    """Price at window end such that official deviation equals +theta, index given.

    P* = P_startprev * (theta + I_end / I_startprev)
    """
    p0, i0, i1, theta = _d(stock_start_prev), _d(index_start_prev), _d(index_end), _d(theta)
    if p0 <= 0 or i0 <= 0:
        raise ValueError("期初前 closes must be positive")
    return p0 * (theta + i1 / i0)


def _round_price(px: Decimal) -> Decimal:
    return _d(px).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def trigger_space(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    asof_index: int,
    horizon: int,
    n: int,
    theta: Decimal,
    limit_ratio: Decimal,
    *,
    rolling: bool = True,
    index_unchanged: bool = True,
) -> TriggerSpace:
    """T+horizon space under the official period formula.

    Product default is official rolling (`rolling=True`): the N-day window
    ends on T+h, so 期初前 is dates[asof_index + h - n]. The summary card,
    T+1/T+2 trigger prices and returns, and 连板路径 all use this default.
    Do not mix in template non-rolling figures, and do not force-fit
    unreproduced template numbers (e.g. 14.26, 14.41, +10.06%, +6.12%).

    rolling=False is retained only as a comparison helper for research
    (it keeps today's 期初前). It is not the product display.

    index_unchanged=True: I_{T+h} = I_T.
    """
    dates = _require_dates(dates)
    if horizon < 1:
        raise ValueError("horizon must be >= 1")
    asof = dates[asof_index]
    p_asof = _d(stock[asof])
    i_asof = _d(index[asof])
    if rolling:
        start_prev_i = asof_index + horizon - n
    else:
        start_prev_i = asof_index - n
    if start_prev_i < 0:
        raise IndexError("not enough history for this window")
    start_prev = dates[start_prev_i]
    p0 = _d(stock[start_prev])
    i0 = _d(index[start_prev])
    i_end = i_asof if index_unchanged else _d(index[dates[asof_index + horizon]])
    raw_trigger = trigger_price_for_window(p0, i0, i_end, theta)
    trigger = _round_price(raw_trigger)
    flat_ret = raw_trigger / p_asof - 1

    # Consecutive limit-up path from the as-of close for the days before horizon.
    path_px = p_asof
    for _ in range(horizon - 1):
        path_px = limit_price(path_px, limit_ratio, "up")
    limit_ret = raw_trigger / path_px - 1
    already = path_px >= raw_trigger
    if already:
        max_safe = None
    else:
        day_limit = limit_price(path_px, limit_ratio, "up")
        # Strictly below threshold: one tick under the trigger, capped at the limit.
        one_tick_under = (raw_trigger - Decimal("0.01"))
        safe_px = min(day_limit, one_tick_under)
        if safe_px <= path_px:
            max_safe = Decimal("0")
        else:
            max_safe = safe_px / path_px - 1
    return TriggerSpace(
        horizon=horizon,
        n=n,
        theta=_d(theta),
        start_prev=start_prev,
        trigger_price=trigger,
        flat_trigger_return=flat_ret,
        limit_path_prev=path_px,
        limit_trigger_return=limit_ret,
        max_safe_return=max_safe,
        already_through=already,
    )


def ordinary_3d_status_label(reached: bool) -> str:
    """Decided display label for the 3-day rule.

    Reached: 「已触发」(「触发」 is an accepted synonym for design copy).
    Not reached: 「未触发」. Do not use the template's 「安全」 for a day
    whose official 3-day cumulative has already hit the threshold.
    """
    return "已触发" if reached else "未触发"


def ordinary_end_days(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    end_index: int,
    n: int,
    threshold: Decimal,
    lookback: int = 10,
) -> list[str]:
    """Decided 「近 lookback 日已异动」count: once per window end-day.

    A day is counted when the official n-day cumulative deviation ending
    that day reaches the threshold (price-deviation only; phase 1 does not
    count turnover-type ordinary moves). Suspension days with no close are
    simply absent from `dates`. No announcement-reset is applied.

    Same-direction filtering for the *severe-by-count* rule is done in
    `severe_by_ordinary_count`, not here — this list is the raw end-day count.
    """
    dates = _require_dates(dates)
    window_start = max(n, end_index - lookback + 1)
    events: list[str] = []
    for j in range(window_start, end_index + 1):
        dev = cumulative_deviation(stock, index, dates, j, n).deviation
        if ordinary_reached(dev, threshold):
            events.append(dates[j])
    return events


def severe_by_ordinary_count(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    end_index: int,
    n: int,
    threshold: Decimal,
    times_needed: int,
    lookback: int = 10,
) -> Optional[str]:
    """Same-direction end-day count vs the board's 10-day times threshold.

    Returns 'up' or 'down' if that direction's end-day count >= times_needed,
    else None. ChiNext (decided): only the first item (price deviation) is
    counted; turnover-type events are out of scope for phase 1.
    """
    dates = _require_dates(dates)
    window_start = max(n, end_index - lookback + 1)
    up = down = 0
    for j in range(window_start, end_index + 1):
        dev = cumulative_deviation(stock, index, dates, j, n).deviation
        if dev >= threshold:
            up += 1
        elif dev <= -threshold:
            down += 1
    if up >= times_needed:
        return "up"
    if down >= times_needed:
        return "down"
    return None


def count_ordinary_events_with_reset(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    end_index: int,
    n: int,
    threshold: Decimal,
    lookback: int = 10,
) -> list[str]:
    """Announcement-reset count, kept only as a comparison helper.

    This is NOT the decided 「近 10 日已异动」rule. The owner chose end-day
    counting (`ordinary_end_days`) instead. Do not use this for status.
    """
    dates = _require_dates(dates)
    window_start = end_index - lookback + 1
    if window_start < n:
        window_start = n
    events: list[str] = []
    eligible_from = n
    for j in range(n, end_index + 1):
        if j < eligible_from:
            continue
        dev = cumulative_deviation(stock, index, dates, j, n).deviation
        if ordinary_reached(dev, threshold):
            if window_start <= j <= end_index:
                events.append(dates[j])
            eligible_from = j + n
    return events


# Product copy for the mechanical end-day count (decided 2026-12-04).
ORDINARY_COUNT_KIND = "mechanical"
ORDINARY_COUNT_LABEL_ZH = "机械计数，非交易所公布次数"
EXCHANGE_DETERMINATION_DISCLAIMER_ZH = "认定以交易所公布为准"

# Severe 10/30-day cumulatives: decided reset policy.
# Ordinary (3-day) announcements do NOT clear these windows; they keep rolling.
# Reset only after a severe-move announcement (from the next trading day) or
# from the corresponding resume date. The engine does not invent those dates:
# pass `severe_reset_from` when a caller has a real announcement/resume feed.
SEVERE_CUMULATIVES_RESET_POLICY = "severe_announcement_or_resume_only"
ORDINARY_ANNOUNCEMENT_RESETS_SEVERE_CUMULATIVES = False


def _severe_history(
    dates: Sequence[str],
    end_index: int,
    severe_reset_from: Optional[str],
) -> tuple[list[str], int]:
    """Slice the close calendar for 10/30-day windows.

    If `severe_reset_from` is set (next trading day after a severe-move
    announcement, or the resume date), only that day and later are used as
    window sessions; 期初前 is the last close strictly before it. Ordinary
    announcements must not be passed here.
    """
    dates = _require_dates(dates)
    if not severe_reset_from:
        return list(dates), end_index
    if severe_reset_from not in dates:
        raise ValueError(
            f"severe_reset_from={severe_reset_from} is not in the close calendar; "
            "do not invent a date"
        )
    start = dates.index(severe_reset_from)
    if start == 0:
        raise IndexError("severe_reset_from has no 期初前 close")
    if start > end_index:
        raise ValueError("severe_reset_from is after the as-of date")
    sliced = list(dates[start - 1 : end_index + 1])
    return sliced, len(sliced) - 1


@dataclass(frozen=True)
class MoveSnapshot:
    """Board-level status as of one close, including official rolling triggers."""

    asof: str
    board_key: str
    d3: PeriodDeviation
    d10: PeriodDeviation
    d30: PeriodDeviation
    ordinary_3d_reached: bool
    ordinary_3d_label: str
    ordinary_end_days: list[str]
    ordinary_count_10d: int
    ordinary_count_kind: str
    ordinary_count_label_zh: str
    exchange_determination_disclaimer_zh: str
    severe_by_count: Optional[str]
    severe_by_10d: Optional[str]
    severe_by_30d: Optional[str]
    severe_overall: bool
    ordinary_announcement_resets_severe_cumulatives: bool
    severe_cumulatives_reset_policy: str
    severe_reset_from: Optional[str]
    t1_10: TriggerSpace
    t2_10: TriggerSpace
    t1_30: TriggerSpace
    t2_30: TriggerSpace
    # Binding unreached upside severe trigger at T+1 (official rolling).
    # Must equal that window's T+1 flat-trigger price. For 002412 2026-08-25
    # this is the 10-day 100% price 14.32, not the template non-rolling 14.26.
    summary_upward: TriggerSpace


def _binding_upward_t1(
    spaces: list[tuple[bool, TriggerSpace]],
) -> TriggerSpace:
    """Lowest T+1 official-rolling trigger among unreached upside thresholds."""
    open_spaces = [sp for reached, sp in spaces if not reached]
    if not open_spaces:
        raise ValueError("no unreached upside severe threshold remains")
    return min(open_spaces, key=lambda sp: sp.trigger_price)


def evaluate_snapshot(
    stock: PriceMap,
    index: PriceMap,
    dates: Sequence[str],
    end_index: int,
    board_key: str,
    *,
    severe_reset_from: Optional[str] = None,
) -> MoveSnapshot:
    """Apply decided 3-day, end-day-count, rolling-trigger, and reset-policy rules.

    `severe_reset_from` is optional and must come from a real severe-move
    announcement (next trading day) or resume date. It is never invented.
    Ordinary (3-day) announcements must not be supplied here: they do not
    reset the 10/30-day cumulatives.
    """
    dates = _require_dates(dates)
    spec = board_spec(board_key)
    d3 = cumulative_deviation(stock, index, dates, end_index, 3)
    sev_dates, sev_end = _severe_history(dates, end_index, severe_reset_from)
    d10 = cumulative_deviation(stock, index, sev_dates, sev_end, 10)
    d30 = cumulative_deviation(stock, index, sev_dates, sev_end, 30)
    reached = ordinary_reached(d3.deviation, spec.ordinary_3d)
    ends = ordinary_end_days(
        stock, index, dates, end_index, 3, spec.ordinary_3d, lookback=10
    )
    by_count = severe_by_ordinary_count(
        stock,
        index,
        dates,
        end_index,
        3,
        spec.ordinary_3d,
        spec.ordinary_times_in_10d,
        lookback=10,
    )
    by_10 = severe_by_cumulative(d10.deviation, spec.severe_10d, spec.severe_10d_down)
    by_30 = severe_by_cumulative(d30.deviation, spec.severe_30d, spec.severe_30d_down)
    severe_overall = bool(by_count or by_10 or by_30)

    t1_10 = trigger_space(
        stock, index, sev_dates, sev_end, 1, 10, spec.severe_10d, spec.limit
    )
    t2_10 = trigger_space(
        stock, index, sev_dates, sev_end, 2, 10, spec.severe_10d, spec.limit
    )
    t1_30 = trigger_space(
        stock, index, sev_dates, sev_end, 1, 30, spec.severe_30d, spec.limit
    )
    t2_30 = trigger_space(
        stock, index, sev_dates, sev_end, 2, 30, spec.severe_30d, spec.limit
    )
    summary = _binding_upward_t1(
        [(bool(by_10), t1_10), (bool(by_30), t1_30)]
    )
    return MoveSnapshot(
        asof=dates[end_index],
        board_key=board_key,
        d3=d3,
        d10=d10,
        d30=d30,
        ordinary_3d_reached=reached,
        ordinary_3d_label=ordinary_3d_status_label(reached),
        ordinary_end_days=ends,
        ordinary_count_10d=len(ends),
        ordinary_count_kind=ORDINARY_COUNT_KIND,
        ordinary_count_label_zh=ORDINARY_COUNT_LABEL_ZH,
        exchange_determination_disclaimer_zh=EXCHANGE_DETERMINATION_DISCLAIMER_ZH,
        severe_by_count=by_count,
        severe_by_10d=by_10,
        severe_by_30d=by_30,
        severe_overall=severe_overall,
        ordinary_announcement_resets_severe_cumulatives=ORDINARY_ANNOUNCEMENT_RESETS_SEVERE_CUMULATIVES,
        severe_cumulatives_reset_policy=SEVERE_CUMULATIVES_RESET_POLICY,
        severe_reset_from=severe_reset_from,
        t1_10=t1_10,
        t2_10=t2_10,
        t1_30=t1_30,
        t2_30=t2_30,
        summary_upward=summary,
    )
