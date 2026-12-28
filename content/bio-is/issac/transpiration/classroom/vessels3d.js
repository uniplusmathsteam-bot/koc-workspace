(function () {
  'use strict';
  let renderer, scene, camera, root, currentKind = null;
  let dragging = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
  let rotY = -0.35, rotX = 0.16;
  let hostEl = null, infoBox = null, selectedPartId = null;
  let highlightedMeshes = [];

  const PART_INFO = {
    xylem_wall: {
      id: 'xylem_wall',
      title: 'Lignified Cell Wall · 木質化細胞壁',
      points: [
        'Thick, waterproof wall reinforced with helical lignin thickenings.',
        'Provides mechanical support to the plant.',
        'Prevents the xylem vessel from collapsing under transpiration pull.'
      ]
    },
    xylem_plate: {
      id: 'xylem_plate',
      title: 'Perforated End Wall · 穿孔端壁',
      points: [
        'Remnants of end walls with large perforations.',
        'Forms a continuous, low-resistance hollow tube.',
        'Allows water and dissolved mineral ions to flow upward smoothly.'
      ]
    },
    xylem_pit: {
      id: 'xylem_pit',
      title: 'Wall Pit · 紋孔',
      points: [
        'Small unlignified openings in the vessel wall.',
        'Allows lateral movement of water between adjacent xylem vessels and surrounding cells.'
      ]
    },
    phloem_tube: {
      id: 'phloem_tube',
      title: 'Sieve Tube Element · 篩管分子',
      points: [
        'Living, elongated tubular cell with a thin cellulose wall.',
        'Lacks a nucleus and most organelles when mature.',
        'Forms a continuous conduit for translocating organic nutrients (mainly sucrose).'
      ]
    },
    phloem_plate: {
      id: 'phloem_plate',
      title: 'Sieve Plate · 篩板',
      points: [
        'Perforated end wall between adjacent sieve tube elements.',
        'Contains sieve pores that allow organic nutrients to pass from cell to cell.'
      ]
    },
    phloem_strand: {
      id: 'phloem_strand',
      title: 'Cytoplasmic Strands · 細胞質絲',
      points: [
        'Thin strands of cytoplasm extending through the sieve pores.',
        'Assists in the transport of dissolved organic substances along the sieve tube.'
      ]
    },
    phloem_companion: {
      id: 'phloem_companion',
      title: 'Companion Cell · 伴細胞',
      points: [
        'Metabolically active living cell closely linked to the sieve tube.',
        'Contains dense cytoplasm and many mitochondria.',
        'Supplies ATP and regulates the loading and unloading of sucrose.'
      ]
    },
    phloem_nucleus: {
      id: 'phloem_nucleus',
      title: 'Companion Cell Nucleus · 伴細胞細胞核',
      points: [
        'Controls the metabolic activities of the companion cell.',
        'Also controls the activities of the adjacent enucleated sieve tube element.'
      ]
    },
    root_hair: {
      id: 'root_hair',
      title: 'Root Hair · 根毛',
      points: [
        'Outgrowth (part of the cell) of some epidermal cells.',
        'Provides a large surface area for absorption of water and minerals from the soil.',
        'Absorption occurs by diffusion, osmosis and active transport.'
      ]
    },
    root_epidermis: {
      id: 'root_epidermis',
      title: 'Epidermis · 表皮',
      points: [
        'Outermost layer of the root.',
        'Not covered by cuticle so that absorption of water and minerals is not blocked.',
        'Made up of a layer of closely-packed thin-walled cells.',
        'Protects the inner tissues from injury and infections.',
        'Some epidermal cells have outgrowths (part of the cell) called root hairs.'
      ]
    },
    root_cortex: {
      id: 'root_cortex',
      title: 'Cortex · 皮層',
      points: [
        'Region beneath the epidermis.',
        'Made up of layers of loosely-packed thin-walled cells.',
        'Stores food (in the form of starch).',
        'Allows the passage of water and minerals across the root.'
      ]
    },
    root_xylem: {
      id: 'root_xylem',
      title: 'Vascular Bundle: Xylem · 維管束：木質部',
      points: [
        'Located in the centre of the root (forms a star/cross shape in transverse section).',
        'Transports water and minerals (both at the same time).'
      ]
    },
    root_phloem: {
      id: 'root_phloem',
      title: 'Vascular Bundle: Phloem · 維管束：韌皮部',
      points: [
        'Located in the centre of the root (between the arms of the xylem).',
        'Transports organic nutrients (mainly in the form of sucrose).'
      ]
    },
    root_cap: {
      id: 'root_cap',
      title: 'Root Cap · 根冠',
      points: [
        'Covers and protects the root tip.',
        'Its cells are constantly worn away when the root grows through the soil.',
        'Replaced by new cells produced in the root tip by mitotic cell division.'
      ]
    }
  };

  function tagMesh(mesh, info) {
    mesh.userData.partInfo = info;
    return mesh;
  }

  // Deterministic pseudo-noise for organic surface displacement
  function noise3(x, y, z) {
    return (
      Math.sin(x * 7.3 + y * 5.1) * 0.45 +
      Math.cos(y * 11.7 - z * 6.4) * 0.35 +
      Math.sin(z * 9.2 + x * 8.6 + y * 3.3) * 0.2
    );
  }

  // Build a thick cutaway hollow cylinder with organic outer bumps and helical inner ridges
  function createCutawayWall(opts) {
    const {
      height,
      innerR,
      outerR,
      startAngle,
      arcAngle,
      radialSegs,
      heightSegs,
      helixFreq,
      helixAmp,
      outerBumpAmp,
      colorFn
    } = opts;

    const positions = [];
    const colors = [];
    const indices = [];

    function pushVert(x, y, z, col) {
      positions.push(x, y, z);
      colors.push(col.r, col.g, col.b);
      return positions.length / 3 - 1;
    }

    const innerGrid = [];
    const outerGrid = [];
    for (let iy = 0; iy <= heightSegs; iy++) {
      const v = iy / heightSegs;
      const y = (v - 0.5) * height;
      const iRow = [];
      const oRow = [];
      for (let ix = 0; ix <= radialSegs; ix++) {
        const u = ix / radialSegs;
        const a = startAngle + u * arcAngle;
        const ca = Math.cos(a);
        const sa = Math.sin(a);

        const helix = helixAmp * (0.5 + 0.5 * Math.sin(a * 2.0 + y * helixFreq));
        const rIn = innerR - helix + noise3(ca, y, sa) * 0.008;

        const pit = Math.sin(a * 6.0 + y * 3.5) * Math.cos(y * 5.2 - a * 2.0);
        const rOut = outerR + outerBumpAmp * noise3(ca * 1.4, y * 1.1, sa * 1.4) + (pit > 0.65 ? -0.025 : 0.012 * pit);

        const cIn = colorFn('inner', u, v, helix / (helixAmp || 1));
        const cOut = colorFn('outer', u, v, pit);

        iRow.push(pushVert(ca * rIn, y, sa * rIn, cIn));
        oRow.push(pushVert(ca * rOut, y, sa * rOut, cOut));
      }
      innerGrid.push(iRow);
      outerGrid.push(oRow);
    }

    for (let iy = 0; iy < heightSegs; iy++) {
      for (let ix = 0; ix < radialSegs; ix++) {
        const o00 = outerGrid[iy][ix];
        const o10 = outerGrid[iy][ix + 1];
        const o01 = outerGrid[iy + 1][ix];
        const o11 = outerGrid[iy + 1][ix + 1];
        indices.push(o00, o10, o11, o00, o11, o01);

        const i00 = innerGrid[iy][ix];
        const i10 = innerGrid[iy][ix + 1];
        const i01 = innerGrid[iy + 1][ix];
        const i11 = innerGrid[iy + 1][ix + 1];
        indices.push(i00, i11, i10, i00, i01, i11);
      }
    }

    for (let iy = 0; iy < heightSegs; iy++) {
      indices.push(
        outerGrid[iy][0], innerGrid[iy][0], innerGrid[iy + 1][0],
        outerGrid[iy][0], innerGrid[iy + 1][0], outerGrid[iy + 1][0]
      );
      const r = radialSegs;
      indices.push(
        outerGrid[iy][r], innerGrid[iy + 1][r], innerGrid[iy][r],
        outerGrid[iy][r], outerGrid[iy + 1][r], innerGrid[iy + 1][r]
      );
    }

    for (let ix = 0; ix < radialSegs; ix++) {
      indices.push(
        outerGrid[0][ix], innerGrid[0][ix + 1], innerGrid[0][ix],
        outerGrid[0][ix], outerGrid[0][ix + 1], innerGrid[0][ix + 1]
      );
      const t = heightSegs;
      indices.push(
        outerGrid[t][ix], innerGrid[t][ix], innerGrid[t][ix + 1],
        outerGrid[t][ix], innerGrid[t][ix + 1], outerGrid[t][ix + 1]
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createPerforatedPlate(radius, thickness, holeRadius, ringCount, startAngle, arcAngle, colorHex) {
    const shape = new THREE.Shape();
    const segs = 32;
    shape.moveTo(Math.cos(startAngle) * radius, Math.sin(startAngle) * radius);
    for (let i = 1; i <= segs; i++) {
      const a = startAngle + (arcAngle * i) / segs;
      shape.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    }
    shape.closePath();

    const holes = [];
    for (let rIdx = 1; rIdx <= ringCount; rIdx++) {
      const rr = (radius * 0.72 * rIdx) / ringCount;
      const count = rIdx === 1 ? 5 : 9;
      for (let k = 0; k < count; k++) {
        const a = startAngle + 0.18 + ((arcAngle - 0.36) * (k + 0.5)) / count;
        const hx = Math.cos(a) * rr;
        const hy = Math.sin(a) * rr;
        const path = new THREE.Path();
        path.absarc(hx, hy, holeRadius, 0, Math.PI * 2, true);
        holes.push(path);
      }
    }
    shape.holes = holes;

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: thickness * 0.18,
      bevelSize: thickness * 0.15,
      bevelSegments: 2,
      curveSegments: 16
    });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, thickness * 0.5, 0);

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    return new THREE.Mesh(geo, mat);
  }

  // Replica of https://skfb.ly/pOzLK (Xylem vessel cutaway with helical thickenings & 3 perforated plates)
  function buildXylemModel() {
    const group = new THREE.Group();
    const height = 2.45;
    const innerR = 0.27;
    const outerR = 0.39;
    const startAngle = -Math.PI * 0.22;
    const arcAngle = Math.PI * 1.44;

    const wallGeo = createCutawayWall({
      height,
      innerR,
      outerR,
      startAngle,
      arcAngle,
      radialSegs: 48,
      heightSegs: 96,
      helixFreq: 16.5,
      helixAmp: 0.032,
      outerBumpAmp: 0.038,
      colorFn: (side, u, v, detail) => {
        const c = new THREE.Color();
        if (side === 'inner') {
          c.setRGB(
            0.46 + 0.24 * detail,
            0.30 + 0.19 * detail,
            0.15 + 0.10 * detail
          );
        } else {
          const mix = u;
          c.setRGB(
            0.66 - 0.05 * mix + 0.04 * detail,
            0.49 - 0.18 * mix + 0.03 * detail,
            0.26 - 0.10 * mix + 0.02 * detail
          );
        }
        return c;
      }
    });

    const wallMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.03,
      side: THREE.DoubleSide
    });
    group.add(tagMesh(new THREE.Mesh(wallGeo, wallMat), PART_INFO.xylem_wall));

    const plateYs = [0.68, -0.05, -0.78];
    plateYs.forEach(py => {
      const plate = createPerforatedPlate(
        innerR + 0.02,
        0.045,
        0.024,
        2,
        startAngle - 0.04,
        arcAngle + 0.08,
        0xd9c29c
      );
      plate.position.y = py;
      group.add(tagMesh(plate, PART_INFO.xylem_plate));
    });

    const pitGeo = new THREE.CylinderGeometry(0.032, 0.024, 0.03, 12);
    for (let i = 0; i < 14; i++) {
      const a = startAngle + 0.18 + ((arcAngle - 0.36) * ((i * 37) % 100)) / 100;
      const py = -0.95 + (i / 13) * 1.9;
      const pitMat = new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.85 });
      const pit = new THREE.Mesh(pitGeo, pitMat);
      pit.position.set(Math.cos(a) * (outerR + 0.005), py, Math.sin(a) * (outerR + 0.005));
      pit.rotation.z = Math.PI / 2;
      pit.rotation.y = -a;
      group.add(tagMesh(pit, PART_INFO.xylem_pit));
    }

    return group;
  }

  // Detailed 3D Phloem model (irregular organic cutaway sieve tube with sieve plates, cytoplasmic strands & companion cells)
  function buildPhloemModel() {
    const group = new THREE.Group();
    const height = 2.45;
    const innerR = 0.25;
    const outerR = 0.35;
    const startAngle = -Math.PI * 0.22;
    const arcAngle = Math.PI * 1.44;
    const plateYs = [0.68, -0.05, -0.78];

    const tubeGeo = createCutawayWall({
      height,
      innerR,
      outerR,
      startAngle,
      arcAngle,
      radialSegs: 48,
      heightSegs: 92,
      helixFreq: 6.5,
      helixAmp: 0.016,
      outerBumpAmp: 0.044,
      colorFn: (side, u, v, detail) => {
        const c = new THREE.Color();
        const wave = Math.sin(v * 14.0 + u * 5.0) * 0.04;
        if (side === 'inner') {
          c.setRGB(0.84 + 0.06 * detail + wave, 0.60 + 0.06 * detail, 0.32 + 0.04 * detail);
        } else {
          c.setRGB(0.80 - 0.08 * u + wave, 0.47 - 0.06 * u + 0.04 * detail, 0.20 + 0.03 * detail);
        }
        return c;
      }
    });
    // Add subtle organic pinching at the sieve-plate joints and slight organic bend
    const tPos = tubeGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const px = tPos.getX(i), py = tPos.getY(i), pz = tPos.getZ(i);
      let pinch = 1.0;
      for (let j = 0; j < plateYs.length; j++) {
        const d = Math.abs(py - plateYs[j]);
        if (d < 0.16) pinch -= 0.09 * Math.cos((d / 0.16) * Math.PI * 0.5);
      }
      const swayX = Math.sin(py * 1.7) * 0.025;
      const swayZ = Math.cos(py * 1.4) * 0.018;
      tPos.setXYZ(i, px * pinch + swayX, py, pz * pinch + swayZ);
    }
    tubeGeo.computeVertexNormals();

    const tubeMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.03,
      side: THREE.DoubleSide
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.position.x = -0.14;
    group.add(tagMesh(tubeMesh, PART_INFO.phloem_tube));

    plateYs.forEach(py => {
      const plate = createPerforatedPlate(
        innerR + 0.015,
        0.052,
        0.027,
        2,
        startAngle - 0.04,
        arcAngle + 0.08,
        0xf0cf95
      );
      plate.position.set(-0.14 + Math.sin(py * 1.7) * 0.025, py, Math.cos(py * 1.4) * 0.018);
      group.add(tagMesh(plate, PART_INFO.phloem_plate));
    });

    const strandOffsets = [
      [-0.22, -0.06],
      [-0.08, -0.09],
      [-0.16, 0.06]
    ];
    strandOffsets.forEach(([sx, sz], idx) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const y = -1.12 + (i / 14) * 2.24;
        pts.push(new THREE.Vector3(
          sx + Math.sin(y * 3.2 + idx) * 0.028 + Math.sin(y * 1.7) * 0.02,
          y,
          sz + Math.cos(y * 2.7 + idx) * 0.026
        ));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 36, 0.015, 8, false);
      const strandMat = new THREE.MeshStandardMaterial({
        color: 0xf6b95b,
        roughness: 0.42,
        transparent: true,
        opacity: 0.78
      });
      group.add(tagMesh(new THREE.Mesh(geo, strandMat), PART_INFO.phloem_strand));
    });

    // Irregular organic companion cells stacked along the right side
    const compYs = [0.76, 0.0, -0.76];
    compYs.forEach((cy, idx) => {
      const cellGeo = new THREE.CylinderGeometry(0.135, 0.145, 0.68, 22, 16);
      const cPos = cellGeo.attributes.position;
      for (let i = 0; i < cPos.count; i++) {
        const x = cPos.getX(i), y = cPos.getY(i), z = cPos.getZ(i);
        const endTaper = 1 - 0.16 * Math.pow(Math.abs(y) / 0.34, 2.2);
        const bump = 1 + 0.12 * noise3(x * 4 + idx, y * 3.5 + cy, z * 4);
        cPos.setXYZ(i, x * endTaper * bump, y, z * endTaper * bump);
      }
      cellGeo.computeVertexNormals();
      const compWallMat = new THREE.MeshStandardMaterial({
        color: 0xd87a38,
        roughness: 0.58,
        transparent: true,
        opacity: 0.80
      });
      const cell = new THREE.Mesh(cellGeo, compWallMat);
      cell.position.set(0.32 + Math.sin(cy * 1.7) * 0.025, cy, -0.04 + Math.cos(cy * 1.4) * 0.018);
      group.add(tagMesh(cell, PART_INFO.phloem_companion));

      const nucGeo = new THREE.SphereGeometry(0.068, 16, 16);
      nucGeo.scale(0.82, 1.48, 0.86);
      const nucMat = new THREE.MeshStandardMaterial({ color: 0x7b3b7e, roughness: 0.38 });
      const nuc = new THREE.Mesh(nucGeo, nucMat);
      nuc.position.set(0.32 + Math.sin(cy * 1.7) * 0.025, cy + (idx - 1) * 0.03, 0.01);
      group.add(tagMesh(nuc, PART_INFO.phloem_nucleus));
    });

    return group;
  }

  function clearHighlight() {
    highlightedMeshes.forEach(({ mesh, origColor, origEmissive, origEmissiveIntensity }) => {
      if (mesh.material) {
        mesh.material.color.copy(origColor);
        mesh.material.emissive.copy(origEmissive);
        mesh.material.emissiveIntensity = origEmissiveIntensity;
        mesh.material.needsUpdate = true;
      }
    });
    highlightedMeshes = [];
    selectedPartId = null;
    if (infoBox) infoBox.hidden = true;
  }

  function renderPartToTextPanel(info) {
    const lessonEl = document.getElementById('lessonText');
    const textPanel = document.getElementById('textPanel');
    if (!lessonEl) return;
    if (!info) return;
    // Open the Text panel automatically if it is currently hidden
    if (textPanel && textPanel.hidden) {
      const btn = document.querySelector('[data-lens="reason"]');
      if (btn) btn.click();
    }
    const items = (info.points || []).map(p => '<li>' + p + '</li>').join('');
    lessonEl.innerHTML = '<h2>' + info.title + '</h2><ul>' + items + '</ul>';
  }

  function selectPart(info) {
    if (!info || !root) { clearHighlight(); return; }
    if (selectedPartId === info.id) { clearHighlight(); return; }
    clearHighlight();
    selectedPartId = info.id;

    root.traverse(obj => {
      if (obj.isMesh && obj.userData.partInfo && obj.userData.partInfo.id === info.id && obj.material) {
        highlightedMeshes.push({
          mesh: obj,
          origColor: obj.material.color.clone(),
          origEmissive: obj.material.emissive.clone(),
          origEmissiveIntensity: obj.material.emissiveIntensity
        });
        obj.material.color.lerp(new THREE.Color(0x2b7fff), 0.55);
        obj.material.emissive.setHex(0x1a66ff);
        obj.material.emissiveIntensity = 0.55;
        obj.material.needsUpdate = true;
      }
    });

    renderPartToTextPanel(info);
  }

  function ensureInfoBox() {
    if (infoBox) infoBox.hidden = true;
  }

  // 3D Dicotyledonous Root cutaway matching Fig 10.7 (longitudinal cutaway + top transverse cross-section)
  function buildRootModel() {
    const group = new THREE.Group();
    const topY = 1.12;
    const botY = -1.18;
    const totalH = topY - botY;
    // Cutaway arc: leaves the front (+Z) sliced open from -35deg to +35deg (in XZ where +Z is angle PI/2)
    // Using angle convention where x = cos(a)*r, z = sin(a)*r: front (+Z) is a = PI/2.
    // Keep back 225 degrees: from a = PI*0.88 around through -PI/2 to PI*0.12 (i.e. start = 0.88*PI, arc = 1.24*PI)
    const startAngle = Math.PI * 0.85;
    const arcAngle = Math.PI * 1.30;

    function rootRadiusAt(t) {
      // t = 0 at top, t = 1 at bottom tip
      if (t < 0.72) return 0.56 * (1 - 0.16 * (t / 0.72));
      const u = (t - 0.72) / 0.28;
      return 0.56 * 0.84 * Math.sqrt(Math.max(0.002, 1 - u * u));
    }

    function buildTaperingCutawayShell(rScaleIn, rScaleOut, tStart, tEnd, colorHex, roughness) {
      const segsR = 40;
      const segsY = 48;
      const pos = [];
      const idx = [];
      const inGrid = [];
      const outGrid = [];
      const push = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; };

      for (let iy = 0; iy <= segsY; iy++) {
        const f = iy / segsY;
        const t = tStart + f * (tEnd - tStart);
        const y = topY - t * totalH;
        const rBase = rootRadiusAt(t);
        const rIn = rBase * rScaleIn;
        const rOut = rBase * rScaleOut;
        const iRow = [];
        const oRow = [];
        for (let ix = 0; ix <= segsR; ix++) {
          const a = startAngle + (ix / segsR) * arcAngle;
          const ca = Math.cos(a), sa = Math.sin(a);
          iRow.push(push(ca * rIn, y, sa * rIn));
          oRow.push(push(ca * rOut, y, sa * rOut));
        }
        inGrid.push(iRow);
        outGrid.push(oRow);
      }

      for (let iy = 0; iy < segsY; iy++) {
        for (let ix = 0; ix < segsR; ix++) {
          idx.push(outGrid[iy][ix], outGrid[iy + 1][ix], outGrid[iy + 1][ix + 1]);
          idx.push(outGrid[iy][ix], outGrid[iy + 1][ix + 1], outGrid[iy][ix + 1]);
          if (rScaleIn > 0.001) {
            idx.push(inGrid[iy][ix], inGrid[iy + 1][ix + 1], inGrid[iy + 1][ix]);
            idx.push(inGrid[iy][ix], inGrid[iy][ix + 1], inGrid[iy + 1][ix + 1]);
          }
        }
        // Cutaway longitudinal faces
        idx.push(outGrid[iy][0], inGrid[iy][0], inGrid[iy + 1][0], outGrid[iy][0], inGrid[iy + 1][0], outGrid[iy + 1][0]);
        const r = segsR;
        idx.push(outGrid[iy][r], inGrid[iy + 1][r], inGrid[iy][r], outGrid[iy][r], outGrid[iy + 1][r], inGrid[iy + 1][r]);
      }
      // Top cap rim
      for (let ix = 0; ix < segsR; ix++) {
        idx.push(outGrid[0][ix], outGrid[0][ix + 1], inGrid[0][ix + 1], outGrid[0][ix], inGrid[0][ix + 1], inGrid[0][ix]);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: roughness, side: THREE.DoubleSide });
      return new THREE.Mesh(geo, mat);
    }

    // 1. Epidermis (golden-yellow outer skin)
    group.add(tagMesh(buildTaperingCutawayShell(0.90, 1.0, 0.0, 0.74, 0xd8c068, 0.62), PART_INFO.root_epidermis));

    // 2. Cortex (pale cream-yellow cellular body)
    group.add(tagMesh(buildTaperingCutawayShell(0.36, 0.90, 0.0, 0.74, 0xeee4b8, 0.72), PART_INFO.root_cortex));

    // 3. Lower solid cortex core below vascular bundle
    group.add(tagMesh(buildTaperingCutawayShell(0.0, 0.90, 0.72, 0.96, 0xe8dca6, 0.74), PART_INFO.root_cortex));

    // 4. Root Cap (protective brownish-tan cap hugging the bottom tip)
    group.add(tagMesh(buildTaperingCutawayShell(0.88, 1.06, 0.68, 1.0, 0x9c7e4e, 0.75), PART_INFO.root_cap));

    // 5. Central Xylem (reddish-pink 4-pointed star cross-section extending down the core)
    const starShape = new THREE.Shape();
    const outerArm = 0.19;
    const innerArm = 0.058;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? outerArm : innerArm;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const xylemH = totalH * 0.66;
    const xylemGeo = new THREE.ExtrudeGeometry(starShape, { depth: xylemH, bevelEnabled: false, steps: 12 });
    // Rotate so extrusion goes downward from topY
    xylemGeo.rotateX(Math.PI / 2);
    // Taper the xylem smoothly toward the bottom of the vascular cylinder
    const xPos = xylemGeo.attributes.position;
    for (let i = 0; i < xPos.count; i++) {
      const y = xPos.getY(i); // 0 at top, -xylemH at bottom
      const frac = Math.min(1, Math.max(0, -y / xylemH));
      const scale = 1 - 0.62 * Math.pow(frac, 1.4);
      xPos.setX(i, xPos.getX(i) * scale);
      xPos.setZ(i, xPos.getZ(i) * scale);
    }
    xylemGeo.computeVertexNormals();
    const xylemMat = new THREE.MeshStandardMaterial({ color: 0xb84a5e, roughness: 0.48, side: THREE.DoubleSide });
    const xylemMesh = new THREE.Mesh(xylemGeo, xylemMat);
    xylemMesh.position.y = topY + 0.005;
    group.add(tagMesh(xylemMesh, PART_INFO.root_xylem));

    // 6. Phloem (four blue strands nestled between the 4 arms of the xylem star)
    const phloemH = totalH * 0.64;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const pts = [];
      for (let s = 0; s <= 10; s++) {
        const f = s / 10;
        const r = 0.145 * (1 - 0.55 * Math.pow(f, 1.4));
        pts.push(new THREE.Vector3(Math.cos(a) * r, topY - f * phloemH, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const pGeo = new THREE.TubeGeometry(curve, 24, 0.036, 10, false);
      const pMat = new THREE.MeshStandardMaterial({ color: 0x4a82c4, roughness: 0.45 });
      group.add(tagMesh(new THREE.Mesh(pGeo, pMat), PART_INFO.root_phloem));
    }

    // 7. Root hairs (curved tubular outgrowths extending from epidermis)
    const hairSpecs = [
      { t: 0.06, a: Math.PI * 0.96, len: 0.36, droop: 0.04 },
      { t: 0.14, a: Math.PI * 1.05, len: 0.42, droop: -0.05 },
      { t: 0.24, a: Math.PI * 0.92, len: 0.34, droop: 0.03 },
      { t: 0.34, a: Math.PI * 1.02, len: 0.38, droop: -0.04 },
      { t: 0.46, a: Math.PI * 0.95, len: 0.28, droop: 0.02 },
      { t: 0.56, a: Math.PI * 1.04, len: 0.20, droop: -0.02 },
      { t: 0.08, a: Math.PI * 2.02, len: 0.35, droop: 0.05 },
      { t: 0.18, a: Math.PI * 1.94, len: 0.40, droop: -0.03 },
      { t: 0.28, a: Math.PI * 2.06, len: 0.33, droop: 0.04 },
      { t: 0.40, a: Math.PI * 1.96, len: 0.30, droop: -0.03 },
      { t: 0.52, a: Math.PI * 2.04, len: 0.22, droop: 0.02 },
      { t: 0.12, a: Math.PI * 1.50, len: 0.34, droop: 0.04 },
      { t: 0.30, a: Math.PI * 1.42, len: 0.32, droop: -0.03 },
      { t: 0.44, a: Math.PI * 1.58, len: 0.26, droop: 0.03 }
    ];
    hairSpecs.forEach(h => {
      const y0 = topY - h.t * totalH;
      const r0 = rootRadiusAt(h.t) * 0.96;
      const ca = Math.cos(h.a), sa = Math.sin(h.a);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * r0, y0, sa * r0),
        new THREE.Vector3(ca * (r0 + h.len * 0.55), y0 + h.droop * 0.6, sa * (r0 + h.len * 0.55)),
        new THREE.Vector3(ca * (r0 + h.len), y0 + h.droop, sa * (r0 + h.len))
      ]);
      const hGeo = new THREE.TubeGeometry(curve, 12, 0.017, 8, false);
      const hMat = new THREE.MeshStandardMaterial({ color: 0xdcc574, roughness: 0.58 });
      group.add(tagMesh(new THREE.Mesh(hGeo, hMat), PART_INFO.root_hair));
    });

    return group;
  }

  function loadKind(kind) {
    if (!root || currentKind === kind) return;
    clearHighlight();
    currentKind = kind;
    while (root.children.length) root.remove(root.children[0]);
    const model = kind === 'root' ? buildRootModel() : (kind === 'phloem' ? buildPhloemModel() : buildXylemModel());
    root.add(model);
  }

  function init(container, kind) {
    hostEl = container;
    if (!window.THREE) return;
    if (renderer) { ensureInfoBox(container); loadKind(kind); return; }

    const w = container.clientWidth || 420;
    const h = container.clientHeight || 320;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      container.innerHTML = '<p style="padding:16px;color:#c04545;font:13px sans-serif">WebGL unavailable: ' + e.message + '</p>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;';
    container.appendChild(renderer.domElement);
    ensureInfoBox(container);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0, 4.1);

    scene.add(new THREE.AmbientLight(0xffffff, 0.68));
    const d1 = new THREE.DirectionalLight(0xfff6e8, 0.92);
    d1.position.set(3, 4, 5);
    scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xdceeff, 0.42);
    d2.position.set(-4, -2, 3);
    scene.add(d2);

    root = new THREE.Group();
    scene.add(root);
    loadKind(kind);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dom = renderer.domElement;

    dom.addEventListener('pointerdown', e => {
      dragging = true;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
      dom.style.cursor = 'grabbing';
    });
    window.addEventListener('pointermove', e => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.012;
      rotX = Math.max(-1.1, Math.min(1.1, rotX + (e.clientY - lastY) * 0.012));
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      dom.style.cursor = 'grab';
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved < 6) {
        const rect = dom.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(root.children, true);
        const hit = hits.find(h => h.object && h.object.userData && h.object.userData.partInfo);
        if (hit) selectPart(hit.object.userData.partInfo);
        else clearHighlight();
      }
    });

    function animate() {
      requestAnimationFrame(animate);
      if (!hostEl || hostEl.hidden) return;
      const w2 = hostEl.clientWidth || 420;
      const h2 = hostEl.clientHeight || 320;
      if (dom.width !== Math.floor(w2 * renderer.getPixelRatio()) || dom.height !== Math.floor(h2 * renderer.getPixelRatio())) {
        camera.aspect = w2 / h2;
        camera.updateProjectionMatrix();
        renderer.setSize(w2, h2);
      }
      if (!dragging) rotY += 0.004;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
      renderer.render(scene, camera);
    }
    animate();
  }

  function highlightPart(partId) {
    if (!partId || !PART_INFO[partId]) { clearHighlight(); return; }
    if (selectedPartId === partId) return;
    selectPart(PART_INFO[partId]);
  }

  window.VESSELS_3D = { init: init, loadKind: loadKind, highlightPart: highlightPart };
})();
