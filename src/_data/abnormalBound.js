/** Single source for the in-site tool's display name, slug, and nav label. */
module.exports = {
  name: '异动边界',
  slug: 'abnormal-bound',
  navLabel: '异动计算',
  subtitle: '异动计算',
  realtimeTag: '非实时',
  tagline: '按前一交易日收盘，查看 A 股是否触及严重异动、还剩多少空间。',
  emptyDocumentTitle: '异动边界 · 异动计算',
  resultDocumentTitle: '{name} {code} · 异动边界',
  countLabel: '机械计数，非交易所公布次数',
  emptyLines: [
    '查是否触及严重异动、规则进度，以及向上还剩多少空间。',
    '数据截止：按前一交易日收盘，不是实时行情。',
    '空间口径：T+1 / T+2 按未来指数不变估算。',
  ],
  disclaimer: [
    '本页为规则测算工具，不构成投资建议或交易依据。',
    '价格、涨幅、偏离值均按标明的数据截止日（前一交易日收盘），非实时行情。',
    '「严重异动空间」按未来对应指数涨跌幅为 0 估算，实际指数变动会使结果不同。',
    '异常波动与严重异常波动的认定以交易所公布为准；本页阈值与状态为估算，可能与交易所正式口径存在时滞或差异。',
    '产品名「异动边界」。',
  ],
  recentKey: 'abnormal-bound-recent',
  recentLimit: 8,
};
