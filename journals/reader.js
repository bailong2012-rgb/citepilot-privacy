'use strict';
const view = document.querySelector('#view');
const statusBox = document.querySelector('#status');
const params = new URLSearchParams(location.search);
const catalog = new URL('../catalog/', location.href);
const palette = ['#256557', '#9c623a', '#46738d', '#817342', '#97575d', '#536e51'];
const pageSize = 25;
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function link(text, url, style) {
  const node = el('a', style, text);
  node.href = url;
  return node;
}
function path(journal, paper) {
  const query = new URLSearchParams({journal});
  if (paper) query.set('paper', paper);
  return '?' + query;
}
function button(text, handler) {
  const node = el('button', '', text);
  node.addEventListener('click', handler);
  return node;
}
function heading(title, note) {
  const hero = el('section', 'hero');
  hero.append(el('h1', '', title), el('p', 'meta', note));
  view.append(hero);
}
async function read(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw Error('读取期刊库失败，请重试。');
  return res;
}
async function loadArticles(journal) {
  const bytes = await (await read(new URL(journal.snapshot, catalog))).arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('');
  if (hash !== journal.sha256) throw Error('数据校验失败，请刷新重试。');
  const data = JSON.parse(new TextDecoder().decode(bytes));
  const record = data.journals.find(j => j.id === journal.id);
  return record.articles;
}
function home(manifest) {
  heading('公开期刊库', manifest.journals.length + ' 本期刊 · 最近发布 ' + manifest.published_at.slice(0, 10));
  const grid = el('section', 'grid');
  const journals = [...manifest.journals].sort((a,b) => Number(b.id === 'exploration') - Number(a.id === 'exploration'));
  journals.forEach((journal, i) => {
    const card = link('', path(journal.id), 'card');
    card.style.setProperty('--accent', palette[i % palette.length]);
    card.append(el('strong', '', journal.name), el('small', '', '浏览期刊 →'));
    grid.append(card);
  });
  view.append(grid);
}
function paperId(article) {
  return article.doi ? article.doi.toLowerCase() : [article.title, article.year, article.volume, article.issue, article.pages].join("|");
}
function fields(values) {
  return values.filter(Boolean).join(' · ');
}
function citation(article, journal) {
  if (article.citation) return article.citation;
  return [article.authors?.join(', '), article.title, journal.name, fields([article.year, article.volume, article.issue, article.pages]), article.doi].filter(Boolean).join('. ');
}
function showPaper(journal, article) {
  document.title = article.title + ' · CitePilot';
  const box = el('article', 'details');
  box.append(el('h1', '', article.title));
  if (article.chinese_title && article.chinese_title !== article.title) box.append(el('p','zh',article.chinese_title));
  box.append(el('p','meta',fields([journal.name,article.year,article.volume && 'Vol. ' + article.volume, article.issue && 'No. ' + article.issue,article.paper_type])));
  if (article.authors?.length) box.append(el('p','',article.authors.join(', ')));
  if (article.abstract) box.append(el('h2','','摘要'), el('p','',article.abstract));
  if (article.keywords?.length) box.append(el('h2','','关键词'),el('p','',article.keywords.join(' · ')));
  const reference = citation(article,journal);
  box.append(el('h2','','引用'), el('p','',reference));
  const actions = el('div','actions');
  const feedback = el('span','count');
  feedback.setAttribute('role','status');
  function copy(label, value) {
    return button(label, async () => {
      try { await navigator.clipboard.writeText(value); feedback.textContent = '已复制'; }
      catch { feedback.textContent = value; }
    });
  }
  const url = article.doi ? 'https://doi.org/' + article.doi : article.url;
  if (url && /^https?:\/\//i.test(url)) actions.append(link('查看原文 ↗',url));
  actions.append(copy('复制引用',reference), copy('复制文章链接',location.href), feedback);
  box.append(actions);
  view.append(box);
}
function journalList(journal, articles, manifest) {
  heading(journal.name, articles.length + ' 条馆藏文献 · 数据更新 ' + manifest.published_at.slice(0,10));
  const controls = el('div','controls');
  const input = el('input');
  input.type = 'search';
  input.placeholder = '搜索标题、作者、关键词或 DOI';
  input.setAttribute('aria-label',input.placeholder);
  const year = el('select');
  year.setAttribute('aria-label','按年份筛选');
  year.add(new Option('所有年份',''));
  [...new Set(articles.map(a => String(a.year || '')).filter(Boolean))].sort().reverse().forEach(y => year.add(new Option(y,y)));
  controls.append(input, year);
  const count = el('div','count');
  count.setAttribute('role','status');
  const list = el('div'), pages = el('div','pag');
  view.append(controls,count,list,pages);
  const entries = articles.map(a => ({article:a, search:[a.title,a.chinese_title,a.doi,...(a.authors || []),...(a.keywords || []),...(a.categories || [])].join(' ').toLowerCase()}));
  let page = 1;
  function render() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matched = entries.filter(e => (!year.value || String(e.article.year) === year.value) && terms.every(term => e.search.includes(term)));
    const totalPages = Math.max(1,Math.ceil(matched.length/pageSize));
    count.textContent = matched.length ? '共 ' + matched.length + ' 条结果' : '没有匹配的文章，可调整关键词或年份。';
    list.replaceChildren();
    for (const {article:a} of matched.slice((page-1)*pageSize,page*pageSize)) {
      const row = el('article','row');
      row.append(link(a.title,path(journal.id,paperId(a)),'paper'));
      if (a.chinese_title && a.chinese_title !== a.title) row.append(el('p','zh',a.chinese_title));
      row.append(el('small','count',fields([a.year,a.paper_type,a.authors?.slice(0,3).join(', ')])));
      list.append(row);
    }
    pages.replaceChildren();
    if (totalPages > 1) {
      const move = delta => { page += delta; render(); controls.scrollIntoView(); };
      const prev = button('上一页',() => move(-1)), next = button('下一页',() => move(1));
      prev.disabled = page === 1; next.disabled = page === totalPages;
      pages.append(prev,el('span','count',page+' / '+totalPages),next);
    }
  }
  function filter() { page = 1; render(); }
  input.addEventListener('input',filter);
  year.addEventListener('change',filter);
  render();
}
async function start() {
  const manifest = await (await read(new URL('manifest.json', catalog),{cache:'no-cache'})).json();
  if (!params.has('journal')) home(manifest);
  else {
    const j = manifest.journals.find(j => j.id === params.get('journal'));
    if (!j) throw Error('未找到这本期刊。');
    document.title = j.name + ' · CitePilot';
    view.append(link('← 全部期刊','?','back'));
    const articles = await loadArticles(j);
    if (params.has('paper')) {
      view.append(document.createTextNode('　/　'), link(j.name,path(j.id),'back'));
      const article = articles.find(a => paperId(a) === params.get('paper'));
      if (!article) throw Error('当前期刊库中未找到这篇文章。');
      showPaper(j,article);
    } else journalList(j,articles,manifest);
  }
  statusBox.textContent = '';
}
start().catch(e => {
  statusBox.replaceChildren(document.createTextNode(e.message + '　'),button('重新加载',() => location.reload()),document.createTextNode('　'),link('全部期刊','?'));
});

