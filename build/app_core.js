/* ================= КОВЧЕГ — ядро ================= */
var CFG = { HEX: 2.0, W: 16, H: 12, ARK_R: 3, ARK_R2: 6, MOVE_FUEL: 2, LAUNCH_FUEL: 20 };

var PLANETS = [
  { id: 'terra', name: 'ТЕРРА-НОВА', icon: '🌍', atm: 'Дышимая', grav: '1.0g', temp: '+18°C', breath: true,
    desc: 'Мягкий климат, но топлива мало.',
    mod: { food: 1.15, matter: 1.0, fuel: 0.8, sci: 1.0, move: 1.0, hp: 1.0 },
    w: { forest: 0.26, hills: 0.13, water: 0.12, desert: 0.05, ice: 0, lava: 0, mountain: 0.05 },
    pal: { plain: [0x8fd44a, 0x6aa838], forest: [0x3f9c32, 0x2a6f24], hills: [0xb8934a, 0x8a6a30],
           mountain: [0xa8a8b8, 0x7a7a8a], water: [0x3fcfe8, 0x1a9ac4], desert: [0xe6bb66, 0xbc9450],
           ice: [0xeaf8ff, 0xb8dcec], lava: [0xff8a3a, 0xc24a1e] },
    hazards: ['bloom', 'storm', 'meteor'] },
  { id: 'krios', name: 'КРИОС', icon: '❄️', atm: 'Разряжённая', grav: '0.8g', temp: '−62°C', breath: false,
    desc: 'Еды мало, но топливо бьёт из-под корки.',
    mod: { food: 0.6, matter: 1.0, fuel: 1.7, sci: 1.0, move: 0.85, hp: 0.95 },
    w: { forest: 0.10, hills: 0.18, water: 0.06, desert: 0, ice: 0.20, lava: 0, mountain: 0.08 },
    pal: { plain: [0xeef8ff, 0xc0dcec], forest: [0x74c0b4, 0x448a84], hills: [0xcadce8, 0x9ab2c2],
           mountain: [0xe8f2fa, 0xb2c8d8], water: [0x52ccf2, 0x1e86be], desert: [0xeef8ff, 0xc0dcec],
           ice: [0xf6fdff, 0xcee8f4], lava: [0xff8a3a, 0xc24a1e] },
    hazards: ['blizzard', 'frost', 'meteor'] },
  { id: 'hefest', name: 'ГЕФЕСТ', icon: '🌋', atm: 'Серная', grav: '1.3g', temp: '+140°C', breath: false,
    desc: 'Материя богатая, но лава и пепел.',
    mod: { food: 0.55, matter: 1.5, fuel: 1.2, sci: 0.9, move: 0.9, hp: 0.9 },
    w: { forest: 0.05, hills: 0.20, water: 0.02, desert: 0.10, ice: 0, lava: 0.12, mountain: 0.10 },
    pal: { plain: [0xdca868, 0xb08040], forest: [0x84a04a, 0x546e2a], hills: [0xbc8a52, 0x8a6030],
           mountain: [0x9a7a6a, 0x66503f], water: [0xff7a3a, 0xc24a1e], desert: [0xf4c878, 0xcc9c48],
           ice: [0xeaf8ff, 0xb8dcec], lava: [0xff6a2a, 0xb82a10] },
    hazards: ['eruption', 'quake', 'meteor'] },
  { id: 'gnil', name: 'ГНИЛЬ', icon: '☣️', atm: 'Токсичная', grav: '0.9g', temp: '+31°C', breath: false,
    desc: 'Ядовитые джунгли. Наука и биомасса, но воздух убивает.',
    mod: { food: 1.25, matter: 0.9, fuel: 0.9, sci: 1.45, move: 0.9, hp: 0.88 },
    w: { forest: 0.36, hills: 0.08, water: 0.08, desert: 0, ice: 0, lava: 0, mountain: 0.03 },
    pal: { plain: [0x96d05c, 0x6aa83c], forest: [0x4ea44e, 0x2e7434], hills: [0xa8a86a, 0x787846],
           mountain: [0x9a9aa4, 0x6a6a74], water: [0x4eccb0, 0x248e78], desert: [0xb0b070, 0x80804a],
           ice: [0xeaf8ff, 0xb8dcec], lava: [0xff8a3a, 0xc24a1e] },
    hazards: ['spores', 'bloom', 'storm'] }
];

