// 747-8 GEnx-2B engines. Dimensions are metres; the engine axes point aft (+z).
// All vertices are in plane coordinates so the meshes can be merged by material.
function addEngines(K) {
  const { plane, paint, metal, navy } = K;
  const TAU = Math.PI * 2;
  const mat = (color, roughness, metalness, extra) => new THREE.MeshStandardMaterial(
    Object.assign({ color, roughness, metalness }, extra || {})
  );
  const inlet = mat(0x92999b, 0.55, 0.38, { side: THREE.DoubleSide });
  const inletDark = mat(0x343b3e, 0.64, 0.30, { side: THREE.DoubleSide });
  const bladeMat = mat(0x555f63, 0.39, 0.70, { side: THREE.DoubleSide });
  const bladeEdge = mat(0xa6abad, 0.34, 0.78, { side: THREE.DoubleSide });
  const spinnerMat = mat(0x343a3c, 0.39, 0.52, { side: THREE.DoubleSide });
  const spiralMat = mat(0xf1f0e9, 0.42, 0.08, { side: THREE.DoubleSide });
  const exhaust = mat(0x777b79, 0.43, 0.78, { side: THREE.DoubleSide });
  const exhaustDark = mat(0x303536, 0.62, 0.48, { side: THREE.DoubleSide });
  const plugMat = mat(0x514942, 0.52, 0.73, {side: THREE.DoubleSide});
  const hotLip = mat(0xa4947d, 0.39, 0.75, {side: THREE.DoubleSide});
  const voidMat = mat(0x07090a, 0.95, 0.0, { side: THREE.DoubleSide });
  const seamMat = mat(0x9ca2a2, 0.82, 0.12, { side: THREE.DoubleSide });
  const fastenerMat = mat(0x777f80, 0.7, 0.35, { side: THREE.DoubleSide });
  const pylonMat = mat(0xe4e5e0, 0.57, 0.13, { side: THREE.DoubleSide });
  const shieldMat = mat(0x8e9494, 0.48, 0.62, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  // The supplied navy material belongs to the aircraft; never mutate it.
  void navy;

  // Each patch has indexed triangles, normals and UVs, including untextured patches.
  // This keeps the attributes compatible when the caller merges meshes.
  function builder(target = plane) {
    const pos = [], uv = [], idx = [];
    return {
      patch(nu, nv, f, reverse) {
        const base = pos.length / 3;
        for (let i = 0; i <= nu; i++) {
          for (let j = 0; j <= nv; j++) {
            const u = i / nu, v = j / nv, p = f(u, v);
            pos.push(p[0], p[1], p[2]);
            uv.push(u, v);
          }
        }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          const a = base + i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
          if (reverse) idx.push(a, c, b, b, c, d);
          else idx.push(a, b, c, b, d, c);
        }
      },
      mesh(material) {
        if (!idx.length) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        target.add(new THREE.Mesh(g, material));
      }
    };
  }

  // Smooth interpolation of radii / fairing sections, with stations parameterised by z.
  function interpolate(stations, z, col) {
    let i = 0;
    while (i < stations.length - 2 && z > stations[i + 1][0]) i++;
    const a = stations[i], b = stations[i + 1];
    const t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0])));
    const prev = stations[Math.max(0, i - 1)], next = stations[Math.min(stations.length - 1, i + 2)];
    const m0 = (b[col] - prev[col]) / (b[0] - prev[0]);
    const m1 = (next[col] - a[col]) / (next[0] - a[0]);
    const h = b[0] - a[0], t2 = t * t, t3 = t2 * t;
    return (2*t3 - 3*t2 + 1)*a[col] + (t3 - 2*t2 + t)*h*m0 +
      (-2*t3 + 3*t2)*b[col] + (t3 - t2)*h*m1;
  }
  const body = [
    [0.30, 1.645], [0.48, 1.692], [0.85, 1.733], [1.50, 1.749],
    [2.35, 1.733], [3.15, 1.711], [3.75, 1.676], [4.50, 1.605]
  ];
  const lip = [
    [0.000, 1.480], [0.025, 1.540], [0.090, 1.595], [0.180, 1.628], [0.300, 1.645]
  ];
  const spinner = [
    [0.390, 0.006], [0.440, 0.115], [0.550, 0.230], [0.720, 0.335],
    [0.940, 0.393], [1.200, 0.405], [1.470, 0.365], [1.650, 0.300]
  ];
  // Local copies of the wing sections surrounding the engines, kept consistent
  // with wings.js: span, leading/trailing edge, leading-edge height, thickness.
  const wingStations = [
    [7.00, 28.05, 40.05, 4.22, 1.38], [11.93, 32.70, 42.05, 4.80, 1.04],
    [16.00, 36.55, 44.12, 5.19, 0.84], [21.18, 41.60, 47.15, 5.70, 0.63],
    [26.00, 45.20, 50.03, 6.09, 0.46]
  ];
  function wingSection(x) {
    x = Math.abs(x);
    let i = 0;
    while (i < wingStations.length - 2 && x > wingStations[i+1][0]) i++;
    const a = wingStations[i], b = wingStations[i+1], t = (x-a[0])/(b[0]-a[0]);
    return a.slice(1).map((v, j) => v + (b[j+1]-v)*t);
  }
  function wingHeights(x, z) {
    const [le, te, y, thickness] = wingSection(x);
    const q = Math.max(0, Math.min(1, (z-le)/(te-le)));
    const h = 5*thickness*(0.2969*Math.sqrt(q)-0.1260*q-0.3516*q*q+
      0.2843*q*q*q-0.1036*q*q*q*q);
    const camber = (te-le)*0.014*Math.sin(Math.PI*q)*(1-0.32*Math.abs(x)/34.2);
    return [y+camber-1.12*h, y+camber+0.88*h];
  }
  // Monotone interpolation avoids overshoot of the load-bearing web outline.
  function profile(rows, z, col) {
    let i = 0;
    while (i < rows.length-2 && z > rows[i+1][0]) i++;
    const a = rows[i], b = rows[i+1];
    let t = Math.max(0, Math.min(1, (z-a[0])/(b[0]-a[0])));
    t = t*t*(3-2*t);
    return a[col] + (b[col]-a[col])*t;
  }
  const bodyRadius = z => interpolate(body, z, 1);
  function wave(a, teeth) {
    const f = ((a / TAU * teeth) % 1 + 1) % 1;
    // Rounded valley and small tip fillet rather than a triangular saw cut.
    const t = 1 - Math.abs(2*f - 1);
    return t < 0.32 ? t*t/(0.64*0.805) : t > 0.93 ? 1 - (1-t)**2/(0.14*0.805) : (t-0.16)/0.805;
  }

  // Decals are transparent curved patches, rather than floating flat rectangles.
  // They share textures across all four nacelles and survive material merging.
  function makeDecal(draw, w, h) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      color: 0xffffff, map: tex, transparent: true, depthWrite: false,
      roughness: 0.68, metalness: 0, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
  }
  // The nacelle itself is identical. Keep the two curved badge patches
  // separate so the viewer can switch them without rebuilding four engines.
  const sfDecal = (K.freighter || K.switchBadges) && makeDecal((c,w) => {
    c.translate(w/2,w/2);sfMark(c,w*.485,true);
  },512,512);
  const geDecal = (!K.freighter || K.switchBadges) && makeDecal((c, w, h) => {
    const cx = w/2, cy = h/2, r = w*0.43;
    c.fillStyle = '#173d66'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = w*0.016;
    c.beginPath(); c.arc(cx, cy, r*0.84, 0, TAU); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'italic bold ' + Math.round(w*0.40) + 'px Georgia, serif';
    c.fillText('GE', cx, cy + h*0.015);
    c.lineWidth = w*0.009;
    for (let i = 0; i < 4; i++) {
      const a = i*Math.PI/2 + Math.PI/4;
      c.beginPath(); c.arc(cx + Math.cos(a)*r*0.91, cy + Math.sin(a)*r*0.91, r*0.040, 0, TAU); c.stroke();
    }
  }, 512, 512);
  if(K.switchBadges && sfDecal && geDecal){
    geDecal.userData.freighterBadge=false;
    sfDecal.userData.freighterBadge=true;
  }
  const cautionDecal = makeDecal((c, w, h) => {
    c.fillStyle = '#b42725';
    c.beginPath(); c.moveTo(w*0.02,h*0.78); c.lineTo(w*0.135,h*0.08); c.lineTo(w*0.25,h*0.78); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold ' + Math.round(h*0.46) + 'px Arial, sans-serif'; c.fillText('!', w*0.135, h*0.53);
    c.textAlign = 'left'; c.fillStyle = '#a21f20';
    c.font = 'bold ' + Math.round(h*0.29) + 'px Arial, sans-serif'; c.fillText('DANGER', w*0.29, h*0.31);
    c.fillStyle = '#323b3e'; c.font = 'bold ' + Math.round(h*0.15) + 'px Arial, sans-serif';
    c.fillText('FAN INTAKE', w*0.29, h*0.57);
    c.font = Math.round(h*0.105) + 'px Arial, sans-serif'; c.fillText('KEEP CLEAR WHEN ENGINE IS RUNNING', w*0.29, h*0.77);
  }, 1024, 256);
  const serviceDecal = makeDecal((c, w, h) => {
    c.fillStyle = '#3d4648'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold ' + Math.round(h*0.29) + 'px Arial, sans-serif'; c.fillText('NO STEP', w/2, h*0.30);
    c.font = Math.round(h*0.15) + 'px Arial, sans-serif'; c.fillText('ACCESS PANEL', w/2, h*0.60);
    c.fillRect(w*0.13, h*0.79, w*0.74, h*0.035);
  }, 512, 256);

  function engine(X, Y, Z, side) {
    const pt = (r, a, z) => [X + r*Math.cos(a), Y + r*Math.sin(a), Z + z];
    const animated = typeof K.moving === 'function';
    const id = 'genx-' + X;
    // Geometry stays in aircraft coordinates; pivot supplies the entire transform.
    const fan = animated ? K.moving(id + '-fan', (group, state) => {
      K.pivot(group, [X, Y, Z], [0, 0, 1], state.fan);
    }) : plane;
    const sleeve = animated ? K.moving(id + '-sleeve', (group, state) => {
      K.pivot(group, [X, Y, Z], [0, 0, 1], 0, [0, 0, 0.80*state.reverse]);
    }) : plane;
    function ring(material, z0, z1, radius, nz, na, target = plane) {
      const b = builder(target);
      b.patch(nz, na, (u, v) => {
        const z = z0 + (z1-z0)*u;
        return pt(radius(z, v*TAU), v*TAU, z);
      });
      b.mesh(material);
    }
    function decal(material, zc, ac, width, height, orientation, target = plane) {
      if (!material) return;
      const b = builder(target);
      b.patch(12, 8, (u, v) => {
        const z = zc - orientation*(u-0.5)*width;
        const r = bodyRadius(z) + 0.010;
        const a = ac + orientation*(v-0.5)*height/r;
        return pt(r, a, z);
      });
      b.mesh(material);
    }

    // Rolled aluminium intake: an external rounded lip and its rolled-under inner face.
    ring(metal, 0, 0.30, z => interpolate(lip, z, 1), 12, 96);
    const roll = builder();
    roll.patch(12, 96, (u, v) => {
      // Front-to-back on the inside, tangent to the circular leading edge.
      const a = v*TAU;
      const r = 1.480 - 0.143*Math.sin(u*Math.PI/2);
      const z = 0.245*(1-Math.cos(u*Math.PI/2));
      return pt(r, a, z);
    }, true);
    roll.mesh(metal);
    if (animated) {
      // The parting line is also the forward edge of the translating cowl.
      ring(paint, 0.30, 2.35, z => bodyRadius(z), 28, 96);
      ring(paint, 2.35, 4.50, z => bodyRadius(z), 24, 96, sleeve);
      // Close the exposed edges without covering the cascade during travel.
      const fixedEdge = builder(), slidingEdge = builder(sleeve);
      fixedEdge.patch(1, 96, (u, v) => pt(1.570 + (bodyRadius(2.35)-1.570)*u, TAU*v, 2.344));
      slidingEdge.patch(1, 96, (u, v) => pt(1.630 + (bodyRadius(2.35)-1.630)*u, TAU*v, 2.35));
      fixedEdge.mesh(paint); slidingEdge.mesh(metal);
    } else {
      ring(paint, 0.30, 4.50, z => bodyRadius(z), 48, 96);
    }

    // Acoustic inlet liner, graded from light lip to shadow at the fan face.
    ring(inlet, 0.245, 0.69, z => 1.337 + 0.028*Math.sin((z-0.245)/0.445*Math.PI/2), 8, 96);
    ring(inletDark, 0.69, 1.70, z => 1.365 - 0.028*(z-0.69), 14, 96);
    // Shadowed fan-frame face: no daylight should show through the blade gaps.
    const fanBack = builder();
    fanBack.patch(8, 96, (u, v) => pt(0.28 + 1.058*u, TAU*v, 1.68));
    fanBack.mesh(inletDark);
    // Fine liner joints, mostly visible from the front.
    const linerLines = builder();
    for (let k = 0; k < 24; k++) {
      const ang = TAU*k/24;
      linerLines.patch(10, 1, (u, v) => {
        const z = 0.72 + u*0.82, a = ang + (v-0.5)*0.0045;
        return pt(1.365 - 0.028*(z-0.69) - 0.002, a, z);
      });
    }
    linerLines.mesh(exhaust);

    // N6067E photos 584168 / 628246: six full rounded chevrons per side,
    // relieved at 12 o'clock for the pylon and 6 o'clock for the flat C-duct latch beam.
    const fanEdge = (u,v,inside) => {
      const a = TAU*v, t = wave(a,16);
      const dorsal = Math.max(0, Math.min(1,(Math.sin(a)-0.89)/0.055));
      const ventral = Math.max(0, Math.min(1,(-Math.sin(a)-0.90)/0.045));
      const relief = Math.max(dorsal, ventral);
      const dz = u*((0.46+0.32*t)*(1-relief)+0.12*dorsal+0.74*ventral);
      return pt(1.605-0.12*dz-0.035*u*t*(1-relief)-inside*(0.085-0.073*u),a,4.50+dz);
    };
    const chevrons = builder(sleeve), lining = builder(sleeve), latchSeam = builder(sleeve);
    chevrons.patch(6,432,(u,v)=>fanEdge(u,v,0));
    chevrons.patch(1,432,(u,v)=>fanEdge(1,v,u));
    lining.patch(5,432,(u,v)=>fanEdge(u,v,1));
    latchSeam.patch(12,1,(u,v)=>pt(bodyRadius(2.35+2.15*u)*(1-0.002)+0.004, -Math.PI/2+(v-0.5)*0.008, 2.35+2.88*u));
    chevrons.mesh(paint); lining.mesh(exhaustDark); latchSeam.mesh(seamMat);
    ring(exhaustDark, 3.54, 4.50, z => 1.405+0.115*(z-3.54)/0.96, 8, 96, sleeve);

    if (animated) {
      // The fixed cascade is hidden beneath the closed cowl. Intersecting
      // radial vanes form open cells, not a painted-on grille.
      const cascade = builder();
      for (let k = 0; k < 18; k++) {
        const z = 2.37 + k*0.044;
        cascade.patch(1, 96, (u, v) => pt(1.405 + 0.165*u, TAU*v, z + 0.025*u));
      }
      for (let k = 0; k < 48; k++) {
        const a = TAU*k/48;
        cascade.patch(16, 1, (u, v) => {
          const z = 2.35 + 0.80*u;
          return pt(1.405 + 0.165*v, a + 0.018*u, z);
        });
      }
      cascade.mesh(exhaust);
      // Inner bypass wall either side of the openings.
      ring(inletDark, 1.70, 2.35, z => 1.33672 + 0.06828*(z-1.70)/0.65, 8, 72);
      ring(exhaustDark, 3.15, 4.25, () => 1.405, 12, 72);

      // Eight hinged blocker doors park against the inner wall and swing into
      // the bypass stream. Each hinge has its own tangential axis.
      for (let k = 0; k < 8; k++) {
        const a = TAU*(k+0.5)/8, c = Math.cos(a), s = Math.sin(a);
        const hinge = 1.30, halfWidth = hinge*Math.tan(TAU/8*0.47);
        const door = K.moving(id + '-blocker-' + k, (group, state) => {
          K.pivot(group, [X + hinge*c, Y + hinge*s, Z + 2.39], [-s, c, 0], -0.82*state.reverse);
        });
        // Flat facets stay inside the cascade even at the ends of the hinge.
        const doorPoint = (u, t, offset = 0) => [
          X + (hinge+offset)*c - t*s, Y + (hinge+offset)*s + t*c, Z + 2.39 + 0.70*u
        ];
        const panel = builder(door), edges = builder(door);
        panel.patch(12, 12, (u, v) => doorPoint(u, (2*v-1)*halfWidth));
        for (const edge of [-1, 1]) edges.patch(12, 1, (u, v) => {
          return doorPoint(u, edge*halfWidth*0.98 + (v-0.5)*0.008, 0.003);
        });
        panel.mesh(exhaustDark); edges.mesh(fastenerMat);
      }
    }

    // Eighteen broad, swept and twisted fan blades; pitched in depth as well as curved in plan.
    const blades = builder(fan), bladeHighlights = builder(fan);
    for (let k = 0; k < 18; k++) {
      function bladePoint(s, chord) {
        // GE Aerospace GEnx-2B67B: 104.7 in fan, not the nacelle OD.
        const r = 0.315 + (104.7*0.0254/2 - 0.315)*s;
        const sweep = 0.12*s + 0.20*s*s;
        const width = 0.205 + 0.105*Math.sin(Math.PI*s*0.9);
        const a = TAU*k/18 + sweep + (chord-0.5)*width;
        const z = 1.10 + 0.21*s + (chord-0.5)*(0.26 + 0.15*s) + 0.055*Math.sin(Math.PI*chord)*Math.sin(Math.PI*s);
        return pt(r, a, z);
      }
      blades.patch(14, 8, (u, v) => bladePoint(u, v));
      bladeHighlights.patch(14, 1, (u, v) => {
        const p = bladePoint(u, 0.012 + v*0.026);
        p[2] -= 0.004;
        return p;
      });
    }
    blades.mesh(bladeMat); bladeHighlights.mesh(bladeEdge);
    ring(spinnerMat, 0.390, 1.650, z => interpolate(spinner, z, 1), 28, 80, fan);
    // Invert the same smoothed profile used by the spinner, so the white ribbon
    // stays just in front of its curved surface throughout the entire spiral.
    function spinnerZ(r) {
      let lo = 0.390, hi = 0.940;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi)*0.5;
        if (interpolate(spinner, mid, 1) < r) lo = mid;
        else hi = mid;
      }
      return (lo + hi)*0.5;
    }
    const spiral = builder(fan);
    spiral.patch(90, 4, (u, v) => {
      const taper = Math.max(0.03, Math.min(1, u*9, (1-u)*7));
      const r = 0.040 + 0.292*u + (v-0.5)*(0.016 + 0.028*u)*taper;
      const a = 0.35 + u*TAU*1.17;
      return pt(r, a, spinnerZ(r)-0.008);
    });
    spiral.mesh(spiralMat);

    // Installed lengths estimated from Boeing D6-58326-3 §2.2.2 side view,
    // not GE's bare engine length. Separate cold cowl, hot nozzle and plug.
    const core = [[3.12,0.91],[4.10,0.995],[4.88,0.975],[5.40,0.92],[5.76,0.85]];
    const coreR = z => interpolate(core,z,1);
    ring(exhaust,3.12,5.76,coreR,30,96);
    for (const z0 of [4.88,5.48,5.71])
      ring(exhaustDark,z0,z0+0.019,z=>coreR(z)+0.003,1,96);
    const recess = builder();
    recess.patch(1,96,(u,v)=>pt(0.91+0.50*u,TAU*v,3.12));
    recess.patch(1,96,(u,v)=>pt(0.51+0.32*u,TAU*v,5.02));
    ring(exhaustDark,5.02,5.76,()=>0.83,6,96);
    // Smaller, soft lobes on the hot nozzle; both skins meet at the rim.
    const nozzleLip = builder(), bore = builder();
    const hotEdge = (u,v,d) => {
      const a=TAU*v, t=0.5-0.5*Math.cos(10*a);
      return pt(0.85-u*(0.045+0.065*t)-0.02*d,a,5.76+u*(0.14+0.21*t));
    };
    nozzleLip.patch(5,240,(u,v)=>hotEdge(u,v,0));
    nozzleLip.patch(1,240,(u,v)=>hotEdge(1,v,u));
    bore.patch(5,240,(u,v)=>hotEdge(u,v,1));
    nozzleLip.mesh(hotLip); bore.mesh(exhaustDark);
    // The heat-tinted cone ends in a small tubular outlet (photo 628246).
    const plug = [[5.02,0.51],[5.70,0.535],[6.03,0.518],[6.30,0.46],[7.36,0.091]];
    ring(plugMat,5.02,7.36,z=>interpolate(plug,z,1),32,96);
    ring(exhaust,7.36,7.48,()=>0.091,2,48);
    ring(exhaustDark,7.18,7.48,()=>0.073,2,48);
    const tip = builder();
    tip.patch(1,48,(u,v)=>pt(0.073+0.018*u,TAU*v,7.48));
    tip.mesh(hotLip);
    recess.patch(1,48,(u,v)=>pt(0.073*u,TAU*v,7.18));
    recess.mesh(voidMat);

    // The swept wing is not at the same z or height at both engines. Fit the
    // strut and its broad root to the actual local lower airfoil, not a flat y.
    // N6067E photographs show a deep, slab-sided GEnx strut: a broad forward
    // fairing on the fan cowl, a full-depth box under the wing, and an aft
    // heat-shield fairing that drops to the core and runs past the nozzle.
    const section = wingSection(X), le = section[0]-Z, chord = section[1]-section[0];
    const end = 4.18;
    const web = [
      // z, bottom, (unused top), half-width; crown follows the local wing
      [0.82, 1.69, 1.71, 0.030], [1.30, 1.71, 1.89, 0.30],
      [2.00, 1.74, 1.99, 0.46], [3.00, 1.76, 2.05, 0.52],
      [3.80, 1.76, 2.08, 0.53], [end, 1.73, 2.20, 0.54]
    ];
    // Superelliptic sections give the flat side walls and rounded corners of
    // the real strut instead of a thin elliptical blade.
    const slab = (a, n=3.2) => {
      const c = Math.cos(a), s = Math.sin(a);
      return [Math.sign(c)*Math.pow(Math.abs(c), 2/n), Math.sign(s)*Math.pow(Math.abs(s), 2/n)];
    };
    // The crown climbs steadily from the fan cowl into the wing leading
    // edge, without the hump of a free-standing fairing.
    function crown(x, z) {
      const w = wingSection(x);
      const rise = Math.pow(Math.min(1, Math.max(0, (z-0.82)/(w[0]-Z-0.82))), 0.62);
      const hi = Y + 1.71 + (w[2]-Y-0.04-1.71)*rise + Math.max(0, z-(w[0]-Z))*0.5;
      return Math.min(hi, w[2]-0.025 + 0.5*Math.max(0, w[0]-(Z+z)));
    }
    const mount = builder();
    mount.patch(112, 40, (u, v) => {
      const z = 0.82 + (end-0.82)*u, [cx, sy] = slab(v*TAU);
      const x = X + profile(web,z,3)*cx;
      const localWing = wingSection(x);
      let hi = crown(x, z), lo = Y + profile(web,z,1);
      if (Z+z >= localWing[0]) {
        const [bottom, top] = wingHeights(x, Z+z);
        hi = Math.min(hi, bottom+0.018, top-0.002);
      }
      lo = Math.min(lo, hi-0.015);
      return [x, lo + (hi-lo)*(0.5+0.5*sy), Z+z];
    });
    mount.mesh(pylonMat);

    // Aft strut box and heat shield. Its floor stays above the deployed
    // reverser sleeve, then drops onto the core and sweeps up to a tail cone.
    const tail = le + Math.min(3.4, 0.38*chord);
    const aftWidth = [[3.80,0.53],[4.90,0.57],[le,0.60],[6.35,0.50],[7.25,0.38],[tail,0.025]];
    const floor = z => profile([[3.80,1.76],[4.50,1.71],[5.30,1.64],[5.49,1.59],
      [5.83,1.25],[6.15,0.82],[6.55,0.76],[7.42,0.82],[tail,1.36]], z, 1);
    const aft = builder(), shield = builder();
    const aftPoint = (z, a, lower) => {
      const [cx, sy] = slab(a, 3.6), x = X + profile(aftWidth, z, 1)*cx;
      const [bottom, top] = wingHeights(x, Z+z);
      const hi = Math.min(bottom+0.018, top-0.002, crown(x, z));
      const lo = Math.min(Y + floor(z), hi-0.03);
      const y = lo + (hi-lo)*(0.5+0.5*sy);
      return lower ? [x, Math.min(y, lo+lower), Z+z] : [x, y, Z+z];
    };
    aft.patch(96, 40, (u, v) => aftPoint(3.80 + (tail-3.80)*u, v*TAU));
    aft.mesh(pylonMat);
    // Darker titanium heat shield on the floor over the hot core exhaust.
    shield.patch(48, 18, (u, v) => {
      const z = 5.52 + (Math.min(tail-0.25, 7.95)-5.52)*u;
      // A constant-height band reads as the real titanium shield edge.
      const p = aftPoint(z, Math.PI*(0.96 + 1.08*v), 0.15);
      return [X + (p[0]-X)*1.012 , p[1]-0.006, p[2]];
    });
    shield.mesh(shieldMat);
    // Access-panel joints on both strut side walls.
    const strutSeams = builder();
    for (const s of [1, -1]) {
      for (const z0 of [4.55, 5.55, 6.55]) if (z0 < tail-0.8) strutSeams.patch(1, 20, (u, v) => {
        const a = (s > 0 ? 0 : Math.PI) + (v-0.5)*1.5;
        const p = aftPoint(z0 + (u-0.5)*0.014, a);
        return [p[0] + s*0.004, p[1], p[2]];
      });
      strutSeams.patch(40, 1, (u, v) => {
        const p = aftPoint(4.0 + (Math.min(tail-0.9, 7.4)-4.0)*u, (s > 0 ? 0 : Math.PI) + s*(0.22 + (v-0.5)*0.03));
        return [p[0] + s*0.004, p[1], p[2]];
      });
    }
    strutSeams.mesh(seamMat);

    // Wide canoe root blends the web into the lower skin. Its upper half is
    // just inside the wing; the visible lower half follows the curved airfoil.
    const root = builder();
    root.patch(80, 40, (u, v) => {
      // Starts inside the strut box and carries its full width aft as the
      // large rounded under-wing fairing seen behind the GEnx core.
      const z = le + chord*(0.08 + 0.52*u), a = TAU*v;
      const shape = Math.pow(Math.max(0, Math.sin(Math.PI*(0.5+0.5*u))), 0.6)*Math.min(1, 6*u+0.4);
      const x = X + 0.56*shape*Math.cos(a);
      const [bottom, top] = wingHeights(x, Z+z);
      const buried = Math.min(bottom+0.012, top-0.002);
      return [x, buried - 0.42*shape*Math.max(0, -Math.sin(a)), Z+z];
    });
    root.mesh(pylonMat);

    // A separate saddle is bonded only to the fixed forward cowl. The aft
    // translating sleeve and its cascade are left untouched by the saddle.
    const saddle = builder();
    saddle.patch(48, 24, (u, v) => {
      const z = 0.95 + 1.37*u;
      const shape = Math.pow(Math.max(0, Math.sin(Math.PI*u)), 0.7);
      const a = Math.PI/2 + (v-0.5)*0.86*shape;
      const r = bodyRadius(z) + 0.004 + 0.08*shape*Math.sin(Math.PI*v);
      return pt(r, a, z);
    });
    saddle.mesh(pylonMat);
    // Sliding dorsal track: close the daylight gap over the translating cowl.
    // Its crown stays below the fixed web over the 0.80 m reverser stroke.
    // Fixed bifurcation between the two halves of the reverser. Its narrow
    // neck passes through the dorsal relief; the foot wraps the core cowl.
    const bifurcation = builder();
    bifurcation.patch(48,32,(u,v)=>{
      const z=3.82+2.23*u, [cx,sy]=slab(TAU*v,3.4);
      const w=profile([[3.82,0.12],[4.95,0.24],[5.62,0.32],[6.05,0.19]],z,1);
      const dx=w*cx, r=z<=5.76?coreR(z):0.85-(z-5.76)*0.30;
      const lo=Math.sqrt(r*r-dx*dx)-0.018;
      return [X+dx,Y+lo+(floor(z)+0.055-lo)*(sy+1)/2,Z+z];
    });
    bifurcation.mesh(exhaust);
    const track = builder(sleeve);
    track.patch(52, 28, (u,v) => {
      const z=2.35+2.15*u, x=(v-.5)*.51;
      const lower=Math.sqrt(bodyRadius(z)**2-x*x)-.005;
      const crown=Math.min(1.737,profile(web,z+.8,1)-.018);
      const blend=1-Math.pow(Math.abs(2*v-1),4);
      return [X+x,Y+lower+Math.max(0,crown-lower)*blend,Z+z];
    });
    track.mesh(pylonMat);

    // Subtle panel breaks and latch details conform to the compound nacelle surface.
    const lines = builder(), aftLines = builder(sleeve), rivets = builder(sleeve);
    function circ(target, z, width) {
      target.patch(1, 128, (u, v) => {
        const zz = z + (u-0.5)*width;
        return pt(bodyRadius(zz)+0.004, TAU*v, zz);
      });
    }
    function axial(target, a, z0, z1, width) {
      target.patch(32, 1, (u, v) => {
        const z = z0 + (z1-z0)*u, r = bodyRadius(z)+0.004;
        return pt(r, a + (v-0.5)*width/r, z);
      });
    }
    function panel(target, z0, z1, a0, a1) {
      for (const z of [z0,z1]) target.patch(1, 12, (u,v) => {
        const zz = z + (u-0.5)*0.008;
        return pt(bodyRadius(zz)+0.005, a0+(a1-a0)*v, zz);
      });
      for (const a of [a0,a1]) axial(target,a,z0,z1,0.008);
      // Four small latch marks along the long edges.
      for (const a of [a0,a1]) for (const z of [z0+0.11,z1-0.11]) {
        target.patch(1,1,(u,v) => {
          const zz = z + (u-0.5)*0.045, aa = a+(v-0.5)*0.012;
          return pt(bodyRadius(zz)+0.006,aa,zz);
        });
      }
    }
    circ(lines,0.46,0.008); circ(lines,1.42,0.007); circ(aftLines,3.75,0.009);
    for (const a of [0.62, 2.52, 3.76, 5.66]) {
      if (animated) {
        axial(lines,a,0.48,2.35,0.007);
        axial(aftLines,a,2.35,3.75,0.007);
      } else axial(lines,a,0.48,3.75,0.007);
    }
    for (const a of [0, Math.PI]) {
      panel(aftLines,2.42,3.20,a-0.23,a+0.23);
      panel(lines,0.72,1.08,a-0.54,a-0.34);
    }
    // Small fasteners either side of the main aft circumferential joint.
    for (let k = 0; k < 48; k++) for (const zc of [3.70, 3.80]) {
      const a = TAU*(k+0.5)/48;
      rivets.patch(1, 6, (u,v) => {
        const angle = TAU*v, radius = 0.002 + 0.005*u;
        const z = zc + radius*Math.cos(angle);
        return pt(bodyRadius(z)+0.006, a + radius*Math.sin(angle)/bodyRadius(z), z);
      });
    }
    lines.mesh(seamMat); aftLines.mesh(seamMat); rivets.mesh(fastenerMat);

    // GEnx-2B67 inboard upper-fan-cowl aerodynamic chine (vortex-generator strake),
    // mounted as a closed airfoil blade on the fixed forward cowl ahead of the z=2.35 m split.
    {
      const aChine = side > 0 ? Math.PI - 0.63 : 0.63;
      const chineBody = builder(), chineLip = builder();
      const chineSpan = u => u < 0.30 ? Math.pow(u / 0.30, 0.75)
        : u > 0.78 ? Math.pow((1 - u) / 0.22, 0.82) : 1 - 0.05 * (u - 0.30) / 0.48;
      const chineWrap = (u, w) => {
        const s = Math.sin(Math.PI * w), sideSign = Math.cos(Math.PI * w);
        const z0 = 0.56 + 0.36 * s, z1 = 2.06 - 0.22 * s;
        const z = z0 + (z1 - z0) * u;
        const h = 0.31 * s * chineSpan(u);
        const r = bodyRadius(z) - 0.012 + h;
        const thick = 0.032 * (1 - 0.84 * s) * Math.sin(Math.PI * Math.pow(u, 0.68));
        return pt(r, aChine + sideSign * thick / r, z);
      };
      chineLip.patch(8, 16, (u, v) => chineWrap(0.18 * u, v), side < 0);
      chineBody.patch(18, 16, (u, v) => chineWrap(0.18 + 0.82 * u, v), side < 0);
      chineBody.mesh(paint);
      chineLip.mesh(metal);
    }

    // Upper-outboard translating-sleeve pressure-relief / breather port bezel & orifice.
    {
      const aPort = side > 0 ? 0.64 : Math.PI - 0.64, zc = 3.08;
      const bezel = builder(sleeve), bore = builder(sleeve);
      bezel.patch(3, 20, (u, v) => {
        const ang = TAU * v, rad = 0.038 + 0.048 * u;
        const z = zc + rad * Math.cos(ang), r = bodyRadius(z) + 0.005;
        return pt(r, aPort + rad * Math.sin(ang) / r, z);
      });
      bore.patch(2, 18, (u, v) => {
        const ang = TAU * v, rad = 0.038 * u;
        const z = zc + rad * Math.cos(ang), r = bodyRadius(z) + 0.006;
        return pt(r, aPort + rad * Math.sin(ang) / r, z);
      });
      bezel.mesh(metal);
      bore.mesh(voidMat);
    }

    // Logos and stencils on the outboard and inboard sides. Orient each for a
    // viewer looking at that side; the patch is wrapped to the local cowl radius.
    for (const s of [side, -side]) {
      const a = s > 0 ? 0 : Math.PI;
      decal(sfDecal,1.48,a+.08*s,2.03,2.03,s);
      decal(geDecal, 1.88, a+0.13*s, 0.48, 0.48, s);
      decal(cautionDecal, 0.87, a+0.15*s, 0.66, 0.17, s);
      decal(serviceDecal, 2.82, a-0.34*s, 0.34, 0.16, s, sleeve);
    }
  }

  // Stations taken from the Boeing general-dimensions drawing; engine y values
  // also respect the relative ground clearances in the companion drawing.
  for (const side of [-1, 1]) {
    engine(side*11.93, 2.65, 27.25, side);
    engine(side*21.18, 3.67, 35.86, side);
  }
}
