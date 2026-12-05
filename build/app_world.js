/* ================= КОВЧЕГ — мир ================= */
var BCOL = {
  gen: 0xffd24a, smelt: 0x9aa4b2, hydro: 0x62c07a, lab: 0x5a8fd8, emb: 0xb07ad0,
  wall: 0x8a94a4, barrack: 0xd05a4a, drill: 0xe08a3a, monum: 0xffcf6a, med: 0x5ad0c0
};
var BIRDS = [], ANIMALS = [], CLOUDS = [], animalScan = 0;
var selUnit = null, reachTiles = [], hlGroup = null;

function windify(mat, amp, speed) {
  mat.onBeforeCompile = function (shader) {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uAmp = { value: amp };
    shader.uniforms.uSpeed = { value: speed };
    shader.vertexShader = 'uniform float uTime;uniform float uAmp;uniform float uSpeed;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', [
      '#include <begin_vertex>',
      '#ifdef USE_INSTANCING',
      '  float wph = instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.6;',
      '#else',
      '  float wph = 0.0;',
      '#endif',
      '  float wsw = sin(uTime * uSpeed + wph);',
      '  float wamt = uAmp * max(position.y + 0.5, 0.0);',
      '  transformed.x += wsw * wamt;',
      '  transformed.z += cos(uTime * uSpeed * 0.75 + wph) * wamt * 0.6;'
    ].join('\n'));
    mat.userData.shader = shader;
  };
  mat.customProgramCacheKey = function () { return 'wind' + amp + '_' + speed; };
}

function initMaterials() {
  var pal = planet().pal;
  waterMats = [];
  MAT.tile = {}; MAT.rim = {};
  Object.keys(BIOME).forEach(function (k) {
    var c = pal[k] || [0x9a9a9a, 0x6a6a6a];
    var top = new THREE.Color(c[0]);
    var side = top.clone().lerp(new THREE.Color(0xffffff), 0.22);
    var rim = top.clone().lerp(new THREE.Color(0xffffff), 0.34);
    MAT.tile[k] = [
      new THREE.MeshStandardMaterial({ color: side, roughness: 0.92, metalness: 0.02, flatShading: true }),
      new THREE.MeshStandardMaterial({
        color: c[0], roughness: k === 'water' ? 0.24 : 0.86,
        metalness: k === 'water' ? 0.32 : 0.02, flatShading: true,
        emissive: k === 'water' ? new THREE.Color(0x2a90c0) : (k === 'lava' ? new THREE.Color(0xc03000) : new THREE.Color(0x000000)),
        emissiveIntensity: k === 'water' ? 0.3 : (k === 'lava' ? 0.65 : 0)
      })
    ];
    MAT.rim[k] = new THREE.MeshBasicMaterial({ color: rim });
    if (k === 'water') {
      if (!MAT.caustics) MAT.caustics = makeCausticsTex();
      var wm = MAT.tile[k][1];
      wm.emissiveMap = MAT.caustics;
      wm.emissive = new THREE.Color(0x9fe8ff);
      wm.emissiveIntensity = 0.34;
      waterMats.push(wm);
    }
  });
  MAT.tree = new THREE.MeshStandardMaterial({ color: G.planetIdx === 1 ? 0x3f8a80 : (G.planetIdx === 2 ? 0x5a7a34 : 0x3fa83c), roughness: 0.85, flatShading: true });
  windify(MAT.tree, 0.05, 1.4);
  MAT.grass = new THREE.MeshStandardMaterial({ color: G.planetIdx === 1 ? 0xd8ecf6 : 0x86cc4a, roughness: 1, flatShading: true });
  windify(MAT.grass, 0.15, 2.1);
  MAT.trunk = new THREE.MeshStandardMaterial({ color: 0x7a5432, roughness: 1 });
  MAT.rock = new THREE.MeshStandardMaterial({ color: 0x9a94a4, roughness: 1, flatShading: true });
  MAT.gold = new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0x8a5a00, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.7 });
  MAT.crop = new THREE.MeshStandardMaterial({ color: 0xffd85a, roughness: 0.9, flatShading: true });
  MAT.castleStone = new THREE.MeshStandardMaterial({ color: 0xf6f2e6, roughness: 0.72, flatShading: true });
  MAT.castleRoof = new THREE.MeshStandardMaterial({ color: 0xd8402a, roughness: 0.62, emissive: 0x3a0d06, emissiveIntensity: 0.35 });
  MAT.castleRoofFoe = new THREE.MeshStandardMaterial({ color: 0x8f2f2f, roughness: 0.7, emissive: 0x2a0808, emissiveIntensity: 0.4 });
  MAT.castleDark = new THREE.MeshStandardMaterial({ color: 0x5a4a42, roughness: 0.9 });
  MAT.tent = new THREE.MeshStandardMaterial({ color: 0xd8b878, roughness: 0.95, flatShading: true });
  MAT.island = new THREE.MeshStandardMaterial({ color: 0xead9ae, roughness: 1, flatShading: true });
  MAT.foam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
  MAT.fogDark = new THREE.MeshBasicMaterial({ color: 0xcfe4f2 });
  MAT.fogDim = new THREE.MeshBasicMaterial({ color: 0x86aecb, transparent: true, opacity: 0.22, depthWrite: false });
}

function clearGroup(g) {
  if (!g) return;
  scene.remove(g);
  g.traverse(function (o) {
    if (o.geometry) o.geometry.dispose();
    if (o.material && !Array.isArray(o.material) && o.material.__shared !== true) o.material.dispose();
  });
}
[MAT.tree, MAT.grass, MAT.rock, MAT.trunk, MAT.gold, MAT.crop, MAT.fogDark, MAT.fogDim, MAT.castleStone, MAT.castleRoof, MAT.castleRoofFoe, MAT.castleDark, MAT.tent, MAT.island, MAT.foam].forEach(function (m) { if (m) m.__shared = true; });

function tileTopY(t) { return BIOME[t.terr].h * (0.9 + t.v * 0.25) - 0.55; }

function mergeIndexed(entries, flat) {
  var pos = [], nor = [], buckets = {}, voff = 0;
  entries.forEach(function (e) {
    var g = e.geo.clone();
    if (flat) g.clearGroups();
    if (e.m) g.applyMatrix4(e.m);
    var p = g.attributes.position.array, n = g.attributes.normal.array;
    for (var i = 0; i < p.length; i++) pos.push(p[i]);
    for (var i = 0; i < n.length; i++) nor.push(n[i]);
    var ix = g.index ? g.index.array : null;
    var groups = (g.groups && g.groups.length) ? g.groups : [{ start: 0, count: ix ? ix.length : (p.length / 3), materialIndex: 0 }];
    groups.forEach(function (gr) {
      var b = buckets[gr.materialIndex] || (buckets[gr.materialIndex] = []);
      for (var j = gr.start; j < gr.start + gr.count; j++) b.push((ix ? ix[j] : j) + voff);
    });
    voff += p.length / 3;
    g.dispose();
  });
  var out = [];
  Object.keys(buckets).forEach(function (mi) {
    var bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    bg.setIndex(buckets[mi]);
    out.push({ geo: bg, mi: parseInt(mi, 10) });
  });
  return out;
}

function worldToHex(x, z) {
  var q = (2 / 3 * x) / CFG.HEX;
  var r = (-1 / 3 * x + Math.sqrt(3) / 3 * z) / CFG.HEX;
  var s = -q - r;
  var rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
  var dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return { q: rq, r: rr };
}

/* ---------- сборка мира ---------- */
function buildWorld() {
  [tileGroup, decorGroup, cityGroup, unitGroup, impGroup, lifeGroup, hlGroup].forEach(function (g) { if (g) clearGroup(g); });
  hlGroup = null; selUnit = null;
  tileMeshes = []; BIRDS = []; ANIMALS = []; CLOUDS = [];
  fogDark = null; fogDim = null;

  var center = hexToWorld(G.map.start.q, G.map.start.r);
  G.worldCenter = center;

  tileGroup = new THREE.Group();
  decorGroup = new THREE.Group();
  cityGroup = new THREE.Group();
  lifeGroup = new THREE.Group();
  impGroup = new THREE.Group();
  scene.add(tileGroup); scene.add(decorGroup); scene.add(cityGroup); scene.add(lifeGroup); scene.add(impGroup);

  var base = new THREE.Mesh(new THREE.PlaneGeometry(320, 320),
    new THREE.MeshStandardMaterial({ color: 0x5fb4d4, roughness: 1 }));
  base.rotation.x = -Math.PI / 2; base.position.y = -2.52; base.receiveShadow = true;
  tileGroup.add(base);

  buildTiles(center);
  buildFogMeshes(center);
  buildDecor(center);
  buildCities(center);
  refreshImprovements();
  buildSkyLife(center);
  syncUnits();
  refreshCameraBase();
}

