/* ================= КОВЧЕГ — ядро ================= */
var CFG = { HEX: 2.0, W: 16, H: 12, ARK_R: 3, ARK_R2: 6, MOVE_FUEL: 2, LAUNCH_FUEL: 20 };

var PLANETS = [
  { id: 'terra', name: 'ТЕРРА-НОВА', icon: '🌍', atm: 'Дышимая', grav: '1.0g', temp: '+18°C',
    desc: 'Мягкий климат, но топлива мало.',
    mod: { food: 1.15, matter: 1.0, fuel: 0.8, sci: 1.0, move: 1.0, hp: 1.0 },
    w: { forest: 0.26, hills: 0.13, water: 0.09, desert: 0.05, ice: 0, lava: 0, mountain: 0.05 },
    pal: { plain: [0x8fc25a, 0x5d8f3a], forest: [0x3f7a3a, 0x2a5230], hills: [0x9a8f6a, 0x6b6248],
           mountain: [0x8b8b96, 0x5a5a66], water: [0x2a6fa8, 0x164a78], desert: [0xd8c48a, 0xa89058],
           ice: [0xbfd8e8, 0x7fa6c0], lava: [0x8a3a22, 0x5a1f10] },
    hazards: ['bloom', 'storm', 'meteor'] },
  { id: 'krios', name: 'КРИОС', icon: '❄️', atm: 'Разряжённая', grav: '0.8g', temp: '−62°C',
    desc: 'Еды мало, но топливо бьёт из-под корки.',
    mod: { food: 0.6, matter: 1.0, fuel: 1.7, sci: 1.0, move: 0.85, hp: 0.95 },
    w: { forest: 0.10, hills: 0.18, water: 0.06, desert: 0, ice: 0.20, lava: 0, mountain: 0.08 },
    pal: { plain: [0xd8e6ef, 0x9fbccd], forest: [0x4a7a80, 0x2f5560], hills: [0x9fb0bd, 0x6d8291],
           mountain: [0xcdd9e2, 0x8fa2b0], water: [0x2f7fb0, 0x1a4f78], desert: [0xcdd9e2, 0x9fb0bd],
           ice: [0xe8f4fb, 0xb8d4e4], lava: [0x8a3a22, 0x5a1f10] },
    hazards: ['blizzard', 'frost', 'meteor'] },
  { id: 'hefest', name: 'ГЕФЕСТ', icon: '🌋', atm: 'Серная', grav: '1.3g', temp: '+140°C',
    desc: 'Материя богатая, но лава и пепел.',
    mod: { food: 0.55, matter: 1.5, fuel: 1.2, sci: 0.9, move: 0.9, hp: 0.9 },
    w: { forest: 0.05, hills: 0.20, water: 0.02, desert: 0.10, ice: 0, lava: 0.12, mountain: 0.10 },
    pal: { plain: [0xa8763f, 0x6e4a26], forest: [0x5a5a3a, 0x3a3a22], hills: [0x8a6a4a, 0x5c452e],
           mountain: [0x6e5a52, 0x463a34], water: [0x8a3a22, 0x5a1f10], desert: [0xc99a5a, 0x8a6236],
           ice: [0xcdd9e2, 0x8fa2b0], lava: [0xd4562a, 0x7a2410] },
    hazards: ['eruption', 'quake', 'meteor'] },
  { id: 'gnil', name: 'ГНИЛЬ', icon: '☣️', atm: 'Токсичная', grav: '0.9g', temp: '+31°C',
    desc: 'Ядовитые джунгли. Наука и биомасса, но воздух убивает.',
    mod: { food: 1.25, matter: 0.9, fuel: 0.9, sci: 1.45, move: 0.9, hp: 0.88 },
    w: { forest: 0.36, hills: 0.08, water: 0.08, desert: 0, ice: 0, lava: 0, mountain: 0.03 },
    pal: { plain: [0x6f8f4a, 0x46602e], forest: [0x4a7a3a, 0x2c4a24], hills: [0x7a7a52, 0x50503a],
           mountain: [0x6a6a72, 0x43434c], water: [0x3a6a5a, 0x22443a], desert: [0x8a8a5a, 0x5a5a3a],
           ice: [0xbfd8e8, 0x7fa6c0], lava: [0x8a3a22, 0x5a1f10] },
    hazards: ['spores', 'bloom', 'storm'] }
];

var BIOME = {
  plain:    { name: 'Равнина', icon: '🟩', y: { food: 0.5, energy: 0.5 }, move: 1, h: 0.5 },
  forest:   { name: 'Лес',     icon: '🌲', y: { food: 0.5, matter: 0.75 }, move: 1.5, h: 0.6 },
  hills:    { name: 'Холмы',   icon: '⛰',  y: { matter: 2.5 }, move: 2, h: 0.9 },
  mountain: { name: 'Горы',    icon: '🏔', y: { matter: 1, sci: 0.5 }, move: 99, h: 1.5 },
  water:    { name: 'Вода',    icon: '🌊', y: { food: 0.5 }, move: 99, h: 0.15 },
  desert:   { name: 'Пустыня', icon: '🏜', y: { energy: 1, fuel: 0.5 }, move: 1.5, h: 0.45 },
  ice:      { name: 'Лёд',     icon: '🧊', y: { fuel: 1 }, move: 2, h: 0.55 },
  lava:     { name: 'Лава',    icon: '🔥', y: { matter: 1.5 }, move: 2, h: 0.7 }
};

