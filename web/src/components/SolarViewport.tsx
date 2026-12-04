import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createDimensionLines, type DimensionLinesResult } from '../three/createDimensionLines';
import { createIndianHouse, type IndianHouseResult } from '../three/createIndianHouse';
import { createSolarPanelVisual, type SolarPanelVisual } from '../three/createSolarPanel';
import { createSurroundings, type SurroundingsResult } from '../three/createSurroundings';
import { createProceduralTextures, type ProceduralTextureSet } from '../three/proceduralTextures';
import type {
  AreaUnit,
  BuildingDimensions,
  CameraPreset,
  InteractionMode,
  LengthUnit,
  SolarMetrics,
  SolarPanel,
  SunConfig,
} from '../types/solar';
import { clampPanelToRoof, computeSunPosition, ROOF_Y } from '../utils/solarPhysics';

export interface SolarViewportHandle {
  applyCameraPreset: (preset: CameraPreset) => void;
  gestureOrbitDelta: (deltaYawRad: number, deltaPitchRad: number) => void;
  gesturePinchUpdate: (normX: number, normY: number, isPinching: boolean) => void;
  gesturePointUpdate: (normX: number, normY: number, triggerPlace: boolean) => void;
  gestureClearCursor: () => void;
  applyHouseTexture: (dataUrl: string) => void;
  removeHouseTexture: () => void;
}

interface SolarViewportProps {
  panels: SolarPanel[];
  selectedPanelId: string | null;
  dimensions: BuildingDimensions;
  lengthUnit: LengthUnit;
  areaUnit: AreaUnit;
  showDimensions: boolean;
  sunConfig: SunConfig;
  metrics: SolarMetrics;
  interactionMode: InteractionMode;
  onSelectPanel: (id: string | null) => void;
  onUpdatePanel: (id: string, patch: Partial<SolarPanel>) => void;
  onAddPanelAt: (x: number, z: number) => void;
  onCancelPlaceMode?: () => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [17, 13.5, 19], target: [0, 3.8, 0] },
  rooftop: { pos: [0.1, 21.5, 2.2], target: [0, ROOF_Y, 0] },
  south: { pos: [0, 7.5, 22.5], target: [0, 4.2, 0] },
  terrace: { pos: [9.5, 11.2, 10.2], target: [1.0, ROOF_Y + 0.4, 0.2] },
};

// Pre-allocated math objects to avoid GC in animation loop
const _vec2 = new THREE.Vector2();
const _vec3 = new THREE.Vector3();
const _localPt = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const _sunColor = new THREE.Color();
const _skyColor = new THREE.Color();