function makeCausticsTex() {
  var c = document.createElement('canvas');
  c.width = c.height = 128;
  var g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  for (var i = 0; i < 24; i++) {
    var x = rnd(0, 128), y = rnd(0, 128), r = rnd(9, 26);
    for (var dx = -128; dx <= 128; dx += 128) for (var dy = -128; dy <= 128; dy += 128) {
      var grd = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.65)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(x + dx, y + dy, r, 0, 6.283); g.fill();
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function buildTiles(center) {
  var buckets = {}, rims = {}, foams = [], islands = [];
  var hexGeoCache = {}, rimGeoCache = {}, islandGeoCache = {};
  var islandGeo = new THREE.CylinderGeometry(CFG.HEX * 0.99, CFG.HEX * 0.74, 1.9, 6, 1);
  var foamGeo = new THREE.RingGeometry(0.82, 0.95, 6, 1);
  G.map.tiles.forEach(function (t) {
    var h = BIOME[t.terr].h * (0.9 + t.v * 0.25);
    var key = h.toFixed(2);
    if (!hexGeoCache[key]) hexGeoCache[key] = new THREE.CylinderGeometry(CFG.HEX * 0.945, CFG.HEX * 0.945, h, 6, 1);
    if (!rimGeoCache[key]) rimGeoCache[key] = new THREE.CylinderGeometry(CFG.HEX * 0.965, CFG.HEX * 0.965, 0.2, 6, 1, true);
    var w = hexToWorld(t.q, t.r);
    var mtx = new THREE.Matrix4().makeTranslation(w.x - center.x, h / 2 - 0.55, w.z - center.z);
    mtx.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 6));
    (buckets[t.terr] = buckets[t.terr] || []).push({ geo: hexGeoCache[key], m: mtx });
    var mtxR = new THREE.Matrix4().makeTranslation(w.x - center.x, h - 0.55 - 0.1, w.z - center.z);
    mtxR.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 6));
    (rims[t.terr] = rims[t.terr] || []).push({ geo: rimGeoCache[key], m: mtxR });

    var mtxI = new THREE.Matrix4().makeTranslation(w.x - center.x, -1.55, w.z - center.z);
    mtxI.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 6));
    islands.push({ geo: islandGeo, m: mtxI });

    if (t.terr === 'water') {
      var shore = NB.some(function (d) {
        var n = G.map.map[hexKey(t.q + d[0], t.r + d[1])];
        return n && n.terr !== 'water';
      });
      if (shore) {
        var mtxF = new THREE.Matrix4().makeTranslation(w.x - center.x, h - 0.55 + 0.02, w.z - center.z);
        mtxF.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 6));
        mtxF.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
        foams.push({ geo: foamGeo, m: mtxF });
      }
    }
  });
  Object.keys(buckets).forEach(function (k) {
    mergeIndexed(buckets[k]).forEach(function (part) {
      var mesh = new THREE.Mesh(part.geo, MAT.tile[k][part.mi] || MAT.tile[k][1]);
      mesh.receiveShadow = true;
      tileGroup.add(mesh);
      tileMeshes.push(mesh);
    });
  });
  Object.keys(rims).forEach(function (k) {
    var mesh = new THREE.Mesh(mergeIndexed(rims[k], true)[0].geo, MAT.rim[k]);
    tileGroup.add(mesh);
    tileMeshes.push(mesh);
  });
  var isl = new THREE.Mesh(mergeIndexed(islands, true)[0].geo, MAT.island);
  isl.receiveShadow = true;
  tileGroup.add(isl);
  if (foams.length) {
    var fm = new THREE.Mesh(mergeIndexed(foams, true)[0].geo, MAT.foam);
    fm.renderOrder = 2;
    tileGroup.add(fm);
    MAT.foam.opacity = 0.55;
  }
}

function buildFogMeshes(center) {
  var geo = new THREE.CylinderGeometry(CFG.HEX * 0.985, CFG.HEX * 0.985, 1, 6, 1);
  fogDark = new THREE.InstancedMesh(geo, MAT.fogDark, G.map.tiles.length);
  fogDim = new THREE.InstancedMesh(geo, MAT.fogDim, G.map.tiles.length);
  fogDark.count = 0; fogDim.count = 0;
  fogDark.frustumCulled = false; fogDim.frustumCulled = false;
  tileGroup.add(fogDark); tileGroup.add(fogDim);
  updateFogMeshes();
}

function updateFogMeshes() {
  if (!fogDark || !G.worldCenter) return;
  var center = G.worldCenter;
  var mtx = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6);
  var pos = new THREE.Vector3(), sc = new THREE.Vector3();
  var nd = 0, nm = 0;
  G.map.tiles.forEach(function (t) {
    var k = hexKey(t.q, t.r);
    var ex = G.fog.explored[k], vis = G.fog.visible[k];
    if (ex && vis) return;
    var h = BIOME[t.terr].h * (0.9 + t.v * 0.25);
    var w = hexToWorld(t.q, t.r);
    pos.set(w.x - center.x, (h - 1.1) / 2, w.z - center.z);
    sc.set(1, h + 0.1, 1);
    mtx.compose(pos, q, sc);
    if (!ex) fogDark.setMatrixAt(nd++, mtx); else fogDim.setMatrixAt(nm++, mtx);
  });
  fogDark.count = nd; fogDim.count = nm;
  fogDark.instanceMatrix.needsUpdate = true; fogDim.instanceMatrix.needsUpdate = true;
}

function refreshDecor() {
  if (!decorGroup) return;
  clearGroup(decorGroup);
  decorGroup = new THREE.Group();
  scene.add(decorGroup);
  buildDecor(G.worldCenter);
}

