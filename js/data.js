/*
  [게임 정보] 게임 수치는 전부 이 파일에만 적습니다.
  패치로 숫자가 바뀌면 여기만 고치면 화면과 계산에 같이 반영됩니다.
  확인한 날: 2026-12-24 (출처는 기능목록.md)
*/
window.DATA = {

  // ===== 매월 바뀌는 곳 (매월 첫 목요일 오전 7시) =====
  // tier6ValidUntil 이 지나면 화면에 "6티어 확인" 안내가 뜹니다.
  tier6ValidUntil: "2027-01-07T07:00:00+09:00",
  tier6: {
    karu:   { name: "흔들 의자",          ducat: 76950, limit: 3, stack: 3, weight: 35, mats: { "탈틴 농장 블랙베리 주스": 1, "탈틴 농장 꽃무늬 원피스": 1, "탈틴 농장 강력 접착제": 1 } },
    oasis:  { name: "붉은 모래 시계",     ducat: 106065, limit: 2, stack: 2, weight: 35, mats: { "탈틴 농장 강화 섬유": 1, "탈틴 농장 황혼의 류트": 1 } },
    calida: { name: "호박 보석 조각",     ducat: 123059, limit: 2, stack: 2, weight: 35, mats: { "월광 여울 이삭빵 박스": 1, "적철판": 1 } },
    pera:   { name: "붉은 물고기 조각상", ducat: 107391, limit: 2, stack: 2, weight: 35, mats: { "월광 여울 이삭빵 박스": 1, "산딸기 크림 소스 박스": 1 } }
  },

  // ===== 판매 골드: 두카트와 함께 받는 골드의 비율 =====
  // 6티어(생활 시즌 생산물 전용 교역물)는 두카트의 50%. 넥슨 공지 2026-11-12
  // 나머지는 두카트와 같음. 나무위키 마비노기/교역 (2026-12-06 수정본)
  goldRate: { normal: 1, season: 0.5 },
  // 짐을 고를 때만 쓰는 1두카트의 가치. 사용자가 넣지 않았을 때 씀 (라바뉴 교역 수익 계산기의 기본값)
  assumedRate: 2,

  // ===== 물물교역소 =====
  // tunnel: 가까운 마나터널
  // ducat: 판매 시세 참고값 (라바뉴 교역 재료 계산기, 2026-12-25). 목적지 시세를 입력하면 그 값을 씀
  // limit: 주간 교환 횟수, stack: 한 칸에 쌓이는 개수, weight: 1개 무게, mats: 1개 교환에 드는 재료
  posts: [
    { id: "pera", name: "페라", tunnel: "자르딘 해변", items: [
      { tier: 1, name: "화산 머드팩",          ducat: 3818, limit: 25, stack: 10, weight: 15, mats: { "동판": 2, "신비한 허브 가루": 3 } },
      { tier: 2, name: "마그마 스톤",          ducat: 6121, limit: 15, stack: 7,  weight: 15, mats: { "미스릴판": 2, "보릿가루": 3 } },
      { tier: 3, name: "익시온의 뿔",          ducat: 12345, limit: 10, stack: 7,  weight: 20, mats: { "마리오네트 500 포션": 3, "금판": 5 } },
      { tier: 4, name: "화산 도마뱀의 알",     ducat: 29588, limit: 8,  stack: 7,  weight: 25, mats: { "빤짝이 종이": 5, "최고급 옷감": 5, "생명력 500 포션": 2 } },
      { tier: 5, name: "라스파 흑표범의 가죽", ducat: 127728, limit: 3,  stack: 5,  weight: 30, mats: { "뮤턴트": 1, "조화의 코스모스 퍼퓸": 2, "특급 나무장작": 3 } }
    ] },
    { id: "calida", name: "칼리다", tunnel: "칼리다", items: [
      { tier: 1, name: "맥반석 계란",    ducat: 3818, limit: 25, stack: 10, weight: 15, mats: { "마나 500 포션": 1, "고급 나무장작": 2 } },
      { tier: 2, name: "칼리다 연어",    ducat: 6121, limit: 15, stack: 7,  weight: 15, mats: { "에너지 컨버터": 1, "정화된 토끼의 발": 1 } },
      { tier: 3, name: "온천 입욕제",    ducat: 12345, limit: 10, stack: 7,  weight: 20, mats: { "끈끈이 풀": 3, "최고급 바닐라 향초": 2 } },
      { tier: 4, name: "대형 캠핑 텐트", ducat: 29588, limit: 8,  stack: 7,  weight: 25, mats: { "인조 잔디": 1, "에메랄드 퓨즈": 1, "고급 가죽끈": 5 } },
      { tier: 5, name: "핑크 솔트",      ducat: 167728, limit: 3,  stack: 5,  weight: 30, mats: { "미스릴 대못": 3, "발리스타용 독 묻은 와이번 볼트": 3, "최고급 나무장작": 3 } }
    ] },
    { id: "oasis", name: "오아시스", tunnel: "오아시스", items: [
      { tier: 1, name: "고운 모래",            ducat: 3818, limit: 25, stack: 10, weight: 15, mats: { "스태미나 500 포션": 3, "매듭끈": 2 } },
      { tier: 2, name: "프리즌 고스트의 날개", ducat: 6121, limit: 15, stack: 7,  weight: 15, mats: { "쿠션용 솜": 1, "최고급 실크": 2 } },
      { tier: 3, name: "오아시스 그림",        ducat: 12345, limit: 10, stack: 7,  weight: 20, mats: { "최고급 가죽끈": 1, "질긴 실": 3 } },
      { tier: 4, name: "선인장 꽃",            ducat: 29588, limit: 8,  stack: 7,  weight: 25, mats: { "정령의 리큐르": 1, "은판": 2, "고급 옷감": 4 } },
      { tier: 5, name: "거대 송곳니 화석",     ducat: 127728, limit: 3,  stack: 5,  weight: 30, mats: { "펫 놀이세트": 1, "건초 더미": 3, "마력이 깃든 나무장작": 5 } }
    ] },
    { id: "karu", name: "카루 숲", tunnel: "카루 숲 남쪽", items: [
      { tier: 1, name: "우드 테이블",        ducat: 3818, limit: 25, stack: 10, weight: 15, mats: { "새우 조련 미끼": 4, "실리엔": 2 } },
      { tier: 2, name: "목공예품",           ducat: 6121, limit: 15, stack: 7,  weight: 15, mats: { "마법의 양피지": 1, "질긴 끈": 2 } },
      { tier: 3, name: "스톤 홀스 조각상",   ducat: 12345, limit: 10, stack: 7,  weight: 20, mats: { "힐웬 합금": 2, "밀가루": 5 } },
      { tier: 4, name: "카루 표고 버섯",     ducat: 29588, limit: 8,  stack: 7,  weight: 25, mats: { "스핀 기어": 1, "중급 나무장작": 5, "고급 실크": 4 } },
      { tier: 5, name: "조개 껍질 화석",     ducat: 127728, limit: 3,  stack: 5,  weight: 30, mats: { "에너지 증폭 장치": 2, "튼튼한 고리": 1, "마법의 깃털펜": 5 } }
    ] },
    { id: "scathach", name: "스카하", items: [
      { tier: 1, name: "크리스탈 블레이드", ducat: 19656, limit: 100, stack: 10, weight: 15, mats: { "길쭉한 수정": 1 } },
      { tier: 2, name: "정체불명의 물고기", ducat: 5795, limit: 100, stack: 20, weight: 5,  mats: { "심해어": 1 } },
      { tier: 3, name: "밤하늘 가죽",       ducat: 9273, limit: 100, stack: 30, weight: 4,  mats: { "반짝거리는 가죽": 1 } },
      { tier: 4, name: "강의 근원",         ducat: 7183, limit: 100, stack: 10, weight: 25, mats: { "끈적거리는 무거운 물": 1 } },
      { tier: 5, name: "현자의 결정",       ducat: 5527, limit: 100, stack: 15, weight: 10, mats: { "하얀색 수정": 1 } },
      { tier: 6, name: "심연의 별",         ducat: 2889, limit: 100, stack: 15, weight: 5,  mats: { "검은색 수정": 1 } },
      { tier: 7, name: "영혹의 줄기",       ducat: 4200, limit: 100, stack: 10, weight: 15, mats: { "단단한 목재": 1 } },
      { tier: 8, name: "바다의 눈물",       ducat: 1774, limit: 100, stack: 15, weight: 7,  mats: { "장식용 해산물": 1 } }
    ] }
  ],

  // ===== 제작법: 한 번 만드는 데 드는 재료. out: 한 번에 나오는 개수 (없으면 1개) =====
  // 2026-12-25 사용자의 엑셀, 게임 화면, 위즈니 제작 자료와 맞춤
  recipes: {
    "새우 조련 미끼": { skill: "요리", out: 10, mats: { "설탕": 1, "마늘": 1, "새우": 1 } },
    "실리엔": { skill: "매직 크래프트", mats: { "실리엔 결정": 5 } },
    "마법의 양피지": { skill: "필기구 크래프트", mats: { "부드러운 양피지": 1, "선라이트 허브": 10, "마나 허브": 10 } },
    "질긴 끈": { skill: "방직", mats: { "굵은 실뭉치": 5 } },
    "힐웬 합금": { skill: "힐웬 공학", mats: { "무른 힐웬 광석 조각": 15 } },
    "밀가루": { skill: "제분", mats: { "밀": 10 } },
    "스핀 기어": { skill: "힐웬 공학", mats: { "힐웬": 2, "육각 너트": 5, "육각 볼트": 5 } },
    "중급 나무장작": { skill: "목공", mats: { "나무장작": 3 } },
    "고급 실크": { skill: "방직", mats: { "가는 실뭉치": 5 } },
    "에너지 증폭 장치": { skill: "힐웬 공학", mats: { "에너지 컨버터": 3, "에메랄드 코어": 3 } },
    "튼튼한 고리": { skill: "방직", mats: { "어둠이 깃든 칼날 조각": 1, "매듭끈": 1 } },
    "마법의 깃털펜": { skill: "필기구 크래프트", mats: { "생기 있는 깃털": 1, "골드 허브": 10, "마나 허브": 10 } },
    "매듭끈": { skill: "방직", mats: { "가는 실뭉치": 1, "굵은 실뭉치": 1 } },
    "쿠션용 솜": { skill: "핸디크래프트", mats: { "가는 실뭉치": 5, "고급 양털": 20 } },
    "최고급 실크": { skill: "방직", mats: { "가는 실뭉치": 6 } },
    "최고급 가죽끈": { skill: "방직", mats: { "최고급 가죽": 1 } },
    "질긴 실": { skill: "방직", mats: { "가는 실뭉치": 5 } },
    "정령의 리큐르": { skill: "포션 조제", mats: { "고대 정령의 화석 조각": 1, "엘레멘탈 리무버": 2, "화이트 허브": 1 } },
    "은판": { skill: "제련", mats: { "은괴": 1 } },
    "고급 옷감": { skill: "방직", mats: { "굵은 실뭉치": 5 } },
    "펫 놀이세트": { skill: "핀즈 크래프트", mats: { "펫이 좋아하는 잡동사니": 1, "나무판": 1 } },
    "건초 더미": { skill: "핸디크래프트", mats: { "최고급 가죽끈": 1, "못쓰게 된 밀 이파리": 20 } },
    "마력이 깃든 나무장작": { skill: "매직 크래프트", mats: { "힐웬": 1, "실리엔": 1, "중급 나무장작": 1 } },
    "고급 나무장작": { skill: "목공", mats: { "중급 나무장작": 3 } },
    "에너지 컨버터": { skill: "힐웬 공학", mats: { "힐웬": 1, "실리엔": 1 } },
    "정화된 토끼의 발": { skill: "매직 크래프트", mats: { "돌연변이 토끼의 발": 1, "실리엔": 1 } },
    "끈끈이 풀": { skill: "매직 크래프트", mats: { "실리엔": 1, "돌연변이 식물의 점액질": 1 } },
    "최고급 바닐라 향초": { skill: "핸디크래프트", mats: { "정제된 촉매제": 1, "고급 바닐라 향초": 1 } },
    "인조 잔디": { skill: "핸디크래프트", mats: { "꽃뭉치": 5, "싱싱한 풀": 20 } },
    "에메랄드 퓨즈": { skill: "힐웬 공학", mats: { "에메랄드 코어": 1 } },
    "고급 가죽끈": { skill: "방직", mats: { "고급 가죽": 1 } },
    "미스릴 대못": { skill: "제련", mats: { "미스릴괴": 20 } },
    "발리스타용 독 묻은 와이번 볼트": { skill: "핸디크래프트", out: 3, mats: { "나무장작": 1, "와이번의 발톱": 1, "포이즌 포션": 1 } },
    "최고급 나무장작": { skill: "목공", mats: { "고급 나무장작": 3 } },
    "동판": { skill: "제련", mats: { "동괴": 1 } },
    "신비한 허브 가루": { skill: "매직 크래프트", mats: { "블러디 허브": 1, "마나 허브": 1, "포이즌 허브": 1 } },
    "미스릴판": { skill: "제련", mats: { "미스릴괴": 1 } },
    "보릿가루": { skill: "제분", mats: { "보리": 10 } },
    "생명력 500 포션": { skill: "포션 조제", mats: { "생명력 300 포션": 1, "네잎 클로버": 1, "물이 든 병": 1 } },
    "마나 500 포션": { skill: "포션 조제", mats: { "마나 300 포션": 1, "네잎 클로버": 1, "물이 든 병": 1 } },
    "스태미나 500 포션": { skill: "포션 조제", mats: { "스태미나 300 포션": 1, "네잎 클로버": 1, "물이 든 병": 1 } },
    "빤짝이 종이": { skill: "합성", out: 10, mats: { "종이": 10, "작은 녹색 구슬": 1, "작은 파란 구슬": 1, "작은 빨간 구슬": 1, "작은 은색 구슬": 1 } },
    "마리오네트 500 포션": { skill: "포션 조제", mats: { "주석광석 조각": 1, "니켈광석 조각": 1, "아연광석 조각": 1, "골드 허브": 1, "베이스 포션": 1 } },
    "금판": { skill: "제련", mats: { "금괴": 1 } },
    "최고급 옷감": { skill: "방직", mats: { "굵은 실뭉치": 6 } },
    "뮤턴트": { skill: "매직 크래프트", mats: { "돌연변이 토끼의 발": 10, "돌연변이 식물의 점액질": 5, "사스콰치의 심장": 3 } },
    "조화의 코스모스 퍼퓸": { skill: "핀즈 크래프트", mats: { "코스모스 추출액": 1, "마법가루": 10, "베이스 허브": 10, "빈 병": 1 } },
    "특급 나무장작": { skill: "목공", mats: { "순도 높은 강화제": 1, "최고급 나무장작": 1 } },
    "월광 여울 이삭빵 박스": { skill: "핸디크래프트", mats: { "여울 이삭": 20, "월광 당근": 30, "종이": 20 } },
    "산딸기 크림 소스 박스": { skill: "핸디크래프트", mats: { "브리움 우유": 5, "산딸기": 40, "종이": 20 } },
    "적철판": { skill: "제련", mats: { "적철괴": 10 } }
  },

  // 직접 만들거나 모으는 6티어 재료. 따로 고르지 않으면 0골드로 봄 (2026-12-25 사용자 확인: 주로 제작)
  // 매월 6티어가 바뀌면 함께 고침. 탈틴 농장 아이템은 이름만으로 알아봄
  selfMade: ["여울 이삭", "월광 당근", "브리움 우유", "산딸기", "적철괴"],

  // 상점에서도 파는 재료
  shop: ["새우", "마늘", "설탕", "빈 병", "생기 있는 깃털", "코스모스 추출액", "펫이 좋아하는 잡동사니"],

  // ===== 목적지 =====
  towns: ["티르 코네일", "던바튼", "반호르", "이멘 마하", "탈틴", "타라", "카브", "벨바스트", "켈라", "필리아", "코르", "발레스"],

  // ===== 운송수단 (partner: false = 교역 파트너와 같이 못 씀) =====
  transports: [
    { id: "alpaca",   name: "알파카 마차",      slots: 10, weight: 1100, partner: false },
    { id: "loopy",    name: "루피 알파카 마차", slots: 10, weight: 1200, partner: false },
    { id: "wagon",    name: "마차",             slots: 8,  weight: 900,  partner: true },
    { id: "elephant", name: "코끼리",           slots: 7,  weight: 1700, partner: true },
    { id: "sled",     name: "개썰매",           slots: 11, weight: 700,  partner: true },
    { id: "camel",    name: "낙타",             slots: 7,  weight: 1400, partner: true },
    { id: "boat",     name: "부유선",           slots: 8,  weight: 1200, partner: true },
    { id: "cart",     name: "손수레",           slots: 6,  weight: 800,  partner: true },
    { id: "pack",     name: "등짐",             slots: 4,  weight: 400,  partner: true }
  ],
  partners: [
    { id: "none",    name: "없음",        slots: 0, weight: 0 },
    { id: "partner", name: "교역 파트너", slots: 1, weight: 100 },
    { id: "william", name: "윌리엄",      slots: 1, weight: 200 }
  ],
  loadBonuses: [
    { id: "grandmaster", name: "그랜드마스터 상인", slots: 1, weight: 100 },
    { id: "cover",       name: "교역 확장 덮개",    slots: 1, weight: 100 }
  ],

  // ===== 판매 보너스 =====
  masteryRanks: ["없음", "F", "E", "D", "C", "B", "A", "9", "8", "7", "6", "5", "4", "3", "2", "1"], // 순서가 곧 % (1랭크 = 15%)
  // item: 경매장에서 파는 이름. pct: 물물교환 판매액 증가, instant: 바로 받는 시즌 두카트 (null = 확인 못 함)
  guarantees: [
    { id: "none",   name: "사용 안 함",           pct: 0,   instant: 0 },
    { id: "ogre",   name: "오거의 보증서", item: "오거의 보증서(거래 가능)",        pct: 15,  instant: 300 },
    { id: "goblin", name: "고블린의 보증서", item: "고블린의 보증서(거래 가능)",      pct: 20,  instant: 400 },
    { id: "imp",    name: "임프의 보증서", item: "임프의 보증서(거래 가능)",        pct: 25,  instant: 500 },
    { id: "ogre2",  name: "오거의 고급 보증서", item: "오거의 고급 보증서(거래 가능)",   pct: 45,  instant: 900 },
    { id: "goblin2",name: "고블린의 고급 보증서", item: "고블린의 고급 보증서(거래 가능)", pct: 60,  instant: 1200 },
    { id: "imp2",   name: "임프의 고급 보증서", item: "임프의 고급 보증서(거래 가능)",   pct: 75,  instant: 1500 },
    { id: "imp3",   name: "임프의 특별한 보증서", item: "임프의 특별한 보증서 (거래 1회 가능)", pct: 150, instant: null }
  ],

  // ===== 이동 속도 (차익은 그대로, 걸리는 시간만 줄어듦) =====
  robeSpeed: 20, // 알파카 로브. 교역 의상 세공과는 겹치지 않아 큰 쪽만 적용
  speedBuffs: [
    { id: "potion", name: "교역 이동 속도 증가 포션", pct: 10 },
    { id: "shoes",  name: "에린 상단 프리미엄 슈즈",  pct: 10 },
    { id: "ship",   name: "교역용 부유선 (1시간)",    pct: 20 }
  ]
};
