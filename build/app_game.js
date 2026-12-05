/* ================= КОВЧЕГ — игра ================= */
var citySeq = 0;

function newGame(planetIdx, campaign) {
  citySeq = 0;
  G = {
    turn: 1, planetIdx: planetIdx || 0,
    campaign: campaign || [planetIdx || 0],
    res: { energy: 70, matter: 45, food: 30, sci: 0, infl: 6, fuel: 26 },
    legacy: 0, edicts: [], techs: [], research: null,
    cities: [], units: [], raiders: [],
    ai: [{ name: 'Легион Стигий', color: 0xc0453a, icon: '🔻', trust: -20, power: 0, defeated: false }],
    natives: [
      { id: 'verd', name: 'Верданы', icon: '🌿', color: 0x62c07a, trust: 12 },
      { id: 'ash', name: 'Ашкины', icon: '🔥', color: 0xd08a3a, trust: -12 }
    ],
    fog: { explored: {}, visible: {} },
    beacon: false, launched: false, paused: false, hintStep: 0,
    arkMoveMode: false, log: []
  };
  G.map = generateMap(planet());

  G.epoch = 0; G.animalRespawn = [];
  var s = G.map.start;
  G.worldCenter = hexToWorld(s.q, s.r);
  var ark = makeCity({ q: s.q, r: s.r }, 'me', 'КОВЧЕГ');
  ark.ark = true; ark.type = 'ark'; ark.maxSlots = 3; ark.slots = [null, null, null];
  ark.hp = 220; ark.maxHp = 220; ark.pop = 2; ark.foodStore = 0; ark.radius = 3;
  G.cities.push(ark);
  G.arkId = ark.id;

  var free = freeAdjacent(s.q, s.r);
  G.units.push(makeUnit('colonist', free ? free.q : s.q, free ? free.r : s.r));
  var f2 = freeAdjacent(s.q, s.r);
  if (f2) G.units.push(makeUnit('engineer', f2.q, f2.r));
  var f3 = freeAdjacent(s.q, s.r);
  if (f3) G.units.push(makeUnit('inf', f3.q, f3.r));

  var rs = G.map.rivalStart;
  var rc = makeCity({ q: rs.q, r: rs.r }, 'ai', 'Стигий-1');
  rc.aiIdx = 0; rc.type = 'city'; rc.maxSlots = 4; rc.slots = [{ type: 'gen', lvl: 1 }, { type: 'barrack', lvl: 1 }];
  rc.hp = 160; rc.maxHp = 160; rc.pop = 3;
  G.cities.push(rc);

  var nativesTiles = G.map.tiles.filter(function (t) {
    return t.terr === 'forest' && !t.city && hexDist(t, s) > 4 && hexDist(t, rs) > 3;
  });
  var n1 = nativesTiles[0] || G.map.tiles[10];
  var nc = makeCity({ q: n1.q, r: n1.r }, 'native', 'Роща Верданов');
  nc.nativeIdx = 0; nc.type = 'outpost'; nc.maxSlots = 0; nc.slots = []; nc.hp = 80; nc.maxHp = 80; nc.pop = 2;
  G.cities.push(nc);
  var n2t = G.map.tiles.filter(function (t) {
    return t.terr === 'hills' && !t.city && hexDist(t, s) > 5;
  })[0];
  if (n2t) {
    var nc2 = makeCity({ q: n2t.q, r: n2t.r }, 'native', 'Стойбище Ашкинов');
    nc2.nativeIdx = 1; nc2.type = 'outpost'; nc2.maxSlots = 0; nc2.slots = []; nc2.hp = 80; nc2.maxHp = 80; nc2.pop = 2;
    G.cities.push(nc2);
  }

  recomputeFog();
  initMaterials();
  buildWorld();
  refreshTerritory(true);
  updateHUD();
  if (planetIdx === 0 && !campaign) showIntro();
}

function makeCity(pos, owner, name) {
  return {
    id: ++citySeq, q: pos.q, r: pos.r, owner: owner, name: name,
    type: 'outpost', maxSlots: 2, slots: [null, null], hp: 100, maxHp: 100,
    pop: 1, foodStore: 0, ark: false
  };
}

function makeUnit(type, q, r) {
  var U = UNITS[type];
  var hp = Math.round(U.hp * (planetMod().hp || 1)) + edictAdd('hp');
  return {
    type: type, side: 'me', q: q, r: r, hp: hp, maxHp: hp,
    atk: U.atk, armor: U.armor, range: U.range,
    move: Math.round(U.move * (planetMod().move || 1)) + (hasTech('logistics') ? 1 : 0),
    mp: U.move, face: 0, anim: null, hitT: 0
  };
}

