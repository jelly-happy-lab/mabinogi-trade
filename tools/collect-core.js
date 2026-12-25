/*
  [시세 모으기] 재료 시세와 경매장 전체 목록을 어떻게 받을지 정하고 결과를 정리합니다.
  깃허브에서는 collect.mjs 가, 검사할 때는 tests.html 이 부릅니다. 키와 통신은 여기서 다루지 않습니다.
  매물 목록은 남기지 않고, 아이템별로 계산한 값만 남깁니다.
*/
window.COLLECT = (function () {
  const HOUR = 36e5, DAY = 24 * HOUR;
  const DAY_MAX = 940; // 개발 단계 키는 하루 1,000번. 여유를 두고 멈춤
  const EVERY = 2 * HOUR, EVERY_NONE = 20 * HOUR; // 재료를 다시 받는 최소 간격, 매물이 없던 재료의 간격
  const CATS = "개조석, 검, 경갑옷, 기타, 기타 소모품, 기타 스크롤, 기타 장비, 기타 재료, 꼬리, 날개, 낭만농장/달빛섬, 너클, 던전 통행증, 도끼, 도면, 둔기, 듀얼건, 랜스, 로브, 마기그래프, 마기그래프 도안, 마도서, 마리오네트, 마법가루, 마비노벨, 마족 스크롤, 말풍선 스티커, 매직 크래프트, 모자/가발, 방패, 변신 메달, 보석, 분양 메달, 불타래, 뷰티 쿠폰, 생활 도구, 석궁, 수리검, 스케치, 스태프, 신발, 실린더, 아틀라틀, 악기, 알반 훈련석, 액세서리, 양손 장비, 얼굴 장식, 에이도스, 에코스톤, 염색 앰플, 오브, 옷본, 원거리 소모품, 원드, 음식, 의자/사물, 인챈트 스크롤, 장갑, 제련/블랙스미스, 제스처, 주머니, 중갑옷, 책, 천옷, 천옷/방직, 체인 블레이드, 토템, 팔리아스 유물, 퍼퓸, 페이지, 포션, 피니 펫, 핀즈비즈, 한손 장비, 핸들, 허브, 활, 힐웬 공학".split(", ");
  // 세공과 인챈트를 모으는 장비 분류
  const EQUIP = "검, 도끼, 둔기, 랜스, 활, 석궁, 아틀라틀, 듀얼건, 수리검, 너클, 스태프, 원드, 실린더, 체인 블레이드, 핸들, 오브, 마도서, 한손 장비, 양손 장비, 악기, 마리오네트, 경갑옷, 중갑옷, 천옷, 로브, 장갑, 신발, 모자/가발, 방패, 액세서리, 얼굴 장식, 날개, 꼬리, 기타 장비".split(", ");
  const BIG = ["천옷", "모자/가발", "액세서리", "신발", "장갑", "날개"]; // 쪽이 많은 장비 분류
  const EQUIP_SMALL = EQUIP.filter(c => !BIG.includes(c));
  // 이름이 모두 같아서 표시 이름으로 나눠야 하는 분류
  const BY_DISPLAY = ["옷본", "도면", "분양 메달", "변신 메달", "마기그래프", "마기그래프 도안", "스케치", "불타래"];

  // 조회할 재료와 일주일에 필요한 개수
  function names(D, C) {
    const items = D.posts.flatMap(p => C.itemsOf(D, p.id));
    const need = C.needs(D, items.map(i => ({ item: i, qty: i.limit })));
    Object.keys(D.crops).forEach(n => { delete need[n]; }); // 등급마다 이름이 다른 농장 작물은 조회하지 않음
    D.guarantees.forEach(g => { if (g.item) need[g.item] = 1; }); // 보증서 가격도 함께
    return { need, extra: new Set(D.guarantees.map(g => g.item).filter(Boolean)), direct: new Set(items.flatMap(i => Object.keys(i.mats))) };
  }

  // 다시 받을 때가 된 재료를 오래된 것부터. 같은 때 받았으면 교환 재료부터. 보증서는 처음 한 번만 받고, 그 뒤에는 전체를 받을 때 함께 새로 고침
  function due(D, C, old, now) {
    const { need, direct, extra } = names(D, C), rec = old.items || {};
    return Object.keys(need).filter(n => !rec[n] || !extra.has(n) && now - rec[n].t >= (rec[n].p === null ? EVERY_NONE : EVERY))
      .sort((a, b) => (rec[a] ? rec[a].t : 0) - (rec[b] ? rec[b].t : 0) || direct.has(b) - direct.has(a));
  }

  const usedOf = (old, now) => (old.calls || []).filter(c => now - c.t < DAY);
  const unknown = e => e.code === "OPENAPI00003" || e.code === "OPENAPI00004"; // 넥슨이 모르는 이름
  function price(C, list, need, now) {
    const r = C.buyPrice(list, need);
    return r ? { p: r.price, t: now, ...(r.enough ? {} : { few: true }) } : { p: null, t: now };
  }
  function start({ D, C, old, now }) {
    const { need } = names(D, C), calls = usedOf(old, now), items = {};
    Object.keys(need).forEach(n => { const r = (old.items || {})[n]; if (r && now - r.t < 30 * DAY) items[n] = r; });
    return { need, calls, items, left: DAY_MAX - calls.reduce((s, c) => s + c.n, 0) };
  }
  const finish = (s, now, used, stop) => {
    if (used) s.calls.push({ t: now, n: used });
    return { source: "Data based on NEXON Open API", updated: now, items: s.items, calls: s.calls, stop };
  };

  /*
    재료만 이름으로 하나씩 조회. list({ item_name }, 다음 쪽) -> { items, next }
    돌려주는 값: { items: { 이름: { p: 가격 또는 null, t: 받은 시각, few: 매물 부족 } }, calls, stop }
  */
  async function run({ D, C, old, now, list }) {
    const s = start({ D, C, old, now });
    let used = 0, stop = "";
    for (const name of due(D, C, old, now)) {
      let all = [], next = null, page = 0;
      try {
        do {
          if (used >= s.left) { stop = "LIMIT"; break; }
          used++;
          const r = await list({ item_name: name }, next);
          all = all.concat(r.items.filter(i => i.item_name === name)); next = r.next;
        } while (next && ++page < 4);
      } catch (e) { if (!unknown(e)) stop = e.code || "ERROR"; }
      if (stop) break;
      s.items[name] = price(C, all.map(i => ({ price: i.auction_price_per_unit, count: i.item_count })), s.need[name], now);
    }
    return finish(s, now, used, stop);
  }

  // 목록에서 아이템을 나누는 이름. 인챈트 스크롤은 어떤 인챈트인지까지
  function label(i) {
    if (i.auction_item_category === "인챈트 스크롤") {
      const o = (i.item_option || []).find(x => /인챈트 종류/.test(x.option_type || ""));
      if (o && o.option_value) return `${i.item_name}: ${o.option_value}`;
    }
    return BY_DISPLAY.includes(i.auction_item_category) ? i.item_display_name || i.item_name : i.item_name;
  }

  /*
    장비 한 개의 옵션을 "종류|구분|값|설명" 글자로. 화면에서 다시 나눠 보여 줌
    내구력과 숙련은 매물마다 달라서 빼고, 색상은 따로 둠. 인챈트, 세공, 개조, 에르그처럼 값이 달라지는 옵션이 없으면 빈 목록 (최저가는 market 에 있음)
  */
  const PLAIN = /^(내구력|숙련)/, WORTH = /인챈트|세공|에르그|개조|세트/;
  function optionsOf(i) {
    const list = (i.item_option || []).filter(o => o.option_type && !PLAIN.test(o.option_type) && !/색상/.test(`${o.option_type} ${o.option_sub_type || ""}`));
    if (!list.some(o => WORTH.test(o.option_type))) return [];
    const text = v => v === null || v === undefined ? "" : String(v).replace(/\|/g, "/").trim();
    return list.map(o => [o.option_type, o.option_sub_type, [text(o.option_value), text(o.option_value2)].filter(Boolean).join(" ~ "), o.option_desc].map(text).join("|"));
  }

  // 염색 앰플 한 개의 색. AUCTION(js/auction.js)의 색상 읽기를 함께 씀
  const DYE = "염색 앰플";
  function dyeOf(i) {
    const c = AUCTION.colorsOf(i)[0];
    return c ? AUCTION.hexOf(c).slice(1) : "";
  }

  // 하루에 남은 횟수로 경매장 전체를 받을 수 있는지 (지난번에 든 횟수에 여유를 더함)
  const room = (old, now) => DAY_MAX - usedOf(old, now).reduce((s, c) => s + c.n, 0);
  const canScan = (old, market, now) => room(old, now) >= ((market && market.pages) || 330) + 15;

  /*
    경매장 전체를 분류별로 받아 아이템별 최저가와 매물 수로 정리. 재료 시세도 함께 새로 계산함
    끝까지 받지 못한 분류는 지난 자료를 그대로 둠
    market: { updated, pages, cats: [{ name, t }], items: [[이름, 분류 번호, 최저가, 매물 수, 총 개수, 등록가의 중간값]] }
    gear: { cats: [{ name, t }], names: [장비 이름], opts: ["종류|구분|값|설명"], rows: [[이름 번호, 분류 번호, 최저가, 매물 수, [옵션 번호], 색상 코드]] }
      옵션이 모두 같은 장비를 한 줄로 묶음. 색상은 그중 가장 싼 매물의 것
    dye: { t, names: [이름], rows: [[이름 번호, 색상 코드, 최저가, 매물 수]], other: [색을 읽지 못한 옵션 예시] }
    only: 이 분류만 받고 나머지는 지난 자료를 둠
  */
  async function scan({ D, C, old, market, gear: hadGear, dye, now, list, only }) {
    const s = start({ D, C, old, now }), before = market || { cats: [], items: [] };
    const cats = CATS.map(name => { const o = before.cats.find(c => c.name === name); return { name, t: o && now - o.t < 30 * DAY ? o.t : 0 }; });
    let dyes = dye || { t: 0, names: [], rows: [], other: [] };
    const rows = [], mats = {}, gear = new Map(), had = hadGear || { cats: [], names: [], opts: [], rows: [] };
    const gearCats = EQUIP.map(name => { const o = had.cats.find(c => c.name === name); return { name, t: o && now - o.t < 30 * DAY ? o.t : 0 }; });
    const keep = (name, cat, min, n, opts, tint) => {
      const k = [name, cat, ...opts].join("\n"), g = gear.get(k);
      if (!g) gear.set(k, [name, cat, min, n, opts, tint]);
      else { if (min < g[2]) { g[2] = min; g[5] = tint; } g[3] += n; }
    };
    let used = 0, stop = "";
    for (let c = 0; c < CATS.length; c++) {
      const got = new Map(), seen = {}, found = [], e = EQUIP.indexOf(CATS[c]), tint = new Map(), other = new Set();
      let next = null, done = false;
      if (!stop && (!only || only.includes(CATS[c]))) try {
        do {
          if (used >= s.left) { stop = "LIMIT"; break; }
          used++;
          const r = await list({ auction_item_category: CATS[c] }, next);
          r.items.forEach(i => {
            const k = label(i), g = got.get(k) || [k, c, Infinity, 0, 0, []];
            g[2] = Math.min(g[2], i.auction_price_per_unit); g[3]++; g[4] += i.item_count; g[5].push(i.auction_price_per_unit); got.set(k, g);
            if (e >= 0) {
              const opts = optionsOf(i); // 옵션이 없는 장비는 이름별로 한 줄로 묶임
              found.push([i.item_name, e, i.auction_price_per_unit, 1, opts, opts.length ? AUCTION.colorsOf(i).slice(0, 3).map(t => AUCTION.hexOf(t).slice(1)).join("") : ""]);
            }
            if (CATS[c] === DYE) {
              const hex = dyeOf(i), k2 = i.item_name + "|" + hex, d = tint.get(k2) || [i.item_name, hex, Infinity, 0];
              if (hex) { d[2] = Math.min(d[2], i.auction_price_per_unit); d[3]++; tint.set(k2, d); }
              else if (other.size < 8) (i.item_option || []).forEach(o => other.add([o.option_type, o.option_sub_type, o.option_value].filter(Boolean).join(" ").slice(0, 60)));
            }
            if (i.item_name in s.need) (seen[i.item_name] = seen[i.item_name] || []).push({ price: i.auction_price_per_unit, count: i.item_count });
          });
          next = r.next; done = !next;
        } while (next);
      } catch (e) { if (unknown(e)) done = true; else stop = e.code || "ERROR"; }
      if (done) {
        cats[c].t = now; rows.push(...[...got.values()].map(g => [...g.slice(0, 5), g[5].sort((a, b) => a - b)[g[5].length >> 1]]));
        if (e >= 0) { gearCats[e].t = now; found.forEach(f => keep(...f)); }
        if (CATS[c] === DYE) {
          const names = [...new Set([...tint.values()].map(d => d[0]))];
          dyes = { source: "Data based on NEXON Open API", updated: now, t: now, names, rows: [...tint.values()].map(d => [names.indexOf(d[0]), ...d.slice(1)]), other: [...other].slice(0, 8) };
        }
        Object.entries(seen).forEach(([n, l]) => { mats[n] = (mats[n] || []).concat(l); });
      } else if (cats[c].t) rows.push(...before.items.filter(r => before.cats[r[1]].name === CATS[c]).map(r => [r[0], c, ...r.slice(2)]));
      if (!done && e >= 0 && gearCats[e].t) had.rows.filter(r => had.cats[r[1]].name === CATS[c]).forEach(r => keep(had.names[r[0]], e, r[2], r[3], r[4].map(o => had.opts[o]), r[5]));
    }
    Object.keys(mats).forEach(n => { s.items[n] = price(C, mats[n], s.need[n], now); });
    // 모든 분류를 끝까지 봤는데도 없던 재료는 매물 없음
    if (!stop && !only) Object.keys(s.need).filter(n => !mats[n]).forEach(n => { s.items[n] = { p: null, t: now }; });
    return { prices: finish(s, now, used, stop), market: { source: "Data based on NEXON Open API", updated: now, pages: stop || only ? before.pages || 0 : used, cats, items: rows }, gear: pack(), dye: dyes };
    // 같은 글자를 되풀이하지 않게 번호로 바꿈
    function pack() {
      const names = [], opts = [], id = (list, map, v) => { if (!map.has(v)) { map.set(v, list.length); list.push(v); } return map.get(v); }, a = new Map(), b = new Map();
      const packed = [...gear.values()].map(g => [id(names, a, g[0]), g[1], g[2], g[3], g[4].map(o => id(opts, b, o)), g[5]]);
      return { source: "Data based on NEXON Open API", cats: gearCats, names, opts, rows: packed };
    }
  }

  /*
    재료 시세를 하루에 하나씩, 그날의 가장 낮은 값으로 남김. 30일이 지난 것은 지움 (넥슨 자료 보관 기한)
    old: 지난 기록, lists: 재료 시세 묶음들. 돌려주는 값: { updated, items: { 이름: [[날짜 번호, 가격]] } }. 날짜 번호 = 1970년부터 센 한국 날짜
  */
  const dayOf = t => Math.floor((t + 9 * HOUR) / DAY);
  function history(old, lists, now) {
    const items = {}, first = dayOf(now) - 29;
    const put = (name, day, p) => {
      if (day < first || !(p > 0)) return;
      const l = items[name] = items[name] || [], had = l.find(x => x[0] === day);
      if (had) had[1] = Math.min(had[1], p); else l.push([day, p]);
    };
    Object.entries((old && old.items) || {}).forEach(([n, l]) => l.forEach(([day, p]) => put(n, day, p)));
    lists.forEach(l => Object.entries(l || {}).forEach(([n, r]) => put(n, dayOf(r.t), r.p)));
    Object.values(items).forEach(l => l.sort((a, b) => a[0] - b[0]));
    return { source: "Data based on NEXON Open API", updated: now, items };
  }

  /*
    경매장 아이템의 하루 최저가. 장비(무기, 방어구, 장신구)는 옵션마다 값이 달라 빼고, 매물이 10건 이상인 아이템과 교역 재료(need)만 새로 넣음
    한 번 넣은 아이템은 매물이 줄어도 이어서 남김. 휴대폰에서 가볍게 받도록 날짜는 한 번만 적음
    돌려주는 값: { updated, first: 첫 칸의 날짜 번호, items: { 이름: [첫날 값, 다음 날 값, ...] } }. 값이 없는 날은 0
  */
  const MANY = 10, GEAR = ["무기", "방어구", "장신구"];
  function marketHistory(old, market, need, now) {
    const today = dayOf(now), start = today - 29, all = {};
    const put = (name, day, p) => {
      if (day < start || day > today || !(p > 0)) return;
      const l = all[name] = all[name] || new Array(30).fill(0), k = day - start;
      l[k] = l[k] ? Math.min(l[k], p) : p;
    };
    Object.entries((old && old.items) || {}).forEach(([n, l]) => l.forEach((p, k) => put(n, old.first + k, p)));
    const kept = new Set(Object.keys(all));
    ((market && market.items) || []).forEach(([n, c, min, count]) => {
      const cat = market.cats[c];
      if (cat.t && !GEAR.includes(AUCTION.groupOf(cat.name)) && (count >= MANY || n in need || kept.has(n))) put(n, dayOf(cat.t), min);
    });
    // 아무 값도 없는 앞쪽 날짜와, 끝의 빈칸은 덜어 냄
    const lists = Object.values(all), skip = Math.max(0, Math.min(29, ...lists.map(l => l.findIndex(Boolean))));
    const items = Object.fromEntries(Object.entries(all).map(([n, l]) => { let end = 30; while (!l[end - 1]) end--; return [n, l.slice(skip, end)]; }));
    return { source: "Data based on NEXON Open API", updated: now, first: start + skip, items };
  }

  return { history, marketHistory, run, scan, canScan, room, due, names, label, optionsOf, CATS, EQUIP, EQUIP_SMALL, DYE, DAY_MAX };
})();
