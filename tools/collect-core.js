/*
  [시세 모으기] 어떤 재료를 언제 다시 조회할지 정하고 결과를 정리합니다.
  깃허브에서는 collect.mjs 가, 검사할 때는 tests.html 이 부릅니다. 키와 통신은 여기서 다루지 않습니다.
*/
window.COLLECT = (function () {
  const HOUR = 36e5;
  const EVERY = { direct: 3 * HOUR, sub: 6 * HOUR, none: 24 * HOUR }; // 교환 재료, 제작 재료, 매물이 없던 재료
  const DAY_MAX = 900; // 개발 단계 키는 하루 1,000번. 여유를 두고 멈춤
  const SLACK = 20 * 6e4; // 깃허브 실행 시각이 조금씩 달라서 두는 여유

  // 조회할 재료와 일주일에 필요한 개수
  function names(D, C) {
    const items = D.posts.flatMap(p => C.itemsOf(D, p.id));
    return { need: C.needs(D, items.map(i => ({ item: i, qty: i.limit }))), direct: new Set(items.flatMap(i => Object.keys(i.mats))) };
  }

  // 다시 받을 때가 된 재료를 오래된 것부터
  function due(D, C, old, now) {
    const { need, direct } = names(D, C), rec = old.items || {};
    const wait = n => rec[n].p === null ? EVERY.none : direct.has(n) ? EVERY.direct : EVERY.sub;
    return Object.keys(need).filter(n => !rec[n] || now - rec[n].t >= wait(n) - SLACK)
      .sort((a, b) => (rec[a] ? rec[a].t : 0) - (rec[b] ? rec[b].t : 0) || direct.has(b) - direct.has(a));
  }

  /*
    old: 지난 결과, list(이름, 다음 쪽) -> { items, next }. 매물 목록은 저장하지 않고 계산한 가격만 남김
    돌려주는 값: { items: { 이름: { p: 가격 또는 null, t: 받은 시각, few: 매물 부족 } }, calls, stop }
  */
  async function run({ D, C, old, now, list }) {
    const { need } = names(D, C);
    const calls = (old.calls || []).filter(c => now - c.t < 24 * HOUR), items = {};
    Object.keys(need).forEach(n => { const r = (old.items || {})[n]; if (r && now - r.t < 30 * 24 * HOUR) items[n] = r; });
    let left = DAY_MAX - calls.reduce((s, c) => s + c.n, 0), used = 0, stop = "";
    for (const name of due(D, C, old, now)) {
      let all = [], next = null, page = 0;
      try {
        do {
          if (used >= left) { stop = "LIMIT"; break; }
          used++;
          const r = await list(name, next);
          all = all.concat(r.items.filter(i => i.item_name === name)); next = r.next;
        } while (next && ++page < 4);
      } catch (e) {
        // 넥슨이 모르는 이름은 매물 없음으로, 그 밖의 오류는 멈추고 지금까지 받은 것만 남김
        if (e.code !== "OPENAPI00003" && e.code !== "OPENAPI00004") stop = e.code || "ERROR";
      }
      if (stop) break;
      const r = C.buyPrice(all.map(i => ({ price: i.auction_price_per_unit, count: i.item_count })), need[name]);
      items[name] = r ? { p: r.price, t: now, ...(r.enough ? {} : { few: true }) } : { p: null, t: now };
    }
    if (used) calls.push({ t: now, n: used });
    return { source: "Data based on NEXON Open API", updated: now, items, calls, stop };
  }

  return { run, due, names };
})();