function freeAdjacent(q, r) {
  var order = shuffle(NB);
  for (var i = 0; i < order.length; i++) {
    var nq = q + order[i][0], nr = r + order[i][1];
    var t = G.map.map[hexKey(nq, nr)];
    if (!t) continue;
    if (t.terr === 'water' || t.terr === 'mountain') continue;
    if (unitAt(nq, nr) || cityAt(nq, nr)) continue;
    return { q: nq, r: nr };
  }
  return null;
}

function myCities() { return G.cities.filter(function (c) { return c.owner === 'me'; }); }
function myArk() { return G.cities.filter(function (c) { return c.ark; })[0]; }
function autonomies() { return G.cities.filter(function (c) { return c.owner === 'auto'; }); }

function edictAdd(k) {
  var v = 0;
  G.edicts.forEach(function (id) {
    var e = EDICTS.filter(function (x) { return x.id === id; })[0];
    if (e && e.add && e.add[k]) v += e.add[k];
  });
  return v;
}
function edictMod(k) {
  var v = 1;
  G.edicts.forEach(function (id) {
    var e = EDICTS.filter(function (x) { return x.id === id; })[0];
    if (e && e.mod && e.mod[k] !== undefined) {
      if (k === 'upkeep') v += e.mod[k]; else v *= e.mod[k];
    }
  });
  return v;
}
function hasTech(t) { return G.techs.indexOf(t) >= 0; }

/* ---------- экономика ---------- */
function cityMult(c) {
  if (c.ark) return 1.4;
  var ark = myArk();
  if (!ark) return 1;
  var d = hexDist(c, ark);
  if (d <= CFG.ARK_R) return 1.4;
  if (d <= CFG.ARK_R2) return 1.0;
  return 0.5;
}

function cityYields(c) {
  var y = { energy: 0, matter: 0, food: 0, sci: 0, infl: 0, fuel: 0 };
  var rad = c.ark ? 3 : (c.type === 'city' ? 2 : 1);
  G.map.tiles.forEach(function (t) {
    if (hexDist(t, c) > rad) return;
    var by = BIOME[t.terr].y;
    for (var k in by) y[k] += by[k];
    if (t.imp && IMP[t.imp]) {
      var iy = IMP[t.imp].y;
      for (var k2 in iy) y[k2] += iy[k2];
    }
  });
  (c.slots || []).forEach(function (b) {
    if (!b) return;
    var by = BUILD[b.type].y || {};
    for (var k in by) y[k] += by[k] * (b.lvl || 1);
  });
  y.energy += 2;
  if (c.ark) { y.infl += 1; y.sci += 2; y.matter += 1.5; }
  var m = cityMult(c);
  var pm = planetMod();
  y.energy *= m;
  y.matter *= m * (pm.matter || 1) * (hasTech('geo') ? 1.5 : 1) * edictMod('matter');
  y.food *= m * (pm.food || 1) * (hasTech('terraform') ? 1.3 : 1) * edictMod('food');
  y.sci *= m * (pm.sci || 1) * (hasTech('labs') ? 1.5 : 1);
  y.fuel *= m * (pm.fuel || 1);
  y.infl *= m;
  if (!planet().breath && !(c.slots || []).some(function (s) { return s && s.type === 'dome'; })) {
    y.food *= 0.6; y.sci *= 0.9;
  }
  return y;
}

function totalYields() {
  var t = { energy: 2 + edictAdd('energy'), matter: 0, food: 0, sci: 0, infl: 0, fuel: edictAdd('fuel') };
  myCities().forEach(function (c) {
    var y = cityYields(c);
    for (var k in t) t[k] += y[k];
  });
  t.sci += myCities().length;
  t.food -= G.units.length * 0.5;
  autonomies().forEach(function () {
    t.matter += 2; t.food += 1; t.energy += 1;
  });
  if (hasTech('symbio')) t.infl += 1;
  var perAutonomy = 0;
  G.edicts.forEach(function (id) {
    var e = EDICTS.filter(function (x) { return x.id === id; })[0];
    if (e && e.per) perAutonomy += e.per;
  });
  t.infl += perAutonomy * autonomies().length;
  t.upkeep = G.units.length * Math.max(0, Math.round(1 * edictMod('upkeep')));
  return t;
}

function canPay(cost) {
  if (!cost) return true;
  for (var k in cost) if (G.res[k] < cost[k]) return false;
  return true;
}
function pay(cost) {
  if (!cost) return true;
  for (var k in cost) { if (G.res[k] < cost[k]) return false; }
  for (var k2 in cost) G.res[k2] -= cost[k2];
  return true;
}
function costText(cost) {
  var map = { energy: '⚡', matter: '⬢', food: '🌿', sci: '🔬', infl: '🕊', fuel: '⛽' };
  var s = [];
  for (var k in cost) s.push(map[k] + cost[k]);
  return s.join(' ');
}