function buildDecor(center) {
  var forests = [], hills = [], plains = [], ices = [];
  G.map.tiles.forEach(function (t) {
    if (!G.fog.explored[hexKey(t.q, t.r)]) return;
    if (t.terr === 'forest') forests.push(t);
    else if (t.terr === 'hills') hills.push(t);
    else if (t.terr === 'plain' && !t.city) plains.push(t);
    else if (t.terr === 'ice') ices.push(t);
  });

  var treeGeo = new THREE.ConeGeometry(0.66, 2.1, 6);
  var trunkGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.5, 5);
  var n = Math.max(1, forests.length * 2);
  var trees = new THREE.InstancedMesh(treeGeo, MAT.tree, n);
  var trunks = new THREE.InstancedMesh(trunkGeo, MAT.trunk, n);
  trees.count = n; trunks.count = n;
  var mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  var idx = 0;
  forests.forEach(function (t) {
    var w = hexToWorld(t.q, t.r), y = tileTopY(t);
    for (var k = 0; k < 2; k++) {
      var s2 = rnd(0.8, 1.25);
      pos.set(w.x - center.x + rnd(-0.65, 0.65), y + 1.0 * s2, w.z - center.z + rnd(-0.65, 0.65));
      sc.set(s2, s2, s2); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28));
      mtx.compose(pos, q, sc); trees.setMatrixAt(idx, mtx);
      pos.y = y + 0.25 * s2; mtx.compose(pos, q, sc); trunks.setMatrixAt(idx, mtx);
      idx++;
    }
  });
  trees.instanceMatrix.needsUpdate = true; trunks.instanceMatrix.needsUpdate = true;
  trees.castShadow = true;
  decorGroup.add(trees); decorGroup.add(trunks);

  var rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
  var rocks = new THREE.InstancedMesh(rockGeo, MAT.rock, Math.max(1, hills.length));
  rocks.count = hills.length;
  var ri2 = 0;
  hills.forEach(function (t) {
    var w = hexToWorld(t.q, t.r), s2 = rnd(0.9, 1.35);
    pos.set(w.x - center.x + rnd(-0.4, 0.4), tileTopY(t) + 0.4 * s2, w.z - center.z + rnd(-0.4, 0.4));
    sc.set(s2, s2 * rnd(0.8, 1.2), s2); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28));
    mtx.compose(pos, q, sc); rocks.setMatrixAt(ri2++, mtx);
  });
  rocks.instanceMatrix.needsUpdate = true;
  rocks.castShadow = true;
  decorGroup.add(rocks);

  // золото на холмах
  var goldGeo = new THREE.OctahedronGeometry(0.22, 0);
  var golds = new THREE.InstancedMesh(goldGeo, MAT.gold, Math.max(1, hills.length));
  golds.count = hills.length;
  var gi0 = 0;
  hills.forEach(function (t) {
    var w = hexToWorld(t.q, t.r);
    pos.set(w.x - center.x + rnd(-0.6, 0.6), tileTopY(t) + 0.22, w.z - center.z + rnd(-0.6, 0.6));
    sc.set(1, rnd(0.8, 1.4), 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28));
    mtx.compose(pos, q, sc); golds.setMatrixAt(gi0++, mtx);
  });
  golds.instanceMatrix.needsUpdate = true;
  decorGroup.add(golds);

  // грядки на равнинах
  var cropGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  var cn = Math.max(1, plains.length * 4);
  var crops = new THREE.InstancedMesh(cropGeo, MAT.crop, cn);
  crops.count = cn;
  var ci = 0;
  plains.forEach(function (t) {
    var w = hexToWorld(t.q, t.r), y = tileTopY(t);
    var ox = rnd(-0.6, 0.6), oz = rnd(-0.6, 0.6);
    for (var k = 0; k < 4; k++) {
      pos.set(w.x - center.x + ox + (k % 2) * 0.34, y + 0.08, w.z - center.z + oz + Math.floor(k / 2) * 0.34);
      sc.set(1, 1, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0);
      mtx.compose(pos, q, sc); crops.setMatrixAt(ci++, mtx);
    }
  });
  crops.instanceMatrix.needsUpdate = true;
  decorGroup.add(crops);

  // горные пики
  var mtns = G.map.tiles.filter(function (t) { return t.terr === 'mountain' && G.fog.explored[hexKey(t.q, t.r)]; });
  var peakGeo = new THREE.ConeGeometry(0.82, 1.25, 5);
  var peaks = new THREE.InstancedMesh(peakGeo, MAT.rock, Math.max(1, mtns.length * 2));
  peaks.count = mtns.length * 2;
  var pi = 0;
  mtns.forEach(function (t) {
    var w = hexToWorld(t.q, t.r), y = tileTopY(t);
    var s3 = rnd(0.9, 1.15);
    pos.set(w.x - center.x, y + 0.6 * s3, w.z - center.z);
    sc.set(s3, s3, s3); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28));
    mtx.compose(pos, q, sc); peaks.setMatrixAt(pi++, mtx);
    pos.set(w.x - center.x + rnd(-0.55, 0.55), y + 0.3, w.z - center.z + rnd(-0.55, 0.55));
    sc.set(0.55, 0.55, 0.55); mtx.compose(pos, q, sc); peaks.setMatrixAt(pi++, mtx);
  });
  peaks.instanceMatrix.needsUpdate = true;
  peaks.castShadow = true;
  decorGroup.add(peaks);

  // трава
  var bladeGeo = new THREE.ConeGeometry(0.08, 0.42, 4);
  var gn = Math.max(1, plains.length * 3);
  var grass = new THREE.InstancedMesh(bladeGeo, MAT.grass, gn);
  grass.count = gn;
  var gi = 0;
  plains.forEach(function (t) {
    var w = hexToWorld(t.q, t.r), y = tileTopY(t);
    for (var k = 0; k < 3; k++) {
      var s2 = rnd(0.7, 1.2);
      pos.set(w.x - center.x + rnd(-0.9, 0.9), y + 0.2 * s2, w.z - center.z + rnd(-0.9, 0.9));
      sc.set(s2, s2, s2); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28));
      mtx.compose(pos, q, sc); grass.setMatrixAt(gi++, mtx);
    }
  });
  grass.instanceMatrix.needsUpdate = true;
  decorGroup.add(grass);
}

/* ---------- города ---------- */
function buildCities(center) {
  G.cities.forEach(function (c) { buildCityMesh(c, center); });
}

function buildCityMesh(c, center) {
  var g = new THREE.Group();
  var w = hexToWorld(c.q, c.r);
  g.position.set(w.x - center.x, 0.34, w.z - center.z);
  g.userData.cityId = c.id;
  var mine = c.owner === 'me';
  var auto = c.owner === 'auto';
  var rad = c.ark ? 2.9 : (c.type === 'city' ? 2.1 : 1.55);
  var disc = new THREE.Mesh(new THREE.CircleGeometry(rad, 28),
    new THREE.MeshStandardMaterial({ color: mine ? 0xd8e0c8 : (auto ? 0xe6dcbe : 0xe0c8c0), roughness: 0.95 }));
  disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true;
  g.add(disc);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.03, 0.07, 6, 36),
    mine ? new THREE.MeshStandardMaterial({ color: 0xffcf6a, emissive: 0x6a4a00, emissiveIntensity: 0.7 })
         : new THREE.MeshStandardMaterial({ color: 0xff7a6a, emissive: 0x401010, emissiveIntensity: 0.6 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
  g.add(ring);
  g.userData.baseScale = c.ark ? 1.3 : 1;
  if (c.ark) g.scale.setScalar(1.3);
  cityGroup.add(g);
  c.mesh = g;
  rebuildCityMesh(c);
}

function rebuildCityMesh(c) {
  if (!c.mesh) return;
  var g = c.mesh;
  for (var i = g.children.length - 1; i >= 0; i--) {
    var ch = g.children[i];
    if (ch.userData.dyn) { g.remove(ch); if (ch.geometry) ch.geometry.dispose(); }
  }
  if (c.ark) { buildArkMesh(g); return; }
  if (c.owner === 'native') { buildCamp(g, c); return; }
  buildCastle(g, c);
}

function buildCastle(g, c) {
  var mine = c.owner === 'me';
  var big = c.type === 'city';
  var S = big ? 1.52 : 1.15;
  var parts = { stone: [], roof: [], dark: [] };
  function P(key, geo, x, y, z, ry) {
    var m = new THREE.Matrix4().makeTranslation(x * S, y * S, z * S);
    if (ry) m.multiply(new THREE.Matrix4().makeRotationY(ry));
    m.multiply(new THREE.Matrix4().makeScale(S, S, S));
    parts[key].push({ geo: geo, m: m });
  }
  P('stone', new THREE.CylinderGeometry(1.12, 1.24, 0.16, 8), 0, 0.08, 0);
  P('stone', new THREE.BoxGeometry(0.8, 0.92, 0.8), 0, 0.62, 0);
  for (var cx = -1; cx <= 1; cx += 2) for (var cz = -1; cz <= 1; cz += 2) {
    P('stone', new THREE.BoxGeometry(0.17, 0.16, 0.17), cx * 0.31, 1.14, cz * 0.31);
  }
  P('roof', new THREE.ConeGeometry(0.68, 0.55, 4), 0, 1.5, 0, Math.PI / 4);
  P('stone', new THREE.CylinderGeometry(0.24, 0.27, 1.02, 8), -0.84, 0.63, 0.44);
  P('roof', new THREE.ConeGeometry(0.34, 0.46, 8), -0.84, 1.37, 0.44);
  P('stone', new THREE.CylinderGeometry(0.24, 0.27, 1.02, 8), 0.84, 0.63, 0.44);
  P('roof', new THREE.ConeGeometry(0.34, 0.46, 8), 0.84, 1.37, 0.44);
  if (big) {
    P('stone', new THREE.CylinderGeometry(0.2, 0.23, 0.84, 8), -0.62, 0.54, -0.72);
    P('roof', new THREE.ConeGeometry(0.29, 0.4, 8), -0.62, 1.16, -0.72);
    P('stone', new THREE.CylinderGeometry(0.2, 0.23, 0.84, 8), 0.62, 0.54, -0.72);
    P('roof', new THREE.ConeGeometry(0.29, 0.4, 8), 0.62, 1.16, -0.72);
    P('stone', new THREE.BoxGeometry(0.5, 0.4, 0.16), 0, 0.36, -0.95, 0);
  }
  P('stone', new THREE.BoxGeometry(0.62, 0.34, 0.16), -0.42, 0.33, 0.82);
  P('stone', new THREE.BoxGeometry(0.62, 0.34, 0.16), 0.42, 0.33, 0.82);
  P('dark', new THREE.BoxGeometry(0.3, 0.34, 0.12), 0, 0.33, 0.84);
  P('dark', new THREE.CylinderGeometry(0.022, 0.022, 0.6, 4), 0, 1.95, 0);
  P('roof', new THREE.BoxGeometry(0.34, 0.2, 0.04), 0.19, 2.12, 0);

  var mats = { stone: MAT.castleStone, roof: mine ? MAT.castleRoof : MAT.castleRoofFoe, dark: MAT.castleDark };
  Object.keys(parts).forEach(function (k) {
    if (!parts[k].length) return;
    var m = new THREE.Mesh(mergeIndexed(parts[k], true)[0].geo, mats[k]);
    m.castShadow = true; m.receiveShadow = true; m.userData.dyn = 1;
    g.add(m);
  });
}

function buildCamp(g, c) {
  var n = G.natives[c.nativeIdx] || { color: 0x62c07a };
  var campMat = new THREE.MeshStandardMaterial({ color: 0xd8b878, roughness: 0.95, flatShading: true });
  var clothMat = new THREE.MeshStandardMaterial({ color: n.color, roughness: 0.85, flatShading: true });
  var parts = [{ geo: new THREE.ConeGeometry(0.55, 0.9, 6), m: new THREE.Matrix4().makeTranslation(0, 0.45, 0), mat: campMat },
               { geo: new THREE.ConeGeometry(0.42, 0.68, 6), m: new THREE.Matrix4().makeTranslation(-0.7, 0.34, 0.45), mat: campMat },
               { geo: new THREE.ConeGeometry(0.40, 0.64, 6), m: new THREE.Matrix4().makeTranslation(0.72, 0.32, 0.4), mat: campMat },
               { geo: new THREE.CylinderGeometry(0.05, 0.06, 1.0, 5), m: new THREE.Matrix4().makeTranslation(0, 0.5, -0.55), mat: MAT.castleDark },
               { geo: new THREE.BoxGeometry(0.34, 0.2, 0.04), m: new THREE.Matrix4().makeTranslation(0.17, 0.92, -0.55), mat: clothMat }];
  parts.forEach(function (part) {
    var m = new THREE.Mesh(part.geo, part.mat);
    m.applyMatrix4(part.m);
    m.castShadow = true; m.userData.dyn = 1;
    g.add(m);
  });
}

function makeImp(key) {
  var g = new THREE.Group();
  function bx(w, h, d, color, x, y, z, rz, rx, rough) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.85 : rough, flatShading: true }));
    m.position.set(x, y, z);
    if (rz) m.rotation.z = rz;
    if (rx) m.rotation.x = rx;
    m.castShadow = true;
    g.add(m);
    return m;
  }
  if (key === 'lumber') {
    bx(0.55, 0.42, 0.45, 0xa8794a, 0, 0.21, 0);
    bx(0.66, 0.16, 0.56, 0x6b4a28, 0, 0.48, 0);
    bx(0.5, 0.1, 0.4, 0xd8b878, 0.55, 0.06, 0.3);
    bx(0.5, 0.1, 0.4, 0xc09a5c, 0.55, 0.17, 0.3);
  } else if (key === 'mine') {
    bx(0.62, 0.5, 0.5, 0x5a5a66, 0, 0.25, 0);
    bx(0.34, 0.34, 0.1, 0x22222a, 0, 0.17, 0.26);
    bx(0.46, 0.26, 0.34, 0x8a8a96, 0.55, 0.13, -0.2);
    bx(0.1, 0.1, 0.34, 0xd8b878, 0.75, 0.3, -0.2);
  } else if (key === 'well') {
    bx(0.08, 0.75, 0.08, 0x4a4a54, -0.2, 0.37, -0.1, 0.12);
    bx(0.08, 0.75, 0.08, 0x4a4a54, 0.2, 0.37, -0.1, -0.12);
    bx(0.08, 0.75, 0.08, 0x4a4a54, 0, 0.37, 0.2, 0, 0.12);
    bx(0.5, 0.1, 0.4, 0x6a6a76, 0, 0.74, 0);
    bx(0.12, 0.12, 0.12, 0xff9a3a, 0, 0.86, 0, 0, 0, 0.4);
  } else if (key === 'farm') {
    bx(0.86, 0.06, 0.7, 0x6fbf3a, 0, 0.03, 0);
    for (var i = -1; i <= 1; i++) bx(0.78, 0.08, 0.1, 0xd8b132, 0, 0.09, i * 0.2);
  } else if (key === 'solar') {
    bx(0.1, 0.3, 0.1, 0x55555f, 0, 0.15, 0);
    var pan = bx(0.62, 0.04, 0.42, 0x2f6fd0, 0, 0.36, 0, 0, -0.5, 0.35);
    var pan2 = bx(0.62, 0.04, 0.42, 0x3f7fe0, 0, 0.36, 0.34, 0, -0.5, 0.35);
  }
  return g;
}

