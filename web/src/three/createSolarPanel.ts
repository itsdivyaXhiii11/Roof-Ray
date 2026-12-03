import * as THREE from 'three';
import type { SolarPanel } from '../types/solar';
import { ROOF_Y } from '../utils/solarPhysics';

export interface SolarPanelVisual {
  group: THREE.Group;
  tiltPivot: THREE.Group;
  hitMesh: THREE.Mesh;
  selectionOutline: THREE.LineSegments;
  handlesGroup: THREE.Group;
  shadeIndicator: THREE.Mesh;
  update: (panel: SolarPanel, isSelected: boolean, shadedFraction: number) => void;
  dispose: () => void;
}

const FRAME_THICKNESS = 0.045;
const PANEL_SLAB_THICKNESS = 0.04;

export function createSolarPanelVisual(
  panel: SolarPanel,
  solarCellMap: THREE.CanvasTexture,
  isSoftwareGl: boolean
): SolarPanelVisual {
  const group = new THREE.Group();
  group.name = `solar-panel-${panel.id}`;
  group.position.set(panel.x, ROOF_Y, panel.z);

  const mountMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.78,
    roughness: 0.34,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.85,
    roughness: 0.24,
  });

  const cellMat = new THREE.MeshPhysicalMaterial({
    map: solarCellMap,
    color: 0xffffff,
    metalness: 0.35,
    roughness: 0.16,
    clearcoat: isSoftwareGl ? 0.3 : 0.95,
    clearcoatRoughness: 0.08,
    reflectivity: 0.9,
  });

  const backingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.25,
    roughness: 0.7,
  });

  // Mounting base rails & struts
  const baseGroup = new THREE.Group();
  const railGeo = new THREE.BoxGeometry(1, 0.04, 0.05);
  const strutGeo = new THREE.CylinderGeometry(0.018, 0.02, 1, 8);
  const footGeo = new THREE.BoxGeometry(0.11, 0.025, 0.11);

  const railLeft = new THREE.Mesh(railGeo, mountMat);
  const railRight = new THREE.Mesh(railGeo, mountMat);
  const rearStrutL = new THREE.Mesh(strutGeo, mountMat);
  const rearStrutR = new THREE.Mesh(strutGeo, mountMat);
  const frontStrutL = new THREE.Mesh(strutGeo, mountMat);
  const frontStrutR = new THREE.Mesh(strutGeo, mountMat);
  const footFL = new THREE.Mesh(footGeo, mountMat);
  const footFR = new THREE.Mesh(footGeo, mountMat);
  const footRL = new THREE.Mesh(footGeo, mountMat);
  const footRR = new THREE.Mesh(footGeo, mountMat);

  for (const m of [
    railLeft,
    railRight,
    rearStrutL,
    rearStrutR,
    frontStrutL,
    frontStrutR,
    footFL,
    footFR,
    footRL,
    footRR,
  ]) {
    m.castShadow = true;
    m.receiveShadow = true;
    baseGroup.add(m);
  }
  group.add(baseGroup);

  // Tilted panel assembly pivot
  const tiltPivot = new THREE.Group();
  group.add(tiltPivot);

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);

  // Silicon cell surface
  const cellPlaneGeo = new THREE.BoxGeometry(1, PANEL_SLAB_THICKNESS, 1);
  const cellMesh = new THREE.Mesh(cellPlaneGeo, cellMat);
  cellMesh.castShadow = true;
  cellMesh.receiveShadow = true;
  tiltPivot.add(cellMesh);

  // Rear dark backsheet + junction box
  const backMesh = new THREE.Mesh(unitBoxGeo, backingMat);
  tiltPivot.add(backMesh);

  const jBoxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.14), backingMat);
  tiltPivot.add(jBoxMesh);

  // 4 perimeter anodized aluminum frame rails
  const frameTop = new THREE.Mesh(unitBoxGeo, frameMat);
  const frameBottom = new THREE.Mesh(unitBoxGeo, frameMat);
  const frameLeft = new THREE.Mesh(unitBoxGeo, frameMat);
  const frameRight = new THREE.Mesh(unitBoxGeo, frameMat);
  for (const f of [frameTop, frameBottom, frameLeft, frameRight]) {
    f.castShadow = true;
    f.receiveShadow = true;
    tiltPivot.add(f);
  }

  // Subtle shading warning tint overlay when heavily shaded
  const shadeMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const shadeIndicator = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadeMat);
  shadeIndicator.rotation.x = -Math.PI / 2;
  shadeIndicator.position.y = PANEL_SLAB_THICKNESS / 2 + 0.005;
  tiltPivot.add(shadeIndicator);

  // Crisp selection wireframe outline
  const outlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.09, 1));
  const outlineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95 });
  const selectionOutline = new THREE.LineSegments(outlineGeo, outlineMat);
  selectionOutline.visible = false;
  tiltPivot.add(selectionOutline);

  // Corner resize handles (shown when selected)
  const handlesGroup = new THREE.Group();
  const handleGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.04, 12);
  const handleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const cornerHandles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Mesh(handleGeo, handleMat);
    h.userData = { panelId: panel.id, isHandle: true, cornerIndex: i };
    handlesGroup.add(h);
    cornerHandles.push(h);
  }
  handlesGroup.visible = false;
  tiltPivot.add(handlesGroup);

  // Raycast hit proxy covering the panel
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 1), hitMat);
  hitMesh.userData = { panelId: panel.id };
  hitMesh.layers.enable(1);
  tiltPivot.add(hitMesh);

  function update(p: SolarPanel, isSelected: boolean, shadedFraction: number) {
    group.position.set(p.x, ROOF_Y, p.z);
    group.rotation.y = -(p.azimuthOffsetDeg * Math.PI) / 180;

    const w = p.width;
    const l = p.length;
    const tiltRad = (p.tiltDeg * Math.PI) / 180;

    // Elevate pivot slightly so front edge stays above roof regardless of tilt
    const frontClearance = 0.12;
    const pivotY = frontClearance + (l / 2) * Math.sin(tiltRad);
    tiltPivot.position.set(0, pivotY, 0);
    tiltPivot.rotation.x = tiltRad; // Positive X rotation tilts top (+Y normal) toward +Z (South)

    // Update mounting rails & struts
    const railX = Math.max(0.25, w * 0.34);
    const footZ = Math.max(0.25, l * 0.36);

    railLeft.scale.set(l * 0.78, 1, 1);
    railLeft.rotation.y = Math.PI / 2;
    railLeft.position.set(-railX, 0.02, 0);

    railRight.scale.set(l * 0.78, 1, 1);
    railRight.rotation.y = Math.PI / 2;
    railRight.position.set(railX, 0.02, 0);

    footFL.position.set(-railX, 0.012, footZ);
    footFR.position.set(railX, 0.012, footZ);
    footRL.position.set(-railX, 0.012, -footZ);
    footRR.position.set(railX, 0.012, -footZ);

    const frontHeight = Math.max(0.08, pivotY - footZ * Math.sin(tiltRad));
    const rearHeight = Math.max(0.08, pivotY + footZ * Math.sin(tiltRad));

    frontStrutL.scale.set(1, frontHeight, 1);
    frontStrutL.position.set(-railX, frontHeight / 2, footZ);
    frontStrutR.scale.set(1, frontHeight, 1);
    frontStrutR.position.set(railX, frontHeight / 2, footZ);

    rearStrutL.scale.set(1, rearHeight, 1);
    rearStrutL.position.set(-railX, rearHeight / 2, -footZ);
    rearStrutR.scale.set(1, rearHeight, 1);
    rearStrutR.position.set(railX, rearHeight / 2, -footZ);

    // Panel laminate & frame sizing
    const innerW = Math.max(0.3, w - FRAME_THICKNESS * 2);
    const innerL = Math.max(0.3, l - FRAME_THICKNESS * 2);

    cellMesh.scale.set(innerW, 1, innerL);
    cellMesh.position.set(0, 0.002, 0);

    backMesh.scale.set(innerW, 0.014, innerL);
    backMesh.position.set(0, -PANEL_SLAB_THICKNESS / 2 + 0.004, 0);
    jBoxMesh.position.set(0, -PANEL_SLAB_THICKNESS / 2 - 0.015, -innerL * 0.25);

    // Perimeter aluminum frame
    frameTop.scale.set(w, PANEL_SLAB_THICKNESS + 0.012, FRAME_THICKNESS);
    frameTop.position.set(0, 0, -l / 2 + FRAME_THICKNESS / 2);

    frameBottom.scale.set(w, PANEL_SLAB_THICKNESS + 0.012, FRAME_THICKNESS);
    frameBottom.position.set(0, 0, l / 2 - FRAME_THICKNESS / 2);

    frameLeft.scale.set(FRAME_THICKNESS, PANEL_SLAB_THICKNESS + 0.012, innerL);
    frameLeft.position.set(-w / 2 + FRAME_THICKNESS / 2, 0, 0);

    frameRight.scale.set(FRAME_THICKNESS, PANEL_SLAB_THICKNESS + 0.012, innerL);
    frameRight.position.set(w / 2 - FRAME_THICKNESS / 2, 0, 0);

    // Shade tint feedback
    shadeIndicator.scale.set(innerW, innerL, 1);
    shadeMat.opacity = shadedFraction > 0.1 ? 0.16 : 0;

    // Selection outline & corner handles
    selectionOutline.scale.set(w + 0.06, 1, l + 0.06);
    selectionOutline.visible = isSelected;

    handlesGroup.visible = isSelected;
    if (isSelected) {
      const hx = w / 2;
      const hz = l / 2;
      cornerHandles[0].position.set(-hx, 0.03, -hz);
      cornerHandles[1].position.set(hx, 0.03, -hz);
      cornerHandles[2].position.set(hx, 0.03, hz);
      cornerHandles[3].position.set(-hx, 0.03, hz);
    }

    hitMesh.scale.set(w + 0.08, 1, l + 0.08);
    hitMesh.userData.panelId = p.id;
  }

  update(panel, false, 0);

  return {
    group,
    tiltPivot,
    hitMesh,
    selectionOutline,
    handlesGroup,
    shadeIndicator,
    update,
    dispose: () => {
      railGeo.dispose();
      strutGeo.dispose();
      footGeo.dispose();
      unitBoxGeo.dispose();
      cellPlaneGeo.dispose();
      outlineGeo.dispose();
      handleGeo.dispose();
      hitMesh.geometry.dispose();
      shadeIndicator.geometry.dispose();
      mountMat.dispose();
      frameMat.dispose();
      cellMat.dispose();
      backingMat.dispose();
      outlineMat.dispose();
      handleMat.dispose();
      hitMat.dispose();
      shadeMat.dispose();
    },
  };
}