/* ---------- туман ---------- */
function reveal(q, r, rad) {
  for (var i = -rad; i <= rad; i++) {
    for (var j = -rad; j <= rad; j++) {
      if (Math.abs(i + j) > rad) continue;
      var k = hexKey(q + i, r + j);
      if (G.map.map[k]) { G.fog.visible[k] = 1; G.fog.explored[k] = 1; }
    }
  }
}

function recomputeFog() {
  G.fog.visible = {};
  myCities().forEach(function (c) { reveal(c.q, c.r, c.ark ? 4 : 3); });
  G.units.forEach(function (u) { reveal(u.q, u.r, 2 + (UNITS[u.type].sight || 0)); });
  updateFogMeshes();
  applyFogToUnits();
}

/* ---------- ход ---------- */
function endTurn() {
  if (!G || G.paused) return;
  var t = totalYields();
  G.res.energy += Math.round(t.energy) - (t.upkeep || 0);
  G.res.matter += Math.round(t.matter);
  G.res.food += Math.round(t.food);
  G.res.sci += Math.round(t.sci);
  G.res.infl += Math.round(t.infl);
  G.res.fuel += Math.round(t.fuel);
  if (G.res.energy < 0) G.res.energy = 0;

  myCities().forEach(function (c) {
    var y = cityYields(c);
    c.foodStore += y.food - c.pop * 1.0;
    var need = (8 + 5 * c.pop) * 2.2 * (hasTech('terraform') ? 0.7 : 1) * edictMod('growth');
    if (c.foodStore >= need) {
      c.foodStore = 0; c.pop++;
      toast('👥 ' + c.name + ': население ' + c.pop);
    }
    if (c.foodStore < 0) c.foodStore = 0;
    if (c.ark) { c.hp = Math.min(c.maxHp, c.hp + 4); }
  });

  G.units.forEach(function (u) { u.mp = u.move; u.anim = null; });

  G.turn++;
  aiTurn();
  nativeTurn();
  raiderTurn();
  maybeEvent();
  recomputeFog();
  refreshDecor();
  refreshTerritory();
  respawnAnimals();
  checkEpoch();
  updateHUD();
  if (selUnit) { selUnit = null; drawHighlights(); updateUnitBar(); }
  saveGame();
}

/* ---------- строительство ---------- */
function buildInSlot(cityId, slotIdx, type) {
  var c = G.cities.filter(function (x) { return x.id === cityId; })[0];
  if (!c || c.owner !== 'me') return;
  var B = BUILD[type];
  if (!pay(B.cost)) { toast('❌ Не хватает: ' + costText(B.cost)); return; }
  if (c.slots[slotIdx]) { toast('Слот занят'); return; }
  c.slots[slotIdx] = { type: type, lvl: 1 };
  if (B.hp) { c.maxHp += B.hp; c.hp += B.hp; }
  rebuildCityMesh(c);
  toast('🏗 ' + B.name + ' построен');
  updateHUD();
  if (G.sheetKind === 'city') openCity(cityId);
  saveGame();
}

function upgradeToCity(cityId) {
  var c = G.cities.filter(function (x) { return x.id === cityId; })[0];
  if (!c || c.type !== 'outpost') return;
  if (!hasTech('colony')) { toast('🔬 Нужна технология «Колонизация»'); return; }
  var cost = { matter: 60, energy: 30 };
  if (!pay(cost)) { toast('❌ Не хватает: ' + costText(cost)); return; }
  c.type = 'city'; c.maxSlots = 5; c.slots = c.slots.concat([null, null, null]);
  c.maxHp = 160; c.hp = Math.min(160, c.hp + 40);
  rebuildCityMesh(c);
  toast('🏙 ' + c.name + ' — теперь город');
  updateHUD();
  if (G.sheetKind === 'city') openCity(cityId);
}

function trainUnit(type) {
  var U = UNITS[type];
  if (!pay(U.cost)) { toast('❌ Не хватает: ' + costText(U.cost)); return; }
  var ark = myArk();
  var spot = freeAdjacent(ark.q, ark.r);
  if (!spot) { toast('Нет места рядом с Ковчегом'); return; }
  var u = makeUnit(type, spot.q, spot.r);
  G.units.push(u);
  syncUnits();
  recomputeFog();
  toast('⚔️ ' + U.name + ' готов');
  updateHUD();
}