function refreshImprovements() {
  if (!impGroup) return;
  clearGroup(impGroup);
  impGroup = new THREE.Group();
  scene.add(impGroup);
  if (!G.worldCenter) return;
  var center = G.worldCenter;
  G.map.tiles.forEach(function (t) {
    if (!t.imp) return;
    var w = hexToWorld(t.q, t.r);
    var g = makeImp(t.imp);
    g.position.set(w.x - center.x, tileTopY(t), w.z - center.z);
    g.rotation.y = 0.5;
    impGroup.add(g);
  });
}

function nearestAnimalAtScreen(x, y, rad) {
  if (!G || !G.worldCenter) return null;
  var center = G.worldCenter, best = null, bd = rad * rad;
  for (var i = 0; i < ANIMALS.length; i++) {
    var a = ANIMALS[i], ua = a.userData;
    if (!a.visible) continue;
    var t = G.map.map[hexKey(ua.q, ua.r)];
    if (!t) continue;
    var w = hexToWorld(ua.q, ua.r);
    var p = project(new THREE.Vector3(w.x - center.x, tileTopY(t) + 0.5, w.z - center.z));
    var dx = p.x - x, dy = p.y - y, d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = a; }
  }
  return best;
}

function buildArkMesh(g) {
  var hullMat = new THREE.MeshStandardMaterial({ color: 0xc2cee0, roughness: 0.35, metalness: 0.55, emissive: 0x1a2436, emissiveIntensity: 0.6 });
  var darkMat = new THREE.MeshStandardMaterial({ color: 0x2c3547, roughness: 0.8 });
  var hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 1.25), hullMat);
  hull.position.y = 0.75; hull.castShadow = true; hull.userData.dyn = 1; g.add(hull);
  var nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.9, 4), hullMat);
  nose.rotation.z = -Math.PI / 2; nose.rotation.y = Math.PI / 4;
  nose.position.set(1.55, 0.75, 0); nose.userData.dyn = 1; g.add(nose);
  var deck = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.9), darkMat);
  deck.position.set(-0.2, 1.2, 0); deck.castShadow = true; deck.userData.dyn = 1; g.add(deck);
  var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x6fd0ff, emissive: 0x1a4a70, emissiveIntensity: 0.8, roughness: 0.3 }));
  bridge.position.set(0.35, 1.52, 0); bridge.userData.dyn = 1; g.add(bridge);
  var fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.12), hullMat);
  fin.position.set(-1.1, 1.15, 0); fin.userData.dyn = 1; g.add(fin);
  for (var e = 0; e < 3; e++) {
    var eng = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0x2a3446, emissive: 0xff7a3a, emissiveIntensity: 1.2, roughness: 0.5 }));
    eng.rotation.z = Math.PI / 2;
    eng.position.set(-1.42, 0.7, (e - 1) * 0.38);
    eng.userData.dyn = 1; g.add(eng);
  }
  for (var l = 0; l < 4; l++) {
    var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6), darkMat);
    var lx = (l < 2 ? -0.75 : 0.75), lz = (l % 2 ? -0.5 : 0.5);
    leg.position.set(lx, 0.3, lz); leg.rotation.z = lx > 0 ? 0.18 : -0.18; leg.userData.dyn = 1; g.add(leg);
  }
}

/* ---------- юниты ---------- */
var BADGE_TEX = {};
function badgeTex(v, mine) {
  var key = v + (mine ? 'm' : 'f');
  if (BADGE_TEX[key]) return BADGE_TEX[key];
  var c = document.createElement('canvas');
  c.width = c.height = 96;
  var g = c.getContext('2d');
  g.beginPath(); g.arc(48, 48, 41, 0, Math.PI * 2);
  g.fillStyle = mine ? '#2f7fe0' : '#d0402e'; g.fill();
  g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#fff';
  g.font = 'bold 44px -apple-system,Segoe UI,Roboto,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(v), 48, 51);
  var t = new THREE.CanvasTexture(c);
  BADGE_TEX[key] = t;
  return t;
}

