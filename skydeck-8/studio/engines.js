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
  const seamMat = mat(0x9ca2a2, 0.82, 0.12, { side: THREE.DoubleSide });
  const fastenerMat = mat(0x777f80, 0.7, 0.35, { side: THREE.DoubleSide });
  const pylonMat = mat(0xe4e5e0, 0.57, 0.13, { side: THREE.DoubleSide });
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
    [2.35, 1.733], [3.15, 1.686], [3.70, 1.630], [4.04, 1.565]
  ];
  const lip = [
    [0.000, 1.480], [0.025, 1.540], [0.090, 1.595], [0.180, 1.628], [0.300, 1.645]
  ];
  const spinner = [
    [0.390, 0.006], [0.440, 0.115], [0.550, 0.230], [0.720, 0.335],
    [0.940, 0.393], [1.200, 0.405], [1.470, 0.365], [1.650, 0.300]
  ];
  const pylon = [
    // z, lower edge, upper edge, half-width
    [1.25, 1.625, 1.660, 0.025], [1.75, 1.665, 1.780, 0.145],
    [2.45, 1.680, 1.910, 0.240], [3.45, 1.640, 2.010, 0.270],
    [4.25, 1.500, 2.055, 0.255], [5.45, 1.270, 2.090, 0.215],
    [6.25, 1.460, 2.080, 0.170], [6.90, 1.750, 2.040, 0.075],
    [7.18, 1.950, 2.015, 0.012]
  ];
  const bodyRadius = z => interpolate(body, z, 1);
  function wave(a, teeth) {
    const f = ((a / TAU * teeth) % 1 + 1) % 1;
    return 1 - Math.abs(2*f - 1);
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
  const geDecal = makeDecal((c, w, h) => {
    if(K.freighter){c.translate(w/2,h/2);sfMark(c,w*.485,true);return}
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
      ring(paint, 2.35, 4.04, z => bodyRadius(z), 24, 96, sleeve);
      // Close the exposed edges without covering the cascade during travel.
      const fixedEdge = builder(), slidingEdge = builder(sleeve);
      fixedEdge.patch(1, 96, (u, v) => pt(1.570 + (bodyRadius(2.35)-1.570)*u, TAU*v, 2.344));
      slidingEdge.patch(1, 96, (u, v) => pt(1.630 + (bodyRadius(2.35)-1.630)*u, TAU*v, 2.35));
      fixedEdge.mesh(paint); slidingEdge.mesh(metal);
    } else {
      ring(paint, 0.30, 4.04, z => bodyRadius(z), 48, 96);
    }

    // Acoustic inlet liner, graded from light lip to shadow at the fan face.
    ring(inlet, 0.245, 0.69, z => 1.337 + 0.028*Math.sin((z-0.245)/0.445*Math.PI/2), 8, 96);
    ring(inletDark, 0.69, 1.70, z => 1.365 - 0.080*(z-0.69), 14, 96);
    // Shadowed fan-frame face: no daylight should show through the blade gaps.
    const fanBack = builder();
    fanBack.patch(8, 96, (u, v) => pt(0.28 + 1.015*u, TAU*v, 1.68));
    fanBack.mesh(inletDark);
    // Fine liner joints, mostly visible from the front.
    const linerLines = builder();
    for (let k = 0; k < 24; k++) {
      const ang = TAU*k/24;
      linerLines.patch(10, 1, (u, v) => {
        const z = 0.72 + u*0.82, a = ang + (v-0.5)*0.0045;
        return pt(1.365 - 0.080*(z-0.69) - 0.002, a, z);
      });
    }
    linerLines.mesh(exhaust);

    // Fan cowl trailing edge: twelve individually pointed, swept chevrons.
    const chevrons = builder(sleeve);
    chevrons.patch(12, 144, (u, v) => {
      const a = TAU*v, tooth = wave(a, 12);
      const z = 4.04 + u*(0.20 + 0.53*tooth);
      const r = 1.565 - u*(0.055 + 0.085*tooth);
      return pt(r, a, z);
    });
    chevrons.mesh(paint);
    // Visible thin inner edge behind the white serrations.
    const chevronInner = builder(sleeve);
    chevronInner.patch(5, 144, (u, v) => {
      const a = TAU*v, t = wave(a, 12);
      return pt(1.515 - u*(0.045 + 0.085*t), a, 4.02 + u*(0.20 + 0.53*t));
    });
    chevronInner.mesh(exhaust);
    ring(exhaustDark, 3.54, 4.25, z => 1.49 - 0.095*(z-3.54), 8, 72, sleeve);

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
      ring(inletDark, 1.70, 2.35, z => 1.284 + 0.121*(z-1.70)/0.65, 8, 72);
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
        const r = 0.315 + 0.985*s;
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

    // Hot core, annular bypass exit, serrated secondary nozzle and pointed exhaust plug.
    ring(exhaust, 3.40, 5.24, z => {
      const t = (z-3.40)/1.84;
      return 0.91 - 0.15*t + 0.035*Math.sin(Math.PI*t);
    }, 18, 72);
    ring(exhaustDark, 5.12, 5.65, z => 0.705 - 0.06*(z-5.12), 8, 72);
    const coreTeeth = builder();
    coreTeeth.patch(9, 144, (u, v) => {
      const a = TAU*v, tooth = wave(a + Math.PI/12, 12);
      return pt(0.76 - u*(0.035 + 0.080*tooth), a, 5.24 + u*(0.15 + 0.35*tooth));
    });
    coreTeeth.mesh(exhaust);
    const plug = [[4.84,0.565],[5.16,0.570],[5.55,0.515],[5.90,0.395],[6.22,0.235],[6.52,0.008]];
    ring(exhaust, 4.84, 6.52, z => interpolate(plug, z, 1), 24, 72);
    // Narrow heat-darkened seams at the rear core.
    ring(exhaustDark, 5.065, 5.079, z => 0.91 - 0.15*((z-3.40)/1.84) + 0.035*Math.sin(Math.PI*(z-3.40)/1.84) + 0.002, 1, 96);

    // Curved wing-to-engine pylon: its upper rear intersects the wing just aft of
    // the supplied leading edge (z + 5.45, y + 2.0). Both sides are rounded.
    const mount = builder();
    mount.patch(48, 24, (u, v) => {
      const z = 1.25 + 5.93*u, a = v*TAU;
      const lo = interpolate(pylon,z,1), hi = interpolate(pylon,z,2), w = interpolate(pylon,z,3);
      return [X + w*Math.cos(a), Y + (lo+hi)/2 + (hi-lo)*0.5*Math.sin(a), Z + z];
    });
    mount.mesh(pylonMat);
    // A restrained joint line along either flank of the pylon.
    const pylonLines = builder();
    for (const sign of [-1, 1]) pylonLines.patch(36, 1, (u, v) => {
      const z = 2.45 + 4.15*u, lo = interpolate(pylon,z,1), hi = interpolate(pylon,z,2);
      const a = (sign > 0 ? 0 : Math.PI) + (v-0.5)*0.022;
      return [X + (interpolate(pylon,z,3)+0.003)*Math.cos(a), Y + (lo+hi)/2 + (hi-lo)*0.5*Math.sin(a), Z+z];
    });
    pylonLines.mesh(seamMat);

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

    // Logos and stencils on the outboard and inboard sides. Orient each for a
    // viewer looking at that side; the patch is wrapped to the local cowl radius.
    for (const s of [side, -side]) {
      const a = s > 0 ? 0 : Math.PI;
      if(K.freighter)decal(geDecal,1.41,a+.08*s,1.66,1.66,s);
      else decal(geDecal, 1.88, a+0.13*s, 0.48, 0.48, s);
      decal(cautionDecal, 0.87, a+0.15*s, 0.66, 0.17, s);
      decal(serviceDecal, 2.82, a-0.34*s, 0.34, 0.16, s, sleeve);
    }
  }

  // Stations taken from the Boeing general-dimensions drawing; engine y values
  // also respect the relative ground clearances in the companion drawing.
  for (const side of [-1, 1]) {
    engine(side*11.93, 2.65, 27.25, side);
    engine(side*21.18, 3.64, 35.86, side);
  }
}
