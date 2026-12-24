/*
  [경매장 연결] 넥슨 Open API 에서 매물을 받아 옵니다. 화면은 auction-page.js 에 있습니다.
  - API 키는 이 브라우저에만 저장합니다. 키를 코드에 적으면 안 됩니다.
  - 문서: https://openapi.nexon.com/ko/game/mabinogi/?id=33
  - 개발 단계 키는 1초에 5번, 하루 1,000번까지 부를 수 있음
*/
window.AUCTION = (function () {
  const API = "https://open.api.nexon.com/mabinogi/v1/auction/", KEY = "mabi-nexon-key";
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const store = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  // ---------- API ----------
  const ERRORS = {
    KEY: "경매장 페이지에서 넥슨 API 키를 먼저 저장해 주세요.",
    NET: "넥슨에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.",
    OPENAPI00002: "이 키에는 경매장 조회 권한이 없어요. 마비노기용 키인지 확인해 주세요.",
    OPENAPI00005: "API 키가 올바르지 않아요. 다시 저장해 주세요.",
    OPENAPI00007: "조회 한도를 넘었어요. 하루 한도(1,000회)를 다 썼다면 내일 다시 조회할 수 있어요.",
    OPENAPI00009: "넥슨에서 데이터를 준비 중이에요. 잠시 후 다시 시도해 주세요.",
    OPENAPI00010: "게임 점검 중이에요.",
    OPENAPI00011: "넥슨 API 점검 중이에요."
  };
  const fail = code => Object.assign(new Error(ERRORS[code] || `조회하지 못했어요 (${code}). 잠시 후 다시 시도해 주세요.`), { code });

  // 이 기기에서 오늘 몇 번 조회했는지
  const COUNT = "mabi-auction-count", today = () => new Date().toLocaleDateString("sv-SE");
  function used(add) {
    let c = null;
    try { c = JSON.parse(load(COUNT)); } catch (e) { c = null; }
    if (!c || c.day !== today()) c = { day: today(), n: 0 };
    if (add) { c.n++; store(COUNT, JSON.stringify(c)); }
    return c.n;
  }

  let last = 0;
  async function call(path, params) {
    const key = load(KEY);
    if (!key) throw fail("KEY");
    used(true);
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

  // 깃허브가 하루 네 번 모아 둔 시세. 키가 없어도 받을 수 있음 (tools/collect.mjs)
  // early: 이 브라우저에 남아 있는 지난 파일을 먼저 돌려받음. 새 파일을 기다리는 동안 화면을 채움
  async function saved(file, early) {
    const url = "https://raw.githubusercontent.com/jelly-happy-lab/mabinogi-trade/prices/" + file;
    let box = null;
    try {
      box = await caches.open("mabi-saved");
      const old = early && await box.match(url), j = old && await old.json();
      if (j && Date.now() - j.updated < 30 * 864e5) early(j);
    } catch (e) { box = null; }
    try {
      const r = await fetch(url, { cache: "no-cache" });
      if (!r.ok) return null;
      if (box) box.put(url, r.clone()).catch(() => {});
      return await r.json();
    } catch (e) { return null; }
  }
  const shared = async () => ((await saved("prices.json")) || {}).items || {}; // 재료 시세
  const market = early => saved("market.json", early); // 경매장 전체: 아이템별 최저가와 매물 수

  const equip = () => saved("equip.json"); // 장비별 세공과 인챈트의 최저가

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

  // 옵션 한 줄을 읽기 쉬운 글자로
  const optionValue = o => [[o.option_value, o.option_value2].filter(v => v !== null && v !== undefined && v !== "").join(" ~ "), o.option_desc].filter(Boolean).join(" ");
  const optionText = o => [o.option_type, o.option_sub_type, optionValue(o)].filter(Boolean).join(" ");

  // 색상 옵션이면 화면에 칠할 색을 돌려줌. "255,120,30", "R:255 G:120 B:30", "#FF781E", "0xFFFF781E" 를 알아봄
  function colorOf(o) {
    if (!/색상/.test(`${o.option_type} ${o.option_sub_type}`)) return null;
    const t = [o.option_value, o.option_value2, o.option_desc].filter(v => v !== null && v !== undefined).join(" ");
    const rgb = t.match(/(?:^|[^0-9a-z#])(\d{1,3})(?:\s*[,:/]\s*|\s+)(?:G\s*:?\s*)?(\d{1,3})(?:\s*[,:/]\s*|\s+)(?:B\s*:?\s*)?(\d{1,3})(?![0-9a-z])/i);
    if (rgb && rgb.slice(1).every(n => n <= 255)) return `rgb(${rgb.slice(1).map(Number).join(",")})`;
    const hex = t.match(/(?:#|0x|^|[^0-9a-z])(?:[0-9a-f]{2})?([0-9a-f]{6})(?![0-9a-z])/i);
    return hex ? "#" + hex[1].toLowerCase() : null;
  }

  /*
    넥슨 검색은 띄어쓰기까지 같아야 찾으므로, 다르게 띄어 쓴 검색어도 함께 만듦
    "롱소드" -> 롱소드 / 롱,소드 / 롱소,드     "롱 소드" -> 롱,소드 / 롱소드
  */
  function spellings(text) {
    const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean), out = [words.join(",")];
    if (words.length === 1 && /^[가-힣]{3,7}$/.test(words[0])) for (let n = 1; n < words[0].length; n++) out.push(words[0].slice(0, n) + "," + words[0].slice(n));
    if (words.length === 2 || words.length === 3) out.push(words.join(""));
    return { words, keywords: out };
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

  // 받아 온 매물 안에서 거르기. 옵션은 띄어 쓴 말이 모두 든 한 줄이 있어야 함
  function filter(list, f) {
    const tint = readColor(f.option), words = tint ? [] : f.option.toLowerCase().split(/\s+/).filter(Boolean);
    const sort = { price: i => i.auction_price_per_unit, total: i => i.auction_price_per_unit * i.item_count, end: i => +new Date(i.date_auction_expire) }[f.sort];
    return list.filter(i => (!f.name || i.item_name === f.name) && (!f.kind || i.auction_item_category === f.kind) && (f.max === null || i.auction_price_per_unit <= f.max)
      && (!tint || colorsOf(i).some(c => colorGap(c, tint) <= 60))
      && (!words.length || (i.item_option || []).some(o => { const t = squash(optionText(o)); return words.every(w => t.includes(w)); })))
      .sort((a, b) => sort(a) - sort(b));
  }

  return { call, used, exact, shared, market, equip, dye, readColor, hexOf, colorGap, colorsOf, GROUPS, groupOf, filter, optionValue, colorOf, spellings, squash, load, store, KEY, hasKey: () => !!load(KEY) };
})();