function humanRig(u) {
  var g = new THREE.Group();
  var mine = u.side === 'me';
  var cloth = mine
    ? (u.type === 'colonist' ? 0x62e08a : (u.type === 'scout' ? 0x8fe8ff : (u.type === 'engineer' ? 0xffc44a : (u.type === 'sniper' ? 0xb08aff : 0x4f9dff))))
    : 0xe0503c;
  var clothMat = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.55, metalness: 0.1 });
  var skinMat = new THREE.MeshStandardMaterial({ color: 0xffd7ae, roughness: 0.9 });
  var metalMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, roughness: 0.3, metalness: 0.7 });
  var darkMat = new THREE.MeshStandardMaterial({ color: 0x46587a, roughness: 0.9 });

  var legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.18), darkMat);
  legL.position.set(-0.15, 0.21, 0); legL.castShadow = true; g.add(legL);
  var legR = legL.clone(); legR.position.x = 0.15; g.add(legR);
  var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.3), darkMat);
  bootL.position.set(-0.15, 0.07, 0.05); g.add(bootL);
  var bootR = bootL.clone(); bootR.position.x = 0.15; g.add(bootR);

  var torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.5, 0.36), clothMat);
  torso.position.y = 0.68; torso.castShadow = true; g.add(torso);
  var belt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.4), darkMat);
  belt.position.y = 0.46; g.add(belt);
  var shL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), metalMat);
  shL.position.set(-0.33, 0.9, 0); g.add(shL);
  var shR = shL.clone(); shR.position.x = 0.33; g.add(shR);

  var armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.14), clothMat);
  armL.position.set(-0.36, 0.66, 0); g.add(armL);
  var armR = armL.clone(); armR.position.x = 0.36; g.add(armR);

  var head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
  head.position.y = 1.12; head.castShadow = true; g.add(head);
  var helm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.56), metalMat);
  helm.position.y = 1.16; g.add(helm);
  var crest = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.34), clothMat);
  crest.position.y = 1.4; g.add(crest);
  var visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x22304a, roughness: 0.35, metalness: 0.4 }));
  visor.position.set(0, 1.13, 0.21); g.add(visor);
  var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0x22304a }));
  eyeL.position.set(-0.09, 1.05, 0.24); g.add(eyeL);
  var eyeR = eyeL.clone(); eyeR.position.x = 0.09; g.add(eyeR);

  if (u.type === 'scout' || u.type === 'sniper') {
    var hood = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.42, 8), clothMat);
    hood.position.y = 1.22; g.add(hood);
    var scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 5, 10), clothMat);
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.95; g.add(scarf);
  }
  if (u.type === 'colonist') {
    var hatMat = new THREE.MeshStandardMaterial({ color: 0xe8c98a, roughness: 0.95, flatShading: true });
    var hat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 9), hatMat);
    hat.position.y = 1.33; g.add(hat);
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.045, 12), hatMat);
    brim.position.y = 1.26; g.add(brim);
  }
  if (u.type === 'sniper') {
    var cloak = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0x7a5ac0, roughness: 0.9, flatShading: true }));
    cloak.position.y = 0.55; cloak.rotation.y = Math.PI / 8; g.add(cloak);
  }
  var cape = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.62),
    new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.85, side: THREE.DoubleSide }));
  cape.position.set(0, 0.7, -0.21); g.add(cape);

  var weapon = null;
  if (u.type === 'sniper') {
    weapon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.8), metalMat);
    weapon.position.set(0.4, 0.8, 0.18); weapon.rotation.x = -0.25; g.add(weapon);
  } else if (u.type === 'colonist') {
    weapon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xb08040, roughness: 0.95 }));
    weapon.position.set(0, 0.72, -0.34); g.add(weapon);
  } else if (u.type === 'engineer') {
    weapon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.46), metalMat);
    weapon.position.set(0.42, 0.84, 0.08); g.add(weapon);
  } else if (u.type === 'scout') {
    weapon = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6),
      new THREE.MeshStandardMaterial({ color: 0xa08a5a }));
    weapon.position.set(0.4, 0.58, 0); weapon.rotation.z = 0.2; g.add(weapon);
  } else {
    var shield = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 12), clothMat);
    shield.rotation.z = Math.PI / 2; shield.position.set(-0.42, 0.66, 0.08); g.add(shield);
    weapon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), metalMat);
    weapon.position.set(0.44, 0.72, 0.05); weapon.rotation.z = -0.15; g.add(weapon);
  }

  var base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: mine ? 0x3f8ce8 : 0xd0402e, emissive: mine ? 0x1a3a70 : 0x501008, emissiveIntensity: 0.7 }));
  base.position.y = 0.04; g.add(base);

  var barBg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.24), new THREE.MeshBasicMaterial({ color: 0x14202e }));
  barBg.position.y = 1.86; g.add(barBg);
  var bar = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.16), new THREE.MeshBasicMaterial({ color: mine ? 0x66e08a : 0xff7a6a }));
  bar.position.set(0, 1.86, 0.012); g.add(bar);
  g.userData.bar = bar;

  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex(u.atk || 0, mine), transparent: true, depthTest: false }));
  sp.scale.set(0.6, 0.6, 1);
  sp.position.y = 2.42;
  sp.renderOrder = 999;
  g.add(sp);

  g.userData.parts = { legL: legL, legR: legR, bootL: bootL, bootR: bootR, armL: armL, armR: armR, torso: torso, head: head, cape: cape, weapon: weapon };
  return g;
}

function syncUnits() {
  if (unitGroup) clearGroup(unitGroup);
  unitGroup = new THREE.Group();
  scene.add(unitGroup);
  var center = G.worldCenter;
  var all = G.units.concat(G.raiders || []);
  all.forEach(function (u) {
    var w = hexToWorld(u.q, u.r);
    var m = humanRig(u);
    m.scale.setScalar(u.type === 'inf' ? 1.62 : 1.54);
    var t = G.map.map[hexKey(u.q, u.r)] || { terr: 'plain', v: 0.5 };
    m.position.set(w.x - center.x, tileTopY(t) + 0.03, w.z - center.z);
    m.rotation.y = u.face || 0;
    m.userData.unit = u;
    var k = clamp(u.hp / u.maxHp, 0.05, 1);
    if (m.userData.bar) { m.userData.bar.scale.x = k; m.userData.bar.position.x = -(1 - k) * 0.58; }
    unitGroup.add(m);
    u.mesh = m;
  });
  applyFogToUnits();
  if (selUnit) drawHighlights();
}

function applyFogToUnits() {
  (G.raiders || []).forEach(function (u) {
    if (u.mesh) u.mesh.visible = !!G.fog.visible[hexKey(u.q, u.r)];
  });
  G.cities.forEach(function (c) {
    if (c.owner !== 'me' && c.mesh) c.mesh.visible = !!G.fog.explored[hexKey(c.q, c.r)];
  });
}

function tickUnits(dt) {
  if (!G) return;
  var all = G.units.concat(G.raiders || []);
  all.forEach(function (u) {
    if (!u.mesh) return;
    var parts = u.mesh.userData.parts || {};
    if (u.anim) {
      u.anim.t += dt / u.anim.dur;
      var k = clamp(u.anim.t, 0, 1);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var center = G.worldCenter;
      var fx = hexToWorld(u.anim.fq, u.anim.fr), tx = hexToWorld(u.anim.tq, u.anim.tr);
      u.mesh.position.x = (fx.x - center.x) + (tx.x - fx.x) * e;
      u.mesh.position.z = (fx.z - center.z) + (tx.z - fx.z) * e;
      var t = G.map.map[hexKey(u.anim.tq, u.anim.tr)];
      u.mesh.position.y = tileTopY(t || { terr: 'plain', v: 0.5 }) + 0.03;
      var dir = Math.atan2(tx.x - fx.x, tx.z - fx.z);
      u.face = dir; u.mesh.rotation.y = dir;
      var ph = clock * 12;
      if (parts.legL) {
        parts.legL.rotation.x = Math.sin(ph) * 0.75;
        parts.legR.rotation.x = -Math.sin(ph) * 0.75;
        if (parts.bootL) { parts.bootL.position.z = 0.05 + Math.sin(ph) * 0.12; parts.bootR.position.z = 0.05 - Math.sin(ph) * 0.12; }
        if (parts.armL) { parts.armL.rotation.x = -Math.sin(ph) * 0.55; parts.armR.rotation.x = Math.sin(ph) * 0.55; }
        u.mesh.position.y += Math.abs(Math.sin(ph)) * 0.05;
      }
      if (k >= 1) u.anim = null;
    } else {
      var idle = Math.sin(clock * 2 + (u.q + u.r)) * 0.012;
      if (parts.torso) parts.torso.scale.y = 1 + idle;
      if (parts.head) parts.head.position.y = 1.16 + idle * 0.6;
      if (parts.cape) parts.cape.rotation.x = -0.12 + Math.sin(clock * 1.6 + u.q) * 0.07;
      if (parts.legL) { parts.legL.rotation.x *= 0.86; parts.legR.rotation.x *= 0.86; }
      if (parts.armL) { parts.armL.rotation.x *= 0.86; parts.armR.rotation.x *= 0.86; }
      if (parts.weapon) parts.weapon.rotation.z = (u.type === 'inf' ? -0.15 : 0) + Math.sin(clock * 1.4 + u.r) * 0.06;
    }
    if (u.mesh.userData.bar) u.mesh.userData.bar.rotation.y = Math.PI / 4 - u.mesh.rotation.y;
    if (u.hitT > 0) {
      u.hitT -= dt;
      var s2 = 1 + Math.sin(u.hitT * 40) * 0.08;
      u.mesh.scale.set(s2, s2, s2);
      if (u.hitT <= 0) u.mesh.scale.set(1, 1, 1);
    }
  });
}

