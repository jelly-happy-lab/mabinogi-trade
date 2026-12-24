/*
  [경매장] 넥슨 Open API 에서 매물을 받아 와 검색 화면에 보여 줍니다.
  - API 키와 즐겨찾기는 이 브라우저에만 저장합니다. 키를 코드에 적으면 안 됩니다.
  - 문서: https://openapi.nexon.com/ko/game/mabinogi/?id=33
  - 개발 단계 키는 1초에 5번, 하루 1,000번까지 부를 수 있음
*/
window.AUCTION = (function () {
  const API = "https://open.api.nexon.com/mabinogi/v1/auction/", KEY = "mabi-nexon-key", FAV = "mabi-auction-favs";
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  // 밖에서 받은 글자는 화면에 넣기 전에 꼭 거침
  const esc = t => String(t === null || t === undefined ? "" : t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  // ---------- API ----------
  const ERRORS = {
    KEY: "먼저 경매장 검색에서 넥슨 API 키를 저장해 주세요.",
    NET: "넥슨에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.",
    OPENAPI00002: "이 키로는 경매장을 볼 수 없어요. 마비노기용으로 발급한 키인지 확인해 주세요.",
    OPENAPI00005: "API 키가 맞지 않아요. 키를 지우고 다시 저장해 주세요.",
    OPENAPI00007: "호출 횟수를 넘었어요. 잠시 뒤에 다시 눌러 주세요. 하루 1,000번을 다 썼다면 내일 다시 쓸 수 있어요.",
    OPENAPI00009: "넥슨이 데이터를 준비하고 있어요. 잠시 뒤에 다시 눌러 주세요.",
    OPENAPI00010: "게임 점검 중이라 시세를 볼 수 없어요.",
    OPENAPI00011: "넥슨 API 점검 중이에요. 잠시 뒤에 다시 눌러 주세요."
  };
  const fail = code => Object.assign(new Error(ERRORS[code] || `넥슨에서 오류를 보냈어요 (${code}). 잠시 뒤에 다시 눌러 주세요.`), { code });

  let last = 0;
  async function call(path, params) {
    const key = load(KEY);
    if (!key) throw fail("KEY");
    // 1초에 5번을 넘지 않게 간격을 둠
    const gap = last + 260 - Date.now();
    last = Math.max(Date.now(), last + 260);
    if (gap > 0) await wait(gap);
    let res, body;
    try {
      res = await fetch(API + path + "?" + new URLSearchParams(params), { headers: { "x-nxopen-api-key": key } });
      body = await res.json();
    } catch (e) { throw fail("NET"); }
    if (!res.ok) throw fail(body.error && body.error.name || res.status);
    return { items: body.auction_item || [], next: body.next_cursor || null };
  }

  // 이름이 정확히 같은 매물을 모두 받음 (많으면 2,000개까지)
  async function exact(name) {
    let all = [], cursor = null;
    for (let page = 0; page < 4; page++) {
      const r = await call("list", cursor ? { item_name: name, cursor } : { item_name: name });
      all = all.concat(r.items.filter(i => i.item_name === name));
      cursor = r.next;
      if (!cursor) break;
    }
    return all;
  }

  // ---------- 검색 화면 ----------
  let favs = [];
  try { favs = JSON.parse(load(FAV) || "[]").filter(f => typeof f === "string"); } catch (e) { favs = []; }
  let found = [], next = null, word = "", shown = 30, busy = false;

  $("auction").innerHTML = `<div class="head"><h2>경매장 검색</h2></div>
    <div id="keyBox"></div>
    <form id="searchForm" class="search"><input id="word" type="search" list="known" autocomplete="off" aria-label="아이템 이름" placeholder="아이템 이름 (예: 롱 소드)"><button class="main">검색</button></form>
    <datalist id="known">${[...new Set(DATA.posts.flatMap(p => CALC.itemsOf(DATA, p.id)).flatMap(i => Object.keys(i.mats)).concat(Object.keys(DATA.recipes)))].map(n => `<option value="${esc(n)}">`).join("")}</datalist>
    <div id="favs" class="buttons"></div>
    <p id="searchMsg" role="status"></p>
    <div id="filters" class="fields" hidden>
      <label class="field">정렬<select id="sort"><option value="price">1개 가격이 싼 순</option><option value="total">묶음 전체 가격이 싼 순</option><option value="end">마감이 가까운 순</option></select></label>
      <label class="field">종류<select id="kind"></select></label>
      <label class="field">1개 가격, 이 금액까지<input id="max" inputmode="numeric" autocomplete="off"></label>
      <label class="field">옵션에 들어 있는 말<input id="option" autocomplete="off" placeholder="예: 크리티컬 20"></label>
    </div>
    <div id="found"></div>`;

  function keyBox(open) {
    const has = !!load(KEY);
    $("keyBox").innerHTML = has && !open
      ? `<p class="hint">이 브라우저에 API 키가 저장되어 있어요. <button type="button" data-key="clear">키 지우기</button></p>`
      : `<div class="keybox"><p>경매장을 보려면 넥슨 API 키가 필요해요. 무료이고, 각자 자기 키를 써요.</p>
        <ol><li><a href="https://openapi.nexon.com/ko/" target="_blank" rel="noopener">NEXON Open API</a>에서 넥슨 ID로 로그인해요.</li>
        <li>내 애플리케이션에서 애플리케이션 등록을 누르고, 게임은 마비노기, 타입은 개발 단계를 골라요.</li>
        <li>애플리케이션 상세 페이지에 나온 API Key를 복사해 아래에 붙여 넣어요.</li></ol>
        <form id="keyForm" class="search"><input id="keyInput" type="password" autocomplete="off" aria-label="넥슨 API 키" placeholder="API 키 붙여 넣기"><button class="main">저장</button></form>
        <p class="hint">키는 이 브라우저에만 저장되고 넥슨에만 보내요. 친구에게 알려 주거나 채팅에 적지 마세요. 함께 쓰는 컴퓨터라면 다 쓴 뒤 지워 주세요.</p></div>`;
  }

  const say = (text, bad) => { $("searchMsg").textContent = text; $("searchMsg").className = bad ? "loss" : ""; };
  function drawFavs() {
    const star = word && !favs.includes(word) ? `<button type="button" data-fav="${esc(word)}">☆ "${esc(word)}" 즐겨찾기</button>` : "";
    $("favs").innerHTML = favs.map(f => `<span class="fav"><button type="button" data-word="${esc(f)}">★ ${esc(f)}</button><button type="button" data-unfav="${esc(f)}" aria-label="${esc(f)} 즐겨찾기 빼기">×</button></span>`).join("") + star;
  }

  const optionText = o => {
    const name = [o.option_type, o.option_sub_type].filter(Boolean).join(" ");
    const value = [o.option_value, o.option_value2].filter(v => v !== null && v !== undefined && v !== "").join(" ~ ");
    return [name, value, o.option_desc].filter(Boolean).join(" ");
  };
  function left(iso) {
    const m = Math.floor((new Date(iso) - Date.now()) / 60000);
    if (isNaN(m)) return "";
    return m <= 0 ? "곧 마감" : m < 60 ? `${m}분` : m < 1440 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.floor(m / 1440)}일 ${Math.floor(m % 1440 / 60)}시간`;
  }

  // 받아 온 매물 안에서 거르기. 옵션은 띄어 쓴 말이 모두 든 한 줄이 있어야 함
  function filter(list, f) {
    const words = f.option.toLowerCase().split(/\s+/).filter(Boolean);
    const sort = { price: i => i.auction_price_per_unit, total: i => i.auction_price_per_unit * i.item_count, end: i => +new Date(i.date_auction_expire) }[f.sort];
    return list.filter(i => (!f.kind || i.auction_item_category === f.kind) && (f.max === null || i.auction_price_per_unit <= f.max)
      && (!words.length || (i.item_option || []).some(o => { const t = optionText(o).toLowerCase(); return words.every(w => t.includes(w)); })))
      .sort((a, b) => sort(a) - sort(b));
  }

  function draw() {
    const max = $("max").value.replace(/[,\s]/g, "");
    const list = filter(found, { kind: $("kind").value, sort: $("sort").value, option: $("option").value, max: /^\d+$/.test(max) ? Number(max) : null });
    $("filters").hidden = !found.length;
    $("found").innerHTML = !found.length ? "" : (list.length ? `<div class="scroll"><table><thead><tr><th>아이템</th><th class="num">1개 가격</th><th class="num">개수</th><th class="num">전체 가격</th><th class="num">남은 시간</th></tr></thead><tbody>
      ${list.slice(0, shown).map(i => { const o = (i.item_option || []).map(optionText).filter(Boolean); return `<tr><td class="name">${esc(i.item_display_name || i.item_name)}<small>${esc(i.auction_item_category)}</small>${o.length ? `<details><summary>옵션 ${o.length}개</summary><ul>${o.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details>` : ""}</td>
        <td class="num"><b>${fmt(i.auction_price_per_unit)}</b></td><td class="num">${fmt(i.item_count)}</td><td class="num">${fmt(i.auction_price_per_unit * i.item_count)}</td><td class="num">${left(i.date_auction_expire)}</td></tr>`; }).join("")}</tbody></table></div>`
      : `<p>조건에 맞는 매물이 없어요. 가격이나 옵션 조건을 줄여 보세요.</p>`)
      + `<div class="buttons more">${list.length > shown ? `<button type="button" data-more="show">${fmt(list.length - shown)}개 더 보기</button>` : ""}${next ? `<button type="button" data-more="load">매물 더 받아 오기</button>` : ""}</div>`;
  }

  async function search(text, more) {
    // 넥슨은 단어를 쉼표로 나눠 받고, 단어가 정확히 같아야 찾음
    const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (busy) return;
    if (!words.length) return say("찾을 아이템 이름을 적어 주세요.", true);
    if (words.length > 10) return say("단어는 10개까지만 적을 수 있어요.", true);
    busy = true;
    if (!more) { word = text.trim(); found = []; next = null; shown = 30; $("word").value = word; $("max").value = $("option").value = ""; $("kind").innerHTML = ""; drawFavs(); draw(); }
    say("경매장을 찾아보고 있어요.");
    try {
      const r = await call("keyword-search", more ? { keyword: words.join(","), cursor: next } : { keyword: words.join(",") });
      keyBox();
      found = found.concat(r.items); next = r.next;
      const kind = $("kind").value, kinds = [...new Set(found.map(i => i.auction_item_category))].sort();
      $("kind").innerHTML = `<option value="">전체</option>` + kinds.map(k => `<option${k === kind ? " selected" : ""}>${esc(k)}</option>`).join("");
      say(found.length ? `매물 ${fmt(found.length)}건을 받았어요.${next ? " 아직 더 있어서, 가장 싼 매물이 빠졌을 수 있어요." : ""} 실제 경매장보다 10분쯤 늦을 수 있어요.`
        : `"${word}" 매물이 없어요. 단어가 정확히 같아야 찾을 수 있어요. '모험가의'를 '모험가'로 적으면 나오지 않아요.`);
    } catch (e) { say(e.message, true); if (e.code === "KEY" || e.code === "OPENAPI00005") keyBox(true); }
    busy = false;
    draw();
  }

  $("auction").addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "searchForm") return search($("word").value);
    const key = $("keyInput").value.trim();
    if (!/^[\x21-\x7e]{10,}$/.test(key)) return say("키를 다시 복사해 주세요. 영어와 숫자로 된 긴 글자예요.", true);
    if (!store(KEY, key)) return say("이 브라우저에서는 키를 저장할 수 없어요.", true);
    keyBox(); say("키를 저장했어요. 이제 검색해 보세요.");
  });
  $("auction").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.key) { store(KEY, null); keyBox(); say("키를 지웠어요."); }
    if (d.word) search(d.word);
    if (d.fav) favs.push(d.fav);
    if (d.unfav) favs = favs.filter(f => f !== d.unfav);
    if (d.fav || d.unfav) { store(FAV, JSON.stringify(favs)); drawFavs(); }
    if (d.more === "show") { shown += 30; draw(); }
    if (d.more === "load") search(word, true);
  });
  $("filters").addEventListener("input", () => { shown = 30; draw(); });
  keyBox(); drawFavs();

  return { exact, filter };
})();
