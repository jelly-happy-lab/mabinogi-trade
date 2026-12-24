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
  let found = [], list = [], next = null, word = "", shown = 50, picked = null, busy = false;

  $("known").innerHTML = [...new Set(DATA.posts.flatMap(p => CALC.itemsOf(DATA, p.id)).flatMap(i => Object.keys(i.mats)).concat(Object.keys(DATA.recipes)))].map(n => `<option value="${esc(n)}">`).join("");

  function keyBox(open) {
    const has = A.hasKey();
    $("keyBox").innerHTML = has && !open
      ? `<p class="hint">API 키 저장됨 <button type="button" class="text" data-key="clear">삭제</button></p>`
      : `<div class="keybox"><h2>넥슨 API 키 등록</h2>
        <ol><li><a href="https://openapi.nexon.com/ko/" target="_blank" rel="noopener">NEXON Open API</a>에 로그인</li>
        <li>내 애플리케이션 &gt; 애플리케이션 등록 (게임: 마비노기, 타입: 개발 단계)</li>
        <li>발급된 API Key를 아래에 붙여 넣기</li></ol>
        <form id="keyForm" class="search"><input id="keyInput" type="password" autocomplete="off" aria-label="넥슨 API 키" placeholder="API Key"><button class="main">저장</button></form>
        <p class="hint">키는 이 브라우저에만 저장돼요. 다른 사람에게 공유하지 마세요.</p></div>`;
  }

  const say = (text, bad) => { $("searchMsg").textContent = text; $("searchMsg").className = bad ? "loss" : ""; };
  function drawFavs() {
    $("favs").innerHTML = (favs.length ? `<span class="hint">즐겨찾기</span>` : "")
      + favs.map(f => `<span class="fav"><button type="button" data-word="${esc(f)}">${esc(f)}</button><button type="button" data-unfav="${esc(f)}" aria-label="${esc(f)} 즐겨찾기 삭제">${cross}</button></span>`).join("")
      + (word && !favs.includes(word) ? `<button type="button" class="text" data-fav="${esc(word)}">"${esc(word)}" 즐겨찾기 추가</button>` : "");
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
    list = A.filter(found, { kind: $("kind").value, sort: $("sort").value, option: $("option").value, max: /^\d+$/.test(max) ? Number(max) : null });
    if (picked && !list.includes(picked)) picked = null;
    $("filters").hidden = !found.length;
    $("found").innerHTML = !found.length ? "" : (list.length ? `<table class="market"><thead><tr><th>아이템</th><th class="num">개당 가격</th><th class="num cnt">수량</th><th class="num sum">합계</th><th class="num end">남은 시간</th></tr></thead><tbody>
      ${list.slice(0, shown).map((i, n) => `<tr data-row="${n}"${i === picked ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === picked}">${esc(i.item_display_name || i.item_name)}</button></td>
        <td class="num"><b>${fmt(i.auction_price_per_unit)}</b></td><td class="num cnt">${fmt(i.item_count)}</td><td class="num sum">${fmt(i.auction_price_per_unit * i.item_count)}</td><td class="num end">${left(i.date_auction_expire)}</td></tr>`).join("")}</tbody></table>`
      : `<p>조건에 맞는 매물이 없어요.</p>`)
      + `<div class="buttons more">${list.length > shown ? `<button type="button" data-more="show">더 보기 (${fmt(list.length - shown)}건)</button>` : ""}${next ? `<button type="button" data-more="load">다음 매물 조회</button>` : ""}</div>`;
    drawDetail();
  }

  async function search(text, more) {
    // 넥슨은 단어를 쉼표로 나눠 받고, 단어가 정확히 같아야 찾음
    const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (busy) return;
    if (!words.length) return say("아이템 이름을 입력해 주세요.", true);
    if (words.length > 10) return say("단어는 10개까지 입력할 수 있어요.", true);
    busy = true;
    if (!more) { word = text.trim(); found = []; next = null; picked = null; shown = 50; $("word").value = word; $("max").value = $("option").value = ""; $("kind").innerHTML = ""; drawFavs(); draw(); }
    say("조회 중");
    try {
      const r = await A.call("keyword-search", more ? { keyword: words.join(","), cursor: next } : { keyword: words.join(",") });
      keyBox();
      found = found.concat(r.items); next = r.next;
      const kind = $("kind").value, kinds = [...new Set(found.map(i => i.auction_item_category))].sort();
      $("kind").innerHTML = `<option value="">전체</option>` + kinds.map(k => `<option${k === kind ? " selected" : ""}>${esc(k)}</option>`).join("");
      say(found.length ? `매물 ${fmt(found.length)}건${next ? "까지 조회했어요. 더 저렴한 매물이 뒤에 있을 수 있어요." : ""}`
        : `"${word}" 매물이 없어요. 아이템 이름의 단어를 정확히 입력해 주세요.`);
    } catch (e) { say(e.message, true); if (e.code === "KEY" || e.code === "OPENAPI00005") keyBox(true); }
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
    if (d.key) { A.store(A.KEY, null); keyBox(); say("API 키를 삭제했어요."); }
    if (d.word) search(d.word);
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