/* ---------- жизнь мира ---------- */
function buildSkyLife(center) {
  var wingMat = new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: 0.9, side: THREE.DoubleSide });
  for (var i = 0; i < 4; i++) {
    var b = new THREE.Group();
    var wl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), wingMat);
    var wr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), wingMat);
    wl.position.x = -0.26; wr.position.x = 0.26;
    b.add(wl); b.add(wr);
    b.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), wingMat));
    b.userData = { wl: wl, wr: wr, r: rnd(4, 10), y: rnd(7, 11), a: rnd(0, 6.28), sp: rnd(0.12, 0.3) * (Math.random() < 0.5 ? -1 : 1) };
    lifeGroup.add(b); BIRDS.push(b);
  }
  for (var k = 0; k < 7; k++) {
    var cands = G.map.tiles.filter(function (t) {
      var d = hexDist(t, G.map.start);
      return (t.terr === 'plain' || t.terr === 'desert' || t.terr === 'forest' || t.terr === 'hills') &&
        !t.city && !t.imp && d >= 2 && d <= 7;
    });
    if (!cands.length) break;
    var st = pick(cands);
    var horse = k % 2 === 0;
    var an = horse ? makeHorse() : makeDeer();
    var w = hexToWorld(st.q, st.r);
    an.position.set(w.x - center.x, tileTopY(st) + 0.02, w.z - center.z);
    an.scale.setScalar(horse ? 1.25 : 1.05);
    an.userData = { q: st.q, r: st.r, tx: w.x - center.x, tz: w.z - center.z, wait: rnd(0.3, 2), legPh: rnd(0, 6), kind: horse ? 'horse' : 'deer', threat: null };
    lifeGroup.add(an); ANIMALS.push(an);
  }
  var cloudMat = new THREE.MeshBasicMaterial({ map: makeRadialTex('rgba(255,255,255,0.55)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.9 });
  for (var c2 = 0; c2 < 3; c2++) {
    var cl = new THREE.Mesh(new THREE.PlaneGeometry(rnd(16, 24), rnd(12, 18)), cloudMat);
    cl.rotation.x = -Math.PI / 2;
    cl.position.set(rnd(-16, 16), 6.5, rnd(-14, 14));
    cl.userData = { sp: rnd(0.25, 0.55) };
    lifeGroup.add(cl); CLOUDS.push(cl);
  }
}

function makeDeer() {
  var g = new THREE.Group();
  var mat = new THREE.MeshStandardMaterial({ color: 0x9a6b45, roughness: 0.95, flatShading: true });
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.24), mat);
  body.position.y = 0.32; body.castShadow = true; g.add(body);
  var neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), mat);
  neck.position.set(0.2, 0.5, 0); g.add(neck);
  var head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.13), mat);
  head.position.set(0.3, 0.6, 0); g.add(head);
  var legs = [];
  [[-0.14, 0.08], [0.14, 0.08], [-0.14, -0.08], [0.14, -0.08]].forEach(function (p) {
    var l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), mat);
    l.position.set(p[0], 0.12, p[1]); g.add(l); legs.push(l);
  });
  g.userData.legs = legs;
  return g;
}

function makeHorse() {
  var g = new THREE.Group();
  var mat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9, flatShading: true });
  var dark = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1, flatShading: true });
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.3, 0.26), mat);
  body.position.y = 0.44; body.castShadow = true; g.add(body);
  var neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.16), mat);
  neck.position.set(0.28, 0.62, 0); neck.rotation.z = -0.28; g.add(neck);
  var head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.15), mat);
  head.position.set(0.45, 0.79, 0); g.add(head);
  var mane = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.07), dark);
  mane.position.set(0.25, 0.68, 0); mane.rotation.z = -0.28; g.add(mane);
  var tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), dark);
  tail.position.set(-0.33, 0.44, 0); tail.rotation.z = 0.35; g.add(tail);
  var legs = [];
  [[-0.2, 0.09], [0.2, 0.09], [-0.2, -0.09], [0.2, -0.09]].forEach(function (p) {
    var l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), mat);
    l.position.set(p[0], 0.17, p[1]); g.add(l); legs.push(l);
  });
  g.userData.legs = legs;
  return g;
}

function makeRadialTex(inner, outer) {
  var c = document.createElement('canvas');
  c.width = c.height = 128;
  var g = c.getContext('2d');
  var grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function tickWorld(dt) {
  if (!G || !G.worldCenter) return;
  var center = G.worldCenter;
  for (var i = 0; i < BIRDS.length; i++) {
    var b = BIRDS[i], d = b.userData;
    d.a += d.sp * dt;
    b.position.x = Math.cos(d.a) * d.r;
    b.position.z = Math.sin(d.a) * d.r;
    b.position.y = d.y + Math.sin(clock * 0.8 + i) * 0.6;
    b.rotation.y = -d.a + (d.sp > 0 ? Math.PI : 0);
    var flap = Math.sin(clock * 9 + i) * 0.7;
    d.wl.rotation.z = flap; d.wr.rotation.z = -flap;
  }
  animalScan -= dt;
  var scan = animalScan <= 0;
  if (scan) animalScan = 0.4;
  for (var k = 0; k < ANIMALS.length; k++) {
    var a = ANIMALS[k], ua = a.userData;
    a.visible = !!G.fog.explored[hexKey(ua.q, ua.r)];
    if (scan) {
      var all = (G.units || []).concat(G.raiders || []);
      var nd = 99, near = null;
      for (var q2 = 0; q2 < all.length; q2++) {
        var d0 = hexDist(all[q2], ua);
        if (d0 < nd) { nd = d0; near = all[q2]; }
      }
      ua.threat = nd <= 2 ? near : null;
      if (ua.threat) ua.wait = 0;
    }
    var dx = ua.tx - a.position.x, dz = ua.tz - a.position.z;
    var dist = Math.hypot(dx, dz);
    if (dist > 0.06) {
      var sp = (ua.threat ? 2.4 : 1) * (ua.kind === 'horse' ? 1.15 : 0.7) * dt;
      a.position.x += dx / dist * Math.min(sp, dist);
      a.position.z += dz / dist * Math.min(sp, dist);
      a.rotation.y = Math.atan2(dx, dz);
      ua.legPh += dt * 9;
      if (a.userData.legs) a.userData.legs.forEach(function (l, li) { l.rotation.x = Math.sin(ua.legPh + li * 1.6) * 0.5; });
    } else {
      ua.wait -= dt;
      if (ua.wait <= 0) {
        ua.wait = ua.threat ? 0.15 : rnd(0.9, 2.8);
        var nbs = NB.map(function (d2) { return G.map.map[hexKey(ua.q + d2[0], ua.r + d2[1])]; })
          .filter(function (t) { return t && t.terr !== 'water' && t.terr !== 'mountain' && !t.city; });
        if (ua.threat && nbs.length > 1) {
          nbs.sort(function (p1, p2) { return hexDist(p2, ua.threat) - hexDist(p1, ua.threat); });
          nbs = nbs.slice(0, 2);
        }
        if (nbs.length) {
          var nt = pick(nbs);
          ua.q = nt.q; ua.r = nt.r;
          var w = hexToWorld(nt.q, nt.r);
          ua.tx = w.x - center.x + rnd(-0.4, 0.4);
          ua.tz = w.z - center.z + rnd(-0.4, 0.4);
        }
      }
    }
  }
  for (var c = 0; c < CLOUDS.length; c++) {
    var cl = CLOUDS[c];
    cl.position.x += cl.userData.sp * dt;
    if (cl.position.x > 24) cl.position.x = -24;
  }
  if (MAT.tree.userData.shader) MAT.tree.userData.shader.uniforms.uTime.value = clock;
  if (MAT.grass.userData.shader) MAT.grass.userData.shader.uniforms.uTime.value = clock;
}

/* ---------- подсветка ---------- */
function drawHighlights() {
  if (hlGroup) { clearGroup(hlGroup); hlGroup = null; }
  if (!selUnit) return;
  hlGroup = new THREE.Group();
  var center = G.worldCenter;
  reachTiles = reachable(selUnit);
  reachTiles.forEach(function (t) {
    var w = hexToWorld(t.q, t.r);
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.02, 6),
      new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6;
    ring.position.set(w.x - center.x, tileTopY(t) + 0.06, w.z - center.z);
    hlGroup.add(ring);
  });
  var sw = hexToWorld(selUnit.q, selUnit.r);
  var st = G.map.map[hexKey(selUnit.q, selUnit.r)] || { terr: 'plain', v: 0.5 };
  var sel = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.14, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd479, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
  sel.rotation.x = -Math.PI / 2; sel.rotation.z = Math.PI / 6;
  sel.position.set(sw.x - center.x, tileTopY(st) + 0.09, sw.z - center.z);
  hlGroup.add(sel);
  scene.add(hlGroup);
}

