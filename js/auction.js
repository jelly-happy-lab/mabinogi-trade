/*
  [경매장 자료] 깃허브가 하루 네 번 모아 둔 경매장 시세를 읽습니다 (tools/collect.mjs). 화면은 auction-page.js 에 있습니다.
  넥슨 API 키는 깃허브 Secrets 에만 있고, 이 페이지에서는 키를 쓰거나 묻지 않습니다. 키를 코드에 적으면 안 됩니다.
*/
window.AUCTION = (function () {
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  // early: 이 브라우저에 남아 있는 지난 파일을 먼저 돌려받음. 새 파일을 기다리는 동안 화면을 채움
  async function saved(file, early) {
    const url = "https://raw.githubusercontent.com/jelly-happy-lab/mabinogi-trade/prices/" + file;
    let box = null;
    try {
      box = await caches.open("mabi-saved");
      const old = early && await box.match(url), j = old && await old.json();
      if (j && Date.now() - (j.updated || Math.max(...j.cats.map(c => c.t))) < 30 * 864e5) early(j);
    } catch (e) { box = null; }
    try {
      const r = await fetch(url, { cache: "no-cache" });
      if (!r.ok) return null;
      if (box) box.put(url, r.clone()).catch(() => {});
      return await r.json();
    } catch (e) { return null; }
  }
  const shared = async () => ((await saved("prices.json")) || {}).items || {}; // 재료 시세
  const history = async () => ((await saved("history.json")) || {}).items || {}; // 재료 시세를 하루에 하나씩, 최근 30일
  // 경매장 아이템의 하루 최저가. 아이템을 처음 눌렀을 때 한 번만 받고, [[날짜 번호, 가격]] 으로 바꿔 돌려줌
  let trends = null;
  async function trendOf(name) {
    trends = trends || saved("trend.json");
    const d = await trends, l = d && d.items[name];
    if (!d) trends = null; // 연결이 끊겨 못 받았으면 다음에 다시 받음
    return l ? l.map((p, k) => [d.first + k, p]).filter(x => x[1]) : [];
  }
  // 시세 추이 그래프. list = [[날짜 번호, 가격]]. 없으면 빈 글자
  function chartBox(list, note = "") {
    if (!list || !list.length) return "";
    if (list.length < 2) return `<h3>시세 추이</h3><p class="hint">시세를 모으기 시작했어요. 다음 날 시세부터 그래프로 보여 드려요.</p>`;
    const n = v => Math.round(v).toLocaleString("ko-KR"), p = list.map(x => x[1]), low = Math.min(...p), high = Math.max(...p), from = list[0][0], end = list[list.length - 1], span = end[0] - from;
    const X = d => (6 + (d - from) / span * 288).toFixed(1), Y = v => (high === low ? 32 : 56 - (v - low) / (high - low) * 48).toFixed(1), day = d => { const x = new Date(d * 864e5); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일`; };
    return `<h3>시세 추이</h3><div class="trend"><svg viewBox="0 0 300 64" role="img" aria-label="${day(from)}부터 ${day(end[0])}까지 최저 ${n(low)}골드, 최고 ${n(high)}골드"><polyline points="${list.map(([d, v]) => `${X(d)},${Y(v)}`).join(" ")}"/><circle cx="${X(end[0])}" cy="${Y(end[1])}" r="4"/></svg><p><span>${day(from)}</span><span>${day(end[0])}</span></p></div>
      <p>최저 <b>${n(low)}</b>, 최고 <b>${n(high)}</b>${note ? `<br>${note}` : ""}</p>`;
  }
  const market = early => saved("market.json", early); // 경매장 전체: 아이템별 최저가와 매물 수

  const gear = early => saved("gear.json", early); // 인챈트, 세공, 개조가 붙은 장비

  const dye = () => saved("dye.json"); // 염색 앰플의 색상별 최저가

  // 분류를 큰 묶음으로. 여기에 없는 분류는 "기타"
  const GROUPS = {
    "무기": "검, 도끼, 둔기, 랜스, 활, 석궁, 아틀라틀, 듀얼건, 수리검, 너클, 스태프, 원드, 실린더, 체인 블레이드, 핸들, 오브, 마도서, 한손 장비, 양손 장비, 원거리 소모품, 악기, 마리오네트",
    "방어구": "경갑옷, 중갑옷, 천옷, 로브, 장갑, 신발, 모자/가발, 방패",
    "장신구": "액세서리, 얼굴 장식, 날개, 꼬리, 기타 장비",
    "강화": "인챈트 스크롤, 마족 스크롤, 기타 스크롤, 에코스톤, 개조석, 보석, 마법가루, 토템, 팔리아스 유물, 에이도스, 알반 훈련석",
    "재료": "허브, 제련/블랙스미스, 천옷/방직, 힐웬 공학, 매직 크래프트, 기타 재료, 도면, 옷본, 스케치, 불타래",
    "소모품": "포션, 음식, 염색 앰플, 기타 소모품, 퍼퓸, 던전 통행증, 뷰티 쿠폰, 변신 메달, 분양 메달"
  };
  const inGroup = new Map(Object.entries(GROUPS).flatMap(([g, l]) => l.split(", ").map(c => [c, g])));
  const groupOf = cat => inGroup.get(cat) || "기타";

  // 색상 옵션이면 화면에 칠할 색을 돌려줌. "255,120,30", "R:255 G:120 B:30", "#FF781E", "0xFFFF781E" 를 알아봄
  function colorOf(o) {
    if (!/색상/.test(`${o.option_type} ${o.option_sub_type}`)) return null;
    const t = [o.option_value, o.option_value2, o.option_desc].filter(v => v !== null && v !== undefined).join(" ");
    const rgb = t.match(/(?:^|[^0-9a-z#])(\d{1,3})(?:\s*[,:/]\s*|\s+)(?:G\s*:?\s*)?(\d{1,3})(?:\s*[,:/]\s*|\s+)(?:B\s*:?\s*)?(\d{1,3})(?![0-9a-z])/i);
    if (rgb && rgb.slice(1).every(n => n <= 255)) return `rgb(${rgb.slice(1).map(Number).join(",")})`;
    const hex = t.match(/(?:#|0x|^|[^0-9a-z])(?:[0-9a-f]{2})?([0-9a-f]{6})(?![0-9a-z])/i);
    return hex ? "#" + hex[1].toLowerCase() : null;
  }

  const squash = t => String(t || "").replace(/\s+/g, "").toLowerCase();

  // "#FF781E", "FF781E", "255,120,30" 을 [255, 120, 30] 으로. 색상 코드가 아니면 null
  function readColor(text) {
    const t = String(text || "").trim(), hex = t.match(/^(?:#|0x)?(?:ff)?([0-9a-f]{6})$/i), rgb = t.match(/^(?:rgb\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)?$/);
    if (hex) return [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16));
    return rgb && rgb.slice(1).every(n => n <= 255) ? rgb.slice(1).map(Number) : null;
  }
  const hexOf = c => "#" + c.map(n => n.toString(16).padStart(2, "0")).join("");
  // 눈에 보이는 색의 차이. 0 이면 같은 색, 30 안쪽은 거의 같은 색
  function colorGap(a, b) {
    const m = (a[0] + b[0]) / 2, [r, g, l] = a.map((n, i) => n - b[i]);
    return Math.sqrt((2 + m / 256) * r * r + 4 * g * g + (2 + (255 - m) / 256) * l * l);
  }
  // 매물에 든 색을 차례대로
  const colorsOf = i => (i.item_option || []).map(colorOf).filter(Boolean).map(readColor);

  // ---------- 장비 옵션 ----------
  // 상세에서 보여 줄 순서. 여기 없는 종류는 뒤로
  const RANK = ["인챈트", "세공 옵션", "에르그", "특별 개조", "장인 개조", "보석 개조", "일반 개조", "세트 효과"];
  const rank = type => (RANK.indexOf(type) + 1) || 99;
  /*
    gear.json 을 화면에서 쓰기 좋게 풀어 줌. 한 줄 = 옵션이 같은 장비
    { name, cat, min, n, opts: [{ type, sub, value, desc, text }], pre, suf 인챈트, reforge: [{ name, level, key }], extra: 에르그와 특별 개조, tints }
  */
  function readGear(g) {
    const opts = g.opts.map(t => {
      const [type, sub, value, desc] = t.split("|"), o = { type, sub, value, desc, text: [type, sub, value, desc].join(" ") };
      if (type === "인챈트") o.enchant = value.replace(/\s*\(.*$/, "");
      const m = type === "세공 옵션" && value.match(/^(.+?)\s*\(?\s*(\d+)\s*레벨/);
      if (m) o.reforge = { name: m[1].trim(), level: Number(m[2]), key: squash(m[1]) };
      if (type === "에르그") o.extra = `에르그 ${sub} ${value.split(" ~ ")[0]}`;
      if (type === "특별 개조") o.extra = `특별 개조 ${sub}${value}`;
      return o;
    });
    const enchants = new Set(opts.filter(o => o.enchant).map(o => squash(o.enchant)));
    return { updated: Math.max(...g.cats.map(c => c.t)), missing: g.cats.filter(c => !c.t).map(c => c.name), enchants, rows: g.rows.map(([n, c, min, count, list, tint]) => {
      const l = list.map(o => opts[o]), of = sub => (l.find(o => o.enchant && o.sub === sub) || {}).enchant || "", pre = of("접두"), suf = of("접미"), reforge = l.filter(o => o.reforge).map(o => o.reforge), name = g.names[n], cat = g.cats[c].name;
      return { name, plain: !l.length, cat, group: groupOf(cat), min, n: count, opts: l, pre, suf, preKey: squash(pre), sufKey: squash(suf), reforge, extra: l.filter(o => o.extra).map(o => o.extra), key: squash([pre, suf, name, ...reforge.map(r => r.name)].join(" ")), tints: (tint.match(/.{6}/g) || []).map(t => "#" + t) };
    }) };
  }
  // 찾는 세공이 서로 다른 줄에 모두 있는지. want = [{ name, level 이상 }]
  function reforged(have, want) {
    if (!want.length) return true;
    const [w, ...rest] = want;
    return have.some((r, i) => r.key.includes(w.name) && r.level >= w.level && reforged(have.filter((x, j) => j !== i), rest));
  }

  return { shared, history, trendOf, chartBox, market, gear, dye, readGear, reforged, rank, readColor, hexOf, colorGap, colorsOf, GROUPS, groupOf, colorOf, squash, load, store };
})();
