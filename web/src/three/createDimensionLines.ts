import * as THREE from 'three';
import type { AreaUnit, BuildingDimensions, LengthUnit } from '../types/solar';
import {
  formatAreaValue,
  formatLengthValue,
  PARAPET_HEIGHT,
  ROOF_Y,
} from '../utils/solarPhysics';

export interface DimensionLinesResult {
  group: THREE.Group;
  dispose: () => void;
}

function createLabelSprite(
  title: string,
  valueText: string,
  accentColor: string,
  maxAnisotropy: number,
  textures: THREE.Texture[],
  materials: THREE.Material[]
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  // Rounded dark architectural drafting badge
  const pad = 10;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const r = 18;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
  ctx.lineTo(pad + w, pad + h - r);
  ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
  ctx.lineTo(pad + r, pad + h);
  ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, canvas.width / 2, pad + 38);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillText(valueText, canvas.width / 2, pad + 88);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  textures.push(texture);

  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  materials.push(spriteMat);

  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2.9, 0.82, 1);
  sprite.renderOrder = 20;
  return sprite;
}

/**
 * Builds 3D architectural dimension lines, arrows, and measurement sprites
 * for House Width, House Length, Rooftop Width, Rooftop Length, and Rooftop Area.
 */
export function createDimensionLines(
  dim: BuildingDimensions,
  lengthUnit: LengthUnit,
  areaUnit: AreaUnit,
  maxAnisotropy: number
): DimensionLinesResult {
  const group = new THREE.Group();
  group.name = 'architectural-dimension-lines';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const houseLineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
  const houseArrowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const roofLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
  const roofArrowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  materials.push(houseLineMat, houseArrowMat, roofLineMat, roofArrowMat);

  const arrowGeo = new THREE.ConeGeometry(0.14, 0.42, 10);
  geometries.push(arrowGeo);

  const addDimensionSpan = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    extStart: THREE.Vector3,
    extEnd: THREE.Vector3,
    lineMat: THREE.LineBasicMaterial,
    arrowMat: THREE.MeshBasicMaterial,
    title: string,
    valueText: string,
    accentCss: string,
    labelYOffset = 0.55
  ) => {
    // Main span line + extension tick lines
    const pts = [start, end, extStart, start, extEnd, end];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    geometries.push(lineGeo);
    const segments = new THREE.LineSegments(lineGeo, lineMat);
    segments.renderOrder = 10;
    group.add(segments);

    // Direction vector for arrowheads
    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const negDir = dir.clone().negate();
    const up = new THREE.Vector3(0, 1, 0);

    const arrowEnd = new THREE.Mesh(arrowGeo, arrowMat);
    arrowEnd.quaternion.setFromUnitVectors(up, dir);
    arrowEnd.position.copy(end).addScaledVector(dir, -0.2);
    arrowEnd.renderOrder = 10;

    const arrowStart = new THREE.Mesh(arrowGeo, arrowMat);
    arrowStart.quaternion.setFromUnitVectors(up, negDir);
    arrowStart.position.copy(start).addScaledVector(negDir, -0.2);
    arrowStart.renderOrder = 10;

    group.add(arrowEnd, arrowStart);

    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    mid.y += labelYOffset;

    const sprite = createLabelSprite(title, valueText, accentCss, maxAnisotropy, textures, materials);
    sprite.position.copy(mid);
    group.add(sprite);
  };

  // 1. House Width (along X at front ground level, offset clear of balcony/porch)
  const hwHalf = dim.houseWidth / 2;
  const hlHalf = dim.houseLength / 2;
  const houseFrontZ = hlHalf + 2.35;
  const groundLineY = 0.35;

  addDimensionSpan(
    new THREE.Vector3(-hwHalf, groundLineY, houseFrontZ),
    new THREE.Vector3(hwHalf, groundLineY, houseFrontZ),
    new THREE.Vector3(-hwHalf, groundLineY, hlHalf + 0.3),
    new THREE.Vector3(hwHalf, groundLineY, hlHalf + 0.3),
    houseLineMat,
    houseArrowMat,
    'HOUSE WIDTH',
    formatLengthValue(dim.houseWidth, lengthUnit),
    '#f59e0b',
    0.65
  );

  // 2. House Length (along Z on right side at ground level)
  const houseRightX = hwHalf + 1.55;
  addDimensionSpan(
    new THREE.Vector3(houseRightX, groundLineY, -hlHalf),
    new THREE.Vector3(houseRightX, groundLineY, hlHalf),
    new THREE.Vector3(hwHalf + 0.3, groundLineY, -hlHalf),
    new THREE.Vector3(hwHalf + 0.3, groundLineY, hlHalf),
    houseLineMat,
    houseArrowMat,
    'HOUSE LENGTH',
    formatLengthValue(dim.houseLength, lengthUnit),
    '#f59e0b',
    0.65
  );

  // 3. Rooftop Width (along X just above front parapet)
  const rwHalf = dim.rooftopWidth / 2;
  const rlHalf = dim.rooftopLength / 2;
  const roofDimY = ROOF_Y + PARAPET_HEIGHT + 0.45;
  const roofFrontZ = rlHalf + 0.95;

  addDimensionSpan(
    new THREE.Vector3(-rwHalf, roofDimY, roofFrontZ),
    new THREE.Vector3(rwHalf, roofDimY, roofFrontZ),
    new THREE.Vector3(-rwHalf, roofDimY - 0.35, rlHalf),
    new THREE.Vector3(rwHalf, roofDimY - 0.35, rlHalf),
    roofLineMat,
    roofArrowMat,
    'ROOFTOP WIDTH',
    formatLengthValue(dim.rooftopWidth, lengthUnit),
    '#38bdf8',
    0.65
  );

  // 4. Rooftop Length (along Z just above right parapet)
  const roofRightX = rwHalf + 0.95;
  addDimensionSpan(
    new THREE.Vector3(roofRightX, roofDimY, -rlHalf),
    new THREE.Vector3(roofRightX, roofDimY, rlHalf),
    new THREE.Vector3(rwHalf, roofDimY - 0.35, -rlHalf),
    new THREE.Vector3(rwHalf, roofDimY - 0.35, rlHalf),
    roofLineMat,
    roofArrowMat,
    'ROOFTOP LENGTH',
    formatLengthValue(dim.rooftopLength, lengthUnit),
    '#38bdf8',
    0.65
  );

  // 5. Total Rooftop Area Floating Badge above Terrace Center-Back
  const totalAreaSqm = dim.rooftopWidth * dim.rooftopLength;
  const areaSprite = createLabelSprite(
    'TOTAL ROOFTOP AREA',
    formatAreaValue(totalAreaSqm, areaUnit),
    '#10b981',
    maxAnisotropy,
    textures,
    materials
  );
  areaSprite.scale.set(3.3, 0.92, 1);
  areaSprite.position.set(0, ROOF_Y + PARAPET_HEIGHT + 2.35, -rlHalf * 0.15);
  group.add(areaSprite);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