var BIOME = {
  plain:    { name: 'Равнина', icon: '🟩', y: { food: 0.5, energy: 0.5 }, move: 1, h: 0.78 },
  forest:   { name: 'Лес',     icon: '🌲', y: { food: 0.5, matter: 0.75 }, move: 1.5, h: 0.92 },
  hills:    { name: 'Холмы',   icon: '⛰',  y: { matter: 2.5 }, move: 2, h: 1.3 },
  mountain: { name: 'Горы',    icon: '🏔', y: { matter: 1, sci: 0.5 }, move: 99, h: 2.1 },
  water:    { name: 'Вода',    icon: '🌊', y: { food: 0.5 }, move: 99, h: 0.3 },
  desert:   { name: 'Пустыня', icon: '🏜', y: { energy: 1, fuel: 0.5 }, move: 1.5, h: 0.7 },
  ice:      { name: 'Лёд',     icon: '🧊', y: { fuel: 1 }, move: 2, h: 0.82 },
  lava:     { name: 'Лава',    icon: '🔥', y: { matter: 2.5 }, move: 2, h: 1.0 }
};

var BUILD = {
  gen:     { name: 'Генератор',   icon: '⚡', cost: { matter: 40, energy: 18 }, y: { energy: 4 }, desc: '+4 энергии' },
  smelt:   { name: 'Плавильня',   icon: '⬢', cost: { matter: 45 }, y: { matter: 4 }, desc: '+4 материи' },
  hydro:   { name: 'Гидропоника', icon: '🌿', cost: { matter: 32, energy: 14 }, y: { food: 4 }, desc: '+4 биомассы' },
  lab:     { name: 'Лаборатория', icon: '🔬', cost: { matter: 45, energy: 26 }, y: { sci: 3 }, desc: '+3 науки' },
  emb:     { name: 'Посольство',  icon: '🕊', cost: { matter: 36, energy: 18 }, y: { infl: 2 }, desc: '+2 влияния' },
  wall:    { name: 'Стена',       icon: '🛡', cost: { matter: 55 }, hp: 80, desc: '+80 прочности города' },
  barrack: { name: 'Казармы',     icon: '⚔️', cost: { matter: 45, energy: 18 }, army: 2, desc: '+2 лимита армии' },
  drill:   { name: 'Буровая',     icon: '⛽', cost: { matter: 50, energy: 20 }, y: { fuel: 3 }, req: ['desert', 'ice'], ep: 2, desc: '+3 ⛽ · нужна пустыня или лёд' },
  farm:    { name: 'Ферма',       icon: '🌾', cost: { matter: 30, energy: 10 }, y: { food: 5 }, req: ['plain'], ep: 1, desc: '+5 🌿 · нужна равнина' },
  lumber:  { name: 'Лесопилка',   icon: '🪓', cost: { matter: 38 }, y: { matter: 5 }, req: ['forest'], ep: 1, desc: '+5 ⬢ · нужен лес' },
  mine:    { name: 'Шахта',       icon: '⛏', cost: { matter: 55, energy: 12 }, y: { matter: 4, sci: 1 }, req: ['hills', 'mountain'], ep: 2, desc: '+4 ⬢ +1 🔬 · нужны холмы/горы' },
  geoth:   { name: 'Геотермы',    icon: '♨️', cost: { matter: 60, energy: 25 }, y: { energy: 8 }, req: ['lava'], ep: 2, desc: '+8 ⚡ · нужна лава' },
  monum:   { name: 'Монумент',    icon: '🗿', cost: { matter: 60, energy: 32 }, legacy: 0.5, desc: '+50% наследия при уходе' },
  med:     { name: 'Медблок',     icon: '💠', cost: { matter: 36, energy: 26 }, growth: 0.3, desc: '+30% рост населения' },
  dome:    { name: 'Купол',       icon: '⛺', cost: { matter: 42, energy: 22 }, dome: true, desc: 'Снимает штраф чужой атмосферы' }
};
var BUILD_KEYS = ['gen', 'smelt', 'hydro', 'farm', 'lumber', 'lab', 'emb', 'mine', 'drill', 'geoth', 'wall', 'barrack', 'monum', 'med', 'dome'];