function foundCity(unit) {
  if (!unit || unit.type !== 'colonist') return;
  var t = G.map.map[hexKey(unit.q, unit.r)];
  if (!t || t.terr === 'water' || t.terr === 'mountain' || t.terr === 'lava') { toast('Здесь не построить'); return; }
  if (cityAt(unit.q, unit.r)) { toast('Здесь уже поселение'); return; }
  var near = G.cities.some(function (c) { return hexDist(c, unit) < 2; });
  if (near) { toast('Слишком близко к другому поселению'); return; }
  var cost = { matter: 30, food: 20 };
  if (!pay(cost)) { toast('❌ Нужно: ' + costText(cost)); return; }
  var name = NAMES[(G.cities.length * 3) % NAMES.length];
  var c = makeCity({ q: unit.q, r: unit.r }, 'me', name);
  G.cities.push(c);
  buildCityMesh(c, G.worldCenter);
  removeUnit(unit);
  recomputeFog();
  refreshTerritory(true);
  playFoundFx(c);
  toast('⛺ Поселение «' + name + '» — земля вокруг теперь наша');
  updateHUD();
  saveGame();
}

function respawnAnimals() {
  if (!G.animalRespawn || !G.animalRespawn.length) return;
  var due = G.animalRespawn.filter(function (r) { return r.turn <= G.turn; });
  if (!due.length) return;
  G.animalRespawn = G.animalRespawn.filter(function (r) { return r.turn > G.turn; });
  due.forEach(function (r) {
    var home = myArk() || G.cities[0];
    var cands = G.map.tiles.filter(function (t) {
      return (t.terr === 'plain' || t.terr === 'desert' || t.terr === 'forest') &&
        !t.city && !t.imp && home && hexDist(t, home) <= 7;
    });
    if (!cands.length) return;
    var st = pick(cands);
    var a = r.kind === 'horse' ? makeHorse() : makeDeer();
    var w = hexToWorld(st.q, st.r);
    a.position.set(w.x - G.worldCenter.x, tileTopY(st) + 0.02, w.z - G.worldCenter.z);
    a.scale.setScalar(r.kind === 'horse' ? 1.25 : 1.05);
    a.userData = { q: st.q, r: st.r, tx: a.position.x, tz: a.position.z, wait: 1, legPh: rnd(0, 6), kind: r.kind, threat: null };
    lifeGroup.add(a); ANIMALS.push(a);
  });
}

function huntAnimal(a) {
  var d = a.userData;
  var f = d.kind === 'horse' ? 11 : 7, m = d.kind === 'horse' ? 5 : 3;
  G.res.food += f; G.res.matter += m;
  toast('🏹 Охота на ' + (d.kind === 'horse' ? 'табун' : 'оленя') + ': +' + f + ' 🌿 +' + m + ' ⬢');
  if (a.parent) a.parent.remove(a);
  var i = ANIMALS.indexOf(a);
  if (i >= 0) ANIMALS.splice(i, 1);
  (G.animalRespawn = G.animalRespawn || []).push({ turn: G.turn + 3, kind: d.kind });
  updateHUD(); saveGame();
}

function rebuildWorldKeepCamera() {
  var tx = camTarget.x, tz = camTarget.z, z = camZoom, yaw = camYaw;
  var keep = selUnit;
  buildWorld();
  camTarget.set(tx, 0, tz); camZoom = z; camYaw = yaw;
  fitCamera(); applyCamera();
  if (keep && G.units.indexOf(keep) >= 0) { selUnit = keep; drawHighlights(); updateUnitBar(); }
}

function terraformTile(key) {
  var u = selUnit;
  if (!u || u.type !== 'engineer') { toast('Нужен инженер'); return; }
  var tf = TERRAFORM[key];
  if (!tf) return;
  var t = G.map.map[hexKey(u.q, u.r)];
  if (!t || t.terr !== key) { toast('Не тот гекс'); return; }
  if (t.imp) { toast('Сначала снеси постройку'); return; }
  if (!pay(tf.cost)) { toast('❌ Нужно: ' + costText(tf.cost)); return; }
  t.terr = tf.to; t.v = 0.5;
  rebuildWorldKeepCamera();
  refreshTerritory(true);
  toast('🚜 ' + tf.name + ' — ' + tf.desc);
  updateHUD(); saveGame();
}

function buildImprovement(key) {
  var u = selUnit;
  if (!u || u.type !== 'engineer') { toast('Нужен инженер'); return; }
  var I = IMP[key];
  if (!I) return;
  var t = G.map.map[hexKey(u.q, u.r)];
  if (!t || I.terr.indexOf(t.terr) < 0) { toast('Здесь нельзя строить это'); return; }
  if (t.imp) { toast('Здесь уже постройка'); return; }
  if (!pay(I.cost)) { toast('❌ Нужно: ' + costText(I.cost)); return; }
  t.imp = key;
  refreshImprovements();
  refreshTerritory(true);
  toast('🏗 ' + I.name + ' построена · ' + I.desc + ' каждый ход (в радиусе города)');
  updateHUD(); saveGame();
}

