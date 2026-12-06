'use strict';

const installWindow = document.getElementById('installer');
const installTrigger = document.querySelector('.journal-nav .install');
installTrigger.addEventListener('click', () => installWindow.showModal());
installWindow.querySelector('.install-close').addEventListener('click', () => installWindow.close());
installWindow.addEventListener('close', () => installTrigger.focus({preventScroll: true}));
installWindow.addEventListener('click', event => {
  if (event.target !== installWindow) return;
  const rect = installWindow.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) installWindow.close();
});

function explorationOverview(years, types) {
  const root = el('section', 'observatory');
  root.id = 'journal-data';
  root.setAttribute('aria-label', '期刊与馆藏数据');
  const profile = el('div', 'journal-profile');
  const config=window.libraryProfile;
  const publisher = config ? link('期刊主页 ↗',config.home) : link('Wiley 期刊主页 ↗','https://onlinelibrary.wiley.com/journal/27662098');
  publisher.target = '_blank'; publisher.rel = 'noopener';
  profile.append(el('h2', '', '期刊档案'), el('p','scope',config?.description || 'Exploration 由河南大学、中国生物物理学会纳米生物学分会与 Wiley 合作出版，关注生命科学、光学、能源与材料等领域的交叉研究。'));
  const facts = el('dl','journal-specs');
  for (const [term,value] of config?.facts || [['创刊','2021'],['在线 ISSN','2766-2098'],['主编','梁兴杰'],['执行主编','师冰洋']]) {
    const pair = el('div'); pair.append(el('dt','',term),el('dd','',value));facts.append(pair);
  }
  profile.append(facts,publisher);

  const metrics = el('div','journal-metrics');
  metrics.append(el('h2','',config && !config.metrics ? '馆藏概览' : '期刊影响力'));
  const numbers = el('div','metric-pair');
  for (const [value,label] of (config ? config.metrics || [[years.reduce((n,row)=>n+row[1],0),'篇馆藏文献'],[years.length,'个出版年份']] : null) || [['30.4','2025 影响因子'],['32.8','CiteScore']]) {
    const cell = el('div');cell.append(el('strong','',value),el('span','',label));numbers.append(cell);
  }
  const trend = el('div','impact-trend');
  for (const [year,value] of [[2024,22.5],[2025,30.4]]) {
    const row = el('div','trend-row'), track = el('span','chart-track'), fill = el('i');
    fill.style.setProperty('--fraction',value/35);track.append(fill);
    row.append(el('span','',year),track,el('b','',value));trend.append(row);
  }
  metrics.append(numbers);
  if(!config) metrics.append(el('p','chart-caption','影响因子变化'),trend);

  const archive = el('div','archive-plot'), top = el('div','chart-top'), modes = el('div','chart-switch');
  const bars = el('div','collection-bars');bars.setAttribute('aria-live','polite');
  top.append(el('h2','','馆藏分布'),modes);archive.append(top,bars);
  const configs = [['年份',[...years].reverse()],['类型',types]];
  function select(label, entries) {
    for (const b of modes.children) b.setAttribute('aria-pressed',String(b.textContent===label));
    bars.replaceChildren();
    const max = Math.max(1,...entries.map(row=>row[1]));
    for (const [name, amount] of entries) {
      const row=el('div','distribution'), track=el('span','chart-track'), fill=el('i');
      fill.style.setProperty('--fraction',amount/max);track.append(fill);
      row.append(el('span','',name),track,el('b','',amount));bars.append(row);
    }
  }
  for (const [label,entries] of configs) modes.append(button(label,()=>select(label,entries)));
  select(...configs[0]);
  archive.append(el('p','plot-note','单位为篇，按本站已收录文献统计。'));
  const source = link('指标来源 · Wiley ↗','https://onlinelibrary.wiley.com/journal/27662098');
  source.target='_blank'; source.rel='noopener'; source.className='metric-source';
  if(config){source.href=config.home;source.textContent='出版方指标 ↗';}
  if(!config || config.metrics) metrics.append(source);
  root.append(profile,metrics,archive);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){root.classList.add('on-screen');observer.disconnect();}
    });
    observer.observe(root);
  } else root.classList.add('on-screen');
  return root;
}