var EPOCHS = [
  { name: 'ВЫЖИВАНИЕ', hint: 'Любой ценой закрепиться' },
  { name: 'ЭКСПАНСИЯ', hint: 'Фермы и лесопилки' },
  { name: 'ИНДУСТРИЯ', hint: 'Шахты, буровые, геотермы' },
  { name: 'СИМБИОЗ', hint: 'Монументы и медблоки' }
];
function epochIdx() {
  if (!G || !G.cities) return 0;
  var n = G.cities.filter(function (c) { return c.owner === 'me' && !c.ark; }).length;
  if (n >= 7) return 3;
  if (n >= 5) return 2;
  if (n >= 3) return 1;
  return 0;
}

var TERRAFORM = {
  forest: { to: 'plain',  name: 'Вырубка',      icon: '🪚', cost: { matter: 18 }, desc: 'лес → равнина' },
  hills:  { to: 'plain',  name: 'Выравнивание', icon: '🚜', cost: { matter: 26 }, desc: 'холмы → равнина' },
  desert: { to: 'plain',  name: 'Орошение',     icon: '💧', cost: { energy: 28 }, desc: 'пустыня → равнина' },
  ice:    { to: 'plain',  name: 'Таяние',       icon: '🔥', cost: { energy: 32 }, desc: 'лёд → равнина' },
  lava:   { to: 'desert', name: 'Остывание',    icon: '❄️', cost: { matter: 30 }, desc: 'лава → пустыня' },
  plain:  { to: 'forest', name: 'Лесоразведение', icon: '🌱', cost: { matter: 22, energy: 10 }, desc: 'равнина → лес' }
};

var IMP = {
  lumber: { name: 'Лесопилка', icon: '🪓', terr: ['forest'], cost: { matter: 24 }, y: { matter: 2 }, desc: '+2 ⬢' },
  mine:   { name: 'Шахта',     icon: '⛏', terr: ['hills', 'mountain'], cost: { matter: 30 }, y: { matter: 2 }, desc: '+2 ⬢' },
  well:   { name: 'Буровая',   icon: '🛢', terr: ['desert', 'ice'], cost: { matter: 30, energy: 12 }, y: { fuel: 2 }, desc: '+2 ⛽' },
  farm:   { name: 'Ферма',     icon: '🌾', terr: ['plain'], cost: { matter: 20 }, y: { food: 2 }, desc: '+2 🌿' },
  solar:  { name: 'Солнечная', icon: '☀️', terr: ['plain', 'desert'], cost: { matter: 26 }, y: { energy: 2 }, desc: '+2 ⚡' }
};

var UNITS = {
  colonist: { name: 'Колонист', icon: '👷', hp: 60, atk: 5, armor: 0, range: 1, move: 2, cost: { energy: 35, matter: 20 }, up: 1, build: true },
  engineer: { name: 'Инженер',  icon: '🔧', hp: 70, atk: 5, armor: 1, range: 1, move: 2, cost: { energy: 25, matter: 10 }, up: 1, improve: true },
  scout:    { name: 'Разведчик', icon: '🧭', hp: 80, atk: 12, armor: 1, range: 1, move: 4, cost: { energy: 30 }, up: 1, sight: 2 },
  inf:      { name: 'Пехотинец', icon: '⚔️', hp: 100, atk: 20, armor: 3, range: 1, move: 2, cost: { energy: 45, matter: 25 }, up: 2 },
  sniper:   { name: 'Снайпер',  icon: '🎯', hp: 70, atk: 32, armor: 1, range: 2, move: 2, cost: { energy: 60, matter: 30 }, up: 2 }
};
var UNIT_KEYS = ['colonist', 'engineer', 'scout', 'inf', 'sniper'];

