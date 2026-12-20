// 747-8I landing gear, metres.  +z is aft, +x is right, y=0 is ground.
// The two Boeing general-arrangement views fix the gear stations and track;
// the smaller mechanical details and door outlines are modelled approximations.
function addGear(K) {
  const {gear, paint, metal, navy} = K;
  const T = THREE;
  const rubber = new T.MeshStandardMaterial({color: 0x242728, roughness: 0.91, metalness: 0.02});
  const rubberEdge = new T.MeshStandardMaterial({color: 0x343737, roughness: 0.86, metalness: 0.02});
  const darkSteel = new T.MeshStandardMaterial({color: 0x51585a, roughness: 0.49, metalness: 0.76});
  const brakeMat = new T.MeshStandardMaterial({color: 0x484b49, roughness: 0.75, metalness: 0.55});
  const recess = new T.MeshStandardMaterial({color: 0x303638, roughness: 0.7, metalness: 0.42});
  const hydraulic = new T.MeshStandardMaterial({color: 0x111717, roughness: 0.76, metalness: 0.04});
  const primer = new T.MeshStandardMaterial({color: 0xb7b9a9, roughness: 0.74, metalness: 0.18});
  const seal = new T.MeshStandardMaterial({color: 0x626963, roughness: 0.82, metalness: 0.1});
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const cylCache = new Map();
  const boxCache = new Map();
  // All geometry remains in aircraft coordinates. Each moving part is a
  // separate root-level batch; the old viewer still gets the original meshes.
  let target = gear;
  const animated = typeof K.moving === 'function';
  const phase = (value, start, end) => {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  function part(name, update, exposed = false) {
    if (animated) return K.moving(name, update);
    if (exposed && K.gearParts) {
      const group = new T.Group();
      group.name = name;
      gear.add(group);
      return group;
    }
    return gear;
  }
  // 0 is down, 1 is up. Clear the small leaves first; the larger well
  // covers start closing at .76, after the rigid gear has swung inside.
  const legProgress = state => phase(state.gear, .14, .76);
  function bodyClearance(state) {
    // Approximate short trunnion travel clears the forward leaf before it opens.
    return .28 * phase(state.gear, 0, .05) * (1 - phase(state.gear, .41, .54));
  }
  function legMotion(group, state, pivot, axis, angle, lift = 0, aft = 0, clearance = 0, progress = legProgress) {
    const t = progress(state);
    K.pivot(group, pivot, axis, angle * t, [0, lift * t, aft * t + clearance]);
    group.visible = state.gear < 1;
  }
  function doorMotion(group, state, pivot, axis, side, closedAngle) {
    const open = side * .40 * phase(state.gear, 0, .14);
    const close = phase(state.gear, .76, 1);
    K.pivot(group, pivot, axis, open * (1 - close) + closedAngle * close);
    // The matching curved exterior skin takes over at the closed position.
    group.visible = state.gear < .99;
  }
  // Angle from the deployed (outboard, down) leaf to its closed half-bay
  // vector. The sloping hinge introduces only a small longitudinal skew.
  function closedDoorAngle(side, spread, drop, dx, dy) {
    const x = side * spread, y = -drop;
    return Math.atan2(x * dy - y * dx, x * dx + y * dy);
  }

  function mesh(geometry, material, position) {
    const m = new T.Mesh(geometry, material);
    if (position) m.position.copy(position);
    target.add(m);
    return m;
  }
  // Cylinders are unit length so their geometry can be shared by all linkages.
  function rod(a, b, radius, material, segments = 12, radiusEnd = radius) {
    const key = radius + '/' + radiusEnd + '/' + segments;
    let g = cylCache.get(key);
    if (!g) {
      g = new T.CylinderGeometry(radiusEnd, radius, 1, segments, 1, false);
      cylCache.set(key, g);
    }
    const d = new T.Vector3().subVectors(b, a);
    const length = d.length();
    if (length < 1e-6) return null;
    const m = mesh(g, material, new T.Vector3().addVectors(a, b).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize());
    m.scale.y = length;
    return m;
  }
  function axial(x, y, z, length, radius, material, segments = 24) {
    return rod(v(x - length / 2, y, z), v(x + length / 2, y, z), radius, material, segments);
  }
  function box(x, y, z, sx, sy, sz, material) {
    const key = sx + '/' + sy + '/' + sz;
    let g = boxCache.get(key);
    if (!g) { g = new T.BoxGeometry(sx, sy, sz); boxCache.set(key, g); }
    return mesh(g, material, v(x, y, z));
  }
  function tube(points, radius, material) {
    const curve = new T.CatmullRomCurve3(points.map(p => v(p[0], p[1], p[2])));
    return mesh(new T.TubeGeometry(curve, Math.max(16, points.length * 7), radius, 6, false), material);
  }
  function torusX(x, y, z, radius, section, material, radial = 48) {
    const m = mesh(new T.TorusGeometry(radius, section, 6, radial), material, v(x, y, z));
    m.rotation.y = Math.PI / 2;
    return m;
  }

  // A continuous meridian makes round shoulders, real recessed circumferential
  // grooves and sidewalls.  The small flat at the bottom is the loaded contact patch.
  function tireGeometry(radius, width) {
    const profile = [
      [-0.500, 0.465], [-0.505, 0.505], [-0.510, 0.625],
      [-0.500, 0.730], [-0.475, 0.820], [-0.435, 0.900],
      [-0.385, 0.960], [-0.330, 0.992], [-0.285, 1.000]
    ];
    for (const c of [-0.23, -0.077, 0.077, 0.23]) {
      profile.push([c - 0.020, 1.000], [c - 0.012, 0.984],
                   [c + 0.012, 0.984], [c + 0.020, 1.000]);
    }
    profile.push([0.285, 1.000], [0.330, 0.992], [0.385, 0.960],
      [0.435, 0.900], [0.475, 0.820], [0.500, 0.730],
      [0.510, 0.625], [0.505, 0.505], [0.500, 0.465]);
    const n = 80, positions = [], indices = [];
    for (const [px, pr] of profile) {
      for (let j = 0; j <= n; j++) {
        const a = 2 * Math.PI * j / n;
        const ry = radius * pr * Math.sin(a);
        // Flatten only the last few millimetres, without putting vertices underground.
        positions.push(px * width, Math.max(0.004 - radius, ry), radius * pr * Math.cos(a));
      }
    }
    for (let i = 0; i < profile.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = i * (n + 1) + j, b = a + n + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    // The angular seam has duplicated vertices; weld its shading normals.
    const normals = g.attributes.normal;
    for (let i = 0; i < profile.length; i++) {
      const a = i * (n + 1), b = a + n;
      const nx = normals.getX(a) + normals.getX(b);
      const ny = normals.getY(a) + normals.getY(b);
      const nz = normals.getZ(a) + normals.getZ(b);
      const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
      normals.setXYZ(a, nx * inv, ny * inv, nz * inv);
      normals.setXYZ(b, nx * inv, ny * inv, nz * inv);
    }
    normals.needsUpdate = true;
    return g;
  }
  const mainTire = tireGeometry(0.655, 0.53);
  const noseTire = tireGeometry(0.565, 0.36);

  function wheel(x, y, z, radius, width, tire) {
    mesh(tire, rubber, v(x, y, z));
    const r = radius * 0.472;
    // The barrel fills only the central bore, not the rubber sidewall.
    axial(x, y, z, width * 1.015, r, metal, 40);
    for (const s of [-1, 1]) {
      const face = x + s * width * 0.510;
      axial(face + s * 0.003, y, z, 0.010, r * 0.96, metal, 40);
      axial(face + s * 0.010, y, z, 0.009, r * 0.77, recess, 32);
      axial(face + s * 0.016, y, z, 0.010, r * 0.62, darkSteel, 32);
      axial(face + s * 0.023, y, z, 0.011, r * 0.31, metal, 24);
      axial(face + s * 0.031, y, z, 0.008, r * 0.16, darkSteel, 20);
      torusX(face + s * 0.011, y, z, r * 0.87, 0.008, metal, 36);
      torusX(face + s * 0.022, y, z, r * 0.52, 0.004, metal, 28);
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI * 2 / 10;
        const yy = y + Math.sin(a) * r * 0.49;
        const zz = z + Math.cos(a) * r * 0.49;
        axial(face + s * 0.025, yy, zz, 0.010, 0.012, metal, 8);
      }
      if (tire === mainTire) {
        // Short cast lands in the recessed outer annulus, between the rim
        // flange and the bolt circle. They do not project onto the tyre.
        for (let i = 0; i < 10; i++) {
          const a = i * Math.PI * 2 / 10;
          const p = k => v(face + s * 0.017, y + Math.sin(a) * r * k, z + Math.cos(a) * r * k);
          rod(p(0.64), p(0.74), 0.009, metal, 6);
        }
      }
      // A fine moulded bead just outside the rim, not a painted whitewall.
      torusX(face + s * 0.001, y, z, r * 1.06, 0.006, rubberEdge, 40);
    }
  }

  function pin(x, y, z, width, radius = 0.055) {
    axial(x, y, z, width, radius, darkSteel, 16);
    axial(x - width / 2 - 0.004, y, z, 0.012, radius * 0.67, metal, 16);
    axial(x + width / 2 + 0.004, y, z, 0.012, radius * 0.67, metal, 16);
  }

  // A torque link has two paired, open triangular cheeks and three cross pins.
  function scissors(x, z, lowerY, upperY, projection, halfWidth, r) {
    const midY = (lowerY + upperY) / 2;
    for (const s of [-1, 1]) {
      const xx = x + s * halfWidth;
      const lo = v(xx, lowerY, z), mid = v(xx, midY, z - projection), hi = v(xx, upperY, z);
      const nearLo = v(xx, lowerY + (upperY - lowerY) * 0.27, z - 0.025);
      const nearHi = v(xx, upperY - (upperY - lowerY) * 0.27, z - 0.025);
      rod(lo, mid, r, metal, 10); rod(nearLo, mid, r * 0.8, metal, 10);
      rod(hi, mid, r, metal, 10); rod(nearHi, mid, r * 0.8, metal, 10);
    }
    pin(x, lowerY, z, halfWidth * 2 + 0.045, r * 1.65);
    pin(x, midY, z - projection, halfWidth * 2 + 0.045, r * 1.65);
    pin(x, upperY, z, halfWidth * 2 + 0.045, r * 1.65);
  }

  // Convex, tapered gear door: separate exterior and interior skins, edge seal,
  // interior frames and hinges.  The top edge stays on the supplied belly line.
  function door(cx, z, side, topY, topOffset, spread, drop, length) {
    const x0 = cx + side * topOffset;
    const z0 = z - length / 2;
    const outline = [[0, 0.10], [0, length - 0.10], [0.16, length],
                     [1, length - 0.18], [1, 0.18], [0.16, 0]];
    const outward = v(side * drop, spread, 0).normalize();
    function point(u, zz, depth) {
      return v(x0 + side * spread * u, topY - drop * u, z0 + zz)
        .addScaledVector(outward, depth);
    }
    function skin(depth, normal, material) {
      const pts = outline.map(p => point(p[0], p[1], depth));
      const cross = new T.Vector3().subVectors(pts[1], pts[0])
        .cross(new T.Vector3().subVectors(pts[2], pts[0]));
      const forward = cross.dot(normal) >= 0;
      const pos = [], idx = [];
      for (const p of pts) pos.push(p.x, p.y, p.z);
      for (let i = 1; i < pts.length - 1; i++) {
        if (forward) idx.push(0, i, i + 1); else idx.push(0, i + 1, i);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      mesh(g, material);
    }
    skin(0, outward, paint);
    skin(-0.025, outward.clone().multiplyScalar(-1), primer);
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      rod(point(a[0], a[1], -0.013), point(b[0], b[1], -0.013), 0.018, seal, 8);
    }
    // Shallow formed ribs on the inside, clear of the outer painted face.
    for (const f of [0.23, 0.50, 0.77]) {
      rod(point(0.13, length * f, -0.041), point(0.88, length * f, -0.041), 0.014, metal, 8);
    }
    rod(point(0.48, 0.18, -0.041), point(0.48, length - 0.18, -0.041), 0.012, primer, 8);
    for (const f of [0.22, 0.78]) {
      const h = point(0.025, length * f, -0.01);
      rod(v(h.x, h.y, h.z - 0.075), v(h.x, h.y, h.z + 0.075), 0.035, darkSteel, 12);
      rod(v(h.x, h.y, h.z - 0.081), v(h.x, h.y, h.z + 0.081), 0.014, metal, 10);
    }
  }

  // Main-door hinge is the actual sampled pocket edge, not the truck centre.
  // The door has a clipped, asymmetric free edge and thin inner stiffeners;
  // these are deliberately separate from the wheel-well lining.
  function mainDoor(a, b, side, spread, drop, wing, outboard) {
    const outward = v(side * drop, spread, 0).normalize();
    const outline = [[0, .035], [0, .965], [.20, 1], [1, .90],
                     [1, .18], [.58, .075], [.26, 0]];
    function point(u, t, depth = 0) {
      return a.clone().lerp(b, t).add(v(side * spread * u, -drop * u, 0))
        .addScaledVector(outward, depth);
    }
    function face(depth, normal, material) {
      const p = outline.map(([u, t]) => point(u, t, depth));
      const forward = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).dot(normal) >= 0;
      const vertices = [], indices = [];
      p.forEach(q => vertices.push(q.x, q.y, q.z));
      for (let i = 1; i < p.length - 1; i++) {
        if (forward) indices.push(0, i, i + 1); else indices.push(0, i + 1, i);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      g.setIndex(indices); g.computeVertexNormals(); mesh(g, material);
    }
    face(0, outward, paint);
    face(-.022, outward.clone().negate(), primer);
    // Close the sheet edges and put a fine seal on their centreline.
    for (let i = 0; i < outline.length; i++) {
      const [u, t] = outline[i], [u2, t2] = outline[(i + 1) % outline.length];
      const p = [point(u, t), point(u2, t2), point(u2, t2, -.022), point(u, t, -.022)];
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(q => [q.x, q.y, q.z]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]);
      g.computeVertexNormals(); mesh(g, primer);
      rod(point(u, t, -.011), point(u2, t2, -.011), .009, seal, 8);
    }
    // Shallow formed webs, with a narrow cap. The ends stop inside the outline.
    function rib(u0, t0, u1, t1) {
      const p = [point(u0, t0, -.022), point(u1, t1, -.022),
                 point(u1, t1, -.055), point(u0, t0, -.055)];
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(q => [q.x, q.y, q.z]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]);
      g.computeVertexNormals(); mesh(g, primer);
      rod(p[3], p[2], .008, metal, 6);
    }
    for (const t of [.27, .50, .73]) rib(.09, t, .91, t);
    rib(.53, .13, .53, .88);
    // Two hinge knuckles lie along the sill; short lugs enter the pocket wall.
    for (const t of [.22, .78]) {
      const h = point(0, t), lo = point(0, t - .035), hi = point(0, t + .035);
      rod(lo, hi, .027, darkSteel, 12);
      rod(h, h.clone().add(v(-side * .075, .085, 0)), .025, metal, 10);
    }
    if (outboard) {
      // One telescoping support per outboard leaf. Its upper pivot is on the
      // vertical pocket wall; the lower lug is on the inside of the leaf.
      const root = point(0, .57).add(v(0, .16, 0));
      const lug = point(.48, .57, -.055);
      const split = root.clone().lerp(lug, wing ? .55 : .5);
      rod(root, split, .035, darkSteel, 12);
      rod(split, lug, .019, metal, 12);
      rod(point(.48, .57, -.022), lug, .024, metal, 10);
      for (const p of [root, lug])
        rod(p.clone().add(v(0, 0, -.045)), p.clone().add(v(0, 0, .045)), .028, darkSteel, 10);
    }
  }

  function mainGear(x, z, topY, wing) {
    const axleY = 0.651, pitch = 0.72, side = Math.sign(x);
    const name = (wing ? 'wing' : 'body') + (side < 0 ? 'Left' : 'Right');
    const pivot = [x, topY, z - .15];
    const axis = wing ? [0, 0, 1] : [1, 0, 0];
    // +z is aft: wing bogies swing inward, body bogies forward.
    const angle = wing ? -side * 1.48 : 1.35;
    // Virtual trunnion travel accommodates the approximate bays. Keep the
    // body bogies aft of the wing bogies and above the belly when stowed.
    const lift = wing ? .45 : .90, aft = wing ? 0 : .35;
    // Stow the wing trucks first so their tyres do not pass through the body trucks.
    const progress = state => wing ? phase(state.gear, .14, .46) : phase(state.gear, .40, .76);
    // The truck pitches about its own pin before following the leg. Compose
    // two world-coordinate pivot transforms, without recentering the meshes.
    const legPose = animated ? new T.Group() : null;
    const axlePin = [x, .94, z];
    const unld = state => (state.airborne || 0) * (1 - phase(state.gear, 0, .22));
    function mainPose(state, t) {
      K.pivot(legPose, pivot, axis, angle * t, [0, lift * t, aft * t + (wing ? 0 : bodyClearance(state))]);
      legPose.updateMatrix();
    }
    target = part(name + 'Truck', (group, state) => {
      // applyMatrix4 decomposes the pose; reset any round-off in its scale.
      group.scale.set(1, 1, 1);
      const t = progress(state), u = unld(state);
      // Unloaded 747 bogies extend on the oleo and hang nose-high in flight
      // so rear tyres touch down first; retracting levels into bay pitch.
      const pitch = (wing ? -.48 * phase(state.gear, .08, .38) : -angle * t) + (wing ? .78 : .70) * u;
      K.pivot(group, axlePin, [1, 0, 0], pitch, [0, -.16 * u, 0]);
      mainPose(state, t);
      group.applyMatrix4(legPose.matrix);
      group.visible = state.gear < 1;
    });
    // Chrome inner piston overlap keeps the oleo continuous when extended in flight.
    rod(v(x, 0.94, z), v(x, 1.18, z - 0.014), 0.123, metal, 24);
    // Forged truck beam lies entirely between the paired tyres.
    box(x, 0.765, z, 0.205, 0.22, 1.64, darkSteel);
    box(x, 0.885, z, 0.16, 0.07, 0.88, metal);
    for (const dz of [-pitch, pitch]) {
      const az = z + dz;
      axial(x, axleY, az, 1.72, 0.092, darkSteel, 20);
      pin(x, 0.765, az, 0.26, 0.09);
      for (const side of [-1, 1]) {
        // Brake stack sits in the gap between the truck and the tyre's inner face.
        axial(x + side * 0.243, axleY, az, 0.162, 0.261, brakeMat, 32);
        for(const dx of [.17,.22,.27,.315])axial(x + side * dx, axleY, az, .017, .275, darkSteel, 28);
        wheel(x + side * 0.595, axleY, az, 0.655, 0.53, mainTire);
      }
    }
    target = part(name + 'Leg', (group, state) => {
      if (!wing) return legMotion(group, state, pivot, axis, angle, lift, aft, bodyClearance(state), progress);
      const t = progress(state);
      // Follow the original truck path, but let the upper wing leg tuck down
      // about the shared pin as it folds. The pin itself stays on the truck.
      group.scale.set(1, 1, 1);
      K.pivot(group, axlePin, axis, -side * .225 * t);
      mainPose(state, t);
      group.applyMatrix4(legPose.matrix);
      group.visible = state.gear < 1;
    });
    // Oleopneumatic leg: polished sliding piston below the larger upper barrel.
    const base = v(x, 0.94, z);
    const knee = v(x, 1.54, z - 0.035);
    const top = v(x, topY, z - 0.15);
    // On the wing, run the trunnion fore/aft along the fold axis. A long
    // transverse mount or side stay would sweep up through the thin airfoil.
    if (wing) rod(v(x, topY-.09, z-.78), v(x, topY-.09, z+.29), .094, darkSteel, 18);
    else axial(x, topY-.09, z-.145, 1.55, .094, darkSteel, 18);
    const inboard = -side;
    const stayKnee = v(x + inboard * (wing ? .12 : .51), topY-.23, z-.53);
    rod(v(x, 1.51, z-.19), stayKnee, .065, paint, 12);
    rod(stayKnee, v(x + inboard * (wing ? .15 : .73), topY-.06, z-.55), .083, metal, 12);
    rod(base, knee, 0.125, metal, 24);
    rod(v(x, 1.43, z - 0.029), top, 0.174, paint, 24, 0.155);
    rod(v(x, 1.42, z - 0.029), v(x, 1.53, z - 0.035), 0.186, darkSteel, 24);
    rod(v(x, 1.38, z - 0.026), v(x, 1.43, z - 0.029), 0.177, metal, 24);
    pin(x, 0.98, z, 0.34, 0.105);
    pin(x, topY - 0.09, z - 0.145, 0.43, 0.095);
    scissors(x, z - 0.115, 1.04, 1.72, 0.34, 0.105, 0.036);

    // Fore/aft drag stays meet above the tyres and have visible lock joints.
    for (const s of [-1, 1]) {
      const end = v(x, topY - 0.025, z + s * (wing ? .78 : 1.03) - (wing?.35:0));
      const joint = v(x, Math.max(1.59, topY - (wing ? 1.42 : 0.50)), z + s * 0.47);
      const root = v(x, 1.48, z + s * 0.12);
      rod(root, joint, 0.067, metal, 14);
      rod(joint, end, 0.079, paint, 14, 0.062);
      pin(x, joint.y, joint.z, 0.25, 0.067);
      pin(x, end.y, end.z, 0.24, 0.055);
    }
    // Hydraulic lines are routed down the clear side of the leg and into each brake.
    for (const s of [-1, 1]) {
      // The wing's inboard line becomes the upper line during the fold.
      // Run it along the forward face instead of standing it off inboard.
      const forwardLine = wing && s === inboard;
      if (forwardLine) {
        tube([[x, topY - .10, z - .33],
              [x, topY - .45, z - .31],
              [x, 1.63, z - .24],
              [x + s * .08, 1.28, z - .09],
              [x + s * .10, .98, z + .23]], .018, hydraulic);
        rod(v(x, topY - .10, z - .29), v(x, topY - .10, z - .33), .012, metal, 8);
        rod(v(x, 1.63, z - .19), v(x, 1.63, z - .24), .012, metal, 8);
      } else {
        tube([[x + s * .18, topY - .10, z - .14],
              [x + s * .21, Math.max(1.85, topY - .45), z - .10],
              [x + s * .19, 1.63, z + .03],
              [x + s * .11, 1.28, z + .12],
              [x + s * .10, .98, z + .23]], .018, hydraulic);
        // Small stand-offs secure the flexible line to the leg and truck.
        rod(v(x + s * .15, topY - .10, z - .14), v(x + s * .18, topY - .10, z - .14), .012, metal, 8);
        rod(v(x + s * .15, 1.63, z + .03), v(x + s * .19, 1.63, z + .03), .012, metal, 8);
        rod(v(x + s * .11, 1.28, z + .06), v(x + s * .11, 1.28, z + .12), .012, metal, 8);
      }
      rod(v(x + s * .10, .875, z + .23), v(x + s * .10, .98, z + .23), .012, metal, 8);
      for (const dz of [-pitch, pitch]) {
        // Follow the side of the truck, then terminate on the brake stack,
        // rather than ending in the air between stack and beam.
        tube([[x + s * 0.10, 0.98, z + 0.23],
              [x + s * 0.12, 0.99, z + dz * 0.60],
              [x + s * 0.14, 0.92, z + dz * 0.92],
              [x + s * 0.17, 0.83, z + dz]], 0.013, hydraulic);
      }
    }
    // A caller supplying curved surface doors owns both leaves and their ribs.
    if (!K.surfaceDoors) for (const side of [-1, 1]) {
      const outboard = side === Math.sign(x), h = Math.sign(x);
      let a, b, oppositeA, oppositeB;
      if (wing) {
        // wings.js pocket: x=4.63/6.37, chord grid 28..32. The two
        // hinge lines are staggered and rise aft with the wing underside.
        const rim = outboard ? [6.37, 3.7640, 35.2762, 3.8869, 36.7749]
                             : [4.63, 3.6344, 34.3737, 3.7707, 36.0151];
        const other = outboard ? [4.63, 3.6344, 34.3737, 3.7707, 36.0151]
                               : [6.37, 3.7640, 35.2762, 3.8869, 36.7749];
        a = v(h * rim[0], rim[1], rim[2]); b = v(h * rim[0], rim[3], rim[4]);
        oppositeA = v(h * other[0], other[1], other[2]);
        oppositeB = v(h * other[0], other[3], other[4]);
      } else {
        // body.js pocket: longitudinal samples 212..221, polar 140/151.
        const za = 74.22 * (.5 - .5 * Math.cos(212 * Math.PI / 420));
        const zb = 74.22 * (.5 - .5 * Math.cos(221 * Math.PI / 420));
        const angle = Math.PI * (outboard ? 140 : 151) / 160;
        const pa = section(za, angle), pb = section(zb, angle);
        a = v(h * pa[0], pa[1], za); b = v(h * pb[0], pb[1], zb);
        const otherAngle = Math.PI * (outboard ? 151 : 140) / 160;
        const qa = section(za, otherAngle), qb = section(zb, otherAngle);
        oppositeA = v(h * qa[0], qa[1], za); oppositeB = v(h * qb[0], qb[1], zb);
      }
      // Each rigid leaf spans half the opening, not the old oversized flap.
      const dx = (oppositeA.x + oppositeB.x - a.x - b.x) / 4;
      const dy = (oppositeA.y + oppositeB.y - a.y - b.y) / 4;
      const width = Math.hypot(dx, dy);
      const oldSpread = wing ? (outboard ? .29 : .24) : .13;
      const oldDrop = wing ? (outboard ? 1.36 : .86) : (outboard ? .52 : .38);
      const factor = width / Math.hypot(oldSpread, oldDrop);
      const spread = oldSpread * factor, drop = oldDrop * factor;
      const hingeAxis = b.clone().sub(a).normalize().toArray();
      const closed = closedDoorAngle(side, spread, drop, dx, dy);
      target = part(name + (outboard ? 'OuterDoor' : 'InnerDoor'), (group, state) =>
        doorMotion(group, state, a.toArray(), hingeAxis, side, closed));
      mainDoor(a, b, side, spread, drop, wing, outboard);
    }
  }

  function noseGear() {
    const z = 7.74, y = 0.561;
    const leg = part('noseLeg', (group, state) =>
      // +z is aft: rotate the axle toward the nose into the forward bay.
      legMotion(group, state, [0, 2.96, 7.64], [1, 0, 0], Math.PI / 2, .65), true);
    if (K.gearParts) K.gearParts.noseLeg = leg;
    target = leg;
    axial(0, y, z, 1.14, 0.072, darkSteel, 20);
    for (const side of [-1, 1]) {
      wheel(side * 0.285, y, z, 0.565, 0.36, noseTire);
      // The fork stays outside the tyre envelope until above its crown.
      rod(v(side * 0.55, y, z), v(side * 0.55, 1.18, z + 0.035), 0.068, paint, 16);
      rod(v(side * 0.55, 1.18, z + 0.035), v(side * 0.14, 1.45, z + 0.01), 0.068, paint, 16);
      axial(side * 0.55, y, z, 0.045, 0.09, metal, 20);
    }
    rod(v(0, 1.27, z), v(0, 1.78, z - 0.025), 0.102, metal, 24);
    rod(v(0, 1.70, z - 0.021), v(0, 2.96, z - 0.10), 0.14, paint, 24, 0.125);
    rod(v(0, 1.68, z - 0.02), v(0, 1.76, z - 0.025), 0.15, darkSteel, 20);
    pin(0, 2.56, z - 0.09, 0.34, 0.075);
    scissors(0, z - 0.11, 1.29, 1.90, 0.27, 0.085, 0.028);
    // Steering collar and paired actuator cylinders above the tyre envelope.
    rod(v(0, 1.32, z), v(0, 1.48, z), 0.14, darkSteel, 20);
    for (const side of [-1, 1]) {
      rod(v(side * 0.13, 1.48, z + 0.09), v(side * 0.29, 1.80, z + 0.18), 0.042, metal, 12);
      rod(v(side * 0.29, 1.80, z + 0.18), v(side * 0.18, 2.10, z + 0.05), 0.052, paint, 12);
      tube([[side * 0.15, 2.48, z - 0.08], [side * 0.18, 2.10, z + 0.04],
            [side * 0.22, 1.76, z + 0.15], [side * 0.20, 1.49, z + 0.10]], 0.015, hydraulic);
    }
    for (const side of [-1, 1]) {
      const name = side < 0 ? 'noseLeft' : 'noseRight';
      const doorZ = (6.606 + 8.801) / 2, spread = .09;
      const drop = Math.sqrt(.55 * .55 - spread * spread);
      const closed = closedDoorAngle(side, spread, drop, -side * .55, 0);
      // Retain the attachment keys without registering empty moving channels
      // when the surface implementation supplies the actual door geometry.
      const leaf = K.surfaceDoors ? new T.Group() : part(name, (group, state) =>
        doorMotion(group, state, [side * .55, 3.06, doorZ], [0, 0, 1], side, closed), true);
      if (K.surfaceDoors) { leaf.name = name; gear.add(leaf); }
      if (K.gearParts) K.gearParts[name] = leaf;
      if (!K.surfaceDoors) {
        target = leaf;
        door(0, doorZ, side, 3.06, .55, spread, drop, 8.801 - 6.606);
      }
    }
    target = leg;
    // Aft drag brace and its locking joint.
    rod(v(0, 1.57, z + 0.12), v(0, 2.07, z + 0.63), 0.055, metal, 14);
    rod(v(0, 2.07, z + 0.63), v(0, 2.84, z + 1.13), 0.067, paint, 14);
    pin(0, 2.07, z + 0.63, 0.22, 0.06);
  }

  noseGear();
  for(const side of [-1,1]){
    mainGear(side*trucks.wing.x,trucks.wing.z,4.405,true);
    mainGear(side*trucks.body.x,trucks.body.z,2.81,false);
  }
  target = gear;
}
