'use strict';
const byId = id => document.getElementById(id);
const images = coverArchive.filter(item => item.image);
const years = [...new Set(coverArchive.map(item => item.year))];
const dialog = byId('reader');
let selectedYear = 0, current = 0, visible = images;
const issueText = a => a.caption || a.year+' 年 · 第 '+a.volume+' 卷第 '+a.issue+' 期';
function node(tag,text,cls) {
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function draw() {
  const wall=byId('wall');
  wall.replaceChildren();
  visible=images.filter(a=>!selectedYear||a.year===selectedYear);
  for(const btn of byId('years').children)btn.setAttribute('aria-pressed',String(btn.value===String(selectedYear)));
  for(const year of [...new Set(visible.map(a=>a.year))]) {
    const group=node('section'), shelf=node('div','','shelf');
    group.append(node('h2',String(year)),shelf);
    for(const item of visible.filter(a=>a.year===year)) {
      const card=node('a','','tile'), pic=node('img'), label=node('span',item.caption || '第 '+item.volume+' 卷 · 第 '+item.issue+' 期 · '+item.kind);
      card.href='?issue='+item.id;
      pic.src=item.image;pic.alt=issueText(item)+'封面';pic.loading='lazy';
      card.append(pic,label,node('strong',item.title));shelf.append(card);
      card.onclick=e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        e.preventDefault();history.pushState({cover:true},'',card.href);openCover(item.id);
      };
    }
    wall.append(group);
  }
  for (const group of byId('references').children) group.hidden = Boolean(selectedYear && group.dataset.year !== String(selectedYear));
}
function openCover(id) {
  current=visible.findIndex(a=>a.id===id);
  if(current<0)return;
  const item=visible[current];
  byId('art').src=item.image;byId('art').alt=issueText(item)+(item.kind||'');
  byId('issue').textContent=item.caption || issueText(item)+' · '+item.kind;
  byId('position').textContent=(current+1)+' / '+visible.length;
  byId('paper-title').textContent=item.title;
  byId('authors').textContent=item.authors || '';
  byId('article').href=item.paper || (item.doi?'https://doi.org/'+item.doi:item.landing);
  byId('article').textContent=item.doi||item.paper?'阅读封面论文 ↗':'出版方页面 ↗';
  byId('record').hidden=!item.coverDoi;
  if(item.coverDoi) byId('record').href='https://doi.org/'+item.coverDoi;
  byId('source').href=item.source;byId('source').textContent='图源 · '+item.credit;
  byId('prev').disabled=current===0;byId('next').disabled=current===visible.length-1;
  if(!dialog.open)dialog.showModal();
}
function move(step) {
  const item=visible[current+step];if(!item)return;
  history.replaceState(history.state,'','?issue='+item.id);openCover(item.id);
}
function closeReader() {
  if(history.state?.cover)history.back();
  else {history.replaceState(null,'',location.pathname);dialog.close();}
}
function syncLocation() {
  const id=new URL(location.href).searchParams.get('issue');
  if(id && images.some(a=>a.id===id)){
    if(!visible.some(a=>a.id===id)){selectedYear=0;draw();}
    openCover(id);
  }else if(dialog.open)dialog.close();
}
byId('prev').onclick=()=>move(-1);byId('next').onclick=()=>move(1);
byId('close').onclick=closeReader;dialog.oncancel=e=>{e.preventDefault();closeReader();};
dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
let startX,startY;
byId('art').addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY;},{passive:true});
byId('art').addEventListener('touchend',e=>{const pt=e.changedTouches[0],dx=pt.clientX-startX;if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(pt.clientY-startY))move(dx<0?1:-1);});
for(const year of [0,...years]){
  const btn=node('button',year?String(year):'全部年份');btn.value=year;
  btn.onclick=()=>{selectedYear=year;draw();};byId('years').append(btn);
}
const refs=byId('references');
for(const year of [...new Set(coverArchive.map(a=>a.year))]){
  const section=node('section');section.dataset.year = year;section.append(node('h3',String(year)));
  for(const a of coverArchive.filter(x=>x.year===year)){
    const row=node('p'),paper=node('a',a.title);
    paper.href=a.paper || (a.doi?'https://doi.org/'+a.doi:a.landing);paper.target='_blank';paper.rel='noopener';
    const original=node('a','出版方封面 ↗','publisher-cover');
    original.href=a.coverDoi?'https://doi.org/'+a.coverDoi:a.source;original.target='_blank';original.rel='noopener';
    row.append(node('small',a.caption || '第 '+a.volume+' 卷 · 第 '+a.issue+' 期 · '+a.kind),paper,original);section.append(row);
  }
  refs.append(section);
}
byId('summary').textContent=window.libraryProfile ? images.length+' 张已核对封面' : images.length+' 张已核对原图 · '+new Set(coverArchive.map(a=>a.volume+'-'+a.issue)).size+' 期 · '+coverArchive.length+' 条封面记录';
window.addEventListener('popstate',syncLocation);draw();syncLocation();