var TECHS = {
  colony:    { name: 'Колонизация',  icon: '🏙', cost: 12, req: [], desc: 'Открывает города (5 слотов)' },
  logistics: { name: 'Логистика',    icon: '🥾', cost: 16, req: ['colony'], desc: '+1 ход всем юнитам' },
  geo:       { name: 'Геология',     icon: '⛏', cost: 24, req: ['logistics'], desc: '+50% материи' },
  weapons:   { name: 'Оружие',       icon: '🔫', cost: 12, req: [], desc: '+25% атаки' },
  armor:     { name: 'Броня',        icon: '🛡', cost: 18, req: ['weapons'], desc: '+3 брони' },
  siege:     { name: 'Осадное дело', icon: '💥', cost: 28, req: ['armor'], desc: '+50% урона по городам' },
  labs:      { name: 'Научный метод', icon: '🔬', cost: 14, req: [], desc: '+50% науки' },
  symbio:    { name: 'Симбиоз',      icon: '🌱', cost: 20, req: ['labs'], desc: '+20 доверия аборигенов' },
  terraform: { name: 'Терраформ',    icon: '🌡', cost: 34, req: ['symbio', 'geo'], desc: '+30% еды, быстрый рост' }
};
var TECH_KEYS = ['colony', 'logistics', 'geo', 'weapons', 'armor', 'siege', 'labs', 'symbio', 'terraform'];

var EDICTS = [
  { id: 'mine',  name: 'Недра помнят',    icon: '⛏', desc: '+20% материи во всех городах', mod: { matter: 1.2 } },
  { id: 'fuel',  name: 'Буровая школа',   icon: '⛽', desc: '+1 топлива в ход', add: { fuel: 1 } },
  { id: 'green', name: 'Зелёный завет',   icon: '🌿', desc: '+20% биомассы', mod: { food: 1.2 } },
  { id: 'fast',  name: 'Сытые годы',      icon: '💠', desc: '−25% еды на рост', mod: { growth: 0.75 } },
  { id: 'army',  name: 'Гарнизонная честь', icon: '⚔️', desc: '−1 содержание за юнита', mod: { upkeep: -1 } },
  { id: 'sci',   name: 'Архив',           icon: '🔬', desc: '+1 науки за каждый оставленный город', per: 1 },
  { id: 'trade', name: 'Караванные пути', icon: '🕊', desc: '+1 влияния за каждую автономию', per: 1 },
  { id: 'hp',    name: 'Каменная воля',   icon: '🛡', desc: '+15 HP всем юнитам', add: { hp: 15 } },
  { id: 'gold',  name: 'Золотая жила',    icon: '💰', desc: '+2 энергии в ход', add: { energy: 2 } }
];

var NAMES = ['Новый Рассвет', 'Форт-7', 'Тихий Брод', 'Кремень', 'Заря', 'Соляной Мыс', 'Вершина',
  'Северный Вал', 'Рубеж', 'Оазис', 'Гранит', 'Причал', 'Зелёный Дол', 'Остриё', 'Станция-9'];

var HAZARDS = {
  storm:    { name: 'Шторм',       icon: '🌪', desc: 'Буря накрыла регион: видимость падает' },
  bloom:    { name: 'Цветение',    icon: '🌱', desc: 'Лес разросся на равнинах' },
  drought:  { name: 'Засуха',      icon: '☀️', desc: 'Равнины превратились в пустыню' },
  eruption: { name: 'Извержение',  icon: '🌋', desc: 'Холмы стали лавой' },
  quake:    { name: 'Землетрясение', icon: '💥', desc: 'Города повреждены' },
  meteor:   { name: 'Метеорит',    icon: '☄️', desc: 'Упал метеорит: топливо и материя' },
  frost:    { name: 'Заморозки',   icon: '❄️', desc: 'Вода замёрзла — проход открыт' },
  blizzard: { name: 'Буран',       icon: '🌨', desc: 'Снег замедлил движение' },
  spores:   { name: 'Споры',       icon: '☣️', desc: 'Токсичные споры ранили юнитов' }
};

