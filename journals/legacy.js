const sites = new Map(Object.entries({
  "exploration": "https://exploration-journal-library.goodlyforge8.chatgpt.site",
  "bmemat": "https://bmemat-journal-library.goodlyforge8.chatgpt.site",
  "organoid-research": "https://organoid-research-journal-library.goodlyforge8.chatgpt.site",
  "mmr": "https://mmr-journal-library.goodlyforge8.chatgpt.site",
  "jiefangjun-yixue-zazhi": "https://jiefangjun-yixue-zazhi-journal-library.goodlyforge8.chatgpt.site",
  "bioactive-materials": "https://bioactive-materials-journal-library.goodlyforge8.chatgpt.site"
}));
const incoming = new URLSearchParams(location.search);
const next = new URL(sites.get(incoming.get('journal')) || sites.get('exploration'));
if (incoming.has('paper')) next.searchParams.set('paper', incoming.get('paper'));
location.replace(next);
