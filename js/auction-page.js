/*
  [경매장 페이지] auction.html 의 화면입니다. 보기가 두 가지 있습니다.
  - 둘러보기(browse): 깃허브가 모아 둔 아이템별 최저가. 키 없이 바로 나옴
  - 매물 조회(live): 고른 아이템의 매물과 옵션을 넥슨에서 바로 받음. 키 필요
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

  // ---------- 둘러보기 ----------
  const FIRST = 20, STEP = 40; // 처음 보여 줄 줄 수, 더 보기로 늘리는 줄 수
  let market = null, gear = null, dyes = null, mode = "item", group = "", ready = false, view = "browse", wanted = "", pick = null, more = FIRST, rows = [];
  const when = t => new Date(t).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const number = id => { const t = $(id).value.replace(/[,\s]/g, ""); return /^\d+$/.test(t) ? Number(t) : null; };
  // 분류와 묶음은 매물을 조회할 때도 그대로 두고, 나머지 칸만 바꿈
  function show(v) {
    view = v;
    $("browse").hidden = v === "browse" && !market;
    document.querySelectorAll("[data-for]").forEach(e => { e.hidden = !e.dataset.for.split(" ").includes(v === "live" ? "live" : mode); });
    $("cat").parentNode.hidden = $("cat").parentNode.hidden || !market;
    $("groups").hidden = !market || (mode === "dye" && v === "browse");
    $("hot").hidden = v === "live";
  }
  const chips = list => list.slice(0, 3).map(c => `<i class="chip" style="background:${c}"></i>`).join("");
  // 분류 칸: 고른 묶음에 든 분류만
  function drawCats() {
    const list = mode === "option" ? gear.rows : market.items, n = new Map(), now = $("cat").value;
    const groups = new Map();
    list.forEach(i => { const g = i.group; groups.set(g, (groups.get(g) || 0) + 1); if (!group || g === group) n.set(i.cat, (n.get(i.cat) || 0) + 1); });
    if (group && !groups.has(group)) { group = ""; return drawCats(); }
    $("groups").innerHTML = ["", ...Object.keys(A.GROUPS), "기타"].filter(g => !g || groups.has(g)).map(g => `<button type="button" data-group="${g}" aria-pressed="${g === group}">${g || "전체"}</button>`).join("");
    $("cat").innerHTML = `<option value="">${group || "전체"}</option>` + [...n.keys()].sort((a, b) => a.localeCompare(b, "ko")).map(k => `<option value="${esc(k)}"${k === now ? " selected" : ""}>${esc(k)}</option>`).join("");
    drawModes();
  }
  function drawModes() {
    document.querySelectorAll("[data-mode]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.mode === mode); b.hidden = !{ item: market, option: gear, dye: dyes }[b.dataset.mode]; });
  }
  const inCat = i => { const c = $("cat").value; return c ? i.cat === c : !group || i.group === group; };
  const by = () => ({ many: (a, b) => b.n - a.n, low: (a, b) => a.min - b.min, high: (a, b) => b.min - a.min, name: (a, b) => a.name.localeCompare(b.name, "ko") }[$("order").value]);

  // 장비 옵션: 장비마다 그 옵션이 붙은 매물의 최저가
  function drawOptions() {
    const q = A.squash($("word").value), o = A.squash($("opt").value), min = number("level"), top = number("top");
    $("hot").innerHTML = o ? "" : gear.hot.map(h => `<button type="button" data-opt="${esc(h)}">${esc(h)}</button>`).join("");
    rows = !o && !q ? [] : gear.rows.filter(i => inCat(i) && (!q || i.key.includes(q)) && (!o || i.okey.includes(o)) && (min === null || i.level >= min) && (top === null || i.min <= top)).sort((a, b) => (b.okey === o) - (a.okey === o) || by()(a, b));
    if (pick && !rows.includes(pick)) pick = null;
    say(!o && !q ? "세공이나 인챈트 이름을 입력하거나 아래에서 골라 주세요." : `${when(gear.updated)} 기준, ${fmt(rows.length)}건${gear.missing.length ? `. 아직 모으지 못한 분류: ${gear.missing.join(", ")}` : ""}`);
    $("found").innerHTML = rows.length ? `<table class="market"><thead><tr><th>장비</th><th class="optcol">옵션</th><th class="num">최저가</th><th class="num cnt">매물</th></tr></thead><tbody>
      ${rows.slice(0, more).map((i, n) => `<tr data-item="${n}"${i === pick ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === pick}">${esc(i.name)}</button><small class="under">${esc(i.opt)}${i.level ? " " + i.level : ""}</small></td><td class="optcol">${esc(i.opt)}${i.level ? ` <b>${i.level}</b>` : ""}</td><td class="num"><b>${fmt(i.min)}</b></td><td class="num cnt">${fmt(i.n)}</td></tr>`).join("")}</tbody></table>${rows.length > more ? `<div class="buttons more"><button type="button" data-more="rows">더 보기 (${fmt(rows.length - more)}건)</button></div>` : ""}`
      : o || q ? "<p>조건에 맞는 장비가 없어요.</p>" : "";
    drawItem();
  }

  // 염색 색상: 고른 색과 가까운 순서
  function drawDyes() {
    const q = A.squash($("word").value), want = A.readColor($("tint").value), near = Number($("near").value), top = number("top"), typed = $("tint").value.trim();
    if (want) $("tintPick").value = A.hexOf(want);
    $("hot").innerHTML = "";
    rows = typed && !want ? [] : dyes.rows.filter(i => (!q || i.key.includes(q)) && (top === null || i.min <= top) && (!want || (i.gap = A.colorGap(i.rgb, want)) <= near)).sort((a, b) => (want ? Math.round(a.gap / 8) - Math.round(b.gap / 8) : 0) || by()(a, b));
    if (pick && !rows.includes(pick)) pick = null;
    say(typed && !want ? "색상 코드는 #FF9EBB 또는 255,158,187처럼 입력해 주세요." : `${when(dyes.updated)} 기준, ${fmt(rows.length)}가지 색${want ? "" : ". 색을 고르면 가까운 색부터 보여요."}`);
    $("found").innerHTML = rows.length ? `<table class="market"><thead><tr><th>염색 앰플</th><th class="optcol">색상 코드</th><th class="num">최저가</th><th class="num cnt">매물</th></tr></thead><tbody>
      ${rows.slice(0, more).map((i, n) => `<tr data-item="${n}"${i === pick ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === pick}"><i class="chip large" style="background:${i.hex}"></i>${esc(i.name)}</button><small class="under">${i.hex}</small></td><td class="optcol">${i.hex.toUpperCase()}<small>${i.rgb.join(", ")}</small></td><td class="num"><b>${fmt(i.min)}</b></td><td class="num cnt">${fmt(i.n)}</td></tr>`).join("")}</tbody></table>${rows.length > more ? `<div class="buttons more"><button type="button" data-more="rows">더 보기 (${fmt(rows.length - more)}가지)</button></div>` : ""}`
      : typed && !want ? "" : `<p>가까운 색의 매물이 없어요. 비슷한 정도를 넓혀 보세요.</p>`;
    drawItem();
  }

  function drawBrowse() {
    show("browse");
    if (!market) {
      say(ready ? "모아 둔 목록을 불러오지 못했어요. 이름을 입력하고 검색하면 바로 조회할 수 있어요." : "경매장 목록을 불러오는 중이에요.");
      $("found").innerHTML = $("detail").innerHTML = ""; $("detail").classList.remove("open");
      return;
    }
    if (mode === "dye") { drawModes(); return drawDyes(); }
    drawCats();
    if (mode === "option") return drawOptions();
    $("hot").innerHTML = "";
    const q = A.squash($("word").value), top = number("top");
    // 이름이 똑같은 아이템을 맨 앞에
    rows = market.items.filter(i => (!q || i.key.includes(q)) && inCat(i) && (top === null || i.min <= top)).sort((a, b) => (b.key === q) - (a.key === q) || by()(a, b));
    if (pick && !rows.includes(pick)) pick = null;
    say(`${when(market.updated)} 기준, 아이템 ${fmt(rows.length)}종`);
    $("found").innerHTML = rows.length ? `<table class="market"><thead><tr><th>아이템</th><th class="kind">분류</th><th class="num">최저가</th><th class="num cnt">매물</th><th class="num cnt sum">총 수량</th></tr></thead><tbody>
      ${rows.slice(0, more).map((i, n) => `<tr data-item="${n}"${i === pick ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === pick}">${esc(i.name)}</button></td><td class="kind">${esc(i.cat)}</td><td class="num"><b>${fmt(i.min)}</b></td><td class="num cnt">${fmt(i.n)}</td><td class="num cnt sum">${fmt(i.count)}</td></tr>`).join("")}</tbody></table>${rows.length > more ? `<div class="buttons more"><button type="button" data-more="rows">더 보기 (${fmt(rows.length - more)}종)</button></div>` : ""}`
      : `<p>조건에 맞는 아이템이 없어요.</p>${q ? `<p class="hint">최근에 올라온 아이템은 아직 없을 수 있어요.</p><button type="button" data-live="${esc($("word").value.trim())}">지금 매물 조회</button>` : ""}`;
    drawItem();
  }
  function drawItem() {
    const box = $("detail"), i = pick;
    box.classList.toggle("open", !!i);
    if (!i) { box.innerHTML = rows.length ? `<p class="hint">아이템을 선택하면 매물을 조회할 수 있어요.</p>` : ""; return; }
    const fav = favs.includes(i.name), scroll = i.cat === "인챈트 스크롤"; // 넥슨 검색은 인챈트 이름으로 찾지 못함
    box.innerHTML = `<div class="head"><h2>${esc(i.name)}</h2><button type="button" class="text" data-close="1" aria-label="상세 닫기">${cross}</button></div>
      <p class="price">${fmt(i.min)}골드</p>${i.opt ? `<p>${esc(i.kind)} ${esc(i.opt)}${i.level ? " " + i.level : ""}</p>` : ""}${i.hex ? `<p><i class="chip large" style="background:${i.hex}"></i>${i.hex.toUpperCase()}, ${i.rgb.join(", ")}</p>` : ""}<p class="hint">${esc(i.cat)}, 매물 ${fmt(i.n)}건${i.opt || i.hex ? "" : `, 총 ${fmt(i.count)}개`}<br>${when(i.t)} 기준</p>
      <div class="buttons more">${scroll ? "" : `<button type="button" class="main" data-live="${esc(i.name)}">지금 매물 조회</button>`}<button type="button" ${fav ? "data-unfav" : "data-fav"}="${esc(i.name)}">${fav ? "즐겨찾기 삭제" : "즐겨찾기 추가"}</button></div>
      ${scroll ? "" : `<p class="hint">매물 조회에서는 옵션과 색상까지 볼 수 있어요.${A.hasKey() ? "" : " 넥슨 API 키가 필요해요."}</p>`}`;
  }
  async function loadGear() {
    const e = await A.equip();
    if (!e || !e.rows.length) return;
    const ts = e.cats.map(c => c.t), sum = new Map();
    gear = { updated: Math.max(...ts), missing: e.cats.filter(c => !c.t).map(c => c.name), rows: e.rows.map(([n, c, o, level, min, count]) => {
      const [kind, ...rest] = e.opts[o].split(":"), opt = rest.join(":");
      if (kind === "세공") sum.set(opt, (sum.get(opt) || 0) + count);
      return { name: e.names[n], key: A.squash(e.names[n]), cat: e.cats[c].name, group: A.groupOf(e.cats[c].name), t: e.cats[c].t, kind, opt, okey: A.squash(opt), level, min, n: count };
    }) };
    gear.hot = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]);
    drawModes();
  }
  async function loadDyes() {
    const d = await A.dye();
    if (!d || !d.rows.length) return;
    dyes = { updated: d.t, rows: d.rows.map(([n, hex, min, count]) => ({ name: d.names[n], key: A.squash(d.names[n]), cat: "염색 앰플", t: d.t, hex: "#" + hex, rgb: A.readColor(hex), min, n: count })) };
    drawModes();
  }
  async function loadMarket() {
    // 지난번에 받은 목록을 먼저 보여 주고, 새 목록이 다르면 바꿈
    const put = m => {
      if (market && market.raw === m.updated) return;
      market = { raw: m.updated, updated: Math.max(...m.cats.map(c => c.t)), items: m.items.map(([name, c, min, n, count]) => ({ name, key: A.squash(name), cat: m.cats[c].name, group: A.groupOf(m.cats[c].name), t: m.cats[c].t, min, n, count })) };
      pick = null;
      drawFavs();
      if (view === "browse") drawBrowse();
    };
    const m = await A.market(put);
    ready = true;
    if (m) put(m); else if (!market) drawBrowse();
  }

  function keyBox(open) {
    const has = A.hasKey();
    // 매물을 조회하는데 키가 없거나 틀렸을 때, 맨 아래 "API 키 설정"을 눌렀을 때만 보임
    $("keyBox").innerHTML = !open ? "" : `<div class="keybox"><h2>넥슨 API 키 ${has ? "설정" : "등록"}</h2>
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

  // 즐겨찾기 옆에 보여 줄 최저가
  const lowest = f => { const i = market && market.items.find(x => x.key === A.squash(f)); return i ? ` <b>${fmt(i.min)}</b>` : ""; };
  function drawFavs() {
    $("favs").innerHTML = (favs.length ? `<span class="hint">즐겨찾기</span>` : "")
      + favs.map(f => `<span class="fav"><button type="button" data-word="${esc(f)}">${esc(f)}${lowest(f)}</button><button type="button" data-unfav="${esc(f)}" aria-label="${esc(f)} 즐겨찾기 삭제">${cross}</button></span>`).join("")
;
    const past = [...recent.keys()].reverse();
    $("recent").innerHTML = past.length ? `<span class="hint">최근 조회</span>` + past.map(w => `<button type="button" class="seg" data-live="${esc(w)}" aria-pressed="${view === "live" && w === word}">${esc(w)}</button>`).join("") : "";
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
    list = A.filter(found, { name: $("name").value, sort: $("sort").value, option: $("option").value, max: /^\d+$/.test(max) ? Number(max) : null });
    if (picked && !list.includes(picked)) picked = null;
    $("found").innerHTML = !found.length ? "" : (list.length ? `<table class="market"><thead><tr><th>아이템</th><th class="num">개당 가격</th><th class="num cnt">수량</th><th class="num sum">합계</th><th class="num end">남은 시간</th></tr></thead><tbody>
      ${list.slice(0, shown).map((i, n) => `<tr data-row="${n}"${i === picked ? ` class="on"` : ""}><td><button type="button" class="pickrow" aria-pressed="${i === picked}">${chips(A.colorsOf(i).map(A.hexOf))}${esc(i.item_display_name || i.item_name)}</button></td>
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

  // exact: 둘러보기에서 고른 아이템. 이름을 정확히 알아서 한 번만 조회하면 됨
  async function search(text, more, again, exact) {
    const { words, keywords } = A.spellings(text);
    if (busy) return;
    if (!words.length) return say("아이템 이름을 입력해 주세요.", true);
    if (words.length > 10) return say("단어는 10개까지 입력할 수 있어요.", true);
    if (!A.hasKey()) { wanted = text; say("매물 조회에는 넥슨 API 키가 필요해요. 한 번 저장하면 이 브라우저에서 계속 쓸 수 있어요.", true); keyBox(true); $("keyBox").scrollIntoView({ block: "center" }); $("keyInput").focus({ preventScroll: true }); return; }
    busy = true;
    show("live");
    if (!more) { word = text.trim(); found = []; cursors = []; picked = null; shown = 50; $("word").value = word; $("max").value = $("option").value = ""; $("name").innerHTML = ""; drawFavs(); draw(); }
    const kept = recent.get(word), reuse = !more && !again && fresh(word);
    if (!reuse) say("조회 중");
    // 전에 찾은 검색어는 결과가 있던 띄어쓰기만 다시 조회함
    const todo = reuse ? [] : more ? cursors : (kept && kept.good.length ? kept.good : exact ? [{ item_name: text }] : keywords.map(keyword => ({ keyword }))), rest = [], good = more && kept ? kept.good.slice() : [];
    if (reuse) { found = kept.found; rest.push(...kept.cursors); }
    let error = null;
    for (const q of todo) {
      if (error) { if (q.cursor) rest.push(q); continue; }
      try {
        const { cursor, ...query } = q, r = await A.call(q.item_name ? "list" : "keyword-search", q);
        found = found.concat(r.items);
        if (r.items.length && !good.some(g => g.item_name === query.item_name && g.keyword === query.keyword)) good.push(query);
        if (r.next) rest.push({ ...query, cursor: r.next });
      } catch (e) {
        // 띄어쓰기를 바꿔 본 검색어는 넥슨이 모르는 이름일 수 있어서 넘어감
        if (e.code === "OPENAPI00003" || e.code === "OPENAPI00004") continue;
        error = e; if (q.cursor) rest.push(q);
      }
    }
    cursors = rest;
    if (!reuse && !error) remember(good);
    drawFavs();
    // 이름이 똑같은 아이템이 있으면 그것부터 보여 줌
    const same = found.find(i => A.squash(i.item_name) === A.squash(word));
    options("name", "item_name", more ? $("name").value : same ? same.item_name : "");
    $("nameField").hidden = $("name").options.length < 3; // 한 가지 이름뿐이면 고를 것이 없음
    if (error) { say(error.message, true); if (error.code === "KEY" || error.code === "OPENAPI00005") keyBox(true); }
    else {
      keyBox();
      say(found.length ? `${clock(recent.get(word).t)} 조회, 매물 ${fmt(found.length)}건${cursors.length ? "까지 조회했어요. 더 저렴한 매물이 뒤에 있을 수 있어요." : ""}. 오늘 이 기기에서 ${fmt(A.used())}번 조회` : `"${word}" 매물이 없어요.`);
      if (reuse) $("searchMsg").insertAdjacentHTML("beforeend", ` <button type="button" class="text" data-again="1">다시 조회</button>`);
      if (market) $("searchMsg").insertAdjacentHTML("beforeend", ` <button type="button" class="text" data-back="1">목록으로 돌아가기</button>`);
    }
    busy = false;
    draw();
    // 가장 싼 매물의 옵션을 바로 보여 줌
    if (!more && list.length && matchMedia("(min-width: 701px)").matches) choose(0);
  }
  function choose(n) {
    picked = list[n];
    // 목록은 다시 그리지 않고 표시만 옮김
    document.querySelectorAll("[data-row]").forEach(r => { const on = r.dataset.row === String(n); r.classList.toggle("on", on); r.querySelector("button").setAttribute("aria-pressed", on); });
    drawDetail();
  }
  let place = { word: "", y: 0 }; // 매물을 보러 가기 전의 검색어와 스크롤 위치
  const optionOf = i => !i ? "" : i.hex ? i.hex : i.opt ? `${i.opt.replace(/[()]/g, " ")} ${i.level || ""}` : ""; // 매물 조회에 이어 쓸 옵션
  async function open(name, option) {
    if (view === "browse") place = { word: $("word").value, y: scrollY };
    await search(name, false, false, true);
    // 장비 옵션에서 왔으면 그 옵션이 붙은 매물만
    if (option && found.length) { $("option").value = option; draw(); if (list.length) choose(0); }
  }

  document.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "searchForm") { if (!market) return search($("word").value); more = FIRST; return drawBrowse(); }
    const key = $("keyInput").value.trim();
    if (!/^[\x21-\x7e]{10,}$/.test(key)) return say("API 키 형식이 올바르지 않아요. 다시 복사해 주세요.", true);
    if (!A.store(A.KEY, key)) return say("이 브라우저에서는 키를 저장할 수 없어요.", true);
    keyBox(); say("API 키를 저장했어요.");
    if (wanted) { const w = wanted; wanted = ""; search(w, false, false, market && market.items.some(i => i.name === w)); }
  });
  document.addEventListener("click", e => {
    const item = e.target.closest("[data-item]");
    if (item) {
      pick = rows[item.dataset.item];
      // 키를 저장한 기기에서는 매물과 옵션을 바로 보여 줌
      if (A.hasKey() && pick.cat !== "인챈트 스크롤") return open(pick.name, optionOf(pick));
      document.querySelectorAll("[data-item]").forEach(r => { r.classList.toggle("on", r === item); r.querySelector("button").setAttribute("aria-pressed", r === item); });
      return drawItem();
    }
    const row = e.target.closest("[data-row]");
    if (row) return choose(Number(row.dataset.row));
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.close) { picked = pick = null; document.querySelectorAll("tr.on").forEach(r => r.classList.remove("on")); if (view === "live") drawDetail(); else drawItem(); }
    if (d.key === "open") { keyBox(true); $("keyBox").scrollIntoView({ block: "center" }); $("keyInput").focus({ preventScroll: true }); }
    if (d.key === "close") keyBox();
    if (d.key === "clear") { A.store(A.KEY, null); keyBox(); say("API 키를 삭제했어요."); }
    if (d.word) { mode = "item"; group = ""; $("word").value = d.word; more = FIRST; $("cat").value = ""; $("top").value = ""; if (market) { drawBrowse(); pick = rows.find(r => r.key === A.squash(d.word)) || null; drawBrowse(); } else search(d.word); }
    if (d.live) { if (market && market.items.some(i => i.name === d.live)) open(d.live, pick && pick.name === d.live ? optionOf(pick) : ""); else search(d.live); }
    // 매물을 보다가 분류를 바꾸면, 조회하던 이름은 지우고 목록으로
    if ((d.mode || "group" in d) && view === "live") $("word").value = "";
    if (d.mode) { mode = d.mode; more = FIRST; pick = null; $("order").value = mode === "item" ? "many" : "low"; drawBrowse(); }
    if ("group" in d) { group = d.group; more = FIRST; $("cat").value = ""; drawBrowse(); }
    if (d.opt) { $("opt").value = d.opt; more = FIRST; drawBrowse(); }
    if (d.back) { $("word").value = place.word; drawBrowse(); drawFavs(); scrollTo(0, place.y); }
    if (d.again) search(word, false, true);
    if (d.fav) favs.push(d.fav);
    if (d.unfav) favs = favs.filter(f => f !== d.unfav);
    if (d.fav || d.unfav) { A.store(FAV, JSON.stringify(favs)); drawFavs(); if (view === "browse" && market) drawItem(); }
    if (d.more === "rows") { more += STEP; drawBrowse(); }
    if (d.more === "show") { shown += 50; draw(); }
    if (d.more === "load") search(word, true);
  });
  // 이름을 입력하면 바로 목록이 걸러짐. 한글을 조합하는 중에도 따라감
  const refilter = () => { if (!market) return; more = FIRST; drawBrowse(); };
  $("word").addEventListener("input", refilter);
  $("browse").addEventListener("input", e => {
    if (e.target.id === "tintPick") $("tint").value = e.target.value.toUpperCase();
    if (view === "live" && e.target.id !== "cat") { shown = 50; return draw(); }
    if (view === "live") $("word").value = "";
    refilter();
  });
  document.addEventListener("keydown", e => { if (e.key === "Tab" || e.key.startsWith("Arrow")) document.body.classList.add("keys"); });
  document.addEventListener("pointerdown", () => document.body.classList.remove("keys"));

  SCENE.place("pera");
  // 물물교역 페이지에서 고른 날씨를 따라감
  let sky = "";
  try { sky = JSON.parse(A.load("mabi-trade-v1")).top.weather || ""; } catch (e) { sky = ""; }
  SCENE.weather(sky);
  drawFavs(); drawBrowse(); loadMarket().then(() => { loadGear(); loadDyes(); });
})();