function $(id) { return document.getElementById(id); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function ri(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmt(n) { n = Math.round(n); return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n); }
function hexKey(q, r) { return q + ',' + r; }
var NB = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
function hexDist(a, b) { var dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
function hexToWorld(q, r) { return { x: CFG.HEX * 1.5 * q, z: CFG.HEX * Math.sqrt(3) * (r + q / 2) }; }

/* ---------- шум ---------- */
function hash2(x, y, s) {
  var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function vnoise(x, y, s) {
  var xi = Math.floor(x), yi = Math.floor(y);
  var xf = x - xi, yf = y - yi;
  var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  var a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s);
  var c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/* ---------- генерация планеты ---------- */
function generateMap(planet, seed) {
  var W = CFG.W, H = CFG.H;
  var tiles = [], map = {};
  var s = seed || Math.random() * 100;
  var pw = planet.w;
  for (var col = 0; col < W; col++) {
    for (var row = 0; row < H; row++) {
      var q = col, r = row - Math.floor(col / 2);
      var t = {
        q: q, r: r, terr: 'plain', v: hash2(col, row, s + 7),
        hh: vnoise(col * 0.2, row * 0.2, s),
        mm: vnoise(col * 0.15 + 40, row * 0.15 + 40, s)
      };
      tiles.push(t); map[hexKey(q, r)] = t;
    }
  }
  var n = tiles.length;
  var want = {
    water: Math.round(n * (pw.water || 0)),
    mountain: Math.round(n * (pw.mountain || 0)),
    hills: Math.round(n * (pw.hills || 0)),
    lava: Math.round(n * (pw.lava || 0)),
    ice: Math.round(n * (pw.ice || 0)),
    forest: Math.round(n * (pw.forest || 0)),
    desert: Math.round(n * (pw.desert || 0))
  };
  var byH = tiles.slice().sort(function (a, b) { return a.hh - b.hh; });
  var used = {};
  function take(arr, cnt, terr) {
    var c = 0;
    for (var i = 0; i < arr.length && c < cnt; i++) {
      var t = arr[i];
      if (used[hexKey(t.q, t.r)]) continue;
      used[hexKey(t.q, t.r)] = 1; t.terr = terr; c++;
    }
  }
  take(byH, want.water, 'water');
  take(byH.slice().reverse(), want.mountain, 'mountain');
  take(byH.slice().reverse(), want.hills, 'hills');
  take(byH.slice().reverse(), want.lava, 'lava');
  var rest = tiles.filter(function (t) { return !used[hexKey(t.q, t.r)]; });
  var byM = rest.slice().sort(function (a, b) { return a.mm - b.mm; });
  take(byM, want.ice, 'ice');
  take(byM.slice().reverse(), want.forest, 'forest');
  take(byM, want.desert, 'desert');

  function scoreTile(t) {
    if (t.terr === 'water' || t.terr === 'mountain') return -99;
    var sc = 0;
    for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) {
      if (Math.abs(i + j) > 2) continue;
      var nn = map[hexKey(t.q + i, t.r + j)];
      if (!nn) continue;
      if (nn.terr === 'water') continue;
      if (nn.terr === 'mountain') { sc -= 1; continue; }
      sc += (nn.terr === 'plain') ? 2 : (nn.terr === 'forest' ? 1.5 : 1);
    }
    if (t.terr === 'plain') sc += 3;
    return sc;
  }
  var bestS = null, bestV = -1e9, bestR = null, bestRV = -1e9;
  tiles.forEach(function (t) {
    if (t.q < W * 0.34) { var v = scoreTile(t); if (v > bestV) { bestV = v; bestS = t; } }
    if (t.q > W * 0.66) { var v2 = scoreTile(t); if (v2 > bestRV) { bestRV = v2; bestR = t; } }
  });
  var startQ = bestS ? bestS.q : 2, startR = bestS ? bestS.r : H - 3;
  var rivalQ = bestR ? bestR.q : W - 2, rivalR = bestR ? bestR.r : 1 - Math.floor((W - 2) / 2);
  function clearAround(q, r) {
    var t = map[hexKey(q, r)];
    if (t) t.terr = 'plain';
    NB.forEach(function (d) {
      var n = map[hexKey(q + d[0], r + d[1])];
      if (n && (n.terr === 'water' || n.terr === 'lava' || n.terr === 'mountain')) n.terr = 'plain';
    });
  }
  clearAround(startQ, startR);
  clearAround(rivalQ, rivalR);
  return {
    tiles: tiles, map: map, W: W, H: H,
    start: { q: startQ, r: startR },
    rivalStart: { q: rivalQ, r: rivalR },
    seed: s
  };
}

/* ---------- состояние ---------- */
var G = null;
var renderer, scene, camera, raycaster = null, clock = 0, lastT = 0;
var camTarget = new THREE.Vector3(0, 0, 0);
var camZoom = 1, camBase = 14;
var camYaw = Math.PI / 4, camHeight = 58, camRad = 48;
function applyCamera() {
  if (!camera) return;
  camera.position.set(
    camTarget.x + Math.cos(camYaw) * camRad,
    camHeight,
    camTarget.z + Math.sin(camYaw) * camRad
  );
  camera.lookAt(camTarget);
}
function rotateCam(dir) {
  camYaw += dir * Math.PI / 4;
  applyCamera();
}
var tileMeshes = [], tileGroup = null, decorGroup = null, cityGroup = null, unitGroup = null, impGroup = null, lifeGroup = null;
var fogDark = null, fogDim = null, waterMats = [], labelEls = {};
var MAT = {};

function planet() { return PLANETS[G.planetIdx]; }
function planetMod() { return planet().mod; }

function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x9fd8ec, 260, 460);

  camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 700);
  camera.position.set(34, 58, 34);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x7a9a58, 0.3));
  var sun = new THREE.DirectionalLight(0xfff4d6, 0.56);
  sun.position.set(28, 46, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  var sc = sun.shadow.camera;
  sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 1; sc.far = 170;
  sun.shadow.bias = -0.0012;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xffffff, 0.42));

  raycaster = new THREE.Raycaster();
  window.addEventListener('resize', onResize);
  onResize();
}

