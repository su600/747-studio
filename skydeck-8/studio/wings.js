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
    const len = dir.length();
    if (len < 1e-5) return;
    const g = new THREE.CylinderGeometry(radius * 0.78, radius, len, 8, 1);
    const m = new THREE.Mesh(g, material);
    m.position.copy(from).add(to).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    destination.add(m);
  }
  function beam(a, b, wx, wy, material) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const dir = to.clone().sub(from), len = dir.length();
    if (len < 1e-5) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(wx, wy, len), material);
    m.position.copy(from).add(to).multiplyScalar(0.5);
    const look = new THREE.Matrix4().lookAt(to, from, new THREE.Vector3(0, 1, 0));
    m.quaternion.setFromRotationMatrix(look);
    m.castShadow = true;
    m.receiveShadow = true;
    destination.add(m);
    return m;
  }
  function ellipsoid(x, y, z, sx, sy, sz, mat) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    plane.add(m);
  }
  // Boeing 747-8 boat-hull flap track canoe & underwing aerodynamic blister generator.
  // Forward fixed housing & articulated aft canoe share one continuous cross-sectional
  // envelope across a crisp narrow split joint, with a straight upper spine and an
  // upward-sweeping boat-stern keel extending ~0.9-1.1 m aft of the trailing edge.
  function canoeSection(side, x, size, z, {moving = false, blister = false, start, fullStart = start, fullEnd}) {
    const s = section(x), chord = s[1] - s[0];
    const z0 = s[0] + chord * start, z1 = s[0] + chord * fullEnd;
    const zFull0 = s[0] + chord * fullStart, zFull1 = Math.max(zFull0 + 0.05, z1);
    const teLow = point(side, x, 1, false, 0)[1];
    const tePrev = point(side, x, 0.96, false, 0)[1];
    const teSlope = (teLow - tePrev) / (0.04 * chord);
    const qRaw = (z - s[0]) / chord, q = Math.max(0, Math.min(1, qRaw));
    const under = qRaw <= 1 ? point(side, x, q, false, 0)[1] : teLow + teSlope * 0.35 * (z - s[1]);
    const upper = point(side, x, q, true, 0)[1];
    let hw, yRoof, yKeel;
    if (blister) {
      const t = Math.max(0, Math.min(1, (z - z0) / Math.max(0.02, s[0] + chord * fullEnd - z0)));
      const shape = Math.pow(Math.sin(Math.PI * t), 0.72) * (1 - 0.22 * t);
      hw = Math.max(0.002, size * 0.27 * shape);
      yRoof = Math.min(upper - 0.026, under + 0.010 * shape);
      yKeel = under - size * 0.40 * shape;
    } else {
      const u = Math.max(0, Math.min(1, (z - zFull0) / (zFull1 - zFull0)));
      const nose = Math.pow(Math.min(1, u / 0.36), 0.68);
      const tailFrac = qRaw <= 0.96 ? 0 : Math.min(1, (qRaw - 0.96) / Math.max(0.04, fullEnd - 0.96));
      // Broad convex Boeing boat-tail planform (holds full width to 96% chord, then tapers smoothly).
      const widthTaper = tailFrac <= 0 ? 1 : Math.pow(Math.max(0, 1 - Math.pow(tailFrac, 1.45)), 0.66);
      const depthTaper = tailFrac <= 0 ? 1 : Math.pow(Math.max(0, 1 - tailFrac), 1.22);
      hw = Math.max(0.004, size * (moving ? 0.252 : 0.258) * nose * widthTaper);
      const keelDrop = size * 0.45 * nose * depthTaper;
      if (!moving) {
        const splitBlend = qRaw > 0.68 ? Math.min(1, (qRaw - 0.68) / 0.055) : 0;
        const flushRoof = Math.min(upper - 0.085, under + 0.010 * (1 - splitBlend) - 0.028 * splitBlend);
        yRoof = flushRoof;
        yKeel = under - keelDrop;
      } else {
        // Recessed carriage trough ahead of q=0.832 on inboard canoes clears the foreflap trailing edge
        // while keeping yMid & keel un-pinched so the boat-hull side profile stays seamless when stowed.
        const nomRoof = qRaw <= 1.0 ? under - 0.028 : teLow - 0.028 + teSlope * 0.28 * (z - s[1]);
        const throatDip = fullStart < 0.385 && qRaw < 0.832
          ? 0.086 * Math.pow((0.832 - qRaw) / Math.max(0.02, 0.832 - start), 1.08) : 0;
        yRoof = nomRoof - throatDip;
        const tipFloor = yRoof - 0.010;
        const rawKeel = (qRaw <= 1.0 ? under : teLow + teSlope * 0.28 * (z - s[1])) - keelDrop;
        yKeel = Math.min(tipFloor, rawKeel);
        return { hw, yRoof, yKeel, yMid: 0.56 * nomRoof + 0.44 * yKeel };
      }
    }
    return { hw, yRoof, yKeel, yMid: 0.56 * yRoof + 0.44 * yKeel };
  }
  function sampleCanoeRing(side, x, sec, z, radial, blister, pad = 0) {
    const pts = [];
    for (let j = 0; j <= radial; j++) {
      const angle = 2 * Math.PI * j / radial;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const dx = Math.sign(ca) * Math.pow(Math.abs(ca), blister ? 0.92 : 0.78) * (sec.hw + pad);
      const py = sa >= 0 ? sec.yMid + (sec.yRoof + pad * 0.4 - sec.yMid) * Math.pow(sa, 0.68)
        : sec.yMid - (sec.yMid - (sec.yKeel - pad)) * Math.pow(-sa, 0.86);
      pts.push(side * (x + dx), py, z);
    }
    return pts;
  }
  function fairing(side, x, size, {start, end, moving = false, flap = true, blister = false, fullStart = start, fullEnd = end}) {
    const s = section(x), chord = s[1] - s[0];
    const z0 = s[0] + chord * start, z1 = s[0] + chord * end;
    const rings = blister ? 14 : 20, radial = 12, vertices = [], indices = [];
    const caps = [];
    const opts = { moving, blister, start, fullStart, fullEnd: blister ? end : fullEnd };
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, z = z0 + (z1 - z0) * t;
      const sec = canoeSection(side, x, size, z, opts);
      if (i === 0 || i === rings) caps.push([side * x, sec.yMid, z]);
      vertices.push(...sampleCanoeRing(side, x, sec, z, radial, blister, 0));
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      if (side > 0) indices.push(a, a + 1, b, b, a + 1, b + 1);
      else indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const cFront = vertices.length / 3;
    vertices.push(...caps[0]);
    const cBack = vertices.length / 3;
    vertices.push(...caps[1]);
    const backRing = rings * (radial + 1);
    for (let j = 0; j < radial; j++) {
      if (side > 0) {
        indices.push(cFront, j + 1, j);
        indices.push(cBack, backRing + j, backRing + j + 1);
      } else {
        indices.push(cFront, j, j + 1);
        indices.push(cBack, backRing + j + 1, backRing + j);
      }
    }
    const pod = put(meshGeometry(vertices, indices), fairingMat);
    if (flap) pod.userData.flapFairing = moving ? 'tail' : 'fixed';
    return pod;
  }
  // Conformal boat-hull panel-joint collar strip that hugs the exact curved canoe skin (zero square corners).
  function canoeCollar(side, x, size, qCenter, opts, mat = seam) {
    const s = section(x), chord = s[1] - s[0], radial = 12;
    const zA = s[0] + chord * qCenter - 0.011, zB = s[0] + chord * qCenter + 0.011;
    const secA = canoeSection(side, x, size, zA, opts), secB = canoeSection(side, x, size, zB, opts);
    const vertices = [
      ...sampleCanoeRing(side, x, secA, zA, radial, false, 0.0025),
      ...sampleCanoeRing(side, x, secB, zB, radial, false, 0.0025)
    ];
    const indices = [];
    for (let j = 0; j < radial; j++) {
      const a = j, b = radial + 1 + j;
      if (side > 0) indices.push(a, a + 1, b, b, a + 1, b + 1);
      else indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    put(meshGeometry(vertices, indices), mat);
  }

  // Span stations from Boeing D6-58326-3 §2.2 & Lufthansa 747-8 technical planform:
  // one continuous inboard double-slotted Fowler flap (supported by 2 boat-hull track canoes),
  // inboard high-speed aileron, one continuous outboard single-slotted Fowler flap
  // (supported by 2 boat-hull track canoes), and outboard low-speed aileron.
  const inboardFlaps = [[3.50, 11.75]];
  const outboardFlaps = [[16.19, 24.60]];
  // Outboard low-speed aileron terminates inboard of the x=32.0 m raked-wingtip joint.
  const ailerons = [[11.90, 16.04], [24.76, 30.65]];
  const trailing = [...inboardFlaps, ...outboardFlaps, ...ailerons];
  const cutChord = ([a]) => outboardFlaps.some(([start]) => start === a) ? .74 : .755;
  // [span |x| (m), canoe scale, forward start q, aft projection past TE (m)]
  const tracks = [
    [7.05, 1.15, 0.35, 1.11],
    [9.85, 1.05, 0.37, 1.06],
    [18.05, 0.90, 0.39, 0.98],
    [22.85, 0.76, 0.41, 0.88]
  ];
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
    qs.push(0.015, 0.018, 0.060, 0.064, 0.090, 0.094, 0.138, 0.145, 0.505, 0.51, 0.73, 0.735, 0.74, 0.748, 0.755, 0.76, 0.762, 0.765, 0.824, 0.830, 0.895, 0.898);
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
      // Airfoil-contoured control/flap volume with a rounded parabolic leading-edge bullnose
      // instead of a square-cut brick face, plus closed spanwise rib end-caps.
      function airfoilVolume(a, b, q0, q1, noseLead, mat) {
        const kinks = stations.map(s => s[0]).filter(x => x > a + 1e-4 && x < b - 1e-4);
        const cuts = [a, ...kinks, b];
        const xx = [a];
        for (let sIdx = 0; sIdx < cuts.length - 1; sIdx++) {
          const x0 = cuts[sIdx], x1 = cuts[sIdx + 1];
          const steps = Math.max(1, Math.ceil((x1 - x0) / 0.90));
          for (let k = 1; k <= steps; k++) xx.push(x0 + (x1 - x0) * k / steps);
        }
        const qq = qs.filter(q => q >= q0 && q <= q1);
        const v = [], ind = [];
        const addGrid = (sample, upper) => {
          const base = v.length / 3;
          for (const x of xx) for (const q of qq) v.push(...sample(x, q));
          for (let i = 0; i < xx.length - 1; i++) for (let j = 0; j < qq.length - 1; j++) {
            const p = base + i * qq.length + j, r = p + qq.length;
            if ((side > 0) === upper) ind.push(p, p + 1, r, r, p + 1, r + 1);
            else ind.push(p, r, p + 1, r, r + 1, p + 1);
          }
        };
        addGrid(top, true);
        addGrid(bottom, false);
        // Rounded leading-edge airfoil nose (4 levels from upper lip around forward bullnose to lower lip).
        const nNose = 4, noseBase = v.length / 3;
        const nosePt = (x, k) => {
          const f = k / nNose;
          const u = top(x, q0), l = bottom(x, q0);
          const s = section(x), chord = s[1] - s[0];
          const bulge = noseLead * chord * Math.sin(Math.PI * f);
          const yBlend = 0.5 - 0.5 * Math.cos(Math.PI * f);
          return [u[0], u[1] * (1 - yBlend) + l[1] * yBlend, u[2] - bulge];
        };
        for (const x of xx) for (let k = 0; k <= nNose; k++) v.push(...nosePt(x, k));
        for (let i = 0; i < xx.length - 1; i++) for (let k = 0; k < nNose; k++) {
          const p = noseBase + i * (nNose + 1) + k, r = p + nNose + 1;
          if (side > 0) ind.push(p, r, p + 1, r, r + 1, p + 1);
          else ind.push(p, p + 1, r, r, p + 1, r + 1);
        }
        // Trailing-edge closure strip at q1.
        const teBase = v.length / 3;
        for (const x of xx) v.push(...top(x, q1), ...bottom(x, q1));
        for (let i = 0; i < xx.length - 1; i++) {
          const p = teBase + i * 2;
          if (side > 0) ind.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
          else ind.push(p, p + 2, p + 1, p + 2, p + 3, p + 1);
        }
        // Spanwise end-rib caps at x=a and x=b (including the rounded bullnose cap).
        for (const [endX, outwardPos] of [[a, false], [b, true]]) {
          const rb = v.length / 3;
          for (const q of qq) v.push(...top(endX, q), ...bottom(endX, q));
          const flip = (side > 0) === outwardPos;
          for (let j = 0; j < qq.length - 1; j++) {
            const p = rb + j * 2;
            if (flip) ind.push(p, p + 2, p + 1, p + 2, p + 3, p + 1);
            else ind.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
          }
          const nb = v.length / 3;
          const u0 = top(endX, q0), l0 = bottom(endX, q0);
          v.push(u0[0], 0.5 * (u0[1] + l0[1]), u0[2]);
          for (let k = 0; k <= nNose; k++) v.push(...nosePt(endX, k));
          for (let k = 0; k < nNose; k++) {
            if (flip) ind.push(nb, nb + 1 + k, nb + 2 + k);
            else ind.push(nb, nb + 2 + k, nb + 1 + k);
          }
        }
        return put(meshGeometry(v, ind), mat);
      }
      // Flush chordwise flap end-seal rib cap along moving flap tips.
      function flapEndFence(x, q0, q1) {
        const p0 = bottom(x, q0 + 0.015), p1 = bottom(x, q1 - 0.020);
        const u0 = top(x, q0 + 0.015), u1 = top(x, q1 - 0.020);
        const h = Math.max(0.016, 0.62 * Math.min(u0[1] - p0[1], u1[1] - p1[1]));
        beam([side * x, 0.5 * (u0[1] + p0[1]), p0[2]],
          [side * x, 0.5 * (u1[1] + p1[1]), p1[2]], 0.012, h, edgeTrim);
      }

      // Recessed rear-spar flap cove structure, cove ribs & hydraulic torque tubes
      // revealed inside the wing trailing-edge pocket when the Fowler flaps extend.
      for (const [range, qCut] of [[inboardFlaps[0], 0.755], [outboardFlaps[0], 0.740]]) {
        const [w0, w1] = range;
        const nRibs = Math.max(5, Math.round((w1 - w0) / 1.05));
        for (let r = 0; r <= nRibs; r++) {
          const rx = w0 + 0.08 + (w1 - w0 - 0.16) * (r / nRibs);
          const u = top(rx, qCut - 0.004), l = bottom(rx, qCut - 0.004);
          const midY = 0.52 * u[1] + 0.48 * l[1];
          beam([u[0], midY, u[2] - 0.16], [u[0], midY + 0.01, u[2] - 0.012], 0.020, Math.max(0.04, (u[1] - l[1]) * 0.62), edgeTrim);
        }
        // Twin stainless rear-spar flap-drive torque shaft & hydraulic line inside cove.
        const uA = top(w0 + 0.12, qCut - 0.012), lA = bottom(w0 + 0.12, qCut - 0.012);
        const uB = top(w1 - 0.12, qCut - 0.012), lB = bottom(w1 - 0.12, qCut - 0.012);
        rod([uA[0], 0.58 * uA[1] + 0.42 * lA[1], uA[2] - 0.05],
          [uB[0], 0.58 * uB[1] + 0.42 * lB[1], uB[2] - 0.05], 0.022, doubleMetal);
        rod([uA[0], 0.40 * uA[1] + 0.60 * lA[1], uA[2] - 0.07],
          [uB[0], 0.40 * uB[1] + 0.60 * lB[1], uB[2] - 0.07], 0.014, edgeTrim);
      }
      // Inboard wing-root auxiliary flap side-guide blister next to the wing-body belly fairing (|x|=3.60 m).
      fairing(side, 3.60, 0.36, { start: 0.63, end: 0.752, flap: false, blister: true });

      let trackCounter = 0;
      function flapPanel(window, i, inner) {
        const [left, right] = window, a = left + 0.055, b = right - 0.055;
        const cutQ = inner ? 0.755 : 0.740;
        const qSplitOf = inner ? 0.746 : 0.733;
        const mounts = tracks.filter(([x]) => x > a && x < b);
        const slide = t => 1 - (1 - t) ** 1.5;

        // Fixed forward boat-hull track housings + internal steel I-beam tracks & rotary ballscrews.
        // Sized so 100% of the steel track & screw nest cleanly inside the closed canoe at flaps=0,
        // then emerge across the open articulation slot as the Fowler flaps deploy.
        for (const [x, size, qStart, aftProj] of mounts) {
          const s = section(x), chord = s[1] - s[0];
          const qSplit = qSplitOf, qTip = 1 + aftProj / chord;
          const fixedOpts = { start: qStart, fullStart: qStart, fullEnd: qTip, moving: false, blister: false };
          fairing(side, x, size, { start: qStart, end: qSplit, moving: false, flap: true, fullStart: qStart, fullEnd: qTip });
          canoeCollar(side, x, size, qStart + 0.62 * (qSplit - qStart), fixedOpts, seam);
          // Recessed dark inner seal sleeve bridging the stowed split seam so sky never leaks through at flaps=0.
          const zMouthA = s[0] + chord * (qSplit - 0.016), zMouthB = s[0] + chord * ((inner ? 0.760 : 0.746) + 0.012);
          const mSec = canoeSection(side, x, size, s[0] + chord * qSplit, fixedOpts);
          rod([side * x, mSec.yMid - 0.015 * size, zMouthA], [side * x, mSec.yMid - 0.015 * size, zMouthB],
            Math.min(mSec.hw * 0.68, (mSec.yRoof - mSec.yKeel) * 0.28), edgeTrim);

          // Fixed inclined forged-steel I-beam Fowler slide-track & parallel chromed rotary ballscrew:
          // anchored inside the fixed canoe and terminating inside the stowed aft canoe envelope (q=0.885).
          const qRail0 = qSplit - 0.08, qRail1 = 0.885;
          const zRail0 = s[0] + chord * qRail0, zRail1 = s[0] + chord * qRail1;
          const sec0 = canoeSection(side, x, size, zRail0, fixedOpts);
          const sec1 = canoeSection(side, x, size, zRail1, { start: inner ? 0.760 : 0.746, fullStart: qStart, fullEnd: qTip, moving: true, blister: false });
          const yRail0 = 0.48 * sec0.yRoof + 0.52 * sec0.yKeel;
          const yRail1 = 0.45 * sec1.yRoof + 0.55 * sec1.yKeel;
          // I-beam upper flange, dark web, lower roller flange, and rear end-stop yoke.
          beam([side * x, yRail0 + 0.026 * size, zRail0], [side * x, yRail1 + 0.026 * size, zRail1], 0.068 * size, 0.018, doubleMetal);
          beam([side * x, yRail0, zRail0], [side * x, yRail1, zRail1], 0.026 * size, 0.048 * size, edgeTrim);
          beam([side * x, yRail0 - 0.026 * size, zRail0], [side * x, yRail1 - 0.026 * size, zRail1], 0.068 * size, 0.018, doubleMetal);
          beam([side * x, yRail1, zRail1 - 0.020], [side * x, yRail1, zRail1 + 0.020], 0.078 * size, 0.058 * size, edgeTrim);
          // Parallel rotary actuator ballscrew shaft & forward gearbox collar inside fixed canoe throat.
          rod([side * x, yRail0 + 0.056 * size, zRail0 + 0.04], [side * x, yRail1 + 0.052 * size, zRail1 - 0.02], 0.018 * size, doubleMetal);
          rod([side * x, yRail0 + 0.056 * size, zRail0 - 0.06], [side * x, yRail0 + 0.056 * size, zRail0 + 0.14], 0.034 * size, edgeTrim);
        }

        if (inner) {
          // BOEING 747-8 INBOARD DOUBLE-SLOTTED FOWLER FLAP:
          // 1) Leading-edge slotted foreflap vane (flap-*-0-main, q = 0.762..0.824)
          // 2) Wide main Fowler flap (flap-*-0-aft, q = 0.830..1.000) carrying the 2 boat-hull aft canoes
          const qFore0 = 0.762, qFore1 = 0.824;
          const qMain0 = 0.830, qCanoePivot = 0.765;
          const [foreCenter, foreAxis] = hinge(a, b, qFore0);
          const [mainCenter, mainAxis] = hinge(a, b, qCanoePivot);
          const bendFore = t => 0.26 * t ** 1.35;
          const travelFore = t => [0, -0.17 * t, 0.78 * slide(t)];
          const bendMain = t => 0.47 * t ** 1.35;
          const travelMain = t => [0, -0.31 * t, 1.08 * slide(t)];

          moving(`flap-${side}-${i}-main`, (group, state) => {
            const t = progress(state.flaps);
            K.pivot(group, foreCenter, foreAxis, bendFore(t), travelFore(t));
          }, () => {
            // Children[0]: curved bullnose slotted foreflap airfoil skin (tested by check-flap-clearance).
            airfoilVolume(a, b, qFore0, qFore1, 0.0052, doubleControl);
            flapEndFence(a + 0.012, qFore0, qFore1);
            flapEndFence(b - 0.012, qFore0, qFore1);
            // Foreflap slot-vane mounting brackets aligned with the 2 track stations & end ribs.
            for (const vx of [3.68, 7.05, 9.85, 11.58]) {
              const pF = bottom(vx, 0.802);
              beam([pF[0], pF[1] - 0.014, pF[2] - 0.05], [pF[0], pF[1] - 0.026, pF[2] + 0.12], 0.020, 0.026, edgeTrim);
            }
          });

          moving(`flap-${side}-${i}-aft`, (group, state) => {
            const t = progress(state.flaps);
            K.pivot(group, mainCenter, mainAxis, bendMain(t), travelMain(t));
          }, () => {
            // Children[0]: wide main Fowler flap airfoil skin with curved bullnose leading edge.
            airfoilVolume(a, b, qMain0, 1, 0.0044, doubleControl);
            flapEndFence(a + 0.012, qMain0, 0.995);
            flapEndFence(b - 0.012, qMain0, 0.995);
            // Subtle chordwise aerodynamic panel seams on the main flap lower surface.
            for (const rx of [5.25, 8.45, 11.15]) {
              const p0 = bottom(rx, qMain0 + 0.015), p1 = bottom(rx, 0.985);
              rod([p0[0], p0[1] - 0.004, p0[2]], [p1[0], p1[1] - 0.003, p1[2]], 0.007, fineSeam);
            }
            // Articulated boat-hull aft canoes + forged roller carriages & ballnut trunnions.
            for (const [x, size, qStart, aftProj] of mounts) {
              const s = section(x), chord = s[1] - s[0];
              const qTail0 = 0.760, qTip = 1 + aftProj / chord;
              const moveOpts = { start: qTail0, fullStart: qStart, fullEnd: qTip, moving: true, blister: false };
              fairing(side, x, size, { start: qTail0, end: qTip, moving: true, flap: true, fullStart: qStart, fullEnd: qTip });
              canoeCollar(side, x, size, 0.935, moveOpts, seam);
              const zDrain = s[0] + chord * 0.88;
              const dSec = canoeSection(side, x, size, zDrain, moveOpts);
              rod([side * x, dSec.yKeel + 0.04, zDrain], [side * x, dSec.yKeel - 0.032, zDrain + 0.022], 0.009, wickMat);

              // Forged twin-cheek roller carriage truck, tandem steel track rollers & ballnut collar
              // nested cleanly inside the aft canoe throat.
              const zCar0 = s[0] + chord * (qTail0 + 0.018), zCar1 = s[0] + chord * (qMain0 + 0.040);
              const cSec = canoeSection(side, x, size, 0.5 * (zCar0 + zCar1), moveOpts);
              for (const dx of [-0.045 * size, 0.045 * size]) {
                beam([side * (x + dx), cSec.yMid + 0.02, zCar0], [side * (x + dx), cSec.yMid + 0.04, zCar1], 0.016, 0.085 * size, edgeTrim);
                rod([side * (x + dx * 1.1), cSec.yRoof + 0.02, zCar1 + 0.03],
                  [side * (x + dx * 1.1), cSec.yMid - 0.04, zCar1 + 0.12], 0.016 * size, edgeTrim);
              }
              for (const zr of [zCar0 + 0.04, zCar0 + 0.20]) {
                rod([side * (x - 0.056 * size), cSec.yMid + 0.01, zr],
                  [side * (x + 0.056 * size), cSec.yMid + 0.01, zr], 0.024 * size, doubleMetal);
              }
              beam([side * x, cSec.yMid + 0.048, zCar0 + 0.08], [side * x, cSec.yMid + 0.048, zCar0 + 0.24],
                0.058 * size, 0.042 * size, doubleMetal);
            }
          });

          // Dynamic articulated swing-link struts & foreflap-to-main-flap slot drive links at track stations.
          if (animated) {
            const mainPose = new THREE.Group(), forePose = new THREE.Group(), Z = new THREE.Vector3(0, 0, 1);
            for (const [x, size, qStart, aftProj] of mounts) {
              const s = section(x), chord = s[1] - s[0], qSplit = qSplitOf, qTip = 1 + aftProj / chord;
              const zOrig = s[0] + chord * (qSplit - 0.035);
              const oSec = canoeSection(side, x, size, zOrig, { start: qStart, fullStart: qStart, fullEnd: qTip, moving: false, blister: false });
              const zLug = s[0] + chord * 0.845;
              const lSec = canoeSection(side, x, size, zLug, { start: 0.760, fullStart: qStart, fullEnd: qTip, moving: true, blister: false });
              for (const [tag, dx] of [['in', -0.058 * size], ['out', 0.058 * size]]) {
                const origin = new THREE.Vector3(side * (x + dx), oSec.yMid - 0.06 * size, zOrig);
                const lugLocal = new THREE.Vector3(side * (x + dx), lSec.yMid - 0.05 * size, zLug);
                const idx = trackCounter++;
                moving(`trackLink-${side}-${idx}-${tag}`, (node, state) => {
                  const t = progress(state.flaps);
                  node.visible = t > 0.015;
                  K.pivot(mainPose, mainCenter, mainAxis, bendMain(t), travelMain(t));
                  const dir = lugLocal.clone().applyQuaternion(mainPose.quaternion).add(mainPose.position).sub(origin);
                  node.position.copy(origin);
                  node.scale.z = Math.max(0.01, dir.length());
                  node.quaternion.setFromUnitVectors(Z, dir.normalize());
                }, () => {
                  rod([0, 0, 0], [0, 0, 0.56], 0.020 * size, edgeTrim);
                  rod([0, 0, 0.52], [0, 0, 1], 0.014 * size, doubleMetal);
                });
              }
              // Foreflap-to-main-flap slot actuation link right at each track station.
              const pFore = bottom(x, 0.816), pMain = bottom(x, 0.838);
              const fLocal = new THREE.Vector3(pFore[0], pFore[1] - 0.022, pFore[2]);
              const mLocal = new THREE.Vector3(pMain[0], pMain[1] - 0.020, pMain[2]);
              moving(`slotVane-${side}-${Math.round(x * 10)}`, (node, state) => {
                const t = progress(state.flaps);
                node.visible = t > 0.015;
                K.pivot(forePose, foreCenter, foreAxis, bendFore(t), travelFore(t));
                K.pivot(mainPose, mainCenter, mainAxis, bendMain(t), travelMain(t));
                const aPt = fLocal.clone().applyQuaternion(forePose.quaternion).add(forePose.position);
                const bPt = mLocal.clone().applyQuaternion(mainPose.quaternion).add(mainPose.position);
                const dir = bPt.sub(aPt);
                node.position.copy(aPt);
                node.scale.z = Math.max(0.01, dir.length());
                node.quaternion.setFromUnitVectors(Z, dir.normalize());
              }, () => {
                rod([0, 0, 0], [0, 0, 0.5], 0.017 * size, edgeTrim);
                rod([0, 0, 0.45], [0, 0, 1], 0.012 * size, doubleMetal);
              });
            }
          }
        } else {
          // BOEING 747-8 OUTBOARD SINGLE-SLOTTED FOWLER FLAP:
          // Wide airfoil-nosed Fowler flap (q = 0.748..1.000) supported by 2 sleek boat-hull track canoes,
          // opening a clean unobstructed aerodynamic Fowler air slot across the span.
          const leading = 0.748;
          const [center, axis] = hinge(a, b, leading);
          const bend = t => 0.49 * t ** 1.4;
          const travel = t => [0, -0.22 * t, 0.94 * slide(t)];

          moving(`flap-${side}-${i}-main`, (group, state) => {
            const t = progress(state.flaps);
            K.pivot(group, center, axis, bend(t), travel(t));
          }, () => {
            // Children[0]: curved bullnose single-slotted Fowler flap airfoil skin.
            airfoilVolume(a, b, leading, 1, 0.0062, doubleControl);
            flapEndFence(a + 0.012, leading, 0.995);
            flapEndFence(b - 0.012, leading, 0.995);
            // Subtle chordwise skin panel seams on the outboard flap underside.
            for (const rx of [19.65, 21.18]) {
              const p0 = bottom(rx, leading + 0.015), p1 = bottom(rx, 0.985);
              rod([p0[0], p0[1] - 0.004, p0[2]], [p1[0], p1[1] - 0.003, p1[2]], 0.007, fineSeam);
            }
            // Articulated boat-hull aft canoes + forged roller carriages & ballnut trunnions.
            for (const [x, size, qStart, aftProj] of mounts) {
              const s = section(x), chord = s[1] - s[0];
              const qTail0 = 0.746, qTip = 1 + aftProj / chord;
              const moveOpts = { start: qTail0, fullStart: qStart, fullEnd: qTip, moving: true, blister: false };
              fairing(side, x, size, { start: qTail0, end: qTip, moving: true, flap: true, fullStart: qStart, fullEnd: qTip });
              canoeCollar(side, x, size, 0.935, moveOpts, seam);
              const zDrain = s[0] + chord * 0.88;
              const dSec = canoeSection(side, x, size, zDrain, moveOpts);
              rod([side * x, dSec.yKeel + 0.035, zDrain], [side * x, dSec.yKeel - 0.028, zDrain + 0.02], 0.008, wickMat);

              const zCar0 = s[0] + chord * (qTail0 + 0.016), zCar1 = s[0] + chord * (qTail0 + 0.088);
              const cSec = canoeSection(side, x, size, 0.5 * (zCar0 + zCar1), moveOpts);
              for (const dx of [-0.044 * size, 0.044 * size]) {
                beam([side * (x + dx), cSec.yMid + 0.015, zCar0], [side * (x + dx), cSec.yMid + 0.035, zCar1], 0.015, 0.080 * size, edgeTrim);
                rod([side * (x + dx * 1.1), cSec.yRoof + 0.02, zCar1 + 0.03],
                  [side * (x + dx * 1.1), cSec.yMid - 0.035, zCar1 + 0.11], 0.015 * size, edgeTrim);
              }
              for (const zr of [zCar0 + 0.04, zCar0 + 0.18]) {
                rod([side * (x - 0.054 * size), cSec.yMid + 0.01, zr],
                  [side * (x + 0.054 * size), cSec.yMid + 0.01, zr], 0.022 * size, doubleMetal);
              }
              beam([side * x, cSec.yMid + 0.042, zCar0 + 0.07], [side * x, cSec.yMid + 0.042, zCar0 + 0.21],
                0.054 * size, 0.038 * size, doubleMetal);
            }
            addWicks(a, b);
          });

          // Dynamic articulated swing-link struts nested inside the canoe when stowed and exposed as flaps deploy.
          if (animated) {
            const outPose = new THREE.Group(), Z = new THREE.Vector3(0, 0, 1);
            for (const [x, size, qStart, aftProj] of mounts) {
              const s = section(x), chord = s[1] - s[0], qSplit = qSplitOf, qTip = 1 + aftProj / chord;
              const zOrig = s[0] + chord * (qSplit - 0.035);
              const oSec = canoeSection(side, x, size, zOrig, { start: qStart, fullStart: qStart, fullEnd: qTip, moving: false, blister: false });
              const zLug = s[0] + chord * 0.815;
              const lSec = canoeSection(side, x, size, zLug, { start: 0.746, fullStart: qStart, fullEnd: qTip, moving: true, blister: false });
              for (const [tag, dx] of [['in', -0.056 * size], ['out', 0.056 * size]]) {
                const origin = new THREE.Vector3(side * (x + dx), oSec.yMid - 0.055 * size, zOrig);
                const lugLocal = new THREE.Vector3(side * (x + dx), lSec.yMid - 0.045 * size, zLug);
                const idx = trackCounter++;
                moving(`trackLink-${side}-${idx}-${tag}`, (node, state) => {
                  const t = progress(state.flaps);
                  node.visible = t > 0.015;
                  K.pivot(outPose, center, axis, bend(t), travel(t));
                  const dir = lugLocal.clone().applyQuaternion(outPose.quaternion).add(outPose.position).sub(origin);
                  node.position.copy(origin);
                  node.scale.z = Math.max(0.01, dir.length());
                  node.quaternion.setFromUnitVectors(Z, dir.normalize());
                }, () => {
                  rod([0, 0, 0], [0, 0, 0.56], 0.018 * size, edgeTrim);
                  rod([0, 0, 0.52], [0, 0, 1], 0.013 * size, doubleMetal);
                });
              }
            }
          }
        }
      }
      inboardFlaps.forEach((f, i) => flapPanel(f, i, true));
      outboardFlaps.forEach((f, i) => flapPanel(f, i + inboardFlaps.length, false));
      // Engine pylon aft underwing aerodynamic wake-splitter fairings blending the pylon root to the rear spar.
      fairing(side, 11.93, 0.72, { start: 0.52, end: 0.742, flap: false, blister: true });
      fairing(side, 21.18, 0.58, { start: 0.52, end: 0.722, flap: false, blister: true });
      ailerons.forEach(([left, right], i) => {
        const a = left + 0.055, b = right - 0.055;
        hingeFittings(a, b, 0.76, 0.06);
        const [center, axis] = hinge(a, b, 0.765);
        const aileronAngle = state => {
          const lock = i === 1 && (state.airborne || 0) > 0.5 && progress(state.flaps) < 0.05 ? 0.12 : 1;
          const t = Math.max(-1, Math.min(1, state.aileron || 0)) * lock;
          const droop = (i === 1 ? .12 : .07) * progress(state.flaps);
          return droop + side * 0.30 * t;
        };
        moving(`aileron-${side}-${i}`, (group, state) => {
          K.pivot(group, center, axis, aileronAngle(state));
        }, () => { airfoilVolume(a, b, 0.765, 1, 0.0038, doubleControl); addWicks(a, b); });
        // Underwing aerodynamic PCU actuator blister fairings & dynamic control horn pushrods.
        const pcuStations = i === 0 ? [[13.35, 0.38], [14.95, 0.36]]
          : [[26.20, 0.30], [28.05, 0.27], [29.75, 0.24]];
        const ailPose = new THREE.Group(), Z = new THREE.Vector3(0, 0, 1);
        for (const [px, pSize] of pcuStations) {
          fairing(side, px, pSize, { start: 0.63, end: 0.758, flap: false, blister: true });
          if (animated) {
            const pOrig = bottom(px, 0.742), pHorn = bottom(px, 0.805);
            const origin = new THREE.Vector3(pOrig[0], pOrig[1] - 0.045 * pSize / 0.3, pOrig[2]);
            const hornLocal = new THREE.Vector3(pHorn[0], pHorn[1] - 0.022, pHorn[2]);
            moving(`aileronHorn-${side}-${Math.round(px * 10)}`, (node, state) => {
              K.pivot(ailPose, center, axis, aileronAngle(state));
              const dir = hornLocal.clone().applyQuaternion(ailPose.quaternion).add(ailPose.position).sub(origin);
              node.position.copy(origin);
              node.scale.z = Math.max(0.01, dir.length());
              node.quaternion.setFromUnitVectors(Z, dir.normalize());
            }, () => {
              rod([0, 0, 0], [0, 0, 0.55], 0.018, fairingMat);
              rod([0, 0, 0.50], [0, 0, 1], 0.012, doubleMetal);
            });
          }
        }
      });
      // Outer-wing underwing NACA surge-tank vent scoops & access blisters.
      for (const [vx, vs] of [[29.35, 0.16], [31.25, 0.13]]) {
        const pv = bottom(vx, 0.46);
        beam([pv[0], pv[1] - 0.008, pv[2] - 0.11], [pv[0], pv[1] - 0.016, pv[2] + 0.11], vs, 0.022, seam);
      }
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
    fairing(side, 30.88, 0.28, { start: 0.78, end: 1.01, flap: false, blister: true });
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
