/*
  [경매장 페이지] auction.html 의 검색, 거르기, 상세 정보 화면입니다.
  넥슨과 주고받는 일은 auction.js 가 맡습니다. 즐겨찾기는 이 브라우저에만 저장합니다.
*/
(function () {
  const A = AUCTION, FAV = "mabi-auction-favs";
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  // 밖에서 받은 글자는 화면에 넣기 전에 꼭 거침
  const esc = t => String(t === null || t === undefined ? "" : t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const cross = `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>`;

  let favs = [];
  try { favs = JSON.parse(A.load(FAV) || "[]").filter(f => typeof f === "string"); } catch (e) { favs = []; }
  let found = [], list = [], cursors = [], word = "", shown = 50, picked = null, busy = false;

  // ---------- 이름 추천: 글자를 입력했을 때만, 띄어쓰기와 상관없이 찾음 ----------
  const known = new Set(DATA.posts.flatMap(p => CALC.itemsOf(DATA, p.id)).flatMap(i => Object.keys(i.mats)).concat(Object.keys(DATA.recipes), Object.values(DATA.recipes).flatMap(r => Object.keys(r.mats))));
  let tips = [], at = -1;
  function drawTips(open) {
    const q = A.squash($("word").value);
    tips = open && q ? [...new Set([...favs, ...known])].filter(n => A.squash(n).includes(q) && n !== $("word").value)
      .sort((a, b) => A.squash(a).indexOf(q) - A.squash(b).indexOf(q) || a.length - b.length).slice(0, 7) : [];
    at = -1;
    $("tips").innerHTML = tips.map((n, i) => `<li id="tip${i}" role="option" aria-selected="false" data-tip="${i}">${esc(n)}</li>`).join("");
    $("tips").hidden = !tips.length;
    $("word").setAttribute("aria-expanded", !!tips.length);
    $("word").removeAttribute("aria-activedescendant");
  }
  $("word").addEventListener("input", e => { if (!e.isComposing || e.data) drawTips(true); });
  $("word").addEventListener("blur", () => drawTips(false));
  $("word").addEventListener("keydown", e => {
    if (e.isComposing) return;
    if (e.key === "Escape" && tips.length) { e.preventDefault(); return drawTips(false); }
    if (e.key === "Enter" && at >= 0) { e.preventDefault(); return search(tips[at]); }
    if (!tips.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    at = (at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + tips.length) % tips.length;
    [...$("tips").children].forEach((li, i) => li.setAttribute("aria-selected", i === at));
    $("word").setAttribute("aria-activedescendant", "tip" + at);
  });
  // 누르는 순간 입력칸이 닫히지 않게 막음
  $("tips").addEventListener("mousedown", e => e.preventDefault());
  $("tips").addEventListener("click", e => { const li = e.target.closest("[data-tip]"); if (li) search(tips[li.dataset.tip]); });

  function keyBox(open) {
    const has = A.hasKey();
    // 키가 있으면 숨김. 맨 아래 "API 키 설정"을 누르거나 키가 틀렸을 때만 보임
    $("keyBox").innerHTML = has && !open ? "" : `<div class="keybox"><h2>넥슨 API 키 ${has ? "설정" : "등록"}</h2>
        <ol><li><a href="https://openapi.nexon.com/ko/" target="_blank" rel="noopener">NEXON Open API</a>에 로그인</li>
        <li>내 애플리케이션 &gt; 애플리케이션 등록 (게임: 마비노기, 타입: 개발 단계)</li>
        <li>발급된 API Key를 아래에 붙여 넣기</li></ol>
        <form id="keyForm" class="search"><input id="keyInput" type="password" autocomplete="off" aria-label="넥슨 API 키" placeholder="API Key"><button class="main">저장</button></form>
        <p class="hint">키는 이 브라우저에만 저장돼요. 다른 사람에게 공유하지 마세요.</p>${has ? `<div class="buttons"><button type="button" data-key="close">닫기</button><button type="button" class="text" data-key="clear">저장된 키 삭제</button></div>` : ""}</div>`;
  }

  const say = (text, bad) => { $("searchMsg").textContent = text; $("searchMsg").className = bad ? "loss" : ""; };
  /*
    최근 검색: 넥슨 자료가 10분쯤 늦으므로 10분 안에 다시 보는 검색은 조회하지 않고 받은 결과를 그대로 씀
    { 검색어: { found, cursors, good: 결과가 있던 검색어, t } }  이 창을 닫으면 사라짐
  */
  const recent = new Map(), KEEP = 6e5;
  const fresh = w => recent.has(w) && Date.now() - recent.get(w).t < KEEP;
  function remember(good) {
    recent.delete(word);
    recent.set(word, { found, cursors, good, t: Date.now() });
    if (recent.size > 8) recent.delete(recent.keys().next().value);
  }
  const clock = t => new Date(t).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });

  function drawFavs() {
    $("favs").innerHTML = (favs.length ? `<span class="hint">즐겨찾기</span>` : "")
      + favs.map(f => `<span class="fav"><button type="button" data-word="${esc(f)}">${esc(f)}</button><button type="button" data-unfav="${esc(f)}" aria-label="${esc(f)} 즐겨찾기 삭제">${cross}</button></span>`).join("")
      + (word && !favs.includes(word) ? `<button type="button" class="text" data-fav="${esc(word)}">"${esc(word)}" 즐겨찾기 추가</button>` : "");
    const past = [...recent.keys()].filter(w => !favs.includes(w)).reverse();
    $("recent").innerHTML = past.length > 1 || past.some(w => w !== word) ? `<span class="hint">최근 검색</span>` + past.map(w => `<button type="button" class="seg" data-word="${esc(w)}" aria-pressed="${w === word}">${esc(w)}</button>`).join("") : "";
  }

  function left(iso) {
    const m = Math.floor((new Date(iso) - Date.now()) / 60000);
    if (isNaN(m)) return "";
    return m <= 0 ? "곧 마감" : m < 60 ? `${m}분` : m < 1440 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.floor(m / 1440)}일 ${Math.floor(m % 1440 / 60)}시간`;
  }

  // ---------- 상세: 목록 옆(휴대폰은 화면 아래)에 따로 떠서 목록이 움직이지 않음 ----------
  function drawDetail() {
    const box = $("detail"), i = picked;
    box.classList.toggle("open", !!i);
    if (!i) { box.innerHTML = found.length ? `<p class="hint">아이템을 선택하면 옵션이 표시돼요.</p>` : ""; return; }
    const groups = new Map();
    (i.item_option || []).forEach(o => { const t = o.option_type || "기타"; groups.set(t, (groups.get(t) || []).concat(o)); });
    box.innerHTML = `<div class="head"><h2>${esc(i.item_display_name || i.item_name)}</h2><button type="button" class="text" data-close="1" aria-label="상세 닫기">${cross}</button></div>
      <p class="price">${fmt(i.auction_price_per_unit)}골드</p>
      <p class="hint">${esc(i.auction_item_category)}, ${fmt(i.item_count)}개${i.item_count > 1 ? `, 합계 ${fmt(i.auction_price_per_unit * i.item_count)}골드` : ""}, ${left(i.date_auction_expire)} 남음</p>
      ${groups.size ? [...groups].map(([type, all]) => `<h3>${esc(type)}</h3><ul>${all.map(o => {
        const c = A.colorOf(o);
        return `<li>${o.option_sub_type ? `<span>${esc(o.option_sub_type)}</span>` : ""}<b>${c ? `<i class="chip" style="background:${c}"></i>` : ""}${esc(A.optionValue(o))}</b></li>`;
      }).join("")}</ul>`).join("") : `<p>표시할 옵션이 없어요.</p>`}`;
  }

  function draw() {
    const max = $("max").value.replace(/[,\s]/g, "");
    list = A.filter(found, { name: $("name").value, kind: $("kind").value, sort: $("sort").value, option: $("option").value, max: /^\d+$/.test(max) ? Number(max) : null });
    if (picked && !list.includes(picked)) picked = null;
    $("filters").hidden = !found.length;
    $("found").innerHTML = !found.length ? "" : (list.length ? `<table class="market"><thead><tr><th>아이템</th><th class="num">개당 가격</th><th class="num cnt">수량</th><th class="num sum">합계</th><th class="num end">남은 시간</th></tr></thead><tbody>
      ${list.slice(0, shown).map((i, n) => `<tr data-row="${n}"${i === picked ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === picked}">${esc(i.item_display_name || i.item_name)}</button></td>
        <td class="num"><b>${fmt(i.auction_price_per_unit)}</b></td><td class="num cnt">${fmt(i.item_count)}</td><td class="num sum">${fmt(i.auction_price_per_unit * i.item_count)}</td><td class="num end">${left(i.date_auction_expire)}</td></tr>`).join("")}</tbody></table>`
      : `<p>조건에 맞는 매물이 없어요.</p>`)
      + `<div class="buttons more">${list.length > shown ? `<button type="button" data-more="show">더 보기 (${fmt(list.length - shown)}건)</button>` : ""}${cursors.length ? `<button type="button" data-more="load">다음 매물 조회</button>` : ""}</div>`;
    drawDetail();
  }

  // 고르는 칸: 이름이나 분류별 매물 수
  function options(id, key, value) {
    const n = new Map();
    found.forEach(i => n.set(i[key], (n.get(i[key]) || 0) + 1));
    $(id).innerHTML = `<option value="">전체 (${fmt(found.length)})</option>` + [...n].sort((a, b) => b[1] - a[1]).map(([k, c]) => `<option value="${esc(k)}"${k === value ? " selected" : ""}>${esc(k)} (${fmt(c)})</option>`).join("");
  }

  async function search(text, more, again) {
    const { words, keywords } = A.spellings(text);
    if (busy) return;
    if (!words.length) return say("아이템 이름을 입력해 주세요.", true);
    if (words.length > 10) return say("단어는 10개까지 입력할 수 있어요.", true);
    busy = true;
    drawTips(false);
    if (!more) { word = text.trim(); found = []; cursors = []; picked = null; shown = 50; $("word").value = word; $("max").value = $("option").value = ""; $("kind").innerHTML = $("name").innerHTML = ""; drawFavs(); draw(); }
    const kept = recent.get(word), reuse = !more && !again && fresh(word);
    if (!reuse) say("조회 중");
    // 전에 찾은 검색어는 결과가 있던 띄어쓰기만 다시 조회함
    const todo = reuse ? [] : more ? cursors : (kept && kept.good.length ? kept.good : keywords).map(keyword => ({ keyword })), rest = [], good = more && kept ? kept.good.slice() : [];
    if (reuse) { found = kept.found; rest.push(...kept.cursors); }
    let error = null;
    for (const q of todo) {
      if (error) { if (q.cursor) rest.push(q); continue; }
      try {
        const r = await A.call("keyword-search", q);
        found = found.concat(r.items);
        if (r.items.length && !good.includes(q.keyword)) good.push(q.keyword);
        if (r.next) rest.push({ keyword: q.keyword, cursor: r.next });
      } catch (e) {
        // 띄어쓰기를 바꿔 본 검색어는 넥슨이 모르는 이름일 수 있어서 넘어감
        if (e.code === "OPENAPI00003" || e.code === "OPENAPI00004") continue;
        error = e; if (q.cursor) rest.push(q);
      }
    }
    cursors = rest;
    if (!reuse && !error) remember(good);
    drawFavs();
    found.forEach(i => known.add(i.item_name));
    // 이름이 똑같은 아이템이 있으면 그것부터 보여 줌
    const same = found.find(i => A.squash(i.item_name) === A.squash(word));
    options("name", "item_name", more ? $("name").value : same ? same.item_name : "");
    options("kind", "auction_item_category", $("kind").value);
    if (error) { say(error.message, true); if (error.code === "KEY" || error.code === "OPENAPI00005") keyBox(true); }
    else {
      keyBox();
      say(found.length ? `${clock(recent.get(word).t)} 조회, 매물 ${fmt(found.length)}건${cursors.length ? "까지 조회했어요. 더 저렴한 매물이 뒤에 있을 수 있어요." : ""}` : `"${word}" 매물이 없어요.`);
      if (reuse) $("searchMsg").insertAdjacentHTML("beforeend", ` <button type="button" class="text" data-again="1">다시 조회</button>`);
    }
    busy = false;
    draw();
  }

  document.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "searchForm") return search($("word").value);
    const key = $("keyInput").value.trim();
    if (!/^[\x21-\x7e]{10,}$/.test(key)) return say("API 키 형식이 올바르지 않아요. 다시 복사해 주세요.", true);
    if (!A.store(A.KEY, key)) return say("이 브라우저에서는 키를 저장할 수 없어요.", true);
    keyBox(); say("API 키를 저장했어요.");
  });
  document.addEventListener("click", e => {
    const row = e.target.closest("[data-row]");
    if (row) {
      picked = list[row.dataset.row];
      // 목록은 다시 그리지 않고 표시만 옮김
      document.querySelectorAll("[data-row]").forEach(r => { r.classList.toggle("on", r === row); r.querySelector("button").setAttribute("aria-pressed", r === row); });
      return drawDetail();
    }
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.close) { picked = null; document.querySelectorAll("tr.on").forEach(r => r.classList.remove("on")); drawDetail(); }
    if (d.key === "open") { keyBox(true); $("keyBox").scrollIntoView({ block: "center" }); $("keyInput").focus({ preventScroll: true }); }
    if (d.key === "close") keyBox();
    if (d.key === "clear") { A.store(A.KEY, null); keyBox(); say("API 키를 삭제했어요."); }
    if (d.word) search(d.word);
    if (d.again) search(word, false, true);
    if (d.fav) favs.push(d.fav);
    if (d.unfav) favs = favs.filter(f => f !== d.unfav);
    if (d.fav || d.unfav) { A.store(FAV, JSON.stringify(favs)); drawFavs(); }
    if (d.more === "show") { shown += 50; draw(); }
    if (d.more === "load") search(word, true);
  });
  $("filters").addEventListener("input", () => { shown = 50; draw(); });

  SCENE.place("pera");
  // 물물교역 페이지에서 고른 눈 설정을 따라감
  let snow = null;
  try { snow = JSON.parse(A.load("mabi-trade-v1")).top.snow; } catch (e) { snow = null; }
  SCENE.weather(SCENE.snowing(snow));
  keyBox(); drawFavs();
})();