function checkEpoch() {
  var e = epochIdx();
  if (G.epoch === undefined) G.epoch = 0;
  if (e > G.epoch) {
    G.epoch = e;
    G.legacy += 5 * e;
    bigToast('⏫ ЭПОХА: ' + EPOCHS[e].name, EPOCHS[e].hint + ' · +' + 5 * e + ' ✦');
    toast('Открыты новые постройки — смотри в город');
    updateHUD();
    saveGame();
  }
}

function removeUnit(u) {
  var i = G.units.indexOf(u);
  if (i >= 0) G.units.splice(i, 1);
  if (u.mesh) { u.mesh.parent && u.mesh.parent.remove(u.mesh); u.mesh = null; }
  if (selUnit === u) { selUnit = null; drawHighlights(); updateUnitBar(); }
}

/* ---------- движение и бой ---------- */
function passable(t, u) {
  if (!t) return false;
  var b = BIOME[t.terr];
  if (b.move >= 99) return false;
  return true;
}
function moveCost(t) { return BIOME[t.terr].move; }

function reachable(u) {
  var out = [], seen = {}, frontier = [{ q: u.q, r: u.r, c: 0 }];
  seen[hexKey(u.q, u.r)] = 0;
  while (frontier.length) {
    var cur = frontier.shift();
    NB.forEach(function (d) {
      var nq = cur.q + d[0], nr = cur.r + d[1];
      var k = hexKey(nq, nr);
      var t = G.map.map[k];
      if (!t || seen[k] !== undefined) return;
      var occ = unitAt(nq, nr);
      var cst = cur.c + moveCost(t);
      if (occ || !passable(t, u) || cst > u.mp) return;
      seen[k] = cst;
      t.__c = cst;
      out.push(t);
      frontier.push({ q: nq, r: nr, c: cst });
    });
  }
  return out;
}

function moveUnit(u, t) {
  var dist = hexDist(u, t);
  var cost = t.__c || dist;
  if (u.mp <= 0) { toast('Нет хода'); return; }
  u.anim = { fq: u.q, fr: u.r, tq: t.q, tr: t.r, dur: 0.22 + dist * 0.12, t: 0 };
  u.q = t.q; u.r = t.r;
  u.mp = Math.max(0, u.mp - cost);
  recomputeFog();
  drawHighlights();
  updateUnitBar();
}

function attackRange(u) { return u.range || 1; }

function attack(a, t) {
  var dmg = Math.max(1, Math.round((a.atk * (hasTech('weapons') ? 1.25 : 1) - (t.armor || 0)) * rnd(0.9, 1.1)));
  t.hp -= dmg;
  spawnFx(t, dmg);
  playHit();
  if (t.hp <= 0) {
    if (t.side === 'me') {
      toast('💀 ' + UNITS[t.type].name + ' погиб');
      removeUnit(t);
    } else {
      var i = G.raiders.indexOf(t);
      if (i >= 0) G.raiders.splice(i, 1);
      if (t.mesh) { t.mesh.parent && t.mesh.parent.remove(t.mesh); t.mesh = null; }
      toast('☠️ Враг уничтожен');
      G.res.matter += 5;
    }
  } else if (t.mesh) {
    var k = clamp(t.hp / t.maxHp, 0.05, 1);
    if (t.mesh.userData.bar) { t.mesh.userData.bar.scale.x = k; t.mesh.userData.bar.position.x = -(1 - k) * 0.58; }
  }
  a.mp = 0;
  updateHUD();
}

function attackCity(u, c) {
  var mod = hasTech('siege') ? 1.5 : 1;
  var dmg = Math.max(1, Math.round((u.atk * 0.8 * mod - 2) * rnd(0.9, 1.1)));
  c.hp -= dmg;
  toast('💥 ' + c.name + ': −' + dmg);
  if (c.hp <= 0) {
    if (c.owner === 'ai' || c.owner === 'native') {
      captureCity(c);
    }
  }
  u.mp = 0;
  updateHUD();
}