/* ---------- подписи ---------- */
function updateLabels() {
  if (!G || !G.map || !G.worldCenter) return;
  if (!labelEls.cityEls) labelEls.cityEls = [];
  var center = G.worldCenter;
  var list = G.cities.filter(function (c) { return c.owner === 'me' || G.fog.explored[hexKey(c.q, c.r)]; });
  while (labelEls.cityEls.length < list.length) {
    var el = document.createElement('div');
    el.className = 'lbl me';
    $('labels').appendChild(el);
    labelEls.cityEls.push(el);
  }
  labelEls.cityEls.forEach(function (el, i) {
    var c = list[i];
    if (!c) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.className = 'lbl ' + (c.owner === 'me' ? 'me' : (c.owner === 'auto' ? 'auto' : 'foe'));
    var w = hexToWorld(c.q, c.r);
    var p = project(new THREE.Vector3(w.x - center.x, c.ark ? 4.3 : 3.3, w.z - center.z));
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    if (c.ark) el.textContent = '🚀 КОВЧЕГ · ' + Math.round(c.hp) + '/' + c.maxHp;
    else if (c.owner === 'me') el.textContent = (c.type === 'city' ? '🏙 ' : '⛺ ') + c.name + ' · ' + Math.round(c.hp);
    else if (c.owner === 'auto') el.textContent = '🏳 ' + c.name + ' · автономия';
    else el.textContent = '🏴 ' + c.name;
  });
  updateTileChips();
}

var chipEls = [];
var YICON = { food: '🌿', energy: '⚡', matter: '⬢', fuel: '⛽', sci: '🔬' };
function tileChipText(t) {
  if (t.terr === 'plain' || t.terr === 'forest') return '';
  var y = BIOME[t.terr].y, bestK = '', bestV = 0;
  for (var k in y) { if (y[k] > bestV) { bestV = y[k]; bestK = k; } }
  if (!bestK || bestV < 1) return '';
  return YICON[bestK] + Math.round(bestV);
}

function updateTileChips() {
  if (!G || !G.worldCenter) return;
  var used = 0;
  var show = camZoom >= 1.45;
  if (show) {
    var center = G.worldCenter;
    var maxD = 12;
    for (var i = 0; i < G.map.tiles.length && used < 12; i++) {
      var t = G.map.tiles[i];
      if (!G.fog.visible[hexKey(t.q, t.r)] || t.city) continue;
      var w = hexToWorld(t.q, t.r);
      var dx = w.x - center.x - camTarget.x, dz = w.z - center.z - camTarget.z;
      if (dx * dx + dz * dz > maxD * maxD) continue;
      var txt = tileChipText(t);
      if (!txt) continue;
      var el = chipEls[used];
      if (!el) {
        el = document.createElement('div');
        el.className = 'lbl res';
        $('labels').appendChild(el);
        chipEls.push(el);
      }
      var p = project(new THREE.Vector3(w.x - center.x, tileTopY(t) + 0.5, w.z - center.z));
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.style.display = '';
      el.textContent = txt;
      used++;
    }
  }
  for (var j = used; j < chipEls.length; j++) chipEls[j].style.display = 'none';
}

function project(v) {
  var p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * window.innerWidth, y: (-p.y * 0.5 + 0.5) * window.innerHeight };
}


/* ---------- эффекты, камера, территория ---------- */
var fxList = [], camTween = null, terrGroup = null, terrHash = '';
var TERR_HEX = new THREE.CylinderGeometry(CFG.HEX * 0.93, CFG.HEX * 0.93, 0.035, 6, 1);
var TERR_EDGE = new THREE.BoxGeometry(CFG.HEX * 0.99, 0.42, 0.13);

function ownerColor(o) {
  return o === 'me' ? 0x3f8cff : (o === 'ai' ? 0xff4a3a : (o === 'auto' ? 0xffc94a : 0x5fbf7a));
}

function spawnRing(x, y, z, color, dur) {
  var m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 48),
    new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 6;
  scene.add(m);
  fxList.push({ m: m, t: 0, dur: dur || 1.2, kind: 'ring' });
}

function spawnSpark(x, y, z, color) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17),
    new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 }));
  m.position.set(x + rnd(-0.7, 0.7), y + rnd(0, 0.4), z + rnd(-0.7, 0.7));
  m.renderOrder = 6;
  scene.add(m);
  fxList.push({ m: m, t: 0, dur: rnd(0.7, 1.25), kind: 'spark', vx: rnd(-0.8, 0.8), vy: rnd(1.8, 3.2), vz: rnd(-0.8, 0.8) });
}

function updateFx(dt) {
  for (var i = fxList.length - 1; i >= 0; i--) {
    var f = fxList[i];
    f.t += dt;
    var k = f.t / f.dur;
    if (k >= 1) {
      scene.remove(f.m);
      if (f.m.geometry) f.m.geometry.dispose();
      if (f.m.material) f.m.material.dispose();
      fxList.splice(i, 1);
      continue;
    }
    if (f.kind === 'ring') {
      var sc = 0.5 + k * 5.2;
      f.m.scale.set(sc, sc, 1);
      f.m.material.opacity = 0.95 * Math.pow(1 - k, 1.6);
    } else {
      f.m.position.x += f.vx * dt;
      f.m.position.y += f.vy * dt;
      f.m.position.z += f.vz * dt;
      f.vy -= 4.5 * dt;
      f.m.rotation.x += dt * 3;
      f.m.rotation.y += dt * 2;
      f.m.material.opacity = 1 - k * k;
      f.m.scale.setScalar(1 - k * 0.5);
    }
  }
}

function flyTo(q, r, dur) {
  if (!G || !G.worldCenter) return;
  var w = hexToWorld(q, r);
  camTween = { sx: camTarget.x, sz: camTarget.z, tx: w.x - G.worldCenter.x, tz: w.z - G.worldCenter.z, t: 0, dur: dur || 0.75 };
}

function updateCamTween(dt) {
  if (!camTween) return;
  if (drag) { camTween = null; return; }
  camTween.t += dt;
  var k = Math.min(1, camTween.t / camTween.dur);
  var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  camTarget.x = camTween.sx + (camTween.tx - camTween.sx) * e;
  camTarget.z = camTween.sz + (camTween.tz - camTween.sz) * e;
  if (k >= 1) camTween = null;
}

function updateCityPops(dt) {
  if (!G || !G.cities) return;
  for (var i = 0; i < G.cities.length; i++) {
    var g = G.cities[i].mesh;
    if (!g || g.userData.popT === undefined || g.userData.popT >= 1) continue;
    g.userData.popT = Math.min(1, g.userData.popT + dt * 2.1);
    var k = g.userData.popT, c1 = 1.70158, c3 = c1 + 1;
    var e = 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
    g.scale.setScalar((g.userData.baseScale || 1) * (0.12 + 0.88 * e));
  }
}

function bigToast(title, sub) {
  var el = $('bigToast');
  if (!el) return;
  el.innerHTML = '<div class="bt-t">' + title + '</div><div class="bt-s">' + (sub || '') + '</div><div class="bt-line"></div>';
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(function () { el.classList.remove('show'); }, 2300);
}

