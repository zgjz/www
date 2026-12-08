const themeButton = document.querySelector('.theme-toggle');
const languageButton = document.querySelector('.language-toggle');
const languageLabel = document.getElementById('language-label');

function setLanguage(language) {
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  if (languageLabel) languageLabel.textContent = language === 'en' ? '中' : 'EN';
  try { localStorage.setItem('site-language', language); } catch (_) {}
}

try {
  setLanguage(localStorage.getItem('site-language') || 'zh');
} catch (_) {
  setLanguage('zh');
}

languageButton?.addEventListener('click', () => {
  setLanguage(document.documentElement.lang === 'en' ? 'zh' : 'en');
});

if (themeButton) {
  themeButton.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('site-theme', next); } catch (_) {}
  });
}

const search = document.querySelector('#search');
const type = document.querySelector('#type');
const cards = [...document.querySelectorAll('#index-grid .card')];
const count = document.querySelector('#count');

function filterCards() {
  const query = (search?.value || '').trim().toLowerCase();
  const selected = type?.value || 'all';
  let visible = 0;
  cards.forEach((card) => {
    const matchesQuery = !query || card.dataset.search.includes(query);
    const matchesType = selected === 'all' || card.dataset.type === selected;
    const show = matchesQuery && matchesType;
    card.hidden = !show;
    if (show) visible += 1;
  });
  if (count) count.textContent = `${visible} / ${cards.length} 条内容`;
}

search?.addEventListener('input', filterCards);
type?.addEventListener('change', filterCards);
filterCards();

document.querySelector('.bottom-language')?.addEventListener('click', () => languageButton?.click());
document.querySelector('.bottom-theme')?.addEventListener('click', () => themeButton?.click());

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

const searchSectionDomains = {
  'article-history': 'history.zgjz.org',
  'article-learning': 'learn.zgjz.org',
  'article-life': 'life.zgjz.org'
};
const searchEntityTypes = new Set(['building', 'architect', 'place', 'style', 'institution']);
const searchTypeLabels = {
  building: '建筑',
  architect: '建筑师',
  place: '地点',
  style: '风格',
  institution: '机构',
  concept: '概念',
  'article-history': '建筑史文章',
  'article-learning': '学建筑文章',
  'article-life': '生活营造文章'
};

function searchEntryUrl(entry) {
  if (searchSectionDomains[entry.type]) {
    return `https://${searchSectionDomains[entry.type]}/item/${encodeURIComponent(entry.id)}.html`;
  }
  if (searchEntityTypes.has(entry.type)) {
    return `https://atlas.zgjz.org/item/${encodeURIComponent(entry.id)}.html`;
  }
  if (entry.type === 'concept') {
    return `https://learn.zgjz.org/tools.html#concept-${encodeURIComponent(entry.id)}`;
  }
  return '#';
}

const globalInput = document.querySelector('#global-search');
const globalResults = document.querySelector('#global-results');
const globalCount = document.querySelector('#global-count');
let searchEntries = [];

function renderGlobalSearch() {
  const query = (globalInput?.value || '').trim().toLowerCase();
  if (!query) {
    if (globalResults) globalResults.innerHTML = '';
    if (globalCount) globalCount.textContent = '输入关键词开始搜索';
    return;
  }
  const terms = query.split(/\s+/).filter(Boolean);
  const matched = searchEntries.filter((entry) => {
    const haystack = [entry.title, entry.title_en, entry.summary, entry.summary_en, ...(entry.tags || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
  if (globalCount) globalCount.textContent = `${matched.length} 条结果`;
  if (!globalResults) return;
  globalResults.innerHTML = matched.slice(0, 80).map((entry) => `<li><a href="${searchEntryUrl(entry)}"><span>${escapeHtml(entry.title || entry.title_en || entry.id)}</span>${entry.title_en && entry.title_en !== entry.title ? `<small>${escapeHtml(entry.title_en)}</small>` : ''}<em>${escapeHtml(searchTypeLabels[entry.type] || entry.type)}</em></a></li>`).join('') || '<li class="empty-result">没有匹配内容</li>';
}

if (globalInput) {
  const appScript = document.currentScript || document.querySelector('script[src*="app.js"]');
  const appScriptSrc = appScript?.getAttribute('src') || 'assets/app.js';
  const assetBase = appScriptSrc.replace(/app\.js(?:\?[^#]*)?(?:#.*)?$/, '') || 'assets/';
  fetch(`${assetBase}search.json`)
    .then((response) => response.json())
    .then((data) => {
      searchEntries = Array.isArray(data) ? data : [];
      renderGlobalSearch();
    })
    .catch(() => {
      if (globalCount) globalCount.textContent = '搜索索引加载失败';
    });
  globalInput.addEventListener('input', renderGlobalSearch);
}

const mapDataNode = document.getElementById('map-entity-data');
const mapDrawer = document.querySelector('.map-drawer');
const mapDrawerTitle = document.querySelector('.map-drawer-title');
const mapDrawerList = document.querySelector('.map-drawer-list');
let mapEntityData = {};
if (mapDataNode) {
  try {
    mapEntityData = JSON.parse(mapDataNode.textContent);
  } catch (_) {
    mapEntityData = {};
  }
}
document.querySelectorAll('.map-point').forEach((point) => {
  point.addEventListener('click', () => {
    const code = point.dataset.country;
    const items = mapEntityData[code] || [];
    if (mapDrawerTitle) mapDrawerTitle.textContent = `${point.dataset.name || code} · ${items.length} 座建筑`;
    if (mapDrawerList) {
      mapDrawerList.innerHTML = items.map((item) => `<li><a href="item/${encodeURIComponent(item.id)}.html">${escapeHtml(item.zh)}<small>${escapeHtml(item.en)}</small></a></li>`).join('') || '<li class="empty-result">暂无档案</li>';
    }
    if (mapDrawer) mapDrawer.hidden = false;
  });
  point.setAttribute('tabindex', '0');
  point.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') point.click();
  });
});
document.querySelector('.map-drawer-close')?.addEventListener('click', () => {
  if (mapDrawer) mapDrawer.hidden = true;
});