function captureCity(c) {
  if (c.owner === 'ai') {
    c.owner = 'me'; c.name = 'Трофей-' + (G.cities.length);
    c.hp = 60; c.maxHp = 120;
    toast('🏴 Город захвачен!');
  } else if (c.owner === 'native') {
    G.natives[c.nativeIdx].trust -= 40;
    toast('🏴 Стойбище разорено. Доверие ' + G.natives[c.nativeIdx].name + ': ' + G.natives[c.nativeIdx].trust);
    var idx = G.cities.indexOf(c);
    if (idx >= 0) G.cities.splice(idx, 1);
    if (c.mesh) { c.mesh.parent && c.mesh.parent.remove(c.mesh); }
    return;
  }
  rebuildCityMesh(c);
  refreshTerritory(true);
  updateHUD();
  recomputeFog();
  saveGame();
}

/* ---------- наследие ---------- */
function legacyValue(c) {
  var v = 5 + 2 * c.pop + 1.5 * (c.slots || []).filter(Boolean).length + 0.5 * (G.turn - (c.founded || 1)) * 0.5;
  var monum = (c.slots || []).some(function (s) { return s && s.type === 'monum'; });
  if (monum) v *= 1.5;
  return Math.round(v);
}

function abandonCity(cityId) {
  var c = G.cities.filter(function (x) { return x.id === cityId; })[0];
  if (!c || c.ark) return;
  var pts = legacyValue(c);
  G.legacy += pts;
  c.owner = 'auto';
  c.name = c.name;
  c.hp = Math.max(40, c.hp);
  rebuildCityMesh(c);
  refreshTerritory(true);
  var pool = shuffle(EDICTS.filter(function (e) { return G.edicts.indexOf(e.id) < 0; })).slice(0, 3);
  if (!pool.length) pool = shuffle(EDICTS).slice(0, 3);
  G.pendingEdicts = pool;
  G.pendingLegacy = pts;
  closeSheet();
  showEdictChoice(pool, pts);
  updateHUD();
  saveGame();
}

function takeEdict(id) {
  G.edicts.push(id);
  var e = EDICTS.filter(function (x) { return x.id === id; })[0];
  toast('✦ Наследие: ' + e.name);
  updateHUD();
  saveGame();
}

/* ---------- ИИ ---------- */
function aiTurn() {
  var ai = G.ai[0];
  if (ai.defeated) return;
  ai.power += 1;
  var rival = G.cities.filter(function (c) { return c.owner === 'ai'; })[0];
  if (!rival) { ai.defeated = true; return; }
  if (G.turn % 5 === 0 && G.raiders.length < 3) {
    var spot = freeAdjacent(rival.q, rival.r);
    if (spot) {
      var u = { type: 'inf', side: 'foe', q: spot.q, r: spot.r, hp: 60 + ai.power * 4, maxHp: 60 + ai.power * 4, atk: 14 + ai.power, armor: 2, range: 1, mp: 2, face: 0, anim: null, hitT: 0 };
      G.raiders.push(u);
      syncUnits();
      toast('🔻 Легион Стигий выслал отряд');
    }
  }
}

function raiderTurn() {
  if (!G.raiders.length) return;
  G.raiders.forEach(function (r) {
    var target = null, best = 99;
    myCities().forEach(function (c) {
      var d = hexDist(r, c);
      if (d < best) { best = d; target = c; }
    });
    if (!target) return;
    var moved = false;
    for (var step = 0; step < 2; step++) {
      var bestT = null, bestD = best;
      NB.forEach(function (d) {
        var nq = r.q + d[0], nr = r.r + d[1];
        var t = G.map.map[hexKey(nq, nr)];
        if (!t || !passable(t) || unitAt(nq, nr)) return;
        var dd = hexDist({ q: nq, r: nr }, target);
        if (dd < bestD) { bestD = dd; bestT = t; }
      });
      if (bestT) {
        r.anim = { fq: r.q, fr: r.r, tq: bestT.q, tr: bestT.r, dur: 0.5, t: 0 };
        r.q = bestT.q; r.r = bestT.r; moved = true;
      }
    }
    if (hexDist(r, target) <= 1) {
      target.hp -= 8;
      toast('💢 ' + target.name + ' атакован (прочность ' + Math.max(0, Math.round(target.hp)) + ')');
      if (target.hp <= 0 && !target.ark) {
        toast('💀 ' + target.name + ' разрушен');
        var i = G.cities.indexOf(target);
        if (i >= 0) G.cities.splice(i, 1);
        if (target.mesh) target.mesh.parent && target.mesh.parent.remove(target.mesh);
      }
    }
  });
  syncUnits();
}

function nativeTurn() {
  G.natives.forEach(function (n, idx) {
    if (n.trust < -20 && G.turn % 6 === 0) {
      var camp = G.cities.filter(function (c) { return c.nativeIdx === idx; })[0];
      if (!camp) return;
      var spot = freeAdjacent(camp.q, camp.r);
      if (spot && G.raiders.length < 3) {
        var u = { type: 'inf', side: 'foe', q: spot.q, r: spot.r, hp: 45, maxHp: 45, atk: 11, armor: 1, range: 1, mp: 2, face: 0, anim: null, hitT: 0 };
        G.raiders.push(u);
        toast('🔥 ' + n.name + ' вышли на тропу войны');
      }
    }
  });
  syncUnits();
}