function onResize() {
  if (!renderer) return;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  fitCamera();
}

function fitCamera() {
  var w = window.innerWidth, h = window.innerHeight;
  var aspect = w / h;
  var half = camBase / camZoom;
  var vh = half, vw = half * aspect;
  if (aspect < 1.25) { vw = half * 1.25; vh = vw / aspect; }
  camera.left = -vw; camera.right = vw;
  camera.top = vh; camera.bottom = -vh;
  camera.updateProjectionMatrix();
}

function render(now) {
  requestAnimationFrame(render);
  var dt = Math.min(0.05, ((now || 0) - lastT) / 1000 || 0.016);
  lastT = now || 0;
  clock += dt;
  for (var i = 0; i < waterMats.length; i++) {
    waterMats[i].emissiveIntensity = 0.3 + 0.14 * Math.sin(clock * 1.5 + i);
  }
  if (MAT.caustics) { MAT.caustics.offset.x = clock * 0.045; MAT.caustics.offset.y = Math.sin(clock * 0.35) * 0.07; }
  if (MAT.foam) MAT.foam.opacity = 0.18 + 0.12 * Math.sin(clock * 1.7);
  tickUnits(dt);
  tickWorld(dt);
  tickFling(dt);
  updateFx(dt);
  updateCamTween(dt);
  updateCityPops(dt);
  if (G && G.map) updateLabels();
  applyCamera();
  renderer.render(scene, camera);
}

/* ---------- камера / тач ---------- */
var drag = null, pointers = {}, pinchD = 0;
var lastTap = { t: 0, x: 0, y: 0 }, fling = null, pinchA = null;
var _panM = new THREE.Matrix4(), _panR = new THREE.Vector3(), _panF = new THREE.Vector3();

function panBy(dx, dy) {
  if (!camera) return;
  camera.updateMatrixWorld();
  _panM.extractRotation(camera.matrixWorld);
  _panR.setFromMatrixColumn(_panM, 0).setY(0).normalize();
  _panF.setFromMatrixColumn(_panM, 2).setY(0).normalize();
  var ppu = window.innerHeight / (2 * camBase / camZoom);
  var sp = 1.75 / ppu;
  camTarget.x = clamp(camTarget.x + (-_panR.x * dx - _panF.x * dy) * sp, -46, 46);
  camTarget.z = clamp(camTarget.z + (-_panR.z * dx - _panF.z * dy) * sp, -46, 46);
}

