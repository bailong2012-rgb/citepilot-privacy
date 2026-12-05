function explorationCoverHero(heading, title) {
  const cover = coverArchive.find(item => item.image);
  const browse = link('浏览封面画廊', 'gallery.html', 'gallery-entry');
  title.append(browse);
  const sheet = link('', 'gallery.html?issue=' + cover.id, 'cover-hero');
  const image = el('img'); image.src = cover.image;
  image.alt = 'Exploration 第 '+cover.volume+' 卷第 '+cover.issue+' 期正封面';
  const caption = el('span', 'cover-label', cover.year+' · 第 '+cover.volume+' 卷第 '+cover.issue+' 期');
  sheet.append(image,caption);
  heading.append(title,sheet);
}