/* ---------- дипломатия ---------- */
function gift(faction) {
  if (!pay({ infl: 5 })) { toast('❌ Нужно 🕊5'); return; }
  faction.trust = clamp(faction.trust + 15, -100, 100);
  toast('🎁 Подарок принят. Доверие: ' + faction.trust);
  updateHUD();
}

function pact(faction) {
  if (!pay({ infl: 10 })) { toast('❌ Нужно 🕊10'); return; }
  faction.trust = clamp(faction.trust + 10, -100, 100);
  faction.pact = true;
  toast('🤝 Пакт подписан. Доверие: ' + faction.trust);
  updateHUD();
}

function declareWar(faction) {
  faction.trust = clamp(faction.trust - 40, -100, 100);
  faction.pact = false;
  faction.war = true;
  toast('⚔️ Война объявлена: ' + faction.name);
  updateHUD();
}

function tradeNative(idx) {
  var n = G.natives[idx];
  if (n.trust < 0) { toast('Торговля недоступна: доверие ниже 0'); return; }
  if (G.res.matter < 15) { toast('❌ Нужно ⬢15'); return; }
  G.res.matter -= 15;
  G.res.food += 20;
  toast('🌿 Верданы дали 20 биомассы за 15 материи');
  updateHUD();
}

/* ---------- технологии ---------- */
function researchTech(id) {
  var T = TECHS[id];
  if (hasTech(id)) return;
  var ok = T.req.every(function (r) { return hasTech(r); });
  if (!ok) { toast('🔒 Сначала: ' + T.req.map(function (r) { return TECHS[r].name; }).join(', ')); return; }
  if (G.res.sci < T.cost) { toast('❌ Нужно 🔬' + T.cost); return; }
  G.res.sci -= T.cost;
  G.techs.push(id);
  toast('🔬 Открыто: ' + T.name);
  updateHUD();
  if (G.sheetKind === 'tech') openTech();
  saveGame();
}

/* ---------- события и катаклизмы ---------- */
function maybeEvent() {
  if (G.turn % 4 !== 0) return;
  var list = planet().hazards;
  var h = pick(list);
  applyHazard(h);
}

function applyHazard(h) {
  var H = HAZARDS[h];
  if (!H) return;
  var changed = false;
  if (h === 'bloom') {
    var cands = G.map.tiles.filter(function (t) { return t.terr === 'plain' && !t.city; });
    for (var i = 0; i < 3 && cands.length; i++) {
      var t = pick(cands); t.terr = 'forest'; changed = true;
    }
  } else if (h === 'drought') {
    var c2 = G.map.tiles.filter(function (t) { return t.terr === 'plain' && !t.city; });
    for (var j = 0; j < 3 && c2.length; j++) { var t2 = pick(c2); t2.terr = 'desert'; changed = true; }
  } else if (h === 'eruption') {
    var c3 = G.map.tiles.filter(function (t) { return t.terr === 'hills' && !t.city; });
    for (var k = 0; k < 2 && c3.length; k++) { var t3 = pick(c3); t3.terr = 'lava'; changed = true; }
  } else if (h === 'frost') {
    var c4 = G.map.tiles.filter(function (t) { return t.terr === 'water'; });
    for (var l = 0; l < 4 && c4.length; l++) { var t4 = pick(c4); t4.terr = 'ice'; changed = true; }
  } else if (h === 'meteor') {
    var c5 = G.map.tiles.filter(function (t) { return !t.city && t.terr !== 'water'; });
    if (c5.length) {
      var t5 = pick(c5);
      G.res.fuel += 12; G.res.matter += 15;
      floatAt(new THREE.Vector3(hexToWorld(t5.q, t5.r).x - G.worldCenter.x, 1, hexToWorld(t5.q, t5.r).z - G.worldCenter.z), '+12⛽ +15⬢', '#ffe6a0');
    }
  } else if (h === 'quake') {
    myCities().forEach(function (c) { c.hp = Math.max(10, c.hp - 20); });
  } else if (h === 'spores') {
    G.units.forEach(function (u) { u.hp = Math.max(1, u.hp - 8); });
    syncUnits();
  } else if (h === 'storm' || h === 'blizzard') {
    G.units.forEach(function (u) { u.mp = 0; });
  }
  if (changed) refreshTerrain();
  toast(H.icon + ' ' + H.name + ': ' + H.desc);
  updateHUD();
}