var BUILD = {
  gen:     { name: 'Генератор',   icon: '⚡', cost: { matter: 40, energy: 18 }, y: { energy: 4 }, desc: '+4 энергии' },
  smelt:   { name: 'Плавильня',   icon: '⬢', cost: { matter: 45 }, y: { matter: 4 }, desc: '+4 материи' },
  hydro:   { name: 'Гидропоника', icon: '🌿', cost: { matter: 32, energy: 14 }, y: { food: 4 }, desc: '+4 биомассы' },
  lab:     { name: 'Лаборатория', icon: '🔬', cost: { matter: 45, energy: 26 }, y: { sci: 3 }, desc: '+3 науки' },
  emb:     { name: 'Посольство',  icon: '🕊', cost: { matter: 36, energy: 18 }, y: { infl: 2 }, desc: '+2 влияния' },
  wall:    { name: 'Стена',       icon: '🛡', cost: { matter: 55 }, hp: 80, desc: '+80 прочности города' },
  barrack: { name: 'Казармы',     icon: '⚔️', cost: { matter: 45, energy: 18 }, army: 2, desc: '+2 лимита армии' },
  drill:   { name: 'Буровая',     icon: '⛽', cost: { matter: 50, energy: 20 }, y: { fuel: 3 }, desc: '+3 топлива' },
  monum:   { name: 'Монумент',    icon: '🗿', cost: { matter: 60, energy: 32 }, legacy: 0.5, desc: '+50% наследия при уходе' },
  med:     { name: 'Медблок',     icon: '💠', cost: { matter: 36, energy: 26 }, growth: 0.3, desc: '+30% рост населения' }
};
var BUILD_KEYS = ['gen', 'smelt', 'hydro', 'lab', 'emb', 'wall', 'barrack', 'drill', 'monum', 'med'];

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
  for (var col = 0; col < W; col++) {
    for (var row = 0; row < H; row++) {
      var q = col, r = row - Math.floor(col / 2);
      var h = vnoise(col * 0.22, row * 0.22, s);
      var m = vnoise(col * 0.16 + 40, row * 0.16 + 40, s);
      var terr = 'plain';
      var pw = planet.w;
      if (h < 0.30 && pw.water > 0.03) terr = 'water';
      else if (h > 0.80) terr = 'mountain';
      else if (h > 0.64) terr = 'hills';
      else if (pw.lava > 0.06 && h > 0.55 && m < 0.42) terr = 'lava';
      else if (pw.ice > 0.1 && m > 0.45) terr = 'ice';
      else if (m > 0.62) terr = 'forest';
      else if (m < 0.30 && pw.desert > 0.02) terr = 'desert';
      var t = { q: q, r: r, terr: terr, v: hash2(col, row, s + 7) };
      tiles.push(t); map[hexKey(q, r)] = t;
    }
  }
  function scoreTile(t, preferRight) {
    if (t.terr === 'water' || t.terr === 'mountain') return -99;
    var sc = 0;
    for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) {
      if (Math.abs(i + j) > 2) continue;
      var n = map[hexKey(t.q + i, t.r + j)];
      if (!n) continue;
      if (n.terr === 'water') continue;
      if (n.terr === 'mountain') { sc -= 1; continue; }
      sc += (n.terr === 'plain') ? 2 : (n.terr === 'forest' ? 1.5 : 1);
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
  renderer.setClearColor(0x000000, 0);

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a1220, 90, 190);

  camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 700);
  camera.position.set(40, 50, 40);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xbcd6ff, 0x2e3a26, 0.82));
  var sun = new THREE.DirectionalLight(0xffe9c2, 1.05);
  sun.position.set(28, 46, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  var sc = sun.shadow.camera;
  sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 1; sc.far = 170;
  sun.shadow.bias = -0.0012;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x44597a, 0.38));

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
    waterMats[i].emissiveIntensity = 0.2 + 0.1 * Math.sin(clock * 1.5 + i);
  }
  tickUnits(dt);
  tickWorld(dt);
  if (G && G.map) updateLabels();
  camera.lookAt(camTarget);
  renderer.render(scene, camera);
}

/* ---------- камера / тач ---------- */
var drag = null, pointers = {}, pinchD = 0;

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
      if (pinchD) camZoom = clamp(camZoom * (d / pinchD), 0.55, 3.2);
      pinchD = d; fitCamera();
      return;
    }
    if (drag) {
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      var k = 0.055 / camZoom * (window.innerHeight / 700);
      camTarget.x -= (dx * 0.7 + dy * 0.7) * k;
      camTarget.z -= (dy * 0.7 - dx * 0.7) * k;
      camTarget.x = clamp(camTarget.x, -46, 46);
      camTarget.z = clamp(camTarget.z, -46, 46);
    }
  });
  function up(e) {
    if (pointers[e.pointerId]) delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinchD = 0;
    if (drag && drag.moved < 12 && Date.now() - drag.t < 650) handleTap(e.clientX, e.clientY);
    if (Object.keys(pointers).length === 0) drag = null;
  }
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', function (e) {
    e.preventDefault();
    camZoom = clamp(camZoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.55, 3.2);
    fitCamera();
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (!G || !G.map) return;
    var k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') { camTarget.z -= 2 / camZoom; }
    if (k === 's' || k === 'arrowdown') { camTarget.z += 2 / camZoom; }
    if (k === 'a' || k === 'arrowleft') { camTarget.x -= 2 / camZoom; }
    if (k === 'd' || k === 'arrowright') { camTarget.x += 2 / camZoom; }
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
  camZoom = 1.95;
  fitCamera();
}
