'use strict';
const view = document.querySelector('#view');
const statusBox = document.querySelector('#status');
const params = new URLSearchParams(location.search);
const catalog = new URL(document.documentElement.dataset.catalog,location.href);
const pageSize = 6;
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
  return paper ? '?'+new URLSearchParams({paper}) : './';
}
function button(text, handler) {
  const node = el('button', '', text);
  node.addEventListener('click', handler);
  return node;
}
async function read(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw Error('读取期刊库失败，请重试。');
  return res;
}
async function loadArticles(journal) {
  const bytes = await (await read(new URL(journal.snapshot, catalog),{signal:AbortSignal.timeout(20000)})).arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('');
  if (hash !== journal.sha256) throw Error('数据校验失败，请刷新重试。');
  const data = JSON.parse(new TextDecoder().decode(bytes));
  const record = data.journals.find(j => j.id === journal.id);
  return record.articles;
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
function frequencies(rows, values) {
  const counts = new Map();
  for (const row of rows) {
    for (const label of new Set(values(row).filter(Boolean))) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
}
function panel(parent, title) {
  const box = el('section','panel');
  box.append(el('h2','',title));
  parent.append(box);
  return box;
}
function journalList(journal, articles, manifest) {
  const years = frequencies(articles, a => [String(a.year || '')]).sort((a,b)=>Number(b[0])-Number(a[0]));
  const types = frequencies(articles, a => [a.paper_type]);
  const subjects=subjectIndex(journal.id,articles);
  const topicValues=a=>[subjects.get(a)];
  const topicCounts=frequencies(articles,topicValues);
  const heading=el('section','hero'), title=el('div','hero-copy');
  const mast=el('h1','',journal.name+' ');mast.append(el('em','','Library'));
  title.append(el('p','edition','期刊文献馆'),mast);
  const facts=el('div','facts');
  for(const [value,label] of [[articles.length.toLocaleString(),'篇馆藏文献'],[topicCounts.length,'个研究方向']]){
    const item=el('span','');item.append(el('b','',value),document.createTextNode(' '+label));facts.append(item);
  }
  title.append(facts,el('p','issue-date','馆藏更新　'+manifest.published_at.slice(0,10)));
  if (typeof explorationCoverHero === 'function') {
    explorationCoverHero(heading,title);
  } else {
    const figure=el('figure','plate'),image=el('img');image.src='plate.webp';image.alt='本刊栏目科学插画';image.width=480;image.height=270;
    figure.append(image,el('figcaption','','栏目插画'));heading.append(title,figure);
  }
  view.append(heading);
  if (typeof explorationOverview === 'function') view.append(explorationOverview(years, types));
  const layout = el('div','layout'), left=el('aside','left'), center=el('section','center'), right=el('aside','right');
  layout.append(left,center,right); view.append(layout);
  const state={topic:new Set(),year:new Set(),type:new Set()};
  let page=1;
  const toggles=[];
  function facet(parent,title,key,counts,limit,chart=false) {
    if (!counts.length) return;
    const card=panel(parent,title), rest=el('details');
    if(counts.length>limit) rest.append(el('summary','','更多（'+(counts.length-limit)+'）'));
    const max=Math.max(...counts.map(pair=>pair[1]));
    counts.forEach(([label,n],i)=>{
      const item=el('label','facet'), check=el('input','facet-check');
      check.type='checkbox';
      check.setAttribute('aria-label',label);
      check.addEventListener('change',()=>{
        if(check.checked) state[key].add(label); else state[key].delete(label);
        page=1;render();
      });
      item.append(check);
      item.className='facet'; item.append(el('span','',label),el('small','',n));
      const target=i<limit?card:rest; target.append(item); toggles.push({check,key,label});
      if(chart){const bar=el('div','bar'),fill=el('i');fill.style.width=(n/max*100)+'%';bar.append(fill);target.append(bar);}
    });
    if(counts.length>limit) card.append(rest);
  }
  facet(left,'研究方向','topic',topicCounts,10);
  facet(right,'文章类型','type',types,5);
  center.id='papers';center.append(el('h2','','文献目录'));
  const search=el('label','search'), input=el('input');
  input.type='search'; input.placeholder='搜索题名、作者、关键词或 DOI'; input.setAttribute('aria-label',input.placeholder);
  search.append(el('span','','⌕'),input);center.append(search);
  const line=el('div','line'), count=el('span','count'), sort=el('select');
  sort.setAttribute('aria-label','排序');sort.add(new Option('年份从新到旧','new'));sort.add(new Option('年份从旧到新','old'));sort.add(new Option('原库顺序','source'));
  count.setAttribute('role','status');line.append(count,sort);
  const active=el('div','muted'), list=el('div'), pages=el('div','pag');center.append(line,active,list,pages);
  facet(right,'按年份浏览','year',years,6,true);
  const latest=years.flatMap(([year])=>articles.filter(a=>String(a.year)===year)).slice(0,10);
  const multipleYears=latest.some(a=>String(a.year)!==years[0]?.[0]);
  const recent=panel(right,multipleYears?'近年选读':'最新年份选读');
  for(const a of latest) recent.append(link(a.chinese_title || a.title,path(journal.id,paperId(a)),'itemlink'));
  const entries=articles.map(a=>({a,text:[a.title,a.chinese_title,a.doi,...(a.authors||[]),...(a.keywords||[]),...(a.categories||[])].join(' ').toLowerCase()}));
  function render() {
    const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matched=entries.filter(({a,text})=>(!state.year.size||state.year.has(String(a.year)))&&(!state.type.size||state.type.has(a.paper_type))&&(!state.topic.size||state.topic.has(subjects.get(a)))&&terms.every(t=>text.includes(t)));
    if(sort.value!=='source') matched.sort((x,y)=>(Number(y.a.year||0)-Number(x.a.year||0))*(sort.value==='new'?1:-1));
    for(const {check,key,label} of toggles)check.checked=state[key].has(label);
    count.textContent='共 '+matched.length.toLocaleString()+' 条结果';
    active.replaceChildren();
    const selected=Object.values(state).flatMap(group=>[...group]);
    if(selected.length||terms.length){
      const clear=button('清除筛选',()=>{for(const group of Object.values(state))group.clear();input.value='';page=1;render();});
      clear.className='reset'; active.append(document.createTextNode(selected.join(' · ')+'　'),clear);
    }
    list.replaceChildren();
    for(const {a} of matched.slice((page-1)*pageSize,page*pageSize)){
      const row=el('article','row');
      row.append(el('p','article-kicker',fields([subjects.get(a),a.year])));
      row.append(link(a.title,path(journal.id,paperId(a)),'paper'));
      if(a.chinese_title && a.chinese_title!==a.title) row.append(el('p','zh',a.chinese_title));
      const sub=el('p','sub');if(a.paper_type)sub.append(el('span','pill',a.paper_type));sub.append(document.createTextNode(fields([a.authors?.slice(0,3).join(', ')])));row.append(sub);
      if (typeof explorationArticleActions === 'function') explorationArticleActions(row,a,journal);
      list.append(row);
    }
    if(!matched.length)list.append(el('p','row muted','没有匹配文献，请调整筛选条件。'));
    pages.replaceChildren();
    const total=Math.ceil(matched.length/pageSize);
    if(total>1){
      function move(delta){page+=delta;render();center.scrollIntoView();}
      const prev=button('上一页',()=>move(-1)),next=button('下一页',()=>move(1));prev.disabled=page===1;next.disabled=page===total;
      pages.append(prev,el('span','count',page+' / '+total),next);
    }
  }
  for(const [node,event] of [[input,'input'],[sort,'change']])node.addEventListener(event,()=>{page=1;render();});
  render();
}
async function start(){
  const id=document.documentElement.dataset.journal;
  if(location.hostname.endsWith('.chatgpt.site') || location.hostname.endsWith('.github.io')){
    const sites={"exploration":"https://exploration-library.deed.page/","bmemat":"https://bmemat-library.deed.page/","mmr":"https://mmr-library.deed.page/","organoid-research":"https://organoid-library.deed.page/","bioactive-materials":"https://bioactive-materials.deed.page/","jiefangjun-yixue-zazhi":"https://jfjyx-library.deed.page/"};
    const canonical=new URL(sites[id]);
    canonical.search=location.search;
    canonical.hash=location.hash;
    location.replace(canonical.href);
    return;
  }
  function present(manifest,j,articles) {
    view.replaceChildren();
    if(params.has('paper')){
      view.append(link('← '+j.name+' 文献馆','./','back'));
      const a=articles.find(a=>paperId(a)===params.get('paper'));if(!a){view.append(el('p','','当前馆藏中未找到这篇文章。'));return;}
      showPaper(j,a);document.title=a.title+' · '+j.name;
    }else journalList(j,articles,manifest);
    if (location.hash === '#papers' || location.hash === '#journal-data') {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
    }
  }
  let bundled;
  if(catalog.origin!==location.origin){
    try {
      bundled=await (await read('collection.json')).json();
      present(bundled,bundled.journal,bundled.journal.articles);
      statusBox.textContent='';
    } catch {bundled=null;}
  }
  try {
    const manifest=await (await read(new URL('manifest.json',catalog),{cache:'no-cache',signal:AbortSignal.timeout(12000)})).json();
    const j=manifest.journals.find(j=>j.id===id);
    if(!j)throw Error('馆藏目录中尚无本刊。');
    const articles=await loadArticles(j);
    if(bundled && bundled.published_at===manifest.published_at && JSON.stringify(bundled.journal.articles)===JSON.stringify(articles)) return;
    const apply=()=>{statusBox.textContent='';present(manifest,j,articles);};
    if(bundled && (view.contains(document.activeElement) || window.scrollY>0)) {
      statusBox.replaceChildren(button('馆藏有更新，载入最新文献',apply));
    } else apply();
  } catch(error) {
    if(bundled) return;
    if(catalog.origin===location.origin)throw error;
    const saved=await (await read('collection.json')).json();
    present(saved,saved.journal,saved.journal.articles);
    statusBox.textContent='正在浏览本刊保存的馆藏版本（'+saved.published_at.slice(0,10)+'）。';
  }
}
start().catch(e=>statusBox.replaceChildren(document.createTextNode('暂时无法读取馆藏。'+e.message+'　'),button('重试',()=>location.reload()),link('本刊首页','./')));

