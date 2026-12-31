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
    const matte = { roughness: 0.58, clearcoat: 0.08, clearcoatRoughness: 0.6 };
    const gland = { roughness: 0.52, clearcoat: 0.1 };
    const prostate = [0, 0.42, 0.04];

    ellipsoid('bladder', 0xefe4a4, [0, 1.12, 0.06], 0.62, 0.4, 0.36, { roughness: 0.45, clearcoat: 0.1 });
    ellipsoid('vesicle', 0xe2c04a, [-0.28, 0.62, -0.12], 0.16, 0.12, 0.1, gland);
    ellipsoid('vesicle', 0xe2c04a, [0.28, 0.62, -0.12], 0.16, 0.12, 0.1, gland);
    ellipsoid('prostate', 0x6a221c, prostate, 0.32, 0.26, 0.28, gland);
    ellipsoid('cowper', 0xe8c44a, [-0.07, 0.12, 0.16], 0.055, 0.045, 0.05, gland);
    ellipsoid('cowper', 0xe8c44a, [0.07, 0.12, 0.16], 0.055, 0.045, 0.05, gland);

    function column(sign) {
      mesh(param((u, v) => {
        const a = u * TAU;
        const t = v;
        const y = 0.08 - t * 1.08;
        const merge = 1 - 0.4 * t;
        const r = 0.15 * (1 - 0.06 * t);
        return [sign * 0.13 * merge + r * Math.cos(a), y, 0.14 + r * Math.sin(a)];
      }, 40, 40), 'penis', 0xe07070, matte);
    }
    column(-1);
    column(1);

    const glans = lathe('penis', 0xe88878, [
      [0.02, 0],
      [0.2, 0.03],
      [0.28, 0.1],
      [0.3, 0.2],
      [0.22, 0.32],
      [0.1, 0.4],
      [0.02, 0.44]
    ], 48, { roughness: 0.42, clearcoat: 0.18 });
    glans.position.set(0, -1.02, 0.14);
    orient(glans, [0, -1, 0]);

    const cover = lathe('penis', 0xf0cbb8, [
      [0.3, 0],
      [0.32, 0.1],
      [0.31, 0.26],
      [0.26, 0.4],
      [0.14, 0.5],
      [0.08, 0.54],
      [0.16, 0.48],
      [0.24, 0.34],
      [0.22, 0.12],
      [0.2, 0.02]
    ], 56, { roughness: 0.55, clearcoat: 0.08 });
    cover.position.set(0, -0.92, 0.14);
    orient(cover, [0, -1, 0]);

    tube('urethra', 0xc45c58, [
      [0, 1.0, 0.08],
      [0, 0.7, 0.06],
      prostate,
      [0, 0.12, 0.14],
      [0, -0.5, 0.16],
      [0, -1.22, 0.16],
      [0, -1.32, 0.16]
    ], 0.028, 56, { roughness: 0.55 });

    function sac(sign) {
      mesh(param((u, v) => {
        const a = u * TAU;
        const t = v;
        const y = -0.28 - t * 1.12;
        const flare = Math.sin(Math.min(1, t * 1.15) * PI);
        const r = 0.18 + 0.3 * flare;
        const x = sign * (0.78 + 0.06 * t);
        return [x + r * Math.cos(a) * 0.82, y, r * Math.sin(a) * 0.62];
      }, 48, 36), 'scrotum', 0xf2d4c4, { roughness: 0.7, clearcoat: 0.04 });
    }
    sac(-1);
    sac(1);

    ellipsoid('testis', 0xf0a070, [-0.78, -0.82, 0.02], 0.28, 0.36, 0.22, { roughness: 0.55 });
    ellipsoid('testis', 0xf0a070, [0.78, -0.82, 0.02], 0.28, 0.36, 0.22, { roughness: 0.55 });

    tube('epididymis', 0xe8b48a, [
      [-0.95, -0.52, 0.06],
      [-1.05, -0.78, 0.08],
      [-0.95, -1.08, 0.04],
      [-0.7, -1.12, 0]
    ], 0.065, 28, { roughness: 0.5 });
    tube('epididymis', 0xe8b48a, [
      [0.95, -0.52, 0.06],
      [1.05, -0.78, 0.08],
      [0.95, -1.08, 0.04],
      [0.7, -1.12, 0]
    ], 0.065, 28, { roughness: 0.5 });

    function vas(sign) {
      tube('duct', 0xc4a056, [
        [sign * 0.92, -0.5, 0.06],
        [sign * 0.98, 0.15, 0.04],
        [sign * 1.12, 0.85, 0.02],
        [sign * 0.72, 1.52, 0.02],
        [sign * 0.28, 1.95, 0],
        [sign * 0.55, 1.42, -0.04],
        [sign * 0.38, 0.85, -0.1],
        [sign * 0.26, 0.58, -0.1],
        prostate
      ], 0.038, 80, { roughness: 0.48 });
    }
    vas(-1);
    vas(1);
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
    const prefer = ['embryo', 'cord', 'placenta', 'amnion', 'fluid', 'cowper', 'epididymis', 'vesicle', 'urethra', 'testis', 'funnel', 'lining', 'cervix', 'prostate', 'ovary', 'vagina'];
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

  const jsonCache = {};
  let loadSeq = 0;
  let lastAnimT = 0;

  function applyAnim(sex, animT) {
    if (typeof animT !== 'number' || !root) return;
    const t = Math.max(0, Math.min(1, animT));
    if (sex === 'ovulation') {
      root.traverse(obj => {
        if (!obj.isMesh || !obj.userData) return;
        const pid = obj.userData.part;
        if (pid === 'follicle_small') {
          obj.visible = t < 0.45;
          const sc = 0.6 + Math.min(1, t / 0.35) * 0.6;
          obj.scale.set(sc, sc, sc);
        } else if (pid === 'follicle_mature') {
          obj.visible = t >= 0.22 && t < 0.58;
          const uM = Math.max(0, Math.min(1, (t - 0.22) / 0.34));
          const sc = 0.65 + uM * 0.65;
          obj.scale.set(sc, sc, sc);
          obj.position.set(uM * 0.08, uM * 0.08, uM * 0.02);
        } else if (pid === 'funnel') {
          const wave = (t >= 0.38 && t <= 0.72) ? Math.sin(t * 28) * 0.05 : 0;
          obj.rotation.z = wave;
        } else if (pid === 'ovum') {
          obj.visible = t >= 0.50;
          const u = Math.max(0, Math.min(1, (t - 0.50) / 0.50));
          // Follow exact open cutaway oviduct centerline: ovary -> funnel -> arch -> tube toward uterus
          const pts = [
            [0.14, 0.14, 0.18], [0.24, 0.38, 0.16], [0.18, 0.64, 0.14],
            [-0.08, 0.44, 0.12], [-0.44, 0.14, 0.12], [-0.86, 0.00, 0.14]
          ];
          const seg = u * (pts.length - 1);
          const idx = Math.min(pts.length - 2, Math.floor(seg));
          const lf = seg - idx;
          const ox = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * lf;
          const oy = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * lf;
          const oz = pts[idx][2] + (pts[idx + 1][2] - pts[idx][2]) * lf;
          obj.position.set(ox, oy, oz);
        } else if (pid === 'luteum') {
          obj.visible = t >= 0.58;
          const grow = Math.min(1, (t - 0.58) / 0.22);
          const shrink = t > 0.88 ? (t - 0.88) / 0.12 * 0.35 : 0;
          const sc = 0.45 + grow * 0.70 - shrink;
          obj.scale.set(sc, sc, sc);
        }
      });
    } else if (sex === 'fert') {
      root.traverse(obj => {
        if (!obj.isMesh || !obj.userData) return;
        const pid = obj.userData.part;
        if (pid === 'sperm_lead') {
          // Stage 1: swim to jelly coat (0..0.50); Stage 2: acrosome enzyme digestion (0.50..0.64);
          // Stage 3: penetrate ovum (0.64..0.82); Stage 4: fuse with ovum nucleus (0.82..1.0)
          let sx = -1.12;
          if (t < 0.50) {
            sx = -1.12 + (t / 0.50) * 1.18;
          } else if (t < 0.64) {
            sx = 0.06 + ((t - 0.50) / 0.14) * 0.08;
          } else {
            sx = 0.14 + Math.min(1, (t - 0.64) / 0.22) * 0.28;
          }
          obj.position.set(sx, Math.sin(t * 28) * (t < 0.64 ? 0.035 : 0.008), 0.26);
          obj.rotation.z = t < 0.64 ? Math.sin(t * 28) * 0.14 : 0;
          obj.visible = t < 0.88;
        } else if (pid === 'sperm_other') {
          // Swim up to jelly coat, then bounce/recoil when fertilisation membrane hardens at t >= 0.65!
          const u = Math.min(1, t / 0.60);
          const recoil = t >= 0.65 ? Math.min(1, (t - 0.65) / 0.20) * 0.22 : 0;
          obj.position.set(-0.92 + u * 0.90 - recoil, Math.cos(t * 22) * 0.03, 0);
        } else if (pid === 'jelly' && obj.material) {
          obj.material.opacity = t >= 0.65 ? 0.62 : 0.28;
          if (obj.material.emissive) obj.material.emissive.setHex(t >= 0.65 ? 0x1d4ed8 : 0x000000);
          obj.material.emissiveIntensity = t >= 0.65 ? 0.35 : 0;
        } else if (pid === 'nucleus') {
          // Diploid zygote nucleus swells & glows warm gold upon fusion (t >= 0.82)
          const fu = t >= 0.82 ? Math.min(1, (t - 0.82) / 0.15) : 0;
          const sc = 1.0 + fu * 0.38;
          obj.scale.set(sc, sc, sc);
        }
      });
    } else if (sex === 'implant') {
      root.traverse(obj => {
        if (!obj.isMesh || !obj.userData) return;
        if (obj.userData.part === 'embryo_ball') {
          if (t < 0.45) {
            const u = t / 0.45;
            obj.position.set(-1.20 + u * 0.96, 0.72 - u * 0.24, 0.06);
            const sc = 0.65 + u * 0.35;
            obj.scale.set(sc, sc, sc);
          } else {
            const u = (t - 0.45) / 0.55;
            obj.position.set(-0.24 + u * 0.72, 0.48 - u * 0.36, 0.06 - u * 0.14);
            obj.scale.set(1.05, 1.05, 1.05);
          }
        }
      });
    } else if (sex === 'birth') {
      root.traverse(obj => {
        if (!obj.isMesh || !obj.userData) return;
        const pid = obj.userData.part;
        if (pid === 'foetus_birth') {
          const u = Math.max(0, Math.min(1, (t - 0.22) / 0.58));
          obj.position.set(0, -u * 1.45, 0);
        } else if (pid === 'placenta_birth') {
          const u = Math.max(0, Math.min(1, (t - 0.76) / 0.24));
          obj.position.set(-u * 0.45, -u * 1.20, 0);
        }
      });
    } else if (sex === 'exchange') {
      const rows = [0.50, 0.00, -0.50];
      root.traverse(obj => {
        if (!obj.isMesh || !obj.userData) return;
        const pid = obj.userData.part || '';
        if (pid.startsWith('ex_o2_')) {
          const i = parseInt(pid.slice(6), 10) || 0;
          const u = (t + i / 6) % 1;
          const vy = rows[i % 3];
          const x = 0.82 - u * 2.22;
          const y = u < 0.65 ? vy + 0.06 * Math.sin(u * Math.PI * 2) : vy * (1 - (u - 0.65) / 0.35);
          obj.position.set(x, y, 0.24);
          obj.scale.set(1.6, 1.6, 1.6);
        } else if (pid.startsWith('ex_co2_')) {
          const i = parseInt(pid.slice(7), 10) || 0;
          const u = (t + i / 6 + 0.5) % 1;
          const vy = rows[i % 3];
          const x = -1.40 + u * 2.22;
          const y = u < 0.35 ? vy * (u / 0.35) : vy - 0.06 * Math.sin(u * Math.PI * 2);
          obj.position.set(x, y, 0.22);
          obj.scale.set(1.6, 1.6, 1.6);
        }
      });
    }
  }

  function loadBlenderJson(sex, seq) {
    const url = '../structure/' + sex + '_3d.json?v=' + Date.now();
    const applyData = (data) => {
      if (seq !== loadSeq || built !== sex) return;
      clear();
      (data.parts || []).forEach(p => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3));
        if (p.norm && p.norm.length === p.pos.length) {
          g.setAttribute('normal', new T.Float32BufferAttribute(p.norm, 3));
        } else {
          g.computeVertexNormals();
        }
        const hasCol = p.col && p.col.length === p.pos.length;
        if (hasCol) {
          g.setAttribute('color', new T.Float32BufferAttribute(p.col, 3));
        }
        const op = p.opacity != null ? p.opacity : 1;
        mesh(g, p.id, hasCol ? 0xffffff : p.color, {
          roughness: p.roughness != null ? p.roughness : 0.40,
          opacity: op,
          transparent: op < 0.99,
          depthWrite: op >= 0.99,
          vertexColors: hasCol
        });
      });
      highlight(lastFocus === '__none__' ? null : lastFocus);
      applyAnim(sex, lastAnimT);
      frameModel(sex);
      render();
    };
    if (jsonCache[sex]) {
      applyData(jsonCache[sex]);
      return;
    }
    fetch(url, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => {
      if (!data) return;
      jsonCache[sex] = data;
      applyData(data);
    }).catch(() => { });
  }

  const SKETCHFAB_EMBEDS = {};
  let skfbFrame = null;
  let skfbSex = '';

  function show(sex, focus, view, animT) {
    if (!host) return false;
    if (SKETCHFAB_EMBEDS[sex]) {
      if (renderer && renderer.domElement) renderer.domElement.style.display = 'none';
      if (!skfbFrame) {
        skfbFrame = document.createElement('iframe');
        skfbFrame.allow = 'autoplay; fullscreen; xr-spatial-tracking';
        skfbFrame.allowFullscreen = true;
        skfbFrame.style.cssText = 'width:100%;height:100%;border:0;display:block;border-radius:10px;background:#1e1e1e;';
        host.appendChild(skfbFrame);
      }
      skfbFrame.style.display = 'block';
      if (skfbSex !== sex) {
        skfbFrame.title = sex + ' 3D model';
        skfbFrame.src = SKETCHFAB_EMBEDS[sex];
        skfbSex = sex;
      }
      built = sex;
      return true;
    }
    if (skfbFrame) skfbFrame.style.display = 'none';
    if (renderer && renderer.domElement) renderer.domElement.style.display = 'block';
    if (!renderer) return false;
    if (built !== sex) {
      loadSeq++;
      const seq = loadSeq;
      clear();
      if (sex === 'female') buildFemale();
      else if (sex === 'womb') buildWomb();
      else buildMale();
      built = sex;
      lastFocus = '__none__';
      lastView = '';
      if (['male', 'female', 'womb', 'exchange', 'ovulation', 'fert', 'implant', 'birth'].indexOf(sex) >= 0) loadBlenderJson(sex, seq);
    }
    if (typeof animT === 'number') lastAnimT = animT;
    applyAnim(sex, lastAnimT);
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
