// Check both wing struts against the upper airfoil, including the spoiler cutouts.
// This is a sampled clearance check, not continuous collision certification.
const fs = require('node:fs'), assert = require('node:assert/strict');
const code = ['geometry', 'underside', 'keel', 'mechanics', 'covers', 'wings', 'gear']
  .map(n => fs.readFileSync(__dirname + '/' + n + '.js', 'utf8')).join('\n');
new Function('THREE', 'assert', code + `
const root = group('test'), rig = createRig(root);
const gear = group('Gear', root), wing = group('Wing', root);
sectionLayers.set(wing, {rig, open: group('Open wells', root), closed: group('Closed doors', root)});
addGear({gear, ...rig, surfaceDoors: true, paint, metal, navy});
addWings({plane: wing, ...rig, paint, metal, navy});
const skins = wing.children.filter(m => m.userData.upperWingSkin);
assert.equal(skins.length, 2);
const grid = new Map(), cell = .5, key = (x, z) => x + ',' + z;
for (const skin of skins) {
  const p = skin.geometry.attributes.position;
  // All chord samples remain in the mesh even where the index omits moving
  // panels. Rebuild that part of the airfoil envelope from the same vertices.
  let stride = 1;
  while (stride < p.count && p.getX(stride) === p.getX(0)) stride++;
  assert(stride < p.count && p.count % stride === 0);
  for (let i = 0; i < p.count - stride; i++) {
    if (i % stride === stride - 1) continue;
    for (const ids of [[i, i + 1, i + stride], [i + stride, i + 1, i + stride + 1]]) {
      const tri = ids.map(j => V().fromBufferAttribute(p, j));
      const xs = tri.map(q => q.x), zs = tri.map(q => q.z);
      for (let x = Math.floor(Math.min(...xs) / cell); x <= Math.floor(Math.max(...xs) / cell); x++) {
        for (let z = Math.floor(Math.min(...zs) / cell); z <= Math.floor(Math.max(...zs) / cell); z++) {
          const k = key(x, z);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(tri);
        }
      }
    }
  }
}
const ray = new T.Ray(V(), V(0, -1, 0)), hit = V(), q = V();
const state = {gear: 0, wiper: 0, flaps: 0, spoilers: 0, doors: Array(5).fill(0), upper: 0, cargo: 0};
let min = Infinity;
for (let i = 0; i <= 200; i++) {
  state.gear = i / 200;
  rig.pose(state); root.updateMatrixWorld(true);
  for (const [side, sign] of [['Left', -1], ['Right', 1]]) {
    const find = name => rig.channels.find(c => c.node.name === 'wing' + side + name).node;
    const leg = find('Leg'), truck = find('Truck');
    const pin = V(sign * trucks.wing.x, .94, trucks.wing.z);
    assert(pin.clone().applyMatrix4(leg.matrixWorld).distanceTo(pin.clone().applyMatrix4(truck.matrixWorld)) < 1e-8,
      leg.name + ' detached from the truck pin');
    for (const m of leg.children) {
      const p = m.geometry.attributes.position;
      for (let j = 0; j < p.count; j++) {
        q.fromBufferAttribute(p, j).applyMatrix4(m.matrixWorld);
        // The inboard wing-root envelope is buried inside the fuselage; it
        // is not an exterior constraint on hardware entering the common bay.
        if (Math.abs(q.x) < 3.1) continue;
        ray.origin.set(q.x, 8, q.z);
        let y = -Infinity;
        for (const [a, b, c] of grid.get(key(Math.floor(q.x / cell), Math.floor(q.z / cell))) || []) {
          if (ray.intersectTriangle(a, b, c, false, hit)) y = Math.max(y, hit.y);
        }
        if (!Number.isFinite(y)) continue;
        const clearance = y - q.y;
        assert(clearance >= .02, leg.name + ' clearance at gear=' + state.gear + ': ' + clearance.toFixed(3) + ' m');
        min = Math.min(min, clearance);
      }
    }
  }
}
assert(Number.isFinite(min));
console.log('PASS: both wing struts clear the upper airfoil at 201 poses; minimum sampled gap ' + min.toFixed(3) + ' m.');
`)(require('../three.min.js'), assert);
