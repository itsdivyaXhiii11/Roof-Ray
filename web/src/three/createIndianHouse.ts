import * as THREE from 'three';
import type { BuildingDimensions } from '../types/solar';
import {
  DEFAULT_DIMENSIONS,
  FIRST_FLOOR_HEIGHT,
  GROUND_FLOOR_HEIGHT,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  ROOF_Y,
  getRoofObstacles,
} from '../utils/solarPhysics';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface IndianHouseResult {
  group: THREE.Group;
  roofHitPlane: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds a realistic modern Indian two-storey residential house dynamically sized
 * to the user's houseWidth/houseLength and rooftopWidth/rooftopLength dimensions.
 */
export function createIndianHouse(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  dimensions: BuildingDimensions = DEFAULT_DIMENSIONS
): IndianHouseResult {
  const HOUSE_WIDTH = dimensions.houseWidth;
  const HOUSE_DEPTH = dimensions.houseLength;
  const ROOF_WIDTH = dimensions.rooftopWidth;
  const ROOF_DEPTH = dimensions.rooftopLength;

  const group = new THREE.Group();
  group.name = 'modern-indian-house';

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

  // Architectural PBR materials
  const stuccoLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const stuccoAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const stoneFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.stoneCladdingMap,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const teakWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c4a26,
      roughness: 0.62,
      metalness: 0.05,
    })
  );
  const concreteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6d3cd,
      roughness: 0.82,
      metalness: 0.03,
    })
  );

  // Scale terrace tile repeat proportionally so tile size remains realistic on any roof size
  textures.terraceTileMap.repeat.set(
    Math.max(2, Math.round(ROOF_WIDTH / 2.2)),
    Math.max(2, Math.round(ROOF_DEPTH / 2.2))
  );
  const terraceTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.terraceTileMap,
      roughness: 0.75,
      metalness: 0.04,
    })
  );
  const windowFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.65,
    })
  );
  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e3a5f,
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: isSoftwareGl ? 0.3 : 1.0,
      reflectivity: 0.95,
    })
  );
  const balconyGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      metalness: 0.05,
      roughness: 0.06,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      clearcoat: isSoftwareGl ? 0.2 : 0.9,
    })
  );
  const steelRailingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.22,
    })
  );
  const waterTankMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x172554,
      roughness: 0.48,
      metalness: 0.12,
    })
  );
  const warmLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.3,
    })
  );

  // 1. Plinth Foundation
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(HOUSE_WIDTH + 0.5, 0.45, HOUSE_DEPTH + 0.5)),
    stuccoAccentMat
  );
  plinth.position.set(0, 0.225, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 2. Ground Floor Volume
  const gfHeight = GROUND_FLOOR_HEIGHT - 0.35;
  const groundBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(HOUSE_WIDTH, gfHeight, HOUSE_DEPTH)),
    stuccoLightMat
  );
  groundBody.name = 'wall-ground-floor';
  groundBody.position.set(0, 0.45 + gfHeight / 2, 0);
  groundBody.castShadow = true;
  groundBody.receiveShadow = true;
  group.add(groundBody);

  // Stone cladding feature pier on right-front facade
  const pierW = Math.min(3.1, HOUSE_WIDTH * 0.28);
  const pierX = HOUSE_WIDTH / 2 - pierW / 2 - 0.55;
  const stonePier = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(pierW, GROUND_FLOOR_HEIGHT + FIRST_FLOOR_HEIGHT - 0.15, 0.28)),
    stoneFacadeMat
  );
  stonePier.name = 'stone-pier';
  stonePier.position.set(
    pierX,
    0.45 + (GROUND_FLOOR_HEIGHT + FIRST_FLOOR_HEIGHT - 0.15) / 2,
    HOUSE_DEPTH / 2 + 0.08
  );
  stonePier.castShadow = true;
  stonePier.receiveShadow = true;
  group.add(stonePier);

  // Floor Slab Band between Ground & First Floor
  const midSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(HOUSE_WIDTH + 0.45, 0.28, HOUSE_DEPTH + 0.45)),
    concreteTrimMat
  );
  midSlab.position.set(0, GROUND_FLOOR_HEIGHT + 0.06, 0);
  midSlab.castShadow = true;
  midSlab.receiveShadow = true;
  group.add(midSlab);

  // 3. First Floor Volume
  const ffBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(HOUSE_WIDTH, FIRST_FLOOR_HEIGHT - 0.1, HOUSE_DEPTH)),
    stuccoLightMat
  );
  ffBody.name = 'wall-first-floor';
  ffBody.position.set(0, GROUND_FLOOR_HEIGHT + 0.2 + (FIRST_FLOOR_HEIGHT - 0.1) / 2, 0);
  ffBody.castShadow = true;
  ffBody.receiveShadow = true;
  group.add(ffBody);

  // Charcoal architectural band on left-front corner
  const bandW = HOUSE_WIDTH * 0.51;
  const ffAccentBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bandW, 0.55, HOUSE_DEPTH + 0.16)),
    stuccoAccentMat
  );
  ffAccentBand.position.set(-HOUSE_WIDTH / 2 + bandW / 2 + 0.1, GROUND_FLOOR_HEIGHT + 2.75, 0);
  ffAccentBand.castShadow = true;
  ffAccentBand.receiveShadow = true;
  group.add(ffAccentBand);

  // 4. Main Entrance Porch & Teak Door (+Z Front)
  const doorX = -HOUSE_WIDTH * 0.24;
  const porchW = Math.min(3.4, Math.max(2.2, HOUSE_WIDTH * 0.31));
  const porchGroup = new THREE.Group();

  const porchCanopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(porchW, 0.22, 1.85)),
    stuccoAccentMat
  );
  porchCanopy.position.set(doorX, 2.95, HOUSE_DEPTH / 2 + 0.88);
  porchCanopy.castShadow = true;
  porchCanopy.receiveShadow = true;
  porchGroup.add(porchCanopy);

  const porchSoffit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(porchW - 0.2, 0.05, 1.7)),
    teakWoodMat
  );
  porchSoffit.position.set(doorX, 2.82, HOUSE_DEPTH / 2 + 0.85);
  porchGroup.add(porchSoffit);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.min(porchW - 0.1, 2.6 + s * 0.25), 0.15, 0.45)),
      concreteTrimMat
    );
    step.position.set(doorX, 0.38 - s * 0.15, HOUSE_DEPTH / 2 + 0.45 + s * 0.38);
    step.castShadow = true;
    step.receiveShadow = true;
    porchGroup.add(step);
  }

  const doorFrameW = Math.min(1.55, porchW * 0.52);
  const mainDoorFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(doorFrameW, 2.35, 0.16)),
    windowFrameMat
  );
  mainDoorFrame.position.set(doorX, 1.62, HOUSE_DEPTH / 2 + 0.03);
  porchGroup.add(mainDoorFrame);

  const mainDoorLeaf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(doorFrameW - 0.17, 2.22, 0.18)),
    teakWoodMat
  );
  mainDoorLeaf.position.set(doorX, 1.58, HOUSE_DEPTH / 2 + 0.04);
  porchGroup.add(mainDoorLeaf);

  const sconceOff = doorFrameW / 2 + 0.28;
  for (const sx of [doorX - sconceOff, doorX + sconceOff]) {
    const sconce = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.28, 0.12)),
      warmLightMat
    );
    sconce.position.set(sx, 2.15, HOUSE_DEPTH / 2 + 0.08);
    porchGroup.add(sconce);
  }
  group.add(porchGroup);

  // 5. First Floor Cantilevered Balcony (+Z Front Left-Center)
  const balconyGroup = new THREE.Group();
  const balcWidth = Math.max(2.6, HOUSE_WIDTH * 0.56);
  const balcDepth = 1.65;
  const balcX = -HOUSE_WIDTH / 2 + balcWidth / 2 + 0.7;
  const balcY = GROUND_FLOOR_HEIGHT + 0.12;
  const balcZ = HOUSE_DEPTH / 2 + balcDepth / 2;

  const balcFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(balcWidth, 0.2, balcDepth)),
    concreteTrimMat
  );
  balcFloor.position.set(balcX, balcY, balcZ);
  balcFloor.castShadow = true;
  balcFloor.receiveShadow = true;
  balconyGroup.add(balcFloor);

  const balcFrontGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(balcWidth - 0.12, 0.92, 0.04)),
    balconyGlassMat
  );
  balcFrontGlass.position.set(balcX, balcY + 0.56, balcZ + balcDepth / 2 - 0.06);
  balconyGroup.add(balcFrontGlass);

  const balcLeftGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.92, balcDepth - 0.08)),
    balconyGlassMat
  );
  balcLeftGlass.position.set(balcX - balcWidth / 2 + 0.06, balcY + 0.56, balcZ);
  balconyGroup.add(balcLeftGlass);

  const balcRightGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.92, balcDepth - 0.08)),
    balconyGlassMat
  );
  balcRightGlass.position.set(balcX + balcWidth / 2 - 0.06, balcY + 0.56, balcZ);
  balconyGroup.add(balcRightGlass);

  const railFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(balcWidth, 0.05, 0.07)),
    steelRailingMat
  );
  railFront.position.set(balcX, balcY + 1.04, balcZ + balcDepth / 2 - 0.06);
  balconyGroup.add(railFront);

  const postCount = Math.max(2, Math.round(balcWidth / 1.5));
  for (let i = 0; i <= postCount; i++) {
    const px = balcX - balcWidth / 2 + 0.08 + ((balcWidth - 0.16) / postCount) * i;
    const post = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, 0.96, 0.05)),
      steelRailingMat
    );
    post.position.set(px, balcY + 0.56, balcZ + balcDepth / 2 - 0.06);
    balconyGroup.add(post);
  }

  const balcPergola = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(balcWidth + 0.2, 0.14, balcDepth + 0.2)),
    teakWoodMat
  );
  balcPergola.position.set(balcX, ROOF_Y - 0.1, balcZ);
  balcPergola.castShadow = true;
  balconyGroup.add(balcPergola);

  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }));
  const shrubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 }));
  const potSpan = Math.max(0.8, balcWidth / 2 - 0.65);
  for (const px of [balcX - potSpan, balcX + potSpan]) {
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10)), potMat);
    pot.position.set(px, balcY + 0.26, balcZ + 0.35);
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.26, 1)), shrubMat);
    bush.position.set(px, balcY + 0.54, balcZ + 0.35);
    bush.castShadow = true;
    balconyGroup.add(pot, bush);
  }

  group.add(balconyGroup);

  // 6. Recessed Architectural Windows with Chhajja (Sunshades)
  const addWindow = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY: number,
    withChhajja = true
  ) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, y, z);
    winGroup.rotation.y = rotY;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.14)), windowFrameMat);
    const glass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.14, h - 0.14, 0.08)),
      windowGlassMat
    );
    glass.position.z = 0.02;

    const mullionV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, h - 0.1, 0.11)),
      windowFrameMat
    );
    mullionV.position.z = 0.02;

    winGroup.add(frame, glass, mullionV);

    if (withChhajja) {
      const chhajja = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.36, 0.1, 0.52)),
        concreteTrimMat
      );
      chhajja.position.set(0, h / 2 + 0.08, 0.22);
      chhajja.castShadow = true;
      chhajja.receiveShadow = true;
      winGroup.add(chhajja);
    }

    group.add(winGroup);
  };

  // Front facade windows (+Z)
  if (HOUSE_WIDTH >= 8.0) {
    addWindow(0.35, 1.75, HOUSE_DEPTH / 2 + 0.02, 1.6, 1.45, 0, true);
  }
  addWindow(pierX, 1.75, HOUSE_DEPTH / 2 + 0.18, Math.min(1.4, pierW * 0.55), 1.45, 0, true);
  addWindow(
    balcX - 0.2,
    GROUND_FLOOR_HEIGHT + 1.55,
    HOUSE_DEPTH / 2 + 0.02,
    Math.min(2.8, balcWidth * 0.48),
    2.2,
    0,
    false
  );
  addWindow(
    pierX,
    GROUND_FLOOR_HEIGHT + 1.65,
    HOUSE_DEPTH / 2 + 0.18,
    Math.min(1.5, pierW * 0.55),
    1.5,
    0,
    true
  );

  // Side windows along +X and -X walls (adapt count to HOUSE_DEPTH)
  const sideWinPositions =
    HOUSE_DEPTH >= 7.5 ? [-HOUSE_DEPTH * 0.22, HOUSE_DEPTH * 0.22] : [0];
  for (const sz of sideWinPositions) {
    addWindow(HOUSE_WIDTH / 2 + 0.02, 1.75, sz, 1.5, 1.35, Math.PI / 2, true);
    addWindow(HOUSE_WIDTH / 2 + 0.02, GROUND_FLOOR_HEIGHT + 1.65, sz, 1.5, 1.35, Math.PI / 2, true);
  }
  addWindow(-HOUSE_WIDTH / 2 - 0.02, 1.75, HOUSE_DEPTH * 0.18, 1.5, 1.35, -Math.PI / 2, true);
  addWindow(
    -HOUSE_WIDTH / 2 - 0.02,
    GROUND_FLOOR_HEIGHT + 1.65,
    HOUSE_DEPTH * 0.18,
    1.5,
    1.35,
    -Math.PI / 2,
    true
  );

  // Back (-Z) windows
  const backX1 = HOUSE_WIDTH * 0.2;
  const backX2 = -HOUSE_WIDTH * 0.2;
  addWindow(backX1, 1.75, -HOUSE_DEPTH / 2 - 0.02, 1.8, 1.4, Math.PI, true);
  addWindow(backX1, GROUND_FLOOR_HEIGHT + 1.65, -HOUSE_DEPTH / 2 - 0.02, 1.8, 1.4, Math.PI, true);
  if (HOUSE_WIDTH >= 7.0) {
    addWindow(backX2, 1.75, -HOUSE_DEPTH / 2 - 0.02, 1.5, 1.35, Math.PI, true);
  }

  // Exterior split AC outdoor unit on left wall
  const acUnit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.34, 0.62, 0.85)),
    concreteTrimMat
  );
  acUnit.position.set(-HOUSE_WIDTH / 2 - 0.2, 2.4, -HOUSE_DEPTH * 0.18);
  acUnit.castShadow = true;
  const acFan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16)),
    stuccoAccentMat
  );
  acFan.rotation.z = Math.PI / 2;
  acFan.position.set(-HOUSE_WIDTH / 2 - 0.36, 2.4, -HOUSE_DEPTH * 0.18 - 0.12);
  group.add(acUnit, acFan);

  // 7. Flat Rooftop Terrace Slab + Cool-Roof Tiles + Parapet Walls (driven by ROOF_WIDTH & ROOF_DEPTH)
  const roofSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(ROOF_WIDTH + 0.5, 0.26, ROOF_DEPTH + 0.5)),
    concreteTrimMat
  );
  roofSlab.position.set(0, ROOF_Y - 0.14, 0);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  group.add(roofSlab);

  const roofTileSurface = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOF_WIDTH - 0.1, ROOF_DEPTH - 0.1)),
    terraceTileMat
  );
  roofTileSurface.rotation.x = -Math.PI / 2;
  roofTileSurface.position.set(0, ROOF_Y + 0.002, 0);
  roofTileSurface.receiveShadow = true;
  group.add(roofTileSurface);

  // Invisible raycast target for placing/dragging solar panels on rooftop
  const roofHitPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOF_WIDTH - 0.4, ROOF_DEPTH - 0.4)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false }))
  );
  roofHitPlane.rotation.x = -Math.PI / 2;
  roofHitPlane.position.set(0, ROOF_Y + 0.02, 0);
  roofHitPlane.name = 'roof-hit-plane';
  group.add(roofHitPlane);

  // Parapet walls around the 4 rooftop edges
  const addParapet = (w: number, d: number, x: number, z: number) => {
    const wall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, PARAPET_HEIGHT, d)),
      stuccoLightMat
    );
    wall.position.set(x, ROOF_Y + PARAPET_HEIGHT / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;

    const coping = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.08, 0.08, d + 0.08)),
      stuccoAccentMat
    );
    coping.position.set(x, ROOF_Y + PARAPET_HEIGHT + 0.04, z);
    coping.castShadow = true;
    coping.receiveShadow = true;

    group.add(wall, coping);
  };

  addParapet(ROOF_WIDTH + 0.2, PARAPET_THICKNESS, 0, ROOF_DEPTH / 2 - PARAPET_THICKNESS / 2);
  addParapet(ROOF_WIDTH + 0.2, PARAPET_THICKNESS, 0, -ROOF_DEPTH / 2 + PARAPET_THICKNESS / 2);
  addParapet(
    PARAPET_THICKNESS,
    ROOF_DEPTH - PARAPET_THICKNESS * 2,
    ROOF_WIDTH / 2 - PARAPET_THICKNESS / 2,
    0
  );
  addParapet(
    PARAPET_THICKNESS,
    ROOF_DEPTH - PARAPET_THICKNESS * 2,
    -ROOF_WIDTH / 2 + PARAPET_THICKNESS / 2,
    0
  );

  // 8. Stairwell Headroom (Mumty) & Overhead Water Tank matching dynamic getRoofObstacles(dimensions)
  const obstacles = getRoofObstacles(dimensions);
  const mumtyObs = obstacles.find((o) => o.id === 'mumty');
  if (mumtyObs) {
    const mumtyW = mumtyObs.maxX - mumtyObs.minX;
    const mumtyD = mumtyObs.maxZ - mumtyObs.minZ;
    const mumtyCX = (mumtyObs.minX + mumtyObs.maxX) / 2;
    const mumtyCZ = (mumtyObs.minZ + mumtyObs.maxZ) / 2;

    const mumtyBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(mumtyW - 0.15, mumtyObs.height - 0.18, mumtyD - 0.15)),
      stuccoLightMat
    );
    mumtyBody.position.set(mumtyCX, ROOF_Y + (mumtyObs.height - 0.18) / 2, mumtyCZ);
    mumtyBody.castShadow = true;
    mumtyBody.receiveShadow = true;
    group.add(mumtyBody);

    const mumtyRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(mumtyW + 0.25, 0.18, mumtyD + 0.25)),
      stuccoAccentMat
    );
    mumtyRoof.position.set(mumtyCX, ROOF_Y + mumtyObs.height - 0.09, mumtyCZ);
    mumtyRoof.castShadow = true;
    mumtyRoof.receiveShadow = true;
    group.add(mumtyRoof);

    const mumtyDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 1.9, Math.min(0.92, mumtyD * 0.5))),
      teakWoodMat
    );
    mumtyDoor.position.set(mumtyObs.maxX - 0.06, ROOF_Y + 0.96, mumtyCZ + 0.12);
    group.add(mumtyDoor);
  }

  const tankObs = obstacles.find((o) => o.id === 'water-tank');
  if (tankObs) {
    const tankSize = tankObs.maxX - tankObs.minX;
    const tankCX = (tankObs.minX + tankObs.maxX) / 2;
    const tankCZ = (tankObs.minZ + tankObs.maxZ) / 2;
    const tankR = Math.min(0.58, tankSize * 0.36);

    const tankPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tankSize * 0.86, 0.55, tankSize * 0.86)),
      concreteTrimMat
    );
    tankPlinth.position.set(tankCX, ROOF_Y + 0.275, tankCZ);
    tankPlinth.castShadow = true;
    tankPlinth.receiveShadow = true;
    group.add(tankPlinth);

    const tankDrum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tankR, tankR, 1.38, 24)),
      waterTankMat
    );
    tankDrum.position.set(tankCX, ROOF_Y + 0.55 + 0.69, tankCZ);
    tankDrum.castShadow = true;
    tankDrum.receiveShadow = true;
    group.add(tankDrum);

    for (const ry of [0.85, 1.25, 1.65]) {
      const rib = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(tankR + 0.01, 0.024, 8, 24)),
        waterTankMat
      );
      rib.rotation.x = Math.PI / 2;
      rib.position.set(tankCX, ROOF_Y + ry, tankCZ);
      group.add(rib);
    }

    const tankLid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tankR * 0.55, tankR * 0.58, 0.1, 16)),
      stuccoAccentMat
    );
    tankLid.position.set(tankCX, ROOF_Y + 1.98, tankCZ);
    group.add(tankLid);
  }

  return {
    group,
    roofHitPlane,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
