'use strict';
function createCoverNavigator(exhibit, entries, selectCover) {
  const nav = el('div','issue-nav');
  const year = el('select');
  year.setAttribute('aria-label','跳至出版年份');
  const issues = el('div','issue-tabs');
  issues.setAttribute('role','group');
  issues.setAttribute('aria-label','按卷期翻阅');
  const counter = el('span','cover-counter');
  const first = new Map();
  entries.forEach((entry,index) => {
    if (!first.has(entry.year)) {
      first.set(entry.year,index);
      year.add(new Option(entry.year + ' 年',entry.year));
    }
  });
  year.addEventListener('change', () => selectCover(first.get(Number(year.value))));
  nav.append(year,issues,counter);exhibit.append(nav);
  let shownYear;
  return index => {
    const current = entries[index];
    if (current.year !== shownYear) {
      shownYear=current.year;year.value=String(current.year);
      issues.replaceChildren();
      const visited=new Set();
      entries.forEach((entry,i)=>{
        if (entry.year!==current.year || visited.has(entry.issue)) return;
        visited.add(entry.issue);
        const tab=button('',()=>selectCover(i)),thumb=el('img');
        tab.type='button';tab.dataset.issue=entry.issue;
        thumb.src=entry.image;thumb.alt='';
        tab.append(thumb,el('span','','第 '+entry.issue+' 期'));issues.append(tab);
      });
    }
    for(const tab of issues.children) tab.setAttribute('aria-pressed',String(Number(tab.dataset.issue)===current.issue));
    counter.textContent=(index+1)+' / '+entries.length;
    counter.setAttribute('aria-label','第 '+(index+1)+' 张，共 '+entries.length+' 张');
  };
}
