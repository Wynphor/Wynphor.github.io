(() => {
  const page = document.querySelector('.liuju-page');
  if (!page || page.dataset.initialized) return;
  page.dataset.initialized = 'true';

  const find = selector => page.querySelector(selector);
  const normalize = text => text.normalize('NFKC').toLowerCase().trim();
  const bar = find('[data-bar]');
  const query = find('[data-query]');
  const searchToggle = find('[data-search-toggle]');
  const searchBox = find('[data-search-box]');
  const picker = find('[data-picker]');
  const pickerToggle = find('[data-picker-toggle]');
  const selected = find('[data-selected]');
  const shuffle = find('[data-shuffle]');
  const empty = find('[data-empty]');
  const count = find('[data-count]');
  const shortcuts = [...page.querySelectorAll('.liuju-shortcuts [data-category]')];
  const options = [...page.querySelectorAll('.liuju-options [data-category]')];
  const categories = [...shortcuts, ...options];
  const entries = [...page.querySelectorAll('[data-entry]')].map(row => ({
    row,
    title: row.querySelector('[data-hit-title]'),
    tags: JSON.parse(row.dataset.tags),
    text: normalize(row.dataset.search)
  }));
  const byId = new Map(entries.map(entry => [entry.row.id, entry.row]));
  let category = '';
  let highlighted;
  let previous;
  let visible = [];

  function update() {
    const term = normalize(query.value);
    const words = term ? term.split(/\s+/) : [];
    visible = entries.filter(entry => {
      const matches = (!category || entry.tags.includes(category)) && words.every(word => entry.text.includes(word));
      entry.row.hidden = !matches;
      entry.title.hidden = !term;
      return matches;
    });
    if (highlighted?.hidden) {
      highlighted.classList.remove('liuju-highlight');
      highlighted = undefined;
    }
    for (const button of categories) button.setAttribute('aria-pressed', String(button.dataset.category === category));
    selected.hidden = !category || shortcuts.some(button => button.dataset.category === category);
    selected.textContent = `${category} ×`;
    selected.setAttribute('aria-label', `取消分类 ${category}`);
    searchToggle.classList.toggle('liuju-has-query', Boolean(term));
    count.textContent = `${visible.length} 条摘录`;
    empty.hidden = !entries.length || Boolean(visible.length);
    shuffle.disabled = !visible.length;
  }

  function showSearch(open) {
    searchBox.hidden = !open;
    bar.classList.toggle('liuju-search-open', open);
    searchToggle.setAttribute('aria-expanded', String(open));
    searchToggle.setAttribute('aria-label', open ? '收起搜索' : '打开搜索');
    searchToggle.title = open ? '收起搜索' : '搜索';
    if (open && picker) picker.open = false;
    (open ? query : searchToggle).focus();
  }

  function locate(row, smooth = true) {
    if (row.hidden) {
      query.value = '';
      category = '';
      update();
    }
    highlighted?.classList.remove('liuju-highlight');
    highlighted = row;
    row.classList.add('liuju-highlight');
    row.focus({ preventScroll: true });
    const animate = smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollIntoView({ block: 'center', behavior: animate ? 'smooth' : 'auto' });
  }

  for (const button of categories) {
    button.addEventListener('click', () => {
      category = button.dataset.category;
      update();
      if (picker?.contains(button)) {
        picker.open = false;
        pickerToggle.focus();
      }
    });
  }
  selected.addEventListener('click', () => {
    category = '';
    update();
    pickerToggle?.focus();
  });

  if (picker) {
    const filter = find('[data-category-query]');
    filter.addEventListener('input', () => {
      const term = normalize(filter.value);
      for (const option of options) option.hidden = !normalize(option.dataset.category).includes(term);
      find('[data-no-categories]').hidden = options.some(option => !option.hidden);
    });
    picker.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !picker.open) return;
      event.preventDefault();
      picker.open = false;
      pickerToggle.focus();
    });
    picker.addEventListener('focusout', event => {
      if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
    });
    const dismissPicker = event => {
      if (picker.open && !picker.contains(event.target)) picker.open = false;
    };
    document.addEventListener('pointerdown', dismissPicker);
    document.addEventListener('pjax:send', () => document.removeEventListener('pointerdown', dismissPicker), { once: true });
  }

  searchToggle.addEventListener('click', () => showSearch(searchBox.hidden));
  query.addEventListener('input', update);
  query.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    showSearch(false);
  });
  find('[data-clear]').addEventListener('click', () => {
    query.value = '';
    category = '';
    update();
    (searchBox.hidden ? searchToggle : query).focus();
  });
  shuffle.addEventListener('click', () => {
    const pool = visible.length > 1 ? visible.filter(entry => entry.row !== previous) : visible;
    if (!pool.length) return;
    previous = pool[Math.floor(Math.random() * pool.length)].row;
    locate(previous);
  });
  find('[data-quiet]').addEventListener('click', event => {
    const quiet = page.classList.toggle('liuju-quiet');
    event.currentTarget.setAttribute('aria-pressed', String(quiet));
    event.currentTarget.textContent = quiet ? '退出静读' : '静读';
  });

  find('[data-open-collection]')?.addEventListener('click', () => { find('.liuju-collection').open = true; });
  for (const link of page.querySelectorAll('[data-jump]')) {
    link.addEventListener('click', event => {
      event.preventDefault();
      locate(byId.get(link.dataset.jump));
    });
  }

  for (const control of page.querySelectorAll('[data-interactive]')) control.hidden = !entries.length;
  update();
  if (window.location.hash) {
    let id = window.location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch { return; }
    const row = byId.get(id);
    if (row) window.requestAnimationFrame(() => locate(row, false));
  }
})();
