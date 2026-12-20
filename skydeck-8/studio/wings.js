function addWings(K) {
  const { plane, metal } = K;

  // Planform traced from the 747-8 general-dimensions plan: 255 px at the
  // nose, approximately 6.55 px/m, and 429 px at the aircraft centreline.
  // Each station is [half span, leading edge z, trailing edge z, LE height,
  //                 maximum section thickness], in metres.
  const stations = [
    [0.00, 21.45, 38.80, 4.02, 1.94],
    [3.25, 24.50, 39.05, 4.04, 1.72],
    [7.00, 28.05, 40.05, 4.22, 1.38],
    [11.93, 32.70, 42.05, 4.80, 1.04],
    [16.00, 36.55, 44.12, 5.19, 0.84],
    [21.18, 41.60, 47.15, 5.70, 0.63],
    [26.00, 45.20, 50.03, 6.09, 0.46],
    [30.20, 48.85, 52.62, 6.38, 0.32],
    [32.00, 50.22, 53.58, 6.52, 0.25],
    [33.67, 53.44, 54.91, 6.63, 0.16],
    [34.20, 54.26, 55.34, 6.68, 0.10]
  ];
  const wingUpper = new THREE.MeshStandardMaterial({ color: 0xc6c9c8, roughness: 0.76, metalness: 0.08 });
  const wingLower = new THREE.MeshStandardMaterial({ color: 0xb9bdbd, roughness: 0.76, metalness: 0.08 });
  const control = new THREE.MeshStandardMaterial({ color: 0xd0d2d0, roughness: 0.74, metalness: 0.07 });
  const fairingMat = new THREE.MeshStandardMaterial({ color: 0xc9cdcc, roughness: 0.69, metalness: 0.10 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x777e7e, roughness: 0.85 });
  const fineSeam = new THREE.MeshStandardMaterial({ color: 0x9ca3a2, roughness: 0.85 });
  const walkway = new THREE.MeshStandardMaterial({ color: 0x454c4c, roughness: 0.91 });
  const escape = new THREE.MeshStandardMaterial({ color: 0xd9b94e, roughness: 0.83 });
  const wickMat = new THREE.MeshStandardMaterial({ color: 0x292f30, roughness: 0.74 });
  const redLamp = new THREE.MeshStandardMaterial({ color: 0xd41b16, emissive: 0x7d0705, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.15 });
  const greenLamp = new THREE.MeshStandardMaterial({ color: 0x17a464, emissive: 0x075b31, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.15 });
  const whiteLamp = new THREE.MeshStandardMaterial({ color: 0xe9f3f1, emissive: 0x788c88, emissiveIntensity: 0.38, roughness: 0.25 });

  function section(x) {
    x = Math.max(0, Math.min(34.2, x));
    let i = 0;
    while (i < stations.length - 2 && x > stations[i + 1][0]) i++;
    const a = stations[i], b = stations[i + 1];
    const t = (x - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
      a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t];
  }
  function point(side, x, q, upper, lift) {
    const s = section(x), chord = s[1] - s[0];
    q = Math.max(0, Math.min(1, q));
    // Closed, rounded nose and thin trailing edge. The modest camber and
    // flatter upper surface give a more appropriate transport-airfoil section.
    const h = 5 * s[3] * (0.2969 * Math.sqrt(q) - 0.1260 * q -
      0.3516 * q * q + 0.2843 * q * q * q - 0.1036 * q * q * q * q);
    const camber = chord * 0.014 * Math.sin(Math.PI * q) * (1 - 0.32 * x / 34.2);
    const y = s[2] + camber + (upper ? h * 0.88 : -h * 1.12) + (upper ? lift : -lift);
    return [side * x, y, s[0] + chord * q];
  }
  function meshGeometry(vertices, indices, uvs) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    // Keep the same attributes as Three's primitive meshes for material merges.
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs || new Array(vertices.length / 3 * 2).fill(0), 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  // The legacy exporter has no moving groups, but uses the same cut geometry.
  const animated = typeof K.moving === 'function';
  let destination = plane;
  function put(g, material) {
    const m = new THREE.Mesh(g, material);
    m.castShadow = true;
    m.receiveShadow = true;
    destination.add(m);
    return m;
  }
  // A span/chord patch, following the actual curved wing rather than a flat
  // overlay. q0 and q1 can vary with span. Reverse winding for the other wing.
  function patch(side, x0, x1, q0, q1, material, upper, lift, nx, nq, textured) {
    const v = [], ind = [], uv = [];
    const f0 = typeof q0 === 'function' ? q0 : () => q0;
    const f1 = typeof q1 === 'function' ? q1 : () => q1;
    for (let i = 0; i <= nx; i++) {
      const t = i / nx, x = x0 + (x1 - x0) * t;
      const lo = f0(x), hi = f1(x);
      for (let j = 0; j <= nq; j++) {
        const u = j / nq, q = lo + (hi - lo) * u;
        v.push(...point(side, x, q, upper, lift));
        if (textured) uv.push(side > 0 ? t : 1 - t, 1 - u);
      }
    }
    const forward = (side > 0) === upper;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nq; j++) {
      const a = i * (nq + 1) + j, b = a + nq + 1, c = a + 1, d = b + 1;
      if (forward) ind.push(a, c, b, b, c, d);
      else ind.push(a, b, c, b, d, c);
    }
    return put(meshGeometry(v, ind, textured ? uv : null), material);
  }
  function chordAt(x) { const s = section(x); return s[1] - s[0]; }
  // Curved, metre-width ink/seam strips. The second version follows a rib.
  function spanStroke(side, x0, x1, q0, q1, width, material, upper, lift) {
    const center = x => q0 + (q1 - q0) * (x - x0) / (x1 - x0);
    patch(side, x0, x1, x => center(x) - width / (2 * chordAt(x)),
      x => center(x) + width / (2 * chordAt(x)), material, upper, lift,
      Math.max(1, Math.ceil((x1 - x0) / 0.45)), 1, false);
  }
  function ribStroke(side, x, q0, q1, width, material, upper, lift) {
    patch(side, x - width / 2, x + width / 2, q0, q1, material, upper, lift, 1, 8, false);
  }
  function outline(side, a, b, q0, q1, material, lift) {
    spanStroke(side, a, b, q0, q0, 0.022, material, true, lift);
    spanStroke(side, a, b, q1, q1, 0.018, material, true, lift);
    ribStroke(side, a, q0, q1, 0.022, material, true, lift);
    ribStroke(side, b, q0, q1, 0.022, material, true, lift);
  }
  function rod(a, b, radius, material) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const dir = to.clone().sub(from);
    const g = new THREE.CylinderGeometry(radius * 0.35, radius, dir.length(), 6, 1);
    const m = new THREE.Mesh(g, material);
    m.position.copy(from).add(to).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    destination.add(m);
  }
  function ellipsoid(x, y, z, sx, sy, sz, mat) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    plane.add(m);
  }
  function fairing(side, x, size, {start, end, moving = false, flap = true}) {
    const s = section(x), chord = s[1] - s[0];
    const z0 = s[0] + chord * start, z1 = s[0] + chord * end;
    const rings = 20, radial = 12, vertices = [], indices = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, z = z0 + (z1 - z0) * t;
      const q = Math.max(0, Math.min(1, (z - s[0]) / chord));
      const underside = point(side, x, q, false, 0)[1];
      // A fine nose, full lower belly, and a long tapered aft end.
      const shape = Math.pow(Math.sin(Math.PI * t), 0.72) * (1 - 0.30 * t);
      // Keep the articulated tail entirely below its own flap surface.
      const cy = moving ? underside - .055 - size * .40 * shape
        : underside - size * .16 * shape + .02;
      for (let j = 0; j <= radial; j++) {
        const angle = 2 * Math.PI * j / radial;
        vertices.push(side * (x + Math.cos(angle) * size * 0.32 * shape),
          cy + Math.sin(angle) * size * 0.39 * shape, z);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      // At angle zero the outward normal points towards positive local x.
      if (side > 0) indices.push(a, a + 1, b, b, a + 1, b + 1);
      else indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const pod = put(meshGeometry(vertices, indices), fairingMat);
    if (flap) pod.userData.flapFairing = moving ? 'tail' : 'fixed';
  }

  // Span stations from Boeing D6-58326-3 §2.2: one continuous inboard
  // double-slotted flap, inboard aileron, one continuous outboard
  // single-slotted flap, and outboard aileron, with four visible underwing
  // flap track fairings per wing (one inboard, three outboard).
  const inboardFlaps = [[3.50, 11.75]];
  const outboardFlaps = [[16.19, 24.60]];
  // Outboard low-speed aileron terminates inboard of the x=32.0 m raked-wingtip joint.
  const ailerons = [[11.90, 16.04], [24.76, 30.65]];
  const trailing = [...inboardFlaps, ...outboardFlaps, ...ailerons];
  const cutChord = ([a]) => outboardFlaps.some(([start]) => start === a) ? .74 : .76;
  const tracks = [[7.55, 1.25], [17.6, 0.94], [21.7, 0.80], [24.2, 0.65]];
  // Lower-surface Krueger flaps in three spanwise groups clearing the
  // inboard (|x|=11.93 m) and outboard (|x|=21.18 m) GEnx-2B nacelles/pylons,
  // with zone chord fractions giving a realistic ~0.56 m physical chord.
  const kruegerZones = [[3.10, 10.60, 0.064], [13.20, 20.05, 0.094], [22.30, 31.86, 0.138]];
  const slatGroups = [
    [[3.10, 5.60, 8.10, 10.60], 0.064],
    [[13.20, 14.91, 16.62, 18.34, 20.05], 0.094],
    [[22.30, 24.69, 27.08, 29.47, 31.86], 0.138]
  ];
  const slatBreaks = slatGroups.flatMap(([g]) => g);
  const slats = slatGroups.flatMap(([g, q1]) => g.slice(1).map((b, i) => [g[i] + 0.055, b - 0.055, q1]));
  // 747-8 upper-wing spoilers: 2 inboard ground/speedbrake panels (outboard of the
  // wing gear trunnion bay, inboard of the high-speed aileron) + clean wing-box gap
  // ahead of the inboard aileron + 4 outboard flight spoilers ahead of the outer flap.
  const spoilerGroups = [
    [6.55, 9.10, 11.65],
    [16.25, 18.32, 20.40, 22.47, 24.55]
  ];
  const spoilerWindows = spoilerGroups.map(g => [g[0], g[g.length - 1]]);
  const spoilerBreaks = spoilerGroups.flat();
  const spoilers = spoilerGroups.flatMap(g => g.slice(1).map((b, i) => [g[i] + 0.055, b - 0.055]));

  for (const side of [-1, 1]) {
    // Cosine spacing concentrates vertices around the rounded leading and
    // sharp trailing edges. Stations are explicitly included to retain kinks.
    const xs = [];
    for (let k = 0; k < stations.length - 1; k++) {
      const a = stations[k][0], b = stations[k + 1][0];
      const n = Math.ceil((b - a) / 0.38);
      for (let i = 0; i < n; i++) xs.push(a + (b - a) * i / n);
    }
    xs.push(4.63, 6.37, 34.2);
    const nq = 48;
    const qs = Array.from({length: nq + 1}, (_, j) => (1 - Math.cos(Math.PI * j / nq)) / 2);
    xs.push(...kruegerZones.flatMap(([a, b]) => [a, b]), ...slatBreaks,
      ...slats.flatMap(([a, b]) => [a, b]), ...trailing.flat(),
      ...trailing.flatMap(([a, b]) => [a + 0.055, b - 0.055]),
      ...spoilerBreaks, ...spoilers.flat());
    qs.push(0.015, 0.018, 0.060, 0.064, 0.090, 0.094, 0.138, 0.145, 0.505, 0.51, 0.73, 0.735, 0.74, 0.745, 0.76, 0.765, 0.895, 0.898);
    xs.sort((a, b) => a - b); qs.sort((a, b) => a - b);
    for (const samples of [xs, qs])
      for (let i = samples.length - 1; i > 0; i--) if (samples[i] === samples[i - 1]) samples.splice(i, 1);
    const stride = qs.length;
    const inRange = (x, ranges) => ranges.some(([a, b]) => x > a && x < b);
    const inKrueger = (x, q) => kruegerZones.some(([a, b, q1]) => x > a && x < b && q > 0.015 && q < q1);
    for (let layer = 0; layer < 2; layer++) {
      const upper = layer === 0, verts = [], inds = [];
      for (const x of xs) for (const q of qs) verts.push(...point(side, x, q, upper, 0));
      const forward = (side > 0) === upper;
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < stride - 1; j++) {
        const x = (xs[i] + xs[i + 1]) / 2, q = (qs[j] + qs[j + 1]) / 2;
        // These wing-root sheets are inside the fuselage. Leave the common
        // wheel bay clear instead of drawing buried wing skins across it.
        const z0=point(side,x,qs[j],upper,0)[2],z1=point(side,x,qs[j+1],upper,0)[2];
        const buriedShoulder=upper&&xs[i+1]<=3.65&&Math.max(z0,z1)>35&&Math.min(z0,z1)<36.65;
        const wheelBay=sectionLayers.get(plane)?.rig&&(xs[i+1]<=3.1||buriedShoulder)&&Math.max(z0,z1)>34.0&&Math.min(z0,z1)<37.8;
        if (wheelBay || (!upper && inKrueger(x, q)) ||
            trailing.some(range => inRange(x, [range]) && q > cutChord(range)) ||
            (upper && inRange(x, spoilerWindows) && q > 0.505 && q < 0.735)) continue;
        const a = i * stride + j, b = a + stride, c = a + 1, d = b + 1;
        if (forward) inds.push(a, c, b, b, c, d);
        else inds.push(a, b, c, b, d, c);
      }
      const wingFace=put(meshGeometry(verts, inds), upper ? wingUpper : wingLower);
      wingFace.userData.fixedWingSkin = true;
      wingFace.userData.upperWingSkin = upper;
      // Preserve the exact old gear-well samples even with additional cut lines.
      if(!upper)gearWell(plane,wingFace,stride,xs.indexOf(4.63),xs.indexOf(6.37),
        qs.indexOf((1 - Math.cos(Math.PI * 28 / nq)) / 2),
        qs.indexOf((1 - Math.cos(Math.PI * 32 / nq)) / 2),4.405);
    }
    // Follow the upper airfoil rather than putting a flat ceiling through
    // the trunnion as it lifts into the wing-root passage.
    const wells=sectionLayers.get(plane);
    if(wells?.rig)sheet(wells.open,bayInside,12,12,(u,v)=>{
      const x=mix(4.22,6.37,u),z=mix(34.45,36.92,v),[le,te]=section(x);
      return point(side,x,(z-le)/(te-le),true,-.047);
    },side<0);
    // Small closed end cap, following the same section at the raked tip.
    const capV = [], capI = [];
    for (let j = 0; j <= nq; j++) {
      const q = (1 - Math.cos(Math.PI * j / nq)) / 2;
      capV.push(...point(side, 34.2, q, true, 0), ...point(side, 34.2, q, false, 0));
    }
    for (let j = 0; j < nq; j++) {
      const a = j * 2, b = a + 2;
      if (side > 0) capI.push(a, b, a + 1, b, b + 1, a + 1);
      else capI.push(a, a + 1, b, b, a + 1, b + 1);
    }
    put(meshGeometry(capV, capI), wingUpper);

    {
      // All cut edges use the very same samples as the fixed skin, including
      // station kinks. Build closed volumes rather than overlays on a solid wing.
      const doubleControl = control.clone(); doubleControl.side = THREE.DoubleSide;
      const doubleMetal = metal.clone(); doubleMetal.side = THREE.DoubleSide;
      const inside = wingLower.clone(); inside.side = THREE.DoubleSide;
      function builder() {
        const v = [], ind = [];
        function grid(a, b, q0, q1, sample, upper) {
          const xx = xs.filter(x => x >= a && x <= b);
          const qq = qs.filter(q => q >= q0 && q <= q1);
          const base = v.length / 3;
          for (const x of xx) for (const q of qq) v.push(...sample(x, q));
          for (let i = 0; i < xx.length - 1; i++) for (let j = 0; j < qq.length - 1; j++) {
            const p = base + i * qq.length + j, r = p + qq.length;
            if ((side > 0) === upper) ind.push(p, p + 1, r, r, p + 1, r + 1);
            else ind.push(p, r, p + 1, r, r + 1, p + 1);
          }
        }
        function edge(samples, top, bottom) {
          const base = v.length / 3;
          for (const [x, q] of samples) v.push(...top(x, q), ...bottom(x, q));
          for (let i = 0; i < samples.length - 1; i++) {
            const p = base + i * 2;
            ind.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
          }
        }
        function rim(a, b, q0, q1, top, bottom) {
          const xx = xs.filter(x => x >= a && x <= b);
          const qq = qs.filter(q => q >= q0 && q <= q1);
          edge(xx.map(x => [x, q0]), top, bottom);
          edge(xx.map(x => [x, q1]), top, bottom);
          edge(qq.map(q => [a, q]), top, bottom);
          edge(qq.map(q => [b, q]), top, bottom);
        }
        return { grid, rim, finish: mat => put(meshGeometry(v, ind), mat) };
      }
      const top = (x, q) => point(side, x, q, true, 0);
      const bottom = (x, q) => point(side, x, q, false, 0);
      const below = depth => (x, q) => {
        const p = top(x, q); p[1] -= depth; return p;
      };
      const spoilerBottom = below(0.035), pocketFloor = below(0.08);
      const kruegerRoof = (x, q) => {
        const l = bottom(x, q), u = top(x, q);
        l[1] = Math.min(u[1] - 0.012, l[1] + 0.055);
        return l;
      };
      const kruegerBack = (x, q) => {
        const l = bottom(x, q), u = top(x, q);
        l[1] = Math.min(u[1] - 0.016, l[1] + 0.026);
        return l;
      };
      const fixed = builder();
      for (const range of trailing) fixed.rim(...range, cutChord(range), 1, top, bottom);
      fixed.finish(inside);
      const lining = inside.clone(); lining.color.setHex(0x56636e);
      const edgeTrim = inside.clone(); edgeTrim.color.setHex(0x37434f);
      for (const [za, zb, q1] of kruegerZones) {
        const recess = builder();
        recess.grid(za, zb, 0.015, q1, kruegerRoof, false);
        recess.rim(za, zb, 0.015, q1, kruegerRoof, bottom);
        recess.finish(lining);
      }
      // Continuous bare-metal leading-edge erosion & anti-ice cap from root to raked wingtip apex.
      for (const [za, zb] of [[3.10, 34.18]]) {
        patch(side, za, zb, 0, 0.046, doubleMetal, true, 0.0016, Math.ceil((zb - za) / 0.45), 5, false);
        patch(side, za, zb, 0, 0.015, doubleMetal, false, 0.0016, Math.ceil((zb - za) / 0.45), 2, false);
      }
      for (const g of spoilerGroups) for (let j = 0; j < g.length - 1; j++) {
        const bed = builder(), a = g[j], b = g[j + 1];
        bed.grid(a, b, .505, .735, pocketFloor, true);
        bed.rim(a, b, .505, .735, top, pocketFloor); bed.finish(lining);
        for (const t of [.12, .88]) {
          const x = a + t * (b - a); rod(below(.058)(x, .52), below(.058)(x, .716), .02, doubleMetal);
        }
      }

      function moving(name, callback, make) {
        destination = animated ? K.moving(name, callback) : plane;
        make();
        destination = plane;
      }
      function volume(a, b, q0, q1, low, mat) {
        const part = builder();
        part.grid(a, b, q0, q1, top, true);
        part.grid(a, b, q0, q1, low, false);
        part.rim(a, b, q0, q1, top, low);
        part.finish(mat);
      }
      // Hinge runs along the swept, dihedral edge, always oriented towards +X.
      function hinge(a, b, q) {
        const p = top(a, q), r = top(b, q), dx = b - a;
        const axis = [1, side * (r[1] - p[1]) / dx, side * (r[2] - p[2]) / dx];
        const length = Math.hypot(...axis);
        return [[(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2],
          axis.map(n => n / length)];
      }
      const progress = value => Math.max(0, Math.min(1, value || 0));
      // Short exposed hinge barrels, not a single rod spanning multiple panels.
      function hingeFittings(a, b, q, depth) {
        for (const t of [0.18, 0.82]) {
          const x = a + (b - a) * t;
          const p = top(x - 0.08, q), r = top(x + 0.08, q);
          p[1] -= depth; r[1] -= depth;
          rod(p, r, 0.026, doubleMetal);
        }
      }
      // Lower-lip Krueger flap hinge: rigid flat inboard, slotted variable-camber outboard.
      function lowerHinge(a, b, q) {
        const p = bottom(a, q), r = bottom(b, q), dx = b - a;
        const axis = [1, side * (r[1] - p[1]) / dx, side * (r[2] - p[2]) / dx];
        const length = Math.hypot(...axis);
        return [[(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2],
          axis.map(n => n / length)];
      }
      slats.forEach(([a, b, q1], i) => {
        const qEnd = q1 - 0.004;
        const [center, axis] = lowerHinge(a, b, 0.018);
        const slotted = a > 12.5;
        const deployPose = t => {
          const drop = smooth(t / 0.15), slot = slotted ? smooth((t - 0.38) / 0.62) : 0;
          return [(slotted ? 2.02 : 1.92) * t, [0, -0.025 * drop - 0.045 * slot, -0.11 * slot]];
        };
        moving(`slat-${side}-${i}`, (group, state) => {
          const [ang, off] = deployPose(progress(state.flaps));
          K.pivot(group, center, axis, ang, off);
        }, () => {
          const part = builder();
          part.grid(a, b, 0.018, qEnd, kruegerBack, true);
          part.grid(a, b, 0.018, qEnd, bottom, false);
          part.rim(a, b, 0.018, qEnd, kruegerBack, bottom);
          part.finish(doubleControl);
        });
        if (animated) {
          const qMid = 0.018 + (qEnd - 0.018) * 0.62;
          for (const f of [0.24, 0.76]) {
            const x = a + (b - a) * f;
            const base = kruegerRoof(x, qMid * 0.88), lug = kruegerBack(x, qMid);
            const pose = new THREE.Group(), origin = new THREE.Vector3(...base), Z = new THREE.Vector3(0, 0, 1);
            moving(`kruegerLink-${side}-${i}-${f < 0.5 ? 0 : 1}`, (node, state) => {
              const t = progress(state.flaps);
              node.visible = t > 0.02;
              const [ang, off] = deployPose(t);
              K.pivot(pose, center, axis, ang, off);
              const dir = new THREE.Vector3(...lug).applyQuaternion(pose.quaternion).add(pose.position).sub(origin);
              node.position.copy(origin); node.scale.z = Math.max(0.01, dir.length());
              node.quaternion.setFromUnitVectors(Z, dir.normalize());
            }, () => { rod([0, 0, 0], [0, 0, 0.55], 0.022, edgeTrim); rod([0, 0, 0.55], [0, 0, 1], 0.015, doubleMetal); });
          }
        }
      });
      // Static discharge wicks sit only along the fixed outer wing & raked wingtip on the 747-8.
      function addWicks() {}
      function flapPanel(window, i, inner) {
        const [left, right] = window, a = left + 0.055, b = right - 0.055;
        const leading = inner ? .765 : .745;
        const mounts = tracks.filter(([x]) => x > a && x < b);
        // Fixed track housings end ahead of the flap sweep; no rigid rod
        // projects from the wing through the moving trailing edge.
        for (const [x, size] of mounts)
          fairing(side, x, size, {start: .57, end: leading - .025});
        const [center, axis] = hinge(a, b, leading);
        // Fowler travel leads rotation; the taller inner stack carries a second element.
        const slide = t => 1 - (1 - t) ** 1.5;
        const bend = t => (inner ? .40 : .49) * t ** 1.4;
        const travel = t => [0, -.22 * t, (inner ? 1.05 : .93) * slide(t)];
        moving(`flap-${side}-${i}-main`, (group, state) => {
          const t = progress(state.flaps);
          K.pivot(group, center, axis, bend(t), travel(t));
        }, () => {
          volume(a, b, leading, inner ? 0.895 : 1, bottom, doubleControl);
          for (const [x, size] of mounts) {
            const chord = section(x)[1] - section(x)[0];
            fairing(side, x, size * .72, {start: leading + .005,
              end: inner ? .887 : 1 + .45 * size / chord, moving: true});
          }
          if (inner) {
            // Short guides for the separately hinged aft element follow the main flap.
            for (const t of [0.18, 0.82]) {
              const p = bottom(a + (b - a) * t, 0.87);
              rod(p, [p[0], p[1] - 0.07, p[2] + 0.45], 0.025, doubleMetal);
            }
            hingeFittings(a, b, 0.898, 0.035);
          } else addWicks(a, b);
        });
        if (inner) {
          const [aftCenter, aftAxis] = hinge(a, b, 0.898);
          moving(`flap-${side}-${i}-aft`, (group, state) => {
            const t = progress(state.flaps);
            // Follow the translated/rotated main flap, then extend the aft slot.
            const arm = new THREE.Vector3(...aftCenter).sub(new THREE.Vector3(...center));
            const delta = arm.clone().applyAxisAngle(new THREE.Vector3(...axis), bend(t)).sub(arm);
            const [, drop, extension] = travel(t), slot = t ** 1.3;
            K.pivot(group, aftCenter, aftAxis, bend(t) + .23 * slot,
              [delta.x, delta.y + drop - .14 * slot, delta.z + extension + .26 * slot]);
          }, () => volume(a, b, 0.898, 1, bottom, doubleControl));
        }
      }
      inboardFlaps.forEach((f, i) => flapPanel(f, i, true));
      outboardFlaps.forEach((f, i) => flapPanel(f, i + inboardFlaps.length, false));
      ailerons.forEach(([left, right], i) => {
        const a = left + 0.055, b = right - 0.055;
        hingeFittings(a, b, 0.76, 0.06);
        const [center, axis] = hinge(a, b, 0.765);
        moving(`aileron-${side}-${i}`, (group, state) => {
          const lock = i === 1 && (state.airborne || 0) > 0.5 && progress(state.flaps) < 0.05 ? 0.12 : 1;
          const t = Math.max(-1, Math.min(1, state.aileron || 0)) * lock;
          const droop = (i === 1 ? .12 : .07) * progress(state.flaps);
          K.pivot(group, center, axis, droop + side * 0.30 * t);
        }, () => { volume(a, b, 0.765, 1, bottom, doubleControl); addWicks(a, b); });
      });
      const spoilerLift = (state, idx) => {
        const roll = idx >= 2 ? Math.max(0, -side * Math.max(-1, Math.min(1, state.aileron || 0))) * 0.38 : 0;
        return Math.min(1, progress(state.spoilers) + roll);
      };
      spoilers.forEach(([a, b], i) => {
        hingeFittings(a, b, 0.505, 0.045);
        const [center, axis] = hinge(a, b, 0.51);
        moving(`spoiler-${side}-${i}`, (group, state) => {
          K.pivot(group, center, axis, -0.72 * spoilerLift(state, i));
        }, () => {
          const lid=builder(),back=builder();
          lid.grid(a,b,.51,.73,top,true);lid.finish(doubleControl);
          back.grid(a,b,.51,.73,spoilerBottom,false);back.rim(a,b,.51,.73,top,spoilerBottom);back.finish(inside);
          for(const x of [a+.018,b-.018]){
            for(let j=0;j<8;j++)rod(below(.018)(x,.51+.0275*j),below(.018)(x,.51+.0275*(j+1)),.023,edgeTrim);
          }
          for(const t of [.16,.5,.84]){
            const x=a+(b-a)*t;rod(below(.047)(x,.525),below(.047)(x,.71),.023,doubleMetal);
          }
        });
        if(animated){
          const x=(a+b)/2,base=below(.071)(x,.69),pin=below(.044)(x,.61);
          const pose=new THREE.Group(),origin=new THREE.Vector3(...base),Z=new THREE.Vector3(0,0,1);
          moving(`jack-${side}-${i}`,(node,state)=>{
            K.pivot(pose,center,axis,-.72*spoilerLift(state,i));
            const dir=new THREE.Vector3(...pin).applyQuaternion(pose.quaternion).add(pose.position).sub(origin);
            node.position.copy(origin);node.scale.z=dir.length();node.quaternion.setFromUnitVectors(Z,dir.normalize());
          },()=>{rod([0,0,0],[0,0,.46],.052,edgeTrim);rod([0,0,.46],[0,0,1],.031,doubleMetal)});
        }
      });
    }

    // Additional access-panel and structural joints, sparse and low contrast.
    for (const x of [4.9, 7.3, 9.7, 12.1, 14.5, 16.9, 19.3, 21.7, 24.1, 26.5, 28.8, 30.7]) {
      ribStroke(side, x, 0.16, 0.46, 0.012, fineSeam, true, 0.012);
      ribStroke(side, x + 0.33, 0.19, x<6.38?.61:.69, 0.012, fineSeam, false, 0.012);
    }
    spanStroke(side, 3.35, 32.0, 0.285, 0.285, 0.011, fineSeam, true, 0.012);
    spanStroke(side, 3.35, 31.7, 0.40, 0.40, 0.010, fineSeam, false, 0.012);
    // Streamwise structural splice at x=32.00 m separating the outer wing and composite raked wingtip.
    ribStroke(side, 32.00, 0.048, 0.996, 0.022, seam, true, 0.013);
    ribStroke(side, 32.00, 0.020, 0.996, 0.020, seam, false, 0.013);
    for (const x of [8.8, 13.5, 18.2, 22.9, 27.4]) {
      const a = x, b = x + 0.65;
      outline(side, a, b, 0.32, 0.39, fineSeam, 0.014);
      // Tiny filler cap in the access panel.
      const p = point(side, x + 0.33, 0.355, true, 0.021);
      ellipsoid(p[0], p[1], p[2], 0.035, 0.006, 0.035, seam);
    }

    // Authentic 747-8 dark charcoal overwing NO-STEP torsion-box boundary (closing at x=30.35 m)
    // plus the inboard wing-root overwing walkway box inboard of Spoiler #1.
    for (const [xa, xb] of [[3.32, 12.55], [13.15, 20.35], [20.95, 26.55], [27.15, 30.35]]) {
      spanStroke(side, xa, xb, 0.215, 0.215, 0.042, walkway, true, 0.024);
      spanStroke(side, xa, xb, 0.482, 0.482, 0.042, walkway, true, 0.024);
    }
    for (const xm of [12.85, 20.65, 26.85]) {
      spanStroke(side, xm - 0.18, xm + 0.18, 0.215, 0.215, 0.022, seam, true, 0.024);
      spanStroke(side, xm - 0.18, xm + 0.18, 0.482, 0.482, 0.022, seam, true, 0.024);
    }
    ribStroke(side, 30.35, 0.215, 0.482, 0.042, walkway, true, 0.024);
    spanStroke(side, 3.32, 6.32, 0.730, 0.730, 0.038, walkway, true, 0.024);
    ribStroke(side, 6.32, 0.482, 0.730, 0.038, walkway, true, 0.024);

    // 747-8 Fuel Jettison Nozzle & Fairing just outboard of the low-speed aileron (|x|=30.88 m).
    fairing(side, 30.88, 0.28, { start: 0.78, end: 1.01, flap: false });
    {
      const pTop = point(side, 30.88, 0.96, true, 0), pBot = point(side, 30.88, 0.96, false, 0);
      const cy = (pTop[1] + pBot[1]) * 0.5 - 0.012, z0 = pTop[2];
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.52, 12, 1), metal);
      mast.rotation.x = Math.PI / 2;
      mast.position.set(side * 30.88, cy, z0 + 0.24);
      mast.castShadow = true;
      plane.add(mast);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.34, 12, 1), fairingMat);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(side * 30.88, cy + 0.004, z0 - 0.04);
      shroud.scale.set(1.15, 1, 0.78);
      plane.add(shroud);
      ellipsoid(side * 30.88, cy, z0 + 0.50, 0.024, 0.024, 0.010, wickMat);
    }

    // Streamwise trailing-edge static discharge wicks along the outer wing & raked wingtip,
    // staying strictly within the 68.40 m certified wingspan envelope.
    for (const [x, len] of [[31.12, 0.40], [31.42, 0.40], [31.72, 0.39], [32.04, 0.38], [32.36, 0.37],
        [32.68, 0.35], [33.00, 0.34], [33.32, 0.32], [33.64, 0.30], [33.92, 0.27], [34.12, 0.24], [34.18, 0.20]]) {
      const p = point(side, x, 0.996, true, 0.004);
      rod(p, [p[0], p[1] + 0.005, p[2] + len], 0.010, wickMat);
    }

    // 747-8 recessed navigation + strobe light bay midway along the raked wingtip leading edge (|x|=33.02 m),
    // aligned to the 62° leading-edge sweep, with the aft white position light at the trailing tip corner.
    patch(side, 32.82, 33.26, 0.003, 0.052, seam, true, 0.0025, 6, 3, false);
    const sweepYaw = side * 0.478;
    let p = point(side, 32.98, 0.022, true, 0.003);
    {
      const navMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), side < 0 ? redLamp : greenLamp);
      navMesh.position.set(p[0], p[1], p[2]);
      navMesh.rotation.y = sweepYaw;
      navMesh.scale.set(0.036, 0.028, 0.135);
      plane.add(navMesh);
    }
    K.positionLamp?.(plane, [p[0] + side * .045, p[1] + .030, p[2] - .05], side, false);
    const pStrobe = point(side, 33.15, 0.024, true, 0.003);
    {
      const strMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), whiteLamp);
      strMesh.position.set(pStrobe[0], pStrobe[1], pStrobe[2]);
      strMesh.rotation.y = sweepYaw;
      strMesh.scale.set(0.028, 0.024, 0.085);
      plane.add(strMesh);
    }
    p = point(side, 34.08, 0.94, true, 0.009);
    ellipsoid(p[0], p[1], p[2], 0.068, 0.038, 0.072, whiteLamp);
    K.positionLamp?.(plane, [p[0] + side * .045, p[1] + .034, p[2] + .065], side, true);
  }
}
