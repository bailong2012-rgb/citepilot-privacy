const sites = new Map(Object.entries({
  "exploration": "https://exploration-library.deed.page/",
  "bmemat": "https://bmemat-library.deed.page/",
  "mmr": "https://mmr-library.deed.page/",
  "organoid-research": "https://organoid-library.deed.page/",
  "bioactive-materials": "https://bioactive-materials.deed.page/",
  "jiefangjun-yixue-zazhi": "https://jfjyx-library.deed.page/"
}));
const incoming = new URLSearchParams(location.search);
const next = new URL(sites.get(incoming.get('journal')) || sites.get('exploration'));
if (incoming.has('paper')) next.searchParams.set('paper', incoming.get('paper'));
location.replace(next);
