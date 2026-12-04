(() => {
  'use strict';

  const productNode = document.getElementById('ab-product-json');
  const datasetNode = document.getElementById('ab-dataset');
  const stage = document.getElementById('ab-stage');
  const well = document.getElementById('abnormal-bound');
  const form = document.getElementById('ab-search');
  const input = document.getElementById('ab-q');
  const clearBtn = document.getElementById('ab-clear');
  const suggest = document.getElementById('ab-suggest');
  const fieldError = document.getElementById('ab-field-error');
  if (!productNode || !datasetNode || !stage || !well || !form || !input) return;

  const product = JSON.parse(productNode.textContent);
  const dataset = JSON.parse(datasetNode.textContent);
  const universe = Array.isArray(dataset.universe) ? dataset.universe : [];
  const byCode = new Map(universe.map((item) => [item.code, item]));
  let suggestItems = [];
  let activeIndex = -1;
  let debounceTimer = 0;
  let requestSerial = 0;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value == null || value === false) return;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value);
    });
    (children || []).forEach((child) => {
      if (child == null) return;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    });
    return node;
  }

  function chipClass(tone) {
    if (tone === 'warning') return 'ab-chip ab-chip-warning';
    if (tone === 'danger' || tone === 'triggered') return 'ab-chip ab-chip-danger';
    if (tone === 'safe') return 'ab-chip ab-chip-safe';
    return 'ab-chip ab-chip-neutral';
  }

  function setTitle(text) {
    document.title = text;
  }

  function resultTitle(name, code) {
    return String(product.resultDocumentTitle || '{name} {code} · 异动边界')
      .replace('{name}', name)
      .replace('{code}', code);
  }

  function setMastMode(showResult) {
    const title = document.getElementById('ab-mast-title');
    const link = document.getElementById('ab-product');
    if (!title || !link) return;
    const want = showResult ? 'P' : 'H1';
    if (title.tagName === want) return;
    const next = document.createElement(showResult ? 'p' : 'h1');
    next.className = 'ab-mast-title';
    next.id = 'ab-mast-title';
    title.replaceWith(next);
    next.append(link);
  }

  function writeCode(code) {
    const clean = well.dataset.cleanHref || location.pathname;
    const desired = code ? `${clean}?code=${code}` : clean;
    if (location.pathname + location.search === desired) return;
    history.replaceState(null, '', desired);
  }

  function isLegalCode(raw) {
    return /^\d{1,6}$/.test(String(raw || '').trim());
  }

  function canonicalCode(raw) {
    return String(raw || '').trim().padStart(6, '0');
  }

  function readRecent() {
    try {
      const parsed = JSON.parse(localStorage.getItem(product.recentKey) || '[]');
      return Array.isArray(parsed) ? parsed.slice(0, product.recentLimit || 8) : [];
    } catch (_) {
      return [];
    }
  }

  function pushRecent(entry) {
    const next = [
      { code: entry.code, name: entry.name, boardLabel: entry.boardLabel },
      ...readRecent().filter((item) => item.code !== entry.code),
    ].slice(0, product.recentLimit || 8);
    try { localStorage.setItem(product.recentKey, JSON.stringify(next)); } catch (_) {}
  }

  function clearRecent() {
    try { localStorage.removeItem(product.recentKey); } catch (_) {}
  }

  function setFieldError(message) {
    if (!fieldError) return;
    fieldError.hidden = !message;
    fieldError.textContent = message || '';
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function syncClear() {
    clearBtn.hidden = input.value.length === 0;
  }

  function closeSuggest() {
    suggest.hidden = true;
    suggest.replaceChildren();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activeIndex = -1;
    suggestItems = [];
  }

  function paintActive() {
    [...suggest.querySelectorAll('button')].forEach((button, index) => {
      const on = index === activeIndex;
      button.classList.toggle('is-active', on);
      if (on) {
        button.id = button.id || `ab-opt-${index}`;
        input.setAttribute('aria-activedescendant', button.id);
        button.scrollIntoView({ block: 'nearest' });
      }
    });
    if (activeIndex < 0) input.removeAttribute('aria-activedescendant');
  }

  function openSuggest(items, emptyNote, history) {
    suggest.replaceChildren();
    suggestItems = items;
    activeIndex = -1;
    if (!items.length) {
      suggest.append(el('li', { class: 'ab-suggest-empty', text: emptyNote || '无建议，回车将按原文查询' }));
    } else {
      items.forEach((item, index) => {
        const button = el('button', { type: 'button', role: 'option', id: `ab-opt-${index}` });
        button.append(el('span', { text: item.name }));
        button.append(el('span', { class: 'ab-code', text: item.code }));
        button.append(el('span', { class: 'ab-chip ab-chip-neutral', text: item.boardLabel || '' }));
        if (item.st) button.append(el('span', { class: 'ab-chip ab-chip-warning', text: 'ST' }));
        if (history) button.append(el('span', { class: 'ab-chip ab-chip-neutral', text: '历史' }));
        button.addEventListener('mousedown', (event) => event.preventDefault());
        button.addEventListener('click', () => choose(item));
        suggest.append(el('li', { role: 'presentation' }, [button]));
      });
    }
    suggest.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function moveActive(step) {
    if (suggest.hidden || !suggestItems.length) return;
    const count = suggestItems.length;
    activeIndex = activeIndex < 0 ? (step > 0 ? 0 : count - 1) : (activeIndex + step + count) % count;
    paintActive();
  }

  function matches(query) {
    const text = query.trim();
    if (!text) return [];
    const digits = /^\d+$/.test(text) ? text : '';
    return universe.filter((item) => {
      if (digits && (item.code.startsWith(digits) || item.code.includes(digits))) return true;
      if (digits && item.code === canonicalCode(digits)) return true;
      return item.name.includes(text);
    }).slice(0, 8);
  }

  function scheduleSuggest() {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      const text = input.value.trim();
      if (!text) {
        const recent = readRecent();
        if (document.activeElement === input && recent.length) openSuggest(recent, '', true);
        else closeSuggest();
        return;
      }
      const found = matches(text);
      openSuggest(found, '无建议，回车将按原文查询', false);
    }, 250);
  }

  function choose(item) {
    input.value = item.name;
    syncClear();
    closeSuggest();
    setFieldError('');
    runQuery(item.code);
  }

  function renderEmpty(notice) {
    setMastMode(false);
    setTitle(product.emptyDocumentTitle);
    stage.removeAttribute('aria-busy');
    const section = el('section', { class: 'ab-empty' });
    if (notice) section.append(el('p', { class: 'ab-note', text: notice }));
    (product.emptyLines || []).forEach((line) => section.append(el('p', { text: line })));
    const recent = readRecent();
    if (recent.length) {
      const row = el('div', { class: 'ab-recent' });
      row.append(el('span', { class: 'ab-recent-label', text: '最近查询' }));
      recent.forEach((item) => {
        const button = el('button', {
          type: 'button',
          class: 'ab-chip-btn',
          text: `${item.name} ${item.code}`,
        });
        button.addEventListener('click', () => choose(item));
        row.append(button);
      });
      const wipe = el('button', { type: 'button', class: 'ab-text-btn', text: '清空最近查询' });
      wipe.addEventListener('click', () => {
        clearRecent();
        renderEmpty(notice && notice !== '链接中的代码无效。' ? notice : null);
      });
      row.append(wipe);
      section.append(row);
    }
    stage.replaceChildren(section);
  }

  function renderLoading(entry) {
    setMastMode(true);
    stage.setAttribute('aria-busy', 'true');
    const panel = el('div', { class: 'ab-panel' });
    if (entry) panel.append(el('p', { text: `${entry.name} ${entry.code}` }));
    panel.append(el('p', { text: '正在按前一交易日收盘计算…' }));
    panel.append(el('div', { class: 'ab-skel lg' }));
    panel.append(el('div', { class: 'ab-skel' }));
    panel.append(el('div', { class: 'ab-skel' }));
    stage.replaceChildren(panel);
  }

  function renderNoResult(raw) {
    setMastMode(false);
    setTitle(product.emptyDocumentTitle);
    stage.removeAttribute('aria-busy');
    const panel = el('div', { class: 'ab-panel' });
    panel.append(el('h2', { text: '未找到' }));
    panel.append(el('p', { text: dataset.noResult || '未找到该证券。' }));
    if (raw) panel.append(el('p', { text: `查询：${raw}` }));
    const button = el('button', { type: 'button', class: 'ab-submit', text: '清除' });
    button.addEventListener('click', () => {
      input.value = '';
      syncClear();
      writeCode('');
      renderEmpty(null);
      input.focus();
    });
    panel.append(button);
    stage.replaceChildren(panel);
  }

  function renderIneligible(entry, reason) {
    setMastMode(true);
    setTitle(resultTitle(entry.name, entry.code));
    stage.removeAttribute('aria-busy');
    const panel = el('div', { class: 'ab-panel' });
    const head = el('div', { class: 'ab-identity' });
    const title = el('h1', { text: entry.name });
    title.append(el('span', { class: 'ab-code', text: entry.code }));
    head.append(title);
    head.append(el('span', { class: 'ab-chip ab-chip-neutral', text: entry.boardLabel || '' }));
    panel.append(head);
    panel.append(el('p', { class: 'ab-identity-sub', text: `${product.name} · ${product.subtitle}` }));
    panel.append(el('h2', { text: '暂时不能计算' }));
    panel.append(el('p', { text: reason }));
    stage.replaceChildren(panel);
  }

  function renderError(raw) {
    setMastMode(false);
    setTitle(product.emptyDocumentTitle);
    stage.removeAttribute('aria-busy');
    const panel = el('div', { class: 'ab-panel' });
    panel.append(el('h2', { text: '查询没有完成' }));
    panel.append(el('p', { text: '请稍后重试。已输入的关键字还在。' }));
    const button = el('button', { type: 'button', class: 'ab-submit', text: '重试' });
    button.addEventListener('click', () => runQuery(raw));
    panel.append(button);
    stage.replaceChildren(panel);
  }

  function kv(label, value, trigger) {
    return [
      el('dt', { text: label }),
      el('dd', { class: trigger ? 'is-trigger' : '', text: value }),
    ];
  }

  function renderHorizon(horizon, compareLine) {
    const card = el('article', { class: 'ab-horizon' });
    const head = el('div', { class: 'ab-horizon-head' });
    head.append(el('h3', { text: horizon.title }));
    if (horizon.hint) head.append(el('span', { class: 'ab-hint', text: horizon.hint }));
    head.append(el('span', { class: chipClass(horizon.qualifierTone), text: horizon.statusLabel }));
    card.append(head);
    if (horizon.qualifier) {
      card.append(el('p', { class: `ab-qualifier is-${horizon.qualifierTone || 'safe'}`, text: horizon.qualifier }));
    }
    const list = el('dl', { class: 'ab-kv' });
    list.append(...kv('触发价', horizon.triggerPriceDisplay, true));
    list.append(...kv('平盘触发涨幅', horizon.flatDisplay, true));
    list.append(...kv('极限触发涨幅', horizon.limitDisplay, false));
    const emphasis = el('div', { class: 'ab-emphasis' });
    emphasis.append(...kv('连板路径最大安全涨幅', horizon.maxSafeDisplay, false));
    list.append(emphasis);
    card.append(list);
    if (compareLine) card.append(el('p', { class: 'ab-compare', text: compareLine }));
    const fine = el('dl', { class: 'ab-kv ab-fine' });
    fine.append(...kv(horizon.price10Label, horizon.price10Display, false));
    const price30 = el('dd', { text: horizon.price30Display });
    if (horizon.price30Reason) price30.append(el('span', { class: 'ab-reason', text: horizon.price30Reason }));
    fine.append(el('dt', { text: horizon.price30Label }), price30);
    card.append(fine);
    return card;
  }

  function renderRule(rule) {
    const article = el('article', { class: 'ab-rule' });
    const head = el('div', { class: 'ab-rule-head' });
    head.append(el('h3', { text: rule.title }));
    head.append(el('span', { class: chipClass(rule.status), text: rule.statusLabel }));
    article.append(head);
    const track = el('div', { class: 'ab-track', 'aria-hidden': 'true' });
    const fill = el('span', { class: `ab-fill is-${rule.tone || 'safe'}` });
    const width = Math.max(0, Math.min(1, Number(rule.bar))) * 100;
    fill.style.width = `${width}%`;
    track.append(fill);
    article.append(track);
    article.append(el('p', { class: 'ab-rule-nums', text: `${rule.currentDisplay} / ${rule.thresholdDisplay}` }));
    article.append(el('p', { class: 'ab-aux', text: rule.aux || '' }));
    return article;
  }

  function renderResult(snap) {
    setMastMode(true);
    setTitle(resultTitle(snap.name, snap.code));
    stage.removeAttribute('aria-busy');
    const root = el('div', { class: 'ab-result' });

    const identity = el('header', { class: 'ab-identity' });
    const heading = el('div');
    const h1 = el('h1', { text: snap.name });
    h1.append(el('span', { class: 'ab-code', text: snap.code }));
    heading.append(h1);
    heading.append(el('p', { class: 'ab-identity-sub', text: snap.subtitle || `${product.name} · ${product.subtitle}` }));
    identity.append(heading);
    identity.append(el('span', { class: 'ab-chip ab-chip-neutral', text: snap.boardLabel || '' }));
    root.append(identity);

    const summary = el('section', { class: `ab-card ${snap.severeHit ? 'is-hit' : 'is-clear'}` });
    const grid = el('div', { class: 'ab-summary' });
    const left = el('div', { class: 'ab-col' });
    left.append(el('p', { class: 'ab-status', text: snap.severeLabel }));
    left.append(el('p', { class: 'ab-label', text: snap.boardLine }));
    left.append(el('span', { class: 'ab-label', text: snap.deviation10Label }));
    left.append(el('p', { class: 'ab-subnum', text: snap.deviation10Display }));
    if (snap.hitRuleLabels && snap.hitRuleLabels.length) {
      left.append(el('p', { class: 'ab-hits', text: snap.hitRuleLabels.join('、') }));
    }
    const mid = el('div', { class: 'ab-col' });
    mid.append(el('span', { class: 'ab-label', text: snap.changeLabel }));
    mid.append(el('p', { class: `ab-num is-${snap.changeTone || 'flat'}`, text: snap.changeDisplay }));
    mid.append(el('span', { class: 'ab-label', text: snap.closeLabel }));
    mid.append(el('p', { class: 'ab-subnum', text: snap.closeDisplay }));
    const right = el('div', { class: 'ab-col' });
    right.append(el('span', { class: 'ab-label', text: snap.triggerPctLabel }));
    right.append(el('p', { class: 'ab-num is-trigger', text: snap.triggerPctDisplay }));
    right.append(el('span', { class: 'ab-label', text: snap.triggerPriceLabel }));
    right.append(el('p', { class: 'ab-subnum is-trigger', text: snap.triggerPriceDisplay }));
    if (snap.bindingRuleLabel) right.append(el('p', { class: 'ab-binding', text: snap.bindingRuleLabel }));
    grid.append(left, mid, right);
    summary.append(grid);
    const meta = el('div', { class: 'ab-meta' });
    meta.append(el('p', { text: snap.asOfLine }));
    meta.append(el('p', { text: snap.updatedLine }));
    meta.append(el('p', { text: snap.realtimeLine }));
    summary.append(meta);
    root.append(summary);

    const rules = el('section', { class: 'ab-card' });
    const rulesHead = el('div', { class: 'ab-card-head' });
    rulesHead.append(el('h2', { text: '规则进度' }));
    const count = el('p', { class: 'ab-count' });
    count.append(document.createTextNode(`${snap.count.text} `));
    count.append(el('span', { class: 'ab-count-note', text: snap.count.label || product.countLabel }));
    rulesHead.append(count);
    rules.append(rulesHead);
    if (snap.count.hitNote) rules.append(el('p', { class: 'ab-count-hit', text: snap.count.hitNote }));
    if (snap.resetDate) rules.append(el('p', { class: 'ab-aux', text: `指标重置于 ${snap.resetDate}` }));
    const ruleGrid = el('div', { class: 'ab-rules' });
    (snap.rules || []).forEach((rule) => ruleGrid.append(renderRule(rule)));
    rules.append(ruleGrid);
    root.append(rules);

    const space = snap.space || {};
    const spaceCard = el('section', { class: 'ab-card' });
    const spaceHead = el('div', { class: 'ab-card-head' });
    spaceHead.append(el('h2', { text: space.title || '严重异动空间' }));
    spaceHead.append(el('p', { class: 'ab-assumption', text: space.assumption || '按未来指数不变估算' }));
    spaceCard.append(spaceHead);
    if (space.baselineNote) spaceCard.append(el('p', { class: 'ab-baseline', text: space.baselineNote }));
    const horizons = el('div', { class: 'ab-space' });
    (space.horizons || []).forEach((horizon) => horizons.append(renderHorizon(horizon, space.compareLine)));
    spaceCard.append(horizons);
    if (space.limitNote) spaceCard.append(el('p', { class: 'ab-limit-note', text: space.limitNote }));
    root.append(spaceCard);

    stage.replaceChildren(root);
  }

  function finish(serial, entry, raw, code) {
    if (serial !== requestSerial) return;
    const snap = code && dataset.snapshots ? dataset.snapshots[code] : null;
    if (snap) {
      renderResult(snap);
      pushRecent({ code: snap.code, name: snap.name, boardLabel: snap.boardLabel });
      writeCode(snap.code);
      return;
    }
    if (entry) {
      renderIneligible(entry, (dataset.ineligible && dataset.ineligible.sample_missing) || '暂时不能计算。');
      writeCode(entry.code);
      return;
    }
    renderNoResult(raw);
    writeCode(code || '');
  }

  function runQuery(raw) {
    const text = String(raw || '').trim();
    if (!text) {
      setFieldError('请输入股票代码或名称');
      return;
    }
    setFieldError('');
    let code = null;
    let entry = null;
    if (isLegalCode(text)) {
      code = canonicalCode(text);
      entry = byCode.get(code) || null;
    } else {
      const found = universe.filter((item) => item.name === text || item.name.includes(text));
      if (found.length > 1) {
        openSuggest(found, '', false);
        return;
      }
      if (found.length === 1) {
        entry = found[0];
        code = entry.code;
      }
    }
    if (entry) input.value = entry.name;
    else if (code) input.value = code;
    syncClear();
    closeSuggest();
    const serial = ++requestSerial;
    renderLoading(entry);
    window.requestAnimationFrame(() => finish(serial, entry, text, code));
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (activeIndex >= 0 && suggestItems[activeIndex]) {
      choose(suggestItems[activeIndex]);
      return;
    }
    runQuery(input.value);
  });
  input.addEventListener('input', () => {
    syncClear();
    setFieldError('');
    scheduleSuggest();
  });
  input.addEventListener('focus', () => {
    if (!input.value.trim()) {
      const recent = readRecent();
      if (recent.length) openSuggest(recent, '', true);
    }
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeSuggest();
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      choose(suggestItems[activeIndex]);
    }
  });
  clearBtn.addEventListener('click', () => {
    input.value = '';
    syncClear();
    closeSuggest();
    setFieldError('');
    input.focus();
  });
  document.addEventListener('click', (event) => {
    if (!form.contains(event.target)) closeSuggest();
  });

  function bootFromLocation() {
    const params = new URLSearchParams(location.search);
    if (!params.has('code')) {
      renderEmpty(null);
      return;
    }
    const raw = params.get('code');
    if (!isLegalCode(raw)) {
      renderEmpty('链接中的代码无效。');
      return;
    }
    const code = canonicalCode(raw);
    input.value = code;
    syncClear();
    runQuery(code);
  }

  window.addEventListener('popstate', bootFromLocation);
  bootFromLocation();
})();
