import * as THREE from 'three';

export interface ProceduralTextureSet {
  solarCellMap: THREE.CanvasTexture;
  terraceTileMap: THREE.CanvasTexture;
  stoneCladdingMap: THREE.CanvasTexture;
  drivewayPaverMap: THREE.CanvasTexture;
  compassRoseMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Deep Blue Monocrystalline Solar Cell Texture
  const solarCanvas = document.createElement('canvas');
  solarCanvas.width = 512;
  solarCanvas.height = 1024;
  const sCtx = solarCanvas.getContext('2d')!;

  // Back-sheet white/silver base
  sCtx.fillStyle = '#e2e8f0';
  sCtx.fillRect(0, 0, 512, 1024);

  const cols = 6;
  const rows = 12;
  const pad = 10;
  const cellW = (512 - pad * 2) / cols;
  const cellH = (1024 - pad * 2) / rows;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * cellW + gap / 2;
      const y = pad + r * cellH + gap / 2;
      const w = cellW - gap;
      const h = cellH - gap;

      // Subtle cell-to-cell monocrystalline variation
      const grad = sCtx.createLinearGradient(x, y, x + w, y + h);
      const shift = ((r * 7 + c * 13) % 5) * 3;
      grad.addColorStop(0, `rgb(${12 + shift}, ${42 + shift}, ${112 + shift})`);
      grad.addColorStop(0.5, `rgb(${18 + shift}, ${62 + shift}, ${148 + shift})`);
      grad.addColorStop(1, `rgb(${10 + shift}, ${36 + shift}, ${98 + shift})`);

      // Draw chamfered monocrystalline wafer cell
      const ch = 6;
      sCtx.fillStyle = grad;
      sCtx.beginPath();
      sCtx.moveTo(x + ch, y);
      sCtx.lineTo(x + w - ch, y);
      sCtx.lineTo(x + w, y + ch);
      sCtx.lineTo(x + w, y + h - ch);
      sCtx.lineTo(x + w - ch, y + h);
      sCtx.lineTo(x + ch, y + h);
      sCtx.lineTo(x, y + h - ch);
      sCtx.lineTo(x, y + ch);
      sCtx.closePath();
      sCtx.fill();

      // Fine horizontal silver fingers
      sCtx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
      sCtx.lineWidth = 0.8;
      for (let f = 1; f < 8; f++) {
        const fy = y + (h / 8) * f;
        sCtx.beginPath();
        sCtx.moveTo(x + 2, fy);
        sCtx.lineTo(x + w - 2, fy);
        sCtx.stroke();
      }

