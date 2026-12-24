// 경매장 전체를 받는 데 몇 번 호출하는지 한 번만 잽니다. 매물은 저장하지 않고 개수만 남깁니다. 재고 나면 지웁니다.
export const CATS = "개조석, 검, 경갑옷, 기타, 기타 소모품, 기타 스크롤, 기타 장비, 기타 재료, 꼬리, 날개, 낭만농장/달빛섬, 너클, 던전 통행증, 도끼, 도면, 둔기, 듀얼건, 랜스, 로브, 마기그래프, 마기그래프 도안, 마도서, 마리오네트, 마법가루, 마비노벨, 마족 스크롤, 말풍선 스티커, 매직 크래프트, 모자/가발, 방패, 변신 메달, 보석, 분양 메달, 불타래, 뷰티 쿠폰, 생활 도구, 석궁, 수리검, 스케치, 스태프, 신발, 실린더, 아틀라틀, 악기, 알반 훈련석, 액세서리, 양손 장비, 얼굴 장식, 에이도스, 에코스톤, 염색 앰플, 오브, 옷본, 원거리 소모품, 원드, 음식, 의자/사물, 인챈트 스크롤, 장갑, 제련/블랙스미스, 제스처, 주머니, 중갑옷, 책, 천옷, 천옷/방직, 체인 블레이드, 토템, 팔리아스 유물, 퍼퓸, 페이지, 포션, 피니 펫, 핀즈비즈, 한손 장비, 핸들, 허브, 활, 힐웬 공학".split(", ");

// 모든 분류의 첫 쪽부터 받고, 남은 쪽을 돌아가며 받음. max 번에서 멈춤
export async function measure(list, cats, max, mine) {
  const out = Object.fromEntries(cats.map(c => [c, { pages: 0, items: 0, done: false, names: new Set() }]));
  let queue = cats.map(c => ({ c, cursor: null })), calls = 0, stop = "";
  while (queue.length && calls < max && !stop) {
    const { c, cursor } = queue.shift(), o = out[c];
    calls++;
    try {
      const r = await list(c, cursor);
      o.pages++; o.items += r.items.length; r.items.forEach(i => o.names.add(i.item_name));
      if (r.next) queue.push({ c, cursor: r.next }); else o.done = true;
    } catch (e) {
      if (e.code === "OPENAPI00003" || e.code === "OPENAPI00004") { o.done = true; o.error = e.code; } else stop = e.code || "ERROR";
    }
  }
  const cat = Object.fromEntries(Object.entries(out).map(([c, o]) => [c, { pages: o.pages, items: o.items, names: o.names.size, mine: mine.filter(n => o.names.has(n)).length, done: o.done, error: o.error }]));
  return { calls, stop, left: queue.length, cat };
}

if (globalThis.process?.versions?.node) {
  const fs = await import("node:fs"), vm = await import("node:vm"), dir = process.argv[2];
  const key = (process.env.NEXON_API_KEY || "").trim();
  if (!key) { console.log("키 없음"); process.exit(1); }
  globalThis.window = globalThis;
  for (const f of ["../js/data.js", "../js/calc.js", "../tools/collect-core.js"]) vm.runInThisContext(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
  const prices = JSON.parse(fs.readFileSync(dir + "/prices.json", "utf8")), now = Date.now();
  // 재료 시세와 합쳐 하루 900번, 이번 측정은 300번을 넘지 않음
  const used = prices.calls.filter(c => now - c.t < 864e5).reduce((s, c) => s + c.n, 0), max = Math.min(300, 900 - used);
  let last = 0;
  const list = async (c, cursor) => {
    const gap = last + 260 - Date.now();
    if (gap > 0) await new Promise(r => setTimeout(r, gap));
    last = Date.now();
    let res, body;
    try {
      res = await fetch("https://open.api.nexon.com/mabinogi/v1/auction/list?" + new URLSearchParams(cursor ? { auction_item_category: c, cursor } : { auction_item_category: c }), { headers: { "x-nxopen-api-key": key }, signal: AbortSignal.timeout(15000) });
      body = await res.json();
    } catch { throw Object.assign(new Error("연결 실패"), { code: "NETWORK" }); }
    if (!res.ok) throw Object.assign(new Error("조회 실패"), { code: body?.error?.name || "HTTP" + res.status });
    return { items: body.auction_item || [], next: body.next_cursor || null };
  };
  const r = await measure(list, CATS, max, Object.keys(COLLECT.names(DATA, CALC).need));
  prices.calls.push({ t: now, n: r.calls });
  fs.writeFileSync(dir + "/prices.json", JSON.stringify(prices));
  fs.writeFileSync(dir + "/measure.json", JSON.stringify(r));
  console.log(`호출 ${r.calls}번, 남은 분류 ${r.left}개 ${r.stop}`);
}
