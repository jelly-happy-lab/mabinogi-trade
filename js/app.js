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
    top: { dest: "코르", grade: "ok", fee: 5, rate: null, rewardGold: null, minutes: null, snow: null },
    posts: ["pera", "calida"],
    load: { transport: "alpaca", partner: "none", grandmaster: true, cover: false, extraSlots: null, extraWeight: null },
    bonus: { mastery: 15, harmony: null, william: null, other: null, guarantee: "none", double: false },
    guaranteePrice: {},
    speed: { outfit: null, robe: false, potion: false, shoes: false, ship: false },
    auto: {},  // 경매장에서 받은 시세와 받은 시각. 직접 넣은 시세는 여기에 없음
    prices: {}, modes: {}, rates: {}, // 재료 시세, 사기/만들기 선택, 제작 성공률
    sell: {},  // "목적지|교역품" 별 판매 시세
    left: {},  // 이번 주 남은 교환 횟수
    qty: {},   // 실을 개수
    have: {},  // 가진 재료 개수
    // tab: 보고 있는 화면. scope: load 이번 적재, week 남은 횟수 전체. view: 묶는 기준. pick: 골라 보는 묶음
    prep: { tab: "goods", scope: "load", view: "skill", pick: "" }
  });
  let S = defaults();
  let canSave = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) Object.keys(S).forEach(k => {
      if (Array.isArray(S[k])) { if (Array.isArray(saved[k])) S[k] = saved[k].filter(p => D.posts.some(x => x.id === p)); }
      else Object.assign(S[k], saved[k]);
    });
  } catch (e) { S = defaults(); }
  // 넥슨 데이터는 30일 안에 새로 받아야 해서, 오래된 자동 시세는 비움
  Object.keys(S.auto).forEach(n => { if (Date.now() - S.auto[n] > 30 * 864e5) { delete S.auto[n]; delete S.prices[n]; } });
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { canSave = false; }
  }

  // ---------- 도우미 ----------
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  const gold = n => n === null ? "미입력" : fmt(n);
  const items = () => S.posts.flatMap(p => C.itemsOf(D, p));
  const leftOf = i => S.left[i.key] === undefined ? i.limit : S.left[i.key];
  const qtyOf = i => S.qty[i.key] || 0;
  const priceOf = i => { const v = S.sell[S.top.dest + "|" + i.key]; return v === undefined ? null : v; };
  const market = () => ({ prices: S.prices, modes: S.modes, rates: S.rates, fee: S.top.fee });
  const bonuses = () => ({ ...S.bonus, harmony: S.bonus.harmony || 0, william: S.load.partner === "william" && partnerOk() ? S.bonus.william || 0 : 0, other: S.bonus.other || 0 });
  const partnerOk = () => D.transports.find(t => t.id === S.load.transport).partner;
  const lines = () => items().map(item => ({ item, qty: qtyOf(item), price: priceOf(item) }));

  // 숫자 입력칸. g/k = 저장 위치, 빈칸은 "모름"
  function num(g, k, label, max) {
    const v = S[g][k];
    return `<input inputmode="decimal" autocomplete="off" data-g="${g}" data-k="${k}" data-t="num"${max ? ` data-max="${max}"` : ""} aria-label="${label}" value="${v === null || v === undefined ? "" : v.toLocaleString("ko-KR")}">`;
  }
  const field = (text, control) => `<label class="field">${text}${control}</label>`;
  const select = (g, k, options, label) => `<select data-g="${g}" data-k="${k}" aria-label="${label}">` +
    options.map(o => `<option value="${o[0]}"${String(S[g][k]) === String(o[0]) ? " selected" : ""}>${o[1]}</option>`).join("") + "</select>";
  const check = (g, k, text) => `<label><input type="checkbox" data-g="${g}" data-k="${k}"${S[g][k] ? " checked" : ""}>${text}</label>`;

  const TABS = [["goods", "교역품"], ["prep", "재료 준비"], ["mats", "재료 시세"], ["load", "운송과 버프"]];
  const CIRCUIT = ["karu", "oasis", "calida", "pera"]; // 교역소를 차례로 도는 4곳 (스카하는 교환 방식이 달라 뺌)
  const METHOD = { buy: "구매", craft: "제작", own: "채집" };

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

  // ---------- 입력칸 그리기 ----------
  function buildSettings() {
    $("posts").innerHTML = D.posts.map(p =>
      `<button type="button" data-post="${p.id}" aria-pressed="${S.posts.includes(p.id)}">${p.name}</button>`).join("") + `<button type="button" data-act="circuit">스카하 외 전체</button>`;
    $("route").innerHTML = `<div class="head"><h2>판매 조건</h2></div>
      <div class="fields">
        ${field("목적지", select("top", "dest", D.towns.map(t => [t, t]), "판매할 목적지"))}
        ${field("시즌 교역 등급", select("top", "grade", [["low", "실버5 미만"], ["ok", "실버5 이상"]], "시즌 교역 등급"))}
        ${field("두카트당 골드", num("top", "rate", "1두카트의 골드 가치"))}
        ${field("경매장 수수료", select("top", "fee", [[4, "4%"], [5, "5%"]], "경매장 판매 수수료"))}
      </div>`;

    $("load").innerHTML = `<div class="head"><h2>운송과 버프</h2><span id="loadSummary"></span></div>
      <h3>적재량</h3>
      <div class="fields">
        ${field("운송수단", select("load", "transport", D.transports.map(t => [t.id, `${t.name} (${t.slots}칸/${fmt(t.weight)})`]), "운송수단"))}
        ${field("파트너", select("load", "partner", D.partners.map(p => [p.id, p.slots ? `${p.name} (+${p.slots}칸/+${p.weight})` : p.name]), "파트너"))}
        ${field("추가 칸", num("load", "extraSlots", "그 밖의 추가 칸", 30))}
        ${field("추가 무게", num("load", "extraWeight", "그 밖의 추가 무게", 5000))}
      </div>
      <div class="checks">${D.loadBonuses.map(b => check("load", b.id, `${b.name} (+${b.slots}칸/+${b.weight})`)).join("")}</div>
      <p class="hint" id="partnerHint">알파카 마차는 교역 파트너와 함께 쓸 수 없어요.</p>
      <h3>판매 보너스</h3>
      <div class="fields">
        ${field("교역 마스터리", select("bonus", "mastery", D.masteryRanks.map((r, i) => [i, i ? `${r}랭크 (${i}%)` : r]), "교역 마스터리"))}
        ${field("펫 하모니 (0~5%)", num("bonus", "harmony", "펫 하모니 퍼센트", 5))}
        ${field("윌리엄 호감도 보너스 (%)", num("bonus", "william", "윌리엄 호감도 보너스 퍼센트", 100))}
        ${field("기타 보너스 (%)", num("bonus", "other", "그 밖의 보너스 퍼센트", 1000))}
        ${field("보증서", select("bonus", "guarantee", D.guarantees.map(g => [g.id, g.pct ? `${g.name} (+${g.pct}%)` : g.name]), "보증서"))}
        <span id="guaranteeField"></span>
      </div>
      <div class="checks">${check("bonus", "double", "교역 2배 이벤트")}</div>
      <h3>이동 속도</h3>
      <div class="fields">
        ${field("교역 의상 세공 효과 (%)", num("speed", "outfit", "교역 의상 세공 이동 속도 퍼센트", 100))}
        ${field("교역 소요 시간 (분)", num("top", "minutes", "한 번 교역에 걸린 시간"))}
        ${field("판매 시 획득 골드", num("top", "rewardGold", "판매 때 함께 받는 골드"))}
      </div>
      <div class="checks">${check("speed", "robe", `알파카 로브 (+${D.robeSpeed}%)`)}${D.speedBuffs.map(b => check("speed", b.id, `${b.name} (+${b.pct}%)`)).join("")}</div>
      <p class="hint">이동 속도 <b id="speedOut"></b>. 의상 세공과 알파카 로브는 높은 쪽만 적용돼요.</p>`;
    buildGuarantee();
  }

  function buildGuarantee() {
    const id = S.bonus.guarantee;
    $("guaranteeField").innerHTML = id === "none" ? "" : field("보증서 가격 (골드)", num("guaranteePrice", id, "보증서 가격"));
  }

  function buildGoods() {
    const list = items();
    $("goods").innerHTML = `<div class="head"><h2>교역품</h2><div class="buttons">
        <button type="button" data-act="fill">최대 이익으로 채우기</button>
        <button type="button" data-act="clear">비우기</button>
        <button type="button" data-act="done">교환 완료</button>
        <button type="button" data-act="week">횟수 초기화</button></div></div>
      <div id="messages" aria-live="polite"></div>
      ${list.length ? `<table><thead><tr><th>교역품</th><th class="num">남은 횟수</th><th class="num"><span class="destName"></span> 시세</th><th class="num">개당 재료비</th><th class="num">개당 이익</th><th class="num">적재 수량</th></tr></thead>
        ${S.posts.map(id => { const g = list.filter(i => i.post === id).sort((a, b) => b.tier - a.tier); return `<tbody><tr class="group"><th colspan="6"><div><b>${g[0].postName}</b><button type="button" class="text" data-topost="${id}">필요한 재료 보기</button></div></th></tr>
        ${g.map(i => `<tr><td class="name"><span class="tier t${i.tier}">T${i.tier}</span>${i.name}<small>${Object.entries(i.mats).map(([m, n]) => `${m} ${n}`).join(", ")}</small><small>무게 ${i.weight}, 한 칸 ${i.stack}개</small><small data-best="${i.key}"></small></td>
          <td class="num" data-l="남은 횟수"><input inputmode="numeric" data-g="left" data-k="${i.key}" data-t="num" data-max="${i.limit}" data-int="1" aria-label="${i.name} 남은 교환 횟수" value="${leftOf(i)}"></td>
          <td class="num" data-l="시세"><input inputmode="decimal" data-sell="${i.key}" aria-label="${i.name} 판매 시세" placeholder="두카트" value="${priceOf(i) === null ? "" : priceOf(i).toLocaleString("ko-KR")}"></td>
          <td class="num" data-l="개당 재료비"><span data-cost="${i.key}"></span></td><td class="num" data-l="개당 이익"><span data-gain="${i.key}"></span></td>
          <td class="num" data-l="적재 수량"><input inputmode="numeric" data-g="qty" data-k="${i.key}" data-t="num" data-int="1" data-max="${i.limit}" aria-label="${i.name} 실을 개수" value="${qtyOf(i) || ""}"></td></tr>`).join("")}</tbody>`; }).join("")}
      </table>
      <p class="hint">시세는 보너스 적용 전 개당 가격이에요. 목적지별로 저장돼요. 교환 완료를 누르면 남은 횟수와 보유 재료에서 차감돼요.</p>` : `<p>교역소를 선택해 주세요.</p>`}`;
  }

  function buildMats() {
    const { main, sub } = materialNames();
    const row = (n, i) => {
      const r = D.recipes[n];
      return `<tr><td class="name">${n}${r ? `<small>${r.skill}: ${Object.entries(r.mats).map(([m, c]) => `${m} ${c}`).join(", ")}</small>` : ""}<small data-when="${n}"></small></td>
        <td class="num" data-l="구매가">${num("prices", n, n + " 경매장 시세")}</td>
        <td class="num" data-l="제작비"><span data-craft="${n}"></span></td>
        <td class="num" data-l="성공률 (%)">${r ? num("rates", n, n + " 제작 성공률", 100) : ""}</td>
        <td class="num wide" data-l="적용 가격"><b data-pick="${n}"></b></td></tr>`;
    };
    const body = (title, names) => names.length ? `<tbody><tr class="group"><th colspan="5"><div><b>${title}</b><span>${names.length}종</span></div></th></tr>${names.map(row).join("")}</tbody>` : "";
    $("mats").innerHTML = `<div class="head"><h2>재료 시세</h2>${main.length ? `<button type="button" data-act="market">경매장 시세 적용</button>` : ""}</div>
      <p id="marketMsg" role="status"></p>
      ${main.length ? `<p class="hint">개당 골드 기준이에요. 경매장 시세는 필요한 수량을 낮은 가격부터 샀을 때의 평균가로 적용돼요.</p>
      <table><thead><tr><th>재료</th><th class="num">구매가</th><th class="num">제작비</th><th class="num">성공률 (%)</th><th class="num wide">적용 가격</th></tr></thead>${body("교환 재료", main)}${body("제작 재료", sub)}</table>` : `<p>교역소를 선택해 주세요.</p>`}`;
  }

  // ---------- 결과 갱신 ----------
  function refresh() {
    const M = market(), B = C.bonus(D, bonuses()), rate = S.top.rate;
    const put = (attr, key, html) => document.querySelectorAll(`[${attr}]`).forEach(e => { if (e.getAttribute(attr) === key) e.innerHTML = html; });
    const partner = document.querySelector('[data-k="partner"]');
    partner.disabled = !partnerOk();
    $("partnerHint").hidden = partnerOk();
    document.querySelector('[data-k="william"]').disabled = !(partnerOk() && S.load.partner === "william");
    $("speedOut").textContent = "+" + C.speed(D, S.speed) + "%";
    document.querySelectorAll(".destName").forEach(e => { e.textContent = S.top.dest; });

    items().forEach(i => {
      const c = C.itemCost(D, i, M).cost, p = priceOf(i);
      put("data-cost", i.key, gold(c));
      const gain = p === null ? null : rate === null ? p * B.withoutGuarantee : c === null ? null : p * B.withoutGuarantee * rate - c;
      put("data-gain", i.key, gain === null ? "미입력" : `<span class="${gain < 0 ? "loss" : ""}">${fmt(gain)}${rate === null ? "두카트" : "골드"}</span>`);
      // 다른 목적지에 더 비싼 시세를 적어 둔 적이 있으면 알려 줌
      let best = null;
      D.towns.forEach(t => { const v = S.sell[t + "|" + i.key]; if (v !== undefined && v > (p || 0) && (!best || v > best.v)) best = { t, v }; });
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
    const gp = gid === "none" ? 0 : S.guaranteePrice[gid];
    const R = C.summary(D, L, M, bonuses(), { rate: S.top.rate, guaranteePrice: gp === undefined ? null : gp, rewardGold: S.top.rewardGold });
    const over = R.slots > cap.slots || R.weight > cap.weight;
    const errors = [];
    const msgs = [];
    if (S.top.grade === "low") errors.push("물물교역은 시즌 교역 등급 실버5부터 가능해요.");
    if (over) errors.push("적재량을 초과했어요.");
    const many = L.filter(l => l.qty > leftOf(l.item)).map(l => l.item.name);
    if (many.length) errors.push("남은 교환 횟수를 초과했어요: " + names3(many));
    if (R.noPrice.length) msgs.push("판매 시세 미입력: " + names3(R.noPrice));
    if (R.noCost.length) msgs.push("재료 시세 미입력: " + names3(R.noCost));
    if (R.guaranteeGold === null) msgs.push("보증서 가격을 입력하면 차익이 계산돼요.");
    if (R.count && gid === "imp3") msgs.push("특별한 보증서의 즉시 획득 두카트는 포함하지 않았어요.");
    if (R.guaranteeGain !== null && !R.noPrice.length) msgs.push(`이 보증서를 쓰면 ${fmt(Math.abs(R.guaranteeGain))}골드 ${R.guaranteeGain >= 0 ? "이득" : "손해"}예요.`);

    const unpriced = R.noPrice.length && R.noPrice.length === L.filter(l => l.qty > 0).length;
    // 시세를 하나도 안 넣었으면 금액 대신 교환 재료를 얼마나 준비했는지 보여 줌
    const direct = unpriced ? C.prep(D, L, M, S.have).filter(r => r.direct) : [];
    const showProfit = R.count && R.profit !== null;
    const perHour = S.top.minutes > 0 && R.count ? 60 / S.top.minutes : null;
    const amount = showProfit ? fmt(R.profit) + "골드" : R.count ? unpriced ? `${direct.filter(r => r.short <= 0).length} / ${direct.length}종` : fmt(R.ducats) + "두카트" : "짐이 비어 있어요";
    const what = showProfit ? "예상 차익" : "예상 시즌 두카트";
    if (R.count && S.top.rate === null) msgs.push("두카트당 골드를 입력하면 재료비를 뺀 차익이 표시돼요.");

    const span = f => `<span class="${f[0]}">${f[1]}</span>`;
    const fit = [
      [R.slots > cap.slots ? "bad" : "", `${fmt(R.slots)} / ${fmt(cap.slots)}칸`],
      [R.weight > cap.weight ? "bad" : "", `무게 ${fmt(R.weight)} / ${fmt(cap.weight)}`]
    ];
    $("money").innerHTML = `${unpriced && !showProfit ? "교환 재료 준비" : `${S.top.dest} ${what}`}<b>${amount}</b><p>${fit.map(span).join("")}</p>`;
    // sum: 큰 금액이 화면 밖으로 나갔을 때만 보임, start: 그 반대
    const facts = [["sum", unpriced && !showProfit ? "교환 재료 " + amount : amount], ...fit.map(f => ["sum " + f[0], f[1]])];
    if (!R.count) facts.push(["start", "상위 티어부터 채우면 필요한 재료를 확인할 수 있어요."]);
    if (R.count && showProfit) facts.push(["", `판매 ${fmt(R.ducats)}두카트`]);
    // 시세를 모르는 재료가 있으면 공짜로 보이지 않게 알려 줌
    if (R.count) facts.push(["", !R.noCost.length ? `재료비 ${fmt(R.cost)}골드` : R.cost ? `재료비 ${fmt(R.cost)}골드 (일부 미입력)` : "재료 시세 미입력"]);
    if (R.count && gid !== "none") facts.push(["", R.guaranteeGold === null ? "보증서 가격 미입력" : `보증서 ${fmt(R.guaranteeGold)}골드`]);
    if (R.count && S.top.rewardGold) facts.push(["", `획득 골드 ${fmt(S.top.rewardGold)}`]);
    if (perHour) facts.push(["", "시간당 " + (showProfit ? fmt(R.profit * perHour) + "골드" : fmt(R.ducats * perHour) + "두카트")]);
    $("numbers").innerHTML = facts.map(span).join("");
    $("errors").textContent = errors.join(" ");
    $("messages").innerHTML = msgs.map(m => `<p>${m}</p>`).join("") + `<p id="fillMsg" hidden></p>`;
    $("loadSummary").textContent = `${D.transports.find(t => t.id === S.load.transport).name}, ${cap.slots}칸, 무게 ${fmt(cap.weight)}, 판매 보너스 +${C.bonus(D, bonuses()).pct}%${S.bonus.double ? ", 2배 이벤트" : ""}`;

    // 수레 위 상자: 높은 티어부터 한 칸에 하나씩
    const boxes = [];
    L.filter(l => l.qty > 0).sort((a, b) => b.item.tier - a.item.tier).forEach(l => {
      for (let n = l.qty; n > 0 && boxes.length < 60; n -= l.item.stack) boxes.push({ tier: l.item.tier, count: Math.min(n, l.item.stack) });
    });
    SCENE.cargo(boxes, cap.slots);
    // 풍경은 마지막에 고른 교역소. 하나도 안 골랐으면 페라
    SCENE.place(S.posts[S.posts.length - 1] || "pera");

    drawPrep(M);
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
    const groups = [], last = ["탈틴 농장", "구매, 채집"];
    rows.forEach(r => {
      const title = S.prep.view === "method" ? METHOD[r.method] : D.recipes[r.name] ? D.recipes[r.name].skill : r.name.startsWith("탈틴 농장") ? last[0] : last[1];
      let g = groups.find(x => x.id === title);
      if (!g) groups.push(g = { id: title, title, rows: [] });
      g.rows.push({ ...r, before: 0, upto: r.need });
    });
    const order = S.prep.view === "method" ? ["제작", "구매", "채집"] : groups.map(g => g.id).filter(t => !last.includes(t)).sort().concat(last);
    return groups.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }

  function drawPrep(M) {
    const week = S.prep.scope === "week";
    const L = items().map(i => ({ item: i, qty: week ? leftOf(i) : qtyOf(i) })).sort((a, b) => b.item.tier - a.item.tier);
    if (S.prep.view === "post") L.sort((a, b) => S.posts.indexOf(a.item.post) - S.posts.indexOf(b.item.post));
    const rows = C.prep(D, L, M, S.have), groups = prepGroups(rows, L);
    const shown = groups.some(g => g.id === S.prep.pick) ? groups.filter(g => g.id === S.prep.pick) : groups;
    const all = shown.flatMap(g => g.rows), done = list => list.filter(r => r.short <= 0).length;
    // 교환 재료를 전부 살 때와 추천대로 준비할 때의 차이
    const auto = { ...M, modes: {} };
    const saved = rows.filter(r => r.direct).reduce((n, r) => { const c = C.material(D, r.name, auto); return n + (c.buy !== null && c.cost !== null ? (c.buy - c.cost) * r.short : 0); }, 0);
    // 다시 그려도 입력하던 칸을 잃지 않게 기억해 둠. 같은 재료가 두 교역소에 나올 수 있어 몇 번째인지도 기억
    const el = document.activeElement, twins = (g, k) => [...$("prep").querySelectorAll("[data-k]")].filter(e => e.dataset.k === k && e.dataset.g === g);
    const at = el && el.closest("#prep") && el.dataset.k ? { g: el.dataset.g, k: el.dataset.k, v: el.value, pos: el.selectionStart, n: twins(el.dataset.g, el.dataset.k).indexOf(el) } : null;
    const again = el && el.closest("#prep") && ["scope", "view", "pick", "ready"].find(a => a in el.dataset), value = again && el.dataset[again];
    const seg = (attr, list, now) => list.map(([id, t]) => `<button type="button" class="seg" data-${attr}="${id}" aria-pressed="${now === id}">${t}</button>`).join("");
    const row = r => { const c = D.recipes[r.name], mode = S.modes[r.name] || "auto", v = C.material(D, r.name, M), both = v.buy !== null && v.craft !== null; // 둘 다 알아야 추천
      return `<tr class="${r.short <= 0 ? "ready" : ""}"><td class="name"><label class="tick"><input type="checkbox" data-ready="${r.name}" data-need="${r.upto}" data-before="${r.before}"${r.short <= 0 ? " checked" : ""}><span>${r.name}</span></label>${c ? `<small>${S.prep.view === "skill" ? "" : c.skill + ": "}${Object.entries(c.mats).map(([m, n]) => `${m} ${n}`).join(", ")}</small>` : ""}<small>사용처: ${names3(r.uses)}</small></td>
        <td class="num" data-l="필요"><span>${fmt(r.need)}</span></td>
        <td class="num" data-l="보유"><input inputmode="numeric" autocomplete="off" data-g="have" data-k="${r.name}" data-t="num" data-int="1" aria-label="${r.name} 보유 수량" value="${S.have[r.name] === undefined ? "" : fmt(S.have[r.name])}"></td>
        <td class="num" data-l="부족"><b>${r.short > 0 ? fmt(r.short) : "완료"}</b></td>
        <td class="wide" data-l="조달"><select data-g="modes" data-k="${r.name}" aria-label="${r.name} 조달 방법">${[["auto", mode === "auto" ? `${both ? "추천" : "자동"} (${METHOD[r.method]})` : both ? "추천" : "자동"], ["buy", "구매"], ...(c ? [["craft", "제작"]] : []), ["own", "채집"]].map(o => `<option value="${o[0]}"${mode === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select><small>${advice(r, M)}</small></td></tr>`; };
    $("prep").innerHTML = `<div class="head"><h2>재료 준비</h2><div class="buttons" role="group" aria-label="준비 목록 기준">${seg("scope", [["load", "이번 적재"], ["week", "주간 전체"]], S.prep.scope)}</div></div>
      ${rows.length ? `<div class="buttons" role="group" aria-label="묶는 기준">${seg("view", VIEWS, S.prep.view)}</div>
      <div class="picks" role="group" aria-label="골라 보기">${[{ id: "", title: "전체", rows: groups.flatMap(g => g.rows) }, ...groups].map(g => `<button type="button" data-pick="${g.id}" aria-pressed="${(shown === groups ? "" : S.prep.pick) === g.id}">${g.title} <span>${done(g.rows)}/${g.rows.length}</span></button>`).join("")}</div>
      <p>${all.length}종 중 <b>${done(all)}종</b> 준비 완료${shown === groups && saved >= 1 ? `. 추천대로 조달하면 교환 재료를 모두 구매할 때보다 <b>${fmt(saved)}골드</b> 절약` : ""}</p>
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

  const snowing = () => SCENE.snowing(S.top.snow);
  function weather() {
    SCENE.weather(snowing());
    document.querySelector('[data-act="snow"]').textContent = snowing() ? "눈 그치기" : "눈 내리기";
  }

  // ---------- 버튼 ----------
  // 높은 티어부터: 시세가 없어도 채움
  function fillTier() {
    const best = C.tierLoad(items().map(i => ({ key: i.key, tier: i.tier, price: priceOf(i), max: Math.floor(leftOf(i)), stack: i.stack, weight: i.weight })), C.capacity(D, S.load));
    items().forEach(i => { S.qty[i.key] = best[i.key] || 0; });
    buildGoods(); refresh();
    if (!items().length) $("errors").textContent = "교역소를 먼저 선택해 주세요.";
  }

  function fill() {
    const M = market(), B = C.bonus(D, bonuses()), rate = S.top.rate, skipped = [];
    const list = items().map(i => {
      const p = priceOf(i), c = C.itemCost(D, i, M).cost;
      let value = 0;
      if (p === null || (rate !== null && c === null)) skipped.push(i.name);
      else value = rate === null ? p : p * B.multiplier * rate - c;
      return { key: i.key, value, max: Math.floor(leftOf(i)), stack: i.stack, weight: i.weight };
    });
    const best = C.bestLoad(list, C.capacity(D, S.load));
    list.forEach(i => { S.qty[i.key] = best[i.key] || 0; });
    buildGoods(); refresh();
    // 하나도 못 채웠으면 버튼 바로 아래에, 채웠으면 교역품 목록 위에 알려 줌
    if (skipped.length === list.length) {
      $("errors").textContent = !list.length ? "교역소를 먼저 선택해 주세요."
        : "판매 시세" + (rate === null ? "를" : "와 재료 시세를") + " 먼저 입력해 주세요.";
      return;
    }
    const m = $("fillMsg");
    m.hidden = false;
    m.textContent = (rate === null ? "두카트가 가장 높은 구성으로 채웠어요." : "차익이 가장 높은 구성으로 채웠어요.") + (skipped.length ? " 시세 미입력 제외: " + names3(skipped) : "");
  }

  // 재료 시세를 경매장에서 받아 옴. 직접 넣은 시세는 바꾸지 않음
  let loading = false;
  async function loadPrices() {
    if (loading) return;
    loading = true;
    const say = t => { if ($("marketMsg")) $("marketMsg").textContent = t; };
    const { main, sub } = materialNames(), all = main.concat(sub), none = [], few = [];
    const mine = all.filter(n => S.prices[n] !== undefined && !S.auto[n]);
    const todo = all.filter(n => !mine.includes(n) && !(Date.now() - S.auto[n] < 6e5)); // 10분 안에 받은 것은 그대로
    const need = C.needs(D, items().map(i => ({ item: i, qty: leftOf(i) || i.limit })));
    let done = 0, stop = "";
    for (const n of todo) {
      say(`경매장 시세 조회 중 ${done + none.length + 1} / ${todo.length}`);
      try {
        const r = C.buyPrice((await AUCTION.exact(n)).map(i => ({ price: i.auction_price_per_unit, count: i.item_count })), need[n]);
        // 받는 동안 직접 넣었다면 그 값을 지킴
        if (S.prices[n] !== undefined && !S.auto[n]) continue;
        if (!r) { none.push(n); continue; }
        S.prices[n] = r.price; S.auto[n] = Date.now(); done++;
        if (!r.enough) few.push(n);
      } catch (e) {
        if (e.code === "OPENAPI00003" || e.code === "OPENAPI00004") { none.push(n); continue; }
        stop = e.message; break;
      }
    }
    loading = false;
    buildMats(); refresh();
    say([stop, done ? `${done}종 적용 완료.` : !todo.length ? "이미 최신 시세예요." : "",
      mine.length && todo.length ? `직접 입력한 ${mine.length}종은 유지했어요.` : "",
      few.length ? "매물 부족: " + few.join(", ") + "." : "", none.length ? "매물 없음: " + none.join(", ") + "." : ""].filter(Boolean).join(" "));
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.post) {
      const id = b.dataset.post;
      S.posts = S.posts.includes(id) ? S.posts.filter(p => p !== id) : S.posts.concat(id);
      b.setAttribute("aria-pressed", S.posts.includes(id));
      buildGoods(); buildMats(); refresh();
    }
    const d = b.dataset;
    if (d.act === "circuit") { S.posts = CIRCUIT.slice(); buildSettings(); buildGoods(); buildMats(); refresh(); }
    if (d.tab) { S.prep.tab = d.tab; showTab(true); save(); document.querySelector(`[data-tab="${d.tab}"]`).focus({ preventScroll: true }); }
    if (d.view) { S.prep.view = d.view; S.prep.pick = ""; refresh(); }
    if ("pick" in d) { S.prep.pick = d.pick; refresh(); if (document.body.classList.contains("scrolled")) toTop(); }
    if (d.topost) { Object.assign(S.prep, { tab: "prep", view: "post", pick: d.topost, scope: items().some(i => i.post === d.topost && qtyOf(i)) ? "load" : "week" }); refresh(); showTab(true); }
    if (d.toprice) {
      S.prep.tab = "mats"; showTab(); save();
      const to = [...document.querySelectorAll('#mats [data-g="prices"]')].find(e => e.dataset.k === d.toprice);
      if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: "center" }); }
    }
    if (d.act === "snow") { S.top.snow = !snowing(); weather(); save(); }
    if (b.dataset.act === "tier") fillTier();
    if (b.dataset.act === "fill") fill();
    if (b.dataset.scope) { S.prep.scope = b.dataset.scope; refresh(); }
    if (b.dataset.act === "market") loadPrices();
    if (b.dataset.act === "clear") { items().forEach(i => { S.qty[i.key] = 0; }); buildGoods(); refresh(); }
    if (b.dataset.act === "done") {
      // 교환에 쓴 재료를 보유 수량에서 뺌
      items().forEach(i => Object.entries(i.mats).forEach(([m, n]) => { if (S.have[m]) S.have[m] = Math.max(0, S.have[m] - n * qtyOf(i)); }));
      items().forEach(i => { S.left[i.key] = Math.max(0, leftOf(i) - qtyOf(i)); S.qty[i.key] = 0; });
      buildGoods(); refresh();
    }
    if (b.dataset.act === "week") { items().forEach(i => { delete S.left[i.key]; }); buildGoods(); refresh(); }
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
  const NUMBER_SELECTS = ["fee", "mastery"];
  document.addEventListener("input", e => {
    const el = e.target, { g, k, t, sell } = el.dataset;
    if (el.dataset.ready) {
      if (el.checked) S.have[el.dataset.ready] = Math.max(S.have[el.dataset.ready] || 0, Number(el.dataset.need));
      else if (Number(el.dataset.before)) S.have[el.dataset.ready] = Number(el.dataset.before);
      else delete S.have[el.dataset.ready];
      return refresh();
    }
    if (sell) {
      const v = read(el), at = S.top.dest + "|" + sell;
      if (v === null) delete S.sell[at]; else S.sell[at] = v;
    } else if (g) {
      if (el.type === "checkbox") S[g][k] = el.checked;
      else if (t === "num") {
        const v = read(el);
        // 이름으로 저장하는 목록은 빈칸이면 지우고, 고정 설정은 null 로 둠
        if (v === null && !(k in defaults()[g])) delete S[g][k]; else S[g][k] = v;
      } else S[g][k] = NUMBER_SELECTS.includes(k) ? Number(el.value) : el.value;
      if (g === "prices") delete S.auto[k]; // 직접 고친 시세
      if (k === "guarantee") buildGuarantee();
      if (k === "dest") buildGoods();
    } else return;
    refresh();
  });
  // 입력을 마치면 쉼표를 넣고, 최대값을 넘긴 숫자는 고쳐서 보여 줌
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.t !== "num" && !el.dataset.sell) return;
    const v = read(el);
    if (v === null && el.dataset.g === "left") {
      el.value = el.dataset.max;
    } else el.value = v === null ? "" : v.toLocaleString("ko-KR");
  });

  // 큰 금액이 화면 밖으로 나가면 위에 붙은 줄에 금액을 보여 줌
  new IntersectionObserver(e => document.body.classList.toggle("scrolled", !e[0].isIntersecting)).observe($("money"));
  // 표 제목이 위에 붙은 줄 바로 아래에 멈추도록 줄의 높이를 알려 줌
  new ResizeObserver(() => document.documentElement.style.setProperty("--top", $("strip").offsetHeight + "px")).observe($("strip"));

  buildSettings(); buildGoods(); buildMats(); refresh(); weather(); showTab();
})();
