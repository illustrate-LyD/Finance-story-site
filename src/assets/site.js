(() => {
  'use strict';
  const root = document.documentElement;
  // data-base is set from Eleventy pathPrefix (e.g. "/" or "/Finance-story-site/").
  // Filter state rewrite uses location.pathname (already includes the Pages base);
  // withBase is available if we ever need root-absolute navigation under a prefix.
  const rawBase = root.dataset.base || '/';
  const basePath = rawBase === '/' ? '/' : (rawBase.endsWith('/') ? rawBase : `${rawBase}/`);
  const withBase = (path) => {
    if (!path || path.startsWith('#') || /^https?:/i.test(path)) return path;
    const cleaned = path.startsWith('/') ? path.slice(1) : path;
    return basePath === '/' ? `/${cleaned}` : `${basePath}${cleaned}`;
  };
  void withBase;

  const themeButtons = document.querySelectorAll('[data-theme-toggle]');
  const updateThemeControls = () => {
    const dark = root.dataset.theme === 'dark';
    themeButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? '切换到浅色主题' : '切换到深色主题');
      button.querySelector('[data-theme-label]').textContent = dark ? '浅色' : '深色';
      button.querySelector('[data-theme-icon]').textContent = dark ? '☀' : '☾';
    });
  };
  themeButtons.forEach((button) => button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('finance-story-theme', root.dataset.theme); } catch (_) {}
    updateThemeControls();
  }));
  updateThemeControls();

  const form = document.querySelector('[data-filter-form]');
  if (!form) return;
  const items = [...document.querySelectorAll('[data-filter-list] [data-story]')];
  const empty = document.querySelector('[data-empty]');
  const preparingNotice = document.querySelector('[data-scene-preparing]');
  const resultLine = document.querySelector('.result-line');
  const list = document.querySelector('[data-filter-list]');
  const readableCountEl = document.querySelector('[data-readable-count]');
  const previewCountEl = document.querySelector('[data-preview-count]');
  const publishedSection = document.querySelector('[data-published-list]');
  const previewBlock = document.querySelector('[data-preview-block]');
  const summary = document.querySelector('[data-selection-summary]');
  const lockedScene = form.querySelector('input[name="scene"]').value;
  const searchInput = form.querySelector('[data-term-search]');
  const split = (value) => value ? value.split(',').map((x) => x.trim()).filter(Boolean) : [];
  const unique = (array) => [...new Set(array)];

  function readUrl() {
    const params = new URLSearchParams(window.location.search);
    if (searchInput) searchInput.value = params.get('q') || '';
    const selectedTags = unique(params.getAll('tag').flatMap(split));
    form.querySelectorAll('[data-tag]').forEach((button) => {
      const selected = !button.disabled && selectedTags.includes(button.dataset.tag);
      button.setAttribute('aria-pressed', String(selected));
    });
    const requestedLevel = ['L1', 'L2', 'L3'].includes(params.get('difficulty')) ? params.get('difficulty') : '';
    const radio = form.querySelector(`input[name="difficulty"][value="${requestedLevel}"]`);
    const fallback = form.querySelector('input[name="difficulty"][value=""]');
    if (radio && !radio.disabled) radio.checked = true;
    else if (fallback) fallback.checked = true;
    if (!lockedScene) {
      const sceneButton = [...form.querySelectorAll('button[data-scene]')].find((button) => (button.dataset.scene || '') === (params.get('scene') || ''));
      const scene = sceneButton && !sceneButton.disabled ? (sceneButton.dataset.scene || '') : '';
      form.querySelectorAll('button[data-scene]').forEach((button) => {
        const selected = (button.dataset.scene || '') === scene;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('selected', selected);
      });
      form.querySelector('input[name="scene"]').value = scene;
    }
  }

  function applyFilters() {
    const tags = form.querySelectorAll('[data-tag][aria-pressed="true"]');
    const selectedTags = [...tags].map((button) => button.dataset.tag);
    const checkedLevel = form.querySelector('input[name="difficulty"]:checked');
    const level = checkedLevel && !checkedLevel.disabled ? checkedLevel.value : '';
    const scene = lockedScene || form.querySelector('input[name="scene"]').value;
    const queryText = searchInput ? searchInput.value.trim() : '';
    const needle = queryText.toLowerCase();
    let readable = 0;
    let preview = 0;
    items.forEach((item) => {
      const itemTags = unique(split(item.dataset.tags));
      const levels = split(item.dataset.difficulty);
      const scenes = split(item.dataset.scene);
      const haystack = (item.dataset.search || '').toLowerCase();
      const matches = (!scene || scenes.includes(scene)) &&
        (!selectedTags.length || selectedTags.some((tag) => itemTags.includes(tag))) &&
        (!level || levels.includes(level)) &&
        (!needle || haystack.includes(needle));
      item.hidden = !matches;
      if (matches) {
        if (item.dataset.planned === 'true') preview++;
        else readable++;
      }
    });
    if (readableCountEl) readableCountEl.textContent = readable;
    if (previewCountEl) previewCountEl.textContent = preview;
    const sceneIsSoon = Boolean(scene) && [...form.querySelectorAll('button[data-soon]')].some((button) => button.dataset.scene === scene);
    if (publishedSection) publishedSection.hidden = readable === 0;
    if (previewBlock) previewBlock.hidden = preview === 0;
    if (empty) empty.hidden = readable + preview !== 0 || sceneIsSoon;
    if (preparingNotice) preparingNotice.hidden = !sceneIsSoon;
    if (resultLine) resultLine.hidden = sceneIsSoon;
    if (list && !publishedSection) {
      list.hidden = readable + preview === 0;
      // term rows set display:grid, which overrides the hidden attribute.
      list.style.display = sceneIsSoon ? 'none' : '';
    }
    if (summary) summary.textContent = `${selectedTags.length ? selectedTags.join(' / ') : '全部标签'} · ${({'L1':'入门','L2':'进阶','L3':'精读'})[level] || '全部难度'}${queryText ? ` · 搜索「${queryText}」` : ''}`;

    const params = new URLSearchParams();
    if (scene) params.set('scene', scene);
    selectedTags.forEach((tag) => params.append('tag', tag));
    if (level) params.set('difficulty', level);
    if (queryText) params.set('q', queryText);
    const query = params.toString();
    // Keep the current pathname (already includes GitHub Pages project base).
    history.replaceState(null, '', `${location.pathname}${query ? '?' + query : ''}${location.hash}`);
  }

  form.addEventListener('click', (event) => {
    const tag = event.target.closest('[data-tag]');
    const scene = event.target.closest('button[data-scene]');
    if (tag && tag.disabled) return;
    if (scene && scene.disabled) return;
    if (tag) tag.setAttribute('aria-pressed', String(tag.getAttribute('aria-pressed') !== 'true'));
    if (scene) {
      form.querySelectorAll('button[data-scene]').forEach((button) => {
        const selected = button === scene;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('selected', selected);
      });
      form.querySelector('input[name="scene"]').value = scene.dataset.scene;
    }
    if (tag || scene) applyFilters();
  });
  form.addEventListener('change', applyFilters);
  form.addEventListener('submit', (event) => { event.preventDefault(); applyFilters(); });
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
    searchInput.addEventListener('search', applyFilters);
  }
  document.querySelectorAll('[data-clear-filters]').forEach((button) => button.addEventListener('click', () => {
    form.querySelectorAll('[data-tag]').forEach((tag) => tag.setAttribute('aria-pressed', 'false'));
    form.querySelector('input[name="difficulty"][value=""]').checked = true;
    if (searchInput) searchInput.value = '';
    if (!lockedScene) {
      form.querySelector('input[name="scene"]').value = '';
      form.querySelectorAll('button[data-scene]').forEach((scene) => {
        const selected = !scene.dataset.scene;
        scene.setAttribute('aria-pressed', String(selected));
        scene.classList.toggle('selected', selected);
      });
    }
    applyFilters();
  }));
  window.addEventListener('popstate', () => { readUrl(); applyFilters(); });
  readUrl();
  applyFilters();
})();
