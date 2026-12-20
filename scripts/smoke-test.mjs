import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const out = path.resolve('_site');
const read = (p) => { assert.ok(fs.existsSync(path.join(out, p)), `missing ${p}`); return fs.readFileSync(path.join(out, p), 'utf8'); };
const home = read('index.html');
assert.equal((home.match(/class="series-card/g) || []).length, 8, 'home shows every series');
assert.match(home, /名人投资理念/);
assert.match(home, /8 个场景 · 68 篇可读 · 0 篇预告/);
assert.match(home, /<aside class="hero-note"><strong>不是先背定义，而是先听故事。<\/strong><p>在熟悉的情境里遇见概念，用白话表格拆清机制，再回到实际例子。<\/p><span class="small">8 个场景 · 68 篇可读 · 0 篇预告<\/span><\/aside>/);
assert.match(home, /先读这一篇/);
assert.doesNotMatch(home, /即将上线/);
const seriesGrid = home.slice(home.indexOf('<div class="series-grid">'), home.indexOf('id="life-path"'));
assert.ok(seriesGrid.indexOf('/series/investor-ideas/') < seriesGrid.indexOf('/series/earnings-truth/'), '财报与真相 follows 名人投资理念');
assert.match(seriesGrid, /<article class="series-card"><div class="card-kicker"><div class="series-order">08<\/div><\/div><h3><a href="\/series\/earnings-truth\/">财报与真相<\/a><\/h3><p>面向投资者，拆解知名上市公司的公开财报<\/p><div class="card-bottom"><span>3 篇可读<\/span><a href="\/series\/earnings-truth\/" aria-label="进入财报与真相系列">进入 →<\/a><\/div><\/article>/);
assert.doesNotMatch(seriesGrid, /class="series-card soon"/);
assert.doesNotMatch(seriesGrid, /(?<!\d)0 篇可读|(?<!\d)0 篇预告|财报与真相 · 筹备中/);
assert.match(home, /<details class="series-menu">[\s\S]*<a href="\/series\/earnings-truth\/">财报与真相<\/a>/);
assert.doesNotMatch(home, /<span class="is-preparing">财报与真相/);
const earnings = read('series/earnings-truth/index.html');
assert.match(earnings, /<h1>财报与真相<\/h1>/);
assert.match(earnings, /<p class="lead">面向投资者，拆解知名上市公司的公开财报<\/p>/);
assert.match(earnings, /3 篇可读/);
assert.match(earnings, /data-filter-form/);
assert.match(earnings, /已发布/);
assert.match(earnings, /<a href="\/story\/two-lines-of-surplus\/">两行盈余，哪一行才算平常<\/a>/);
assert.match(earnings, /<a href="\/story\/ten-year-cart-books\/">车马行的十年账：现银分文未多，利润凭空涨三成<\/a>/);
assert.match(earnings, /<a href="\/story\/goodwill-on-the-books\/">买铺子多付的那笔钱，挂在账上叫什么<\/a>/);
assert.doesNotMatch(earnings, /<h3><span>买铺子多付的那笔钱，挂在账上叫什么<\/span><\/h3>/);
assert.doesNotMatch(earnings, /接下来 · 预告/);
assert.doesNotMatch(earnings, /<aside class="preparing-block"><h2>这个场景正在筹备中<\/h2>/);
assert.doesNotMatch(earnings, /0 篇可读|0 篇预告|即将上线/);
assert.doesNotMatch(earnings, /descriptionHtml|本系列讲/);
assert.ok(fs.existsSync(path.join(out, 'story/two-lines-of-surplus/index.html')), 'earnings-truth story is published');
assert.ok(!fs.existsSync(path.join(out, 'story/earnings-truth/index.html')), 'series slug is not a fake story page');
assert.equal((home.match(/开始阅读/g) || []).length, 1, 'one primary call to action');
assert.ok((home.match(/class="story-card /g) || []).length <= 5, 'featured plus at most four continue cards');
assert.match(home, /先读这一篇/);
assert.match(home, /<h2>三个罐子<\/h2>/, 'featured slot is three-jars');
assert.match(home, /续读/);
assert.match(home, /约 \d+ 分钟/);
assert.doesNotMatch(home, /筹备中：养老与传承/);
assert.doesNotMatch(home, /养老与传承 · 筹备中/);
assert.doesNotMatch(home, /筹备中：做生意/);
assert.doesNotMatch(home, /做生意 · 筹备中/);
assert.match(home, /<h3><a href="\/series\/running-a-business\/">做生意<\/a><\/h3>/);
assert.match(home, /<h3><a href="\/series\/retirement-legacy\/">养老与传承<\/a><\/h3>/);
assert.doesNotMatch(home, /筹备中：家庭保障/);
assert.match(home, /tag=%E4%BF%9D%E9%99%A9/, 'insurance tag links once a readable story exists');
for (const slug of ['markets-cycles', 'first-paycheck', 'home-and-debt', 'family-protection', 'investor-ideas', 'running-a-business', 'retirement-legacy', 'earnings-truth']) {
  const page = read(`series/${slug}/index.html`);
  assert.match(page, /data-filter-form/);
  assert.match(page, /data-readable-count>\d+</);
  assert.doesNotMatch(page, /data-readable-count>0</, `${slug} does not paint a fake zero readable count`);
  assert.match(page, /已发布/);
}
const retirement = read('series/retirement-legacy/index.html');
assert.match(retirement, /data-readable-count>6</);
assert.match(retirement, /data-preview-count>0</);
assert.match(retirement, /6 篇可读/);
assert.doesNotMatch(retirement, /接下来 · 预告/);
assert.match(retirement, /<a href="\/story\/life-retirement-legacy\/">停了添柴之后，炉火怎么稳着烧<\/a>/);
assert.match(retirement, /本系列有 1 篇也出现在<a href="\/life\/">人生场景<\/a>时间线/);
assert.doesNotMatch(retirement, /<span>停了添柴之后，炉火怎么稳着烧<\/span>/);
assert.doesNotMatch(retirement, /这个场景正在筹备中/);
assert.doesNotMatch(retirement, /养老与传承 · 筹备中/);
const business = read('series/running-a-business/index.html');
assert.match(business, /data-readable-count>9</);
assert.match(business, /data-preview-count>0</);
assert.match(business, /9 篇可读/);
assert.doesNotMatch(business, /接下来 · 预告/);
assert.match(business, /<a href="\/story\/better-sales-thinner-margin\/">卖得更好，为什么下一季的利更薄？<\/a>/);
assert.match(business, /<a href="\/story\/one-silver-three-ledgers\/">同一串银子，为什么能把三本账都写满？<\/a>/);
assert.match(business, /<a href="\/story\/profit-rich-cash-poor\/">利润 200 万，账上只有 20 万<\/a>/);
assert.match(business, /<a href="\/story\/big-customer-nearly-failed\/">接了一个大客户，公司差点倒闭<\/a>/);
assert.match(business, /<a href="\/story\/high-margin-still-losing\/">毛利率 40%，为什么越卖越亏<\/a>/);
assert.match(business, /本系列有 5 篇也出现在<a href="\/business\/">生意篇<\/a>/);
assert.doesNotMatch(business, /这个场景正在筹备中/);
assert.doesNotMatch(business, /也出现在<a href="\/life\/">人生场景/);
const protection = read('series/family-protection/index.html');
assert.match(protection, /雨伞不是摇钱树/);
assert.match(protection, /data-readable-count>7</);
assert.match(protection, /data-preview-count>0</);
assert.match(protection, /7 篇可读/);
assert.doesNotMatch(protection, /接下来 · 预告/);
assert.match(protection, /<a href="\/story\/life-child-dca-account\/">给孩子另备一壶走远路的水<\/a>/);
assert.match(protection, /<a href="\/story\/life-after-marriage-allocation\/">成亲之后，先画一张远近不同的地图<\/a>/);
assert.match(protection, /本系列有 3 篇也出现在<a href="\/life\/">人生场景<\/a>时间线/);
assert.doesNotMatch(protection, /保障专题 · 筹备中/);
assert.match(read('series/home-and-debt/index.html'), /本系列有 1 篇也出现在<a href="\/life\/">人生场景<\/a>时间线/);
assert.doesNotMatch(read('series/markets-cycles/index.html'), /也出现在<a href="\/life\/">人生场景/);
const paycheckCounts = read('series/first-paycheck/index.html');
assert.match(paycheckCounts, /data-readable-count>9</);
assert.match(paycheckCounts, /data-preview-count>0</);
assert.match(paycheckCounts, /9 篇可读/);
assert.match(paycheckCounts, /<a href="\/story\/life-graduation-plan\/">出师时最贵的不是钱袋<\/a>/);
assert.match(paycheckCounts, /本系列有 1 篇也出现在<a href="\/life\/">人生场景<\/a>时间线/);
assert.match(paycheckCounts, /value="L3" disabled/);
assert.match(paycheckCounts, /精读尚无可读正文/);
assert.doesNotMatch(paycheckCounts, /接下来 · 预告/);
for (const slug of ['ledger-hears-no-coins', 'tide-goes-out', 'shelf-vs-hotpot', 'duration-mismatch', 'juglar-vs-kitchin', 'debt-supercycle-sketch', 'sun-yuchen-value-and-narrative', 'fisher-scuttlebutt-growth', 'receivables-aging-and-notes', 'compounding-quiet-years', 'legacy-structure-not-a-pile', 'ex-dividend-price-drop', 'minimum-payment-revolving-interest', 'loan-term-monthly-payment', 'beneficiary-who-receives-claim', 'pricing-power-without-cutting', 'goodwill-on-the-books', 'annuity-longevity-risk', 'howard-marks-risk-not-volatility']) {
  assert.ok(fs.existsSync(path.join(out, `story/${slug}/index.html`)), `published ${slug} has a story page`);
}
const index = read('terms/index.html');
assert.equal((index.match(/class="term-row"/g) || []).length, 249, '249 terms; 安全边际 and 能力圈 merge with the Buffett brief');
assert.match(index, /data-scene=/); assert.match(index, /data-difficulty=/); assert.match(index, /data-tag=/); assert.match(index, /name="difficulty"/);
assert.match(index, /data-scene="earnings-truth"/);
assert.doesNotMatch(index, /data-scene="earnings-truth"[^>]*data-soon="true"/);
assert.doesNotMatch(index, /data-scene="earnings-truth"[^>]*disabled/);
assert.match(index, /data-scene-preparing hidden/);
assert.match(index, /这个场景正在筹备中/);
assert.match(index, /data-term-search/); assert.match(index, /name="q"/);
assert.match(index, /data-readable-count>249</);
assert.match(index, /data-preview-count>0</);
assert.match(index, /data-tag="保险"/);
assert.doesNotMatch(index, /data-tag="保险"[^>]*>保障专题 · 筹备中/);
assert.match(read('story/insurance-not-investment/index.html'), /雨伞不是摇钱树/);
assert.match(read('story/insurance-not-investment/index.html'), /风险转移/);
assert.match(read('story/insurance-not-investment/index.html'), /免赔额/);
assert.match(index, /name="difficulty" value="L3"/);
assert.doesNotMatch(index, /value="L3" disabled/, 'published L3 opens 精读 on the index');
assert.doesNotMatch(index, /精读尚无可读正文/);
assert.doesNotMatch(index, /data-result-count>0</);
assert.match(index, /data-search="[^"]*应急金[^"]*三个罐子/);
assert.doesNotMatch(read('series/first-paycheck/index.html'), /data-term-search/, 'search stays off series pages');
const js = read('assets/site.js');
for (const term of ['URLSearchParams', 'localStorage', 'history.replaceState', "params.get('difficulty')", "params.get('q')", "params.set('q'", "params.append('tag'", 'popstate', 'data-term-search', 'data-soon', 'data-scene-preparing', "sceneIsSoon ? 'none'"]) assert.ok(js.includes(term), `JS has ${term}`);
const css = read('assets/site.css');
const compactStart = css.indexOf('@media(max-width:719px)');
const compactCss = css.slice(compactStart, css.indexOf('@media', compactStart + 1));
assert.match(compactCss, /\.hero-note strong,\.hero-note p\{display:none\}/, 'narrow hero hides only the long note copy');
assert.doesNotMatch(compactCss, /\.hero-note\{display:none\}/, 'narrow hero keeps the counts row');
assert.doesNotMatch(compactCss, /人生|\/life\//, 'narrow nav keeps 人生 in the primary bar');
assert.match(compactCss, /\.hero-note\{border-left:0;padding:0;margin:0\}/, 'narrow hero note is not an empty bordered box');
for (const token of ['--bg-canvas: #F7F5F0', '--bg-canvas: #0A0C10', '--bg-surface: #FFFCF8', '--bg-surface: #222833', '--bg-muted: #EFEBE3', '--bg-muted: #2A313E', '--text-primary: #1A1A1A', '--text-primary: #F3F5F7', '--text-secondary: #5C5A55', '--text-secondary: #9AA3B0', '--border-subtle: #E2DDD3', '--border-subtle: #3A4250', '--accent: #6B4F1A', '--accent: #E2C58D', '--accent-soft: #F0E6D0', '--accent-soft: #221E16', '--level-beginner: #6FCF9F', '--level-intermediate: #E0B25A', '--level-advanced: #E07A7A', '--focus-ring: #6B4F1A', '--focus-ring: #E2C58D', '--button-primary-bg: #1A1A1A', '--button-primary-bg: #E8EAED', '--button-primary-fg: #FFFCF8', '--button-primary-fg: #0A0C10', '--shadow: 0 16px 48px rgb(0 0 0 / .55)', '--radius-sm: 6px', '--radius-md: 10px', '--radius-lg: 16px', '--font-serif: "Noto Serif SC", "Songti SC", "STSong", Georgia, serif']) assert.ok(css.includes(token), `CSS token ${token}`);
assert.doesNotMatch(css, /#09090B|#121214|#2DD4BF|#27272A|#0C0B0A|#161412|#F5F0E8|#3DDCB0|#12352F/, 'no zinc or Warm Editorial leftovers');
assert.match(css, /background:var\(--button-primary-bg\);color:var\(--button-primary-fg\)/);
assert.match(css, /font-family: var\(--font-serif\); font-weight: 600/);
assert.match(css, /html\[data-theme="dark"\] \.brand-mark \{ background: var\(--accent\); color: var\(--bg-canvas\)/);
assert.match(css, /letter-spacing: -\.02em/);
assert.match(css, /ui-monospace,SFMono-Regular,Menlo,Consolas,monospace/);
assert.match(css, /width: min\(1160px,calc\(100% - 40px\)\)/);
assert.match(css, /min-height: 68px/);
assert.match(css, /--radius-sm: 6px/);
assert.doesNotMatch(css, /radial-gradient|linear-gradient|box-shadow:\s*0 0/, 'no gradient or glow');
assert.match(css, /prefers-reduced-motion/); assert.match(css, /:focus-visible/);
for (const slug of ['new-ship-and-resale', 'three-jars', 'mortgage-leverage']) {
  const story = read(`story/${slug}/index.html`);
  assert.match(story, /class="skip-link"/); assert.match(story, /class="term-table"/);
  assert.match(story, /id="story"/); assert.match(story, /id="terms"/); assert.match(story, /id="example"/); assert.match(story, /id="takeaways"/);
  assert.match(story, /故事里对应/); assert.match(story, /class="article-disclaimer"/);
  assert.equal((story.match(/<h2>术语表<\/h2>/g) || []).length, 0, 'source H2 not duplicated');
  // MD glossary rows must not remain inside #story (TermTable owns them).
  const storySection = story.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '';
  assert.doesNotMatch(storySection, /<table[\s\S]*故事里对应/, 'no hand-written glossary table in #story');
  assert.match(story, /2026-11-06/, 'updated date normalized');
}
const ship = read('story/new-ship-and-resale/index.html');
const termTable = ship.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
assert.match(termTable, /<td>下水码头<\/td>/, 'TermTable context column uses 下水码头');
assert.match(termTable, /<td>转手海湾<\/td>/, 'TermTable context column uses 转手海湾');
assert.doesNotMatch(termTable, /见故事正文中的对应比喻/, 'no context placeholder when author table has column 3');
assert.match(read('index/index.html'), /url=\/terms\//);
assert.doesNotMatch(read('story/new-ship-and-resale/index.html'), /href="\/index\//);
assert.doesNotMatch(read('series/markets-cycles/index.html'), /name="level"|name="difficulty" value="[初中高]"/);
const paycheck = read('series/first-paycheck/index.html');
assert.match(paycheck, /chip selected locked[\s\S]*第一笔工资/, 'first-paycheck locked chip title');
assert.doesNotMatch(paycheck, /scene-chip" href="\/series\/first-paycheck\/">市场与周期/, 'no cross-wired series chip');
const jars = read('story/three-jars/index.html');
assert.match(jars, /返回系列 · 第一笔工资/);
assert.doesNotMatch(jars, /返回系列 · 市场与周期|story\/new-ship-and-resale/, 'three-jars related stays in first-paycheck');
const ideas = read('series/investor-ideas/index.html');
assert.match(ideas, /class="format-badge">理念/);
assert.match(ideas, /10 篇理念/);
assert.match(ideas, /data-preview-count>0</);
assert.doesNotMatch(ideas, /接下来 · 预告/);
assert.match(ideas, /<a href="\/story\/graham-mr-market\/">格雷厄姆：市场先生与安全边际源流<\/a>/);
assert.match(ideas, /<a href="\/story\/lynch-know-what-you-own\/">彼得·林奇：只买你懂的生意<\/a>/);
assert.doesNotMatch(ideas, /<span>格雷厄姆：市场先生与安全边际源流<\/span>|<span>彼得·林奇：只买你懂的生意<\/span>/);
assert.match(ideas, /筛选后/);
assert.match(ideas, /索罗斯：反射性与盛衰序列/);
assert.doesNotMatch(ideas, /篇故事|篇完整故事/);
assert.match(ideas, /<a href="\/story\/sun-yuchen-value-and-narrative\/">孙宇晨：自称的价值投资，与叙事和代币<\/a>/);
assert.match(ideas, /<a href="\/story\/fisher-scuttlebutt-growth\/">菲利普·费雪：闲聊调研与成长股的十五项要点<\/a>/);
assert.match(ideas, /<a href="\/story\/howard-marks-risk-not-volatility\/">霍华德·马克斯：风险不是上下晃，是亏掉本金<\/a>/);
assert.match(business, /<a href="\/story\/receivables-aging-and-notes\/">货已送出，欠条却越拖越长<\/a>/);
assert.doesNotMatch(business, /<h3><span>货已送出，欠条却越拖越长<\/span><\/h3>/);
assert.match(retirement, /<a href="\/story\/compounding-quiet-years\/">雪球最怕的不是坡短，是总被拍散<\/a>/);
assert.match(retirement, /<a href="\/story\/legacy-structure-not-a-pile\/">留下的不是一堆柴，是一张怎么分的图<\/a>/);
const brief = read('story/buffett-moat-margin/index.html');
const briefToc = brief.match(/<nav class="story-toc"[\s\S]*?<\/nav>/)?.[0] || '';
assert.match(briefToc, /href="#story">理念/);
assert.doesNotMatch(briefToc, /正文|故事/, 'brief TOC label is 理念');
assert.match(brief, /<h2><span class="section-number">01<\/span>理念<\/h2>/);
assert.match(ideas, /class="format-badge">理念/);
assert.match(home, /class="format-badge">理念/);
assert.equal((read('story/three-jars/index.html').match(/class="format-badge"/g) || []).length, 0, 'story pages do not badge themselves');
assert.match(brief, /文中对应/);
assert.match(brief, /经济护城河/);
assert.match(brief, /class="term-table"/);
const wave = read('story/kondratiev-long-wave/index.html');
assert.match(wave, /href="#story">故事/);
assert.match(wave, /康波周期/);
assert.match(wave, /潮汐表上的「大潮」刻度/);
const published = {
  'soros-reflexivity': { title: '索罗斯：反射性与盛衰序列', series: '名人投资理念', brief: true, terms: ['反射性', '盛衰序列', '流行偏见'], contexts: ['reflexivity', 'boom-bust', 'prevailing bias'] },
  'duan-buy-good-wait': { title: '段永平：买好的、等等、少动作', series: '名人投资理念', brief: true, terms: ['买公司', '不懂不做', '等待'], contexts: ['公开表述中的「买股票就是买公司」', '能力圈的公开表述', '公开表述中的耐心与少操作'] },
  'graham-mr-market': { title: '格雷厄姆：市场先生与安全边际源流', series: '名人投资理念', brief: true, date: '2026-11-29', terms: ['市场先生', '安全边际', '清算价值直觉'], contexts: ['Mr. Market，《聪明的投资者》中的比喻', 'margin of safety，《聪明的投资者》把它称为投资的中心概念', '净营运资产、净流动资产价值等在《证券分析》里讨论的保守资产标准'] },
  'lynch-know-what-you-own': { title: '彼得·林奇：只买你懂的生意', series: '名人投资理念', brief: true, date: '2026-11-29', terms: ['生活中的投资线索', '分类框架', '能力圈'], contexts: ['《彼得·林奇的成功投资》等著作中关于个人投资者本地观察的表述', '林奇公开著述里对股票类型的划分（缓慢增长、稳定增长、快速增长、周期、困境反转、资产隐蔽等）', '与「知道自己拥有什么、为什么拥有」相接；能力圈一词也常出现在巴菲特传统里'] },
  'sleep-well-size': { title: '能睡得着的仓位', series: '第一笔工资', brief: false, terms: ['风险偏好', '风险承受力', '回撤'], contexts: ['「我觉得自己扛得住」', '「这笔钱少一块，生活会不会被掀翻」', '投罐缩水的那几个月'] },
  'two-tickets-same-road': { title: '同一条路，两张车票', series: '第一笔工资', brief: false, terms: ['申购费', '销售服务费', '管理费与托管费', '外扣法'], contexts: ['上车时的登车费', '路上每天扣的一笔服务费', '两种票都要交的油钱', '窗口先撕一角再给票'] },
  'lantern-sign-priced-in': { title: '灯会签与已被定价', series: '市场与周期', brief: false, terms: ['预期差', '隐含波动率', '隐含波动率压缩'], contexts: ['灯亮了，却没有比大家以为的更亮', '灯会签的贵贱', '揭幕后签几乎成了废纸'] },
};
for (const [slug, spec] of Object.entries(published)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = spec.series === '名人投资理念' ? ideas : spec.series === '第一笔工资' ? paycheck : read('series/markets-cycles/index.html');
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, new RegExp(spec.date || '2026-11-15'), `${slug} date`);
  assert.match(page, spec.brief ? /href="#story">理念/ : /href="#story">故事/, slug);
  assert.match(page, spec.brief ? /文中对应/ : /故事里对应/, slug);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.match(table, new RegExp(`<th scope="row">${term}</th>`), `${slug} term ${term}`);
  for (const context of spec.contexts) assert.match(table, new RegExp(`<td>${context}</td>`), `${slug} context`);
  assert.match(index, new RegExp(`id="term-${spec.terms[0]}"`), `${spec.terms[0]} on the index`);
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), `${slug} linked from series`);
  assert.doesNotMatch(seriesPage, new RegExp(`<span>${spec.title}</span>`), `${slug} is not a preview card`);
}

const life = read('life/index.html');
assert.match(life, /<h1>人生场景<\/h1>/);
assert.match(life, /7 个阶段 · 6 篇可读 · 0 篇预告/);
assert.doesNotMatch(life, /data-filter-form|class="filter-panel"/);
assert.equal((life.match(/class="life-stop /g) || []).length, 7);
assert.equal((life.match(/class="life-stop is-readable"/g) || []).length, 7);
assert.doesNotMatch(life, /class="life-stop is-planned"|format-badge preview-badge/);
assert.match(life, /href="\/life\/" aria-current="page">人生<\/a>/);
assert.match(life, /href="\/story\/insurance-not-investment\/"/);
assert.match(life, /雨伞不是摇钱树/);
assert.match(life, /与「出生到 18 岁」为同一篇/);
assert.match(life, /aria-label="生孩子：给孩子另备一壶走远路的水，与出生到 18 岁为同一篇"/);
assert.equal((life.match(/href="\/story\/life-child-dca-account\/"/g) || []).length, 4, 'both child stops share one story URL');
for (const stage of ['出生到 18 岁', '大学毕业', '工作', '结婚', '婚后', '生孩子', '退休与养老']) assert.match(life, new RegExp(stage));
assert.match(home, /id="life-path"/);
assert.match(home, /<h2>按人生阶段读<\/h2>/);
assert.match(home, /7 个阶段 · 6 篇可读 · 0 篇预告/);
assert.equal((home.match(/class="life-stop is-readable"/g) || []).length, 7);
assert.match(home, /href="\/life\/">查看完整时间线 →<\/a>/);
assert.match(home, /href="\/" aria-current="page">首页<\/a>/);
assert.match(home, /<a href="\/life\/">人生<\/a><a href="\/business\/">生意<\/a><a href="\/terms\/">索引<\/a>/);
assert.equal((home.match(/class="life-stop /g) || []).length, 7);
assert.doesNotMatch(home, /class="series-card[\s\S]{0,80}人生场景/);
const insurance = read('story/insurance-not-investment/index.html');
const insuranceStory = insurance.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '';
assert.doesNotMatch(insuranceStory, /life-path-nav/, 'life path stays outside the story body');
const lifeNavAt = insurance.indexOf('class="life-path-nav"');
const relatedAt = insurance.indexOf('继续读这个系列');
assert.ok(lifeNavAt > 0 && lifeNavAt < relatedAt, 'life path sits above 继续读这个系列');
assert.match(insurance, /aria-current="step">工作</);
assert.match(insurance, /上一阶段：<a href="\/story\/life-graduation-plan\/">《出师时最贵的不是钱袋》<\/a>/);
assert.match(insurance, /下一阶段：<a href="\/story\/life-marriage-house-car\/">《屋子和车子，都要从同一口井打水》<\/a>/);
assert.match(insurance, /href="\/life\/">查看完整时间线<\/a>/);
assert.match(insurance, /class="back-link" href="\/series\/family-protection\/">← 返回系列 · 家庭保障/);
assert.doesNotMatch(insurance, /返回系列 · 人生|breadcrumb[\s\S]{0,120}人生场景/);
assert.doesNotMatch(read('story/three-jars/index.html'), /class="life-path-nav"/);
const batch = {
  'earnings-yield-vs-yield': { title: '铺子还在赚钱，契纸为何不香了？', series: '市场与周期', seriesSlug: 'markets-cycles', terms: ['盈利收益率', '国债收益率', '简易股权风险溢价'], contexts: ['盈租', '官票票息', '两把尺子之间的距离'] },
  'inventory-and-liquidity': { title: '货还在，为什么卖也难、借也难？', series: '市场与周期', seriesSlug: 'markets-cycles', terms: ['市场流动性', '融资流动性', '流动性螺旋', '折扣率'], contexts: ['街上好不好出手', '账房肯不肯续借', '两根绳子越勒越紧', '按市价几成放贷'] },
  'unchanged-rate-tighter-path': { title: '墙上的告示没改，路上的风为何紧了？', series: '市场与周期', seriesSlug: 'markets-cycles', terms: ['政策利率', '政策路径', '会议纪要'], contexts: ['衙门口那块银根牌', '路线图上还要不要继续上坡', '事后贴到照壁上的整份话'] },
  'raised-offer-still-pops': { title: '官定价已经抬高，为何第一天还能再涨？', series: '市场与周期', seriesSlug: 'markets-cycles', terms: ['IPO抑价', '账面建档', '桌上留银', '询价区间'], contexts: ['官定价和转手后第一天收市价之间的距离', '牙行在后院打听谁愿意出多少，再把官定价写上招贴', '多出来的那一截，进了第一批拿到契的人的口袋', '招贴上原先只写的那个价码区间'] },
  'easier-bonds-tighter-street': { title: '官票好买了些，街上的钱为何仍紧？', series: '市场与周期', seriesSlug: 'markets-cycles', terms: ['金融条件', '信用利差', '金融条件指数'], contexts: ['老衡器那杆挂着五颗砝码的秤', '各家铺子凭信誉借钱要多付的加码', '把五颗砝码合成一个读数'] },
  'better-sales-thinner-margin': { title: '卖得更好，为什么下一季的利更薄？', series: '做生意', seriesSlug: 'running-a-business', terms: ['毛利率', '产品组合', '学习曲线', '口径'], contexts: ['每一匹布还剩多少利', '这一季卖出去的，换成了另一卷布', '新机刚开做，利先薄一截', '集市多开一天，要先把日子对齐'] },
  'one-silver-three-ledgers': { title: '同一串银子，为什么能把三本账都写满？', series: '做生意', seriesSlug: 'running-a-business', terms: ['厂商融资', '循环融资', '终局需求'], contexts: ['窑后院那扇写着「贷银」的小窗', '银子从后门出去，又从前门捧着货单回来', '谁在离开窑里那串银子之后，还肯为镜芯付钱'] },
  'dollar-tide-fed-gold': { title: '潮门一收，远货先瘦，金砖为何也不香了？', series: '市场与周期', seriesSlug: 'markets-cycles', terms: ['贴现', '政策路径', '实际利率', '美元潮汐', '黄金的机会成本'], contexts: ['远年的货单还没交货，今天的价钱先瘦了', '潮门后面的潮路还要不要继续升高', '官息扣掉面包涨价之后，还剩多少', '官银从各港退潮或回灌', '静库里那块不付租金的哑金'] },
};
for (const [slug, spec] of Object.entries(batch)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = spec.seriesSlug === 'running-a-business' ? business : read('series/markets-cycles/index.html');
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, /2026-11-22/, `${slug} date`);
  assert.match(page, /href="#story">故事/, slug);
  assert.match(page, /故事里对应/, slug);
  assert.doesNotMatch(page, /class="life-path-nav"/, `${slug} is not on the life timeline`);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) {
    assert.match(table, new RegExp(`<th scope="row">${term}</th>`), `${slug} term ${term}`);
    assert.match(index, new RegExp(`id="term-${term}"`), `${term} on the index`);
  }
  for (const context of spec.contexts) assert.match(table, new RegExp(`<td>${context}</td>`), `${slug} context`);
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), `${slug} linked from series`);
}
const htmlFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((ent) => {
  const full = path.join(dir, ent.name);
  return ent.isDirectory() ? htmlFiles(full) : full.endsWith('.html') ? [full] : [];
});
const lifeStories = {
  'life-child-dca-account': { title: '给孩子另备一壶走远路的水', series: '家庭保障', seriesSlug: 'family-protection', level: 'L1', terms: ['专户', '定投', '投资期限', '权属与用途约定'], contexts: ['从家里大锅旁边另拿开的那只水囊', '往水囊里细水常流地滴', '从摇篮走到大约十八岁', '袋口上写清谁看管、用在哪'] },
  'life-graduation-plan': { title: '出师时最贵的不是钱袋', series: '第一笔工资', seriesSlug: 'first-paycheck', level: 'L1', terms: ['人力资本', '生活方式通胀', '高息消费负债', '收支可见'], contexts: ['出师时那双还能做许多年活的手', '加薪后租金、聚餐和装备一起涨满', '「先花后还」的消费账', '奶奶先问的那本进出账'] },
  'life-marriage-house-car': { title: '屋子和车子，都要从同一口井打水', series: '买房与负债', seriesSlug: 'home-and-debt', level: 'L2', terms: ['刚性支出叠加', '折旧', '机会成本', '变现难度'], contexts: ['两只水桶同时在同一口井沿上打水', '马车越用越旧', '打进这一桶，井里就少了那一桶', '屋子不能像井水那样，说提就提走'] },
  'life-after-marriage-allocation': { title: '成亲之后，先画一张远近不同的地图', series: '家庭保障', seriesSlug: 'family-protection', level: 'L2', terms: ['家庭规划单位', '期限匹配', '风险承受力', '资金透明度'], contexts: ['把两本可以各过各的账，摊成一张地图', '近路、中途和远路分开放', '婚后重新量一次的那把尺', '地图要摊在桌上，不必强求只用一个钱袋'] },
  'life-retirement-legacy': { title: '停了添柴之后，炉火怎么稳着烧', series: '养老与传承', seriesSlug: 'retirement-legacy', level: 'L2', terms: ['积累期与提取期', '养老保障层次', '收益序列风险', '传承意愿'], contexts: ['从边烧边添，转到计划着烧自己这堆柴', '公家的饷、东家留下的一截，以及自己这堆柴', '头几个冬天又湿又冷，却仍按往常的份量抽柴', '炉边留下的那一截，是给谁的、怎么交代'] },
};
for (const [slug, spec] of Object.entries(lifeStories)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = slug === 'life-retirement-legacy' ? retirement : slug === 'life-graduation-plan' ? paycheckCounts : slug === 'life-marriage-house-car' ? read('series/home-and-debt/index.html') : protection;
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, /2026-11-22/, slug);
  assert.match(page, new RegExp(`level-${spec.level}`), slug);
  assert.match(page, /class="life-path-nav"/, slug);
  assert.match(life, new RegExp(`href="/story/${slug}/"`), `${slug} linked from the timeline`);
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), slug);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.match(table, new RegExp(`<th scope="row">${term}</th>`), `${slug} ${term}`);
  for (const context of spec.contexts) assert.match(table, new RegExp(`<td>${context}</td>`), `${slug} context`);
}
const child = read('story/life-child-dca-account/index.html');
assert.match(child, /aria-current="step">出生到 18 岁/);
assert.match(child, /aria-current="step">生孩子/);
assert.doesNotMatch(child, /上一阶段/);
assert.match(child, /下一阶段：<a href="\/story\/life-graduation-plan\/">《出师时最贵的不是钱袋》<\/a>/);
assert.match(read('series/home-and-debt/index.html'), /<a href="\/story\/life-marriage-house-car\/">屋子和车子，都要从同一口井打水<\/a>/);
assert.doesNotMatch(css, /--bg-canvas: #0A0C10[\s\S]{0,80}#12151B|#12151B|--bg-surface: #12151B|--bg-muted: #1A1E26|--border-subtle: #252A33/, 'scheme B surfaces stay');

const markets = read('series/markets-cycles/index.html');
assert.match(markets, /17 篇可读/);
assert.doesNotMatch(markets, /接下来 · 预告/);
assert.match(markets, /name="difficulty" value="L3"/);
assert.doesNotMatch(markets, /value="L3" disabled/);
assert.doesNotMatch(markets, /精读尚无可读正文/);
assert.match(read('story/dollar-tide-fed-gold/index.html'), /level-L3/);
assert.match(read('story/dollar-tide-fed-gold/index.html'), /不是定律|不构成任何投资建议/);

const overview = read('business/index.html');
assert.match(overview, /<h1>生意<\/h1>/);
assert.equal((overview.match(/<h1/g) || []).length, 1, 'business page has a single H1');
assert.doesNotMatch(overview, /<h1>生意篇<\/h1>/);
assert.match(overview, /href="\/business\/" aria-current="page">生意<\/a>/);
assert.match(overview, /框架导读 · 5 篇可读 · 0 篇预告/);
assert.doesNotMatch(overview, /data-filter-form|class="filter-panel"/);
assert.doesNotMatch(overview, /从这里读进去|经营知识框架导读/);
assert.match(overview, /老板最该盯的不是「利润」，是「现金、单位经济、周转」。/);
assert.match(overview, /id="four-questions"/);
assert.match(overview, /id="nine-metrics"/);
assert.match(overview, /id="three-statements"/);
assert.match(overview, /id="dashboard"/);
assert.match(overview, /id="stage-and-industry"/);
assert.match(overview, /id="six-mistakes"/);
assert.match(overview, /id="five-numbers"/);
assert.match(overview, /id="business-stories"/);
assert.match(overview, /经营活动现金流入 − 流出/);
assert.match(overview, /固定成本 ÷ 边际贡献率/);
assert.match(overview, /前五大客户营收 ÷ 总营收/);
assert.match(overview, /少于 6 个月/);
assert.match(overview, /超过 30% 警惕，超过 50% 危险/);
assert.match(overview, /13 周现金流预测/);
assert.match(overview, /初创公司把第 3 个换成<strong>现金跑道<\/strong>/);
assert.match(overview, /href="\/story\/profit-rich-cash-poor\/"/);
assert.match(overview, /href="\/story\/big-customer-nearly-failed\/"/);
assert.match(overview, /href="\/story\/high-margin-still-losing\/"/);
assert.match(overview, /href="\/story\/better-sales-thinner-margin\/"/);
assert.match(overview, /href="\/story\/one-silver-three-ledgers\/"/);
assert.equal((overview.match(/<table/g) || []).length, 5);
assert.match(overview, /data-cols="5"/);
assert.match(overview, /<span data-field>公式<\/span>/);
assert.doesNotMatch(overview, /class="life-timeline"|class="life-stop|class="filter-bar"/);
assert.ok(!fs.existsSync(path.join(out, 'story/business-path/index.html')), 'overview markdown is not a story');
const lifeAt = home.indexOf('id="life-path"');
const businessAt = home.indexOf('id="business-path"');
const tagsAt = home.indexOf('从知识域快速进入');
assert.ok(lifeAt > 0 && businessAt > lifeAt && tagsAt > businessAt, '按生意读 sits after the life path and before tag shortcuts');
assert.match(home, /<h2>按生意读<\/h2>/);
assert.match(home, /框架导读 · 5 篇可读 · 0 篇预告/);
assert.match(home, /<p class="business-lede">老板最该盯的不是「利润」，是「现金、单位经济、周转」。<\/p>/);
assert.match(home, /href="\/business\/">查看生意篇总览 →<\/a>/);
assert.doesNotMatch(home, /经营活动现金流入 − 流出/, 'home does not repeat the metrics table');
assert.doesNotMatch(home, /class="series-card[\s\S]{0,80}生意篇/);
for (const slug of ['markets-cycles', 'first-paycheck', 'home-and-debt', 'family-protection', 'investor-ideas', 'retirement-legacy']) {
  assert.doesNotMatch(read(`series/${slug}/index.html`), /生意篇/, `${slug} does not mention 生意篇`);
}
const profit = read('story/profit-rich-cash-poor/index.html');
assert.match(profit, /class="business-path-nav"/);
assert.match(profit, /本篇对着：利润 vs 现金流、应收\/存货/);
assert.doesNotMatch(profit, /上一篇/);
assert.match(profit, /下一篇：<a href="\/story\/big-customer-nearly-failed\/">《接了一个大客户，公司差点倒闭》<\/a>/);
assert.ok(profit.indexOf('class="business-path-nav"') < profit.indexOf('继续读这个系列'));
assert.doesNotMatch(profit.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '', /business-path-nav/);
assert.match(profit, /返回系列 · 做生意/);
const middle = read('story/big-customer-nearly-failed/index.html');
assert.match(middle, /本篇对着：客户集中度、垫资、CCC/);
assert.match(middle, /上一篇：<a href="\/story\/profit-rich-cash-poor\/">《利润 200 万，账上只有 20 万》<\/a>/);
assert.match(middle, /下一篇：<a href="\/story\/high-margin-still-losing\/">《毛利率 40%，为什么越卖越亏》<\/a>/);
const lastHook = read('story/high-margin-still-losing/index.html');
assert.match(lastHook, /本篇对着：固定成本、费用率、盈亏平衡/);
assert.match(lastHook, /上一篇：<a href="\/story\/big-customer-nearly-failed\/">《接了一个大客户，公司差点倒闭》<\/a>/);
assert.doesNotMatch(lastHook, /下一篇/);
for (const slug of ['better-sales-thinner-margin', 'one-silver-three-ledgers']) {
  const page = read(`story/${slug}/index.html`);
  assert.match(page, /生意路径 · 延伸阅读/);
  assert.match(page, /本篇也出现在生意总览里。/);
  assert.doesNotMatch(page, /上一篇|下一篇|本篇对着/);
  assert.match(page, /返回系列 · 做生意/);
  assert.ok(page.indexOf('class="business-path-nav"') < page.indexOf('继续读这个系列'));
}
assert.doesNotMatch(read('story/three-jars/index.html'), /class="business-path-nav"/);
assert.doesNotMatch(read('story/insurance-not-investment/index.html'), /class="business-path-nav"/);
const businessStories = {
  'profit-rich-cash-poor': { title: '利润 200 万，账上只有 20 万', terms: ['经营现金流净额', '应收账款', '存货', '利润表', '现金流量表'], contexts: ['银箱里真正进来、出去的那一笔', '柜上那一叠还没兑成银子的欠条', '后院坛罐里已经付过钱的漆和油', '写着「本年利润 200 万」的那本亮账', '跟亮账对不上的那只银箱'] },
  'big-customer-nearly-failed': { title: '接了一个大客户，公司差点倒闭', terms: ['客户集中度', '垫资', '现金转换周期'], contexts: ['长风船帮一家的单子，占了坊里大半本进账', '麻已买、布已织、帆已送，船帮的银子还在江上', '老瞿在粉板上写下的那道「九十加六十减三十」'] },
  'high-margin-still-losing': { title: '毛利率 40%，为什么越卖越亏', terms: ['固定成本', '费用率', '盈亏平衡点', '单位经济'], contexts: ['临河大铺的租契和一排新雇的帮手', '租、人手和招揽的灯火，占去了进账的一大截', '老裴算出的「每个月要卖到那条线，才不亏」', '一盒糕的账：卖价减去糕本身、招揽和伺候的成本'] },
};
for (const [slug, spec] of Object.entries(businessStories)) {
  const page = read(`story/${slug}/index.html`);
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, /返回系列 · 做生意/, slug);
  assert.match(page, /2026-11-23/, slug);
  assert.match(page, /level-L2/, slug);
  assert.match(page, /href="#story">故事/, slug);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.match(table, new RegExp(`<th scope="row">${term}</th>`), `${slug} ${term}`);
  for (const context of spec.contexts) assert.match(table, new RegExp(`<td>${context}</td>`), `${slug} context`);
  assert.match(index, new RegExp(`id="term-${spec.terms[0]}"`), spec.terms[0]);
}
assert.match(home, /<a href="\/terms\/">索引<\/a><a href="\/abnormal-bound\/">异动计算<\/a>/);
assert.match(home, /先读这一篇/);
assert.doesNotMatch(home, /href="\/story\/abnormal-bound\//);
assert.doesNotMatch(home, /series-card[\s\S]{0,120}异动边界/);
assert.doesNotMatch(read('series/markets-cycles/index.html'), /data-scene="abnormal-bound"/);
assert.ok(!fs.existsSync(path.join(out, 'story/abnormal-bound/index.html')));
assert.ok(!fs.existsSync(path.join(out, 'series/abnormal-bound/index.html')));
const tool = read('abnormal-bound/index.html');
assert.match(tool, /<title>异动边界 · 异动计算<\/title>/);
assert.match(tool, /href="\/abnormal-bound\/" aria-current="page">异动计算<\/a>/);
assert.match(tool, /id="abnormal-bound"/);
assert.match(tool, /class="ab-well"/);
assert.match(tool, /class="app-bar"/);
assert.match(tool, /class="site-footer"/);
assert.match(tool, /data-theme-toggle/);
assert.match(tool, /认定以交易所公布为准/);
assert.match(tool, /非实时/);
assert.doesNotMatch(tool, /偏界|昱动|翌动|阈动|YuDong|hqcoding/i);
assert.doesNotMatch(tool, /最新价|现价|实时价/);
const toolData = JSON.parse(tool.match(/id="ab-dataset">([\s\S]*?)<\/script>/)[1]);
const hans = toolData.snapshots['002412'];
assert.equal(toolData.kind, 'sample-derived');
assert.equal(toolData.notLiveOfficialFeed, true);
assert.equal(hans.rules[0].currentDisplay, '+34.01%');
assert.equal(hans.rules[0].statusLabel, '触发');
assert.equal(hans.count.text, '近 10 日已异动 4 次');
assert.equal(hans.count.label, '机械计数，非交易所公布次数');
assert.equal(hans.triggerPriceDisplay, '14.32 元');
assert.equal(hans.triggerPctDisplay, '+16.10%');
assert.equal(hans.space.horizons[0].triggerPriceDisplay, '14.32 元');
assert.equal(hans.space.horizons[0].flatDisplay, '+16.10%');
assert.equal(hans.space.horizons[1].triggerPriceDisplay, '14.46 元');
assert.equal(hans.space.horizons[1].flatDisplay, '+17.30%');
assert.equal(hans.space.assumption, '按未来指数不变估算');
assert.doesNotMatch(JSON.stringify(hans), /14\.26|14\.41|\+10\.06%|\+6\.12%|\+9\.66%/);
const toolCss = read('assets/abnormal-bound.css');
assert.match(toolCss, /#0E1218/);
assert.match(toolCss, /#7EB0E0/);
assert.doesNotMatch(toolCss, /#E2C58D|#0A0C10/);
assert.match(css, /#business-path/);
assert.match(css, /\.business-toc/);
assert.match(css, /\.business-lede/);
assert.match(css, /\.business-body/);
assert.match(css, /\.business-stories/);
assert.match(css, /\.business-path-nav/);
assert.doesNotMatch(css, /\.life-timeline,\s*\.business|\.business-path-nav,\s*\.life-path-nav/, 'business path does not reuse life timeline selectors');

const addedStories = {
  'rising-feels-safer': { title: '越涨越像该跟，越跌越像该等', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-03', lead: '契纸行的价牌连着往上跳了十几日', terms: ['反馈循环', '趋势追逐'], contexts: ['人群把价牌推高，价牌又把更多人招来', '价牌连着亮，就觉得该跟'] },
  'first-pay-and-the-empty-jar': { title: '明天再开始，往往会一直没有开始', series: '第一笔工资', seriesSlug: 'first-paycheck', date: '2026-12-03', lead: '小周领到进城后的第一笔工钱', terms: ['先支付自己', '承诺装置'], contexts: ['发薪那天先挪走那一小笔', '让它不再经过每天的临时决定'] },
  'buying-when-houses-are-dearest': { title: '月钱看起来不重时，屋价往往已经不轻', series: '买房与负债', seriesSlug: 'home-and-debt', date: '2026-12-03', lead: '屋契行的价牌已经比前几年贵了一截', terms: ['月供负担错觉', '顺周期信贷'], contexts: ['每月要交的这笔，并不比去年听起来更沉', '借粮的租金低了，门槛也松一点'] },
  'insurance-feels-wasteful-until-late': { title: '没出事时嫌浪费，出事了又嫌买晚了', series: '家庭保障', seriesSlug: 'family-protection', date: '2026-12-03', lead: '镇上的公仓有一份「大灾契约」', terms: ['尾部风险', '需求期匹配'], contexts: ['一旦发生、会把一户打翻的那类灾', '需要被托住的那些年，和愿意交银子的那些年，对得上吗'] },
  'after-renting-the-big-shop': { title: '租下大铺之后', series: '做生意', seriesSlug: 'running-a-business', date: '2026-12-04', lead: '入冬后，河镇南街的布行「恒记」连着两年都卖得顺', terms: ['贡献边际', '经营杠杆'], contexts: ['每卖出一匹布，去掉布料和按匹工钱后留下的「贴补」', '大铺把旺季和淡季都拉得更猛'] },
};
for (const [slug, spec] of Object.entries(addedStories)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = read(`series/${spec.seriesSlug}/index.html`);
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, new RegExp(spec.date), slug);
  assert.match(page, /level-L2/, slug);
  assert.match(page, /href="#story">故事/, slug);
  const storySection = page.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '';
  assert.ok(storySection.includes(spec.lead), `${slug} keeps the fable`);
  assert.ok(storySection.includes('知识拆解'), `${slug} keeps the explanation`);
  assert.ok(storySection.includes('非投资建议'), `${slug} keeps the closing note in the body`);
  assert.doesNotMatch(page, /<section id="example"/, `${slug} explanation stays in the story body`);
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), slug);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.ok(table.includes(`<th scope="row">${term}</th>`), `${slug} ${term}`);
  for (const context of spec.contexts) assert.ok(table.includes(`<td>${context}</td>`), `${slug} context`);
}
assert.match(read('series/home-and-debt/index.html'), /7 篇可读/);
assert.doesNotMatch(read('series/home-and-debt/index.html'), /接下来 · 预告/);
assert.match(read('series/running-a-business/index.html'), /<a href="\/story\/high-margin-still-losing\/">毛利率 40%，为什么越卖越亏<\/a>/);
assert.doesNotMatch(home, /<h2>越涨越像该跟，越跌越像该等<\/h2>/);
assert.doesNotMatch(home, /先遇上荒年|行情先生来敲门|仓库换了地址|银箱比账本先见底|未定/);

const week = {
  'the-barn-is-still-full': { title: '谷仓还满的时候', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-07', level: 'L2', lead: '河镇看年成，不靠一句「今年好不好」', terms: ['领先指标', '同步指标', '滞后指标', '长而不定时滞', '证实偏差'], contexts: ['订舱和上游的水，走在年成前面', '石磨今天转得勤不勤', '冬末清点的谷仓和事后收上来的税银'] },
  'ten-on-the-sign': { title: '牌上写着十两，袋里只有七两多', series: '第一笔工资', seriesSlug: 'first-paycheck', date: '2026-12-08', level: 'L1', lead: '河镇的学徒阿禾，终于领到出师后的第一笔工钱', terms: ['应发工资', '实发工资', '代扣代缴', '锚定效应'], contexts: ['牌上写的是十两', '实发：七两四钱'] },
  'fixed-vs-floating': { title: '两张屋契，两种天气', series: '买房与负债', seriesSlug: 'home-and-debt', date: '2026-12-09', level: 'L2', lead: '河镇的粮行门口，并排贴着两种屋契', terms: ['固定利率', '浮动利率', '利率风险', '提前还款选择权', '确定性效应'], contexts: ['往后许多年，每月要交的数写死在纸上', '每过一季，账房会按当时街上借粮的价钱，把月钱重新算一遍'] },
  'same-day-claims': { title: '这口仓怕的，是大家同一天来领', series: '家庭保障', seriesSlug: 'family-protection', date: '2026-12-10', level: 'L2', lead: '河镇东头有一口公仓，叫「共济仓」', terms: ['风险池', '大数法则', '个体风险', '再保险', '小数定律'], contexts: ['各家按年往里交一小袋粮', '每一户交得薄，合起来却够补那几户厚的窟窿'] },
  'two-lines-of-surplus': { title: '两行盈余，哪一行才算平常', series: '财报与真相', seriesSlug: 'earnings-truth', date: '2026-12-11', level: 'L2', lead: '腊月，河镇纸坊「听雨轩」把年册送到东家桌上', terms: ['非GAAP调整后利润', '扣非净利润', '股份支付', '框架效应'], contexts: ['右边一行，旁边注着三个小字：调整后', '不要把「调整后」和「扣非」当成同一个词'] },
  'the-deed-did-not-change': { title: '契上的数目没有变，袋里的米却少了', series: '养老与传承', seriesSlug: 'retirement-legacy', date: '2026-12-12', level: 'L2', lead: '河镇的养老仓，有一条沿用多年的规矩', terms: ['购买力风险', '名义金额', '实际购买力', '队列效应与时期效应'], contexts: ['仓里没有少给，购买力却可能已经少了', '契上记的，是银子的数目'] },
  'bogle-costs-and-index': { title: '翻草垛的人，和收下整垛草的人', series: '名人投资理念', seriesSlug: 'investor-ideas', date: '2026-12-13', level: 'L1', lead: '河镇的谷场上，堆着上百座草垛', terms: ['成本至关重要假说', '主动管理的算术', '买下整座草垛', '幸存者偏差'], contexts: ['扣掉这些钱之后，翻垛的人拿到手的，要比把整座谷场按原来的样子收下的人少一截', '有人挑走了好垛，就有人接住了差垛'], fable: true },
};
for (const [slug, spec] of Object.entries(week)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = read(`series/${spec.seriesSlug}/index.html`);
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, new RegExp(spec.date), slug);
  assert.match(page, new RegExp(`level-${spec.level}`), slug);
  assert.match(page, /href="#story">故事/, `${slug} stays a fable`);
  assert.doesNotMatch(page, /href="#story">理念/, `${slug} was not rewritten as a brief`);
  assert.doesNotMatch(page, /replaces_planned|format_note|replaces_planned_title/, `${slug} intake fields are not page fields`);
  const storySection = page.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '';
  assert.ok(storySection.includes(spec.lead), `${slug} keeps the fable`);
  assert.ok(storySection.includes('知识拆解'), `${slug} keeps the explanation`);
  assert.ok(storySection.includes('非投资建议'), `${slug} keeps the closing note`);
  assert.doesNotMatch(storySection, /\*\*/, `${slug} bold markers render`);
  assert.doesNotMatch(page, /<section id="example"/, `${slug} explanation stays in the story body`);
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), slug);
  assert.doesNotMatch(seriesPage, new RegExp(`<span>${spec.title}</span>`), `${slug} is not a preview card`);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.ok(table.includes(`<th scope="row">${term}</th>`), `${slug} ${term}`);
  for (const context of spec.contexts) assert.ok(table.includes(`<td>${context}</td>`), `${slug} context`);
}
assert.match(read('story/two-lines-of-surplus/index.html'), /此前《仓库换了地址》讲的是渠道填货，货从自家仓搬到别人的仓，出货可以先好看。/);
assert.doesNotMatch(read('series/home-and-debt/index.html'), /固定与浮动的天气赌局/);
assert.match(read('series/home-and-debt/index.html'), /<a href="\/story\/duration-mismatch\/">短债长投的裂痕<\/a>/);
assert.doesNotMatch(ideas, /约翰·博格：成本、指数，与不要找英雄/);
assert.match(ideas, /<a href="\/story\/bogle-costs-and-index\/">翻草垛的人，和收下整垛草的人<\/a>/);
assert.match(read('story/bogle-costs-and-index/index.html'), /<h2><span class="section-number">01<\/span>故事<\/h2>/);
assert.doesNotMatch(read('story/bogle-costs-and-index/index.html'), /<h2><span class="section-number">01<\/span>理念<\/h2>/);
for (const title of ['银箱比账本先见底', '仓库换了地址', '先遇上荒年', '行情先生来敲门']) {
  assert.equal((htmlFiles(out).filter((file) => fs.readFileSync(file, 'utf8').includes(`<h1>${title}</h1>`)).length), 0, `${title} was not published`);
}
assert.doesNotMatch(home, /12-14|12-20|下周/);

const week1220 = {
  'appetite-unchanged-mill-stopped': { title: '饭量没变，碾坊却停了半个月', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-14', level: 'L2', lead: '河镇的米，要经过好几双手', terms: ['库存周期', '牛鞭效应', '外推预期'], contexts: ['米铺先卖仓里的米，碾坊停了半个月', '越往上游，看到的起伏就越大'] },
  'raise-taxed-on-the-whole-bag': { title: '加了一截工钱，整袋银子都会被加税吗', series: '第一笔工资', seriesSlug: 'first-paycheck', date: '2026-12-15', level: 'L1', lead: '河镇的税，是一级一级往上收的', terms: ['累进税率', '边际税率', '平均税率'], contexts: ['一级一级往上收', '再多一元落在哪一段'] },
  'same-rain-different-depth': { title: '同一场雨，两家屋檐下的水不一样深', series: '买房与负债', seriesSlug: 'home-and-debt', date: '2026-12-16', level: 'L2', lead: '河湾边上两户人家，同一年各买了一间差不多的屋子', terms: ['贷款价值比', '负资产', '等额本息'], contexts: ['阿满初始七成，阿省初始九成', '屋子只值八十两，比欠款还少五两左右'] },
  'same-price-who-comes-first': { title: '同一个价钱，先来的是谁', series: '家庭保障', seriesSlug: 'family-protection', date: '2026-12-17', level: 'L2', lead: '河镇的药铺后面，新立了一口「平安匣」', terms: ['逆向选择', '道德风险', '信息不对称'], contexts: ['身子弱的人先来了，身子壮的人走开了', '入匣之后，闩门便松了'] },
  'new-customers-thinner-cashbox': { title: '鲜奶坊的新客账：越卖越火，钱箱为何越来越薄', series: '做生意', seriesSlug: 'running-a-business', date: '2026-12-18', level: 'L2', lead: '城南有家「青溪鲜奶坊」', terms: ['单位经济学', '获客成本', '客户生命周期价值'], contexts: ['把订户花名册按哪个月进来的拆开算', '拉来一户新客，前前后后要垫出去八十文'] },
  'ten-year-cart-books': { title: '车马行的十年账：现银分文未多，利润凭空涨三成', series: '财报与真相', seriesSlug: 'earnings-truth', date: '2026-12-18', level: 'L2', lead: '城东有两家相邻的运货车马行', terms: ['费用化与资本化', '折旧年限', '自由现金流'], contexts: ['修车钱记成新添的长期资产，摊到往后十年', '五年折旧改成十年'] },
  'tea-hill-not-retitled': { title: '茶山留给孙子，名义却不急着过户', series: '养老与传承', seriesSlug: 'retirement-legacy', date: '2026-12-19', level: 'L2', lead: '梅岭的沈老东家年纪大了', terms: ['信托', '资产隔离', '信义义务'], contexts: ['立了一份守山契', '管山人不能拿茶山抵自己的债'] },
  'chart-of-known-reefs': { title: '老船长的海图，只画自己摸清的暗礁', series: '名人投资理念', seriesSlug: 'investor-ideas', date: '2026-12-20', level: 'L1', lead: '东海口有两位跑船的船长', terms: ['能力圈', '逆向思考', '盈亏不对称'], contexts: ['只在闽浙沿岸三百里水路来回穿梭', '先想哪几种情况会让我翻船'], fable: true },
};
for (const [slug, spec] of Object.entries(week1220)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = read(`series/${spec.seriesSlug}/index.html`);
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, new RegExp(spec.date), slug);
  assert.match(page, new RegExp(`level-${spec.level}`), slug);
  assert.match(page, /href="#story">故事/, `${slug} stays a fable`);
  assert.doesNotMatch(page, /href="#story">理念/, `${slug} was not rewritten as a brief`);
  assert.doesNotMatch(page, /replaces_planned|format_note|replaces_planned_title/, `${slug} intake fields are not page fields`);
  const storySection = page.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '';
  assert.ok(storySection.includes(spec.lead), `${slug} keeps the fable`);
  assert.ok(storySection.includes('知识拆解'), `${slug} keeps the explanation`);
  assert.ok(storySection.includes('非投资建议'), `${slug} keeps the closing note`);
  assert.doesNotMatch(storySection, /\*\*/, `${slug} bold markers render`);
  assert.doesNotMatch(page, /<section id="example"/, `${slug} explanation stays in the story body`);
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), slug);
  assert.doesNotMatch(seriesPage, new RegExp(`<span>${spec.title}</span>`), `${slug} is not a preview card`);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.ok(table.includes(`<th scope="row">${term}</th>`), `${slug} ${term}`);
  for (const context of spec.contexts) assert.ok(table.includes(`<td>${context}</td>`), `${slug} context`);
}
assert.match(read('series/markets-cycles/index.html'), /<a href="\/story\/juglar-vs-kitchin\/">库存的浪花与设备的潮<\/a>/);
assert.match(read('series/retirement-legacy/index.html'), /<a href="\/story\/legacy-structure-not-a-pile\/">留下的不是一堆柴，是一张怎么分的图<\/a>/);
assert.match(ideas, /<a href="\/story\/chart-of-known-reefs\/">老船长的海图，只画自己摸清的暗礁<\/a>/);
assert.match(read('story/chart-of-known-reefs/index.html'), /<h2><span class="section-number">01<\/span>故事<\/h2>/);
assert.doesNotMatch(read('story/chart-of-known-reefs/index.html'), /<h2><span class="section-number">01<\/span>理念<\/h2>/);
const publishedBatch = {
  'ledger-hears-no-coins': { title: '账房听不见的叮当声', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-20', level: 'L2', brief: false, lead: '运河边有家「青瓷窑」', terms: ['市值', '一级市场与二级市场'], contexts: ['牌坊外喊到两百两，账房铜箱里仍是那五十两', '戏台外头换戏票，银子在看客手里转，不进戏班的钱箱'] },
  'tide-goes-out': { title: '退潮才看见谁没穿泳裤', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-20', level: 'L2', brief: false, lead: '海湾边有三家采珠行', terms: ['杠杆放大', '流动性收缩'], contexts: ['顺潮时借船叠帆跑得最快，退潮时先搁浅的也是吃水最深的那条船', '钱庄不再随手续借，市集上想卖货的人多、肯接手的人少'] },
  'shelf-vs-hotpot': { title: '超市货架与自助火锅', series: '第一笔工资', seriesSlug: 'first-paycheck', date: '2026-12-20', level: 'L1', brief: false, lead: '刚领到半年结余的阿明和阿亮', terms: ['主动投资与被动投资', '指数基金'], contexts: ['自己逐样挑贵价食材下锅，还是照着整张菜单按比例配齐', '照着全镇大铺子的招牌清单，按规模大小各装一点进同一个篮子'] },
  'duration-mismatch': { title: '短债长投的裂痕', series: '买房与负债', seriesSlug: 'home-and-debt', date: '2026-12-20', level: 'L2', brief: false, lead: '岭南山脚下，果农老梁看中一片荒坡', terms: ['期限错配', '流动性风险'], contexts: ['拿三个月到期的短借银子，去种五年才挂果的橘林', '山上果树长势喜人，可债主今天就要现银，树砍了也换不回原价'] },
  'juglar-vs-kitchin': { title: '库存的浪花与设备的潮', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-20', level: 'L2', brief: false, lead: '运河码头边有一片织布坊', terms: ['基钦周期', '朱格拉周期'], contexts: ['布庄每隔三四年就演一回「抢着囤布—积压甩卖—仓空抢货」', '染坊里的大铁织机一用就是八九年，换新那两年全镇铁匠铺忙得脚不沾地'] },
  'debt-supercycle-sketch': { title: '债台与水位线', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-20', level: 'L3', brief: false, lead: '丰水镇修了一座大蓄水池', terms: ['长债务周期', '债务-通缩螺旋'], contexts: ['每逢旱年就往河道里多筑一尺坝、多蓄一尺水，几十年下来水位线早已高过堤岸', '卖粮还债压垮了粮价，粮价越低，欠的银子按斤两算反而越沉'] },
  'sun-yuchen-value-and-narrative': { title: '孙宇晨：自称的价值投资，与叙事和代币', series: '名人投资理念', seriesSlug: 'investor-ideas', date: '2026-12-20', level: 'L2', brief: true, lead: '波场（TRON）创始人孙宇晨', terms: ['叙事驱动定价', '安全边际'], contexts: ['公开讨论中常把「科技叙事」与「基本面」并列提出', '与经典价值投资对照时最核心的分水岭'] },
  'fisher-scuttlebutt-growth': { title: '菲利普·费雪：闲聊调研与成长股的十五项要点', series: '名人投资理念', seriesSlug: 'investor-ideas', date: '2026-12-20', level: 'L2', brief: true, lead: '如果说本杰明·格雷厄姆是「定量价值投资」的奠基人', terms: ['闲聊调研', '成长股十五项要点'], contexts: ['原文为 scuttlebutt，源自水手围在船上饮水桶旁交换消息的俚语', '用来区分「真正能复利长大的好公司」和「一时热闹的概念股」的清单'] },
  'receivables-aging-and-notes': { title: '货已送出，欠条却越拖越长', series: '做生意', seriesSlug: 'running-a-business', date: '2026-12-20', level: 'L2', brief: false, lead: '运河边的「永昌木材行」换了新东家阿彪', terms: ['应收账款账龄', '应收增速与收入增速背离'], contexts: ['账本里新欠的条子占一半，拖了一年两年的旧欠条正越堆越高', '今年布只多卖了两成，外面欠着的货款却多出六成'] },
  'compounding-quiet-years': { title: '雪球最怕的不是坡短，是总被拍散', series: '养老与传承', seriesSlug: 'retirement-legacy', date: '2026-12-20', level: 'L1', brief: false, lead: '冬至刚过，北坡积了厚厚一层新雪', terms: ['复利', '72 法则'], contexts: ['滚到头十年只像个饭团，滚到后十年一圈就能粘上厚厚一层新雪', '七十二除以年化几分利，大致就是滚大一倍要走的年头'] },
  'legacy-structure-not-a-pile': { title: '留下的不是一堆柴，是一张怎么分的图', series: '养老与传承', seriesSlug: 'retirement-legacy', date: '2026-12-20', level: 'L2', brief: false, lead: '青山脚下，木匠陈老汉忙活了一辈子', terms: ['传承规划四问', '用途与时间分层'], contexts: ['先画清哪捆柴烧哪座灶、哪天点、谁掌勺，再谈把钥匙交给谁', '过冬的引火柴、开春修屋的梁木、留给小孙子的茶树，不能捆在同一根绳上'] },
  'ex-dividend-price-drop': { title: '分红那天，股价为何先矮了一截', series: '市场与周期', seriesSlug: 'markets-cycles', date: '2026-12-20', level: 'L1', brief: false, lead: '米市街有家「丰年米行」', terms: ['除息日与股权登记日', '除息参考价'], contexts: ['登记日收盘前买下的人有份分红，第二天开盘参考价先扣掉每股红利', '二十文一股，每股分半文，第二天参考价先定在十九文半'] },
  'minimum-payment-revolving-interest': { title: '每月只还最低那一笔，欠账为何越滚越长', series: '第一笔工资', seriesSlug: 'first-paycheck', date: '2026-12-20', level: 'L1', brief: false, lead: '阿宁刚工作不久，办了一张可以先记账、后付钱的「月结卡」', terms: ['免息还款期', '最低还款额'], contexts: ['到期日前把账一次结清，这段日子就不收利钱', '账单写着「最少先还一成」，还了就不算赖账，可利钱照算'] },
  'loan-term-monthly-payment': { title: '同样的月钱，借的年头不一样', series: '买房与负债', seriesSlug: 'home-and-debt', date: '2026-12-20', level: 'L2', brief: false, lead: '镇上两兄弟阿长和阿短', terms: ['贷款期限', '等额本息月供'], contexts: ['同样借一百万两，一家分二十年还，一家分三十年还', '每月交的数一样，前期多是利息，后期多是本金'] },
  'beneficiary-who-receives-claim': { title: '理赔那天，钱交到谁手里', series: '家庭保障', seriesSlug: 'family-protection', date: '2026-12-20', level: 'L1', brief: false, lead: '河西的周木匠年轻时', terms: ['受益人', '保险金作为遗产'], contexts: ['契上写明「身后这笔钱交给谁」的那一栏', '契上那一栏空着或写得含糊，钱就回到按家产分的老规矩里'] },
  'pricing-power-without-cutting': { title: '别人都在降价，他为何还能不降', series: '做生意', seriesSlug: 'running-a-business', date: '2026-12-20', level: 'L2', brief: false, lead: '酱园街上原本有五家酱坊', terms: ['定价权', '差异化'], contexts: ['满街都在打折，他的价钱没动，老主顾照样上门', '他家的酱香别处调不出来，客人认的是这一口'] },
  'goodwill-on-the-books': { title: '买铺子多付的那笔钱，挂在账上叫什么', series: '财报与真相', seriesSlug: 'earnings-truth', date: '2026-12-20', level: 'L2', brief: false, lead: '南市的「合兴布庄」看中了隔壁一条街上的「瑞丰染坊」', terms: ['商誉', '可辨认净资产公允价值'], contexts: ['铺子的房子、存货、欠账一一估了价，多付出去的那三百两，单独挂在账上', '把铺子里能点清、能估价的东西加起来，再减去欠着的账'] },
  'annuity-longevity-risk': { title: '按月领到走不动那天的那张契', series: '养老与传承', seriesSlug: 'retirement-legacy', date: '2026-12-20', level: 'L2', brief: false, lead: '谷口镇上，几位老人都在盘算晚年的柴米', terms: ['长寿风险', '终身年金'], contexts: ['柴按八十年备好，人却活到九十五，最后几年炉子没柴添', '交进一笔钱，往后只要人还在，每月按契领一份'] },
  'howard-marks-risk-not-volatility': { title: '霍华德·马克斯：风险不是上下晃，是亏掉本金', series: '名人投资理念', seriesSlug: 'investor-ideas', date: '2026-12-20', level: 'L2', brief: true, lead: '霍华德·马克斯（Howard Marks）是橡树资本', terms: ['波动率', '永久损失'], contexts: ['价格一会儿高一会儿低，并不自动等于本金回不来', '跌下去还能回来，和再也回不来，不是一回事'] },
};
for (const [slug, spec] of Object.entries(publishedBatch)) {
  const page = read(`story/${slug}/index.html`);
  const seriesPage = read(`series/${spec.seriesSlug}/index.html`);
  assert.match(page, new RegExp(`<h1>${spec.title}</h1>`), slug);
  assert.match(page, new RegExp(`返回系列 · ${spec.series}`), slug);
  assert.match(page, new RegExp(spec.date), slug);
  assert.match(page, new RegExp(`level-${spec.level}`), slug);
  assert.match(page, spec.brief ? /href="#story">理念/ : /href="#story">故事/, slug);
  assert.match(page, spec.brief ? /文中对应/ : /故事里对应/, slug);
  assert.doesNotMatch(page, /replaces_planned|format_note|replaces_planned_title/, `${slug} intake fields are not page fields`);
  const storySection = page.match(/id="story"[\s\S]*?(?=<section id="terms")/)?.[0] || '';
  assert.ok(storySection.includes(spec.lead), `${slug} keeps the source opening`);
  assert.ok(page.includes('非投资建议'), `${slug} keeps the closing note`);
  if (!spec.brief) {
    assert.ok(storySection.includes('知识拆解'), `${slug} keeps the explanation`);
    assert.ok(storySection.includes('非投资建议'), `${slug} keeps the closing note in the story body`);
    assert.doesNotMatch(page, /<section id="example"/, `${slug} explanation stays in the story body`);
  } else {
    assert.match(page, /<section id="example"/, `${slug} brief keeps 实例`);
    assert.match(page, /<section id="takeaways"/, `${slug} brief keeps 带走这几句`);
  }
  assert.match(seriesPage, new RegExp(`<a href="/story/${slug}/">${spec.title}</a>`), `${slug} linked from series`);
  assert.doesNotMatch(seriesPage, new RegExp(`<span>${spec.title}</span>`), `${slug} is not a preview card`);
  const table = page.match(/class="term-table"[\s\S]*?<\/table>/)?.[0] || '';
  for (const term of spec.terms) assert.ok(table.includes(`<th scope="row">${term}</th>`), `${slug} ${term}`);
  for (const context of spec.contexts) assert.ok(table.includes(`<td>${context}</td>`), `${slug} context`);
}
assert.doesNotMatch(home, /preview-badge|大纲预告 · 正文待供稿/);
assert.doesNotMatch(home, /先遇上荒年|行情先生来敲门|仓库换了地址|银箱比账本先见底|未定/);

console.log('P0 smoke tests: PASS — 8 scenes, 68 readable, 0 previews, 249 terms; life timeline 7/6/0; business path 5/0.');
