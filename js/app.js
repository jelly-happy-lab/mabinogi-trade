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
    qty: {}    // 실을 개수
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
  const gold = n => n === null ? "시세 필요" : fmt(n);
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
      `<button type="button" data-post="${p.id}" aria-pressed="${S.posts.includes(p.id)}">${p.name}</button>`).join("");
    $("route").innerHTML = `<div class="head"><h2>어디에 팔까</h2></div>
      <div class="fields">
        ${field("판매할 목적지", select("top", "dest", D.towns.map(t => [t, t]), "판매할 목적지"))}
        ${field("시즌 교역 등급", select("top", "grade", [["low", "실버5 미만"], ["ok", "실버5 이상"]], "시즌 교역 등급"))}
        ${field("1두카트는 몇 골드?", num("top", "rate", "1두카트의 골드 가치"))}
        ${field("경매장 판매 수수료", select("top", "fee", [[4, "4%"], [5, "5%"]], "경매장 판매 수수료"))}
      </div>
      <p class="hint">출발할 교역소는 맨 위에서 여러 곳을 함께 고를 수 있어요. 두카트의 골드 가치를 비우면 두카트와 골드를 따로 보여 줘요.</p>`;

    $("load").innerHTML = `<details><summary><h2>운송수단과 버프</h2><span id="loadSummary"></span></summary>
      <h3>적재량</h3>
      <div class="fields">
        ${field("운송수단", select("load", "transport", D.transports.map(t => [t.id, `${t.name} (${t.slots}칸/${fmt(t.weight)})`]), "운송수단"))}
        ${field("파트너", select("load", "partner", D.partners.map(p => [p.id, p.slots ? `${p.name} (+${p.slots}칸/+${p.weight})` : p.name]), "파트너"))}
        ${field("그 밖의 추가 칸", num("load", "extraSlots", "그 밖의 추가 칸", 30))}
        ${field("그 밖의 추가 무게", num("load", "extraWeight", "그 밖의 추가 무게", 5000))}
      </div>
      <div class="checks">${D.loadBonuses.map(b => check("load", b.id, `${b.name} (+${b.slots}칸/+${b.weight})`)).join("")}</div>
      <p class="hint" id="partnerHint">알파카 마차를 쓰면 교역 파트너를 꺼낼 수 없어서 파트너 효과를 뺐어요.</p>
      <h3>판매 보너스</h3>
      <div class="fields">
        ${field("교역 마스터리", select("bonus", "mastery", D.masteryRanks.map((r, i) => [i, i ? `${r}랭크 (${i}%)` : r]), "교역 마스터리"))}
        ${field("펫 하모니, 이번에 나온 값 (0~5%)", num("bonus", "harmony", "펫 하모니 퍼센트", 5))}
        ${field("윌리엄 호감도 보너스 (%)", num("bonus", "william", "윌리엄 호감도 보너스 퍼센트", 100))}
        ${field("그 밖의 보너스 (%)", num("bonus", "other", "그 밖의 보너스 퍼센트", 1000))}
        ${field("보증서", select("bonus", "guarantee", D.guarantees.map(g => [g.id, g.pct ? `${g.name} (+${g.pct}%)` : g.name]), "보증서"))}
        <span id="guaranteeField"></span>
      </div>
      <div class="checks">${check("bonus", "double", "교역 2배 이벤트")}</div>
      <h3>이동 속도</h3>
      <div class="fields">
        ${field("교역 의상 세공 효과 (%)", num("speed", "outfit", "교역 의상 세공 이동 속도 퍼센트", 100))}
        ${field("한 번 교역에 걸린 시간 (분)", num("top", "minutes", "한 번 교역에 걸린 시간"))}
        ${field("판매 때 함께 받는 골드", num("top", "rewardGold", "판매 때 함께 받는 골드"))}
      </div>
      <div class="checks">${check("speed", "robe", `알파카 로브 (+${D.robeSpeed}%)`)}${D.speedBuffs.map(b => check("speed", b.id, `${b.name} (+${b.pct}%)`)).join("")}</div>
      <p class="hint">이동 속도 합계 <b id="speedOut"></b>. 속도는 차익을 바꾸지 않고 시간만 줄여요. 의상 세공과 알파카 로브는 큰 쪽만 적용돼요.</p></details>`;
    buildGuarantee();
  }

  function buildGuarantee() {
    const id = S.bonus.guarantee;
    $("guaranteeField").innerHTML = id === "none" ? "" : field("보증서 가격 (골드)", num("guaranteePrice", id, "보증서 가격"));
  }

  function buildGoods() {
    const list = items();
    $("goods").innerHTML = `<div class="head"><h2>교역품</h2><div class="buttons">
        <button type="button" data-act="clear">짐 비우기</button>
        <button type="button" data-act="done">교환 완료</button>
        <button type="button" data-act="week">남은 횟수 초기화</button></div></div>
      <div id="messages" aria-live="polite"></div>
      ${list.length ? `<div class="scroll"><table><thead><tr><th>교역품</th><th class="num">남은 횟수</th><th class="num"><span id="destName"></span> 판매 시세</th><th class="num">1개 재료비</th><th class="num">1개 이득</th><th class="num">실을 개수</th></tr></thead><tbody>
        ${list.map(i => `<tr><td class="name"><span class="tier t${i.tier}">T${i.tier}</span>${i.name}<small>${i.postName}, 무게 ${i.weight}, 한 칸 ${i.stack}개</small><small data-best="${i.key}"></small></td>
          <td class="num"><input inputmode="numeric" data-g="left" data-k="${i.key}" data-t="num" data-max="${i.limit}" data-int="1" aria-label="${i.name} 남은 교환 횟수" value="${leftOf(i)}"></td>
          <td class="num"><input inputmode="decimal" data-sell="${i.key}" aria-label="${i.name} 판매 시세" placeholder="두카트" value="${priceOf(i) === null ? "" : priceOf(i).toLocaleString("ko-KR")}"></td>
          <td class="num" data-cost="${i.key}"></td><td class="num" data-gain="${i.key}"></td>
          <td class="num"><input inputmode="numeric" data-g="qty" data-k="${i.key}" data-t="num" data-int="1" data-max="${i.limit}" aria-label="${i.name} 실을 개수" value="${qtyOf(i) || ""}"></td></tr>`).join("")}
      </tbody></table></div>
      <p class="hint">판매 시세는 게임 교역 창에 보이는 보너스 적용 전 가격을 1개 기준으로 넣어 주세요. 목적지마다 따로 저장돼요. '교환 완료'를 누르면 실은 만큼 남은 횟수에서 빠져요.</p>` : `<p>맨 위에서 교역소를 골라 주세요.</p>`}`;
  }

  function buildMats() {
    const { main, sub } = materialNames();
    const row = (n, i) => {
      const r = D.recipes[n];
      return `<tr><td class="name">${n}${r ? `<small>${r.skill}: ${Object.entries(r.mats).map(([m, c]) => `${m} ${c}`).join(", ")}</small>` : ""}<small data-when="${n}"></small></td>
        <td class="num">${num("prices", n, n + " 경매장 시세")}</td>
        <td class="num" data-craft="${n}"></td>
        <td>${r ? num("rates", n, n + " 제작 성공률", 100) : ""}</td>
        <td><select data-g="modes" data-k="${n}" aria-label="${n} 구하는 방법">${[["auto", "싼 쪽 자동"], ["buy", "사기"], ...(r ? [["craft", "만들기"]] : []), ["own", "직접 모음"]].map(o =>
          `<option value="${o[0]}"${(S.modes[n] || "auto") === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select></td>
        <td class="pick" data-pick="${n}"></td></tr>`;
    };
    const table = names => `<div class="scroll"><table><thead><tr><th>재료</th><th class="num">경매장 시세</th><th class="num">만드는 값</th><th>성공률 %</th><th>구하는 방법</th><th>계산 결과</th></tr></thead><tbody>${names.map(row).join("")}</tbody></table></div>`;
    $("mats").innerHTML = `<div class="head"><h2>재료: 만들까, 살까</h2>${main.length ? `<button type="button" data-act="market">경매장 시세 불러오기</button>` : ""}</div>
      <p id="marketMsg" role="status"></p>
      ${main.length ? `<p class="hint">1개 가격을 골드로 넣어 주세요. '직접 모음'은 공짜가 아니라 경매장에 팔았다면 받을 돈으로 계산해요. 공짜로 보려면 시세에 0을 넣으면 돼요. 경매장에서 불러오면 남은 횟수를 모두 교환할 만큼 싼 것부터 샀을 때의 평균 가격이 들어가요. 성공률을 비우면 100%예요.</p>
      <h3>교환에 필요한 재료</h3>${table(main)}
      ${sub.length ? `<h3>직접 만들 때 드는 재료</h3>${table(sub)}` : ""}
      <h3>이번 짐의 준비 목록</h3><div id="shopping" class="lists"></div>` : ""}`;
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
    if ($("destName")) $("destName").textContent = S.top.dest;

    items().forEach(i => {
      const c = C.itemCost(D, i, M).cost, p = priceOf(i);
      put("data-cost", i.key, gold(c));
      const gain = p === null ? null : rate === null ? p * B.withoutGuarantee : c === null ? null : p * B.withoutGuarantee * rate - c;
      put("data-gain", i.key, gain === null ? "시세 필요" : `<span class="${gain < 0 ? "loss" : ""}">${fmt(gain)}${rate === null ? "두카트" : "골드"}</span>`);
      // 다른 목적지에 더 비싼 시세를 적어 둔 적이 있으면 알려 줌
      let best = null;
      D.towns.forEach(t => { const v = S.sell[t + "|" + i.key]; if (v !== undefined && v > (p || 0) && (!best || v > best.v)) best = { t, v }; });
      put("data-best", i.key, best ? `적어 둔 최고가: ${best.t} ${fmt(best.v)}` : "");
    });

    const names = materialNames();
    names.main.concat(names.sub).forEach(n => {
      const r = C.material(D, n, M);
      if (D.recipes[n]) put("data-craft", n, r.craft === null ? "재료 시세 필요" : fmt(r.craft)); else put("data-craft", n, "");
      put("data-pick", n, r.cost === null ? "" : { buy: "사기", craft: "만들기", own: "직접 모음" }[r.method] + " " + fmt(r.cost));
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
    if (S.top.grade === "low") errors.push("물물교역소는 시즌 교역 등급 실버5부터 이용할 수 있어요.");
    if (over) errors.push("적재량을 넘었어요. 개수를 줄여 주세요.");
    const many = L.filter(l => l.qty > leftOf(l.item)).map(l => l.item.name);
    if (many.length) errors.push("남은 교환 횟수보다 많아요: " + many.join(", "));
    if (R.noPrice.length) msgs.push("판매 시세가 없어 합계에서 빠졌어요: " + R.noPrice.join(", "));
    if (R.noCost.length) msgs.push("재료 시세가 부족해 재료비에서 빠졌어요: " + R.noCost.join(", "));
    if (R.guaranteeGold === null) msgs.push("보증서 가격을 넣으면 합친 차익을 계산할 수 있어요.");
    if (R.count && gid === "imp3") msgs.push("특별한 보증서의 즉시 획득 두카트는 확인하지 못해 뺐어요.");
    if (R.guaranteeGain !== null && !R.noPrice.length) msgs.push(`이 보증서를 쓰면 ${fmt(Math.abs(R.guaranteeGain))}골드 ${R.guaranteeGain >= 0 ? "이득" : "손해"}예요.`);

    const showProfit = R.count && R.profit !== null;
    const perHour = S.top.minutes > 0 && R.count ? 60 / S.top.minutes : null;
    const amount = showProfit ? fmt(R.profit) + "골드" : R.count ? fmt(R.ducats) + "두카트" : "짐이 비어 있어요";
    const what = showProfit ? "남는 차익" : "받는 시즌 두카트";
    if (R.count && S.top.rate === null) msgs.push("1두카트의 골드 가치를 넣으면 재료비까지 뺀 차익이 나와요.");

    const span = f => `<span class="${f[0]}">${f[1]}</span>`;
    const fit = [
      [R.slots > cap.slots ? "bad" : "", `${fmt(R.slots)} / ${fmt(cap.slots)}칸`],
      [R.weight > cap.weight ? "bad" : "", `무게 ${fmt(R.weight)} / ${fmt(cap.weight)}`]
    ];
    $("money").innerHTML = `${S.top.dest}에서 팔면 ${what}<b>${amount}</b><p>${fit.map(span).join("")}</p>`;
    // sum: 큰 금액이 화면 밖으로 나갔을 때만 보임, start: 그 반대
    const facts = [["sum", amount], ...fit.map(f => ["sum " + f[0], f[1]])];
    if (!R.count) facts.push(["start", "아래에 시세를 넣고 '자동으로 채우기'를 눌러 보세요."]);
    if (R.count && showProfit) facts.push(["", `판매 ${fmt(R.ducats)}두카트`]);
    // 시세를 모르는 재료가 있으면 공짜로 보이지 않게 알려 줌
    if (R.count) facts.push(["", !R.noCost.length ? `재료비 ${fmt(R.cost)}골드` : R.cost ? `재료비 ${fmt(R.cost)}골드 + 시세 모르는 재료` : "재료 시세 필요"]);
    if (R.count && gid !== "none") facts.push(["", R.guaranteeGold === null ? "보증서 가격 필요" : `보증서 ${fmt(R.guaranteeGold)}골드`]);
    if (R.count && S.top.rewardGold) facts.push(["", `함께 받는 골드 ${fmt(S.top.rewardGold)}`]);
    if (perHour) facts.push(["", "1시간에 " + (showProfit ? fmt(R.profit * perHour) + "골드" : fmt(R.ducats * perHour) + "두카트")]);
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

    if ($("shopping")) {
      const s = C.shopping(D, L, M);
      const part = (title, o) => Object.keys(o).length ? `<div><h3>${title}</h3><ul>${Object.entries(o).map(([n, q]) => `<li><span>${n}</span><b>${fmt(q)}</b></li>`).join("")}</ul></div>` : "";
      $("shopping").innerHTML = R.count ? part("살 것", s.buy) + part("만들 것", s.craft) + part("직접 모을 것", s.own) : `<p class="hint">교역품을 실으면 필요한 개수가 나와요.</p>`;
    }
  }

  function notice() {
    const msgs = [];
    if (new Date() >= new Date(D.tier6ValidUntil)) msgs.push("이번 달 6티어 교역품이 바뀌었을 수 있어요. 게임과 비교해 주세요.");
    if (!canSave) msgs.push("이 브라우저에서는 입력값을 저장할 수 없어요. 창을 닫으면 사라져요.");
    $("notice").hidden = !msgs.length;
    $("notice").textContent = msgs.join(" ");
  }

  // 눈: 따로 고르지 않았으면 12월부터 2월까지 내림
  const snowing = () => S.top.snow === null ? [11, 0, 1].includes(new Date().getMonth()) : S.top.snow;
  function weather() {
    SCENE.weather(snowing());
    document.querySelector('[data-act="snow"]').textContent = snowing() ? "눈 그치기" : "눈 내리기";
  }

  // ---------- 버튼 ----------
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
      $("errors").textContent = !list.length ? "맨 위에서 교역소를 먼저 골라 주세요."
        : "시세가 없어 채우지 못했어요. 판매 시세" + (rate === null ? "를" : "와 재료 시세를") + " 먼저 넣어 주세요.";
      return;
    }
    const m = $("fillMsg");
    m.hidden = false;
    m.textContent = (rate === null ? "판매 두카트가 가장 큰 짐으로 채웠어요." : "차익이 가장 큰 짐으로 채웠어요.") + (skipped.length ? " 시세가 없어 뺀 것: " + skipped.join(", ") : "");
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
      say(`경매장 시세를 받고 있어요. ${done + none.length + 1} / ${todo.length}`);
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
    say([stop, done ? `${done}개 재료의 시세를 넣었어요.` : !todo.length ? "새로 받을 시세가 없어요. 받은 지 10분이 안 됐거나 직접 넣은 시세예요." : "",
      mine.length && todo.length ? `직접 넣은 시세 ${mine.length}개는 그대로 뒀어요.` : "",
      few.length ? "매물이 모자란 재료: " + few.join(", ") + "." : "", none.length ? "매물을 찾지 못한 재료: " + none.join(", ") + "." : ""].filter(Boolean).join(" "));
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
    if (b.dataset.act === "snow") { S.top.snow = !snowing(); weather(); save(); }
    if (b.dataset.act === "fill") fill();
    if (b.dataset.act === "market") loadPrices();
    if (b.dataset.act === "clear") { items().forEach(i => { S.qty[i.key] = 0; }); buildGoods(); refresh(); }
    if (b.dataset.act === "done") {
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

  buildSettings(); buildGoods(); buildMats(); refresh(); weather();
})();
