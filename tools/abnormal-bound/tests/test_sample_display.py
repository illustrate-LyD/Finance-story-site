"""The public sample is a derived display record, not a bar dump."""

from __future__ import annotations

import json
import unittest
from pathlib import Path

SAMPLE = Path(__file__).resolve().parents[3] / "src" / "data" / "abnormal-bound" / "sample-derived.json"


class SampleDisplay(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(SAMPLE.read_text(encoding="utf-8"))
        cls.snap = cls.data["snapshots"]["002412"]

    def test_marked_as_sample_and_has_no_bars(self):
        self.assertEqual(self.data["kind"], "sample-derived")
        self.assertTrue(self.data["notLiveOfficialFeed"])
        self.assertNotIn("bars", self.data)
        self.assertNotIn("series", self.data)
        blob = SAMPLE.read_text(encoding="utf-8")
        self.assertNotIn('"open"', blob)
        self.assertNotIn('"volume"', blob)
        self.assertIn("不是交易所或指数公司的官方日终馈送", self.data["banner"])

    def test_002412_decided_figures(self):
        snap = self.snap
        rule3 = snap["rules"][0]
        self.assertEqual(rule3["currentDisplay"], "+34.01%")
        self.assertEqual(rule3["statusLabel"], "触发")
        self.assertNotEqual(rule3["currentDisplay"], "+9.66%")
        self.assertEqual(snap["count"]["text"], "近 10 日已异动 4 次")
        self.assertEqual(snap["count"]["label"], "机械计数，非交易所公布次数")
        self.assertNotIn("已公布", snap["count"]["text"])
        self.assertTrue(snap["severeHit"])
        self.assertEqual(snap["triggerPriceDisplay"], "14.32 元")
        self.assertEqual(snap["triggerPctDisplay"], "+16.10%")
        t1, t2 = snap["space"]["horizons"]
        self.assertEqual(t1["triggerPriceDisplay"], "14.32 元")
        self.assertEqual(t1["flatDisplay"], "+16.10%")
        self.assertEqual(t2["triggerPriceDisplay"], "14.46 元")
        self.assertEqual(t2["flatDisplay"], "+17.30%")
        self.assertEqual(snap["triggerPriceDisplay"], t1["triggerPriceDisplay"])
        self.assertEqual(snap["triggerPctDisplay"], t1["flatDisplay"])
        self.assertNotIn("14.26", json.dumps(snap))
        self.assertNotIn("14.41", json.dumps(snap))
        self.assertNotIn("+10.06%", json.dumps(snap))
        self.assertNotIn("+6.12%", json.dumps(snap))
        self.assertEqual(snap["space"]["assumption"], "按未来指数不变估算")
        self.assertIn("北京时间", snap["asOfLine"])
        self.assertIn("截止日收盘", snap["closeLabel"])
        self.assertIn("截止日涨幅", snap["changeLabel"])

    def test_other_names_have_no_invented_numbers(self):
        codes = {item["code"] for item in self.data["universe"]}
        self.assertIn("002412", codes)
        self.assertEqual(set(self.data["snapshots"]), {"002412"})
        self.assertIn("不会编造", self.data["ineligible"]["sample_missing"])


if __name__ == "__main__":
    unittest.main()
