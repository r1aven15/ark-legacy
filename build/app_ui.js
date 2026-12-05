/* ================= КОВЧЕГ — интерфейс ================= */
var RES_ICON = { energy: '⚡', matter: '⬢', food: '🌿', sci: '🔬', infl: '🕊', fuel: '⛽' };
var RES_NAME = { energy: 'Энергия', matter: 'Материя', food: 'Биомасса', sci: 'Наука', infl: 'Влияние', fuel: 'Топливо' };

/* ---------- звук ---------- */
var AC = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function beep(freq, dur, type, vol) {
  var a = ac(); if (!a) return;
  var o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.value = freq;
  g.gain.value = vol || 0.05;
  o.connect(g); g.connect(a.destination);
  var t = a.currentTime;
  g.gain.setValueAtTime(vol || 0.05, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.start(t); o.stop(t + dur);
}
function playClick() { beep(520, 0.05, 'triangle', 0.035); }
function playHit() { beep(180, 0.12, 'sawtooth', 0.05); }
function playBuild() { beep(660, 0.06, 'triangle', 0.04); setTimeout(function () { beep(880, 0.07, 'triangle', 0.035); }, 60); }
function playTurn() { beep(420, 0.06, 'sine', 0.04); }

/* ---------- тосты ---------- */
function toast(s) {
  var el = document.createElement('div');
  el.className = 'toast';
  el.textContent = s;
  $('toasts').appendChild(el);
  var all = $('toasts').children;
  while (all.length > 3) $('toasts').removeChild(all[0]);
  setTimeout(function () {
    el.style.transition = 'opacity .35s';
    el.style.opacity = '0';
    setTimeout(function () { el.remove(); }, 400);
  }, 2100);
}

/* ---------- HUD ---------- */
function updateHUD() {
  if (!G) return;
  var t = totalYields();
  var order = ['energy', 'matter', 'food', 'sci', 'infl', 'fuel'];
  var html = '';
  order.forEach(function (k) {
    var inc = Math.round(t[k] || 0);
    html += '<div class="res"><i>' + RES_ICON[k] + '</i>' + fmt(G.res[k]) + (inc ? '<small>' + (inc > 0 ? '+' : '') + inc + '</small>' : '') + '</div>';
  });
  html += '<div class="res" style="border-color:rgba(255,212,121,.45)"><i>✦</i>' + G.legacy + '</div>';
  $('resRow').innerHTML = html;

  var p = planet();
  $('planetRow').innerHTML =
    '<span class="chip acc">' + p.icon + ' ' + p.name + '</span>' +
    '<span class="chip">' + p.atm + '</span>' +
    '<span class="chip">' + p.grav + '</span>' +
    '<span class="chip">' + p.temp + '</span>' +
    '<span class="chip gold">Ход ' + G.turn + '</span>' +
    '<span class="chip acc">⏫ ' + EPOCHS[epochIdx()].name + '</span>';
}

function updateUnitBar() {
  var bar = $('unitBar');
  if (!selUnit) { bar.classList.remove('on'); bar.innerHTML = ''; return; }
  var U = UNITS[selUnit.type];
  var k = clamp(selUnit.hp / selUnit.maxHp, 0, 1);
  bar.classList.add('on');
  bar.innerHTML =
    '<div class="uinfo"><div class="uname">' + U.icon + ' ' + U.name + '</div>' +
    '<div class="ustat">❤ ' + Math.round(selUnit.hp) + '/' + selUnit.maxHp + ' · ⚔ ' + selUnit.atk + ' · 🛡 ' + selUnit.armor + ' · 👟 ' + selUnit.mp + '/' + selUnit.move + '</div>' +
    '<div class="hpbar"><i style="width:' + (k * 100) + '%;background:' + (k > 0.5 ? '#66e08a' : k > 0.25 ? '#ffd479' : '#ff7a6a') + '"></i></div></div>' +
    (selUnit.type === 'colonist' ? '<button class="btn go" style="width:auto;margin:0;padding:9px 12px;font-size:12px" id="uFound">⛺ Основать</button>' : '') +
    (selUnit.type === 'engineer' ? '<button class="btn go" style="width:auto;margin:0;padding:9px 12px;font-size:12px" id="uImp">🏗 Строить</button>' : '');
  var fb = $('uFound');
  if (fb) fb.onclick = function () { foundCity(selUnit); closeSheet(); };
  var ib = $('uImp');
  if (ib) ib.onclick = function () { openImprove(); };
}

function openImprove() {
  var u = selUnit;
  if (!u || u.type !== 'engineer') return;
  var t = G.map.map[hexKey(u.q, u.r)];
  var terr = BIOME[t.terr].name;
  var html = sheetHead('🔧 Инженер · ' + terr);
  html += '<div class="dsc" style="padding:4px 4px 10px">Стройка на гексе. Постройки дают ресурсы, пока гекс в радиусе города.</div>';
  var any = false;
  Object.keys(IMP).forEach(function (k) {
    var I = IMP[k];
    if (I.terr.indexOf(t.terr) < 0) return;
    any = true;
    var ok = canPay(I.cost) && !t.imp;
    html += '<div class="card tap" data-imp="' + k + '" style="' + (ok ? '' : 'opacity:.45') + '">' +
      '<div class="ttl">' + I.icon + ' ' + I.name + '</div>' +
      '<div class="dsc">' + I.desc + ' каждый ход</div>' +
      '<div class="cost' + (ok ? '' : ' bad') + '">' + costText(I.cost) + '</div></div>';
  });
  if (!any) html += '<div class="dsc" style="padding:12px">На этом гексе строить нечего. Попробуй лес, холмы, пустыню или равнину.</div>';

  var tf = TERRAFORM[t.terr];
  if (tf && !t.imp) {
    html += '<div class="sec">ТЕРРАФОРМ</div>';
    var ok3 = canPay(tf.cost);
    html += '<div class="card tap" data-tf="' + t.terr + '" style="' + (ok3 ? '' : 'opacity:.45') + '">' +
      '<div class="ttl">' + tf.icon + ' ' + tf.name + '</div>' +
      '<div class="dsc">' + tf.desc + ' — навсегда меняет биом гекса</div>' +
      '<div class="cost' + (ok3 ? '' : ' bad') + '">' + costText(tf.cost) + '</div></div>';
  }
  openSheet(html, 'improve');
  $('sheet').querySelectorAll('[data-tf]').forEach(function (el) {
    el.onclick = function () { playBuild(); terraformTile(el.getAttribute('data-tf')); closeSheet(); };
  });
  $('sheet').querySelectorAll('[data-imp]').forEach(function (el) {
    el.onclick = function () { playBuild(); buildImprovement(el.getAttribute('data-imp')); closeSheet(); };
  });
}

/* ---------- шторка ---------- */
function openSheet(html, kind) {
  G.sheetKind = kind || '';
  if ($('camBtns')) $('camBtns').style.display = 'none';
  $('sheet').innerHTML = html;
  $('sheet').classList.add('on');
  var x = $('sheetClose');
  if (x) x.onclick = function () { closeSheet(); playClick(); };
}
function closeSheet() {
  $('sheet').classList.remove('on');
  if ($('camBtns')) $('camBtns').style.display = '';
  if (G) G.sheetKind = '';
}
function sheetHead(title, extra) {
  return '<div class="shHead"><h2>' + title + '</h2>' + (extra || '') +
    '<button class="x" id="sheetClose">✕</button></div>';
}

function cityBiomes(c) {
  var out = {};
  var rad = c.ark ? 3 : (c.type === 'city' ? 2 : 1);
  G.map.tiles.forEach(function (t) {
    if (hexDist(t, c) <= rad) out[t.terr] = 1;
  });
  return out;
}

/* ---------- город ---------- */
function openCity(id) {
  var c = G.cities.filter(function (x) { return x.id === id; })[0];
  if (!c) return;
  var y = cityYields(c);
  var mult = cityMult(c);
  var html = sheetHead((c.ark ? '🚀 ' : (c.type === 'city' ? '🏙 ' : '⛺ ')) + c.name);
  html += '<div class="row"><span class="grow">' +
    (c.ark ? 'Мобильная столица' : (c.type === 'city' ? 'Город' : 'Аванпост')) +
    ' · прочность ' + Math.round(c.hp) + '/' + c.maxHp + '</span>' +
    '<span class="pill ' + (mult >= 1.5 ? 'ok' : (mult >= 1 ? 'gold' : 'bad')) + '">×' + mult.toFixed(1) + '</span></div>';
  html += '<div class="row"><span class="grow">Население</span><b>' + c.pop + '</b>' +
    '<span class="pill">рост ' + Math.max(0, Math.round(c.foodStore)) + '/' + Math.round((8 + 5 * c.pop)) + '</span></div>';
  html += '<div class="row"><span class="grow">Доход</span>' +
    '<span style="font-size:12px">⚡' + Math.round(y.energy) + ' ⬢' + Math.round(y.matter) +
    ' 🌿' + Math.round(y.food) + ' 🔬' + Math.round(y.sci) +
    (y.fuel > 0.1 ? ' ⛽' + Math.round(y.fuel) : '') + '</span></div>';

  if (!planet().breath && !(c.slots || []).some(function (s) { return s && s.type === 'dome'; })) {
    html += '<div class="row" style="color:#ffb36a"><span class="grow">☣ Атмосфера «' + planet().atm + '»</span><b>−40% 🌿</b></div>' +
      '<div class="dsc" style="padding:0 2px 8px;color:#c9975e">Построй ⛺ Купол, чтобы снять штраф.</div>';
  }

  html += '<div class="sec">РАЙОНЫ · ' + (c.slots || []).filter(Boolean).length + ' / ' + c.maxSlots + '</div><div class="grid2">';
  for (var i = 0; i < c.maxSlots; i++) {
    var s = c.slots[i];
    if (s) {
      var B = BUILD[s.type];
      html += '<div class="card"><div class="ttl">' + B.icon + ' ' + B.name + '</div><div class="dsc">' + B.desc + '</div></div>';
    } else {
      html += '<div class="card" style="border-style:dashed;opacity:.65"><div class="ttl" style="opacity:.7">＋ Свободно</div><div class="dsc">Построй ниже</div></div>';
    }
  }
  html += '</div>';

  var freeSlot = (c.slots || []).indexOf(null);
  if (freeSlot >= 0) {
    html += '<div class="sec">ПОСТРОИТЬ</div><div class="grid2">';
    var near = cityBiomes(c);
    BUILD_KEYS.forEach(function (k) {
      var B = BUILD[k];
      var biomeOk = !B.req || B.req.some(function (r) { return near[r]; });
      var epOk = !B.ep || (G.epoch || 0) >= B.ep;
      var ok = canPay(B.cost) && biomeOk && epOk;
      var note = !epOk ? '<div class="cost bad">🔒 нужна эпоха «' + EPOCHS[B.ep].name + '»</div>'
        : (!biomeOk ? '<div class="cost bad">🚫 нужен биом: ' + B.req.map(function (r) { return BIOME[r].name.toLowerCase(); }).join(' / ') + '</div>' : '');
      html += '<div class="card' + (ok ? ' tap' : '') + '" data-build="' + k + '" style="' + (ok ? '' : 'opacity:.5') + '">' +
        '<div class="ttl">' + B.icon + ' ' + B.name + '</div>' +
        '<div class="dsc">' + B.desc + '</div>' +
        (note || '<div class="cost' + (canPay(B.cost) ? '' : ' bad') + '">' + costText(B.cost) + '</div>') + '</div>';
    });
    html += '</div>';
  }

  if (!c.ark && c.type === 'outpost') {
    html += '<button class="btn go" id="upCity">🏙 Улучшить до города · ' + costText({ matter: 60, energy: 30 }) + '</button>';
  }

  html += '<div class="sec">НАЙМ ВОЙСК</div><div class="grid2">';
  UNIT_KEYS.forEach(function (k) {
    var U = UNITS[k];
    var ok2 = canPay(U.cost);
    html += '<div class="card tap" data-train="' + k + '" style="' + (ok2 ? '' : 'opacity:.45') + '">' +
      '<div class="ttl">' + U.icon + ' ' + U.name + '</div>' +
      '<div class="dsc">❤' + U.hp + ' ⚔' + U.atk + ' 🛡' + U.armor + ' 👟' + U.move + '</div>' +
      '<div class="cost' + (ok2 ? '' : ' bad') + '">' + costText(U.cost) + '</div></div>';
  });
  html += '</div>';

  if (!c.ark) {
    html += '<button class="btn warn" id="abandonBtn">🏳 Оставить как наследие · +' + legacyValue(c) + ' ✦</button>' +
      '<div class="dsc" style="padding:6px 4px 0;color:#8fa3c0">Город станет автономией: будет присылать дань, а ты получишь постоянный эдикт.</div>';
  }

  openSheet(html, 'city');
  $('sheet').querySelectorAll('[data-build]').forEach(function (el) {
    el.onclick = function () { playBuild(); buildInSlot(c.id, (c.slots || []).indexOf(null), el.getAttribute('data-build')); };
  });
  $('sheet').querySelectorAll('[data-train]').forEach(function (el) {
    el.onclick = function () { playBuild(); trainUnit(el.getAttribute('data-train')); };
  });
  if ($('upCity')) $('upCity').onclick = function () { upgradeToCity(c.id); };
  if ($('abandonBtn')) $('abandonBtn').onclick = function () { abandonCity(c.id); };
}

/* ---------- гекс ---------- */
function openTile(t) {
  var b = BIOME[t.terr];
  var html = sheetHead(b.icon + ' ' + b.name);
  var ys = Object.keys(b.y).map(function (k) { return RES_ICON[k] + b.y[k]; }).join(' ');
  html += '<div class="row"><span class="grow">Доход</span><b>' + ys + '</b></div>';
  html += '<div class="row"><span class="grow">Проходимость</span><b>' + (b.move >= 99 ? 'непроходимо' : '×' + b.move) + '</b></div>';
  var city = cityAt(t.q, t.r);
  if (city) html += '<div class="row"><span class="grow">Поселение</span><b>' + city.name + '</b></div>';
  var inAny = myCities().some(function (c) {
    var rad = c.ark ? 3 : (c.type === 'city' ? 2 : 1);
    return hexDist(t, c) <= rad;
  });
  html += '<div class="row"><span class="grow">В границах</span><b>' + (inAny ? 'да' : 'нет') + '</b></div>';
  html += '<div class="dsc" style="padding:10px 2px;color:#8fa3c0">Доход идёт городу, если гекс в его радиусе. Основать поселение можно колонистом.</div>';
  openSheet(html, 'tile');
}

/* ---------- Ковчег ---------- */
function openArk() {
  var a = myArk();
  if (!a) return;
  var html = sheetHead('🚀 КОВЧЕГ');
  html += '<div class="row"><span class="grow">Прочность</span><b>' + Math.round(a.hp) + '/' + a.maxHp + '</b></div>';
  html += '<div class="row"><span class="grow">Топливо</span><b>⛽ ' + Math.round(G.res.fuel) + '</b><span class="pill">' + CFG.MOVE_FUEL + '⛽ за гекс</span></div>';
  html += '<div class="row"><span class="grow">Аура</span><b>×1.5 в радиусе 3</b></div>';
  html += '<div class="row"><span class="grow">Позиция</span><b>' + a.q + ',' + a.r + '</b></div>';

  html += '<div class="sec">МОДУЛИ · ' + a.slots.filter(Boolean).length + ' / ' + a.maxSlots + '</div><div class="grid2">';
  a.slots.forEach(function (s) {
    if (s) html += '<div class="card"><div class="ttl">' + BUILD[s.type].icon + ' ' + BUILD[s.type].name + '</div><div class="dsc">' + BUILD[s.type].desc + '</div></div>';
    else html += '<div class="card" style="border-style:dashed;opacity:.65"><div class="ttl" style="opacity:.7">＋ Свободно</div></div>';
  });
  html += '</div>';
  if (a.slots.indexOf(null) >= 0) {
    html += '<div class="sec">ПОСТРОИТЬ</div><div class="grid2">';
    BUILD_KEYS.forEach(function (k) {
      var B = BUILD[k], ok = canPay(B.cost);
      html += '<div class="card tap" data-arkbuild="' + k + '" style="' + (ok ? '' : 'opacity:.45') + '">' +
        '<div class="ttl">' + B.icon + ' ' + B.name + '</div><div class="cost' + (ok ? '' : ' bad') + '">' + costText(B.cost) + '</div></div>';
    });
    html += '</div>';
  }

  html += '<button class="btn go" id="arkMove">🧭 Двигаться · ⛽' + CFG.MOVE_FUEL + '/гекс</button>';

  html += '<div class="sec">ЦЕЛЬ ПЛАНЕТЫ</div>';
  if (G.beacon) {
    html += '<div class="card"><div class="ttl">🗼 Маяк готов</div><div class="dsc">Можно покинуть планету.</div></div>' +
      '<button class="btn go" id="arkLaunch">🚀 ОТЛЁТ · выбор планеты</button>';
  } else {
    html += '<div class="card"><div class="ttl">🗼 Построить Маяк</div>' +
      '<div class="dsc">Сигнальный маяк для перелёта. ' + costText({ matter: 150, energy: 120, sci: 80 }) + '</div>' +
      '<button class="btn" id="beaconBtn" style="margin-top:8px">🏗 Строить маяк</button></div>';
  }
  openSheet(html, 'ark');
  $('sheet').querySelectorAll('[data-arkbuild]').forEach(function (el) {
    el.onclick = function () { playBuild(); buildInSlot(a.id, a.slots.indexOf(null), el.getAttribute('data-arkbuild')); openArk(); };
  });
  $('arkMove').onclick = function () { startArkMove(); };
  if ($('beaconBtn')) $('beaconBtn').onclick = function () { buildBeacon(); openArk(); };
  if ($('arkLaunch')) $('arkLaunch').onclick = function () { showStarMap(); };
}

function startArkMove() {
  G.arkMoveMode = true;
  closeSheet();
  toast('🧭 Тапни гекс в радиусе 3 (⛽' + CFG.MOVE_FUEL + '/гекс)');
  var a = myArk();
  if (hlGroup) { clearGroup(hlGroup); hlGroup = null; }
  hlGroup = new THREE.Group();
  var center = G.worldCenter;
  G.map.tiles.forEach(function (t) {
    var d = hexDist(t, a);
    if (d > 3 || d === 0) return;
    if (t.terr === 'water' || t.terr === 'mountain' || t.terr === 'lava') return;
    var w = hexToWorld(t.q, t.r);
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.02, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd479, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6;
    ring.position.set(w.x - center.x, tileTopY(t) + 0.06, w.z - center.z);
    hlGroup.add(ring);
  });
  scene.add(hlGroup);
}

function tryArkMove(t) {
  if (!G.arkMoveMode) return false;
  var a = myArk();
  var d = hexDist(t, a);
  if (d === 0 || d > 3) { toast('Слишком далеко'); return true; }
  if (t.terr === 'water' || t.terr === 'mountain' || t.terr === 'lava') { toast('Здесь не сесть'); return true; }
  var cost = d * CFG.MOVE_FUEL;
  if (G.res.fuel < cost) { toast('❌ Нужно ⛽' + cost); return true; }
  G.res.fuel -= cost;
  a.q = t.q; a.r = t.r;
  if (a.mesh) {
    var w = hexToWorld(t.q, t.r);
    a.mesh.position.set(w.x - G.worldCenter.x, 0.34, w.z - G.worldCenter.z);
  }
  G.arkMoveMode = false;
  if (hlGroup) { clearGroup(hlGroup); hlGroup = null; }
  recomputeFog();
  refreshDecor();
  updateHUD();
  toast('🚀 Ковчег перелетел · ⛽−' + cost);
  saveGame();
  return true;
}

/* ---------- технологии ---------- */
function openTech() {
  var html = sheetHead('🔬 ТЕХНОЛОГИИ');
  html += '<div class="row"><span class="grow">Наука</span><b>🔬 ' + Math.round(G.res.sci) + '</b></div>';
  TECH_KEYS.forEach(function (k) {
    var T = TECHS[k];
    var done = hasTech(k);
    var avail = T.req.every(function (r) { return hasTech(r); });
    var ok = !done && avail && G.res.sci >= T.cost;
    html += '<div class="card tap" data-tech="' + k + '" style="' + (done ? 'border-color:rgba(102,224,138,.4)' : (ok ? '' : 'opacity:.55')) + '">' +
      '<div class="ttl">' + T.icon + ' ' + T.name + (done ? ' <span class="pill ok">изучено</span>' : '') + '</div>' +
      '<div class="dsc">' + T.desc + '</div>' +
      '<div class="cost">' + (done ? '' : '🔬' + T.cost + (avail ? '' : ' · нужно: ' + T.req.map(function (r) { return TECHS[r].name; }).join(', '))) + '</div></div>';
  });
  openSheet(html, 'tech');
  $('sheet').querySelectorAll('[data-tech]').forEach(function (el) {
    el.onclick = function () { researchTech(el.getAttribute('data-tech')); };
  });
}

/* ---------- дипломатия ---------- */
function openDiplo() {
  var html = sheetHead('🕊 ДИПЛОМАТИЯ');
  html += '<div class="row"><span class="grow">Влияние</span><b>🕊 ' + Math.round(G.res.infl) + '</b></div>';

  var ai = G.ai[0];
  html += '<div class="sec">' + ai.icon + ' ' + ai.name + ' · захватчики</div>' +
    '<div class="card"><div class="ttl">Отношения <span class="pill ' + (ai.trust > 20 ? 'ok' : 'bad') + '">' + ai.trust + '</span></div>' +
    '<div class="dsc">Сила: ' + ai.power + ' · ' + (ai.defeated ? 'разбиты' : 'активны') + '</div>' +
    '<div style="display:flex;gap:6px;margin-top:8px">' +
    '<button class="btn" data-dip="gift0" style="margin:0">🎁 Подарок 🕊5</button>' +
    '<button class="btn" data-dip="pact0" style="margin:0">🤝 Пакт 🕊10</button>' +
    '<button class="btn warn" data-dip="war0" style="margin:0">⚔️ Война</button></div></div>';

  G.natives.forEach(function (n, i) {
    html += '<div class="sec">' + n.icon + ' ' + n.name + ' · аборигены</div>' +
      '<div class="card"><div class="ttl">Доверие <span class="pill ' + (n.trust > 20 ? 'ok' : (n.trust > -20 ? 'gold' : 'bad')) + '">' + n.trust + '</span></div>' +
      '<div class="dsc">' + (n.trust > 20 ? 'Дружелюбны, торгуют' : (n.trust > -20 ? 'Насторожены' : 'Враждебны: возможны набеги')) + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px">' +
      '<button class="btn" data-dip="gift' + (i + 1) + '" style="margin:0">🎁 🕊5</button>' +
      '<button class="btn" data-dip="trade' + i + '" style="margin:0">🔄 Обмен</button>' +
      '<button class="btn warn" data-dip="war' + (i + 1) + '" style="margin:0">⚔️</button></div></div>';
  });
  html += '<div class="dsc" style="padding:8px 2px;color:#8fa3c0">Подарки и пакты поднимают доверие. Низкое доверие → набеги. Союзные аборигены дают ресурсы каждый ход.</div>';
  openSheet(html, 'diplo');
  $('sheet').querySelectorAll('[data-dip]').forEach(function (el) {
    el.onclick = function () {
      var a = el.getAttribute('data-dip');
      if (a === 'gift0') gift(G.ai[0]);
      else if (a === 'pact0') pact(G.ai[0]);
      else if (a === 'war0') declareWar(G.ai[0]);
      else if (a.indexOf('gift') === 0) gift(G.natives[+a.slice(4) - 1]);
      else if (a.indexOf('war') === 0) declareWar(G.natives[+a.slice(3) - 1]);
      else if (a.indexOf('trade') === 0) tradeNative(+a.slice(5));
      openDiplo();
    };
  });
}

/* ---------- наследие ---------- */
function openLegacy() {
  var html = sheetHead('✦ НАСЛЕДИЕ');
  html += '<div class="row"><span class="grow">Очки наследия</span><b style="color:#ffd479">✦ ' + G.legacy + '</b></div>';
  html += '<div class="row"><span class="grow">Автономии</span><b>' + autonomies().length + '</b></div>';
  html += '<div class="sec">ЭДИКТЫ · ' + G.edicts.length + '</div>';
  if (!G.edicts.length) html += '<div class="dsc" style="padding:6px 2px;color:#8fa3c0">Пока пусто. Оставь город — получишь эдикт.</div>';
  G.edicts.forEach(function (id) {
    var e = EDICTS.filter(function (x) { return x.id === id; })[0];
    html += '<div class="card"><div class="ttl">' + e.icon + ' ' + e.name + '</div><div class="dsc">' + e.desc + '</div></div>';
  });
  html += '<div class="sec">КАМПАНИЯ</div>';
  G.campaign.forEach(function (pi) {
    html += '<div class="row"><span class="grow">' + PLANETS[pi].icon + ' ' + PLANETS[pi].name + '</span>' +
      '<span class="pill ' + (pi === G.planetIdx ? 'gold' : 'ok') + '">' + (pi === G.planetIdx ? 'сейчас' : 'пройдена') + '</span></div>';
  });
  openSheet(html, 'legacy');
}

/* ---------- модалки ---------- */
function queueModal(html) {
  $('modalBox').innerHTML = html;
  $('modalWrap').classList.add('on');
}
function closeModal() {
  $('modalWrap').classList.remove('on');
}
function showIntro() {
  queueModal(
    '<h3>🚀 Высадка</h3>' +
    '<div class="md">Ты — капитан Ковчега. Планета ' + planet().name + ' ждёт колонизации.<br><br>' +
    '• <b>Ковчег</b> — мобильная столица: усиливает производство рядом (×1.5) и даёт ауру.<br>' +
    '• <b>Колонист</b> основывает поселения. <b>Город</b> даёт больше районов.<br>' +
    '• Двигайся, оставляй города — они становятся <b>наследием</b> и приносят эдикты.<br>' +
    '• Цель: построить <b>Маяк</b> и улететь дальше. Спешить некуда.</div>' +
    '<button class="opt" id="introOk"><b>Начать</b></button>'
  );
  $('introOk').onclick = function () { closeModal(); };
}

function showEdictChoice(pool, pts) {
  var html = '<h3>✦ Наследие</h3><div class="md">Ты оставил город. Получено <b style="color:#ffd479">+' + pts + ' ✦</b>.<br>Выбери постоянный эдикт на всю кампанию:</div>';
  pool.forEach(function (e, i) {
    html += '<button class="opt" data-ed="' + i + '"><b>' + e.icon + ' ' + e.name + '</b><div class="od">' + e.desc + '</div></button>';
  });
  queueModal(html);
  $('modalBox').querySelectorAll('[data-ed]').forEach(function (el) {
    el.onclick = function () {
      takeEdict(pool[+el.getAttribute('data-ed')].id);
      closeModal();
      updateHUD();
    };
  });
}

function showStarMap() {
  var opts = nextPlanets();
  if (!opts.length) {
    queueModal('<h3>🏆 Кампания пройдена</h3><div class="md">Ты прошёл все планеты. Наследие: ' + G.legacy + ' ✦, эдиктов: ' + G.edicts.length + '.</div>' +
      '<button class="opt" id="restart">Начать заново</button>');
    $('restart').onclick = function () { closeModal(); localStorage.removeItem('ark_save_v1'); location.reload(); };
    return;
  }
  var html = '<h3>🌌 Курс</h3><div class="md">Выбери следующую планету. Наследие и эдикты перейдут с тобой.</div>';
  opts.forEach(function (pi) {
    var p = PLANETS[pi];
    html += '<button class="opt" data-pl="' + pi + '"><b>' + p.icon + ' ' + p.name + '</b>' +
      '<div class="od">' + p.desc + '<br>' + p.atm + ' · ' + p.grav + ' · ' + p.temp + '</div></button>';
  });
  queueModal(html);
  $('modalBox').querySelectorAll('[data-pl]').forEach(function (el) {
    el.onclick = function () {
      launchTo(+el.getAttribute('data-pl'));
      closeModal();
    };
  });
}

/* ---------- инициализация ---------- */
function init() {
  initThree();
  setupControls();
  render(0);

  var cont = $('btnCont');
  if (!hasSave()) cont.disabled = true;

  $('btnNew').onclick = function () {
    ac();
    try { localStorage.removeItem('ark_save_v1'); } catch (e) { }
    newGame(0, [0]);
    $('menu').classList.add('hide');
    $('hud').classList.add('on');
    updateHUD();
    showIntro();
  };
  cont.onclick = function () {
    ac();
    if (loadGame()) {
      $('menu').classList.add('hide');
      $('hud').classList.add('on');
      updateHUD();
    } else toast('Сейв не найден');
  };

  $('camL').onclick = function () { rotateCam(-1); playClick(); };
  $('camR').onclick = function () { rotateCam(1); playClick(); };
  $('bTurn').onclick = function () { playTurn(); endTurn(); };
  $('bArk').onclick = function () { playClick(); openArk(); };
  $('bTech').onclick = function () { playClick(); openTech(); };
  $('bDiplo').onclick = function () { playClick(); openDiplo(); };
  $('bLegacy').onclick = function () { playClick(); openLegacy(); };

  window.addEventListener('beforeunload', function () { if (G) saveGame(); });
}

init();