function tickFling(dt) {
  if (drag || !fling) return;
  panBy(fling.x * dt * 42, fling.y * dt * 42);
  fling.x *= 0.90; fling.y *= 0.90;
  if (Math.abs(fling.x) < 0.4 && Math.abs(fling.y) < 0.4) fling = null;
}

function setupControls() {
  var c = $('c');
  c.addEventListener('pointerdown', function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(pointers).length === 1) drag = { x: e.clientX, y: e.clientY, moved: 0, t: Date.now() };
    try { c.setPointerCapture(e.pointerId); } catch (err) { }
  });
  c.addEventListener('pointermove', function (e) {
    if (!pointers[e.pointerId]) return;
    var n = Object.keys(pointers).length;
    var prev = pointers[e.pointerId];
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (n >= 2) {
      var ids = Object.keys(pointers);
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      var ang = Math.atan2(b.y - a.y, b.x - a.x);
      if (pinchD) {
        var zr = d / pinchD;
        if (zr > 1.06 || zr < 0.94) { camZoom = clamp(camZoom * zr, 0.6, 4.2); fitCamera(); }
      }
      if (pinchA !== null) {
        var da = ang - pinchA;
        if (da > Math.PI) da -= Math.PI * 2;
        if (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > 0.02 && Math.abs(da) < 0.9) { camYaw -= da; applyCamera(); }
      }
      pinchD = d; pinchA = ang;
      return;
    }
    if (drag) {
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.vx = drag.vx * 0.6 + dx * 0.4;
      drag.vy = drag.vy * 0.6 + dy * 0.4;
      panBy(dx, dy);
    }
  });
  function up(e) {
    if (pointers[e.pointerId]) delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) { pinchD = 0; pinchA = null; }
    if (drag && drag.moved < 12 && Date.now() - drag.t < 650) {
      var now2 = Date.now();
      if (lastTap.t && now2 - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
        lastTap.t = 0;
        camZoom = camZoom < 2.4 ? 3.0 : 1.5;
        fitCamera();
      } else {
        lastTap.t = now2; lastTap.x = e.clientX; lastTap.y = e.clientY;
        handleTap(e.clientX, e.clientY);
      }
    }
    if (Object.keys(pointers).length === 0) {
      if (drag && (Math.abs(drag.vx) > 3 || Math.abs(drag.vy) > 3)) fling = { x: drag.vx, y: drag.vy };
      drag = null;
    }
  }
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', function (e) {
    e.preventDefault();
    camZoom = clamp(camZoom * (e.deltaY > 0 ? 0.9 : 1.1), 0.6, 4.2);
    fitCamera();
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (!G || !G.map) return;
    var k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') { camTarget.z -= 2 / camZoom; }
    if (k === 's' || k === 'arrowdown') { camTarget.z += 2 / camZoom; }
    if (k === 'a' || k === 'arrowleft') { camTarget.x -= 2 / camZoom; }
    if (k === 'd' || k === 'arrowright') { camTarget.x += 2 / camZoom; }
    if (k === 'q') { rotateCam(-1); }
    if (k === 'e') { rotateCam(1); }
    if (k === ' ') { e.preventDefault(); endTurn(); }
    if (k === 'escape') { closeSheet(); }
  });
}

function refreshCameraBase() {
  var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  G.map.tiles.forEach(function (t) {
    var w = hexToWorld(t.q, t.r);
    if (w.x < minX) minX = w.x; if (w.x > maxX) maxX = w.x;
    if (w.z < minZ) minZ = w.z; if (w.z > maxZ) maxZ = w.z;
  });
  var c = G.worldCenter;
  camTarget.set(0, 0, 0);
  var spanX = (maxX - minX) + 3, spanZ = (maxZ - minZ) + 3;
  camBase = Math.max(spanX / 2.4, spanZ / 2) * 1.06;
  camZoom = 1.7;
  fitCamera();
}
