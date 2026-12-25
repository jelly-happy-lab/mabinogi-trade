/*
  [계산] 화면과 상관없는 계산만 모아 둔 파일입니다.
  계산 규칙이 바뀌면 여기만 고치고, tests.html 을 열어 모두 통과하는지 확인하세요.
  값을 모르면 0이 아니라 null 로 둡니다. (모르는 재료비를 공짜로 착각하지 않도록)
*/
window.CALC = (function () {

  // 교역소의 교역품 목록 (매월 바뀌는 6티어 포함)
  function itemsOf(data, postId) {
    const post = data.posts.find(p => p.id === postId);
    const list = post.items.map(i => ({ ...i }));
    if (data.tier6[postId]) list.push({ tier: 6, season: true, ...data.tier6[postId] });
    return list.map(i => ({ ...i, post: postId, postName: post.name, key: postId + ":" + i.name }));
  }

  // 조달 방법을 고르지 않은 재료의 기본값. 직접 만드는 6티어 재료는 own, 나머지는 auto
  const defaultMode = (data, name) => data.selfMade.includes(name) || data.crops[name] ? "own" : name.startsWith("탈틴 농장") ? (data.recipes[name] ? "craft" : "own") : "auto";
  // 6티어에 드는 시즌 재료인지. 재료 준비에서 한 묶음으로 모아 보여 줌
  const isSeason = (data, name) => !!data.crops[name] || data.selfMade.includes(name) || name.startsWith("탈틴 농장") || Object.values(data.tier6).some(t => t.mats[name]);

  function modeOf(data, name, market, seen) {
    if (market.modes[name]) return market.modes[name];
    if (data.crops[name]) return "own";
    if (market.supply === "own") return data.recipes[name] && !(seen || []).includes(name) ? "craft" : "own";
    return market.supply === "buy" ? "buy" : defaultMode(data, name);
  }

  // 최대 칸 수와 무게
  function capacity(data, load) {
    const t = data.transports.find(x => x.id === load.transport);
    const p = data.partners.find(x => x.id === (t.partner ? load.partner : "none"));
    let slots = t.slots + p.slots + (load.extraSlots || 0);
    let weight = t.weight + p.weight + (load.extraWeight || 0);
    data.loadBonuses.forEach(b => {
      if (load[b.id]) { slots += b.slots; weight += b.weight; }
    });
    return { slots, weight };
  }

  /*
    재료 1개의 값.
    market = { prices: {이름: 골드}, modes: {이름: auto|buy|craft|own}, rates: {이름: 성공률%} }
    supply = 방법을 따로 고르지 않은 재료를 구하는 방식
      own 직접 준비: 만들 수 있으면 만들고 나머지는 직접 모음. 구매로 고른 재료만 골드가 듦
      buy 모두 구매, 그 밖 mix 구매와 제작 중 싼 쪽
    own(직접 획득)은 던전, 아르바이트, 채집으로 얻은 재료. 골드를 쓰지 않으므로 0
  */
  function material(data, name, market, visiting) {
    visiting = visiting || [];
    const price = market.prices[name];
    const buy = price === undefined ? null : price;
    const recipe = data.recipes[name];
    let craft = null;
    const missing = [];
    if (recipe && !visiting.includes(name)) {
      let sum = 0;
      Object.entries(recipe.mats).forEach(([m, n]) => {
        const r = material(data, m, market, visiting.concat(name));
        if (r.cost === null) missing.push(m); else sum += r.cost * n;
      });
      const rate = market.rates[name] === undefined ? 100 : market.rates[name];
      if (!missing.length && rate > 0) craft = sum / (recipe.out || 1) / (rate / 100);
    }
    const mode = modeOf(data, name, market, visiting);
    let method = mode, cost;
    if (mode === "buy" && buy === null && craft !== null && !market.modes[name]) { method = "craft"; cost = craft; } // 매물이 없으면 만듦
    else if (mode === "buy") cost = buy;
    else if (mode === "craft") cost = craft;
    else if (mode === "own") cost = 0;
    else if (craft !== null && (buy === null || craft < buy)) { method = "craft"; cost = craft; }
    else { method = "buy"; cost = buy; }
    return { buy, craft, missing, method, cost };
  }

  // 교역품 1개의 재료비
  function itemCost(data, item, market) {
    let sum = 0;
    const missing = [];
    Object.entries(item.mats).forEach(([m, n]) => {
      const r = material(data, m, market);
      if (r.cost === null) missing.push(m); else sum += r.cost * n;
    });
    return { cost: missing.length ? null : sum, missing };
  }

  // 판매 보너스는 서로 더하고, 2배 이벤트는 마지막에 곱함
  function bonus(data, b) {
    const g = data.guarantees.find(x => x.id === b.guarantee);
    const base = b.mastery + b.harmony + b.william + b.other;
    const times = b.double ? 2 : 1;
    return {
      pct: base + g.pct,
      multiplier: (1 + (base + g.pct) / 100) * times,
      withoutGuarantee: (1 + base / 100) * times,
      goldMultiplier: (1 + (base + (g.goldOut ? 0 : g.pct)) / 100) * times, // 골드에 붙는 배수
      guarantee: g
    };
  }

  const slotsFor = (qty, stack) => Math.ceil(qty / stack);

  /*
    가장 이득인 짐 찾기.
    list = [{ key, value: 1개 이득, max, stack, weight }]
    칸과 무게를 모두 지키는 조합 중 합계가 가장 큰 것을 찾음
  */
  function bestLoad(list, cap) {
    const W = Math.max(0, Math.floor(cap.weight)), S = Math.max(0, Math.floor(cap.slots));
    const width = W + 1, size = (S + 1) * width;
    let best = new Float64Array(size);
    const picks = [];
    const usable = list.filter(i => i.value > 0 && i.max > 0);
    usable.forEach(it => {
      const next = best.slice();
      const pick = new Uint16Array(size);
      const max = Math.min(it.max, S * it.stack, Math.floor(W / it.weight));
      for (let q = 1; q <= max; q++) {
        const s = slotsFor(q, it.stack), w = q * it.weight, v = q * it.value;
        for (let a = s; a <= S; a++) {
          for (let b = w; b <= W; b++) {
            const total = best[(a - s) * width + b - w] + v;
            const at = a * width + b;
            if (total > next[at]) { next[at] = total; pick[at] = q; }
          }
        }
      }
      best = next;
      picks.push(pick);
    });
    const result = {};
    let a = S, b = W;
    for (let i = usable.length - 1; i >= 0; i--) {
      const q = picks[i][a * width + b];
      if (q) {
        result[usable[i].key] = q;
        a -= slotsFor(q, usable[i].stack);
        b -= q * usable[i].weight;
      }
    }
    return result;
  }

  // 두카트 1당 함께 받는 골드
  const goldRate = (data, item) => item.season ? data.goldRate.season : data.goldRate.normal;

  /*
    한 교역소의 짐을 최대 이익으로 채움. list = [{ item, price, left }], rate = 1두카트의 가치
    이익 = 두카트 가치 + 받는 골드 - 재료비. 이익이 없는 것은 싣지 않음
    6티어는 재료비와 상관없이 먼저 싣고, 남은 자리를 최대 이익으로 채움 (재료가 비싸도 6티어를 빼지는 않음)
    돌려주는 값: { qty: {key: 개수}, out: [재료비가 더 커서 뺀 이름], unknown: [시세를 몰라 뺀 이름], tier: 모두 몰라서 티어순으로 채웠는지 }
  */
  function bestFill(data, list, market, bonuses, rate, cap) {
    const { multiplier: mul, goldMultiplier: goldMul } = bonus(data, bonuses), out = [], unknown = [], first = [];
    const rows = list.map(({ item, price, left }) => {
      const cost = itemCost(data, item, market).cost, known = price !== null && cost !== null;
      const value = known ? price * (mul * rate + goldMul * goldRate(data, item)) - cost : 0;
      if (item.season) { if (left > 0) first.push({ key: item.key, tier: item.tier, price, max: Math.floor(left), stack: item.stack, weight: item.weight }); return null; }
      if (left > 0 && !known) unknown.push(item.name); else if (left > 0 && value <= 0) out.push(item.name);
      return { key: item.key, tier: item.tier, price, value, max: Math.floor(left), stack: item.stack, weight: item.weight };
    }).filter(Boolean);
    const top = tierLoad(first, cap), rest = { ...cap };
    first.forEach(i => { const q = top[i.key] || 0; rest.slots -= slotsFor(q, i.stack); rest.weight -= q * i.weight; });
    const tier = unknown.length > 0 && unknown.length === rows.filter(r => r.max > 0).length;
    return { qty: { ...top, ...(tier ? tierLoad(rows, rest) : bestLoad(rows, rest)) }, out, unknown, tier };
  }

  // 짐 전체 결과. lines = [{ item, qty, price }], rate = 1두카트의 골드 가치(null이면 받은 골드만 셈)
  function summary(data, lines, market, bonuses, opt) {
    const bo = bonus(data, bonuses);
    let slots = 0, weight = 0, base = 0, goldBase = 0, cost = 0, count = 0;
    const noPrice = [], noCost = [];
    lines.filter(l => l.qty > 0).forEach(l => {
      count += l.qty;
      slots += slotsFor(l.qty, l.item.stack);
      weight += l.qty * l.item.weight;
      if (l.price === null) noPrice.push(l.item.name); else { base += l.price * l.qty; goldBase += l.price * l.qty * goldRate(data, l.item); }
      const c = itemCost(data, l.item, market);
      if (c.cost === null) noCost.push(l.item.name); else cost += c.cost * l.qty;
    });
    const used = count > 0 && bo.guarantee.id !== "none";
    const instant = used ? (bo.guarantee.instant || 0) : 0;
    const ducats = base * bo.multiplier + instant;
    const guaranteeGold = used ? opt.guaranteePrice : 0; // 가격 미입력이면 null
    const known = guaranteeGold !== null && !noPrice.length && !noCost.length;
    const gold = goldBase * bo.goldMultiplier, rate = opt.rate || 0; // 골드 가치를 모르면 받은 골드만 셈
    return {
      count, slots, weight, base, ducats, gold, cost, guaranteeGold, noPrice, noCost,
      profit: known ? ducats * rate + gold - cost - guaranteeGold : null,
      guaranteeGain: used && guaranteeGold !== null
        ? base * rate * (bo.multiplier - bo.withoutGuarantee) + goldBase * (bo.goldMultiplier - bo.withoutGuarantee) + instant * rate - guaranteeGold : null
    };
  }

  /*
    목적지 비교: 같은 짐을 마을마다 팔았을 때. lines = [{ item, qty }], priceAt(마을, 교역품) = 시세 또는 null
    시세를 모두 아는 마을을 많이 받는 순서로 앞에 두고, 일부만 아는 마을은 뒤에 둠 (모르는 것을 0으로 보고 순위를 매기지 않음)
    돌려주는 값: [{ town, ducats, gold, have 시세를 아는 종류, total 실은 종류, full }]
  */
  function compare(data, lines, priceAt, bonuses) {
    const load = lines.filter(l => l.qty > 0);
    return data.towns.map(town => {
      const known = load.map(l => ({ ...l, price: priceAt(town, l.item) })).filter(l => l.price !== null);
      const r = summary(data, known, { prices: {}, modes: {}, rates: {} }, bonuses, { rate: null, guaranteePrice: 0 });
      return { town, ducats: r.ducats, gold: r.gold, have: known.length, total: load.length, full: load.length > 0 && known.length === load.length };
    }).sort((a, b) => b.full - a.full || (a.full ? b.ducats - a.ducats : b.have - a.have));
  }

  /*
    교역소에서 각 마을까지 가장 빠른 길. pct = 이동 속도 증가(%)
    돌려주는 값: { 마을: { min 배를 평균만큼 기다릴 때, low 바로 탈 때, high 가장 오래 기다릴 때, ships [배] } }. 길을 모르는 교역소는 빈 값
  */
  function travel(data, from, pace, pct) {
    const T = data.travel, next = {}, link = (a, b, w) => { (next[a] = next[a] || []).push({ to: b, ...w }); };
    T.lands.forEach(l => l.roads.forEach(([a, b, m]) => { const min = m * l.pace / (pace * (1 + pct / 100)); link(a, b, { min }); link(b, a, { min }); }));
    T.ships.forEach(s => [[s.from, s.to], [s.to, s.from]].forEach(([a, b]) => link(a, b, { min: s.sail + s.wait, ship: { ...s, from: a, to: b } })));
    const best = {}, done = new Set();
    if (!next[from]) return {};
    best[from] = { min: 0, low: 0, high: 0, ships: [] };
    for (;;) {
      const at = Object.keys(best).filter(k => !done.has(k)).sort((a, b) => best[a].min - best[b].min)[0];
      if (!at) break;
      done.add(at);
      next[at].forEach(e => {
        const b = best[at], min = b.min + e.min, s = e.ship;
        if (!best[e.to] || min < best[e.to].min) best[e.to] = { min, low: b.low + (s ? s.sail : e.min), high: b.high + (s ? s.sail + s.most : e.min), ships: s ? [...b.ships, s] : b.ships };
      });
    }
    return Object.fromEntries(data.towns.filter(t => best[t]).map(t => [t, best[t]]));
  }

  /*
    일반교역: 교역품 하나를 가득 싣고 각 마을에 팔았을 때. 보너스와 보증서는 차익에만 붙음
    stock = 살 수 있는 재고 (모르면 넣지 않음), price(마을 또는 "buy", 교역품) = 시세, way = travel 의 결과, extra = 교환과 복귀에 드는 분
    돌려주는 값: { qty, cost, left 남는 칸과 무게, towns: [{ town, sell, profit, min, rate 1분당 차익 }] }
  */
  function haul(data, good, cap, price, bonuses, way, extra, stock) {
    const g = data.guarantees.find(x => x.id === bonuses.guarantee), buy = price("buy", good);
    const mul = (1 + ((bonuses.mastery || 0) + (bonuses.harmony || 0) + (bonuses.william || 0) + (bonuses.other || 0) + g.trade) / 100) * (bonuses.double ? 2 : 1);
    const qty = Math.min(Math.floor(cap.weight / good.weight), cap.slots * good.stack, stock > 0 ? stock : Infinity, good.limit || Infinity);
    const towns = data.towns.filter(t => t !== good.from && price(t, good)).map(town => {
      const sell = price(town, good), diff = (sell - buy) * qty, profit = (diff > 0 ? diff * mul : diff) + (g.instant || 0), min = way[town] ? way[town].min : null;
      return { town, sell, profit, min, rate: min === null ? null : profit / (min + extra) };
    });
    return { qty, cost: buy * qty, left: { slots: cap.slots - slotsFor(qty, good.stack), weight: cap.weight - qty * good.weight }, towns };
  }

  /*
    한 마을의 교역품을 섞어 싣기. goods 는 교역소 목록 순서(아래가 비싼 것), value(교역품) = 개당 차익
    칸을 나누는 모든 방법을 견주고, 무게가 모자라면 무게당 차익이 큰 것부터 실음. 손해인 교역품은 싣지 않음
    bottom: 목록 아래부터 채웠을 때 (비교용)
  */
  function mix(goods, cap, value) {
    const list = goods.map(g => ({ g, v: value(g) })).filter(x => x.v > 0), sum = r => r.reduce((n, x) => n + x.qty * x.v, 0), light = list.slice().sort((a, b) => b.v / b.g.weight - a.v / a.g.weight);
    let best = [], top = 0;
    const slots = new Map();
    const pack = () => { let w = cap.weight; return light.map(x => { const qty = Math.min((slots.get(x) || 0) * x.g.stack, Math.floor(w / x.g.weight)); w -= qty * x.g.weight; return { ...x, qty }; }).filter(x => x.qty); };
    (function share(i, left) {
      if (i === list.length - 1 || !list.length) { if (list.length) slots.set(list[i], left); const r = pack(), t = sum(r); if (t > top) { top = t; best = r; } return; }
      for (let n = 0; n <= left; n++) { slots.set(list[i], n); share(i + 1, left - n); }
    })(0, cap.slots);
    let s = cap.slots, w = cap.weight;
    const bottom = goods.slice().reverse().map(g => { const qty = Math.min(s * g.stack, Math.floor(w / g.weight)); s -= Math.ceil(qty / g.stack); w -= qty * g.weight; return { g, v: value(g), qty }; }).filter(x => x.qty);
    return { best, total: top, bottom, bottomTotal: sum(bottom) };
  }

  /*
    같은 마을들을 같은 횟수만큼 들르는 모든 순서. leg(출발, 도착) = { total, min }. 바로 이어서 같은 마을에 가지는 않음
    돌려주는 값: [{ stops, total, min, rate 1분당 }] 1분당 차익이 큰 순서
  */
  function routes(stops, leg) {
    const memo = {}, legOf = (a, b) => memo[a + ">" + b] = memo[a + ">" + b] || leg(a, b), out = new Map();
    const sum = r => { let total = 0, min = 0; for (let i = 1; i < r.length; i++) { const l = legOf(r[i - 1], r[i]); total += l.total; min += l.min; } return { stops: r, total, min, rate: min ? total / min : 0 }; };
    (function put(done, rest) {
      if (!rest.length) { out.set(done.join(), sum(done)); return; }
      rest.forEach((t, i) => { if (done[done.length - 1] !== t && rest.indexOf(t) === i) put([...done, t], rest.filter((_, k) => k !== i)); });
    })([], stops);
    return { now: sum(stops), all: [...out.values()].sort((a, b) => b.rate - a.rate) };
  }

  // 에린 시간(분, 0~1440). 에린 1분 = 실제 1.5초이고 한국 시간 자정에 에린도 0시. shift: 게임 시계와의 차이(에린 분)
  const erinn = (now, shift) => (((now / 1500 + (shift || 0)) % 1440) + 1440) % 1440;
  /*
    희귀 채집물의 지금 상태. at = 에린 분
    돌려주는 값: { open 지금 채집할 수 있는지, wait 열려 있으면 닫힐 때까지, 닫혀 있으면 열릴 때까지 남은 실제 초 }
  */
  function rareAt(r, at) {
    const from = r.from * 60, len = ((r.to - r.from + 24) % 24) * 60 || 1440, past = (at - from + 1440) % 1440, open = past < len;
    return { open, wait: (open ? len - past : 1440 - past) * 1.5 };
  }

  // before 때는 닫혀 있었는데 at 에는 열린 채집물 이름 (둘 다 에린 분)
  const rareOpened = (list, before, at) => list.filter(r => rareAt(r, at).open && !rareAt(r, before).open).map(r => r.name);

  // 한정품이 몇 번째로 입고된 때인지. 한국 시간 짝수 시마다 바뀜
  const restock = t => Math.floor((t + 9 * 36e5) / 72e5);

  // 배가 떠날 때까지 남은 초. 에린 1분 = 실제 1.5초
  function sailsIn(ship, now) {
    const at = now / 1500 % 1440;
    return Math.round(Math.min(...ship.leave.map(l => (l - at + 1440) % 1440)) * 1.5);
  }

  /*
    목적지 추천: 교역품 전부의 시세를 아는 마을끼리만 견줌. 기본 목적지(base)의 시세도 모두 알아야 추천함
    일부만 입력했을 때 우연히 채워진 마을을 추천하지 않게 하려는 것. 추천할 수 없으면 null
    매월 바뀌는 6티어는 아직 시세가 하나도 없으면 빼고 견줌
    minutes = 마을까지 걸리는 분을 돌려주는 함수 (모르면 null), mode 는 choose 참고
  */
  function bestTown(data, items, priceAt, bonuses, base, minutes, mode, extra) {
    const known = items.filter(i => !i.season || data.towns.some(t => priceAt(t, i) !== null));
    const full = compare(data, known.map(item => ({ item, qty: item.limit })), priceAt, bonuses).filter(r => r.full);
    return full.some(r => r.town === base) ? choose(data, full, minutes, mode, extra).town : null;
  }
  /*
    많이 받는 순서로 놓인 마을 가운데 하나를 고름
    mid 절충: 최고가의 90%(travel.good) 이상 받는 곳 중 가장 가까운 곳, fast 시간 대비: 1분에 받는 두카트가 가장 많은 곳, max 최고가
    이동 시간을 모르는 교역소는 최고가
  */
  function choose(data, full, minutes, mode, extra) {
    if (!minutes || mode === "max" || full.some(r => minutes(r.town) === null)) return full[0];
    const add = extra === undefined ? data.travel.extra : extra, best = (list, f) => list.reduce((a, b) => f(b) > f(a) ? b : a);
    if (mode === "fast") return best(full, r => r.ducats / (minutes(r.town) + add));
    return best(full.filter(r => r.ducats >= full[0].ducats * data.travel.good), r => -minutes(r.town));
  }

  // 게임 창에서 옮긴 글을 마을별 숫자로. "코르 1,234 시즌 두카트"처럼 마을 이름이 있으면 그 마을에, 숫자만 있으면 from 부터 차례대로
  function readTowns(data, text, from) {
    const out = {}, lines = String(text).split(/\r?\n/), num = t => { const m = t.match(/\d[\d,]*/); return m ? Number(m[0].replace(/,/g, "")) : null; };
    lines.forEach(line => { const town = data.towns.find(t => line.replace(/\s/g, "").includes(t.replace(/\s/g, ""))), v = num(line); if (town && v !== null) out[town] = v; });
    if (!Object.keys(out).length) (String(text).match(/\d[\d,]*/g) || []).forEach((v, i) => { const town = data.towns[data.towns.indexOf(from) + i]; if (town) out[town] = Number(v.replace(/,/g, "")); });
    return out;
  }

  // 여러 번 나르는 짐의 합계. 하나라도 모르면 합계도 모름
  function total(list) {
    const add = k => list.reduce((n, r) => n === null || r[k] === null ? null : n + r[k], 0);
    const out = { noPrice: list.flatMap(r => r.noPrice), noCost: list.flatMap(r => r.noCost) };
    ["count", "slots", "weight", "base", "ducats", "gold", "cost", "guaranteeGold", "profit", "guaranteeGain"].forEach(k => { out[k] = add(k); });
    return out;
  }

  // 몇 번째 교역 주인지. 매주 목요일 오전 7시(한국 시간)에 바뀜
  const week = now => Math.floor((now - Date.parse("2026-12-24T07:00:00+09:00")) / (7 * 864e5));

  /*
    재료 준비: 교역품에 드는 재료와, 만들 때 드는 하위 재료를 이름별로 모음
    have = {이름: 가진 개수}. 이미 가진 만큼은 빼고, 모자란 만큼만 하위 재료로 내려감
    돌려주는 값: [{ name, need 필요, short 부족, method buy|craft|own, direct 교역품에 바로 드는지, uses [쓰이는 곳] }]
  */
  function prep(data, lines, market, have) {
    const rows = {}, stock = { ...have };
    function add(name, qty, seen, use, direct) {
      const canCraft = data.recipes[name] && !seen.includes(name);
      const r = material(data, name, market, seen);
      // 시세를 모르면 만들 수 있는 것은 만들기로 봄
      const auto = modeOf(data, name, market, seen) === "auto";
      let method = auto && r.cost === null && canCraft ? "craft" : r.method;
      if (method === "craft" && !canCraft) method = "buy";
      const row = rows[name] || (rows[name] = { name, need: 0, short: 0, method, direct: false, uses: [] });
      if (!row.uses.includes(use)) row.uses.push(use);
      row.direct = row.direct || direct;
      const got = Math.min(stock[name] || 0, qty), short = qty - got;
      stock[name] = (stock[name] || 0) - got;
      row.need += qty; row.short += short;
      const rate = market.rates[name] === undefined ? 100 : market.rates[name];
      if (method === "craft" && short > 0 && rate > 0) {
        // 한 번에 여러 개가 나오면 만드는 횟수를 올림해서 셈
        const times = Math.ceil(short / (data.recipes[name].out || 1)) / (rate / 100);
        Object.entries(data.recipes[name].mats).forEach(([m, n]) => add(m, Math.ceil(times * n - 1e-9), seen.concat(name), name, false));
      }
    }
    lines.filter(l => l.qty > 0).forEach(l => Object.entries(l.item.mats).forEach(([m, n]) => add(m, n * l.qty, [], l.item.name, true)));
    return Object.values(rows);
  }

  /*
    준비 목록 전체. 상위 재료를 다 갖춰서 이제 만들 필요가 없는 하위 재료도 covered 로 남김 (목록에서 갑자기 사라지지 않게)
    순서도 아무것도 갖지 않았을 때와 같음
  */
  function prepAll(data, lines, market, have) {
    const now = prep(data, lines, market, have);
    return prep(data, lines, market, {}).map(f => now.find(r => r.name === f.name) || { ...f, need: 0, short: 0, covered: true });
  }

  const rateOf = (market, name) => (market.rates[name] === undefined ? 100 : market.rates[name]) / 100;
  // 가진 하위 재료로 지금 만들 수 있는 개수. short(모자란 개수)를 채우는 만큼까지만
  function canMake(data, have, market, name, short) {
    const r = data.recipes[name], rate = rateOf(market, name), out = r ? r.out || 1 : 0;
    if (!r || short <= 0 || rate <= 0) return 0;
    const times = Math.min(...Object.entries(r.mats).map(([m, n]) => Math.floor((have[m] || 0) / n)));
    return Math.min(Math.floor(times * out * rate), Math.ceil(short / out) * out);
  }
  /*
    qty 개를 만든 것으로 적음. 하위 재료는 가진 만큼만 뺌 (적어 두지 않은 재료로 만들 수도 있음)
    한 번에 여러 개가 나오는 것은 만드는 횟수를 올림해서 나온 만큼 더함. 돌려주는 값: { have, made, used: {재료: 뺀 개수} }
  */
  function make(data, have, market, name, qty) {
    const r = data.recipes[name], out = r.out || 1, rate = rateOf(market, name) || 1, times = Math.ceil(qty / out), next = { ...have }, used = {}, made = times * out;
    Object.entries(r.mats).forEach(([m, n]) => {
      const u = Math.min(have[m] || 0, Math.ceil(times / rate * n - 1e-9));
      if (u) { used[m] = u; next[m] = have[m] - u; if (!next[m]) delete next[m]; }
    });
    next[name] = (have[name] || 0) + made;
    return { have: next, made, used };
  }

  /*
    교역소마다 내야 하는 재료. 앞 교역소부터 가진 재료를 나눠 씀
    upto: 이 교역소까지 다 내려면 가지고 있어야 하는 개수, before: 바로 앞 교역소까지의 개수
  */
  function byPost(lines, have) {
    const used = {}, posts = [];
    lines.filter(l => l.qty > 0).forEach(l => {
      let g = posts.find(x => x.id === l.item.post);
      if (!g) posts.push(g = { id: l.item.post, title: l.item.postName, rows: [] });
      Object.entries(l.item.mats).forEach(([name, n]) => {
        let r = g.rows.find(x => x.name === name);
        if (!r) g.rows.push(r = { name, need: 0, uses: [] });
        r.need += n * l.qty; r.uses.push(l.item.name);
      });
    });
    posts.forEach(g => g.rows.forEach(r => {
      r.before = used[r.name] || 0; r.upto = used[r.name] = r.before + r.need;
      r.short = r.need - Math.min(r.need, Math.max(0, (have[r.name] || 0) - r.before));
    }));
    return posts;
  }

  // 높은 티어부터 실을 수 있는 만큼 채움. list = [{ key, tier, price, max, stack, weight }]
  function tierLoad(list, cap) {
    let slots = cap.slots, weight = cap.weight;
    const out = {};
    list.slice().sort((a, b) => b.tier - a.tier || (b.price || 0) - (a.price || 0)).forEach(i => {
      const q = Math.max(0, Math.min(i.max, slots * i.stack, Math.floor(weight / i.weight)));
      if (!q) return;
      out[i.key] = q; slots -= slotsFor(q, i.stack); weight -= q * i.weight;
    });
    return out;
  }

  // 이동 속도: 의상 세공, 로브, 30% 포션은 가장 큰 것 하나만. 신발과 교역 포션은 더함
  function speed(data, s) {
    const main = Math.max((s.level || 0) * data.outfitStep, ...data.speedMain.map(b => s[b.id] ? b.pct : 0));
    return main + data.shoes.find(x => x.id === (s.shoe || "none")).pct + data.speedAdd.reduce((n, b) => n + (s[b.id] ? b.pct : 0), 0);
  }

  // 이 교역품들을 교환할 때 재료가 몇 개 필요한지. 직접 만들 때 드는 하위 재료도 셈
  function needs(data, lines) {
    const out = {};
    const walk = (name, n, seen) => {
      out[name] = (out[name] || 0) + n;
      if (data.recipes[name] && !seen.includes(name)) Object.entries(data.recipes[name].mats).forEach(([m, c]) => walk(m, Math.ceil(n / (data.recipes[name].out || 1)) * c, seen.concat(name)));
    };
    lines.forEach(l => Object.entries(l.item.mats).forEach(([m, c]) => walk(m, l.qty * c, [])));
    return out;
  }

  // 싼 매물부터 필요한 만큼 샀을 때의 1개 가격. listings = [{ price, count }]
  function buyPrice(listings, need) {
    let rest = Math.max(1, need), sum = 0, got = 0;
    listings.slice().sort((a, b) => a.price - b.price).forEach(l => {
      const n = Math.min(rest, l.count);
      sum += n * l.price; got += n; rest -= n;
    });
    return got ? { price: Math.ceil(sum / got), enough: rest <= 0 } : null;
  }

  // 시세 추이. list = [[날짜 번호, 가격]]. gap = 마지막 날이 그 앞 날들의 평균보다 몇 % 높은지. 앞 날이 3일은 있어야 견줌
  function trend(list) {
    if (!list || !list.length) return null;
    const p = list.map(x => x[1]), last = p[p.length - 1], before = p.slice(0, -1), avg = before.reduce((s, v) => s + v, 0) / before.length;
    return { days: p.length, last, low: Math.min(...p), high: Math.max(...p), gap: before.length < 3 ? null : Math.round((last / avg - 1) * 100) };
  }

  /* 재료를 모으러 갈 곳. 농장 작물은 탈틴 농장, 획득처가 없고 상점에서 팔면 상점 */
  function placeOf(data, name) {
    if (data.crops[name]) return "탈틴 농장";
    const text = data.from[name] ? data.from[name][0] : data.shop.includes(name) ? "구매" : "?";
    return data.places.find(p => p[1].test(text))[0];
  }

  return { placeOf, trend, itemsOf, defaultMode, isSeason, needs, buyPrice, capacity, material, itemCost, bonus, bestLoad, bestFill, tierLoad, summary, compare, prepAll, canMake, make, haul, mix, routes, restock, erinn, rareAt, rareOpened, travel, sailsIn, bestTown, choose, readTowns, total, week, prep, byPost, goldRate, speed, slotsFor };
})();
