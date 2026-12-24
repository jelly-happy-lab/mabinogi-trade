/*
  [재료 그림] 알파카와 같은 그림체로 직접 그린 재료 아이콘입니다. 게임 아이콘을 복사하지 않습니다.
  ICONS.of(이름) 이 그림을 돌려주고, 아직 없는 재료는 빈 글자를 돌려줍니다.
  모양 하나를 색만 바꿔 여러 재료에 씁니다.
*/
window.ICONS = (function () {
  const svg = body => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
  const log = (x, y, a, b, c) => `<g transform="translate(${x} ${y})"><rect width="25" height="11.500" rx="5.700" fill="${a}"/><path d="M5 3.600h9M8 8h8" stroke="${b}" stroke-width="1.500" stroke-linecap="round"/><circle cx="20.500" cy="5.700" r="5.700" fill="${c}"/><circle cx="20.500" cy="5.700" r="2.700" fill="none" stroke="${b}" stroke-width="1.400"/></g>`;

  const draw = {
    // 나무장작: 두 개를 깔고 하나를 얹음
    wood: ([a, b, c]) => svg(log(13, 24, a, b, c) + log(1.500, 24, a, b, c) + log(7.500, 13.500, a, b, c) + `<path d="M12 14c-1-5 2-7 6-7 0 4-2 7-6 7z" fill="#8fbf8a"/>`),
    // 옷감: 돌돌 만 천과 늘어진 끝자락
    cloth: ([a, b, c]) => svg(`<path d="M9 14h20v15c0 3-3 2-5 4s-4 0-6-1-4 2-6 0-3-2-3-4z" fill="${a}"/><path d="M14 18v11M20 18v13M25 18v11" stroke="${b}" stroke-width="1.500" stroke-linecap="round" opacity=".7"/><rect x="6" y="7" width="28" height="11" rx="5.500" fill="${b}"/><path d="M11 10.500h13" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".6"/><circle cx="29.500" cy="12.500" r="5.500" fill="${c}"/><path d="M29.500 12.500m-2.600 0a2.600 2.600 0 1 1 2.600 2.600" fill="none" stroke="${b}" stroke-width="1.500" stroke-linecap="round"/>`),
    // 가죽끈: 둥글게 감은 끈과 바느질 자국
    strap: ([a, b, c]) => svg(`<circle cx="18" cy="19" r="11" fill="none" stroke="${a}" stroke-width="7"/><circle cx="18" cy="19" r="11" fill="none" stroke="${c}" stroke-width="1.300" stroke-dasharray="2.600 2.800"/><path d="M18 29.500c6 0 9 1 15 4" fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round"/><path d="M20 29.700c5 0 8 1 12 3" fill="none" stroke="${c}" stroke-width="1.300" stroke-dasharray="2.600 2.800"/><circle cx="33" cy="33.500" r="1.300" fill="${c}"/>`),
    // 포션: 둥근 병과 코르크
    potion: ([a, b]) => svg(`<rect x="15.500" y="4" width="9" height="6.500" rx="2" fill="#c08e6b"/><path d="M16 10h8v5.500c6 2 9.500 6 9.500 11 0 6-5 9.500-13.500 9.500S6.500 32.500 6.500 26.500c0-5 3.500-9 9.500-11z" fill="#f3ecfa"/><path d="M8.500 24.500c4-2 7 1.500 11.500 0s7-1.500 11.500 0c.8 6-4 9.500-11.500 9.500S7.700 30.500 8.500 24.500z" fill="${a}"/><circle cx="16" cy="28.500" r="1.500" fill="${b}"/><circle cx="23.500" cy="30" r="1.100" fill="${b}"/><path d="M12 20.500c1-1.500 2.300-2.300 4-3" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><rect x="14" y="9" width="12" height="3.600" rx="1.800" fill="#dccdea"/>`),
    // 금속판: 겹쳐 쌓은 판
    plate: ([a, b, c]) => svg(`<path d="M5 26l14-6.500L35 25l-14 7.500z" fill="${a}" opacity=".8"/><path d="M5 26v3l16 7v-3.500zM35 25v3l-14 8v-3.500z" fill="${b}"/><path d="M5 16.500L19 10l16 5.500L21 23z" fill="${a}"/><path d="M5 16.500V20l16 7v-4z" fill="${b}"/><path d="M35 15.500V19l-14 8v-4z" fill="${b}" opacity=".75"/><path d="M11 16.200l8.500-3.800M16 18.200l5-2.300" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`),
    // 가루: 작은 그릇에 소복하게
    powder: ([a, b, c]) => svg(`<path d="M8 22c2-8 7-13 12-13s10 5 12 13z" fill="${a}"/><circle cx="16" cy="17" r="1.200" fill="${b}"/><circle cx="22" cy="14.500" r="1.200" fill="${b}"/><circle cx="24.500" cy="19" r="1.200" fill="${b}"/><path d="M4.500 21h31c0 8-6 13-15.500 13S4.500 29 4.500 21z" fill="#b98468"/><path d="M4.500 21h31c0 1.700-.3 3.200-.8 4.500H5.300c-.5-1.300-.8-2.800-.8-4.500z" fill="#d7a888"/>${c ? `<path d="M26 11c1-5 5-6.500 9-6 0 4.500-3 8-9 6z" fill="${c}"/><path d="M26 11l5-3.500" stroke="#fff" stroke-width="1" opacity=".6"/>` : ""}`)
  };

  // [이름, 모양, 색]. 위에서부터 먼저 맞는 것을 씀
  const list = [
    [/^마력이 깃든 나무장작$/, "wood", ["#8d74b8", "#6b549a", "#d9c8f2"]],
    [/나무장작$/, "wood", ["#b27a56", "#8c5b3f", "#f0cba4"]],
    [/실크$/, "cloth", ["#f7c6d6", "#e693b0", "#fbe3ea"]],
    [/옷감$/, "cloth", ["#c9d9f2", "#8facd9", "#e8effa"]],
    [/가죽끈$/, "strap", ["#b97a55", "#a0653f", "#f4d6b8"]],
    [/^생명력.*포션$/, "potion", ["#ee7f86", "#fbd0d2"]],
    [/^마나.*포션$/, "potion", ["#6f9be0", "#d2e2fa"]],
    [/^스태미나.*포션$/, "potion", ["#f0bf4f", "#fdeec4"]],
    [/^포이즌.*포션$/, "potion", ["#8cbf6a", "#dff0cf"]],
    [/포션$/, "potion", ["#a98bd6", "#e6daf7"]],
    [/^동판$/, "plate", ["#e3a07c", "#bd7552", "#f9d9c4"]],
    [/^은판$/, "plate", ["#dfe3ec", "#a9b1c4", "#ffffff"]],
    [/^금판$/, "plate", ["#f6d06b", "#d2a035", "#fff1c2"]],
    [/^미스릴판$/, "plate", ["#a9cfe6", "#6d9dbd", "#e6f4fb"]],
    [/^적철판$/, "plate", ["#d97c72", "#a94f4a", "#f7cdc7"]],
    [/허브 가루$/, "powder", ["#9cc48b", "#d6ebc9", "#7fae72"]],
    [/^마법가루$/, "powder", ["#b9a2e2", "#efe6fb", ""]],
    [/가루$/, "powder", ["#fbf3e2", "#e6d5b4", ""]]
  ];
  function of(name) {
    const hit = list.find(x => x[0].test(name));
    return hit ? draw[hit[1]](hit[2]) : "";
  }
  return { of };
})();