function refreshTerrain() {
  if (tileGroup) clearGroup(tileGroup);
  tileGroup = new THREE.Group();
  scene.add(tileGroup);
  var base = new THREE.Mesh(new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 1 }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.7; base.receiveShadow = true;
  tileGroup.add(base);
  tileMeshes = [];
  buildTiles(G.worldCenter);
  buildFogMeshes(G.worldCenter);
  if (decorGroup) clearGroup(decorGroup);
  decorGroup = new THREE.Group();
  scene.add(decorGroup);
  buildDecor(G.worldCenter);
  updateFogMeshes();
}

/* ---------- кампания ---------- */
function buildBeacon() {
  if (G.beacon) return;
  var cost = { matter: 150, energy: 120, sci: 80 };
  if (!pay(cost)) { toast('❌ Нужно: ' + costText(cost)); return; }
  G.beacon = true;
  toast('🗼 МАЯК готов! Можно лететь дальше.');
  updateHUD();
  saveGame();
}

function nextPlanets() {
  var avail = PLANETS.map(function (p, i) { return i; }).filter(function (i) { return G.campaign.indexOf(i) < 0; });
  return shuffle(avail).slice(0, 2);
}

function launchTo(idx) {
  var camp = G.campaign.concat([idx]);
  var legacy = G.legacy, edicts = G.edicts.slice(), techs = G.techs.slice();
  newGame(idx, camp);
  G.legacy = legacy; G.edicts = edicts; G.techs = techs;
  updateHUD();
  toast('🚀 Высадка: ' + planet().name);
  saveGame();
}

/* ---------- сохранение ---------- */
function saveGame() {
  try {
    var data = {
      turn: G.turn, planetIdx: G.planetIdx, campaign: G.campaign,
      res: G.res, legacy: G.legacy, edicts: G.edicts, techs: G.techs,
      cities: G.cities.map(function (c) { return { id: c.id, q: c.q, r: c.r, owner: c.owner, name: c.name, type: c.type, maxSlots: c.maxSlots, slots: c.slots, hp: c.hp, maxHp: c.maxHp, pop: c.pop, foodStore: c.foodStore, ark: c.ark, aiIdx: c.aiIdx, nativeIdx: c.nativeIdx }; }),
      units: G.units.map(function (u) { return { type: u.type, q: u.q, r: u.r, hp: u.hp, maxHp: u.maxHp }; }),
      raiders: G.raiders.map(function (u) { return { type: u.type, q: u.q, r: u.r, hp: u.hp, maxHp: u.maxHp, atk: u.atk, armor: u.armor, range: u.range }; }),
      ai: G.ai, natives: G.natives, beacon: G.beacon,
      explored: Object.keys(G.fog.explored),
      map: G.map.tiles.map(function (t) { return t.terr; }),
      imps: G.map.tiles.map(function (t) { return t.imp || ''; }),
      epoch: G.epoch || 0,
      seed: G.map.seed
    };
    localStorage.setItem('ark_save_v1', JSON.stringify(data));
  } catch (e) { }
}

function loadGame() {
  try {
    var raw = localStorage.getItem('ark_save_v1');
    if (!raw) return false;
    var d = JSON.parse(raw);
    newGame(d.planetIdx, d.campaign);
    G.turn = d.turn; G.res = d.res; G.legacy = d.legacy; G.edicts = d.edicts; G.techs = d.techs;
    G.ai = d.ai; G.natives = d.natives; G.beacon = d.beacon;
    G.map.tiles.forEach(function (t, i) { if (d.map[i]) t.terr = d.map[i]; if (d.imps && d.imps[i]) t.imp = d.imps[i]; });
    G.epoch = d.epoch || 0;
    G.cities = d.cities;
    G.cities.forEach(function (c) { if (c.ark) G.arkId = c.id; });
    G.units = d.units.map(function (u) { var m = makeUnit(u.type, u.q, u.r); m.hp = u.hp; m.maxHp = u.maxHp; return m; });
    G.raiders = d.raiders.map(function (u) {
      return { type: u.type, side: 'foe', q: u.q, r: u.r, hp: u.hp, maxHp: u.maxHp, atk: u.atk, armor: u.armor, range: u.range, mp: 2, face: 0, anim: null, hitT: 0 };
    });
    G.fog.explored = {}; (d.explored || []).forEach(function (k) { G.fog.explored[k] = 1; });
    G.fog.visible = {};
    initMaterials();
    buildWorld();
    recomputeFog();
    updateHUD();
    return true;
  } catch (e) { return false; }
}

function hasSave() {
  try { return !!localStorage.getItem('ark_save_v1'); } catch (e) { return false; }
}
