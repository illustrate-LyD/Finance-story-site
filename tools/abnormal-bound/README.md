# 异动边界 · 计算引擎

站内工具页的公式在这个目录。页面壳层和导航以 `docs/ABNORMAL_BOUND.md` 为准。这里不放原始日线。

## 公开仓库里有什么

- `abnormal_move/`：官方期间公式、板块阈值、查询截止日、衍生记录导出。
- `src/data/abnormal-bound/sample-derived.json`：页面实际读取的**样本衍生结果**。只含 002412 在 2026-08-25、指数不变、官方滚动口径下的展示数字，以及一小份代码 / 简称 / 板块 / ST 标记。文件头写明它不是交易所或指数公司的官方日终馈送。
- 没有 `data/fixtures/`，没有来源 PDF，没有 OHLCV。

`tests/test_replay_002412.py` 仍对着本地回归 fixture。仓库里没有这份 fixture，所以该测试会跳过。不依赖行情的检查在 `tests/test_decided_defaults.py` 和 `tests/test_sample_display.py`。

```bash
cd tools/abnormal-bound && python3 -m unittest discover -s tests -v
```

## Salt 以后怎么做工作日更新

默认什么都不拉：

```bash
python3 tools/abnormal-bound/scripts/update_eod.py --source none
```

公开站的主源应是交易所 / 指数公司的日终文件，或 Salt 自己持有凭证的授权馈源。凭证放在环境变量里，不要写进命令行，也不要提交。新浪、东财、腾讯不是公开主源。

`--source sina` 只给本机试跑：下载停在内存里，算出衍生记录后写入 `tools/abnormal-bound/data/derived/`（已在 `.gitignore`）。脚本拒绝把结果写进 `src/`、`docs/` 或 `content/`。确认数字之后，只把展示字段抄进 `src/data/abnormal-bound/sample-derived.json`，不要把 K 线一起抄进去。

查询截止日：

- 交易时段内用前一交易日收盘。
- 工作日盘后、这份更新**已经写完**当天衍生结果之后，才把 as-of 切到刚收盘的那一天（`resolve_query_asof(..., close_update_complete=True)`）。
- 非交易日用最近一个已完成的交易日。
- 普通异动公布不清 10 日 / 30 日严重累计。只有真实的严重异动公布次日，或对应复牌日，才传入 `severe_reset_from`。不要编造公告日期。

当前页面上的样本把截止日锁在 2026-08-25，因为这次还没有接上官方日终更新。
