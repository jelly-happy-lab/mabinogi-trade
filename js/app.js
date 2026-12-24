/*
  [화면] 입력칸을 그리고 결과를 보여 주는 파일입니다.
  숫자 계산은 calc.js, 게임 정보는 data.js 에만 둡니다.
  - build(): 교역소를 바꿨을 때처럼 입력칸 자체가 달라질 때
  - refresh(): 숫자를 입력했을 때 결과 글자만 갱신
*/
(function () {
  const D = DATA, C = CALC, KEY = "mabi-trade-v1";
  const $ = id => document.getElementById(id);

  // ---------- 저장 ----------
  const defaults = () => ({
    top: { dest: "코르", grade: "ok", rate: null, minutes: null, weather: "" },
    posts: ["pera"],
    load: { transport: "alpaca", partner: "none", grandmaster: true, cover: false, extraSlots: null, extraWeight: null },
    bonus: { mastery: 15, harmony: null, william: null, other: null, guarantee: "imp2", double: false },
    guaranteePrice: {},
    speed: { outfit: null, robe: false, potion: false, shoes: false, ship: false },
    auto: {},  // 경매장에서 받은 시세와 받은 시각. 직접 넣은 시세는 여기에 없음
    prices: {}, modes: {}, rates: {}, // 재료 시세, 사기/만들기 선택, 제작 성공률
    sell: {},  // "목적지|교역품" 별 판매 시세
    sellAt: {}, // 교역소별로 판매 시세를 마지막에 넣은 시각
    towns: {}, // 교역소마다 따로 정한 판매처. 없으면 첫 화면의 목적지
    left: {},  // 이번 주 남은 교환 횟수
    qty: {},   // 실을 개수
    hand: {},  // 실을 개수를 직접 정한 교역소. 여기에 없으면 최대 이익으로 저절로 채움
    have: {},  // 가진 재료 개수
    // tab: 보고 있는 화면. scope: load 이번 적재, week 남은 횟수 전체. view: 묶는 기준. pick: 골라 보는 묶음. week: 남은 횟수를 적은 주. base: 기본값을 바꾼 차례. sell: 판매처 비교에서 고른 교역품
    prep: { tab: "goods", scope: "load", view: "skill", pick: "", week: null, base: 1, sell: "" }
  });
  let S = defaults();
  let canSave = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) Object.keys(S).forEach(k => {
      if (Array.isArray(S[k])) { if (Array.isArray(saved[k])) S[k] = saved[k].filter(p => D.posts.some(x => x.id === p)); }
      else Object.assign(S[k], saved[k]);
    });
    // 예전의 눈 켜기, 끄기 설정을 날씨로 옮김
    if (saved && saved.top && typeof saved.top.snow === "boolean") S.top.weather = saved.top.snow ? "snow" : "clear";
    delete S.top.snow;
    // 보증서 기본값이 "사용 안 함"이던 때의 저장값은 한 번만 새 기본값으로 바꿈
    if (saved && !(saved.prep || {}).base && S.bonus.guarantee === "none") S.bonus.guarantee = "imp2";
    // 예전에 채워 둔 짐은 직접 정한 것으로 보고 바꾸지 않음
    if (saved && !saved.hand) Object.keys(S.qty).forEach(k => { if (S.qty[k] > 0) S.hand[k.split(":")[0]] = true; });
  } catch (e) { S = defaults(); }
  // 넥슨 데이터는 30일 안에 새로 받아야 해서, 오래된 자동 시세는 비움
  Object.keys(S.auto).forEach(n => { if (Date.now() - S.auto[n] > 30 * 864e5) { delete S.auto[n]; delete S.prices[n]; } });
  // 교역소 선택은 저장하지 않음. 새 창은 늘 첫 교역지인 페라로 시작하고, 같은 창에서는 새로고침하거나 경매장에 다녀와도 그대로 둠
  const PICK = "mabi-trade-posts";
  S.posts = ["pera"];
  try { S.posts = JSON.parse(sessionStorage.getItem(PICK)).filter(p => D.posts.some(x => x.id === p)); } catch (e) { S.posts = ["pera"]; }
  // 제작법이 없는 재료는 제작으로 고를 수 없음
  Object.keys(S.modes).forEach(n => { if (S.modes[n] === "craft" && !D.recipes[n]) delete S.modes[n]; });
  let quiet = false; // 다른 창의 값을 받아 그릴 때는 다시 저장하지 않음 (두 창이 주고받기를 반복하지 않게)
  function save() {
    if (quiet) return;
    try { localStorage.setItem(KEY, JSON.stringify({ ...S, posts: undefined })); } catch (e) { canSave = false; }
    try { sessionStorage.setItem(PICK, JSON.stringify(S.posts)); } catch (e) { /* 새로고침 때 페라로 돌아갈 뿐 */ }
  }

  // ---------- 도우미 ----------
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  const gold = n => n === null ? "미입력" : fmt(n);
  const chosen = () => D.posts.filter(p => S.posts.includes(p.id)).map(p => p.id); // 정해진 순서. S.posts 는 고른 순서
  const items = () => chosen().flatMap(p => C.itemsOf(D, p));

  const leftOf = i => S.left[i.key] === undefined ? i.limit : S.left[i.key];
  const qtyOf = i => S.qty[i.key] || 0;
  const destOf = post => S.towns[post] || S.top.dest; // 그 교역소의 짐을 팔 곳
  const typedAt = (town, i) => { const v = S.sell[town + "|" + i.key]; return v === undefined ? null : v; }; // 직접 넣은 판매 시세
  const sharedAt = (town, i) => (D.townPrices[town] || {})[i.name] || null; // 모두가 함께 쓰는 시세
  const typed = i => typedAt(destOf(i.post), i);
  const refOf = i => sharedAt(destOf(i.post), i) || i.ducat || null; // 함께 쓰는 시세, 없으면 참고값
  const townPrice = (town, i) => typedAt(town, i) !== null ? typedAt(town, i) : sharedAt(town, i); // 판매처 비교에는 참고값을 쓰지 않음
  const priceOf = i => typed(i) !== null ? typed(i) : refOf(i);
  const guaranteeCost = id => { const own = S.guaranteePrice[id], g = D.guarantees.find(x => x.id === id); return id === "none" ? 0 : own !== undefined && own !== null ? own : S.prices[g.item] === undefined ? null : S.prices[g.item]; };
  const market = () => ({ prices: S.prices, modes: S.modes, rates: S.rates });
  const bonuses = () => ({ ...S.bonus, harmony: S.bonus.harmony || 0, william: S.load.partner === "william" && partnerOk() ? S.bonus.william || 0 : 0, other: S.bonus.other || 0 });
  const partnerOk = () => D.transports.find(t => t.id === S.load.transport).partner;
  const lines = () => items().map(item => ({ item, qty: qtyOf(item), price: priceOf(item) }));
  const skillOf = n => (D.recipes[n] || {}).skill;
  const recipeText = r => Object.entries(r.mats).map(([m, n]) => `${m} ${n}`).join(", ") + (r.out ? ` (${r.out}개 제작)` : "");
  const shopText = n => D.shop.includes(n) ? "<small>상점 구매 가능</small>" : "";

  // 숫자 입력칸. g/k = 저장 위치, 빈칸은 "모름"
  function num(g, k, label, max) {
    const v = S[g][k];
    return `<input inputmode="decimal" autocomplete="off" data-g="${g}" data-k="${k}" data-t="num"${max ? ` data-max="${max}"` : ""} aria-label="${label}" value="${v === null || v === undefined ? "" : v.toLocaleString("ko-KR")}">`;
  }
  const field = (text, control) => `<label class="field">${text}${control}</label>`;
  const select = (g, k, options, label) => `<select data-g="${g}" data-k="${k}" aria-label="${label}">` +
    options.map(o => `<option value="${o[0]}"${String(S[g][k]) === String(o[0]) ? " selected" : ""}>${o[1]}</option>`).join("") + "</select>";
  const check = (g, k, text) => `<label><input type="checkbox" data-g="${g}" data-k="${k}"${S[g][k] ? " checked" : ""}>${text}</label>`;

  const TABS = [["goods", "교역품"], ["sell", "판매처 비교"], ["prep", "재료 준비"], ["mats", "재료 시세"], ["load", "세부 설정"]];
  const METHOD = { buy: "구매", craft: "제작", own: "직접 획득" };

  // 이름이 많으면 앞의 몇 개만
  const names3 = a => a.slice(0, 3).join(", ") + (a.length > 3 ? ` 외 ${a.length - 3}종` : "");

  // 고른 교역소의 재료와, 그 재료를 만드는 데 드는 하위 재료
  function materialNames() {
    const main = [], sub = [];
    items().forEach(i => Object.keys(i.mats).forEach(m => { if (!main.includes(m)) main.push(m); }));
    const walk = n => { if (D.recipes[n]) Object.keys(D.recipes[n].mats).forEach(m => {
      if (!main.includes(m) && !sub.includes(m)) { sub.push(m); walk(m); }
    }); };
    main.forEach(walk);
    return { main, sub };
  }

  let marketText = ""; // 경매장 시세 조회 결과

  // ---------- 입력칸 그리기 ----------
  function buildSettings() {
    $("posts").innerHTML = D.posts.map(p =>
      `<button type="button" data-post="${p.id}" aria-pressed="${S.posts.includes(p.id)}">${p.name}</button>`).join("") + `<button type="button" data-act="circuit">스카하 외 전체</button><button type="button" data-act="none">선택 해제</button>`;
    const card = (title, control) => `<label class="card"><span>${title}</span>${control}</label>`;
    $("setup").innerHTML = card(`운송수단 <i id="capText"></i>`, select("load", "transport", D.transports.map(t => [t.id, t.name]), "운송수단"))
      + card("파트너", `<b id="alone" hidden>알파카는 혼자 가요</b>` + select("load", "partner", D.partners.map(p => [p.id, p.name]), "파트너"))
      + `<label class="card tickcard"><span>그랜드마스터 상인</span><b><input type="checkbox" data-g="load" data-k="grandmaster"${S.load.grandmaster ? " checked" : ""}>+1칸, +100</b></label>`
      + card(`보증서 <i id="guaranteeText"></i>`, select("bonus", "guarantee", D.guarantees.map(g => [g.id, g.name]), "보증서"))
      + card("목적지", select("top", "dest", D.towns.map(t => [t, t]), "판매할 목적지"))
      + card("날씨", select("top", "weather", SCENE.WEATHER, "첫 화면 날씨"));

    $("load").innerHTML = `<div class="head"><h2>세부 설정</h2><span id="loadSummary"></span></div>
      <h3>적재량</h3>
      <div class="fields">
        ${field("추가 칸", num("load", "extraSlots", "그 밖의 추가 칸", 30))}
        ${field("추가 무게", num("load", "extraWeight", "그 밖의 추가 무게", 5000))}
      </div>
      <div class="checks">${D.loadBonuses.filter(b => b.id !== "grandmaster").map(b => check("load", b.id, `${b.name} (+${b.slots}칸/+${b.weight})`)).join("")}</div>
      <h3>판매 보너스</h3>
      <div class="fields">
        ${field("교역 마스터리", select("bonus", "mastery", D.masteryRanks.map((r, i) => [i, i ? `${r}랭크 (${i}%)` : r]), "교역 마스터리"))}
        ${field("펫 하모니 (0~5%)", num("bonus", "harmony", "펫 하모니 퍼센트", 5))}
        ${field("윌리엄 호감도 보너스 (%)", num("bonus", "william", "윌리엄 호감도 보너스 퍼센트", 100))}
        ${field("기타 보너스 (%)", num("bonus", "other", "그 밖의 보너스 퍼센트", 1000))}
        <span id="guaranteeField"></span>
        ${field("1두카트의 골드 가치 (선택)", num("top", "rate", "1두카트의 골드 가치"))}
      </div>
      <p class="hint">골드 가치를 비워 두면 짐을 채울 때만 1두카트를 ${D.assumedRate}골드로 봐요.</p>
      <div class="checks">${check("bonus", "double", "교역 2배 이벤트")}</div>
      <p class="hint" id="bonusText"></p>
      <h3>이동 속도와 등급</h3>
      <div class="fields">
        ${field("교역 의상 세공 효과 (%)", num("speed", "outfit", "교역 의상 세공 이동 속도 퍼센트", 100))}
        ${field("시즌 교역 등급", select("top", "grade", [["low", "실버5 미만"], ["ok", "실버5 이상"]], "시즌 교역 등급"))}
        ${field("교역 소요 시간 (분)", num("top", "minutes", "한 번 교역에 걸린 시간"))}
      </div>
      <div class="checks">${check("speed", "robe", `알파카 로브 (+${D.robeSpeed}%)`)}${D.speedBuffs.map(b => check("speed", b.id, `${b.name} (+${b.pct}%)`)).join("")}</div>
      <p class="hint">이동 속도 <b id="speedOut"></b>. 의상 세공과 알파카 로브는 높은 쪽만 적용돼요.</p>`;
    buildGuarantee();
  }

  function buildGuarantee() {
    const id = S.bonus.guarantee;
    $("guaranteeField").innerHTML = id === "none" ? "" : field("보증서 가격 (비우면 경매장 시세)", num("guaranteePrice", id, "보증서 가격"));
  }

  function buildGoods() {
    const list = items();
    $("goods").innerHTML = `<div class="head"><h2>교역품</h2><div class="buttons">
        <button type="button" data-act="tier">상위 티어부터 채우기</button>
        <button type="button" data-act="clear">비우기</button>
        <button type="button" data-act="week">횟수 초기화</button></div></div>
      <div id="messages" aria-live="polite"></div>
      ${list.length ? `<table><thead><tr><th>교역품</th><th class="num">남은 횟수</th><th class="num">판매 시세</th><th class="num">개당 재료비</th><th class="num"><span class="gainName"></span></th><th class="num">적재 수량</th></tr></thead>
        ${chosen().map(id => { const g = list.filter(i => i.post === id).sort((a, b) => b.tier - a.tier); return `<tbody><tr class="group"><th colspan="6"><div><b>${g[0].postName}</b><span data-fit="${id}"></span><span class="acts"><button type="button" class="text" data-tosell="${id}">판매처 비교</button><button type="button" class="text" data-topost="${id}">필요한 재료</button><button type="button" class="text" data-done="${id}">교환 완료</button></span></div></th></tr>
        ${g.map(i => `<tr><td class="name withpic big"><i class="pic">${ICONS.of(i.name)}</i><span class="tier t${i.tier}">T${i.tier}</span>${i.name}<small class="mats">${Object.entries(i.mats).map(([m, n]) => `<span><i>${ICONS.of(m)}</i>${m} ${n}</span>`).join("")}</small><small>무게 ${i.weight}, 한 칸 ${i.stack}개</small><small data-best="${i.key}"></small></td>
          <td class="num" data-l="남은 횟수"><input inputmode="numeric" data-g="left" data-k="${i.key}" data-t="num" data-max="${i.limit}" data-int="1" aria-label="${i.name} 남은 교환 횟수" value="${leftOf(i)}"></td>
          <td class="num" data-l="판매 시세"><input inputmode="decimal" data-sell="${i.key}" aria-label="${i.name} 판매 시세" placeholder="${refOf(i) ? fmt(refOf(i)) : "두카트"}" value="${typed(i) === null ? "" : typed(i).toLocaleString("ko-KR")}"></td>
          <td class="num" data-l="개당 재료비"><span data-cost="${i.key}"></span></td><td class="num" data-l="개당 손익"><span data-gain="${i.key}"></span><small data-ducat="${i.key}"></small></td>
          <td class="num" data-l="적재 수량"><input inputmode="numeric" data-g="qty" data-k="${i.key}" data-t="num" data-int="1" data-max="${i.limit}" aria-label="${i.name} 실을 개수" value="${qtyOf(i) || ""}"></td></tr>`).join("")}</tbody>`; }).join("")}
      </table>
      <p class="hint">시세는 보너스 적용 전 개당 가격이고, 교환 완료를 누르면 남은 횟수와 보유 재료에서 차감돼요. 남은 횟수는 매주 목요일 오전 7시에 초기화돼요.</p>` : `<p>교역소를 선택해 주세요.</p>`}`;
  }

  function buildMats() {
    const { main, sub } = materialNames();
    const row = (n, i) => {
      const r = D.recipes[n];
      return `<tr><td class="name withpic"><i class="pic">${ICONS.of(n)}</i>${n}${r ? `<small>${r.skill}: ${recipeText(r)}</small>` : ""}${shopText(n)}<small data-when="${n}"></small></td>
        <td class="num" data-l="구매가">${num("prices", n, n + " 경매장 시세")}</td>
        <td class="num" data-l="제작비"><span data-craft="${n}"></span></td>
        <td class="num" data-l="성공률 (%)">${r ? num("rates", n, n + " 제작 성공률", 100) : ""}</td>
        <td class="num wide" data-l="적용 가격"><b data-pick="${n}"></b></td></tr>`;
    };
    const body = (title, names) => names.length ? `<tbody><tr class="group"><th colspan="5"><div><b>${title}</b><span>${names.length}종</span></div></th></tr>${names.map(row).join("")}</tbody>` : "";
    $("mats").innerHTML = `<div class="head"><h2>재료 시세</h2>${main.length ? `<button type="button" data-act="market">경매장 시세 적용</button>` : ""}</div>
      <p id="marketMsg" role="status">${marketText}</p>
      ${main.length ? `<p class="hint">구매가는 필요한 수량을 낮은 가격부터 샀을 때의 평균가예요.</p>
      <table><thead><tr><th>재료</th><th class="num">구매가</th><th class="num">제작비</th><th class="num">성공률 (%)</th><th class="num wide">적용 가격</th></tr></thead>${body("교환 재료", main)}${body("제작 재료", sub)}</table>` : `<p>교역소를 선택해 주세요.</p>`}`;
  }

  // ---------- 결과 갱신 ----------
  const fillNote = {}; // 교역소별로 저절로 채울 때 뺀 교역품
  let filled = "";
  // 직접 정하지 않은 교역소의 짐을 최대 이익으로 채움. 시세나 설정이 바뀌면 다시 채움
  function autoFill() {
    const rate = S.top.rate === null ? D.assumedRate : S.top.rate, cap = C.capacity(D, S.load), ids = chosen().filter(id => !S.hand[id]);
    const now = JSON.stringify([ids, S.top.dest, S.towns, S.top.rate, S.load, S.bonus, S.left, S.sell, S.prices, S.modes, S.rates]);
    if (now === filled) return;
    filled = now;
    ids.forEach(id => {
      const list = C.itemsOf(D, id), r = fillNote[id] = C.bestFill(D, list.map(item => ({ item, price: priceOf(item), left: leftOf(item) })), market(), bonuses(), rate, cap);
      list.forEach(i => { S.qty[i.key] = r.qty[i.key] || 0; });
    });
    document.querySelectorAll('#goods [data-g="qty"]').forEach(e => { if (e !== document.activeElement) e.value = S.qty[e.dataset.k] || ""; });
  }

  function refresh() {
    autoFill();
    const M = market(), B = C.bonus(D, bonuses()), rate = S.top.rate;
    const put = (attr, key, html) => document.querySelectorAll(`[${attr}]`).forEach(e => { if (e.getAttribute(attr) === key) e.innerHTML = html; });
    const partner = document.querySelector('[data-k="partner"]');
    partner.disabled = !partnerOk();
    partner.hidden = !partnerOk();
    $("alone").hidden = partnerOk();
    partner.closest(".card").classList.toggle("off", !partnerOk());
    document.querySelector('[data-k="william"]').disabled = !(partnerOk() && S.load.partner === "william");
    $("speedOut").textContent = "+" + C.speed(D, S.speed) + "%";
    document.querySelectorAll(".gainName").forEach(e => { e.textContent = rate === null ? "개당 골드 손익" : "개당 이익"; });

    items().forEach(i => {
      const c = C.itemCost(D, i, M).cost, p = priceOf(i);
      put("data-cost", i.key, gold(c));
      const gain = p === null ? null : c === null ? null : p * B.withoutGuarantee * ((rate || 0) + C.goldRate(D, i)) - c;
      put("data-gain", i.key, gain === null ? "미입력" : `<span class="${gain < 0 ? "loss" : ""}">${fmt(gain)}</span>`);
      put("data-ducat", i.key, p === null ? "" : `${fmt(p * B.withoutGuarantee)}두카트`);
      // 다른 목적지에 더 비싼 시세를 적어 둔 적이 있으면 알려 줌
      let best = null;
      D.towns.forEach(t => { const v = S.sell[t + "|" + i.key]; if (v !== undefined && v > (typed(i) || 0) && (!best || v > best.v)) best = { t, v }; });
      put("data-best", i.key, best ? `최고 시세: ${best.t} ${fmt(best.v)}` : "");
    });

    const names = materialNames();
    names.main.concat(names.sub).forEach(n => {
      const r = C.material(D, n, M);
      if (D.recipes[n]) put("data-craft", n, r.craft === null ? "미입력" : fmt(r.craft)); else put("data-craft", n, "");
      put("data-pick", n, r.cost === null ? "" : METHOD[r.method] + " " + fmt(r.cost));
    });
    names.main.concat(names.sub).forEach(n => put("data-when", n, S.auto[n] ? "경매장 " + new Date(S.auto[n]).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : ""));
    refreshResult(M);
    save();
    notice();
  }

  function refreshResult(M) {
    const cap = C.capacity(D, S.load), L = lines(), gid = S.bonus.guarantee;
    const gp = guaranteeCost(gid), g = D.guarantees.find(x => x.id === gid);
    $("capText").textContent = `${cap.slots}칸, ${fmt(cap.weight)}`;
    $("guaranteeText").textContent = gid === "none" ? "" : `+${g.pct}%${gp === null ? "" : ", " + fmt(gp) + "골드"}`;
    // 한 번에 교역소 한 곳의 물품만 싣고 가서 팜. 보증서도 한 번에 하나씩 씀
    const loads = chosen().map(id => { const list = L.filter(l => l.item.post === id); return { id, list, sum: C.summary(D, list, M, bonuses(), { rate: S.top.rate, guaranteePrice: gp }) }; });
    loads.forEach(l => { l.over = l.sum.slots > cap.slots || l.sum.weight > cap.weight; });
    const full = loads.filter(l => l.sum.count), trips = Math.max(1, full.length);
    const R = full.length ? C.total(full.map(l => l.sum)) : C.summary(D, [], M, bonuses(), { rate: S.top.rate, guaranteePrice: 0 });
    const over = loads.filter(l => l.over).map(l => l.list[0].item.postName);
    loads.forEach(l => {
      const e = document.querySelector(`[data-fit="${l.id}"]`), way = D.posts.find(x => x.id === l.id).tunnel;
      if (e) { e.textContent = `${fmt(l.sum.slots)} / ${fmt(cap.slots)}칸, 무게 ${fmt(l.sum.weight)} / ${fmt(cap.weight)}${way ? `, 마나터널 ${way}` : ""}, ${destOf(l.id)}에 판매`; e.className = l.over ? "loss" : ""; }
      const b = document.querySelector(`[data-done="${l.id}"]`); if (b) b.disabled = !l.sum.count;
    });
    const errors = [];
    const msgs = [];
    if (S.top.grade === "low") errors.push("물물교역은 시즌 교역 등급 실버5부터 가능해요.");
    if (over.length) errors.push("적재량을 초과했어요: " + over.join(", ") + ".");
    const many = L.filter(l => l.qty > leftOf(l.item)).map(l => l.item.name);
    if (many.length) errors.push("남은 교환 횟수를 초과했어요: " + names3(many));
    if (marketText) msgs.push(`<span id="goodsMsg" role="status">${marketText}</span>`);
    else if (R.noCost.length) msgs.push(`재료 시세가 필요한 교역품 ${R.noCost.length}종 <button type="button" class="text" data-act="market">경매장 시세 적용</button>`);
    const auto = loads.filter(l => !S.hand[l.id] && fillNote[l.id]), left = auto.flatMap(l => fillNote[l.id].out), dark = auto.filter(l => !fillNote[l.id].tier).flatMap(l => fillNote[l.id].unknown);
    if (auto.length) msgs.push(auto.every(l => fillNote[l.id].tier) ? "재료 시세를 몰라서 상위 티어부터 채웠어요." : `1두카트를 ${fmt(S.top.rate === null ? D.assumedRate : S.top.rate)}골드로 보고 최대 이익으로 채웠어요.${left.length ? ` 재료비가 더 커서 뺀 교역품: ${names3(left)}.` : ""}${dark.length ? ` 시세를 몰라서 뺀 교역품: ${names3(dark)}.` : ""}`);
    if (L.some(l => l.qty > 0 && typed(l.item) === null && !sharedAt(destOf(l.item.post), l.item))) msgs.push(`판매 시세의 흐린 숫자는 참고값이에요. <button type="button" class="text" data-tosell="">마을별 시세 넣기</button>`);
    if (R.noPrice.length) msgs.push(`판매 시세를 입력하면 예상 두카트와 골드가 표시돼요. 게임의 마을별 시세 창에서 확인할 수 있어요.`);
    if (R.guaranteeGold === null) msgs.push("보증서 가격을 입력하면 차익이 계산돼요.");
    if (R.count && gid === "imp3") msgs.push("특별한 보증서의 즉시 획득 두카트는 포함하지 않았어요.");
    if (R.guaranteeGain !== null && !R.noPrice.length) {
      const B = C.bonus(D, bonuses()), more = R.ducats - R.base * B.withoutGuarantee, sum = `${fmt(Math.abs(R.guaranteeGain))}골드 ${R.guaranteeGain >= 0 ? "이득" : "손해"}`;
      msgs.push(S.top.rate === null ? `이 보증서를 쓰면 ${fmt(more)}두카트를 더 받고, 골드만 보면 ${sum}예요.` : `이 보증서를 쓰면 두카트까지 합쳐 ${sum}예요.`);
    }

    const unpriced = R.noPrice.length && R.noPrice.length === L.filter(l => l.qty > 0).length;
    // 시세를 하나도 안 넣었으면 금액 대신 교환 재료를 얼마나 준비했는지 보여 줌
    const direct = C.prep(D, L, M, S.have).filter(r => r.direct), readyText = `${direct.filter(r => r.short <= 0).length} / ${direct.length}종`;
    const showProfit = R.count && R.profit !== null && S.top.rate !== null; // 두카트까지 골드로 합칠 때만 차익을 크게 보여 줌
    const perHour = S.top.minutes > 0 && R.count ? 60 / (S.top.minutes * trips) : null;
    const amount = showProfit ? fmt(R.profit) + "골드" : R.count ? unpriced ? readyText : fmt(R.ducats) + "두카트" : "짐이 비어 있어요";
    const what = showProfit ? "예상 차익" : "예상 시즌 두카트";

    const span = f => `<span class="${f[0]}">${f[1]}</span>`;
    const fit = [
      ...(trips > 1 ? [["", `${trips}회 운송`]] : []),
      [over.length ? "bad" : "", `${fmt(R.slots)} / ${fmt(cap.slots * trips)}칸`],
      [over.length ? "bad" : "", `무게 ${fmt(R.weight)} / ${fmt(cap.weight * trips)}`]
    ];
    $("money").innerHTML = `${unpriced && !showProfit ? "교환 재료 준비" : `${[...new Set(chosen().map(destOf))].length === 1 ? destOf(chosen()[0]) + " " : ""}${what}`}<b>${what === "예상 시즌 두카트" ? amount.replace("두카트", "") : amount}</b><p>${fit.map(span).join("")}</p>`;
    // 운송 횟수와 무게는 첫 화면에 있어서 뺌. 스크롤 위치와 상관없이 늘 같은 내용을 보여 줘서 줄이 흔들리지 않게 함
    const facts = [["", unpriced && !showProfit ? "교환 재료 " + amount : amount], ...fit.slice(-2, -1).map(f => ["fit " + f[0], f[1]])];
    if (R.count && showProfit) facts.push(["", `판매 ${fmt(R.ducats)}두카트`]);
    // 시세를 모르는 재료가 있으면 공짜로 보이지 않게 알려 줌
    if (R.count) facts.push(["", !R.noCost.length ? `재료비 ${fmt(R.cost)}골드` : R.cost ? `재료비 ${fmt(R.cost)}골드 (일부 미입력)` : "재료 시세 미입력"]);
    if (R.count && gid !== "none") facts.push(["", R.guaranteeGold === null ? "보증서 가격 미입력" : `보증서${trips > 1 ? ` ${trips}장` : ""} ${fmt(R.guaranteeGold)}골드`]);
    if (R.count && !unpriced) facts.push(["", `획득 골드 ${fmt(R.gold)}`]);
    if (R.count && !showProfit && R.profit !== null) facts.push([R.profit < 0 ? "bad" : "", `골드 손익 ${fmt(R.profit)}`]);
    if (R.count && !unpriced) facts.push(["", `교환 재료 ${readyText}`]);
    if (perHour) facts.push(["", "시간당 " + (showProfit ? fmt(R.profit * perHour) + "골드" : fmt(R.ducats * perHour) + "두카트")]);
    $("numbers").innerHTML = facts.map(span).join("");
    $("errors").textContent = errors.join(" ");
    $("messages").innerHTML = msgs.map(m => `<p>${m}</p>`).join("");
    const bn = bonuses(), parts = [["교역 마스터리", bn.mastery], ["펫 하모니", bn.harmony], ["윌리엄", bn.william], ["기타", bn.other], [g.name, g.pct]].filter(x => x[1]);
    $("bonusText").textContent = `판매액과 받는 골드에 ${parts.map(x => `${x[0]} ${x[1]}%`).join(" + ") || "보너스 없음"}${parts.length > 1 ? ` = ${C.bonus(D, bn).pct}%` : ""}를 더해요.${g.instant ? ` 보증서는 ${fmt(g.instant)}두카트를 바로 더 줘요.` : ""}`.replace("보너스 없음를 더해요", "더하는 보너스가 없어요");
    $("loadSummary").textContent = `${D.transports.find(t => t.id === S.load.transport).name}, ${cap.slots}칸, 무게 ${fmt(cap.weight)}, 판매 보너스 +${C.bonus(D, bonuses()).pct}%${S.bonus.double ? ", 2배 이벤트" : ""}`;

    // 수레 위 상자: 풍경에 나오는 교역소의 짐을 높은 티어부터 한 칸에 하나씩
    const boxes = [], here = S.posts[S.posts.length - 1] || "pera";
    L.filter(l => l.qty > 0 && l.item.post === here).sort((a, b) => b.item.tier - a.item.tier).forEach(l => {
      for (let n = l.qty; n > 0 && boxes.length < 60; n -= l.item.stack) boxes.push({ tier: l.item.tier, count: Math.min(n, l.item.stack) });
    });
    SCENE.cargo(boxes, cap.slots);
    // 풍경은 마지막에 고른 교역소. 하나도 안 골랐으면 페라
    SCENE.place(here);

    drawPrep(M);
    drawRank();
  }

  // ---------- 재료 준비 ----------
  // 구매가와 제작비를 견줘 더 나은 쪽을 알려 줌
  function advice(r, M) {
    const c = C.material(D, r.name, M), link = n => `<button type="button" class="text" data-toprice="${n}">시세 입력</button>`;
    if (!D.recipes[r.name]) return c.buy === null ? `구매가 미입력 ${link(r.name)}` : `구매가 ${fmt(c.buy)}`;
    if (c.craft === null) {
      const why = c.missing.length ? c.missing : [r.name];
      return `${c.buy === null ? "" : `구매가 ${fmt(c.buy)}, `}제작비 계산에 ${names3(why)} 시세 필요 ${link(why[0])}`;
    }
    if (c.buy === null) return `제작비 ${fmt(c.craft)}, 구매가 미입력 ${link(r.name)}`;
    const best = c.craft < c.buy ? "craft" : "buy", gap = Math.abs(c.buy - c.craft), other = r.method !== best && r.method !== "own";
    return `${gap ? `<b class="${other ? "loss" : ""}">${METHOD[best]} 추천</b>, 개당 ${fmt(gap)}골드 저렴` : "구매가와 제작비가 같음"}<br>구매 ${fmt(c.buy)}, 제작 ${fmt(c.craft)}`;
  }

  const VIEWS = [["skill", "생산 스킬별"], ["post", "교역소별"], ["method", "조달 방법별"]];
  function prepGroups(rows, L) {
    if (S.prep.view === "post") {
      const how = Object.fromEntries(rows.map(r => [r.name, r.method]));
      return C.byPost(L, S.have).map(g => ({ ...g, rows: g.rows.map(r => ({ ...r, method: how[r.name] })) }));
    }
    const groups = [], last = ["탈틴 농장", "그 밖의 재료"];
    rows.forEach(r => {
      const title = S.prep.view === "method" ? METHOD[r.method] : skillOf(r.name) ? skillOf(r.name) : r.name.startsWith("탈틴 농장") ? last[0] : last[1];
      let g = groups.find(x => x.id === title);
      if (!g) groups.push(g = { id: title, title, rows: [] });
      g.rows.push({ ...r, before: 0, upto: r.need });
    });
    const order = S.prep.view === "method" ? ["제작", "구매", METHOD.own] : groups.map(g => g.id).filter(t => !last.includes(t)).sort().concat(last);
    return groups.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }

  function drawPrep(M) {
    const week = S.prep.scope === "week";
    const L = items().map(i => ({ item: i, qty: week ? leftOf(i) : qtyOf(i) })).sort((a, b) => b.item.tier - a.item.tier);
    const order = chosen();
    if (S.prep.view === "post") L.sort((a, b) => order.indexOf(a.item.post) - order.indexOf(b.item.post));
    const rows = C.prep(D, L, M, S.have), sets = prepGroups(rows, L);
    const shown = sets.some(g => g.id === S.prep.pick) ? sets.filter(g => g.id === S.prep.pick) : sets;
    const all = shown.flatMap(g => g.rows), done = list => list.filter(r => r.short <= 0).length;
    // 교환 재료를 전부 살 때와 지금 조달 방법대로 준비할 때의 차이
    const saved = rows.filter(r => r.direct).reduce((n, r) => { const c = C.material(D, r.name, M); return n + (c.buy !== null && c.cost !== null ? (c.buy - c.cost) * r.short : 0); }, 0);
    // 다시 그려도 입력하던 칸을 잃지 않게 기억해 둠. 같은 재료가 두 교역소에 나올 수 있어 몇 번째인지도 기억
    const el = document.activeElement, twins = (g, k) => [...$("prep").querySelectorAll("[data-k]")].filter(e => e.dataset.k === k && e.dataset.g === g);
    const at = el && el.closest("#prep") && el.dataset.k ? { g: el.dataset.g, k: el.dataset.k, v: el.value, pos: el.selectionStart, n: twins(el.dataset.g, el.dataset.k).indexOf(el) } : null;
    const again = el && el.closest("#prep") && ["scope", "view", "pick", "ready"].find(a => a in el.dataset), value = again && el.dataset[again];
    const seg = (attr, list, now) => list.map(([id, t]) => `<button type="button" class="seg" data-${attr}="${id}" aria-pressed="${now === id}">${t}</button>`).join("");
    const row = r => { const c = D.recipes[r.name], mode = S.modes[r.name] || C.defaultMode(D, r.name), v = C.material(D, r.name, M), both = v.buy !== null && v.craft !== null; // 둘 다 알아야 추천
      return `<tr class="${r.short <= 0 ? "ready" : ""}"><td class="name"><label class="tick"><input type="checkbox" data-ready="${r.name}" data-need="${r.upto}" data-before="${r.before}"${r.short <= 0 ? " checked" : ""}><i class="pic">${ICONS.of(r.name)}</i><span>${r.name}</span></label>${c ? `<small>${S.prep.view === "skill" ? "" : c.skill + ": "}${recipeText(c)}</small>` : ""}${shopText(r.name)}<small>사용처: ${names3(r.uses)}</small></td>
        <td class="num" data-l="필요"><span>${fmt(r.need)}</span></td>
        <td class="num" data-l="보유"><input inputmode="numeric" autocomplete="off" data-g="have" data-k="${r.name}" data-t="num" data-int="1" aria-label="${r.name} 보유 수량" value="${S.have[r.name] === undefined ? "" : fmt(S.have[r.name])}"></td>
        <td class="num" data-l="부족"><b>${r.short > 0 ? fmt(r.short) : "완료"}</b></td>
        <td class="wide" data-l="조달"><select data-g="modes" data-k="${r.name}" aria-label="${r.name} 조달 방법">${[["auto", mode === "auto" ? `${both ? "추천" : "자동"} (${METHOD[r.method]})` : both ? "추천" : "자동"], ["buy", "구매"], ...(c ? [["craft", "제작"]] : []), ["own", r.name.startsWith("탈틴 농장") ? "직접 제작" : METHOD.own]].map(o => `<option value="${o[0]}"${mode === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select><small>${advice(r, M)}</small></td></tr>`; };
    $("prep").innerHTML = `<div class="head"><h2>재료 준비</h2><div class="buttons" role="group" aria-label="준비 목록 기준">${seg("scope", [["load", "이번 적재"], ["week", "주간 전체"]], S.prep.scope)}</div></div>
      ${rows.length ? `<div class="buttons" role="group" aria-label="묶는 기준">${seg("view", VIEWS, S.prep.view)}</div>
      <div class="picks" role="group" aria-label="골라 보기">${[{ id: "", title: "전체", rows: sets.flatMap(g => g.rows) }, ...sets].map(g => `<button type="button" data-pick="${g.id}" aria-pressed="${(shown === sets ? "" : S.prep.pick) === g.id}">${g.title} <span>${done(g.rows)}/${g.rows.length}</span></button>`).join("")}</div>
      <p>${all.length}종 중 <b>${done(all)}종</b> 준비 완료${shown === sets && saved >= 1 ? `. 이대로 조달하면 교환 재료를 모두 구매할 때보다 <b>${fmt(saved)}골드</b> 절약` : ""}</p>
      <table class="prep"><thead><tr><th>재료</th><th class="num">필요</th><th class="num">보유</th><th class="num">부족</th><th class="wide">조달</th></tr></thead>
      ${shown.map(g => `<tbody><tr class="group"><th colspan="5"><div><b>${g.title}</b><span>${done(g.rows)} / ${g.rows.length}종 완료</span></div></th></tr>${g.rows.map(row).join("")}</tbody>`).join("")}</table>` : `<p>${!items().length ? "교역소를 선택해 주세요." : week ? "이번 주 교환을 모두 마쳤어요." : "교역품을 적재하면 필요한 재료가 표시돼요."}</p>`}`;
    if (at) {
      const back = twins(at.g, at.k)[at.n];
      if (back) { back.focus({ preventScroll: true }); if (back.tagName === "INPUT") { back.value = at.v; back.setSelectionRange(at.pos, at.pos); } }
    } else if (again) {
      const back = [...$("prep").querySelectorAll(`[data-${again}]`)].find(e => e.dataset[again] === value);
      if (back) back.focus({ preventScroll: true });
    }
  }

  // ---------- 판매처 비교 ----------
  const sellItems = () => chosen().flatMap(id => C.itemsOf(D, id).sort((a, b) => b.tier - a.tier));
  const nowItem = () => { const list = sellItems(); return list.find(i => i.key === S.prep.sell) || list[0]; };
  const filledTowns = i => D.towns.filter(t => typedAt(t, i) !== null).length;
  // 게임의 마을별 시세 창과 같은 순서. 교역품 하나를 고르고 열두 마을을 이어서 넣음
  function buildSell() {
    const item = nowItem();
    if (!item) { $("sell").innerHTML = `<div class="head"><h2>판매처 비교</h2></div><p>교역소를 선택해 주세요.</p>`; return; }
    S.prep.sell = item.key;
    $("sell").innerHTML = `<div class="head"><h2>판매처 비교</h2><button type="button" data-act="copy">입력한 시세 복사</button></div>
      <div id="rank"></div>
      <h3>마을별 시세 넣기</h3>
      <p class="hint">마차에서 교역품을 누르면 나오는 마을별 시세 창의 숫자를 그대로 넣어 주세요. Enter를 누르면 다음 마을로 넘어가요.</p>
      ${chosen().map(id => `<div class="picker"><b>${D.posts.find(p => p.id === id).name}</b>${sellItems().filter(i => i.post === id).map(i => `<button type="button" data-sellitem="${i.key}" aria-pressed="${i.key === item.key}"><i>${ICONS.of(i.name)}</i>${i.name}<small data-filled="${i.key}"></small></button>`).join("")}</div>`).join("")}
      <div class="towns"><p class="now"><i class="pic">${ICONS.of(item.name)}</i><b>${item.name}</b><span class="tier t${item.tier}">T${item.tier}</span><button type="button" class="text" data-act="emptysell">이 교역품 비우기</button></p>
      <div class="towngrid">${D.towns.map(t => `<label class="field">${t}<input inputmode="numeric" autocomplete="off" data-sellat="${t}|${item.key}" value="${typedAt(t, item) === null ? "" : fmt(typedAt(t, item))}" placeholder="${sharedAt(t, item) ? fmt(sharedAt(t, item)) : ""}"></label>`).join("")}</div></div>`;
    drawRank();
  }
  function drawRank() {
    if (!$("rank")) return;
    sellItems().forEach(i => { const e = document.querySelector(`[data-filled="${i.key}"]`), n = filledTowns(i); if (e) e.textContent = n ? `${n}/${D.towns.length}` : ""; });
    $("rank").innerHTML = chosen().map(id => {
      const L = lines().filter(l => l.item.post === id), list = C.compare(D, L, townPrice, bonuses()), best = list[0], here = destOf(id), at = S.sellAt[id];
      const name = D.posts.find(p => p.id === id).name, some = list.filter(r => r.have), full = list.filter(r => r.full);
      const head = `<div class="group"><div><b>${name}</b><span>${at ? `${new Date(at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}에 넣은 시세` : ""}</span></div></div>`;
      if (!best.total) return head + `<p class="hint">실은 교역품이 없어요.</p>`;
      if (!some.length) return head + `<p class="hint">실은 교역품 ${best.total}종의 마을별 시세를 넣으면 순위가 나와요.</p>`;
      const lack = L.filter(l => l.qty > 0 && !D.towns.some(t => townPrice(t, l.item) !== null)).map(l => l.item.name);
      return head + (full.length ? `<p class="best"><b>${best.town}</b>에 팔면 <b>${fmt(best.ducats)}두카트</b>, 골드 ${fmt(best.gold)}${full.length > 1 ? `. 다음으로 좋은 ${full[1].town}보다 ${fmt(best.ducats - full[1].ducats)}두카트 많아요.` : ""}</p>` : `<p class="hint">순위를 내려면 시세가 더 필요해요${lack.length ? ": " + names3(lack) : ""}.</p>`)
        + `<ol class="rank">${some.map(r => `<li class="${r.town === here ? "on" : ""}${r.full ? "" : " part"}"><b>${r.town}</b><span class="bar"><i style="width:${r.full ? Math.max(4, r.ducats / best.ducats * 100).toFixed(1) : 0}%"></i></span><span class="sum">${r.full ? fmt(r.ducats) : `${r.have} / ${r.total}종 입력`}</span>${r.town === here ? `<em>판매처</em>` : r.full ? `<button type="button" class="text" data-settown="${id}|${r.town}">여기에 팔기</button>` : "<em></em>"}</li>`).join("")}</ol>`;
    }).join("");
  }
  // 여러 칸을 한꺼번에 넣음
  function putSell(item, values) {
    Object.entries(values).forEach(([town, v]) => { S.sell[town + "|" + item.key] = v; });
    S.sellAt[item.post] = Date.now();
    buildSell(); refresh();
  }

  // ---------- 화면 전환 ----------
  function showTab(move) {
    $("tabs").innerHTML = TABS.map(([id, t]) => `<button type="button" data-tab="${id}" aria-pressed="${S.prep.tab === id}">${t}</button>`).join("");
    document.querySelectorAll("[data-page]").forEach(e => { e.hidden = e.dataset.page !== S.prep.tab; });
    if (move) toTop();
  }
  // 위에 붙은 줄 바로 아래에서 목록이 시작되게 함
  const toTop = () => scrollTo(0, $("hero").offsetHeight);

  function notice() {
    const msgs = [];
    if (new Date() >= new Date(D.tier6ValidUntil)) msgs.push("이번 달 6티어 교역품이 변경되었을 수 있어요.");
    if (!canSave) msgs.push("이 브라우저에서는 입력값이 저장되지 않아요.");
    $("notice").hidden = !msgs.length;
    $("notice").textContent = msgs.join(" ");
  }

  const weather = () => SCENE.weather(S.top.weather);

  // ---------- 버튼 ----------
  // 직접 넣은 판매 시세를 글로 복사. 모두가 함께 쓰는 시세(data.js 의 townPrices)를 만들 때 씀
  async function copySell(b) {
    const name = Object.fromEntries(D.posts.flatMap(p => C.itemsOf(D, p.id)).map(i => [i.key, i.name]));
    const rows = Object.entries(S.sell).map(([k, v]) => { const [town, key] = k.split("|"); return name[key] && `${town}, ${name[key]}, ${v}`; }).filter(Boolean);
    let done = rows.length > 0;
    if (done) try { await navigator.clipboard.writeText(`판매 시세 (${new Date().toLocaleDateString("ko-KR")})\n` + rows.join("\n")); } catch (e) { done = false; }
    b.textContent = !rows.length ? "입력한 시세가 없어요" : done ? `${rows.length}개 복사했어요` : "복사하지 못했어요";
    setTimeout(() => { if (b.isConnected) b.textContent = "입력한 시세 복사"; }, 2500);
  }

  function pick(ids) {
    S.posts = ids; marketText = "";
    document.querySelectorAll("[data-post]").forEach(b => b.setAttribute("aria-pressed", ids.includes(b.dataset.post)));
    buildGoods(); buildSell(); buildMats(); refresh();
  }

  // 높은 티어부터: 시세가 없어도 채움
  function fillTier() {
    const cap = C.capacity(D, S.load);
    chosen().forEach(id => {
      const list = items().filter(i => i.post === id);
      const best = C.tierLoad(list.map(i => ({ key: i.key, tier: i.tier, price: priceOf(i), max: Math.floor(leftOf(i)), stack: i.stack, weight: i.weight })), cap);
      list.forEach(i => { S.qty[i.key] = best[i.key] || 0; });
      S.hand[id] = true;
    });
    buildGoods(); refresh();
    if (!items().length) $("errors").textContent = "교역소를 먼저 선택해 주세요.";
    else if (AUCTION.hasKey()) loadPrices(true);
  }

  // 최대 이익으로: 직접 정한 것을 지우면 refresh 가 저절로 채움
  function fill() {
    chosen().forEach(id => { delete S.hand[id]; });
    filled = "";
    buildGoods(); refresh();
    if (!items().length) $("errors").textContent = "교역소를 먼저 선택해 주세요.";
    else if (AUCTION.hasKey()) loadPrices(true);
  }

  /*
    재료 시세를 경매장에서 받아 옴. 직접 넣은 시세는 바꾸지 않음
    auto: 짐을 채웠을 때 저절로 부름. 하루 조회 한도를 아끼려고 6시간 안에 받은 것은 다시 받지 않음
  */
  let loading = false, again = false;
  const empty = {}; // 매물이 없던 재료와 확인한 시각
  function say(t) {
    marketText = t;
    if ($("marketMsg")) $("marketMsg").textContent = t;
    if ($("goodsMsg")) $("goodsMsg").textContent = t;
  }
  // 모아 둔 시세 넣기. 직접 넣은 시세와 더 최근에 받은 시세는 그대로 둠. 넣은 재료 수를 돌려줌
  async function applyShared() {
    const items = await AUCTION.shared();
    let n = 0;
    Object.entries(items).forEach(([name, r]) => {
      if (r.p === null || Date.now() - r.t > 30 * 864e5 || (S.prices[name] !== undefined && !(S.auto[name] < r.t))) return;
      S.prices[name] = r.p; S.auto[name] = r.t; n++;
    });
    if (n) { showPrices(); refresh(); }
    return { n, any: Object.keys(items).length > 0 };
  }
  // 입력 중인 칸은 건드리지 않고 값만 바꿈
  function showPrices() {
    document.querySelectorAll('#mats [data-g="prices"]').forEach(e => { const v = S.prices[e.dataset.k]; if (e !== document.activeElement) e.value = v === undefined ? "" : v.toLocaleString("ko-KR"); });
  }

  async function loadPrices(auto) {
    if (loading) { again = true; return; }
    if (!AUCTION.hasKey()) {
      const r = await applyShared();
      say(r.n ? "재료 시세를 새로 적용했어요." : r.any ? "이미 최신 시세예요. 재료 시세는 오후 2시부터 새벽 1시 사이에 하루 네 번 바뀌어요." : "모아 둔 시세가 아직 없어요. 경매장 페이지에서 API 키를 저장하면 바로 조회할 수 있어요.");
      return refresh();
    }
    const { main, sub } = materialNames(), all = main.concat(sub), none = [], few = [], keep = auto ? 6 * 36e5 : 6e5;
    const mine = all.filter(n => S.prices[n] !== undefined && !S.auto[n]);
    const todo = all.filter(n => !mine.includes(n) && !(Date.now() - S.auto[n] < keep) && !(auto && Date.now() - empty[n] < keep));
    if (auto && !todo.length) return;
    loading = true;
    say("경매장 시세 조회 중"); refresh();
    const need = C.needs(D, items().map(i => ({ item: i, qty: leftOf(i) || i.limit })));
    let done = 0, stop = "";
    for (const n of todo) {
      say(`경매장 시세 조회 중 ${done + none.length + 1} / ${todo.length}`);
      try {
        const r = C.buyPrice((await AUCTION.exact(n)).map(i => ({ price: i.auction_price_per_unit, count: i.item_count })), need[n]);
        // 받는 동안 직접 넣었다면 그 값을 지킴
        if (S.prices[n] !== undefined && !S.auto[n]) continue;
        if (!r) { none.push(n); empty[n] = Date.now(); continue; }
        S.prices[n] = r.price; S.auto[n] = Date.now(); done++;
        if (!r.enough) few.push(n);
      } catch (e) {
        if (e.code === "OPENAPI00003" || e.code === "OPENAPI00004") { none.push(n); empty[n] = Date.now(); continue; }
        stop = e.message; break;
      }
    }
    loading = false;
    showPrices();
    say([stop, done ? `재료 시세 ${done}종 적용 완료.` : !todo.length ? "이미 최신 시세예요." : "",
      mine.length && todo.length ? `직접 입력한 ${mine.length}종은 유지했어요.` : "",
      few.length ? "매물 부족: " + few.join(", ") + "." : "", none.length ? "매물 없음: " + none.join(", ") + "." : ""].filter(Boolean).join(" "));
    refresh();
    if (again) { again = false; if (!stop) loadPrices(true); }
  }

  // 키보드로 옮겨 다닐 때만 선택 테두리를 보여 줌
  document.addEventListener("keydown", e => { if (e.key === "Tab" || e.key.startsWith("Arrow")) document.body.classList.add("keys"); });
  document.addEventListener("pointerdown", () => document.body.classList.remove("keys"));

  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.post) {
      const id = b.dataset.post;
      S.posts = S.posts.includes(id) ? S.posts.filter(p => p !== id) : S.posts.concat(id);
      pick(S.posts);
    }
    const d = b.dataset;
    if (d.act === "circuit") { pick(["karu", "oasis", "calida", "pera"]); }
    if (d.act === "none") pick([]);
    if ("tosell" in d) { S.prep.sell = (sellItems().find(i => i.post === d.tosell) || nowItem() || {}).key || ""; S.prep.tab = "sell"; buildSell(); showTab(true); save(); }
    if (d.sellitem) { S.prep.sell = d.sellitem; buildSell(); save(); const f = document.querySelector("[data-sellat]"); if (f && matchMedia("(min-width: 701px)").matches) f.focus({ preventScroll: true }); }
    if (d.settown) { const [post, town] = d.settown.split("|"); S.towns[post] = town; if (chosen().length === 1) { S.top.dest = town; S.towns = {}; buildSettings(); } buildGoods(); refresh(); }
    if (d.act === "emptysell") { const i = nowItem(); D.towns.forEach(t => { delete S.sell[t + "|" + i.key]; }); buildSell(); refresh(); }
    if (d.tab === "goods") buildGoods();
    if (d.tab === "sell") buildSell();
    if (d.tab === "goods") refresh();
    if (d.tab) { S.prep.tab = d.tab; showTab(true); save(); document.querySelector(`[data-tab="${d.tab}"]`).focus({ preventScroll: true }); }
    if (d.view) { S.prep.view = d.view; S.prep.pick = ""; refresh(); }
    if ("pick" in d) { S.prep.pick = d.pick; refresh(); if (scrollY > $("hero").offsetHeight) toTop(); }
    if (d.topost) { Object.assign(S.prep, { tab: "prep", view: "post", pick: d.topost, scope: items().some(i => i.post === d.topost && qtyOf(i)) ? "load" : "week" }); refresh(); showTab(true); }
    if (d.toprice) {
      S.prep.tab = "mats"; showTab(); save();
      const to = [...document.querySelectorAll('#mats [data-g="prices"]')].find(e => e.dataset.k === d.toprice);
      if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: "center" }); }
    }
    if (d.act === "copy") copySell(b);
    if (b.dataset.act === "tier") fillTier();
    if (b.dataset.act === "fill") fill();
    if (b.dataset.scope) { S.prep.scope = b.dataset.scope; refresh(); }
    if (b.dataset.act === "market") loadPrices();
    if (b.dataset.act === "clear") { items().forEach(i => { S.qty[i.key] = 0; S.hand[i.post] = true; }); buildGoods(); refresh(); }
    if (d.done) {
      // 교환에 쓴 재료를 보유 수량에서 뺌
      const list = items().filter(i => i.post === d.done);
      list.forEach(i => Object.entries(i.mats).forEach(([m, n]) => { if (S.have[m]) S.have[m] = Math.max(0, S.have[m] - n * qtyOf(i)); }));
      list.forEach(i => { S.left[i.key] = Math.max(0, leftOf(i) - qtyOf(i)); S.qty[i.key] = 0; });
      S.hand[d.done] = true; // 다녀온 교역소는 새 주가 될 때까지 다시 채우지 않음
      buildGoods(); refresh();
    }
    if (b.dataset.act === "week") { items().forEach(i => { delete S.left[i.key]; delete S.hand[i.post]; }); buildGoods(); refresh(); }
  });

  // 빈칸이나 숫자가 아닌 값은 null (모름)
  function read(el) {
    const t = el.value.replace(/[,\s]/g, "");
    if (t === "" || !/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
    let v = Number(t);
    if (el.dataset.int) v = Math.floor(v);
    if (el.dataset.max) v = Math.min(v, Number(el.dataset.max));
    return v;
  }
  const NUMBER_SELECTS = ["mastery"];
  document.addEventListener("input", e => {
    const el = e.target, { g, k, t, sell } = el.dataset;
    if (el.dataset.ready) {
      if (el.checked) S.have[el.dataset.ready] = Math.max(S.have[el.dataset.ready] || 0, Number(el.dataset.need));
      else if (Number(el.dataset.before)) S.have[el.dataset.ready] = Number(el.dataset.before);
      else delete S.have[el.dataset.ready];
      return refresh();
    }
    if (el.dataset.sellat) {
      const v = read(el), at = el.dataset.sellat;
      if (v === null) delete S.sell[at]; else S.sell[at] = v;
      S.sellAt[at.split("|")[1].split(":")[0]] = Date.now();
      return refresh();
    }
    if (sell) {
      const v = read(el), at = destOf(sell.split(":")[0]) + "|" + sell;
      S.sellAt[sell.split(":")[0]] = Date.now();
      if (v === null) delete S.sell[at]; else S.sell[at] = v;
    } else if (g) {
      if (el.type === "checkbox") S[g][k] = el.checked;
      else if (t === "num") {
        const v = read(el);
        // 이름으로 저장하는 목록은 빈칸이면 지우고, 고정 설정은 null 로 둠
        if (v === null && !(k in defaults()[g])) delete S[g][k]; else S[g][k] = v;
      } else S[g][k] = NUMBER_SELECTS.includes(k) ? Number(el.value) : el.value;
      if (g === "qty") S.hand[k.split(":")[0]] = true;
      if (g === "prices") delete S.auto[k]; // 직접 고친 시세
      if (k === "weather") weather();
      if (k === "guarantee") buildGuarantee();
      if (k === "dest") { S.towns = {}; buildGoods(); } // 첫 화면에서 목적지를 바꾸면 모든 교역소에 적용
    } else return;
    refresh();
  });
  // 입력을 마치면 쉼표를 넣고, 최대값을 넘긴 숫자는 고쳐서 보여 줌
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.t !== "num" && !el.dataset.sell && !el.dataset.sellat) return;
    const v = read(el);
    if (v === null && el.dataset.g === "left") {
      el.value = el.dataset.max;
    } else el.value = v === null ? "" : v.toLocaleString("ko-KR");
  });

  // 마을별 시세: Enter 는 다음 마을, 마지막 마을에서는 다음 교역품으로. 여러 줄을 붙여 넣으면 나눠 담음
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.isComposing || !e.target.dataset || !e.target.dataset.sellat) return;
    e.preventDefault();
    const all = [...document.querySelectorAll("[data-sellat]")], n = all.indexOf(e.target);
    if (n + 1 < all.length) { all[n + 1].focus(); all[n + 1].select(); return; }
    const list = sellItems(), next = list[list.findIndex(i => i.key === S.prep.sell) + 1];
    if (!next) return e.target.blur();
    S.prep.sell = next.key; buildSell(); save();
    document.querySelector("[data-sellat]").focus({ preventScroll: true });
  });
  document.addEventListener("paste", e => {
    const at = e.target.dataset && e.target.dataset.sellat, text = at && e.clipboardData.getData("text"), got = at ? C.readTowns(D, text, at.split("|")[0]) : {};
    if (Object.keys(got).length < 2) return; // 숫자 하나는 그대로 붙여 넣음
    e.preventDefault(); putSell(nowItem(), got);
  });

  // 표 제목이 위에 붙은 줄 바로 아래에 멈추도록 줄의 높이를 알려 줌
  new ResizeObserver(() => document.documentElement.style.setProperty("--top", $("strip").offsetHeight + "px")).observe($("strip"));

  // 새 교역 주가 되면 남은 횟수를 되돌림
  function newWeek() {
    const now = C.week(Date.now());
    if (S.prep.week === now) return false;
    if (S.prep.week !== null) { S.left = {}; S.hand = {}; }
    S.prep.week = now;
    return true;
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && newWeek()) { buildGoods(); refresh(); } });

  // 다른 창에서 고친 값을 이 창에도 반영해서, 두 창이 서로의 값을 덮어쓰지 않게 함. 고른 교역소와 보던 탭은 창마다 따로
  window.addEventListener("storage", e => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const other = JSON.parse(e.newValue), mine = { posts: S.posts, prep: S.prep };
      S = Object.assign(defaults(), other, { posts: mine.posts, prep: { ...mine.prep, week: other.prep.week } });
    } catch (x) { return; }
    buildSettings(); buildGoods(); buildSell(); buildMats(); quiet = true; filled = ""; refresh(); quiet = false; weather();
  });

  newWeek(); buildSettings(); buildGoods(); buildSell(); buildMats(); refresh(); weather(); showTab(); applyShared();
})();
