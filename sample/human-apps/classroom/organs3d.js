/* Classroom rip-off of the hanging male dissection and the cutaway uterus model.
   Own meshes: parametric surfaces + physical materials, not store files. */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;

  const BLUE = 0x176eaa;
  const SEL = 0x6ec8f5;
  const PI = Math.PI;
  const TAU = PI * 2;
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  const cut = new T.Plane(new T.Vector3(0, 0, 1), -0.012);

  function param(fn, nu, nv) {
    nu = nu || 64;
    nv = nv || 40;
    const pos = [];
    const idx = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) pos.push.apply(pos, fn(i / nu, j / nv));
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        const b = a + nu + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function mat(color, extra) {
    extra = extra || {};
    return new T.MeshPhysicalMaterial(Object.assign({
      color: color,
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
      side: T.DoubleSide
    }, extra));
  }

  let renderer;
  let scene;
  let camera;
  let root;
  let host;
  let onPick = null;
  let meshes = [];
  let built = '';
  let lastFocus = '__none__';
  let lastView = '';
  let dragging = null;

  function mesh(geo, id, color, extra, parent) {
    extra = extra || {};
    const m = new T.Mesh(geo, mat(color, extra));
    m.userData.id = id;
    m.userData.base = color;
    m.userData.rough = extra.roughness != null ? extra.roughness : 0.38;
    m.userData.opacity = extra.opacity != null ? extra.opacity : 1;
    (parent || root).add(m);
    meshes.push(m);
    return m;
  }

  function ellipsoid(id, color, pos, sx, sy, sz, extra) {
    const m = mesh(new T.SphereGeometry(1, 48, 32), id, color, extra);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.set(sx, sy, sz);
    return m;
  }

  function path3(pts) {
    return new T.CatmullRomCurve3(pts.map(p => vec(p[0], p[1], p[2])));
  }

  function tube(id, color, pts, radius, segs, extra) {
    return mesh(new T.TubeGeometry(path3(pts), segs || 64, radius, 16, false), id, color, extra);
  }

  function lathe(id, color, profile, segs, extra, phiStart, phiLength) {
    const pts = profile.map(p => new T.Vector2(Math.max(0.0008, p[0]), p[1]));
    const start = phiStart == null ? 0 : phiStart;
    const span = phiLength == null ? TAU : phiLength;
    return mesh(new T.LatheGeometry(pts, segs || 64, start, span), id, color, extra);
  }

  function orient(m, along) {
    const dir = vec(along[0], along[1], along[2]);
    if (dir.lengthSq() < 1e-8) return m;
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), dir.normalize());
    return m;
  }

  function sweep(id, color, pts, radiusFn, nu, nv, extra) {
    const curve = path3(pts);
    const n = nv || 56;
    const frames = curve.computeFrenetFrames(n, false);
    return mesh(param((u, v) => {
      const i = Math.min(n, Math.round(v * n));
      const p = curve.getPoint(v);
      const nr = frames.normals[i] || vec(1, 0, 0);
      const bn = frames.binormals[i] || vec(0, 0, 1);
      const a = u * TAU;
      const r = radiusFn(u, v);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return [
        p.x + r * (ca * nr.x + sa * bn.x),
        p.y + r * (ca * nr.y + sa * bn.y),
        p.z + r * (ca * nr.z + sa * bn.z)
      ];
    }, nu || 48, n), id, color, extra);
  }

  function highlight(focus) {
    meshes.forEach(m => {
      const on = !!(focus && m.userData.id === focus);
      m.material.color.setHex(on ? SEL : m.userData.base);
      m.material.emissive.setHex(on ? BLUE : 0x000000);
      m.material.emissiveIntensity = on ? 0.7 : 0;
      m.material.roughness = on ? 0.22 : m.userData.rough;
      if (m.material.transparent) m.material.opacity = on ? 0.82 : (m.userData.opacity || 0.55);
      m.material.needsUpdate = true;
    });
  }

  function applyView(view) {
    root.position.set(0, 0, 0);
    root.quaternion.identity();
    root.rotation.set(0, 0, 0);
    if (built === 'male') {
      if (view === 'side') {
        root.rotateOnWorldAxis(vec(0, 1, 0), 1.32);
      } else {
        root.rotation.set(0.08, 0.12, 0);
      }
    } else if (built === 'womb') {
      if (view === 'side') root.rotateOnWorldAxis(vec(0, 1, 0), 1.18);
      else root.rotation.set(0.05, 0.02, 0);
    } else if (view === 'side') {
      root.rotateOnWorldAxis(vec(0, 1, 0), PI * 0.48);
    } else {
      root.rotation.set(0.04, 0.08, 0);
    }
  }

  function clear() {
    meshes.forEach(m => {
      m.geometry.dispose();
      m.material.dispose();
    });
    meshes = [];
    while (root.children.length) root.remove(root.children[0]);
    root.position.set(0, 0, 0);
  }

  function frameModel(kind) {
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root);
    const center = box.getCenter(new T.Vector3());
    const size = box.getSize(new T.Vector3());
    if (isFinite(center.x) && isFinite(center.y) && isFinite(center.z)) root.position.sub(center);
    const span = Math.max(size.x, size.y, size.z, 2.4);
    const dist = span * 0.7 / Math.tan((camera.fov * PI / 180) * 0.5);
    camera.position.set(0, 0, Math.min(12, Math.max(6.2, dist)));
    camera.near = 0.12;
    camera.far = 80;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  function clipOn(m) {
    m.material.clippingPlanes = [cut];
    m.material.clipShadows = true;
    m.material.needsUpdate = true;
  }

  function buildMale() {
    // Sculpted anatomical 3D male reproductive & urogenital model (organic lathe & curved surfaces)
    const tissue = { roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.35 };
    const gland = { roughness: 0.38, clearcoat: 0.24, clearcoatRoughness: 0.32 };
    const prostatePos = [0, 0.38, 0.04];

    // 1. Sculpted pear-shaped muscular urinary bladder (lathe profile, not a primitive sphere)
    const bladder = lathe('bladder', 0xebd19c, [
      [0.08, 0.00],
      [0.24, 0.08],
      [0.44, 0.24],
      [0.54, 0.44],
      [0.52, 0.64],
      [0.38, 0.78],
      [0.16, 0.85],
      [0.01, 0.87]
    ], 56, { roughness: 0.36, clearcoat: 0.22 });
    bladder.position.set(0, 0.62, 0.04);
    bladder.scale.set(1.0, 1.0, 0.76);

    // Paired ureters sweeping cleanly down into posterior bladder
    [-1, 1].forEach(sign => {
      tube('bladder', 0xe2c48a, [
        [sign * 0.44, 1.82, -0.22],
        [sign * 0.38, 1.44, -0.18],
        [sign * 0.28, 1.06, -0.10],
        [sign * 0.18, 0.78, -0.04]
      ], 0.028, 28, { roughness: 0.42 });
    });

    // 2. Organic coiled/lobulated seminal vesicles (tapered curved glandular sacs)
    [-1, 1].forEach(sign => {
      mesh(param((u, v) => {
        const a = u * TAU;
        const t = v;
        const cx = sign * (0.14 + 0.34 * t + 0.04 * Math.sin(t * PI * 3));
        const cy = 0.50 + 0.34 * t;
        const cz = -0.14 - 0.10 * t;
        const bulge = 1 + 0.22 * Math.sin(t * PI * 5);
        const r = (0.04 + 0.065 * Math.sin(t * PI)) * bulge;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a) * 0.85, cz + r * Math.sin(a) * 0.7];
      }, 28, 36), 'vesicle', 0xe2bc58, gland);
    });

    // 3. Sculpted chestnut-shaped prostate gland hugging bladder neck
    const prost = lathe('prostate', 0xa84f56, [
      [0.06, 0.00],
      [0.20, 0.06],
      [0.31, 0.18],
      [0.34, 0.32],
      [0.28, 0.44],
      [0.14, 0.48],
      [0.02, 0.49]
    ], 48, gland);
    prost.position.set(0, 0.16, 0.04);
    prost.scale.set(1.06, 1.0, 0.84);

    // 4. Paired Cowper's (bulbourethral) glands flanking membranous urethra
    [-1, 1].forEach(sign => {
      ellipsoid('cowper', 0xe6b550, [sign * 0.085, 0.08, 0.10], 0.052, 0.048, 0.048, gland);
    });

    // 5. Sculpted penis: twin erectile tissue (corpora cavernosa) + contoured glans with coronal ridge
    [-1, 1].forEach(sign => {
      mesh(param((u, v) => {
        const a = u * TAU;
        const t = v;
        const y = 0.06 - t * 1.02;
        const arch = Math.sin(t * PI) * 0.04;
        const merge = 1 - 0.32 * t;
        const r = 0.125 * (1 - 0.08 * t);
        return [sign * 0.105 * merge + r * Math.cos(a), y, 0.16 + arch + r * Math.sin(a)];
      }, 40, 40), 'erectile', 0xd6747a, tissue);
    });

    // Contoured glans penis with natural coronal ridge
    const glans = lathe('penis', 0xc96470, [
      [0.02, 0.00],
      [0.24, 0.03],
      [0.27, 0.08],
      [0.25, 0.18],
      [0.19, 0.29],
      [0.10, 0.38],
      [0.02, 0.42]
    ], 56, { roughness: 0.34, clearcoat: 0.28 });
    glans.position.set(0, -0.96, 0.16);
    orient(glans, [0, -1, 0]);

    // Continuous anatomical urethra from bladder neck through prostate to glans tip
    tube('urethra', 0xd85258, [
      [0, 0.72, 0.06],
      prostatePos,
      [0, 0.08, 0.14],
      [0, -0.46, 0.25],
      [0, -1.14, 0.23],
      [0, -1.36, 0.16]
    ], 0.032, 60, { roughness: 0.38, clearcoat: 0.18 });

    // 6. Translucent anatomical scrotal sacs cradling each testis cleanly on either side of the penis
    [-1, 1].forEach(sign => {
      mesh(param((u, v) => {
        const a = u * TAU;
        const t = v;
        const y = -0.38 - t * 0.94;
        const bulge = Math.sin(Math.min(1, t * 1.1) * PI);
        const r = 0.14 + 0.22 * bulge;
        const cx = sign * (0.56 + 0.04 * t);
        return [cx + r * Math.cos(a) * 0.92, y, -0.06 + r * Math.sin(a) * 0.78];
      }, 40, 32), 'scrotum', 0xf0d2c2, { roughness: 0.62, transparent: true, opacity: 0.24, depthWrite: false });
    });

    // 7. Paired oval testes clearly separated on either side (left slightly lower)
    ellipsoid('testis', 0xeb9e78, [-0.56, -0.88, -0.06], 0.20, 0.29, 0.17, tissue);
    ellipsoid('testis', 0xeb9e78, [0.56, -0.82, -0.06], 0.20, 0.29, 0.17, tissue);

    // 8. Tapered comma-shaped epididymides (wider head at top, narrowing to tail)
    [-1, 1].forEach(sign => {
      const yOff = sign === -1 ? -0.06 : 0;
      mesh(param((u, v) => {
        const a = u * TAU;
        const t = v;
        const ang = -0.3 + t * 2.55;
        const cx = sign * (0.56 + 0.21 * Math.sin(ang));
        const cy = -0.82 + yOff + 0.30 * Math.cos(ang);
        const cz = -0.07 - 0.05 * Math.sin(t * PI);
        const r = 0.072 * (1 - 0.52 * t);
        return [cx + r * Math.cos(a), cy + r * Math.sin(a), cz + r * Math.sin(a) * 0.8];
      }, 24, 36), 'epididymis', 0xe0b082, { roughness: 0.44, clearcoat: 0.14 });
    });

    // 9. Smooth anatomical vas deferens (sperm ducts) arching naturally over bladder into prostate
    [-1, 1].forEach(sign => {
      const yOff = sign === -1 ? -0.06 : 0;
      tube('duct', 0xc9a352, [
        [sign * 0.68, -1.04 + yOff, -0.08],
        [sign * 0.78, -0.44, -0.02],
        [sign * 0.80, 0.28, 0.04],
        [sign * 0.72, 0.96, 0.06],
        [sign * 0.52, 1.38, -0.02],
        [sign * 0.30, 1.30, -0.14],
        [sign * 0.22, 0.88, -0.16],
        [sign * 0.14, 0.54, -0.10],
        prostatePos
      ], 0.032, 72, { roughness: 0.42, clearcoat: 0.16 });
    });
  }

  function buildFemale() {
    const glossy = { roughness: 0.24, clearcoat: 0.68, clearcoatRoughness: 0.2 };
    const gap = 1.15;
    const cut0 = PI / 2 + gap / 2;
    const cutSpan = TAU - gap;

    lathe('uterus', 0xe24a63, [
      [0.02, 2.12],
      [0.42, 2.04],
      [0.92, 1.82],
      [1.12, 1.46],
      [1.02, 1.08],
      [0.62, 0.68],
      [0.34, 0.34],
      [0.22, 0.12],
      [0.18, 0]
    ], 80, glossy, cut0, cutSpan);

    lathe('lining', 0xf4b6c4, [
      [0.01, 1.78],
      [0.32, 1.7],
      [0.58, 1.42],
      [0.5, 1.02],
      [0.24, 0.55],
      [0.1, 0.22],
      [0.04, 0.08]
    ], 64, { roughness: 0.42, clearcoat: 0.18 }, cut0, cutSpan);

    lathe('cervix', 0xd63d58, [
      [0.22, 0.14],
      [0.16, 0.02],
      [0.14, -0.1],
      [0.22, -0.2]
    ], 48, glossy, cut0, cutSpan);

    function canal(id, color, r0, r1, extra) {
      return mesh(param((u, v) => {
        const a = cut0 + u * cutSpan;
        const t = v;
        const rugae = 1 + 0.1 * Math.sin(t * 18 * PI);
        const r = (r0 + (r1 - r0) * t) * rugae;
        const y = -0.16 - t * 1.85;
        return [r * Math.cos(a), y, r * 0.72 * Math.sin(a)];
      }, 56, 52), id, color, extra);
    }
    canal('vagina', 0xe45d74, 0.28, 0.2, Object.assign({ roughness: 0.38 }, glossy));
    canal('vagina', 0xf7c4d0, 0.12, 0.08, { roughness: 0.55, clearcoat: 0.08 });

    ellipsoid('bladder', 0xc5d8ec, [0, 0.55, 0.55], 0.48, 0.32, 0.26, { roughness: 0.36, clearcoat: 0.2 });

    function wing(sign) {
      const horn = [sign * 0.95, 1.52, -0.04];
      const up = [sign * 1.42, 1.82, 0.02];
      const loop = [sign * 1.78, 1.42, 0.04];
      const amp = [sign * 1.62, 1.08, 0.06];
      const ovary = [sign * 1.48, 0.95, 0.08];
      sweep('oviduct', 0xe24a63, [horn, up, loop, amp], function (u, t) {
        return 0.07 + 0.04 * t;
      }, 36, 56, glossy);
      ellipsoid('ovary', 0xe6c43a, ovary, 0.24, 0.18, 0.16, { roughness: 0.55, clearcoat: 0.12 });
      ellipsoid('ovary', 0xd4b02e, [ovary[0] + sign * 0.09, ovary[1] + 0.07, ovary[2] + 0.07], 0.1, 0.08, 0.08, { roughness: 0.55 });
      ellipsoid('ovary', 0xd4b02e, [ovary[0] - sign * 0.06, ovary[1] - 0.06, ovary[2] - 0.05], 0.09, 0.07, 0.07, { roughness: 0.55 });
      ellipsoid('ovary', 0xc9a428, [ovary[0] + sign * 0.02, ovary[1] + 0.02, ovary[2] + 0.1], 0.07, 0.06, 0.06, { roughness: 0.55 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        tube('funnel', 0xe45d74, [
          amp,
          [
            ovary[0] + Math.cos(a) * 0.2,
            ovary[1] + Math.sin(a) * 0.14 - 0.02,
            ovary[2] + Math.sin(a * 2) * 0.07
          ]
        ], 0.016, 8, glossy);
      }
    }
    wing(-1);
    wing(1);
  }

  function buildWomb() {
    const glossy = { roughness: 0.3, clearcoat: 0.52, clearcoatRoughness: 0.24 };
    const cut0 = PI / 2;
    const cutSpan = PI;

    lathe('uterus', 0xf09aa8, [
      [0.04, 2.08],
      [0.58, 2.0],
      [1.16, 1.76],
      [1.3, 1.34],
      [1.2, 0.92],
      [0.86, 0.52],
      [0.44, 0.22],
      [0.28, 0.04],
      [0.24, -0.08]
    ], 88, glossy, cut0, cutSpan);

    const liningProf = [
      [0.02, 1.78],
      [0.42, 1.7],
      [0.78, 1.42],
      [0.86, 1.08],
      [0.7, 0.7],
      [0.38, 0.36],
      [0.16, 0.12],
      [0.08, 0]
    ];
    const lining = lathe('uterus', 0xf6e2c8, liningProf, 72, { roughness: 0.5, clearcoat: 0.12 }, cut0, cutSpan);
    lining.userData.id = '__cavity';
    function rAt(y) {
      if (y >= liningProf[0][1]) return liningProf[0][0];
      for (let i = 1; i < liningProf.length; i++) {
        const y0 = liningProf[i - 1][1], y1 = liningProf[i][1];
        if (y <= y0 && y >= y1) {
          const u = (y - y0) / ((y1 - y0) || 1);
          return liningProf[i - 1][0] + u * (liningProf[i][0] - liningProf[i - 1][0]);
        }
      }
      return liningProf[liningProf.length - 1][0];
    }

    function canal(id, color, r0, r1, extra) {
      return mesh(param((u, v) => {
        const a = cut0 + u * cutSpan;
        const t = v;
        const rugae = 1 + 0.08 * Math.sin(t * 16 * PI);
        const r = (r0 + (r1 - r0) * t) * rugae;
        const y = -0.1 - t * 1.55;
        return [r * Math.cos(a), y, r * 0.7 * Math.sin(a)];
      }, 52, 44), id, color, extra);
    }
    canal('vagina', 0xe87286, 0.3, 0.22, glossy);
    canal('vagina', 0xf8d4dc, 0.12, 0.09, { roughness: 0.55, clearcoat: 0.08 });

    const pad = { roughness: 0.48, clearcoat: 0.12 };
    mesh(param((u, v) => {
      const y = 1.48 - v * 1.02;
      const rWall = Math.max(0.12, rAt(y) - 0.02);
      const phi = (3 * PI / 2) - 0.1 - u * 0.62;
      const bulge = 0.05 * Math.sin(Math.min(1, v * 1.02) * PI) * (0.35 + 0.65 * Math.sin(u * PI));
      const r = rWall - bulge;
      return [r * Math.sin(phi), y, r * Math.cos(phi)];
    }, 28, 40), 'placenta', 0xd4a0b4, pad);
    for (let i = 0; i < 8; i++) {
      const v = (i + 0.55) / 8;
      const y = 1.48 - v * 1.02;
      const phi = (3 * PI / 2) - 0.28;
      const r0 = Math.max(0.14, rAt(y) - 0.06);
      const r1 = r0 - 0.14;
      tube('placenta', 0xc8889c, [
        [r0 * Math.sin(phi), y, r0 * Math.cos(phi)],
        [r1 * Math.sin(phi), y + 0.015 * ((i % 2) ? 1 : -1), r1 * Math.cos(phi)]
      ], 0.02, 6, pad);
    }

    ellipsoid('amnion', 0x9ecce8, [0.12, 1.08, -0.08], 0.56, 0.72, 0.4, {
      roughness: 0.18, clearcoat: 0.4, transparent: true, opacity: 0.38, depthWrite: false
    });
    ellipsoid('fluid', 0xc5e6f6, [0.12, 1.08, -0.08], 0.48, 0.62, 0.32, {
      roughness: 0.22, clearcoat: 0.2, transparent: true, opacity: 0.5, depthWrite: false
    });

    const ex = 0.14, ey = 1.1, ez = -0.04;
    ellipsoid('embryo', 0xf3c6b4, [ex - 0.02, ey + 0.2, ez], 0.17, 0.2, 0.15, { roughness: 0.5, clearcoat: 0.08 });
    ellipsoid('embryo', 0xebb09c, [ex + 0.05, ey - 0.04, ez], 0.14, 0.22, 0.12, { roughness: 0.52, clearcoat: 0.06 });
    tube('embryo', 0xf0c0ae, [
      [ex - 0.04, ey + 0.06, ez],
      [ex - 0.18, ey - 0.04, ez],
      [ex - 0.08, ey - 0.12, ez]
    ], 0.032, 10, { roughness: 0.5 });
    tube('embryo', 0xf0c0ae, [
      [ex + 0.02, ey - 0.16, ez],
      [ex - 0.1, ey - 0.3, ez],
      [ex - 0.02, ey - 0.34, ez]
    ], 0.036, 10, { roughness: 0.5 });
    tube('embryo', 0xf0c0ae, [
      [ex + 0.08, ey - 0.14, ez],
      [ex + 0.04, ey - 0.32, ez]
    ], 0.034, 8, { roughness: 0.5 });

    tube('cord', 0xe07a90, [
      [ex - 0.1, ey - 0.06, ez],
      [-0.08, 0.98, -0.04],
      [-0.4, 0.94, -0.06],
      [-0.66, 1.02, -0.1]
    ], 0.048, 28, { roughness: 0.42, clearcoat: 0.12 });
  }

  function pick(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new T.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new T.Raycaster();
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(meshes.filter(m => m.userData.id && m.userData.id.charAt(0) !== '_'), false);
    if (!hits.length) return null;
    const prefer = ['embryo', 'cord', 'placenta', 'amnion', 'fluid', 'cowper', 'epididymis', 'vesicle', 'urethra', 'erectile', 'testis', 'funnel', 'lining', 'cervix', 'prostate', 'ovary', 'vagina'];
    const close = hits.filter(h => h.distance - hits[0].distance < 0.22);
    close.sort((a, b) => {
      const pa = prefer.indexOf(a.object.userData.id);
      const pb = prefer.indexOf(b.object.userData.id);
      return (pa < 0 ? 30 : pa) - (pb < 0 ? 30 : pb);
    });
    return close[0].object.userData.id;
  }

  function render() {
    if (!renderer || !host.clientWidth) return;
    renderer.render(scene, camera);
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }

  function init(el, pickFn) {
    host = el;
    onPick = pickFn;
    scene = new T.Scene();
    scene.background = new T.Color(0xf3f5ef);
    camera = new T.PerspectiveCamera(36, 1, 0.1, 80);
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (err) {
      host.textContent = '3D is not available in this browser.';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.localClippingEnabled = true;
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';
    renderer.domElement.setAttribute('aria-label', '3D reproductive system. Drag to turn, click a part.');
    host.innerHTML = '';
    host.appendChild(renderer.domElement);
    scene.add(new T.HemisphereLight(0xffffff, 0xb6a095, 0.62));
    [[0xfff0df, 1.15, [-5, 7, 8]], [0xffffff, 0.4, [5, 3, 5]], [0xcde4ed, 0.6, [1, 4, -6]]].forEach(row => {
      const light = new T.DirectionalLight(row[0], row[1]);
      light.position.set(row[2][0], row[2][1], row[2][2]);
      scene.add(light);
    });
    root = new T.Group();
    scene.add(root);

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', e => {
      dragging = { x: e.clientX, y: e.clientY, rx: root.rotation.x, ry: root.rotation.y, moved: false };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - dragging.x;
      const dy = e.clientY - dragging.y;
      if (Math.hypot(dx, dy) > 5) dragging.moved = true;
      if (dragging.moved) {
        root.rotation.y = dragging.ry + dx * 0.008;
        root.rotation.x = Math.max(-1, Math.min(1, dragging.rx + dy * 0.008));
        render();
      }
    });
    canvas.addEventListener('pointerup', e => {
      canvas.style.cursor = 'grab';
      if (dragging && !dragging.moved && onPick) {
        const id = pick(e.clientX, e.clientY);
        if (id) onPick(id);
      }
      dragging = null;
    });
    canvas.addEventListener('pointercancel', () => { dragging = null; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      camera.position.z = Math.max(4, Math.min(16, camera.position.z + e.deltaY * 0.01));
      render();
    }, { passive: false });

    new ResizeObserver(resize).observe(host);
    resize();
    requestAnimationFrame(function () { resize(); render(); });
  }

  function show(sex, focus, view) {
    if (!renderer) return false;
    if (built !== sex) {
      clear();
      if (sex === 'female') buildFemale();
      else if (sex === 'womb') buildWomb();
      else buildMale();
      built = sex;
      lastFocus = '__none__';
      lastView = '';
    }
    if (focus !== lastFocus) {
      highlight(focus);
      lastFocus = focus;
    }
    if (view !== lastView) {
      applyView(view);
      lastView = view;
      frameModel(sex);
    }
    requestAnimationFrame(function () { resize(); render(); });
    resize();
    render();
    return true;
  }

  function hide() {
    built = '';
    lastFocus = '__none__';
    lastView = '';
  }

  window.HumanOrgans3D = { init: init, show: show, hide: hide, resize: resize };
})();
