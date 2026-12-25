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
    top: { dest: "auto", extra: null, grade: "ok", rate: null, minutes: null, weather: "",
      supply: "own", fill: "tier" }, // supply: 재료 조달 (own 직접 준비, mix 싼 쪽, buy 모두 구매), fill: 채우는 순서 (tier 상위 티어부터, profit 최대 이익)
    go: { pera: true, calida: true, karu: true, oasis: true, scathach: false }, // 일주일에 한 번씩 가는 교역소
    load: { transport: "alpaca", partner: "none", grandmaster: true, cover: false, extraSlots: null, extraWeight: null },
    bonus: { mastery: 15, harmony: null, william: null, other: null, guarantee: "imp2", double: false },
    guaranteePrice: {},
    speed: { level: 20, shoe: "none", robe: false, run: false, potion: false, ship: false }, // level: 교역 의상 세공 레벨
    auto: {},  // 경매장에서 받은 시세와 받은 시각. 직접 넣은 시세는 여기에 없음
    prices: {}, modes: {}, rates: {}, // 재료 시세, 사기/만들기 선택, 제작 성공률
    sell: {},  // "목적지|교역품" 별 판매 시세
    sellAt: {}, // 교역소별로 판매 시세를 마지막에 넣은 시각
    towns: {}, // 교역소마다 따로 정한 목적지. 없으면 첫 화면의 목적지
    left: {},  // 이번 주 남은 교환 횟수
    qty: {},   // 실을 개수
    hand: {},  // 실을 개수를 직접 정한 교역소. 여기에 없으면 정한 순서로 저절로 채움
    have: {},  // 가진 재료 개수
    gather: { pick: [], only: false, clock: null, sound: false }, // 희귀 채집물: 고른 것, 고른 것만 보기, 게임 시계와의 차이(에린 분), 열릴 때 소리
    // tab: 보고 있는 화면. scope: load 이번 적재, week 남은 횟수 전체. view: 묶는 기준. pick: 골라 보는 묶음. week: 남은 횟수를 적은 주. base: 기본값을 바꾼 차례. sell: 목적지 비교에서 고른 교역품
    prep: { tab: "prep", scope: "load", view: "skill", pick: "", week: null, base: 2, sell: "", show: "all" } // show: 재료 준비에서 all 전체, todo 남은 재료, now 지금 제작 가능
  });
  let S = defaults();
  let canSave = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) Object.keys(S).forEach(k => {
      Object.assign(S[k], saved[k]);
    });
    // 예전의 눈 켜기, 끄기 설정을 날씨로 옮김
    if (saved && saved.top && typeof saved.top.snow === "boolean") S.top.weather = saved.top.snow ? "snow" : "clear";
    delete S.top.snow;
    // 보증서 기본값이 "사용 안 함"이던 때의 저장값은 한 번만 새 기본값으로 바꿈
    if (saved && !(saved.prep || {}).base && S.bonus.guarantee === "none") S.bonus.guarantee = "imp2";
    // 목적지 기본값이 "코르"이던 때의 저장값은 한 번만 자동 추천으로 바꿈
    if (saved && !((saved.prep || {}).base >= 2)) { if (S.top.dest === "코르") S.top.dest = "auto"; S.prep.base = 2; }
    // 의상 세공을 %로, 신발을 켜고 끄기로 저장하던 때의 값을 옮김
    if (S.speed.outfit > 0) S.speed.level = Math.min(20, Math.round(S.speed.outfit / D.outfitStep));
    if (S.speed.shoes === true) S.speed.shoe = "premium";
    if (!D.shoes.some(x => x.id === S.speed.shoe)) S.speed.shoe = "none";
    delete S.speed.outfit; delete S.speed.shoes;
    // 예전에 채워 둔 짐은 직접 정한 것으로 보고 바꾸지 않음
    if (saved && !saved.hand) Object.keys(S.qty).forEach(k => { if (S.qty[k] > 0) S.hand[k.split(":")[0]] = true; });
  } catch (e) { S = defaults(); }
  // 넥슨 데이터는 30일 안에 새로 받아야 해서, 오래된 자동 시세는 비움
  Object.keys(S.auto).forEach(n => { if (Date.now() - S.auto[n] > 30 * 864e5) { delete S.auto[n]; delete S.prices[n]; } });
  // 보고 있는 교역소. "all" 은 이번 주에 가는 곳 전체. 새 창은 늘 전체로 시작하고, 같은 창에서는 새로고침하거나 경매장에 다녀와도 그대로 둠
  const PICK = "mabi-trade-view", okView = v => v === "all" || D.posts.some(p => p.id === v);
  let view = "all";
  try { view = sessionStorage.getItem(PICK); } catch (e) { /* 전체로 시작 */ }
  if (!okView(view)) view = "all";
  const TABS = [["goods", "교역품"], ["prep", "재료 준비"], ["gather", "채집"], ["mats", "재료 시세"], ["sell", "목적지 비교"], ["load", "세부 설정"]];
  const okTab = t => TABS.some(x => x[0] === t);
  const inUrl = () => location.hash.slice(2).split("/")[0], deep = decodeURIComponent(location.hash.slice(2)); // "#/goods" 처럼. "#goods" 로 하면 브라우저가 그 칸으로 화면을 내림
  S.prep.tab = okTab(inUrl()) ? inUrl() : "goods";
  // 제작법이 없는 재료는 제작으로 고를 수 없음
  Object.keys(S.modes).forEach(n => { if (S.modes[n] === "craft" && !D.recipes[n]) delete S.modes[n]; });
  let quiet = false; // 다른 창의 값을 받아 그릴 때는 다시 저장하지 않음 (두 창이 주고받기를 반복하지 않게)
  function save() {
    if (quiet) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { canSave = false; }
    try { sessionStorage.setItem(PICK, view); } catch (e) { /* 새로고침 때 전체로 돌아갈 뿐 */ }
  }

  // ---------- 도우미 ----------
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  const gold = n => n === null ? "미입력" : fmt(n);
  const chosen = () => D.posts.filter(p => view === "all" ? S.go[p.id] : p.id === view).map(p => p.id);
  const items = () => chosen().flatMap(p => C.itemsOf(D, p));

  const leftOf = i => S.left[i.key] === undefined ? i.limit : S.left[i.key];
  const qtyOf = i => S.qty[i.key] || 0;
  /*
    그 교역소의 짐을 팔 곳. 교역소마다 정한 곳 > 첫 화면의 목적지 > 자동 추천
    자동 추천은 세 가지. auto 절충, fast 시간 대비, max 최고가 (calc.js 의 choose)
    최고가: 마을별 시세(오늘 넣은 값, 없으면 기준 시세)로 이번 주 교역품을 다 팔았을 때 가장 많이 받는 곳. 시세가 모자라면 보통 가장 비싼 발레스
  */
  const FAR = "발레스";
  const batchim = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0; // 받침이 있는지
  const AUTO = { auto: "절충", fast: "시간 대비", max: "최고가" };
  const wayTo = post => C.travel(D, D.posts.find(p => p.id === post).name, D.transports.find(t => t.id === S.load.transport).pace, C.speed(D, S.speed));
  const extraMin = () => S.top.extra === null ? D.travel.extra : S.top.extra;
  const minsTo = post => { const w = wayTo(post); return t => w[t] ? w[t].min : null; };
  const bestTown = post => C.bestTown(D, C.itemsOf(D, post), townPrice, bonuses(), FAR, S.top.dest === "max" ? null : minsTo(post), S.top.dest, extraMin());
  const destOf = post => S.towns[post] || (AUTO[S.top.dest] ? bestTown(post) || FAR : S.top.dest);
  const typedAt = (town, i) => { const v = S.sell[town + "|" + i.key]; return v === undefined ? null : v; }; // 직접 넣은 판매 시세
  const sharedAt = (town, i) => (D.townPrices[town] || {})[i.name] || null; // 모두가 함께 쓰는 시세
  // 직접 넣은 시세는 하루 동안 먼저 씀. 하루가 지나면 함께 쓰는 기준 시세가 있을 때 그것으로 돌아감
  const usable = (town, i) => typedAt(town, i) !== null && (Date.now() - (S.sellAt[i.post] || 0) < 864e5 || sharedAt(town, i) === null);
  const typed = i => usable(destOf(i.post), i) ? typedAt(destOf(i.post), i) : null;
  const refOf = i => sharedAt(destOf(i.post), i) || i.ducat || null; // 함께 쓰는 시세, 없으면 참고값
  const townPrice = (town, i) => usable(town, i) ? typedAt(town, i) : sharedAt(town, i); // 목적지 비교에는 참고값을 쓰지 않음
  const priceOf = i => typed(i) !== null ? typed(i) : refOf(i);
  const guaranteeCost = id => { const own = S.guaranteePrice[id], g = D.guarantees.find(x => x.id === id); return id === "none" || g.free ? 0 : own !== undefined && own !== null ? own : S.prices[g.item] === undefined ? null : S.prices[g.item]; };
  const market = () => ({ prices: S.prices, modes: S.modes, rates: S.rates, supply: S.top.supply });
  const real = () => ({ prices: S.prices, modes: {}, rates: S.rates, supply: "mix" }); // 구매가와 제작비를 견줄 때: 재료를 모두 돈으로 셈
  const bonuses = () => ({ ...S.bonus, harmony: S.bonus.harmony || 0, william: S.load.partner === "william" && partnerOk() ? S.bonus.william || 0 : 0, other: S.bonus.other || 0 });
  const partnerOk = () => D.transports.find(t => t.id === S.load.transport).partner;
  const lines = () => items().map(item => ({ item, qty: qtyOf(item), price: priceOf(item) }));
  const skillOf = n => (D.recipes[n] || {}).skill;
  const recipeText = r => Object.entries(r.mats).map(([m, n]) => `${m} ${n}`).join(", ") + (r.out ? ` (${r.out}개 제작)` : "");
  const shopText = n => D.shop.includes(n) ? "<small>상점 구매 가능</small>" : "";

  const icon = d => `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const cross = icon("M2 2l8 8M10 2l-8 8"), minus = icon("M2 6h8"), plus = icon("M6 2v8M2 6h8"), back = icon("M7.500 2L3.500 6l4 4");
  // 값이 있을 때만 지우기 단추가 보이는 입력칸 (빈칸인지는 placeholder 로 앎)
  const clearable = input => `<span class="clearable">${input}<button type="button" data-clear tabindex="-1" aria-label="지우기">${cross}</button></span>`;
  // 누르면 만드는 법이 나오는 재료 이름
  const mat = (n, count) => `<button type="button" class="mat" data-mat="${n}"><i>${ICONS.of(n)}</i>${n}${count === undefined ? "" : ` <b>${fmt(count)}</b>`}</button>`;
  // 빼고 더하는 단추가 붙은 보유 수량
  const stepper = n => `<span class="step"><button type="button" data-step="-1" data-name="${n}" aria-label="${n} 1개 빼기">${minus}</button><input inputmode="numeric" autocomplete="off" placeholder="0" data-g="have" data-k="${n}" data-t="num" data-int="1" aria-label="${n} 보유 수량" value="${S.have[n] === undefined ? "" : fmt(S.have[n])}"><button type="button" data-step="1" data-name="${n}" aria-label="${n} 1개 더하기">${plus}</button></span>`;

  // 숫자 입력칸. g/k = 저장 위치, 빈칸은 "모름"
  function num(g, k, label, max) {
    const v = S[g][k];
    return clearable(`<input inputmode="decimal" autocomplete="off" placeholder=" " data-g="${g}" data-k="${k}" data-t="num"${max ? ` data-max="${max}"` : ""} aria-label="${label}" value="${v === null || v === undefined ? "" : v.toLocaleString("ko-KR")}">`);
  }
  const field = (text, control) => `<label class="field">${text}${control}</label>`;
  const select = (g, k, options, label) => `<select data-g="${g}" data-k="${k}" aria-label="${label}">` +
    options.map(o => `<option value="${o[0]}"${String(S[g][k]) === String(o[0]) ? " selected" : ""}>${o[1]}</option>`).join("") + "</select>";
  const check = (g, k, text) => `<label><input type="checkbox" data-g="${g}" data-k="${k}"${S[g][k] ? " checked" : ""}>${text}</label>`;

  const METHOD = { buy: "구매", craft: "제작", own: "직접 획득" };

  // 이름이 많으면 앞의 몇 개만
  const names3 = a => a.slice(0, 3).join(", ") + (a.length > 3 ? ` 외 ${a.length - 3}종` : "");

  // 고른 교역소의 재료와, 그 재료를 만드는 데 드는 하위 재료
  function materialNames() {
    const main = [], sub = [];
    items().forEach(i => Object.keys(i.mats).forEach(m => { if (!main.includes(m)) main.push(m); }));
    const walk = n => { if (D.recipes[n]) Object.keys(D.recipes[n].mats).forEach(m => {
      if (!main.includes(m) && !sub.includes(m) && !D.crops[m]) { sub.push(m); walk(m); }
    }); };
    main.forEach(walk);
    return { main, sub };
  }

  let marketText = ""; // 경매장 시세 조회 결과

  // ---------- 입력칸 그리기 ----------
  function buildSettings() {
    drawPosts();
    const card = (title, control) => `<label class="card"><span>${title}</span>${control}</label>`;
    $("setup").innerHTML = card(`운송수단 <i id="capText"></i>`, select("load", "transport", D.transports.map(t => [t.id, t.name]), "운송수단"))
      + card("파트너", `<b id="alone" hidden>알파카는 혼자 가요</b>` + select("load", "partner", D.partners.map(p => [p.id, p.name]), "파트너"))
      + `<label class="card tickcard"><span>그랜드마스터 상인</span><b><input type="checkbox" data-g="load" data-k="grandmaster"${S.load.grandmaster ? " checked" : ""}>+1칸, +100</b></label>`
      + card(`보증서 <i id="guaranteeText"></i>`, select("bonus", "guarantee", D.guarantees.map(g => [g.id, g.name]), "보증서"))
      + card(`목적지 <i id="destText"></i>`, select("top", "dest", [["auto", "절충 추천"], ["fast", "시간 대비 추천"], ["max", "최고가 추천"], ...D.towns.map(t => [t, t])], "판매할 목적지"))
      + card("재료 조달", select("top", "supply", [["own", "직접 준비"], ["mix", "최저가 추천"], ["buy", "모두 구매"]], "재료 조달"))
      + card("채우는 순서", select("top", "fill", [["tier", "상위 티어부터"], ["profit", "최대 이익"]], "짐을 채우는 순서"))
      + card("날씨", select("top", "weather", SCENE.WEATHER, "첫 화면 날씨"));

    $("load").innerHTML = `<p id="loadSummary"></p>
      <h3>이번 주에 갈 교역소</h3>
      <div class="checks">${D.posts.map(p => check("go", p.id, p.name)).join("")}</div>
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
        ${field("교역 의상 세공 레벨 (0~20)", num("speed", "level", "교역 의상 세공 레벨", 20))}
        ${field("신발", select("speed", "shoe", D.shoes.map(x => [x.id, x.name]), "신발"))}
        ${field("시즌 교역 등급", select("top", "grade", [["low", "실버5 미만"], ["ok", "실버5 이상"]], "시즌 교역 등급"))}
        ${field(`교환과 복귀 시간 (분, 기본 ${D.travel.extra})`, num("top", "extra", "교환하고 다음 교역소로 돌아오는 시간", 60))}
        ${field("교역 소요 시간 (분)", num("top", "minutes", "한 번 교역에 걸린 시간"))}
      </div>
      <div class="checks">${[...D.speedAdd, ...D.speedMain].map(b => check("speed", b.id, `${b.name} (+${b.pct}%)`)).join("")}</div>
      <p class="hint">교역 이동 속도 <b id="speedOut"></b>. 의상 세공은 레벨당 ${D.outfitStep}%예요. 의상 세공, 알파카 로브, 30% 포션은 가장 높은 하나만 적용되고 나머지는 더해져요. 타이틀의 이동 속도는 교역 중에 적용되지 않아요.</p>
      <h3>다른 기기로 옮기기</h3>
      <p class="hint">설정, 재고, 경매장 즐겨찾기를 링크에 담아 휴대폰이나 다른 PC에서 불러와요. 링크를 받은 사람은 내용을 볼 수 있어요.</p>
      <div class="buttons"><button type="button" data-move="send">옮기기 링크 복사</button></div>
      <div class="fields movein">${field("받은 링크", clearable(`<input id="moveLink" autocomplete="off" placeholder=" " aria-label="받은 옮기기 링크">`))}<button type="button" data-move="get">불러오기</button></div>
      <p class="hint" id="moveText" role="status"></p>`;
    buildGuarantee();
  }

  // 교역소 고르기: 누른 곳만 보여 줌
  function drawPosts() {
    $("posts").innerHTML = [["all", `${D.posts.filter(p => S.go[p.id]).length}곳 모두`], ...D.posts.map(p => [p.id, p.name])].map(([id, t]) => `<button type="button" class="at-${id}" data-post="${id}" aria-pressed="${view === id}">${ICONS.post(id)}${t}</button>`).join("");
    const box = $("posts"), on = box.querySelector("[aria-pressed=true]"); if (on.offsetLeft + on.offsetWidth > box.scrollLeft + box.clientWidth || on.offsetLeft < box.scrollLeft) box.scrollLeft = on.offsetLeft - 60;
  }

  function buildGuarantee() {
    const id = S.bonus.guarantee;
    $("guaranteeField").innerHTML = id === "none" || D.guarantees.find(g => g.id === id).free ? "" : field("보증서 가격 (비우면 경매장 시세)", num("guaranteePrice", id, "보증서 가격"));
  }

  function buildGoods() {
    const list = items();
    $("goods").innerHTML = `
      <div id="messages" aria-live="polite"></div>
      ${list.length ? `<table><thead><tr><th>교역품</th><th class="num">남은 횟수</th><th class="num">판매 시세</th><th class="num">개당 재료비</th><th class="num"><span class="gainName"></span></th><th class="num">적재 수량</th></tr></thead>
        ${chosen().map(id => { const g = list.filter(i => i.post === id).sort((a, b) => b.tier - a.tier); return `<tbody class="at-${id}"><tr class="group"><th colspan="6"><div><i class="mark">${ICONS.post(id)}</i><b>${g[0].postName}</b><span data-fit="${id}"></span><span class="acts"><button type="button" class="text" data-tosell="${id}">목적지 비교</button><button type="button" class="text" data-topost="${id}">필요한 재료</button><button type="button" class="text" data-done="${id}">교환 완료</button></span></div></th></tr>
        ${g.map(i => `<tr><td class="name withpic big"><i class="pic">${ICONS.of(i.name)}</i><span class="tier t${i.tier}">T${i.tier}</span>${i.name}<small class="mats">${Object.entries(i.mats).map(([m, n]) => mat(m, n)).join("")}</small><small>무게 ${i.weight}, 한 칸 ${i.stack}개</small><small data-best="${i.key}"></small></td>
          <td class="num" data-l="남은 횟수"><input inputmode="numeric" data-g="left" data-k="${i.key}" data-t="num" data-max="${i.limit}" data-int="1" aria-label="${i.name} 남은 교환 횟수" value="${leftOf(i)}"></td>
          <td class="num" data-l="판매 시세">${clearable(`<input inputmode="decimal" data-sell="${i.key}" aria-label="${i.name} 판매 시세" placeholder="${refOf(i) ? fmt(refOf(i)) : "두카트"}" value="${typed(i) === null ? "" : typed(i).toLocaleString("ko-KR")}">`)}</td>
          <td class="num" data-l="개당 재료비"><span data-cost="${i.key}"></span></td><td class="num" data-l="개당 골드 손익"><span data-gain="${i.key}"></span><small data-ducat="${i.key}"></small></td>
          <td class="num" data-l="적재 수량"><input inputmode="numeric" data-g="qty" data-k="${i.key}" data-t="num" data-int="1" data-max="${i.limit}" aria-label="${i.name} 실을 개수" value="${qtyOf(i) || ""}"></td></tr>`).join("")}</tbody>`; }).join("")}
      </table>
      <p class="hint">시세는 보너스 적용 전 개당 가격이고, 교환 완료를 누르면 남은 횟수와 보유 재료에서 차감돼요. 남은 횟수는 매주 목요일 오전 7시에 초기화돼요.</p>` : `<p>세부 설정에서 이번 주에 갈 교역소를 선택해 주세요.</p>`}`;
  }

  let matsPick = ""; // 재료 시세에서 골라 보는 묶음: main 교환 재료, sub 제작 재료
  function buildMats() {
    const { main, sub } = materialNames();
    const row = (n, i) => {
      const r = D.recipes[n];
      return `<tr><td class="name withpic"><i class="pic">${ICONS.of(n)}</i><button type="button" class="mat" data-mat="${n}">${n}</button>${r ? `<small>${r.skill}: ${recipeText(r)}</small>` : ""}${shopText(n)}<small data-when="${n}"></small></td>
        <td class="num" data-l="구매가">${num("prices", n, n + " 경매장 시세")}</td>
        <td class="num" data-l="재료 구입 제작비"><span data-craft="${n}"></span></td>
        <td class="num" data-l="성공률 (%)">${r ? num("rates", n, n + " 제작 성공률", 100) : ""}</td>
        <td class="num wide" data-l="적용 가격"><b data-pick="${n}"></b></td></tr>`;
    };
    const body = (title, names) => names.length ? `<tbody><tr class="group"><th colspan="5"><div><b>${title}</b><span>${names.length}종</span></div></th></tr>${names.map(row).join("")}</tbody>` : "";
    $("mats").innerHTML = `
      <p id="marketMsg" role="status">${marketText}</p>
      ${main.length ? `<p class="hint">구매가는 필요한 수량을 최저가부터 구입할 때의 평균 단가, 재료 구입 제작비는 하위 재료를 모두 경매장에서 구입해 만들 때의 단가예요. 직접 모아 만들면 0골드예요. 재료비는 적용 가격으로 계산해요.</p>
      <table><thead><tr><th>재료</th><th class="num">구매가</th><th class="num">재료 구입 제작비</th><th class="num">성공률 (%)</th><th class="num wide">적용 가격</th></tr></thead>${matsPick === "sub" ? "" : body("교환 재료", main)}${matsPick === "main" ? "" : body("제작 재료", sub)}</table>` : `<p>세부 설정에서 이번 주에 갈 교역소를 선택해 주세요.</p>`}`;
  }

  // ---------- 결과 갱신 ----------
  const fillNote = {}; // 교역소별로 저절로 채울 때 뺀 교역품
  let filled = "";
  // 직접 정하지 않은 교역소의 짐을 정한 순서로 채움. 시세나 설정이 바뀌면 다시 채움
  function autoFill() {
    const rate = S.top.rate === null ? D.assumedRate : S.top.rate, cap = C.capacity(D, S.load), ids = chosen().filter(id => !S.hand[id]);
    const now = JSON.stringify([ids, S.top.dest, S.top.extra, S.speed, S.towns, S.top.rate, S.top.supply, S.top.fill, S.load, S.bonus, S.left, S.sell, S.prices, S.modes, S.rates]);
    if (now === filled) return;
    filled = now;
    ids.forEach(id => {
      const list = C.itemsOf(D, id), r = fillNote[id] = S.top.fill === "tier" ? { qty: C.tierLoad(list.map(i => ({ key: i.key, tier: i.tier, price: priceOf(i), max: Math.floor(leftOf(i)), stack: i.stack, weight: i.weight })), cap), out: [], unknown: [] } : C.bestFill(D, list.map(item => ({ item, price: priceOf(item), left: leftOf(item) })), market(), bonuses(), rate, cap);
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

    const names = materialNames(), M2 = real();
    names.main.concat(names.sub).forEach(n => {
      const r = C.material(D, n, M), craft = C.material(D, n, M2).craft;
      put("data-craft", n, !D.recipes[n] ? "" : craft === null ? "미입력" : fmt(craft));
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
    const to = [...new Set(chosen().map(destOf))];
    $("destText").textContent = AUTO[S.top.dest] && to.length ? to.length > 1 ? `${to.length}곳` : to[0] : "";
    $("guaranteeText").textContent = gid === "none" ? "" : `+${g.pct}%${!gp ? "" : `, ${gp >= 1e4 ? fmt(gp / 1e4) + "만" : fmt(gp)}골드`}`;
    // 한 번에 교역소 한 곳의 물품만 싣고 가서 팜. 보증서도 한 번에 하나씩 씀
    const loads = chosen().map(id => { const list = L.filter(l => l.item.post === id); return { id, list, sum: C.summary(D, list, M, bonuses(), { rate: S.top.rate, guaranteePrice: gp }) }; });
    loads.forEach(l => { l.over = l.sum.slots > cap.slots || l.sum.weight > cap.weight; });
    const full = loads.filter(l => l.sum.count), trips = Math.max(1, full.length);
    const R = full.length ? C.total(full.map(l => l.sum)) : C.summary(D, [], M, bonuses(), { rate: S.top.rate, guaranteePrice: 0 });
    const over = loads.filter(l => l.over).map(l => l.list[0].item.postName);
    loads.forEach(l => {
      const e = document.querySelector(`[data-fit="${l.id}"]`), way = D.posts.find(x => x.id === l.id).tunnel;
      if (e) { e.textContent = `${fmt(l.sum.slots)} / ${fmt(cap.slots)}칸, 무게 ${fmt(l.sum.weight)} / ${fmt(cap.weight)}${way ? `, 마나터널 ${way}` : ""}, ${destOf(l.id)}에 판매${wayTo(l.id)[destOf(l.id)] ? `, 이동 약 ${Math.round(wayTo(l.id)[destOf(l.id)].min)}분` : ""}${S.towns[l.id] || !AUTO[S.top.dest] || !bestTown(l.id) ? "" : ` (${AUTO[S.top.dest]} 추천)`}`; e.className = l.over ? "loss" : ""; }
      const b = document.querySelector(`[data-done="${l.id}"]`); if (b) b.disabled = !l.sum.count;
    });
    const errors = [];
    const msgs = [];
    if (S.top.grade === "low") errors.push("물물교역은 시즌 교역 등급 실버5부터 가능해요.");
    if (over.length) errors.push("적재량을 초과했어요: " + over.join(", ") + ".");
    const many = L.filter(l => l.qty > leftOf(l.item)).map(l => l.item.name);
    if (many.length) errors.push("남은 교환 횟수를 초과했어요: " + names3(many));
    if (R.noCost.length) msgs.push(`경매장 시세가 없어 재료비를 계산하지 못한 교역품: ${names3(R.noCost)}. <button type="button" class="text" data-tab="mats">시세 입력</button>`);
    const auto = S.top.fill === "tier" ? [] : loads.filter(l => !S.hand[l.id] && fillNote[l.id]), left = auto.flatMap(l => fillNote[l.id].out), dark = auto.filter(l => !fillNote[l.id].tier).flatMap(l => fillNote[l.id].unknown);
    if (auto.length) msgs.push(auto.every(l => fillNote[l.id].tier) ? "재료 시세가 없어 상위 티어부터 채웠어요." : `1두카트를 ${fmt(S.top.rate === null ? D.assumedRate : S.top.rate)}골드로 계산해 최대 이익으로 채웠어요.${left.length ? ` 재료비가 더 커서 제외: ${names3(left)}.` : ""}${dark.length ? ` 시세가 없어 제외: ${names3(dark)}.` : ""}`);
    if (L.some(l => l.qty > 0 && typed(l.item) === null && !sharedAt(destOf(l.item.post), l.item))) msgs.push(`판매 시세의 흐린 숫자는 참고값이에요. <button type="button" class="text" data-tosell="">마을별 시세 입력</button>`);
    if (R.noPrice.length) msgs.push(`판매 시세를 입력하면 예상 두카트와 골드가 표시돼요. 게임의 마을별 시세 창에서 확인할 수 있어요.`);
    if (R.guaranteeGold === null) msgs.push("보증서 가격을 입력하면 차익이 계산돼요.");
    if (R.count && gid === "imp3") msgs.push("특별한 보증서의 즉시 획득 두카트는 포함하지 않았어요.");
    if (R.guaranteeGain !== null && !R.noPrice.length) {
      const B = C.bonus(D, bonuses()), times = 1 - B.withoutGuarantee / B.goldMultiplier; // 받는 양에서 보증서 몫
      msgs.push(`보증서${full.length > 1 ? ` ${full.length}장` : ""} 효과: ${fmt(R.ducats - R.base * B.withoutGuarantee)}두카트, ${fmt(R.gold * times)}골드 추가 획득`);
    }

    const unpriced = R.noPrice.length && R.noPrice.length === L.filter(l => l.qty > 0).length;
    // 시세를 하나도 안 넣었으면 금액 대신 교환 재료를 얼마나 준비했는지 보여 줌
    const direct = C.prep(D, L, M, S.have).filter(r => r.direct), readyText = `${direct.filter(r => r.short <= 0).length} / ${direct.length}종`;
    const showProfit = R.count && R.profit !== null && S.top.rate !== null; // 두카트까지 골드로 합칠 때만 차익을 크게 보여 줌
    const perHour = S.top.minutes > 0 && R.count ? 60 / (S.top.minutes * trips) : null;
    const amount = showProfit ? fmt(R.profit) + "골드" : R.count ? unpriced ? readyText : fmt(R.ducats) + "두카트" : "적재한 교역품 없음";
    const what = showProfit ? "예상 차익" : "예상 시즌 두카트";

    const span = f => `<span class="${f[0]}">${f[1]}</span>`;
    const where = loads.length > 1 ? `교역소 ${loads.length}곳 ` : loads.length ? `${D.posts.find(p => p.id === loads[0].id).name}에서 ${destOf(loads[0].id)}까지 ` : "";
    const profitText = R.count && !unpriced && R.profit !== null && !showProfit ? `골드 손익 ${fmt(R.profit)}` : "";
    // 칸과 무게는 한 곳을 볼 때만. 여러 곳의 짐은 따로 나르므로 더하지 않고, 교역품의 교역소 제목 줄에 나옴
    const under = [[R.profit < 0 ? "bad" : "", profitText], ...(loads.length === 1 ? [[loads[0].over ? "bad" : "", `${fmt(loads[0].sum.slots)} / ${fmt(cap.slots)}칸`], [loads[0].over ? "bad" : "", `무게 ${fmt(loads[0].sum.weight)} / ${fmt(cap.weight)}`]] : [])].filter(f => f[1]);
    $("money").innerHTML = `${unpriced && !showProfit ? "교환 재료 준비" : where + what}<b>${what === "예상 시즌 두카트" ? amount.replace("두카트", "") : amount}</b><p>${under.map(span).join("") || "&nbsp;"}</p>`;
    // 위에 붙는 줄에는 결과 두 가지만. 자세한 계산은 교역품 화면의 손익 계산에 있음
    const facts = [["", unpriced && !showProfit ? "교환 재료 " + amount : amount]];
    if (profitText) facts.push([R.profit < 0 ? "bad" : "", profitText]);
    if (perHour) facts.push(["opt", "시간당 " + (showProfit ? fmt(R.profit * perHour) + "골드" : fmt(R.ducats * perHour) + "두카트")]);
    $("numbers").innerHTML = facts.map(span).join("");
    // 손익 계산: 획득 골드 - 재료비 - 보증서 = 골드 손익
    const how = { own: "직접 준비", mix: "최저가 추천", buy: "모두 구매" }[S.top.supply], cell = (t, v, cls) => `<div class="${cls || ""}"><dt>${t}</dt><dd>${v}</dd></div>`;
    const sum = !R.count || unpriced ? "" : `<dl class="ledger">${showProfit ? cell("판매 두카트", fmt(R.ducats)) : ""}${cell("획득 골드", fmt(R.gold))}${cell(`재료비 <small>${how}${R.noCost.length ? ", 일부 시세 없음" : ""}</small>`, !R.noCost.length || R.cost ? fmt(R.cost) : "모름", "minus")}${gid === "none" ? "" : cell(`보증서${full.length > 1 ? ` ${full.length}장` : ""}`, R.guaranteeGold === null ? "가격 미입력" : fmt(R.guaranteeGold), "minus")}${cell(showProfit ? "예상 차익" : "골드 손익", R.profit === null ? "모름" : fmt(R.profit), "equal" + (R.profit < 0 ? " loss" : ""))}</dl>`;
    $("errors").textContent = errors.join(" ");
    $("messages").innerHTML = sum + (msgs.length ? `<ul class="notes">${msgs.map(m => `<li>${m}</li>`).join("")}</ul>` : "");
    const bn = bonuses(), parts = [["교역 마스터리", bn.mastery], ["펫 하모니", bn.harmony], ["윌리엄", bn.william], ["기타", bn.other], [g.name + (g.goldOut ? "(두카트만)" : ""), g.pct]].filter(x => x[1]);
    $("bonusText").textContent = `판매 두카트와 획득 골드에 ${parts.map(x => `${x[0]} ${x[1]}%`).join(" + ") || "보너스 없음"}${parts.length > 1 ? ` = ${C.bonus(D, bn).pct}%` : ""} 적용${g.instant ? `, 보증서 즉시 획득 ${fmt(g.instant)}두카트` : ""}`.replace("보너스 없음 적용", "적용 중인 보너스 없음");
    $("loadSummary").textContent = `${D.transports.find(t => t.id === S.load.transport).name}, ${cap.slots}칸, 무게 ${fmt(cap.weight)}, 판매 보너스 +${C.bonus(D, bonuses()).pct}%${S.bonus.double ? ", 2배 이벤트" : ""}`;

    // 수레 위 상자: 풍경에 나오는 교역소의 짐을 높은 티어부터 한 칸에 하나씩
    const boxes = [], here = view === "all" ? chosen()[0] || "pera" : view;
    L.filter(l => l.qty > 0 && l.item.post === here).sort((a, b) => b.item.tier - a.item.tier).forEach(l => {
      for (let n = l.qty; n > 0 && boxes.length < 60; n -= l.item.stack) boxes.push({ tier: l.item.tier, count: Math.min(n, l.item.stack) });
    });
    SCENE.cargo(boxes, cap.slots);
    // 풍경은 보고 있는 교역소. 전체를 볼 때는 첫 교역소
    SCENE.place(here);

    drawPrep(M);
    drawRank();
    drawTools();
    drawCard();
  }

  // ---------- 재료 준비 ----------
  // 구매가와 제작비를 견줘 더 나은 쪽을 알려 줌
  function advice(r, M) {
    if (C.isSeason(D, r.name) && !S.modes[r.name]) { const p = S.prices[r.name]; return D.crops[r.name] ? D.crops[r.name] + "에서 수확" : p === undefined ? "직접 준비" : `구입 시 개당 ${fmt(p)}골드`; }
    const c = C.material(D, r.name, real()), link = n => `<button type="button" class="text" data-toprice="${n}">시세 입력</button>`;
    // 직접 준비: 드는 돈이 없으므로 살 때의 값만 참고로 보여 줌
    if (S.top.supply === "own" && !S.modes[r.name]) return c.buy === null ? "직접 준비" : `구입 시 개당 ${fmt(c.buy)}골드${c.craft === null ? "" : `<br>재료 구입 후 제작 시 ${fmt(c.craft)}골드`}`;
    if (!D.recipes[r.name]) return c.buy === null ? `구매가 미입력 ${link(r.name)}` : `구매가 ${fmt(c.buy)}`;
    if (c.craft === null) {
      const why = c.missing.length ? c.missing : [r.name];
      return `${c.buy === null ? "" : `구매가 ${fmt(c.buy)}, `}제작비 계산에 ${names3(why)} 시세 필요 ${link(why[0])}`;
    }
    if (c.buy === null) return `제작비 ${fmt(c.craft)}, 구매가 미입력 ${link(r.name)}`;
    const best = c.craft < c.buy ? "craft" : "buy", gap = Math.abs(c.buy - c.craft), other = S.top.supply !== "own" && r.method !== best && r.method !== "own";
    return `${gap ? `<b class="${other ? "loss" : ""}">${best === "craft" ? "제작" : "구입"} 시 ${fmt(gap)}골드 저렴</b>` : "구매가와 제작비가 같음"}<br>구매가 ${fmt(c.buy)}, 제작비 ${fmt(c.craft)}`;
  }

  const VIEWS = [["skill", "스킬별"], ["post", "교역소별"], ["method", "조달 방식별"]];
  function prepGroups(rows, L) {
    if (S.prep.view === "post") {
      const how = Object.fromEntries(rows.map(r => [r.name, r.method]));
      return C.byPost(L, S.have).map(g => ({ ...g, rows: g.rows.map(r => ({ ...r, method: how[r.name] })) }));
    }
    const groups = [], first = "탈틴 농장", last = ["상점 재료", "그 밖의 재료"];
    rows.forEach(r => {
      const title = S.prep.view === "method" ? METHOD[r.method] : C.isSeason(D, r.name) ? first : skillOf(r.name) || last[D.shop.includes(r.name) ? 0 : 1];
      let g = groups.find(x => x.id === title);
      if (!g) groups.push(g = { id: title, title, rows: [] });
      g.rows.push({ ...r, before: 0, upto: r.need });
    });
    if (S.prep.view !== "method") groups.filter(g => g.id === first).forEach(g => g.rows.sort((a, b) => b.direct - a.direct)); // 완제품을 먼저
    const order = S.prep.view === "method" ? ["제작", "구매", METHOD.own] : [first, ...groups.map(g => g.id).filter(t => t !== first && !last.includes(t)).sort(), ...last];
    return groups.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }

  // 묶음을 대표하는 그림. 교역소는 풍경, 생산 스킬은 그 스킬로 만드는 재료
  const GROUP_ICON = { "탈틴 농장": "탈틴 농장 블랙베리", "매직 크래프트": "실리엔", "목공": "고급 나무장작", "방직": "굵은 실뭉치", "요리": "새우 조련 미끼", "제련": "은판", "제분": "밀가루", "포션 조제": "생명력 500 포션", "핀즈 크래프트": "조화의 코스모스 퍼퓸", "필기구 크래프트": "마법의 깃털펜", "합성": "빤짝이 종이", "핸디크래프트": "건초 더미", "힐웬 공학": "스핀 기어", "상점 재료": "설탕", "그 밖의 재료": "블러디 허브", "제작": "고급 옷감", "구매": "금괴", "직접 획득": "싱싱한 풀" };
  const groupIcon = id => ICONS.post(id || "all") || ICONS.of(GROUP_ICON[id] || "");
  // 재료 하나의 조달 방식 고르기. r = { name, method }
  function modeSelect(r) {
    const c = D.recipes[r.name], mode = S.modes[r.name] || "";
    return `<select data-g="modes" data-k="${r.name}" aria-label="${r.name} 조달 방법">${[["", mode ? "기본 방식" : `기본 (${METHOD[r.method]})`], ["auto", "최저가 추천"], ["buy", "구매"], ...(c ? [["craft", "제작"]] : []), ["own", METHOD.own]].map(o => `<option value="${o[0]}"${mode === o[0] ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`;
  }
  let prepPicks = []; // 왼쪽 목록에 보여 줄 묶음: { id, title, done, all, on }
  function drawPrep(M) {
    const week = S.prep.scope === "week";
    const L = items().map(i => ({ item: i, qty: week ? leftOf(i) : qtyOf(i) })).sort((a, b) => b.item.tier - a.item.tier);
    const order = chosen();
    if (S.prep.view === "post") L.sort((a, b) => order.indexOf(a.item.post) - order.indexOf(b.item.post));
    const rows = C.prepAll(D, L, M, S.have), sets = prepGroups(rows, L);
    const shown = sets.some(g => g.id === S.prep.pick) ? sets.filter(g => g.id === S.prep.pick) : sets;
    const all = shown.flatMap(g => g.rows), done = list => list.filter(r => r.short <= 0).length;
    // 교환 재료를 전부 살 때와 지금 조달 방법대로 준비할 때의 차이
    const saved = rows.filter(r => r.direct).reduce((n, r) => { const c = C.material(D, r.name, M); return n + (c.buy !== null && c.cost !== null ? (c.buy - c.cost) * r.short : 0); }, 0);
    // 다시 그려도 입력하던 칸을 잃지 않게 기억해 둠. 같은 재료가 두 교역소에 나올 수 있어 몇 번째인지도 기억
    const el = document.activeElement, twins = (g, k) => [...$("prep").querySelectorAll("[data-k]")].filter(e => e.dataset.k === k && e.dataset.g === g);
    const at = el && el.closest("#prep") && el.dataset.k ? { g: el.dataset.g, k: el.dataset.k, v: el.value, pos: el.selectionStart, n: twins(el.dataset.g, el.dataset.k).indexOf(el) } : null;
    const again = el && el.closest("#prep") && "ready" in el.dataset, value = again && el.dataset.ready;
    const canNow = r => r.method === "craft" ? C.canMake(D, S.have, M, r.name, r.short) : 0;
    const see = { all: () => true, todo: r => r.short > 0, now: r => canNow(r) > 0 }[S.prep.show] || (() => true), view = shown.map(g => ({ ...g, list: g.rows.filter(see) })).filter(g => g.list.length);
    const row = r => { const c = D.recipes[r.name], farm = C.isSeason(D, r.name);
      return `<tr class="${r.short <= 0 ? "ready" : ""}"><td class="name"><label class="tick"><input type="checkbox" data-ready="${r.name}" data-need="${r.upto}" data-before="${r.before}"${r.method === "craft" && c ? " data-craft-it" : ""}${r.short <= 0 ? " checked" : ""}${r.covered ? " disabled" : ""}><i class="pic">${ICONS.of(r.name)}</i></label><button type="button" class="mat" data-mat="${r.name}">${r.name}</button>${c ? `<small class="mats">${S.prep.view === "skill" && !farm ? "" : `<span class="skill">${c.skill}</span>`}${Object.entries(c.mats).map(([m, n]) => mat(m, n)).join("")}${c.out ? `<span>${c.out}개 제작</span>` : ""}</small>` : ""}${!c && (D.from[r.name] || D.crops[r.name] || S.prep.view !== "skill") ? D.from[r.name] || D.crops[r.name] ? `<small>획득처: ${D.crops[r.name] || D.from[r.name][0]}</small>` : shopText(r.name) : ""}${canNow(r) ? `<button type="button" class="makenow" data-makenow="${canNow(r)}" data-name="${r.name}">지금 ${fmt(canNow(r))}개 제작</button>` : ""}<small class="uses">${r.covered ? "상위 재료를 모두 준비해서 더 필요하지 않아요" : `사용처: ${names3(r.uses)}`}</small></td>
        <td class="num" data-l="필요"><span>${r.covered ? "0" : fmt(r.need)}</span></td>
        <td class="num" data-l="보유">${stepper(r.name)}</td>
        <td class="num" data-l="부족"><b>${r.short > 0 ? fmt(r.short) : "완료"}</b></td>
        <td class="wide" data-l="조달">${modeSelect(r)}<small>${advice(r, M)}</small></td></tr>`; };
    prepPicks = rows.length ? [{ id: "", title: "전체", rows: sets.flatMap(g => g.rows) }, ...sets].map(g => ({ id: g.id, title: g.title, done: done(g.rows), all: g.rows.length, on: (shown === sets ? "" : S.prep.pick) === g.id })) : [];
    $("prep").innerHTML = `
      ${rows.length ? `
      <div class="prephead"><p>${all.length}종 중 <b>${done(all)}종</b> 준비 완료${shown === sets && saved >= 1 ? `. 교환 재료를 모두 구매할 때보다 <b>${fmt(saved)}골드</b> 절약` : ""}</p>${segs("show", "보기", [["all", "전체"], ["todo", "남은 재료"], ["now", "지금 제작 가능"]], S.prep.show)}</div>
      ${view.length ? "" : `<p class="hint">${S.prep.show === "now" ? "지금 가진 재료로 만들 수 있는 것이 없어요. 하위 재료의 보유 수량을 입력하면 여기에 나와요." : "여기 있는 재료를 모두 준비했어요."}</p>`}
      <table class="prep"${view.length ? "" : " hidden"}><thead><tr><th>재료</th><th class="num">필요</th><th class="num">보유</th><th class="num">부족</th><th class="wide">조달</th></tr></thead>
      ${view.map(g => `<tbody class="at-${g.id}"><tr class="group"><th colspan="5"><div><i class="mark">${groupIcon(g.id)}</i><b>${g.title}</b><span>${done(g.rows)} / ${g.rows.length}종 완료</span></div></th></tr>${g.list.map(row).join("")}</tbody>`).join("")}</table>` : `<p>${!items().length ? "세부 설정에서 이번 주에 갈 교역소를 선택해 주세요." : week ? "이번 주 교환을 모두 마쳤어요." : "교역품을 적재하면 필요한 재료가 표시돼요."}</p>`}`;
    if (at) {
      const back = twins(at.g, at.k)[at.n];
      if (back) { back.focus({ preventScroll: true }); if (back.tagName === "INPUT") { back.value = at.v; back.setSelectionRange(at.pos, at.pos); } }
    } else if (again) {
      const same = [...$("prep").querySelectorAll(`[data-ready]`)].find(e => e.dataset.ready === value);
      if (same) same.focus({ preventScroll: true });
    }
  }

  // ---------- 위에 붙는 줄: 화면마다 자주 쓰는 고르기와 단추 ----------
  // 내용이 바뀐 때만 다시 그리고, 스크롤한 자리와 누르던 단추를 그대로 둠
  function fillBox(box, html) {
    if (box.dataset.html === html) return;
    const inner = box.querySelector(".items"), left = inner ? inner.scrollLeft : 0, top = box.scrollTop, el = box.contains(document.activeElement) && document.activeElement;
    box.dataset.html = html; box.innerHTML = html;
    box.scrollTop = top;
    const items = box.querySelector(".items"), on = items && items.querySelector("[aria-pressed=true]");
    // 휴대폰에서 옆으로 미는 목록: 새로 고른 것이 보이는 자리로, 아니면 밀어 둔 그대로
    if (items) { items.scrollLeft = on && box.dataset.on !== on.textContent.replace(/[\d/]+$/, "") ? on.offsetLeft - 8 : left; box.dataset.on = on ? on.textContent.replace(/[\d/]+$/, "") : ""; }
    if (el) { const same = [...box.querySelectorAll("button")].find(b => JSON.stringify({ ...b.dataset }) === JSON.stringify({ ...el.dataset })); if (same) same.focus({ preventScroll: true }); }
  }
  // 왼쪽 목록의 한 칸. 시작한 것만 진행 막대가 보이고, 다 하면 체크로 바뀜. none: 하나도 없을 때 숫자 대신 쓸 글자
  const tick = icon("M2 6.500l2.700 2.700L10 3.500");
  const sideItem = (attr, id, on, pic, title, n, of, none) => `<button type="button" data-${attr}="${id}" aria-pressed="${on}"><i>${pic}</i><span>${title}${n && n < of ? `<u style="--done:${(n / of * 100).toFixed(1)}%"></u>` : ""}</span><small${n === of ? ` class="ok" aria-label="완료"` : ""}>${n === of ? tick : !n && none ? none : `${n}/${of}`}</small></button>`;
  // 휴대폰에서 옆으로 미는 목록을 한꺼번에 펼쳐 봄
  const sideList = (box, html) => `<div class="items">${html}</div><button type="button" class="unfold" data-act="unfold">${box.classList.contains("open") ? "접기" : "펼치기"}</button>`;
  const segs = (attr, label, list, now) => `<div class="segs" role="group" aria-label="${label}">${list.map(([id, t]) => `<button type="button" data-${attr}="${id}" data-t="${t}" aria-pressed="${now === id}">${t}</button>`).join("")}</div>`;
  function drawTools() {
    const acts = list => list.map(([id, t]) => `<button type="button" data-act="${id}">${t}</button>`).join("");
    fillBox($("tools"), !chosen().length ? "" : {
      goods: acts([["fill", "다시 채우기"], ["clear", "비우기"], ["week", "횟수 초기화"]]),
      prep: segs("scope", "필요한 수량의 기준", [["load", "적재 수량 기준"], ["week", "주간 한도 기준"]], S.prep.scope),
      mats: segs("matspick", "골라 보기", [["", "전체"], ["main", "교환 재료"], ["sub", "제작 재료"]], matsPick) + acts([["market", "최신 시세 불러오기"]]),
      gather: window.documentPictureInPicture ? acts([["float", "작은 창으로 띄우기"]]) : "",
      sell: acts([["copy", "입력한 시세 복사"]])
    }[S.prep.tab] || "");
    // 왼쪽 목록: 그림, 이름, 준비한 정도
    if (S.prep.tab === "prep") fillBox($("prepSide"), !prepPicks.length ? "" : segs("view", "묶는 기준", VIEWS, S.prep.view)
      + sideList($("prepSide"), prepPicks.map(g => sideItem("pick", g.id, g.on, groupIcon(g.id), g.title, g.done, g.all)).join("")));
  }

  // ---------- 재료 상세: 누른 재료의 만드는 법 ----------
  let card = []; // 보고 있는 재료. 하위 재료를 누르면 뒤에 쌓임
  let spot = null; // 처음 누른 글자의 자리
  function openCard(n, from) {
    const first = !card.length;
    if (from && !from.closest("#card")) { spot = from.getBoundingClientRect(); if (!first) card = []; }
    if (card[card.length - 1] !== n) card.push(n);
    if (first) history.pushState({ tab: S.prep.tab, view, card: true }, "", location.hash); // 뒤로 가기로 닫음
    drawCard();
  }
  // PC 에서는 누른 글자 바로 옆에 띄움. 오른쪽이 좁으면 왼쪽, 아래가 좁으면 위로 올림. 휴대폰은 아래에서 올라옴 (style.css)
  function placeCard() {
    const box = $("card"), w = box.offsetWidth, h = box.offsetHeight, wide = document.documentElement.clientWidth;
    // 빠른 검색에서 왔으면 누른 글자가 없으므로 가운데에
    if (!spot) { box.style.left = Math.max(12, (wide - w) / 2) + "px"; box.style.top = Math.max(12, (innerHeight - h) / 2) + "px"; return; }
    const x = spot.right + 14 + w < wide - 12 ? spot.right + 14 : spot.left - 14 - w;
    box.style.left = Math.min(Math.max(12, x), wide - w - 12) + "px";
    box.style.top = Math.max(12, Math.min(spot.top - 24, innerHeight - h - 12)) + "px";
  }
  function closeCard() { if (!card.length) return; card = []; drawCard(); if (history.state && history.state.card) { skip = true; history.back(); } }
  // 만든 개수 칸의 처음 값: 지금 만들 수 있는 만큼, 없으면 모자란 만큼
  const makeFor = (r, row, n, M) => row && row.short > 0 ? C.canMake(D, S.have, M, n, row.short) || row.short : r.out || 1;
  function drawCard() {
    const box = $("card"), n = card[card.length - 1];
    box.classList.toggle("open", !!n);
    if (!n) { box.innerHTML = ""; return; }
    const r = D.recipes[n], M = market(), rows = C.prepAll(D, lines(), M, S.have), row = rows.find(x => x.name === n), need = row ? row.need : 0, from = [D.crops[n], ...(D.from[n] || []), D.shop.includes(n) && !D.from[n] && "상점에서 구매 가능"].filter(Boolean);
    const times = r && need ? Math.ceil(Math.max(0, row.short) / (r.out || 1)) : 0; // 모자란 만큼 만드는 횟수
    const el = document.activeElement, qtyNow = el && el.id === "makeQty" ? el.value : null, typing = el && box.contains(el) && el.dataset.g === "have" ? [el.value, el.selectionStart] : null, choosing = el && box.contains(el) && el.dataset.g === "modes";
    const uses = row ? row.uses : D.posts.flatMap(p => C.itemsOf(D, p.id)).filter(i => i.mats[n]).map(i => i.name).concat(Object.keys(D.recipes).filter(k => D.recipes[k].mats[n] && !k.startsWith("탈틴 농장")));
    box.innerHTML = `<div class="top"><div class="head">${card.length > 1 ? `<button type="button" class="text" data-act="cardback" aria-label="이전 재료">${back}</button>` : ""}<i class="pic">${ICONS.of(n)}</i><h2>${n}</h2><button type="button" class="text" data-act="cardclose" aria-label="닫기">${cross}</button></div>
        <div class="counts"><span>필요<b>${fmt(need)}</b></span><span>보유${stepper(n)}</span><span>부족<b class="${need && row.short <= 0 ? "ok" : ""}">${!need ? 0 : row.short > 0 ? fmt(row.short) : "완료"}</b></span></div></div>
      <div class="body">${r ? `<h3><span class="skill">${r.skill}</span>${r.out ? ` 한 번에 ${r.out}개` : ""}</h3><ul>${Object.entries(r.mats).map(([m, c]) => `<li>${mat(m)}<span>${fmt(c)}개${times > 1 ? `<small>총 ${fmt(c * times)}개</small>` : ""}</span></li>`).join("")}</ul>${times > 1 ? `<p class="hint">부족분 ${fmt(row.short)}개, 제작 ${fmt(times)}회 필요</p>` : ""}<div class="making"><label class="field">만든 개수<input id="makeQty" inputmode="numeric" autocomplete="off" data-int="1" value="${makeFor(r, row, n, M)}"></label><button type="button" data-made="${n}">제작 완료</button></div><p class="hint">보유 수량에 더하고, 갖고 있던 하위 재료는 빼요.</p>` : ""}
        ${from.length || !r ? `<h3>${r ? "다른 획득처" : "획득처"}</h3>${from.length ? from.map(t => `<p>${t}</p>`).join("") : `<p>확인된 획득처가 없어요.</p>`}${D.from[n] ? `<p class="hint">유저 정보를 모은 내용으로, 게임과 다를 수 있어요.</p>` : ""}` : ""}
        ${D.crops[n] ? "" : `<h3>조달 방식</h3>${modeSelect({ name: n, method: row ? row.method : C.material(D, n, M).method })}<p class="cost">${advice({ name: n, method: C.material(D, n, M).method }, M)}</p>`}
        ${uses.length ? `<h3>사용처</h3><p>${uses.map(u => D.recipes[u] ? mat(u) : u).join(D.recipes[uses[0]] ? " " : ", ")}</p>` : ""}
        <div class="buttons more">${need ? `<button type="button" data-findmat="${n}">재료 준비에서 보기</button>` : ""}</div></div>`;
    placeCard();
    if (qtyNow !== null) { const q = $("makeQty"); if (q) { q.focus({ preventScroll: true }); q.value = qtyNow; } }
    if (choosing) { const now = box.querySelector("[data-g=modes]"); if (now) now.focus({ preventScroll: true }); }
    if (typing) { const now = box.querySelector("[data-g=have]"); now.focus({ preventScroll: true }); now.value = typing[0]; now.setSelectionRange(typing[1], typing[1]); }
  }

  // ---------- 목적지 비교 ----------
  const sellItems = () => chosen().flatMap(id => C.itemsOf(D, id).sort((a, b) => b.tier - a.tier));
  const nowItem = () => { const list = sellItems(); return S.prep.sell === "all" ? null : list.find(i => i.key === S.prep.sell) || null; }; // 없으면 교역소별 합계를 봄
  const filledTowns = i => D.towns.filter(t => typedAt(t, i) !== null).length;
  // 게임의 마을별 시세 창과 같은 순서. 교역품 하나를 고르고 열두 마을을 이어서 넣음
  function drawSellSide(item) {
    const whole = chosen().length > 1 ? "교역소별 합계" : `${D.posts.find(p => p.id === chosen()[0]).name} 전체`;
    fillBox($("sellSide"), sideList($("sellSide"), `<button type="button" data-sellitem="all" aria-pressed="${!item}"><i>${ICONS.post(chosen().length > 1 ? "all" : chosen()[0])}</i><span>${whole}</span></button>` + chosen().map(id => `<h3>${D.posts.find(p => p.id === id).name}</h3>` + sellItems().filter(i => i.post === id).map(i => sideItem("sellitem", i.key, !!item && i.key === item.key, ICONS.of(i.name), i.name, filledTowns(i), D.towns.length, D.towns.some(t => sharedAt(t, i)) ? "기준" : "")).join("")).join("")));
  }
  function buildSell() {
    const item = nowItem();
    if (!chosen().length) { fillBox($("sellSide"), ""); $("sell").innerHTML = `<p>세부 설정에서 이번 주에 갈 교역소를 선택해 주세요.</p>`; return; }
    drawSellSide(item);
    if (!item) { $("sell").innerHTML = `<div id="rank"></div>`; return drawRank(); }
    S.prep.sell = item.key;
    $("sell").innerHTML = `
      <div class="towns"><p class="now"><i class="pic">${ICONS.of(item.name)}</i><b>${item.name}</b><span class="tier t${item.tier}">T${item.tier}</span><button type="button" class="text" data-act="emptysell">이 교역품 비우기</button></p>
      <div class="towngrid">${D.towns.map(t => `<label class="field">${t}${clearable(`<input inputmode="numeric" autocomplete="off" data-sellat="${t}|${item.key}" value="${typedAt(t, item) === null ? "" : fmt(typedAt(t, item))}" placeholder="${sharedAt(t, item) ? fmt(sharedAt(t, item)) : " "}">`)}</label>`).join("")}</div>
      <p class="hint">당일 시세를 확인할 때만 입력하면 돼요. 게임의 마차에서 교역품을 누르면 마을별 시세가 표시돼요. Enter를 누르면 다음 칸으로 이동해요.</p></div>
      <div id="rank"></div>`;
    drawRank();
  }
  function drawRank() {
    if (!$("rank")) return;
    const item = nowItem();
    drawSellSide(item);
    $("rank").innerHTML = chosen().filter(id => !item || id === item.post).map(id => {
      const L = lines().filter(l => l.item.post === id), list = C.compare(D, L, townPrice, bonuses()), best = list[0], here = destOf(id), at = S.sellAt[id];
      const name = D.posts.find(p => p.id === id).name, some = list.filter(r => r.have), full = list.filter(r => r.full);
      const head = `<div class="group at-${id}"><div><i class="mark">${ICONS.post(id)}</i><b>${name}</b><span>${at ? `${new Date(at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })} 입력` : D.townPricesDate ? `${D.townPricesDate} 기준 시세` : ""}</span></div></div>`;
      if (!best.total) return head + `<p class="hint">적재한 교역품이 없어요.</p>`;
      if (!some.length) return head + `<p class="hint">적재한 교역품 ${best.total}종의 마을별 시세를 입력하면 순위가 표시돼요.</p>`;
      const way = wayTo(id), mins = r => way[r.town] ? way[r.town].min : null, rate = r => r.ducats / (mins(r) + extraMin()), timed = full.length > 0 && full.every(r => mins(r) !== null);
      const mode = !timed ? "max" : AUTO[S.top.dest] ? S.top.dest : "auto", rich = full[0]; // 많이 받는 순서로 와 있음
      const first = full.length ? full.find(r => AUTO[S.top.dest] && r.town === bestTown(id)) || C.choose(D, full, t => way[t] ? way[t].min : null, mode, extraMin()) : null;
      const order = { auto: (a, b) => mins(a) - mins(b), fast: (a, b) => rate(b) - rate(a), max: () => 0 }[mode];
      if (timed) some.sort((a, b) => b.full - a.full || (a.full ? order(a, b) : b.have - a.have));
      const size = r => mode === "fast" ? rate(r) / Math.max(...full.map(rate)) : r.ducats / rich.ducats, gap = timed ? Math.round(mins(rich) - mins(first)) : 0, ship = timed && way[first.town].ships[0];
      const why = !timed || rich === first ? "가장 비싼 곳이에요." : `${{ auto: `최고가의 ${Math.round(first.ducats / rich.ducats * 100)}%를 받으면서 가장 가까워요. `, fast: "1분에 받는 두카트가 가장 많아요. ", max: "" }[mode]}최고가인 ${rich.town}${batchim(rich.town) ? "은" : "는"} ${fmt(rich.ducats - first.ducats)}두카트 높고 ${gap > 0 ? `약 ${gap}분 더 걸려요.` : "걸리는 시간은 비슷해요."}`;
      const lead = !full.length ? "" : `<b>${first.town}</b>${timed ? `까지 약 <b>${Math.round(mins(first))}분</b>` : " 판매 시"}, <b>${fmt(first.ducats)}두카트</b>, 골드 ${fmt(first.gold)}. ${timed ? why : "이동 시간 자료가 없어 시세만 비교했어요."}${ship ? `<br>${ship.from}에서 ${ship.to}행 배를 타요.${ship.leave ? ` 다음 출항까지 <span data-sail="${D.travel.ships.findIndex(x => x.leave && (x.from === ship.from || x.to === ship.from))}"></span>` : ""}` : ""}`;
      const lack = L.filter(l => l.qty > 0 && !D.towns.some(t => townPrice(t, l.item) !== null)).map(l => l.item.name);
      return head + (full.length ? `<p class="best">${lead}</p>` : `<p class="hint">시세를 더 입력하면 순위가 표시돼요${lack.length ? ". 미입력: " + names3(lack) : ""}</p>`)
        + `<ol class="rank">${some.map(r => `<li class="${r.town === here ? "on" : ""}${r.full ? "" : " part"}"><b>${r.town}</b><span class="bar"><i style="width:${r.full ? Math.max(4, size(r) * 100).toFixed(1) : 0}%"></i></span><span class="sum">${r.full ? fmt(r.ducats) : `${r.have} / ${r.total}종 입력`}</span><span class="trip">${way[r.town] ? `${way[r.town].ships.length ? "배, " : ""}약 ${Math.round(way[r.town].min)}분` : ""}</span>${r.town === here ? `<em>목적지</em>` : r.full ? `<button type="button" class="text" data-settown="${id}|${r.town}">목적지로 지정</button>` : "<em></em>"}</li>`).join("")}</ol>`;
    }).join("") + `<p class="hint">이동 시간은 유저가 잰 기록을 지금 운송수단과 이동 속도로 바꾼 어림값이에요. 배는 평균 대기 시간을 더했고, 최대 9분까지 기다릴 수 있어요.${S.top.dest === "fast" ? ` 순위에는 교환과 복귀 시간 ${extraMin()}분도 더해요.` : S.top.dest === "max" ? "" : ` 절충 추천은 최고가의 ${D.travel.good * 100}% 이상 받는 곳 중 가장 가까운 마을이에요.`}</p>`;
    tickSail();
  }
  // 배 출항까지 남은 시간. 목적지 비교를 보고 있을 때만 1초마다 바꿈
  function tickSail() {
    document.querySelectorAll("[data-sail]").forEach(e => { const n = C.sailsIn(D.travel.ships[e.dataset.sail], Date.now()); e.textContent = `${Math.floor(n / 60)}분 ${String(n % 60).padStart(2, "0")}초`; });
  }
  setInterval(tickSail, 1000);
  // 여러 칸을 한꺼번에 넣음
  function putSell(item, values) {
    Object.entries(values).forEach(([town, v]) => { S.sell[town + "|" + item.key] = v; });
    S.sellAt[item.post] = Date.now();
    buildSell(); refresh();
  }

  // ---------- 희귀 채집물 ----------
  let small = null, gatherKey = ""; // small: 게임 위에 띄운 작은 창
  const clockShift = () => S.gather.clock === null ? D.clock : S.gather.clock;
  const erinnNow = () => C.erinn(Date.now(), clockShift());
  const erinnText = at => { const h = Math.floor(at / 60), m = Math.floor(at % 60); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m).padStart(2, "0")}`; };
  const minSec = n => { const t = Math.max(0, Math.ceil(n)); return `${Math.floor(t / 60)}분 ${String(t % 60).padStart(2, "0")}초`; };
  // 열려 있는 것은 먼저 닫히는 순서, 닫혀 있는 것은 먼저 열리는 순서
  function rareList(at, onlyPicked) {
    return D.rare.filter(r => !onlyPicked || S.gather.pick.includes(r.name)).map(r => ({ r, ...C.rareAt(r, at) })).sort((a, b) => b.open - a.open || a.wait - b.wait);
  }
  function drawGather() {
    const box = $("gather"), at = erinnNow(), only = S.gather.only && S.gather.pick.length > 0, list = rareList(at, only);
    const need = Object.fromEntries(C.prepAll(D, items().map(i => ({ item: i, qty: S.prep.scope === "week" ? leftOf(i) : qtyOf(i) })), market(), S.have).filter(r => r.short > 0).map(r => [r.name, r.short]));
    const key = JSON.stringify([list.map(x => [x.r.name, x.open]), S.gather, need]);
    if (key !== gatherKey || !box.innerHTML) {
      gatherKey = key;
      const el = document.activeElement, back = el && box.contains(el) ? el.dataset : null;
      const row = x => { const r = x.r, parts = r.to < r.from ? [[r.from, 24], [0, r.to]] : [[r.from, r.to]];
        return `<li class="${x.open ? "open" : ""}"><label class="tick"><input type="checkbox" data-rare="${r.name}"${S.gather.pick.includes(r.name) ? " checked" : ""} aria-label="${r.name} 고르기"><i class="pic">${ICONS.of(r.name)}</i></label>
          <div><b>${r.name}</b>${need[r.name] ? `<em class="need">${fmt(need[r.name])}개 필요</em>` : ""}<small>${r.place}, ${r.skill}</small></div>
          <div class="day"><span>${parts.map(([a, b]) => `<i style="left:${a / 24 * 100}%;width:${(b - a) / 24 * 100}%"></i>`).join("")}<u></u></span><small>${String(r.from).padStart(2, "0")}:00 ~ ${String(r.to).padStart(2, "0")}:00</small></div>
          <div class="left"><b data-wait="${r.name}"></b><small>${x.open ? "남음" : "뒤 시작"}</small></div></li>`; };
      const group = (title, l) => l.length ? `<h3>${title}</h3><ol class="rare">${l.map(row).join("")}</ol>` : "";
      box.innerHTML = `<div class="clock"><p>에린 시간 <b id="erinn"></b></p><div class="sound"><label class="tick"><input type="checkbox" data-sound${S.gather.sound ? " checked" : ""}>열릴 때 소리</label><button type="button" data-act="ring">들어 보기</button></div><div class="sync"><span>게임 시계와 맞추기</span><button type="button" data-sync="-1" aria-label="에린 1분 늦추기">${minus}</button><button type="button" data-sync="1" aria-label="에린 1분 당기기">${plus}</button></div></div>
        <p class="hint" id="soundMsg" role="status"></p>
        <div class="prephead"><p class="hint">남은 시간은 실제 시간이에요. 체크한 것만 모아 볼 수 있어요.</p>${segs("rareonly", "보기", [["", "전체"], ["1", "고른 것만"]], only ? "1" : "")}</div>
        ${group("지금 채집 가능", list.filter(x => x.open)) || `<h3>지금 채집 가능</h3><p class="hint">지금은 없어요.</p>`}${group("다음 순서", list.filter(x => !x.open))}
        <p class="hint">시간은 게임 생활 가이드, 위치는 유저 정보예요. 채집 스킬에 맞는 특화 전문 효과를 배워야 채집할 수 있어요.</p>`;
      if (back) { const same = [...box.querySelectorAll("input, button")].find(e => JSON.stringify({ ...e.dataset }) === JSON.stringify({ ...back })); if (same) same.focus({ preventScroll: true }); }
    }
    $("erinn").textContent = erinnText(at);
    const say = !S.gather.sound ? "" : !S.gather.pick.length ? "소리로 알려 줄 채집물을 아래에서 체크해 주세요." : audio && audio.state === "running" ? `체크한 ${S.gather.pick.length}종이 열릴 때 소리가 나요. 이 페이지를 닫으면 울리지 않아요.` : "브라우저 규칙 때문에 화면을 한 번 눌러야 소리가 나요.";
    if ($("soundMsg").textContent !== say) $("soundMsg").textContent = say;
    box.style.setProperty("--now", (at / 1440 * 100).toFixed(2) + "%");
    list.forEach(x => { const e = box.querySelector(`[data-wait="${x.r.name}"]`); if (e) e.textContent = minSec(x.wait); });
  }
  // 소리: 파일 없이 두 음을 이어서 냄. 브라우저는 화면을 한 번 누르기 전에는 소리를 막음
  let audio = null, heard = null; // heard: 바로 전에 확인한 에린 시간. 그사이에 열린 것만 울림
  function wake() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    audio = audio || new A();
    return audio.state === "running" ? Promise.resolve() : audio.resume();
  }
  function ring() {
    if (!audio || audio.state !== "running") return;
    [[784, 0], [1175, .16], [784, .62], [1175, .78]].forEach(([hz, at]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = "sine"; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.28, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .5);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .52);
    });
  }
  function listen() {
    const at = erinnNow(), before = heard;
    heard = at;
    if (!S.gather.sound || before === null) return;
    if (C.rareOpened(D.rare.filter(r => S.gather.pick.includes(r.name)), before, at).length) ring();
  }
  // 창이 가려지면 보통 타이머는 1분에 한 번으로 느려지므로, 느려지지 않는 별도 시계(Worker)로 1초마다 확인
  try {
    const beat = new Worker(URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 1000)"], { type: "text/javascript" })));
    beat.onmessage = listen;
    beat.onerror = () => setInterval(listen, 1000);
  } catch (e) { setInterval(listen, 1000); }
  document.addEventListener("pointerdown", () => { if (S.gather.sound) wake(); }, true);
  document.addEventListener("keydown", () => { if (S.gather.sound) wake(); }, true);

  // 게임 위에 떠 있는 작은 창 (크롬, 엣지). 창 안의 시계로 움직여서 이 탭이 가려져도 멈추지 않음
  async function openSmall() {
    if (small) return small.focus();
    try { small = await documentPictureInPicture.requestWindow({ width: 300, height: 330 }); } catch (e) { return; }
    const d = small.document, st = d.createElement("style");
    st.textContent = `body{margin:0;padding:12px 14px;font:14px/1.35 Pretendard,"Malgun Gothic",sans-serif;color:#43285f;background:#fff}p{margin:0 0 8px;font-size:13px;color:#75668a}p b{font-size:19px;color:#43285f;margin-left:4px}h1{margin:10px 0 2px;font-size:12px;color:#75668a}ol{margin:0;padding:0;list-style:none}li{display:grid;grid-template-columns:24px 1fr auto;gap:8px;align-items:center;padding:4px 0}svg{width:24px;height:24px;display:block}small{display:block;font-size:12px;color:#75668a}li>b{font-variant-numeric:tabular-nums}.open b{color:#d6336c}`;
    d.head.append(st); d.title = "희귀 채집물";
    const paint = () => {
      const at = erinnNow(), list = rareList(at, S.gather.pick.length > 0), li = x => `<li class="${x.open ? "open" : ""}">${ICONS.of(x.r.name)}<span>${x.r.name}<small>${x.r.place}</small></span><b>${minSec(x.wait)}</b></li>`, on = list.filter(x => x.open), next = list.filter(x => !x.open).slice(0, 3);
      d.body.innerHTML = `<p>에린 <b>${erinnText(at)}</b></p>${on.length ? `<h1>지금 (남은 시간)</h1><ol>${on.map(li).join("")}</ol>` : ""}${next.length ? `<h1>다음 (시작까지)</h1><ol>${next.map(li).join("")}</ol>` : ""}`;
    };
    paint(); small.setInterval(paint, 1000);
    small.addEventListener("pagehide", () => { small = null; });
  }
  setInterval(() => { if (S.prep.tab === "gather" && !document.hidden) drawGather(); }, 1000);

  // ---------- 화면 전환 ----------
  /*
    화면마다 보던 자리를 기억함. 목록을 내려 보던 중이면 옮겨 간 화면도 전에 보던 자리에서 시작하고, 처음 보는 화면은 목록 맨 위에서 시작
    풍경이 보이는 맨 위에서 눌렀을 때는 풍경을 조금 남기고 내려서 화면이 크게 튀지 않게 함
  */
  const spots = {};
  let shown = "";
  const heroEnd = () => $("hero").offsetHeight + 1;
  function settle() {
    const now = S.prep.tab + view;
    if (shown !== now) { spots[shown] = lastY; shown = now; }
    scrollTo(0, lastY < heroEnd() - 1 ? Math.max(lastY, heroEnd() - 110) : Math.max(heroEnd(), spots[now] || 0));
  }
  function showTab(move) {
    $("tabs").innerHTML = TABS.map(([id, t]) => `<button type="button" data-tab="${id}" aria-pressed="${S.prep.tab === id}">${t}</button>`).join("");
    document.querySelectorAll("[data-page]").forEach(e => { e.hidden = e.dataset.page !== S.prep.tab; });
    const on = $("tabs").querySelector("[aria-pressed=true]"); $("tabs").scrollLeft = on.offsetLeft - 60;
    drawTools();
    if (S.prep.tab === "gather") drawGather();
    if (move) settle(); else shown = S.prep.tab + view;
    visit();
  }
  // 화면이나 교역소를 바꿀 때마다 방문 기록을 남겨서, 뒤로 가기를 누르면 바로 전에 보던 화면으로 돌아감
  let moving = false, skip = false; // skip: 재료 상세를 닫으며 스스로 뒤로 간 경우
  history.scrollRestoration = "manual"; // 스크롤 위치는 아래에서 직접 되돌림
  function visit() {
    const now = history.state, s = { tab: S.prep.tab, view };
    if (moving) return;
    if (!now || !now.tab) return history.replaceState(s, "", "#/" + s.tab);
    if (now.card) { card = []; drawCard(); return history.replaceState(s, "", "#/" + s.tab); } // 재료 상세를 열려고 남긴 기록을 새 화면으로 바꿈
    if (now.tab === s.tab && now.view === s.view) return;
    history.replaceState({ ...now, y: lastY }, ""); history.pushState(s, "", "#/" + s.tab);
  }
  let lastY = 0; // 버튼을 누르기 바로 전의 스크롤 위치
  document.addEventListener("pointerdown", () => { lastY = scrollY; }, true);
  window.addEventListener("popstate", e => {
    const s = e.state || { tab: inUrl(), view };
    if (skip) { skip = false; return; }
    if (card.length && !s.card) { card = []; return drawCard(); }
    if (!okTab(s.tab)) return;
    moving = true;
    S.prep.tab = s.tab; look(okView(s.view) ? s.view : "all"); showTab();
    moving = false;
    if (s.y !== undefined) scrollTo(0, s.y); else toTop();
  });
  // 위에 붙은 줄 바로 아래에서 목록이 시작되게 함
  const toTop = () => scrollTo(0, heroEnd());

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

  function look(id) {
    view = id; marketText = "";
    drawPosts(); buildGoods(); buildSell(); buildMats(); refresh();
  }

  // 직접 정한 것을 지우면 refresh 가 저절로 채움
  function fill() {
    chosen().forEach(id => { delete S.hand[id]; });
    filled = "";
    buildGoods(); refresh();
  }

  function say(t) { marketText = t; if ($("marketMsg")) $("marketMsg").textContent = t; }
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

  async function loadPrices() {
    const r = await applyShared();
    say(r.n ? `재료 시세 ${r.n}종을 새로 적용했어요. 직접 입력한 시세는 그대로 두었어요.` : r.any ? "이미 최신 시세예요. 재료 시세는 오후 2시부터 새벽 1시 사이에 하루 네 번 갱신돼요." : "시세를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  // 키보드로 옮겨 다닐 때만 선택 테두리를 보여 줌
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeCard(); });
  document.addEventListener("keydown", e => { if (e.key === "Tab" || e.key.startsWith("Arrow")) document.body.classList.add("keys"); });
  document.addEventListener("pointerdown", () => document.body.classList.remove("keys"));

  // ---------- 제작 기록 ----------
  let last = null, lastTimer = 0; // 방금 만든 것 { n, made, used, old 바뀌기 전 수량 }. 되돌릴 때 씀
  function made(n, qty) {
    if (!(qty > 0)) return;
    const r = C.make(D, S.have, market(), n, qty);
    last = { n, made: r.made, used: r.used, old: Object.fromEntries([n, ...Object.keys(r.used)].map(k => [k, S.have[k]])) };
    S.have = r.have; refresh(); showLast();
  }
  const putBack = names => names.forEach(k => { if (last.old[k] === undefined) delete S.have[k]; else S.have[k] = last.old[k]; });
  function showLast() {
    const box = $("undo"), used = last ? Object.entries(last.used) : [];
    clearTimeout(lastTimer);
    box.hidden = !last;
    if (!last) { box.innerHTML = ""; return; }
    box.innerHTML = `<p><b>${last.n} ${fmt(last.made)}개</b> 제작${used.length ? `<small>${used.map(([m, c]) => `${m} ${fmt(c)}개`).join(", ")} 차감</small>` : ""}</p><button type="button" data-undo="all">되돌리기</button>${used.length ? `<button type="button" data-undo="keep">수량만 변경</button>` : ""}`;
    lastTimer = setTimeout(forget, 15000);
  }
  function forget() { if (last) { last = null; showLast(); } }

  // 더하기, 빼기: 누르고 있으면 계속 바뀜. 다시 그려지는 단추 대신 재료 이름을 기억함
  let holding = 0;
  const stop = () => { clearTimeout(holding); holding = 0; };
  function step(n, by) {
    forget(); // 수량을 직접 고치면 방금 만든 것은 더 되돌릴 수 없음
    S.have[n] = Math.max(0, (S.have[n] || 0) + by);
    if (!S.have[n]) delete S.have[n];
    refresh();
  }
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest("[data-step]");
    if (!b || e.button) return;
    e.preventDefault(); // 입력칸의 초점을 빼앗지 않음
    const n = b.dataset.name, by = Number(b.dataset.step), again = wait => { holding = setTimeout(() => { step(n, by); again(Math.max(45, wait * .8)); }, wait); };
    stop(); step(n, by); again(420);
  });
  ["pointerup", "pointercancel", "blur", "scroll"].forEach(t => window.addEventListener(t, stop));
  document.addEventListener("contextmenu", e => { if (e.target.closest("[data-step]")) e.preventDefault(); });
  // 숫자 칸에 들어가면 전체를 골라 바로 새 숫자를 칠 수 있게 함
  document.addEventListener("focusin", e => { if (e.target.matches("input[inputmode]")) setTimeout(() => { if (document.activeElement === e.target) e.target.select(); }); });
  document.addEventListener("focusout", e => { if (e.target.dataset.g === "prices" && !e.target.value) applyShared(); }); // 지운 시세는 모아 둔 시세로

  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) { if (card.length && !e.target.closest("#card")) closeCard(); return; }
    const d = b.dataset;
    if ("step" in d) { if (e.detail === 0) step(d.name, Number(d.step)); return; } // 키보드로 누른 경우
    if ("clear" in d) { const i = b.parentNode.querySelector("input"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus({ preventScroll: true }); return; }
    if (d.act === "unfold") { const box = b.closest(".sidelist"); b.textContent = box.classList.toggle("open") ? "접기" : "펼치기"; box.dataset.html = ""; return; }
    if ("pick" in d || d.sellitem) b.closest(".sidelist").classList.remove("open");
    if (d.mat) return openCard(d.mat, b);
    if (d.act === "cardclose") return closeCard();
    if (d.act === "cardback") { card.pop(); return drawCard(); }
    if (d.findmat) {
      const n = d.findmat;
      Object.assign(S.prep, { tab: "prep", pick: "", scope: "load" }); refresh(); showTab(true);
      const row = document.querySelector(`#prep [data-ready="${n}"]`); if (row) row.closest("tr").scrollIntoView({ block: "center" });
      return;
    }
    if ("matspick" in d) { matsPick = d.matspick; buildMats(); refresh(); toTop(); }
    if (d.post) { look(d.post); if (lastY >= heroEnd() - 1) settle(); else shown = S.prep.tab + view; visit(); }
    if ("tosell" in d) { if (d.tosell) look(d.tosell); S.prep.sell = d.tosell ? "all" : (nowItem() || sellItems()[0] || {}).key || "all"; S.prep.tab = "sell"; buildSell(); showTab(true); save(); }
    if (d.sellitem) { S.prep.sell = d.sellitem; buildSell(); refresh(); const f = document.querySelector("[data-sellat]"); if (f && matchMedia("(min-width: 701px)").matches) f.focus({ preventScroll: true }); }
    if (d.settown) { const [post, town] = d.settown.split("|"); S.towns[post] = town; buildGoods(); refresh(); }
    if (d.act === "emptysell") { const i = nowItem(); D.towns.forEach(t => { delete S.sell[t + "|" + i.key]; }); buildSell(); refresh(); }
    if (d.tab === "goods") buildGoods();
    if (d.tab === "sell") buildSell();
    if (d.tab === "goods") refresh();
    if (d.tab) { S.prep.tab = d.tab; showTab(true); save(); document.querySelector(`[data-tab="${d.tab}"]`).focus({ preventScroll: true }); }
    if (d.act === "float") openSmall();
    if (d.act === "ring") { const w = wake(); if (w) w.then(ring); }
    if (d.sync) { S.gather.clock = clockShift() + Number(d.sync); heard = null; drawGather(); save(); }
    if ("rareonly" in d) { S.gather.only = !!d.rareonly; drawGather(); save(); }
    if (d.show) { S.prep.show = d.show; refresh(); const same = document.querySelector(`[data-show="${d.show}"]`); if (same) same.focus({ preventScroll: true }); }
    if (d.makenow) return made(d.name, Number(d.makenow));
    if (d.made) { const v = read($("makeQty")); return made(d.made, v || 0); }
    if (d.undo && last) {
      putBack(d.undo === "all" ? Object.keys(last.old) : Object.keys(last.used)); // keep: 만든 개수는 두고 하위 재료만 돌려놓음
      last = null; showLast(); refresh();
    }
    if (d.view) { S.prep.view = d.view; S.prep.pick = ""; refresh(); }
    if ("pick" in d) { S.prep.pick = d.pick; refresh(); if (scrollY > $("hero").offsetHeight) toTop(); }
    if (d.topost) { Object.assign(S.prep, { tab: "prep", view: "post", pick: view === "all" ? d.topost : "", scope: items().some(i => i.post === d.topost && qtyOf(i)) ? "load" : "week" }); refresh(); showTab(true); }
    if (d.toprice) {
      S.prep.tab = "mats"; showTab(); save();
      const to = [...document.querySelectorAll('#mats [data-g="prices"]')].find(e => e.dataset.k === d.toprice);
      if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: "center" }); }
    }
    if (d.act === "copy") copySell(b);
    if (b.dataset.act === "fill") fill();
    if (b.dataset.scope) { S.prep.scope = b.dataset.scope; refresh(); }
    if (b.dataset.act === "market") loadPrices();
    if (b.dataset.act === "clear") { items().forEach(i => { S.qty[i.key] = 0; S.hand[i.post] = true; }); buildGoods(); refresh(); }
    if (d.done) {
      forget();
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
    if (el.id === "makeQty") return;
    if ("sound" in el.dataset) { S.gather.sound = el.checked; heard = null; drawGather(); save(); const w = el.checked && wake(); if (w) w.then(() => { ring(); drawGather(); }); return; }
    if (el.dataset.rare) { S.gather.pick = S.gather.pick.filter(n => n !== el.dataset.rare).concat(el.checked ? el.dataset.rare : []); drawGather(); return save(); }
    if (g === "have") forget();
    if (el.dataset.ready) {
      const n = el.dataset.ready;
      if (el.checked && "craftIt" in el.dataset) return made(n, Number(el.dataset.need) - (S.have[n] || 0));
      if (!el.checked && last && last.n === n) { putBack(Object.keys(last.old)); last = null; showLast(); return refresh(); }
      forget();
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
      if (g === "modes" && !el.value) delete S.modes[k];
      if (g === "go") { if (view === "all") look("all"); return save(); }
      if (g === "top" && (k === "fill" || k === "supply")) { S.hand = {}; buildGoods(); } // 방식을 바꾸면 모든 교역소를 새로 채움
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
      const other = JSON.parse(e.newValue), mine = { prep: S.prep };
      S = Object.assign(defaults(), other, { prep: { ...mine.prep, week: other.prep.week } });
    } catch (x) { return; }
    buildSettings(); buildGoods(); buildSell(); buildMats(); quiet = true; filled = ""; refresh(); quiet = false; weather();
  });

  // 빠른 검색에서 고른 곳: "prep", "goods/post/교역소", "prep/mat/재료"
  window.QUICK_GO = path => {
    const [tab, kind, name] = path.split("/");
    if (!okTab(tab)) return;
    lastY = scrollY; closeCard();
    if (kind === "post" && okView(name)) look(name);
    S.prep.tab = tab;
    if (tab === "sell") buildSell();
    refresh(); showTab(true); save();
    if (kind === "mat") setTimeout(() => { spot = null; openCard(name); }, 60); // 닫힌 창의 기록이 정리된 뒤에 엶
  };
  newWeek(); buildSettings(); buildGoods(); buildSell(); buildMats(); refresh(); weather(); showTab(); applyShared();
  if (deep.includes("/")) window.QUICK_GO(deep);
})();
