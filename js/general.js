/*
  [한정품] 한정품을 가득 싣고 어디에 팔면 좋은지 비교합니다. 일반 교역품은 남는 칸을 채우거나 시즌 초에 등급을 올릴 때만 씁니다.
  - 기준 시세는 data.js 의 goods 와 party(상단교역). 화면에서 고친 시세를 먼저 쓰고, 한정품은 다음 입고 때, 나머지는 하루 뒤에 기준 시세로 돌아감
  - 이동 속도, 교역 마스터리, 그랜드마스터 설정은 물물교역의 세부 설정을 따라감. 운송수단과 보증서는 여기서 따로 고름
*/
(function () {
  const D = DATA, C = CALC, A = AUCTION, $ = id => document.getElementById(id), KEY = "mabi-general", DAY = 864e5;
  const fmt = n => Math.round(n).toLocaleString("ko-KR"), read = k => { try { return JSON.parse(A.load(k)) || {}; } catch (e) { return {}; } };
  const saved = read(KEY), trade = read("mabi-trade-v1");
  const S = { v: 2, transport: "elephant", car: "ship", guarantee: "none", sort: "profit", pick: "limited", to: "", stock: true, route: ["코르", "필리아", "코르"], price: {}, at: {}, ...saved };
  if (saved.v !== 2) Object.assign(S, { v: 2, transport: "elephant", sort: "profit", pick: "limited", to: "", route: ["코르", "필리아", "코르"] }); // 기본값을 한정품과 코끼리로 바꾸기 전에 저장한 것
  if (!D.transports.some(t => t.id === S.transport)) S.transport = "elephant";
  if (!D.guarantees.some(g => g.id === S.guarantee)) S.guarantee = "none";
  const ALL = [...D.goods, ...D.party];
  // 오래된 시세를 지움. 지운 것이 있으면 true
  function purge() {
    const old = Object.keys(S.price).filter(k => { const g = ALL.find(x => x.name === k.split("|")[1]), at = S.at[k] || 0; return !g || !(S.price[k] > 0) || Date.now() - at > DAY || (g.limited && C.restock(at) !== C.restock(Date.now())); });
    old.forEach(k => { delete S.price[k]; delete S.at[k]; });
    return old.length > 0;
  }
  purge();
  if (S.car !== "ship" && !D.transports.some(t => t.id === S.car)) S.car = "ship";
  if (!Array.isArray(S.route) || S.route.length < 2 || S.route.length > 7 || S.route.some(t => !D.towns.includes(t))) S.route = ["코르", "필리아", "코르"];
  const save = () => A.store(KEY, JSON.stringify(S));

  // 물물교역 설정. 아직 저장된 것이 없으면 그쪽 기본값과 같게 함 (app.js 의 defaults)
  const load = { partner: "none", grandmaster: true, ...trade.load }, bonus = { mastery: 15, ...trade.bonus }, speed = { level: 20, shoe: "none", ...trade.speed };
  const extra = trade.top && typeof trade.top.extra === "number" ? trade.top.extra : D.travel.extra;
  const typed = (t, g) => S.price[t + "|" + g.name] || null, base = (t, g) => t === "buy" ? g.buy : g.party ? g.sell[t] : g.sell[D.towns.indexOf(t)];
  const price = (t, g) => typed(t, g) || base(t, g);
  let open = "";

  // 비행범선은 걸리는 시간을 몰라서 1분당 차익을 낼 수 없음
  const party = () => S.pick === "party", carNow = () => party() ? S.car : S.transport, perMin = () => S.sort === "rate" && carNow() !== "ship";
  const capOf = id => id === "ship" ? { slots: D.ship.slots + (load.grandmaster ? 1 : 0), weight: D.ship.weight + (load.grandmaster ? 100 : 0) } : C.capacity(D, { ...load, transport: id });
  const nameOf = id => id === "ship" ? D.ship.name : D.transports.find(t => t.id === id).name;
  const by = r => perMin() ? r.rate : r.profit, stockOf = g => S.price["stock|" + g.name] || 0;
  // 교역품 하나를 그 운송수단에 가득 실었을 때. 좋은 마을부터
  function calc(g, id) {
    const T = D.transports.find(t => t.id === id) || { partner: false }, bo = { ...bonus, william: T.partner && load.partner === "william" ? bonus.william : 0, guarantee: S.guarantee };
    const h = C.haul(D, g, capOf(id), price, bo, id === "ship" ? {} : C.travel(D, g.from, T.pace, C.speed(D, speed)), extra, g.limited ? stockOf(g) : 0);
    h.towns.sort((a, b) => by(b) - by(a));
    return { g, ...h, best: h.towns[0] };
  }
  const rows = () => (party() ? D.party : D.goods.filter(g => !S.pick || (S.pick === "limited" ? g.limited : g.from === S.pick))).map(g => calc(g, carNow())).sort((a, b) => by(b.best) - by(a.best));
  const mins = (m, pre) => m === null || m === undefined ? "" : `${pre || "약 "}${Math.round(m)}분`;
  const cross = `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.500 2.500l7 7M9.500 2.500l-7 7" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/></svg>`;
  const input = (t, g) => `<span class="clearable"><input inputmode="numeric" autocomplete="off" data-price="${t}|${g.name}" aria-label="${t === "buy" ? "구매가" : t === "stock" ? "재고" : t + " 시세"}" placeholder="${t === "stock" ? "가득" : fmt(base(t, g))}" value="${typed(t, g) ? fmt(typed(t, g)) : ""}"><button type="button" data-clear tabindex="-1" aria-label="지우기">${cross}</button></span>`;

  // 한정품을 싣고 남는 칸
  function filler(r) {
    const { slots, weight } = r.left, others = D.goods.filter(g => g.from === r.g.from && !g.limited);
    if (slots < 1 || weight < 1) return "빈칸 없이 가득 실려요.";
    const space = `<b>${slots}칸, 무게 ${fmt(weight)}</b>이 남아요. `;
    if (!others.length) return space + `${r.g.from} 일반 교역품은 시세 자료가 없어서 추천하지 못해요.`;
    const m = C.mix(others, r.left, g => { const d = price(r.best.town, g) - price("buy", g); return d > 0 ? d * mul() : d; });
    return space + (m.best.length ? `${names(m.best)}를 더 실으면 ${fmt(m.total)}두카트를 더 벌어요.` : `${r.best.town}에서 차익이 남는 일반 교역품이 없어요.`);
  }
  function detail(r) {
    const top = Math.max(1, ...r.towns.map(by)), cars = [...(r.g.party ? ["ship"] : []), "elephant", "alpaca", "wagon", ...(r.g.party ? [] : ["boat"])].map(id => ({ id, r: calc(r.g, id) }));
    return `<div class="hauldetail"><p class="hint">${r.g.from}에서 ${fmt(r.qty)}개를 ${fmt(r.cost)}두카트에 사요. 한 칸에 ${r.g.stack}개, 무게 ${r.g.weight}. ${r.g.party ? `일주일에 ${fmt(r.g.limit)}개까지 살 수 있어요. 시세는 목적지로 정했을 때의 값이에요.` : `지금 시세를 입력하면 ${r.g.limited ? "다음 입고 때까지" : "하루 동안"} 그 값으로 계산해요.`}</p>
      <div class="fields"><label class="field">구매가${input("buy", r.g)}</label>${r.g.limited ? `<label class="field">남은 재고${input("stock", r.g)}</label>` : ""}</div>
      ${r.g.limited ? `<p class="filler">${filler(r)}</p>` : ""}
      <h3>운송수단 비교</h3>
      <ol class="cars">${cars.map(c => `<li class="${c.id === carNow() ? "on" : ""}"><b>${nameOf(c.id)}</b><span>${fmt(c.r.qty)}개</span><span>${c.r.best.town}${mins(c.r.best.min, " 약 ")}</span><em>${fmt(c.r.best.profit)}</em><small>${c.r.best.rate === null ? "" : `1분당 ${fmt(c.r.best.rate)}`}</small></li>`).join("")}</ol>
      <h3>마을별 차익</h3>
      <ol class="rank">${r.towns.map((x, n) => { const v = by(x); return `<li class="${n ? "" : "on"}"><b>${x.town}</b><span class="bar"><i style="width:${Math.max(0, v / top * 100).toFixed(1)}%"></i></span><span class="sum${x.profit < 0 ? " loss" : ""}">${fmt(x.profit)}</span><span class="trip">${mins(x.min)}</span>${input(x.town, r.g)}</li>`; }).join("")}</ol></div>`;
  }
  // 차익에 붙는 배수
  function mul() {
    const T = D.transports.find(t => t.id === S.transport), g0 = D.guarantees.find(x => x.id === S.guarantee);
    return (1 + ((bonus.mastery || 0) + (bonus.harmony || 0) + (T.partner && load.partner === "william" ? bonus.william || 0 : 0) + (bonus.other || 0) + g0.trade) / 100) * (bonus.double ? 2 : 1);
  }
  // 게임 목록 순서(한정품이 맨 아래)로 놓은 그 마을의 교역품
  const goodsOf = from => { const all = D.goods.filter(g => g.from === from); return [...all.filter(g => !g.limited).reverse(), ...(S.stock ? all.filter(g => g.limited) : [])]; };
  // from 에서 to 까지 섞어 실은 결과
  function leg(from, to) {
    const T = D.transports.find(t => t.id === S.transport), g0 = D.guarantees.find(x => x.id === S.guarantee), m = mul();
    const r = C.mix(goodsOf(from), C.capacity(D, { ...load, transport: S.transport }), g => { const d = price(to, g) - price("buy", g); return d > 0 ? d * m : d; }), more = r.best.length ? g0.instant || 0 : 0;
    return { from, to, ...r, total: r.total + more, bottomTotal: r.bottomTotal + more, min: (ways[from] = ways[from] || C.travel(D, from, T.pace, C.speed(D, speed)))[to].min };
  }
  let ways = {}; // 운송수단을 바꾸면 비움
  const names = l => l.map(x => `${x.g.name} <b>${fmt(x.qty)}개</b>`).join(", ");
  // 돌아보는 순서 비교
  function drawRoute() {
    const box = $("route"); box.hidden = S.pick !== "";
    if (box.hidden) return;
    const R = S.route, legs = R.slice(1).map((t, i) => R[i] === t ? null : leg(R[i], t)), ok = !legs.includes(null), res = ok ? C.routes(R, leg) : null, best = ok && res.all[0], few = [...new Set(R.slice(0, -1))].filter(t => D.goods.filter(g => g.from === t).length < 5);
    box.innerHTML = `<h2>시즌 초 등급 올리기</h2><p class="hint">실버5까지 일반교역으로 오갈 때의 차익이에요. 마을마다 차익이 가장 큰 조합을 사서 다음 마을에 팔아요.</p>
      <div class="stops">${R.map((t, i) => `<select data-stop="${i}" aria-label="${i + 1}번째 마을">${D.towns.map(x => `<option${x === t ? " selected" : ""}>${x}</option>`).join("")}</select>`).join("")}<span class="buttons">${R.length < 7 ? `<button type="button" data-route="more">마을 추가</button>` : ""}${R.length > 2 ? `<button type="button" data-route="less">마지막 삭제</button>` : ""}</span></div>
      ${ok ? `<p class="best"><b>${fmt(res.now.total)}두카트</b>, 약 <b>${Math.round(res.now.min)}분</b>, 1분당 ${fmt(res.now.rate)}</p>
      <ol class="legs">${legs.map(l => `<li><b>${l.from}에서 ${l.to}</b><span>${names(l.best) || "차익이 남는 교역품이 없어요"}</span><em>${fmt(l.total)}</em><small>약 ${Math.round(l.min)}분</small></li>`).join("")}</ol>
      ${best.rate > res.now.rate * 1.005 ? `<p class="better">같은 마을을 <b>${best.stops.join(", ")}</b> 순서로 돌면 ${fmt(best.total)}두카트, 약 ${Math.round(best.min)}분, 1분당 ${fmt(best.rate)}이에요. <button type="button" class="text" data-route="best">이 순서로 바꾸기</button></p>` : `<p class="better">같은 마을을 도는 순서 중 1분당 차익이 가장 커요.</p>`}` : `<p class="hint">같은 마을이 이어져 있어요. 다른 마을을 골라 주세요.</p>`}
      ${few.length ? `<p class="hint">${few.join(", ")}: 한정품 시세만 있어서 한정품으로만 계산했어요.</p>` : ""}<p class="hint">혼자 하는 일반교역 기준이에요. 항공교역은 교역품과 속도가 달라서 이 결과와 맞지 않아요.</p>`;
  }

  // 친구들과 도는 길: 마을마다 그 구간에서 차익이 가장 큰 물품. 물품마다 일주일에 배 한 번이므로 이미 고른 것은 빼고 다음 것을 고름
  function drawParty() {
    const box = $("party"); box.hidden = !party();
    if (box.hidden) return;
    const tour = R => { const used = new Set(), legs = R.slice(1).map((to, i) => {
      const list = D.party.filter(g => g.from === R[i] && !used.has(g.name)).map(g => { const c = calc(g, S.car); return { g, qty: c.qty, profit: c.towns.find(x => x.town === to).profit }; }).sort((a, b) => b.profit - a.profit);
      used.add(list[0].g.name);
      return { from: R[i], to, list };
    }); return { R, legs, sum: legs.reduce((n, l) => n + l.list[0].profit, 0) }; };
    const R = D.partyRoute, { legs, sum } = tour(R), best = C.routes(R, () => ({ total: 0, min: 1 })).all.map(r => tour(r.stops)).sort((a, b) => b.sum - a.sum)[0];
    box.innerHTML = `<h2>친구들과 도는 길</h2><p class="hint">${R.join(", ")}. 출발할 때마다 다음 마을을 목적지로 정한 값이에요.</p>
      <p class="best">1인 <b>${fmt(sum)}두카트</b></p>
      <ol class="legs">${legs.map(l => `<li><b>${l.from}에서 ${l.to}</b><span>${l.list[0].g.name} <b>${fmt(l.list[0].qty)}개</b><br><small>다음: ${l.list.slice(1, 3).map(x => `${x.g.name} ${fmt(x.profit)}`).join(", ")}</small></span><em>${fmt(l.list[0].profit)}</em></li>`).join("")}</ol>
      <p class="better">${best.sum - sum < 1 ? "같은 마을을 도는 순서 중 차익이 가장 커요." : `같은 마을을 <b>${best.R.join(", ")}</b> 순서로 돌면 ${fmt(best.sum - sum)}두카트 더 벌어요. 이동 시간은 비교하지 않았어요.`}</p>
      <p class="hint">상단에서 처음 판 사람의 시세가 저장되니, 먼저 도착한 사람이 물품을 하나씩 팔면 모두 그 값에 팔 수 있어요.</p>`;
  }

  // 목록 전체의 시세가 있는 마을에서만: 여러 가지를 섞을 때와 아래부터 채울 때를 견줌
  function drawMix() {
    const box = $("mix");
    box.hidden = D.goods.filter(g => g.from === S.pick).length < 5;
    if (box.hidden) return;
    const res = D.towns.filter(t => t !== S.pick).map(t => leg(S.pick, t)).map(r => ({ ...r, town: r.to, score: S.sort === "rate" ? r.total / (r.min + extra) : r.total })).sort((a, b) => b.score - a.score);
    const now = res.find(r => r.town === S.to) || res[0], gap = now.total - now.bottomTotal;
    box.innerHTML = `<h2>${S.pick}에서 섞어 싣기</h2>
      <div class="fields"><label class="field">목적지<select data-set="to"><option value="">추천 (${res[0].town})</option>${D.towns.filter(t => t !== S.pick).map(t => `<option value="${t}"${S.to === t ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>
      <div class="checks"><label><input type="checkbox" data-stock${S.stock ? " checked" : ""}>한정품 재고가 있어요</label></div>
      <dl class="mixes"><div class="on"><dt>차익이 가장 큰 조합</dt><dd><strong>${fmt(now.total)}두카트</strong><span>${names(now.best) || "차익이 남는 교역품이 없어요"}</span></dd></div>
      <div><dt>목록 아래부터 채우기</dt><dd><strong>${fmt(now.bottomTotal)}두카트</strong><span>${names(now.bottom)}</span></dd></div></dl>
      <p class="hint">${now.town}까지 약 ${Math.round(now.min)}분. ${gap > 0.5 ? `섞어 실으면 ${fmt(gap)}두카트 더 벌어요.` : "아래부터 채워도 결과가 같아요."}</p>`;
  }
  function draw() {
    ways = {};
    const list = rows();
    drawRoute(); drawMix(); drawParty(); buildSet();
    { const c = capOf(carNow()); $("cap").textContent = `${c.slots}칸, 무게 ${fmt(c.weight)}`; }
    $("groups").innerHTML = [["limited", "한정품"], ["party", "상단교역"], ["", "전체"], ...[...new Set(D.goods.map(g => g.from))].map(t => [t, t])].map(([id, t]) => `<button type="button" data-pick="${id}" aria-pressed="${S.pick === id}">${t}</button>`).join("");
    $("sort").innerHTML = `<div class="segs" role="group" aria-label="순서">${[["profit", "총 차익순"], ["rate", "1분당 차익순"]].map(([id, t]) => `<button type="button" data-sort="${id}" data-t="${t}" aria-pressed="${S.sort === id}">${t}</button>`).join("")}</div>`;
    $("when").textContent = `${D.goodsDate} 기준 시세${Object.keys(S.price).length ? `, 직접 입력 ${Object.keys(S.price).length}칸 반영` : ""}. 교역품을 누르면 마을별로 볼 수 있어요.`;
    $("list").innerHTML = `<li class="haulrow haultop" aria-hidden="true"><span>교역품</span><span>목적지</span><span class="num">적재</span><span class="num">이동</span><span class="num">차익 (두카트)</span><span class="num">1분당</span></li>` + list.map(r => `<li class="${open === r.g.name ? "open" : ""}"><button type="button" class="haulrow" data-open="${r.g.name}" aria-expanded="${open === r.g.name}"><span><b>${r.g.name}</b>${r.g.limited ? `<em class="limited">한정</em>` : ""}<small>${r.g.from} 출발</small></span><span>${r.best.town}<small>${mins(r.best.min)}</small></span><span class="num qty">${fmt(r.qty)}</span><span class="num">${mins(r.best.min)}</span><span class="num big">${fmt(r.best.profit)}</span><span class="num">${r.best.rate === null ? "" : `${fmt(r.best.rate)}<small>1분당</small>`}</span></button>${open === r.g.name ? detail(r) : ""}</li>`).join("");
  }
  function buildSet() {
    SCENE.pull(carNow());
    const sel = (k, label, list) => `<label class="field">${label}<select data-set="${k}">${list.map(([v, t]) => `<option value="${v}"${S[k] === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
    $("set").innerHTML = sel(party() ? "car" : "transport", `<span>운송수단 <small id="cap"></small></span>`, [...(party() ? [["ship", "비행범선 (항공)"]] : []), ...D.transports.map(t => [t.id, party() ? `${t.name} (행군)` : t.name])]) + sel("guarantee", "보증서", D.guarantees.map(g => [g.id, g.trade ? `${g.name} (+${g.trade}%)` : g.name]));
  }
  // 한국 시간 짝수 시마다 입고. 한국 시간은 세계 표준시보다 9시간 빠름
  function tick() {
    const left = Math.ceil((72e5 - (Date.now() + 9 * 36e5) % 72e5) / 1000), h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60;
    if (purge()) { save(); draw(); }
    $("restock").textContent = `${h ? h + "시간 " : ""}${m}분 ${String(left % 60).padStart(2, "0")}초`;
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if ("pick" in d) { S.pick = d.pick; S.to = ""; open = ""; const x = $("groups").scrollLeft; draw(); $("groups").scrollLeft = x; save(); }
    if (d.route) {
      if (d.route === "more") S.route.push(D.towns.find(t => t === "코르" && S.route[S.route.length - 1] !== t) || "필리아");
      if (d.route === "less") S.route.pop();
      if (d.route === "best") S.route = C.routes(S.route, leg).all[0].stops;
      draw(); save();
    }
    if (d.sort) { S.sort = d.sort; draw(); save(); }
    if (d.open) { open = open === d.open ? "" : d.open; draw(); const el = document.querySelector(`[data-open="${d.open}"]`); if (el) el.focus({ preventScroll: true }); }
    if ("clear" in d) { const i = b.parentElement.querySelector("input"); i.value = ""; i.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  document.addEventListener("change", e => {
    const d = e.target.dataset;
    if ("stock" in d) { S.stock = e.target.checked; draw(); save(); }
    if (d.stop) { S.route[d.stop] = e.target.value; draw(); save(); }
    if (d.set) { S[d.set] = e.target.value; draw(); save(); }
    if (d.price) {
      const v = Number(e.target.value.replace(/[^\d]/g, ""));
      if (v > 0) { S.price[d.price] = v; S.at[d.price] = Date.now(); } else { delete S.price[d.price]; delete S.at[d.price]; }
      save(); draw();
    }
  });
  // Enter 를 누르면 다음 마을 칸으로. 다시 그리면서 순서가 바뀌므로 게임 창과 같은 마을 순서로 옮김
  document.addEventListener("keydown", e => {
    const p = e.target.dataset && e.target.dataset.price;
    if (!p || e.key !== "Enter" || e.isComposing) return;
    const [t, name] = p.split("|"), g = ALL.find(x => x.name === name), order = ["buy", ...D.towns.filter(x => x !== g.from && base(x, g))], next = order[order.indexOf(t) + 1];
    e.target.blur();
    const el = next && document.querySelector(`[data-price="${next}|${name}"]`); if (el) el.focus();
  });
  window.QUICK_GO = name => {
    const g = ALL.find(x => x.name === name); if (!g) return;
    S.pick = g.party ? "party" : g.limited ? "limited" : ""; open = name; draw();
    document.querySelector(`[data-open="${name}"]`).scrollIntoView({ block: "center" });
  };
  new ResizeObserver(() => document.documentElement.style.setProperty("--top", $("strip").offsetHeight + "px")).observe($("strip"));
  SCENE.haul("limited"); SCENE.place("oasis"); SCENE.weather((trade.top || {}).weather || "");
  buildSet(); draw(); tick(); setInterval(tick, 1000);
  const first = decodeURIComponent(location.hash.slice(2)); if (first) window.QUICK_GO(first);
})();
