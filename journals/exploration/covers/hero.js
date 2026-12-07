'use strict';

function explorationCoverHero(heading, title) {
  const profile = window.libraryProfile;
  title.querySelector('.edition').textContent = profile ? '期刊文献馆' : '开放获取 · 跨学科研究期刊';
  const description = el('p', 'hero-description', profile?.scope || '从纳米材料到生物医学，探索物质、能量与生命科学的交汇。');
  title.querySelector('h1').after(description);
  const jumps = el('div', 'hero-jumps');
  jumps.append(link('检索文献  ↓', '#papers'), link('查看期刊数据', '#journal-data'));
  title.append(jumps);
  const archive = coverArchive.filter(entry => entry.image);
  if (!archive.length) {
    heading.append(title, link('浏览卷期索引', 'gallery.html#bibliography', 'gallery-entry'));
    return;
  }
  const exhibit = el('section', 'exhibit');
  exhibit.setAttribute('aria-label', '可翻动的期刊封面');
  const deck = el('div', 'cover-deck');
  deck.tabIndex = 0;
  deck.setAttribute('aria-label', '封面架，用左右方向键翻阅');
  const dock = el('div', 'cover-dock');
  const caption = el('span', 'cover-caption');
  caption.setAttribute('aria-live', 'polite');
  const browse = link('浏览封面画廊 ↗', 'gallery.html', 'gallery-entry');
  const prev = button('←', () => move(-1));
  const next = button('→', () => move(1));
  prev.setAttribute('aria-label', '上一张封面');
  next.setAttribute('aria-label', '下一张封面');
  dock.append(prev, caption, next, browse);
  const hint = el('span', 'deck-hint', '左右滑动翻阅');
  if (archive.length===1) { prev.hidden=true; next.hidden=true; hint.hidden=true; }
  exhibit.append(deck, hint, dock);
  const credit = link('轨道摄影 / NASA', 'https://www.nasa.gov/international-space-station/desktop-and-mobile-wallpapers/', 'photo-credit');
  credit.target='_blank';credit.rel='noopener';
  heading.append(title, exhibit);
  if (!profile) heading.append(credit);

  let current = 0;
  const updateNavigator = typeof createCoverNavigator === 'function'
    ? createCoverNavigator(exhibit, archive, index => {current=index;draw();})
    : null;
  const slots = new Map();
  const wrap = n => (n + archive.length) % archive.length;
  function draw() {
    const positions = new Map([[current, 'front']]);
    if (archive.length > 1) positions.set(wrap(current + 1), 'right');
    if (archive.length > 2) positions.set(wrap(current - 1), 'left');
    for (const [index, card] of slots) {
      if (!positions.has(index)) {card.remove();slots.delete(index);}
    }
    for (const [index, position] of positions) {
      const entry = archive[index];
      let card = slots.get(index);
      if (!card) {
        card = link('', 'gallery.html?issue=' + encodeURIComponent(entry.id), 'deck-card');
        const image = el('img');
        image.src = entry.image;
        image.draggable = false;
        image.alt = entry.caption || 'Exploration 第 ' + entry.volume + ' 卷第 ' + entry.issue + ' 期' + entry.kind;
        card.append(image); card.draggable = false;
        card.addEventListener('click', e => {
          if (performance.now() < suppressClick) { e.preventDefault(); return; }
          if (index !== current && !e.metaKey && !e.ctrlKey) {
            e.preventDefault(); move(card.dataset.position === 'right' ? 1 : -1);
          }
        });
        deck.append(card); slots.set(index, card);
      }
      card.dataset.position = position;
      card.tabIndex = position === 'front' ? 0 : -1;
    }
    if (updateNavigator) updateNavigator(current);
    const a = archive[current];
    caption.textContent = a.caption || a.year + ' · 第 ' + a.volume + ' 卷第 ' + a.issue + ' 期 · ' + a.kind;
  }
  function move(step) {current = wrap(current + step);draw();}
  let origin, suppressClick = 0, lastMove = -Infinity;
  function start(e) {origin = {x:e.clientX, y:e.clientY};}
  deck.addEventListener('pointerenter', start);
  deck.addEventListener('pointerdown', start);
  deck.addEventListener('pointermove', e => {
    if (!origin) return;
    const dx = e.clientX - origin.x, dy = e.clientY - origin.y;
    if (Math.abs(dx) < Math.min(75, deck.clientWidth * .16) || Math.abs(dx) < Math.abs(dy)) return;
    if (performance.now() - lastMove < 210) return;
    move(dx < 0 ? 1 : -1); start(e); lastMove = performance.now();
    if (e.buttons || e.pointerType !== 'mouse') suppressClick = lastMove + 500;
  });
  for (const event of ['pointerleave','pointercancel']) deck.addEventListener(event, () => {origin = null;});
  deck.addEventListener('pointerup', e => {if (e.pointerType !== 'mouse') origin = null;});
  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1);deck.focus({preventScroll:true});
    }
  });
  draw();
}

function explorationEndNote(article, journal) {
  const lines = ['%0 Journal Article'];
  function field(tag, value) {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim();
    if (text) lines.push('%' + tag + ' ' + text);
  }
  for (const author of article.authors || []) field('A', author);
  field('T', article.title); field('J', article.journal || journal.name);
  field('D', article.year); field('V', article.volume); field('N', article.issue);
  field('P', article.pages); field('R', article.doi);
  field('U', article.doi ? 'https://doi.org/' + article.doi : article.url);
  for (const keyword of article.keywords || []) field('K', keyword);
  field('X', article.abstract);
  return lines.join('\r\n') + '\r\n\r\n';
}

function explorationArticleActions(row, article, journal) {
  const actions = el('div', 'reference-tools');
  const notice = el('span', 'export-status');
  notice.setAttribute('role', 'status');
  const copy = button('复制 EndNote', async () => {
    const content = explorationEndNote(article, journal);
    try {
      await navigator.clipboard.writeText(content);
      notice.textContent = '已复制';
    } catch {
      let field = row.querySelector('.manual-copy');
      if (!field) {field = el('textarea', 'manual-copy');field.setAttribute('aria-label', 'EndNote 引用文本');row.append(field);}
      field.value = content;field.focus();field.select();
      if (document.execCommand('copy')) {field.remove();copy.focus();notice.textContent = '已复制';}
      else notice.textContent = '请复制已选中的文本';
    }
  });
  const download = button('下载 .enw', () => {
    const blob = new Blob([explorationEndNote(article, journal)], {type:'application/x-endnote-refer;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = link('', url);a.download = (article.doi || article.title).replace(/[^\p{L}\p{N}._-]/gu, '_').slice(0,120) + '.enw';
    document.body.append(a);a.click();a.remove();setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
  actions.append(copy, download);
  const url = article.doi ? 'https://doi.org/' + article.doi : article.url;
  if (/^https?:\/\//i.test(url)) {
    const original = link('阅读原文 ↗', url);original.target = '_blank';original.rel = 'noopener';actions.append(original);
  }
  actions.append(notice);row.append(actions);
}
