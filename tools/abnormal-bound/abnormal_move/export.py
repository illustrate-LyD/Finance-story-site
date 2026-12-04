"""Turn a MoveSnapshot into a derived record with no price bars."""

from __future__ import annotations

from .engine import MoveSnapshot


def _text(value) -> str | None:
    if value is None:
        return None
    return format(value, "f")


def derived_record(snap: MoveSnapshot, *, code: str, name: str, board_label: str) -> dict:
    """JSON-ready calculation record. Callers must not attach OHLCV bars."""
    record = {
        "code": code,
        "name": name,
        "boardLabel": board_label,
        "boardKey": snap.board_key,
        "asof": snap.asof,
        "ordinary3dReached": snap.ordinary_3d_reached,
        "ordinary3dLabel": snap.ordinary_3d_label,
        "deviation3": _text(snap.d3.deviation),
        "deviation10": _text(snap.d10.deviation),
        "deviation30": _text(snap.d30.deviation),
        "ordinaryCount10d": snap.ordinary_count_10d,
        "ordinaryEndDays": list(snap.ordinary_end_days),
        "countLabel": snap.ordinary_count_label_zh,
        "exchangeDisclaimer": snap.exchange_determination_disclaimer_zh,
        "severeOverall": snap.severe_overall,
        "severeByCount": snap.severe_by_count,
        "severeBy10d": snap.severe_by_10d,
        "severeBy30d": snap.severe_by_30d,
        "ordinaryAnnouncementResetsSevere": snap.ordinary_announcement_resets_severe_cumulatives,
        "severeResetPolicy": snap.severe_cumulatives_reset_policy,
        "severeResetFrom": snap.severe_reset_from,
        "summaryTriggerPrice": _text(snap.summary_upward.trigger_price),
        "summaryFlatReturn": _text(snap.summary_upward.flat_trigger_return),
        "t1TriggerPrice": _text(snap.t1_10.trigger_price),
        "t1FlatReturn": _text(snap.t1_10.flat_trigger_return),
        "t2TriggerPrice": _text(snap.t2_10.trigger_price),
        "t2FlatReturn": _text(snap.t2_10.flat_trigger_return),
    }
    if "bars" in record or "series" in record:
        raise RuntimeError("derived record must not carry bars")
    return record