      // Vertical silver busbars (3 per cell)
      sCtx.fillStyle = 'rgba(226, 232, 240, 0.65)';
      for (const frac of [0.22, 0.5, 0.78]) {
        sCtx.fillRect(x + w * frac - 0.9, y, 1.8, h);
      }
    }
  }

  const solarCellMap = new THREE.CanvasTexture(solarCanvas);
  solarCellMap.colorSpace = THREE.SRGBColorSpace;
  solarCellMap.anisotropy = maxAnisotropy;

  // 2. Cool-Roof Indian Terrace Tile Texture
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 512;
  tileCanvas.height = 512;
  const tCtx = tileCanvas.getContext('2d')!;
  tCtx.fillStyle = '#ddd4c6';
  tCtx.fillRect(0, 0, 512, 512);

  const tGrid = 8;
  const tSize = 512 / tGrid;
  for (let r = 0; r < tGrid; r++) {
    for (let c = 0; c < tGrid; c++) {
      const shade = 216 + ((r * 19 + c * 31) % 14) - 7;
      tCtx.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade - 12})`;
      tCtx.fillRect(c * tSize + 2, r * tSize + 2, tSize - 4, tSize - 4);
    }
  }
  const terraceTileMap = new THREE.CanvasTexture(tileCanvas);
  terraceTileMap.colorSpace = THREE.SRGBColorSpace;
  terraceTileMap.wrapS = THREE.RepeatWrapping;
  terraceTileMap.wrapT = THREE.RepeatWrapping;
  terraceTileMap.repeat.set(5, 4);
  terraceTileMap.anisotropy = maxAnisotropy;

  // 3. Modern Indian Slate/Sandstone Cladding Texture
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const stCtx = stoneCanvas.getContext('2d')!;
  stCtx.fillStyle = '#524c46';
  stCtx.fillRect(0, 0, 512, 512);

  const rowsS = 16;
  const rH = 512 / rowsS;
  for (let r = 0; r < rowsS; r++) {
    let xCursor = (r % 2) * -48;
    while (xCursor < 512) {
      const bW = 72 + ((r * 23 + Math.abs(xCursor) * 7) % 56);
      const base = 92 + ((r * 17 + Math.abs(xCursor) * 11) % 34);
      stCtx.fillStyle = `rgb(${base + 14}, ${base + 6}, ${base - 4})`;
      stCtx.fillRect(xCursor + 2, r * rH + 2, bW - 4, rH - 4);
      xCursor += bW;
    }
  }
  const stoneCladdingMap = new THREE.CanvasTexture(stoneCanvas);
  stoneCladdingMap.colorSpace = THREE.SRGBColorSpace;
  stoneCladdingMap.wrapS = THREE.RepeatWrapping;
  stoneCladdingMap.wrapT = THREE.RepeatWrapping;
  stoneCladdingMap.repeat.set(2, 3);
  stoneCladdingMap.anisotropy = maxAnisotropy;

  // 4. Interlocking Driveway Paver Texture
  const paverCanvas = document.createElement('canvas');
  paverCanvas.width = 512;
  paverCanvas.height = 512;
  const pCtx = paverCanvas.getContext('2d')!;
  pCtx.fillStyle = '#6b7280';
  pCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 6; c++) {
      const offset = (r % 2) * 42;
      const tone = 136 + ((r * 13 + c * 29) % 24);
      pCtx.fillStyle = `rgb(${tone}, ${tone - 3}, ${tone - 6})`;
      pCtx.fillRect((c * 85 + offset) % 512, r * 42 + 2, 81, 38);
    }
  }
  const drivewayPaverMap = new THREE.CanvasTexture(paverCanvas);
  drivewayPaverMap.colorSpace = THREE.SRGBColorSpace;
  drivewayPaverMap.wrapS = THREE.RepeatWrapping;
  drivewayPaverMap.wrapT = THREE.RepeatWrapping;
  drivewayPaverMap.repeat.set(2, 4);
  drivewayPaverMap.anisotropy = maxAnisotropy;

  // 5. Compass Rose Ground Ring Texture
  const compCanvas = document.createElement('canvas');
  compCanvas.width = 1024;
  compCanvas.height = 1024;
  const cCtx = compCanvas.getContext('2d')!;
  cCtx.clearRect(0, 0, 1024, 1024);

  const cx = 512;
  const cy = 512;
  const radius = 455;

  // Outer dashed degree ring
  cCtx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  cCtx.lineWidth = 4;
  cCtx.setLineDash([14, 14]);
  cCtx.beginPath();
  cCtx.arc(cx, cy, radius, 0, Math.PI * 2);
  cCtx.stroke();
  cCtx.setLineDash([]);

  // Cardinal tick marks and labels:
  // On ground plane rotated -PI/2 around X:
  // Canvas Top (y=0) maps to -Z (North), Bottom maps to +Z (South), Right maps to +X (East), Left maps to -X (West)
  const cardinals = [
    { label: 'N', x: cx, y: cy - radius - 26, color: '#ef4444' },
    { label: 'S', x: cx, y: cy + radius + 30, color: '#f59e0b' },
    { label: 'E', x: cx + radius + 28, y: cy + 12, color: '#e2e8f0' },
    { label: 'W', x: cx - radius - 28, y: cy + 12, color: '#e2e8f0' },
  ];

  cCtx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  cCtx.textAlign = 'center';
  cCtx.textBaseline = 'middle';
  for (const card of cardinals) {
    cCtx.fillStyle = card.color;
    cCtx.fillText(card.label, card.x, card.y);
  }

  const compassRoseMap = new THREE.CanvasTexture(compCanvas);
  compassRoseMap.colorSpace = THREE.SRGBColorSpace;
  compassRoseMap.anisotropy = maxAnisotropy;

  return {
    solarCellMap,
    terraceTileMap,
    stoneCladdingMap,
    drivewayPaverMap,
    compassRoseMap,
    dispose: () => {
      solarCellMap.dispose();
      terraceTileMap.dispose();
      stoneCladdingMap.dispose();
      drivewayPaverMap.dispose();
      compassRoseMap.dispose();
    },
  };
}