function playFoundFx(c) {
  if (!G || !G.worldCenter) return;
  var t = G.map.map[hexKey(c.q, c.r)];
  var w = hexToWorld(c.q, c.r);
  var x = w.x - G.worldCenter.x, z = w.z - G.worldCenter.z;
  var y = (t ? tileTopY(t) : 0) + 0.12;
  spawnRing(x, y, z, 0xffd166, 1.35);
  spawnRing(x, y + 0.06, z, 0xffffff, 1.05);
  for (var i = 0; i < 16; i++) spawnSpark(x, y + 0.5, z, i % 3 ? 0xffd166 : 0xfff6d0);
  if (c.mesh) c.mesh.userData.popT = 0;
  flyTo(c.q, c.r, 0.8);
  bigToast('🏛 ГОРОД ОСНОВАН', c.name + ' · земля под контролем');
}

function refreshTerritory(force) {
  if (!G || !G.map || !G.worldCenter) return;
  var hash = G.cities.map(function (c) { return c.id + c.owner + c.type + c.q + ',' + c.r; }).join('|') +
    '#' + Object.keys(G.fog.explored).length;
  if (!force && terrGroup && hash === terrHash) return;
  terrHash = hash;
  if (terrGroup) { clearGroup(terrGroup); scene.remove(terrGroup); }
  terrGroup = new THREE.Group();
  scene.add(terrGroup);

  var center = G.worldCenter, prio = { me: 4, ai: 3, auto: 2, native: 1 };
  var claims = {};
  G.cities.forEach(function (c) {
    if (c.ark) return;
    var rad = c.type === 'city' ? 2 : 1;
    for (var dq = -rad; dq <= rad; dq++) {
      for (var dr = -rad; dr <= rad; dr++) {
        if (Math.abs(dq + dr) > rad) continue;
        var k = hexKey(c.q + dq, c.r + dr);
        if (!G.map.map[k]) continue;
        if (!claims[k] || prio[c.owner] > prio[claims[k]]) claims[k] = c.owner;
      }
    }
  });

  var fills = {}, edges = {};
  Object.keys(claims).forEach(function (k) {
    if (!G.fog.explored[k]) return;
    var t = G.map.map[k], o = claims[k];
    var w = hexToWorld(t.q, t.r), y = tileTopY(t) + 0.02;
    (fills[o] = fills[o] || []).push({
      geo: TERR_HEX,
      m: new THREE.Matrix4().makeTranslation(w.x - center.x, y, w.z - center.z)
        .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 6))
    });
    NB.forEach(function (d) {
      var nk = hexKey(t.q + d[0], t.r + d[1]);
      if (claims[nk] === o) return;
      var nw = hexToWorld(t.q + d[0], t.r + d[1]);
      var dx = nw.x - w.x, dz = nw.z - w.z;
      var mm = new THREE.Matrix4().makeTranslation(w.x + dx * 0.5 - center.x, y + 0.22, w.z + dz * 0.5 - center.z);
      mm.multiply(new THREE.Matrix4().makeRotationY(Math.atan2(-dx, -dz)));
      (edges[o] = edges[o] || []).push({ geo: TERR_EDGE, m: mm });
    });
  });

  Object.keys(fills).forEach(function (o) {
    var mesh = new THREE.Mesh(mergeIndexed(fills[o], true)[0].geo,
      new THREE.MeshBasicMaterial({ color: ownerColor(o), transparent: true, opacity: 0.22, depthWrite: false }));
    mesh.renderOrder = 3;
    terrGroup.add(mesh);
  });
  Object.keys(edges).forEach(function (o) {
    var mesh = new THREE.Mesh(mergeIndexed(edges[o], true)[0].geo,
      new THREE.MeshBasicMaterial({ color: ownerColor(o), transparent: true, opacity: 0.85, depthWrite: false }));
    mesh.renderOrder = 4;
    terrGroup.add(mesh);
  });
}

/* ---------- тап ---------- */
var mouseNDC = new THREE.Vector2();
function screenToTile(x, y) {
  mouseNDC.x = (x / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(y / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  var ray = raycaster.ray;
  var plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  var hit = new THREE.Vector3();
  var best = null, bestY = -1e9;
  for (var i = 0; i < G.map.tiles.length; i++) {
    var t = G.map.tiles[i];
    var top = tileTopY(t);
    plane.constant = -top;
    if (!ray.intersectPlane(plane, hit)) continue;
    var h = worldToHex(hit.x + G.worldCenter.x, hit.z + G.worldCenter.z);
    if (h.q === t.q && h.r === t.r && top > bestY) { bestY = top; best = t; }
  }
  return best;
}

function nearestFoeAtScreen(x, y, rad) {
  if (!G || !G.worldCenter) return null;
  var center = G.worldCenter, best = null, bd = rad * rad;
  var all = (G.units || []).concat(G.raiders || []);
  for (var i = 0; i < all.length; i++) {
    var u = all[i];
    if (u.side === 'me') continue;
    if (!G.fog.visible[hexKey(u.q, u.r)]) continue;
    var t = G.map.map[hexKey(u.q, u.r)];
    if (!t) continue;
    var w = hexToWorld(u.q, u.r);
    var p = project(new THREE.Vector3(w.x - center.x, tileTopY(t) + 0.8, w.z - center.z));
    var dx = p.x - x, dy = p.y - y, d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = u; }
  }
  return best;
}

function unitAt(q, r) {
  var all = G.units.concat(G.raiders || []);
  for (var i = 0; i < all.length; i++) if (all[i].q === q && all[i].r === r) return all[i];
  return null;
}
function cityAt(q, r) {
  for (var i = 0; i < G.cities.length; i++) if (G.cities[i].q === q && G.cities[i].r === r) return G.cities[i];
  return null;
}

function handleTap(x, y) {
  if (!G || G.paused) return;
  var t = screenToTile(x, y);
  if (!t) { selectUnit(null); return; }
  if (G.arkMoveMode) { tryArkMove(t); return; }

  if (selUnit) {
    var snap = nearestFoeAtScreen(x, y, 46);
    if (snap && hexDist(selUnit, snap) <= attackRange(selUnit)) { attack(selUnit, snap); selectUnit(null); return; }
    var onTile = unitAt(t.q, t.r);
    if (onTile && onTile.side !== 'me' && hexDist(selUnit, onTile) <= attackRange(selUnit)) {
      attack(selUnit, onTile); selectUnit(null); return;
    }
  }

  var an = nearestAnimalAtScreen(x, y, 44);
  if (an && selUnit && hexDist(selUnit, an.userData) <= 1) { huntAnimal(an); return; }

  var c = cityAt(t.q, t.r);
  if (c) {
    if (selUnit && c.owner !== 'me' && hexDist(selUnit, c) <= attackRange(selUnit)) {
      attackCity(selUnit, c); selectUnit(null); return;
    }
    if (c.owner === 'me') openCity(c.id);
    else if (c.owner === 'auto') toast('🏳 ' + c.name + ' — автономия. Присылает дань.');
    else toast('🏴 ' + c.name + ' · прочность ' + Math.round(c.hp) + ' — бери штурмом');
    return;
  }
  if (!G.fog.explored[hexKey(t.q, t.r)]) { toast('🌫 Не разведано'); return; }

  var u = unitAt(t.q, t.r);
  if (selUnit) {
    if (u && u.side !== 'me' && u !== selUnit) {
      if (hexDist(selUnit, u) <= attackRange(selUnit)) { attack(selUnit, u); selectUnit(null); return; }
    }
    if (!u && reachTiles.some(function (rt) { return rt.q === t.q && rt.r === t.r; })) {
      moveUnit(selUnit, t); return;
    }
  }
  if (u && u.side === 'me') { selectUnit(u); return; }
  if (u && u.side === 'foe') {
    toast('⚔️ ' + UNITS[u.type].name + ' врага: ' + u.hp + '/' + u.maxHp + ' HP');
    selectUnit(null); return;
  }
  selectUnit(null);
  openTile(t);
}

function selectUnit(u) {
  selUnit = u;
  drawHighlights();
  updateUnitBar();
}

function floatAt(pos, text, color) {
  var el = document.createElement('div');
  el.className = 'lbl fx';
  el.textContent = text;
  el.style.color = color || '#fff';
  el.style.transition = 'transform 1s ease-out, opacity 1s';
  $('labels').appendChild(el);
  var p = project(pos);
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  requestAnimationFrame(function () { el.style.transform = 'translate(-50%,-240%)'; el.style.opacity = '0'; });
  setTimeout(function () { el.remove(); }, 1100);
}

function spawnFx(target, dmg) {
  if (!target.mesh) return;
  target.hitT = 0.25;
  floatAt(target.mesh.position.clone().setY(target.mesh.position.y + 2.0), '−' + dmg, '#ff9a9a');
}
