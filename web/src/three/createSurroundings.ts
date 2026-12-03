import * as THREE from 'three';
import type { BuildingDimensions } from '../types/solar';
import { DEFAULT_DIMENSIONS } from '../utils/solarPhysics';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface SurroundingsResult {
  group: THREE.Group;
  dispose: () => void;
}

export function createSurroundings(
  textures: ProceduralTextureSet,
  dimensions: BuildingDimensions = DEFAULT_DIMENSIONS
): SurroundingsResult {
  const group = new THREE.Group();
  group.name = 'indian-residential-surroundings';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Materials
  const earthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6b4f, roughness: 0.96, metalness: 0.0 })
  );
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.92, metalness: 0.0 })
  );
  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.drivewayPaverMap,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.9, metalness: 0.02 })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88, metalness: 0.02 })
  );
  const compoundWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe7e1d7, roughness: 0.85, metalness: 0.02 })
  );
  const stoneCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, metalness: 0.08 })
  );
  const gateMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.75 })
  );
  const gateLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 })
  );
  const foliageDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 })
  );
  const foliageLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x228b22, roughness: 0.82 })
  );
  const bougainvilleaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.78 })
  );
  const neighborHouseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.9 })
  );

  // Dynamically expand residential plot so large custom house/rooftop sizes never clip walls
  const maxSpanW = Math.max(dimensions.houseWidth, dimensions.rooftopWidth);
  const maxSpanL = Math.max(dimensions.houseLength, dimensions.rooftopLength);
  const plotW = Math.max(21, maxSpanW + 10);
  const plotD = Math.max(19, maxSpanL + 10);
  const backZ = -plotD / 2 + 0.5;
  const frontZ = plotD / 2 + 0.5;

  // 1. Extended Ground Plane fading into horizon fog
  const farGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(120, 48)), earthMat);
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.04;
  farGround.receiveShadow = true;
  group.add(farGround);

  // 2. Residential Plot Lawn
  const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(plotW, 0.06, plotD)), lawnMat);
  lawn.position.set(0, -0.01, 0.5);
  lawn.receiveShadow = true;
  group.add(lawn);

  // 3. Stone-Paved Driveway & Entrance Walkway (aligns with front porch doorX)
  const gateCenterX = -dimensions.houseWidth * 0.24;
  const driveLen = Math.max(4.5, frontZ - dimensions.houseLength / 2);
  const driveway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.06, driveLen)), drivewayMat);
  driveway.position.set(gateCenterX, 0.01, dimensions.houseLength / 2 + driveLen / 2);
  driveway.receiveShadow = true;
  group.add(driveway);

  // Stepping stone path
  for (let i = 0; i < 5; i++) {
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.05, 0.55)), sidewalkMat);
    pad.position.set(gateCenterX + 3.2 + i * 0.95, 0.015, dimensions.houseLength / 2 + 1.8);
    pad.receiveShadow = true;
    group.add(pad);
  }

  // 4. Compound Boundary Walls + Front Sliding Gate
  const wallH = 1.45;
  const addCompoundWall = (w: number, d: number, x: number, z: number) => {
    if (w <= 0.1 || d <= 0.1) return;
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, wallH, d)), compoundWallMat);
    wall.position.set(x, wallH / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.06, 0.1, d + 0.06)), stoneCapMat);
    cap.position.set(x, wallH + 0.05, z);
    group.add(wall, cap);
  };

  addCompoundWall(plotW, 0.24, 0, backZ);
  addCompoundWall(0.24, plotD, -plotW / 2, 0.5);
  addCompoundWall(0.24, plotD, plotW / 2, 0.5);

  const gateWidth = 4.6;
  const leftWallLen = Math.max(0.5, gateCenterX - gateWidth / 2 - -plotW / 2);
  const rightWallLen = Math.max(0.5, plotW / 2 - (gateCenterX + gateWidth / 2));
  addCompoundWall(leftWallLen, 0.24, -plotW / 2 + leftWallLen / 2, frontZ);
  addCompoundWall(rightWallLen, 0.24, plotW / 2 - rightWallLen / 2, frontZ);

  for (const gx of [gateCenterX - gateWidth / 2, gateCenterX + gateWidth / 2]) {
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.95, 0.55)), stoneCapMat);
    pillar.position.set(gx, 0.975, frontZ);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.26)), gateLampMat);
    lamp.position.set(gx, 2.08, frontZ);
    group.add(pillar, lamp);
  }

  const gateFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(gateWidth - 0.5, 1.45, 0.08)),
    gateMetalMat
  );
  gateFrame.position.set(gateCenterX, 0.8, frontZ);
  gateFrame.castShadow = true;
  group.add(gateFrame);

  // 5. Front Street & Footpath
  const roadCenterZ = frontZ + 6.0;
  const sidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(80, 0.08, 2.2)), sidewalkMat);
  sidewalk.position.set(0, 0.0, frontZ + 1.4);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const road = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(80, 0.05, 7.0)), roadMat);
  road.position.set(0, -0.02, roadCenterZ);
  road.receiveShadow = true;
  group.add(road);

  const dashMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  const dashGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.02, 0.14));
  for (let dx = -30; dx <= 30; dx += 5.0) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.position.set(dx, 0.015, roadCenterZ);
    group.add(dash);
  }

  const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 10)), gateMetalMat);
  pole.position.set(plotW / 2 - 2.2, 2.6, frontZ + 1.8);
  pole.castShadow = true;
  const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.3)), gateMetalMat);
  arm.position.set(plotW / 2 - 2.2, 5.15, frontZ + 2.4);
  const streetLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.52)), gateLampMat);
  streetLamp.position.set(plotW / 2 - 2.2, 5.08, frontZ + 2.9);
  group.add(pole, arm, streetLamp);

  // 6. Garden Trees positioned outside house footprint inside expanded plot
  const addCanopyTree = (x: number, z: number, scale: number, hasFlowers = false) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);

    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 2.4 * scale, 10)),
      trunkMat
    );
    trunk.position.y = 1.2 * scale;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const crowns = [
      { ox: 0, oy: 2.9, oz: 0, r: 1.35, mat: foliageDarkMat },
      { ox: 0.75, oy: 2.55, oz: 0.45, r: 0.95, mat: foliageLightMat },
      { ox: -0.7, oy: 2.65, oz: -0.4, r: 1.0, mat: foliageLightMat },
      { ox: 0.1, oy: 3.45, oz: -0.35, r: 0.9, mat: foliageDarkMat },
    ];
    for (const c of crowns) {
      const puff = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(c.r * scale, 1)),
        c.mat
      );
      puff.position.set(c.ox * scale, c.oy * scale, c.oz * scale);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }

    if (hasFlowers) {
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const fl = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.35 * scale, 0)),
          bougainvilleaMat
        );
        fl.position.set(
          Math.cos(ang) * 0.95 * scale,
          2.6 * scale,
          Math.sin(ang) * 0.95 * scale
        );
        tree.add(fl);
      }
    }
    group.add(tree);
  };

  const addPalmTree = (x: number, z: number, height: number) => {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);

    const segments = 6;
    const segH = height / segments;
    for (let i = 0; i < segments; i++) {
      const rBot = 0.22 - i * 0.018;
      const rTop = 0.22 - (i + 1) * 0.018;
      const seg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(rTop, rBot, segH + 0.04, 8)),
        trunkMat
      );
      seg.position.set(Math.sin(i * 0.14) * 0.22, i * segH + segH / 2, 0);
      seg.rotation.z = -0.05 * i;
      seg.castShadow = true;
      palm.add(seg);
    }

    const topX = Math.sin((segments - 1) * 0.14) * 0.22;
    const frondGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.06, 2.1));
    for (let f = 0; f < 7; f++) {
      const frond = new THREE.Mesh(frondGeo, f % 2 === 0 ? foliageLightMat : foliageDarkMat);
      const yaw = (f / 7) * Math.PI * 2;
      frond.position.set(
        topX + Math.sin(yaw) * 0.9,
        height - 0.1,
        Math.cos(yaw) * 0.9
      );
      frond.rotation.y = yaw;
      frond.rotation.x = 0.35;
      frond.castShadow = true;
      palm.add(frond);
    }
    group.add(palm);
  };

  const tx = plotW / 2 - 2.3;
  const tz = plotD / 2 - 3.6;
  addCanopyTree(tx, tz * 0.65, 1.05, true);
  addCanopyTree(-tx, -tz * 0.65, 1.25, false);
  addPalmTree(tx, -tz * 0.65, 5.8);
  addPalmTree(-tx, tz * 0.72, 5.0);

  for (let i = 0; i < 4; i++) {
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.42, 1)), foliageLightMat);
    bush.position.set(gateCenterX + 4.8 + i * 1.5, 0.34, frontZ - 1.25);
    bush.castShadow = true;
    group.add(bush);
  }

  // 7. Distant Neighborhood Houses
  const farOffset = Math.max(0, (plotW - 21) / 2);
  const neighborPositions = [
    { x: -24 - farOffset, z: -3, w: 9, h: 5.5, d: 8 },
    { x: 25 + farOffset, z: -1, w: 10, h: 6.0, d: 8.5 },
    { x: -14, z: -26 - farOffset, w: 10, h: 5.2, d: 8 },
    { x: 16, z: -28 - farOffset, w: 9.5, h: 6.2, d: 8 },
  ];
  for (const n of neighborPositions) {
    const nh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(n.w, n.h, n.d)), neighborHouseMat);
    nh.position.set(n.x, n.h / 2, n.z);
    nh.receiveShadow = true;
    group.add(nh);
  }

  // 8. World Compass Ring around Plot Perimeter
  const compassSize = Math.max(28, plotW + 7, plotD + 9);
  const compassPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(compassSize, compassSize)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.compassRoseMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    )
  );
  compassPlane.rotation.x = -Math.PI / 2;
  compassPlane.position.set(0, 0.035, 0.5);
  group.add(compassPlane);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