export const SolarViewport = forwardRef<SolarViewportHandle, SolarViewportProps>(
  function SolarViewport(
    {
      panels,
      selectedPanelId,
      dimensions,
      lengthUnit,
      areaUnit,
      showDimensions,
      sunConfig,
      metrics,
      interactionMode,
      onSelectPanel,
      onUpdatePanel,
      onAddPanelAt,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Keep latest props in refs so WebGL mount runs once without tearing down scene
    const propsRef = useRef({
      panels,
      selectedPanelId,
      dimensions,
      lengthUnit,
      areaUnit,
      showDimensions,
      sunConfig,
      metrics,
      interactionMode,
      onSelectPanel,
      onUpdatePanel,
      onAddPanelAt,
    });
    propsRef.current = {
      panels,
      selectedPanelId,
      dimensions,
      lengthUnit,
      areaUnit,
      showDimensions,
      sunConfig,
      metrics,
      interactionMode,
      onSelectPanel,
      onUpdatePanel,
      onAddPanelAt,
    };

    const sceneApiRef = useRef<{
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      requestRender: () => void;
      startCameraTransition: (preset: CameraPreset) => void;
      syncPanels: () => void;
      syncSunAndHouse: () => void;
      rebuildArchitecture: () => void;
      rebuildDimensionLabels: () => void;
      houseGroup: THREE.Group;
      roofHitPlane: THREE.Mesh;
      raycaster: THREE.Raycaster;
      panelVisuals: Map<string, SolarPanelVisual>;
      placementGhost: THREE.Mesh;
      gestureReticle: THREE.Mesh;
    } | null>(null);

    // Track active gesture pinch-drag state
    const gestureDragRef = useRef<{
      activePanelId: string | null;
      wasPinching: boolean;
      offsetX: number;
      offsetZ: number;
    }>({ activePanelId: null, wasPinching: false, offsetX: 0, offsetZ: 0 });

    useImperativeHandle(ref, () => ({
      applyCameraPreset: (preset: CameraPreset) => {
        sceneApiRef.current?.startCameraTransition(preset);
      },

      gestureOrbitDelta: (deltaYawRad: number, deltaPitchRad: number) => {
        const api = sceneApiRef.current;
        if (!api) return;
        const { camera, controls, requestRender } = api;
        _offset.copy(camera.position).sub(controls.target);
        _spherical.setFromVector3(_offset);
        _spherical.theta -= deltaYawRad;
        _spherical.phi = THREE.MathUtils.clamp(_spherical.phi - deltaPitchRad, 0.15, Math.PI / 2 - 0.04);
        _offset.setFromSpherical(_spherical);
        camera.position.copy(controls.target).add(_offset);
        camera.lookAt(controls.target);
        requestRender();
      },

      gesturePinchUpdate: (normX: number, normY: number, isPinching: boolean) => {
        const api = sceneApiRef.current;
        if (!api) return;
        const { camera, raycaster, panelVisuals, roofHitPlane, houseGroup, requestRender } = api;

        _vec2.set(normX * 2 - 1, -(normY * 2 - 1));
        raycaster.setFromCamera(_vec2, camera);

        const gState = gestureDragRef.current;

        if (isPinching && !gState.wasPinching) {
          // Pinch just started: check if pinching a solar panel
          const hitMeshes = Array.from(panelVisuals.values()).map((v) => v.hitMesh);
          const hits = raycaster.intersectObjects(hitMeshes, false);
          if (hits.length > 0) {
            const pId = hits[0].object.userData.panelId as string;
            propsRef.current.onSelectPanel(pId);
            const panel = propsRef.current.panels.find((p) => p.id === pId);
            const roofHits = raycaster.intersectObject(roofHitPlane, false);
            if (panel && roofHits.length > 0) {
              _localPt.copy(roofHits[0].point);
              houseGroup.worldToLocal(_localPt);
              gState.activePanelId = pId;
              gState.offsetX = panel.x - _localPt.x;
              gState.offsetZ = panel.z - _localPt.z;
            }
          } else {
            // Check if pinching roof to clear selection
            const roofHits = raycaster.intersectObject(roofHitPlane, false);
            if (roofHits.length > 0) {
              propsRef.current.onSelectPanel(null);
            }
            gState.activePanelId = null;
          }
        } else if (isPinching && gState.wasPinching && gState.activePanelId) {
          // Continuing pinch drag: move selected panel across roof
          const panel = propsRef.current.panels.find((p) => p.id === gState.activePanelId);
          const roofHits = raycaster.intersectObject(roofHitPlane, false);
          if (panel && roofHits.length > 0) {
            _localPt.copy(roofHits[0].point);
            houseGroup.worldToLocal(_localPt);
            const clamped = clampPanelToRoof(
              _localPt.x + gState.offsetX,
              _localPt.z + gState.offsetZ,
              panel.width,
              panel.length,
              propsRef.current.dimensions
            );
            propsRef.current.onUpdatePanel(panel.id, clamped);
          }
        } else if (!isPinching) {
          gState.activePanelId = null;
        }

        gState.wasPinching = isPinching;
        requestRender();
      },

      gesturePointUpdate: (normX: number, normY: number, triggerPlace: boolean) => {
        const api = sceneApiRef.current;
        if (!api) return;
        const { camera, raycaster, roofHitPlane, houseGroup, gestureReticle, requestRender } = api;

        _vec2.set(normX * 2 - 1, -(normY * 2 - 1));
        raycaster.setFromCamera(_vec2, camera);
        const roofHits = raycaster.intersectObject(roofHitPlane, false);

        if (roofHits.length > 0) {
          _localPt.copy(roofHits[0].point);
          houseGroup.worldToLocal(_localPt);
          const clamped = clampPanelToRoof(
            _localPt.x,
            _localPt.z,
            1.15,
            2.0,
            propsRef.current.dimensions
          );
          gestureReticle.visible = true;
          gestureReticle.position.set(clamped.x, ROOF_Y + 0.08, clamped.z);

          if (triggerPlace) {
            propsRef.current.onAddPanelAt(clamped.x, clamped.z);
          }
        } else {
          gestureReticle.visible = false;
        }
        requestRender();
      },

      gestureClearCursor: () => {
        const api = sceneApiRef.current;
        if (!api) return;
        api.gestureReticle.visible = false;
        gestureDragRef.current.wasPinching = false;
        gestureDragRef.current.activePanelId = null;
        api.requestRender();
      },

      applyHouseTexture: (dataUrl: string) => {
        const api = sceneApiRef.current;
        if (!api) return;
        const img = new Image();
        img.onload = () => {
          const texture = new THREE.Texture(img);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.repeat.set(1, 1);
          texture.needsUpdate = true;
          // Store texture reference for cleanup
          (api as any)._housePhotoTexture = texture;
          // Store original material references for restore
          if (!(api as any)._originalMaterials) {
            (api as any)._originalMaterials = new Map();
          }
          // Apply to all wall meshes in the house group
          api.houseGroup.traverse((child) => {
            if (child.isMesh && (child.name.startsWith('wall-') || child.name === 'stone-pier')) {
              const mesh = child as THREE.Mesh;
              const mat = mesh.material as THREE.MeshStandardMaterial;
              if (!(api as any)._originalMaterials.has(child.uuid)) {
                (api as any)._originalMaterials.set(child.uuid, mat.clone());
              }
              const newMat = mat.clone();
              newMat.map = texture;
              newMat.color.setHex(0xffffff);
              newMat.needsUpdate = true;
              mesh.material = newMat;
            }
          });
          api.requestRender();
        };
        img.src = dataUrl;
      },

      removeHouseTexture: () => {
        const api = sceneApiRef.current;
        if (!api) return;
        // Restore original materials by rebuilding the architecture
        api.rebuildArchitecture();
        const tex = (api as any)._housePhotoTexture;
        if (tex) {
          tex.dispose();
          delete (api as any)._housePhotoTexture;
        }
        api.requestRender();
      },
    }));

    // Mount WebGLRenderer & Three.js Scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // Detect software WebGL per threejs skill guidelines
      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xcbe4fa);
      scene.fog = new THREE.FogExp2(0xdbeafe, 0.0085);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        44,
        (container.clientWidth || 1280) / (container.clientHeight || 720),
        0.2,
        260
      );
      camera.position.set(...CAMERA_PRESETS.overview.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...CAMERA_PRESETS.overview.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minPolarAngle = 0.08;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.minDistance = 7.5;
      controls.maxDistance = 48;
      controls.update();

      // Lighting Rig (Key Sun + Cool Sky Hemisphere + Subtle Rim)
      const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x78716c, 0.8);
      hemiLight.position.set(0, 40, 0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.5);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
      sunLight.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 75;
      const d = 16;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
      rimLight.position.set(-18, 12, -16);
      scene.add(rimLight);

      // Visible Sun Orb & Sky Arc Indicator
      const sunOrbGeo = new THREE.SphereGeometry(1.15, 20, 20);
      const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat);
      scene.add(sunOrb);

      // Procedural Textures & Architecture
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures: ProceduralTextureSet = createProceduralTextures(maxAniso);

      // World Surroundings (rebuilt cleanly when dimensions grow/shrink)
      let surroundings: SurroundingsResult = createSurroundings(
        textures,
        propsRef.current.dimensions
      );
      scene.add(surroundings.group);

      // Rotatable House, Dimension Lines & Solar Array group
      const housePlotGroup = new THREE.Group();
      scene.add(housePlotGroup);

      let house: IndianHouseResult = createIndianHouse(
        textures,
        isSoftwareGl,
        propsRef.current.dimensions
      );
      housePlotGroup.add(house.group);

      let dimensionLines: DimensionLinesResult | null = null;
      const rebuildDimensionLabels = () => {
        if (dimensionLines) {
          housePlotGroup.remove(dimensionLines.group);
          dimensionLines.dispose();
          dimensionLines = null;
        }
        if (propsRef.current.showDimensions) {
          dimensionLines = createDimensionLines(
            propsRef.current.dimensions,
            propsRef.current.lengthUnit,
            propsRef.current.areaUnit,
            maxAniso
          );
          housePlotGroup.add(dimensionLines.group);
        }
      };
      rebuildDimensionLabels();

      const panelsContainer = new THREE.Group();
      housePlotGroup.add(panelsContainer);

      const rebuildArchitecture = () => {
        const dim = propsRef.current.dimensions;

        scene.remove(surroundings.group);
        surroundings.dispose();
        surroundings = createSurroundings(textures, dim);
        scene.add(surroundings.group);

        housePlotGroup.remove(house.group);
        house.dispose();
        house = createIndianHouse(textures, isSoftwareGl, dim);
        housePlotGroup.add(house.group);

        if (sceneApiRef.current) {
          sceneApiRef.current.roofHitPlane = house.roofHitPlane;
        }

        // Expand directional light shadow frustum if house/rooftop becomes larger
        const maxSpan = Math.max(
          dim.houseWidth,
          dim.houseLength,
          dim.rooftopWidth,
          dim.rooftopLength
        );
        const shadowD = Math.max(16, maxSpan * 1.15);
        sunLight.shadow.camera.left = -shadowD;
        sunLight.shadow.camera.right = shadowD;
        sunLight.shadow.camera.top = shadowD;
        sunLight.shadow.camera.bottom = -shadowD;
        sunLight.shadow.camera.updateProjectionMatrix();

        rebuildDimensionLabels();
      };

      // Placement Ghost Reticle (for mouse Place mode & Gesture Point mode)
      const ghostGeo = new THREE.BoxGeometry(1.15, 0.06, 2.0);
      const placementGhost = new THREE.Mesh(
        ghostGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      );
      placementGhost.visible = false;
      housePlotGroup.add(placementGhost);

      const gestureReticle = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 28),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      gestureReticle.rotation.x = -Math.PI / 2;
      gestureReticle.visible = false;
      housePlotGroup.add(gestureReticle);

      // Panel Visual Pool
      const panelVisuals = new Map<string, SolarPanelVisual>();

      const syncPanels = () => {
        const { panels: currentPanels, selectedPanelId: selId, metrics: curMetrics } =
          propsRef.current;
        const activeIds = new Set(currentPanels.map((p) => p.id));

        // Remove deleted panels
        for (const [id, vis] of panelVisuals.entries()) {
          if (!activeIds.has(id)) {
            panelsContainer.remove(vis.group);
            vis.dispose();
            panelVisuals.delete(id);
          }
        }

        // Create or update existing panels
        for (const panel of currentPanels) {
          let vis = panelVisuals.get(panel.id);
          if (!vis) {
            vis = createSolarPanelVisual(panel, textures.solarCellMap, isSoftwareGl);
            panelsContainer.add(vis.group);
            panelVisuals.set(panel.id, vis);
          }
          const shaded = curMetrics.panelDetails[panel.id]?.shadedFraction ?? 0;
          vis.update(panel, panel.id === selId, shaded);
        }
      };

      const syncSunAndHouse = () => {
        const { sunConfig: sCfg } = propsRef.current;
        housePlotGroup.rotation.y = ((180 - sCfg.roofDirectionDeg) * Math.PI) / 180;

        const sunRes = computeSunPosition(sCfg.timeOfDay, sCfg.season);
        const sunDist = 34;
        sunLight.position.copy(sunRes.direction).multiplyScalar(sunDist);
        sunOrb.position.copy(sunRes.direction).multiplyScalar(32);
        sunOrb.visible = sunRes.isDaylight;

        _sunColor.setHex(sunRes.sunColor);
        sunLight.color.copy(_sunColor);
        sunLight.intensity = sunRes.sunIntensity;
        hemiLight.intensity = sunRes.hemiIntensity;

        _skyColor.setHex(sunRes.horizonColor);
        (scene.background as THREE.Color).copy(_skyColor);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(_skyColor);
        }
      };

      // Camera smooth transition state
      let transitionActive = false;
      const targetCamPos = new THREE.Vector3();
      const targetLookAt = new THREE.Vector3();

      // Render scheduler (on-demand + paced software WebGL)
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let lastTime = performance.now();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function requestRender() {
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame((now) => {
          renderDirty = false;
          const dt = Math.min((now - lastTime) / 1000, 0.1);
          lastTime = now;

          if (transitionActive) {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 6.5, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 6.5, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 6.5, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, 6.5, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, 6.5, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, 6.5, dt);

            if (
              camera.position.distanceTo(targetCamPos) < 0.04 &&
              controls.target.distanceTo(targetLookAt) < 0.04
            ) {
              transitionActive = false;
            } else {
              renderDirty = true;
            }
          }

          controls.update();
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      const startCameraTransition = (preset: CameraPreset) => {
        const cfg = CAMERA_PRESETS[preset];
        targetCamPos.set(...cfg.pos);
        targetLookAt.set(...cfg.target);
        transitionActive = true;
        requestRender();
      };

      controls.addEventListener('start', () => {
        transitionActive = false;
      });
      controls.addEventListener('change', requestRender);

      // Mouse / Touch Interaction for Selecting, Moving, Resizing, and Placing Solar Panels
      const raycaster = new THREE.Raycaster();
      let dragState:
        | { type: 'move'; panelId: string; offsetX: number; offsetZ: number }
        | { type: 'resize'; panelId: string; centerX: number; centerZ: number }
        | null = null;
      let pointerDownPos = { x: 0, y: 0 };

      const getCanvasMouse = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        _vec2.set(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1
        );
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        pointerDownPos = { x: e.clientX, y: e.clientY };
        getCanvasMouse(e.clientX, e.clientY);
        raycaster.setFromCamera(_vec2, camera);

        const { panels: curPanels, selectedPanelId: curSel, interactionMode: mode } = propsRef.current;

        // 1. If in Place Mode, clicking on roof places a panel immediately
        if (mode === 'place') {
          const roofHits = raycaster.intersectObject(house.roofHitPlane, false);
          if (roofHits.length > 0) {
            _localPt.copy(roofHits[0].point);
            housePlotGroup.worldToLocal(_localPt);
            const clamped = clampPanelToRoof(
              _localPt.x,
              _localPt.z,
              1.15,
              2.0,
              propsRef.current.dimensions
            );
            propsRef.current.onAddPanelAt(clamped.x, clamped.z);
            return;
          }
        }

        // 2. Check corner resize handles of selected panel
        if (curSel) {
          const selVis = panelVisuals.get(curSel);
          if (selVis && selVis.handlesGroup.visible) {
            const handleHits = raycaster.intersectObjects(selVis.handlesGroup.children, false);
            if (handleHits.length > 0) {
              const p = curPanels.find((item) => item.id === curSel);
              if (p) {
                controls.enabled = false;
                dragState = { type: 'resize', panelId: p.id, centerX: p.x, centerZ: p.z };
                renderer.domElement.setPointerCapture(e.pointerId);
                return;
              }
            }
          }
        }

        // 3. Check solar panel hit proxies
        const hitMeshes = Array.from(panelVisuals.values()).map((v) => v.hitMesh);
        const panelHits = raycaster.intersectObjects(hitMeshes, false);
        if (panelHits.length > 0) {
          const hitId = panelHits[0].object.userData.panelId as string;
          const alreadySelected = hitId === curSel;
          propsRef.current.onSelectPanel(hitId);

          // Allow dragging directly if in 'move' mode OR if panel was already selected
          if (mode === 'move' || alreadySelected) {
            const panel = curPanels.find((p) => p.id === hitId);
            const roofHits = raycaster.intersectObject(house.roofHitPlane, false);
            if (panel && roofHits.length > 0) {
              _localPt.copy(roofHits[0].point);
              housePlotGroup.worldToLocal(_localPt);
              controls.enabled = false;
              dragState = {
                type: 'move',
                panelId: hitId,
                offsetX: panel.x - _localPt.x,
                offsetZ: panel.z - _localPt.z,
              };
              renderer.domElement.setPointerCapture(e.pointerId);
            }
          }
          return;
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        getCanvasMouse(e.clientX, e.clientY);
        raycaster.setFromCamera(_vec2, camera);

        if (dragState) {
          const roofHits = raycaster.intersectObject(house.roofHitPlane, false);
          if (roofHits.length > 0) {
            _localPt.copy(roofHits[0].point);
            housePlotGroup.worldToLocal(_localPt);
            const panel = propsRef.current.panels.find((p) => p.id === dragState!.panelId);
            if (!panel) return;

            if (dragState.type === 'move') {
              const clamped = clampPanelToRoof(
                _localPt.x + dragState.offsetX,
                _localPt.z + dragState.offsetZ,
                panel.width,
                panel.length,
                propsRef.current.dimensions
              );
              propsRef.current.onUpdatePanel(panel.id, clamped);
            } else if (dragState.type === 'resize') {
              const dx = Math.abs(_localPt.x - dragState.centerX) * 2;
              const dz = Math.abs(_localPt.z - dragState.centerZ) * 2;
              const newW = Number(THREE.MathUtils.clamp(dx, 0.75, 2.8).toFixed(2));
              const newL = Number(THREE.MathUtils.clamp(dz, 1.0, 3.0).toFixed(2));
              const clamped = clampPanelToRoof(
                panel.x,
                panel.z,
                newW,
                newL,
                propsRef.current.dimensions
              );
              propsRef.current.onUpdatePanel(panel.id, {
                width: newW,
                length: newL,
                x: clamped.x,
                z: clamped.z,
              });
            }
          }
          return;
        }

        // Hover preview in Place Mode
        if (propsRef.current.interactionMode === 'place') {
          const roofHits = raycaster.intersectObject(house.roofHitPlane, false);
          if (roofHits.length > 0) {
            _localPt.copy(roofHits[0].point);
            housePlotGroup.worldToLocal(_localPt);
            const clamped = clampPanelToRoof(
              _localPt.x,
              _localPt.z,
              1.15,
              2.0,
              propsRef.current.dimensions
            );
            placementGhost.visible = true;
            placementGhost.position.set(clamped.x, ROOF_Y + 0.16, clamped.z);
            renderer.domElement.style.cursor = 'crosshair';
            requestRender();
            return;
          }
        }
        placementGhost.visible = false;

        // Cursor hint over panels
        const hitMeshes = Array.from(panelVisuals.values()).map((v) => v.hitMesh);
        const hoverHits = raycaster.intersectObjects(hitMeshes, false);
        renderer.domElement.style.cursor = hoverHits.length > 0 ? 'pointer' : 'grab';
      };

      const onPointerUp = (e: PointerEvent) => {
        if (dragState) {
          dragState = null;
          controls.enabled = true;
          try {
            renderer.domElement.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          return;
        }

        // Click on empty background/house deselects panel
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dist < 5 && propsRef.current.interactionMode !== 'place') {
          getCanvasMouse(e.clientX, e.clientY);
          raycaster.setFromCamera(_vec2, camera);
          const hitMeshes = Array.from(panelVisuals.values()).map((v) => v.hitMesh);
          const panelHits = raycaster.intersectObjects(hitMeshes, false);
          if (panelHits.length === 0 && propsRef.current.selectedPanelId) {
            propsRef.current.onSelectPanel(null);
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Resize observer for responsive embedding in any iframe/container
      const resizeObserver = new ResizeObserver(() => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w === 0 || h === 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      });
      resizeObserver.observe(container);

      sceneApiRef.current = {
        camera,
        controls,
        requestRender,
        startCameraTransition,
        syncPanels,
        syncSunAndHouse,
        rebuildArchitecture,
        rebuildDimensionLabels,
        houseGroup: housePlotGroup,
        roofHitPlane: house.roofHitPlane,
        raycaster,
        panelVisuals,
        placementGhost,
        gestureReticle,
      };

      // Initial sync & shader warm-up
      syncSunAndHouse();
      syncPanels();
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      requestRender();

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        controls.dispose();
        for (const vis of panelVisuals.values()) vis.dispose();
        panelVisuals.clear();
        if (dimensionLines) dimensionLines.dispose();
        house.dispose();
        surroundings.dispose();
        textures.dispose();
        sunOrbGeo.dispose();
        sunOrbMat.dispose();
        ghostGeo.dispose();
        (placementGhost.material as THREE.Material).dispose();
        gestureReticle.geometry.dispose();
        (gestureReticle.material as THREE.Material).dispose();
        (scene.environment as THREE.Texture | null)?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        sceneApiRef.current = null;
      };
    }, []);

    // Rebuild 3D house & surroundings whenever building dimensions change
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.rebuildArchitecture();
      api.requestRender();
    }, [dimensions]);

    // Update 3D dimension labels whenever unit or visibility toggles
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.rebuildDimensionLabels();
      api.requestRender();
    }, [lengthUnit, areaUnit, showDimensions]);

    // Re-sync panels & sun whenever React state changes
    useEffect(() => {
      const api = sceneApiRef.current;
      if (!api) return;
      api.syncSunAndHouse();
      api.syncPanels();
      if (interactionMode !== 'place') {
        api.placementGhost.visible = false;
      }
      api.requestRender();
    }, [panels, selectedPanelId, sunConfig, metrics, interactionMode]);

    return (
      <div className="relative w-full h-full overflow-hidden bg-slate-900">
        <div ref={mountRef} className="w-full h-full" />
        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-slate-100 p-6 text-center z-20">
            <div className="max-w-sm space-y-2">
              <p className="font-display text-base font-medium">3D Graphics Context Paused</p>
              <p className="text-sm text-slate-400">
                WebGL resources were reclaimed by the browser. Reload the viewport to restore the 3D scene.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
