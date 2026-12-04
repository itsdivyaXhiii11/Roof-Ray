import { useCallback, useEffect, useRef, useState } from "react";
import "./HomeImageUpload.css";

/* ── Helper: load image file as data URL ── */
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ── Generate a sample house image on canvas ── */
const SAMPLE_HOUSES = {
  house: {
    label: "Sample House",
    icon: "🏡",
    draw: (ctx, w, h) => {
      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
      sky.addColorStop(0, "#87CEEB");
      sky.addColorStop(1, "#d4e7f7");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Ground
      ctx.fillStyle = "#7cb342";
      ctx.fillRect(0, h * 0.7, w, h * 0.3);
      ctx.fillStyle = "#689f38";
      ctx.fillRect(0, h * 0.7, w, 4);

      // Sun
      ctx.fillStyle = "#fdd835";
      ctx.beginPath();
      ctx.arc(w * 0.85, h * 0.12, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff9c4";
      ctx.beginPath();
      ctx.arc(w * 0.85, h * 0.12, 36, 0, Math.PI * 2);
      ctx.globalAlpha = 0.15;
      ctx.fill();
      ctx.globalAlpha = 1;

      // House body
      ctx.fillStyle = "#f5e6cc";
      ctx.fillRect(w * 0.25, h * 0.4, w * 0.5, h * 0.35);
      ctx.strokeStyle = "#c4a882";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.25, h * 0.4, w * 0.5, h * 0.35);

      // Roof
      ctx.fillStyle = "#8d6e63";
      ctx.beginPath();
      ctx.moveTo(w * 0.18, h * 0.42);
      ctx.lineTo(w * 0.5, h * 0.18);
      ctx.lineTo(w * 0.82, h * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6d4c41";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Roof tiles texture
      ctx.strokeStyle = "#795548";
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 6; i++) {
        const y = h * 0.22 + i * (h * 0.035);
        ctx.beginPath();
        ctx.moveTo(w * 0.22 + i * 8, y);
        ctx.lineTo(w * 0.78 - i * 8, y);
        ctx.stroke();
      }

      // Door
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(w * 0.43, h * 0.58, w * 0.14, h * 0.17);
      ctx.fillStyle = "#fbc02d";
      ctx.beginPath();
      ctx.arc(w * 0.54, h * 0.67, 3, 0, Math.PI * 2);
      ctx.fill();

      // Windows
      ctx.fillStyle = "#bbdefb";
      ctx.strokeStyle = "#5d4037";
      ctx.lineWidth = 2;
      // Left window
      ctx.fillRect(w * 0.29, h * 0.48, w * 0.1, w * 0.08);
      ctx.strokeRect(w * 0.29, h * 0.48, w * 0.1, w * 0.08);
      ctx.beginPath();
      ctx.moveTo(w * 0.34, h * 0.48);
      ctx.lineTo(w * 0.34, h * 0.48 + w * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.29, h * 0.48 + w * 0.04);
      ctx.lineTo(w * 0.39, h * 0.48 + w * 0.04);
      ctx.stroke();
      // Right window
      ctx.fillRect(w * 0.61, h * 0.48, w * 0.1, w * 0.08);
      ctx.strokeRect(w * 0.61, h * 0.48, w * 0.1, w * 0.08);
      ctx.beginPath();
      ctx.moveTo(w * 0.66, h * 0.48);
      ctx.lineTo(w * 0.66, h * 0.48 + w * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.61, h * 0.48 + w * 0.04);
      ctx.lineTo(w * 0.71, h * 0.48 + w * 0.04);
      ctx.stroke();

      // Chimney
      ctx.fillStyle = "#795548";
      ctx.fillRect(w * 0.68, h * 0.2, w * 0.08, h * 0.12);
      ctx.fillStyle = "#8d6e63";
      ctx.fillRect(w * 0.66, h * 0.19, w * 0.12, h * 0.03);

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.arc(w * 0.2, h * 0.1, 20, 0, Math.PI * 2);
      ctx.arc(w * 0.24, h * 0.08, 16, 0, Math.PI * 2);
      ctx.arc(w * 0.28, h * 0.1, 18, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  villa: {
    label: "Sample Villa",
    icon: "🏘️",
    draw: (ctx, w, h) => {
      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
      sky.addColorStop(0, "#4fc3f7");
      sky.addColorStop(1, "#e1f5fe");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Ground with grass
      ctx.fillStyle = "#66bb6a";
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = "#43a047";
      ctx.fillRect(0, h * 0.72, w, 3);

      // Pathway
      ctx.fillStyle = "#bcaaa4";
      ctx.beginPath();
      ctx.moveTo(w * 0.45, h);
      ctx.lineTo(w * 0.55, h);
      ctx.lineTo(w * 0.52, h * 0.72);
      ctx.lineTo(w * 0.48, h * 0.72);
      ctx.closePath();
      ctx.fill();

      // Sun
      ctx.fillStyle = "#ffeb3b";
      ctx.beginPath();
      ctx.arc(w * 0.88, h * 0.1, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff9c4";
      ctx.beginPath();
      ctx.arc(w * 0.88, h * 0.1, 32, 0, Math.PI * 2);
      ctx.globalAlpha = 0.12;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Main house body
      ctx.fillStyle = "#efebe9";
      ctx.fillRect(w * 0.22, h * 0.38, w * 0.56, h * 0.38);
      ctx.strokeStyle = "#bcaaa4";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.22, h * 0.38, w * 0.56, h * 0.38);

      // Slanted roof
      ctx.fillStyle = "#a1887f";
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h * 0.4);
      ctx.lineTo(w * 0.5, h * 0.15);
      ctx.lineTo(w * 0.85, h * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8d6e63";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Roof tiles
      ctx.strokeStyle = "#8d6e63";
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 7; i++) {
        const y = h * 0.19 + i * (h * 0.032);
        ctx.beginPath();
        ctx.moveTo(w * 0.19 + i * 6, y);
        ctx.lineTo(w * 0.81 - i * 6, y);
        ctx.stroke();
      }

      // Garage (side extension)
      ctx.fillStyle = "#d7ccc8";
      ctx.fillRect(w * 0.7, h * 0.5, w * 0.12, h * 0.26);
      ctx.strokeStyle = "#bcaaa4";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w * 0.7, h * 0.5, w * 0.12, h * 0.26);
      // Garage roof
      ctx.fillStyle = "#a1887f";
      ctx.beginPath();
      ctx.moveTo(w * 0.68, h * 0.52);
      ctx.lineTo(w * 0.76, h * 0.42);
      ctx.lineTo(w * 0.84, h * 0.52);
      ctx.closePath();
      ctx.fill();

      // Main door
      ctx.fillStyle = "#6d4c41";
      ctx.fillRect(w * 0.44, h * 0.58, w * 0.12, h * 0.18);
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.arc(w * 0.535, h * 0.67, 3, 0, Math.PI * 2);
      ctx.fill();

      // Windows
      ctx.fillStyle = "#e3f2fd";
      ctx.strokeStyle = "#5d4037";
      ctx.lineWidth = 1.5;
      const winW = w * 0.09;
      const winH = h * 0.1;
      // Left windows
      ctx.fillRect(w * 0.26, h * 0.46, winW, winH);
      ctx.strokeRect(w * 0.26, h * 0.46, winW, winH);
      ctx.beginPath();
      ctx.moveTo(w * 0.26 + winW / 2, h * 0.46);
      ctx.lineTo(w * 0.26 + winW / 2, h * 0.46 + winH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.26, h * 0.46 + winH / 2);
      ctx.lineTo(w * 0.26 + winW, h * 0.46 + winH / 2);
      ctx.stroke();
      // Right windows
      ctx.fillRect(w * 0.56, h * 0.46, winW, winH);
      ctx.strokeRect(w * 0.56, h * 0.46, winW, winH);
      ctx.beginPath();
      ctx.moveTo(w * 0.56 + winW / 2, h * 0.46);
      ctx.lineTo(w * 0.56 + winW / 2, h * 0.46 + winH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.56, h * 0.46 + winH / 2);
      ctx.lineTo(w * 0.56 + winW, h * 0.46 + winH / 2);
      ctx.stroke();

      // Fence
      ctx.strokeStyle = "#8d6e63";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.7);
      ctx.lineTo(w * 0.1, h * 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.9, h * 0.7);
      ctx.lineTo(w * 0.9, h * 0.9);
      ctx.stroke();
      ctx.strokeStyle = "#a1887f";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.75);
      ctx.lineTo(w * 0.9, h * 0.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.82);
      ctx.lineTo(w * 0.9, h * 0.82);
      ctx.stroke();

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.arc(w * 0.15, h * 0.08, 18, 0, Math.PI * 2);
      ctx.arc(w * 0.19, h * 0.06, 14, 0, Math.PI * 2);
      ctx.arc(w * 0.23, h * 0.08, 16, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  apartment: {
    label: "Sample Apartment",
    icon: "🏢",
    draw: (ctx, w, h) => {
      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, "#90caf9");
      sky.addColorStop(1, "#e3f2fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Ground
      ctx.fillStyle = "#78909c";
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
      ctx.fillStyle = "#607d8b";
      ctx.fillRect(0, h * 0.78, w, 3);

      // Sun
      ctx.fillStyle = "#fdd835";
      ctx.beginPath();
      ctx.arc(w * 0.12, h * 0.1, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff9c4";
      ctx.beginPath();
      ctx.arc(w * 0.12, h * 0.1, 30, 0, Math.PI * 2);
      ctx.globalAlpha = 0.1;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Building body
      ctx.fillStyle = "#b0bec5";
      ctx.fillRect(w * 0.2, h * 0.15, w * 0.6, h * 0.65);
      ctx.strokeStyle = "#90a4ae";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.2, h * 0.15, w * 0.6, h * 0.65);

      // Flat roof
      ctx.fillStyle = "#78909c";
      ctx.fillRect(w * 0.17, h * 0.13, w * 0.66, h * 0.04);

      // Floor lines
      ctx.strokeStyle = "#90a4ae";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = h * 0.15 + i * (h * 0.15);
        ctx.beginPath();
        ctx.moveTo(w * 0.2, y);
        ctx.lineTo(w * 0.8, y);
        ctx.stroke();
      }

      // Windows grid
      ctx.fillStyle = "#e3f2fd";
      ctx.strokeStyle = "#546e7a";
      ctx.lineWidth = 1;
      const winW2 = w * 0.07;
      const winH2 = h * 0.08;
      for (let floor = 0; floor < 4; floor++) {
        for (let col = 0; col < 4; col++) {
          const wx = w * 0.24 + col * (w * 0.14);
          const wy = h * 0.17 + floor * (h * 0.15);
          ctx.fillRect(wx, wy, winW2, winH2);
          ctx.strokeRect(wx, wy, winW2, winH2);
          // Window cross
          ctx.beginPath();
          ctx.moveTo(wx + winW2 / 2, wy);
          ctx.lineTo(wx + winW2 / 2, wy + winH2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(wx, wy + winH2 / 2);
          ctx.lineTo(wx + winW2, wy + winH2 / 2);
          ctx.stroke();
        }
      }

      // Entrance
      ctx.fillStyle = "#455a64";
      ctx.fillRect(w * 0.42, h * 0.68, w * 0.16, h * 0.12);
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.arc(w * 0.545, h * 0.74, 3, 0, Math.PI * 2);
      ctx.fill();

      // Staircase / balcony on roof
      ctx.fillStyle = "#90a4ae";
      ctx.fillRect(w * 0.35, h * 0.06, w * 0.12, h * 0.07);
      ctx.fillRect(w * 0.55, h * 0.08, w * 0.08, h * 0.05);

      // Water tank on roof
      ctx.fillStyle = "#78909c";
      ctx.fillRect(w * 0.65, h * 0.07, w * 0.08, h * 0.06);
      ctx.fillStyle = "#90a4ae";
      ctx.fillRect(w * 0.64, h * 0.06, w * 0.1, h * 0.02);

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.06, 16, 0, Math.PI * 2);
      ctx.arc(w * 0.84, h * 0.04, 12, 0, Math.PI * 2);
      ctx.arc(w * 0.88, h * 0.06, 14, 0, Math.PI * 2);
      ctx.fill();
    },
  },
};

/* ── Generate a sample house image as data URL ── */
function generateSampleImage(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 500;
  const ctx = canvas.getContext("2d");
  const sample = SAMPLE_HOUSES[type];
  if (!sample) return null;
  sample.draw(ctx, 800, 500);
  return canvas.toDataURL("image/png");
}

/* ── Helper: draw overlay grid on canvas ── */
function drawRoofOverlay(ctx, img, roofPoints) {
  const { width, height } = ctx.canvas;
  ctx.drawImage(img, 0, 0, width, height);

  if (roofPoints.length < 2) return;

  // Semi-transparent overlay
  ctx.fillStyle = "rgba(232, 145, 42, 0.12)";
  ctx.fillRect(0, 0, width, height);

  // Draw roof polygon
  ctx.beginPath();
  ctx.moveTo(roofPoints[0].x, roofPoints[0].y);
  for (let i = 1; i < roofPoints.length; i++) {
    ctx.lineTo(roofPoints[i].x, roofPoints[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(37, 99, 235, 0.15)";
  ctx.fill();
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 4]);
  ctx.stroke();

  // Solar panel previews on roof
  const centerX = roofPoints.reduce((s, p) => s + p.x, 0) / roofPoints.length;
  const centerY = roofPoints.reduce((s, p) => s + p.y, 0) / roofPoints.length;
  const panelW = 60;
  const panelH = 100;
  const cols = 3;
  const rows = 2;
  const startX = centerX - (cols * panelW) / 2;
  const startY = centerY - (rows * panelH) / 2;

  ctx.setLineDash([]);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = startX + c * (panelW + 6);
      const py = startY + r * (panelH + 6);
      ctx.fillStyle = "rgba(30, 64, 175, 0.6)";
      ctx.fillRect(px, py, panelW, panelH);
      ctx.strokeStyle = "#1e40af";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px, py, panelW, panelH);
      // Cell grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 0.5;
      for (let cell = 1; cell < 6; cell++) {
        ctx.beginPath();
        ctx.moveTo(px + (panelW / 6) * cell, py);
        ctx.lineTo(px + (panelW / 6) * cell, py + panelH);
        ctx.stroke();
      }
      for (let cell = 1; cell < 10; cell++) {
        ctx.beginPath();
        ctx.moveTo(px, py + (panelH / 10) * cell);
        ctx.lineTo(px + panelW, py + (panelH / 10) * cell);
        ctx.stroke();
      }
    }
  }

  // Sun burst effect
  const grad = ctx.createRadialGradient(width - 60, 60, 10, width - 60, 60, 120);
  grad.addColorStop(0, "rgba(251, 191, 36, 0.3)");
  grad.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(width - 180, 0, 180, 180);

  // Sun icon
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(width - 60, 60, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(width - 60, 60, 16, 0, Math.PI * 2);
  ctx.fill();
}

/* ── Sample roof presets for demo ── */
const ROOF_PRESETS = [
  {
    id: "flat",
    label: "Flat Roof",
    icon: "🏢",
    points: [
      { x: 0.15, y: 0.35 },
      { x: 0.85, y: 0.35 },
      { x: 0.85, y: 0.65 },
      { x: 0.15, y: 0.65 },
    ],
  },
  {
    id: "slanted",
    label: "Slanted Roof",
    icon: "🏠",
    points: [
      { x: 0.1, y: 0.55 },
      { x: 0.5, y: 0.2 },
      { x: 0.9, y: 0.55 },
      { x: 0.85, y: 0.7 },
      { x: 0.15, y: 0.7 },
    ],
  },
  {
    id: "lshape",
    label: "L-Shaped Roof",
    icon: "🏘️",
    points: [
      { x: 0.1, y: 0.35 },
      { x: 0.6, y: 0.35 },
      { x: 0.6, y: 0.5 },
      { x: 0.85, y: 0.5 },
      { x: 0.85, y: 0.7 },
      { x: 0.1, y: 0.7 },
    ],
  },
];

export default function HomeImageUpload({ onNavigate }) {
  const [image, setImage] = useState(null);
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [step, setStep] = useState("upload"); // upload | markup | preview | done
  const [roofPreset, setRoofPreset] = useState(null);
  const [roofPoints, setRoofPoints] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showViews, setShowViews] = useState(false);
  const [activeView, setActiveView] = useState("front");
  const [solarDetails, setSolarDetails] = useState(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const imageRef = useRef(null);

  // Handle file upload
  const handleFile = useCallback(async (file) => {
    if (!file) return;
    // Allow sample images (generated via data URL) or real uploaded images
    if (typeof file === "string") {
      // It's a data URL from generateSampleImage
      setImage(null);
      setImageDataUrl(file);
      setStep("markup");
      setRoofPreset(null);
      setRoofPoints([]);
      return;
    }
    if (!file.type.startsWith("image/")) return;
    const dataUrl = await fileToDataURL(file);
    setImage(file);
    setImageDataUrl(dataUrl);
    setStep("markup");
    setRoofPreset(null);
    setRoofPoints([]);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  // Apply roof preset
  useEffect(() => {
    if (!roofPreset || !canvasRef.current || !imageDataUrl) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      const container = containerRef.current;
      const maxW = container?.clientWidth || 800;
      const maxH = container?.clientHeight || 500;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxW) { h = (h * maxW) / w; w = maxW; }
      if (h > maxH) { w = (w * maxH) / h; h = maxH; }
      canvas.width = w;
      canvas.height = h;
      const pts = roofPreset.points.map((p) => ({
        x: p.x * w,
        y: p.y * h,
      }));
      setRoofPoints(pts);
      drawRoofOverlay(ctx, img, pts);
    };
    img.src = imageDataUrl;
  }, [roofPreset, imageDataUrl]);

  // Redraw when points change
  useEffect(() => {
    if (!canvasRef.current || !imageDataUrl || roofPoints.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => drawRoofOverlay(ctx, img, roofPoints);
    img.src = imageDataUrl;
  }, [roofPoints, imageDataUrl]);

  // Canvas click to add custom points
  const handleCanvasClick = useCallback(
    (e) => {
      if (roofPreset) return; // Don't allow manual editing when preset is applied
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setRoofPoints((prev) => [...prev, { x, y }]);
    },
    [roofPreset]
  );

  const clearRoofPoints = useCallback(() => {
    setRoofPoints([]);
    setRoofPreset(null);
    if (canvasRef.current && imageDataUrl) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = imageDataUrl;
    }
  }, [imageDataUrl]);

  // Generate solar estimate based on roof
  const handleGenerateSolarView = useCallback(() => {
    setSolarDetails({
      panels: 6,
      capacity: 3.0,
      dailyGen: 12.6,
      annualGen: 4599,
      savings: 32193,
      payback: 4.2,
      co2: 3.8,
    });
    setStep("done");
    setShowViews(true);
  }, []);

  const handleReset = useCallback(() => {
    setImage(null);
    setImageDataUrl(null);
    setStep("upload");
    setRoofPreset(null);
    setRoofPoints([]);
    setShowViews(false);
    setSolarDetails(null);
  }, []);

  const handleGoTo3D = useCallback(() => {
    onNavigate("solar3d");
  }, [onNavigate]);

  return (
    <div className="hiu-page">
      {/* ── Step 1: Upload ── */}
      {step === "upload" && (
        <div className="hiu-container">
          <div className="hiu-header animate-in">
            <h1 className="hiu-title">
              🏠 Upload Your Home
            </h1>
            <p className="hiu-subtitle">
              Take a photo of your house and we'll show you how solar panels would look on your roof.
            </p>
          </div>

          <div
            className={`hiu-dropzone animate-in stagger-1 ${isDrawing ? "hiu-dragover" : ""}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragEnter={() => setIsDrawing(true)}
            onDragLeave={() => setIsDrawing(false)}
          >
            <div className="hiu-dropzone-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                <rect x="8" y="16" width="48" height="36" rx="6" stroke="#2563eb" strokeWidth="2.5" fill="rgba(37,99,235,0.06)" />
                <circle cx="26" cy="30" r="6" stroke="#2563eb" strokeWidth="2" fill="rgba(37,99,235,0.1)" />
                <path d="M8 44l12-12 8 8 8-8 12 12" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M38 16V8M42 12l-4-4-4 4" stroke="#e8912a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="48" cy="12" r="10" fill="rgba(232,145,42,0.12)" />
                <circle cx="48" cy="12" r="5" fill="#fbbf24" />
              </svg>
            </div>
            <h3 className="hiu-dropzone-text">
              Drop your home photo here
            </h3>
            <p className="hiu-dropzone-hint">
              or click to browse · JPG, PNG, WEBP
            </p>
            <label className="hiu-browse-btn">
              Choose Photo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleFile(e.target.files[0]);
                }}
                hidden
              />
            </label>
          </div>

          <div className="hiu-samples animate-in stagger-2">
            <p className="hiu-samples-label">Don't have a photo? Try a sample:</p>
            <div className="hiu-sample-grid">
              <button className="hiu-sample-card" onClick={() => handleFile(generateSampleImage("house"))}>
                <div className="hiu-sample-preview" style={{
                  background: "linear-gradient(135deg, #e8f0fe, #f0e8ff)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 40,
                }}>
                  🏡
                </div>
                <span>Sample House</span>
              </button>
              <button className="hiu-sample-card" onClick={() => handleFile(generateSampleImage("villa"))}>
                <div className="hiu-sample-preview" style={{
                  background: "linear-gradient(135deg, #fef3e2, #e8f5ee)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 40,
                }}>
                  🏘️
                </div>
                <span>Sample Villa</span>
              </button>
              <button className="hiu-sample-card" onClick={() => handleFile(generateSampleImage("apartment"))}>
                <div className="hiu-sample-preview" style={{
                  background: "linear-gradient(135deg, #e8f5ee, #fef3e2)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 40,
                }}>
                  🏢
                </div>
                <span>Sample Apartment</span>
              </button>
            </div>
          </div>

          <div className="hiu-how-it-works animate-in stagger-3">
            <h3>How It Works</h3>
            <div className="hiu-steps">
              <div className="hiu-step">
                <div className="hiu-step-num">1</div>
                <div className="hiu-step-content">
                  <b>Upload Photo</b>
                  <span>Take or upload a picture of your home</span>
                </div>
              </div>
              <div className="hiu-step">
                <div className="hiu-step-num">2</div>
                <div className="hiu-step-content">
                  <b>Mark Your Roof</b>
                  <span>Select your roof shape or draw it manually</span>
                </div>
              </div>
              <div className="hiu-step">
                <div className="hiu-step-num">3</div>
                <div className="hiu-step-content">
                  <b>See Solar Views</b>
                  <span>Preview solar panels on your roof with estimates</span>
                </div>
              </div>
              <div className="hiu-step">
                <div className="hiu-step-num">4</div>
                <div className="hiu-step-content">
                  <b>Explore in 3D</b>
                  <span>Go to the 3D Visualiser for full interaction</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Step 2: Markup ── */}
      {step === "markup" && (
        <div className="hiu-container">
          <div className="hiu-header animate-in">
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <button className="hiu-back-btn" onClick={handleReset}>
                ← Back
              </button>
              <h1 className="hiu-title" style={{ margin: 0, fontSize: 24 }}>
                Mark Your Roof
              </h1>
            </div>
            <p className="hiu-subtitle">
              Select your roof type below, or click on the image to mark the roof corners manually.
            </p>
          </div>

          {/* Roof Presets */}
          <div className="hiu-presets animate-in stagger-1">
            <span className="hiu-presets-label">Choose your roof type:</span>
            <div className="hiu-preset-grid">
              {ROOF_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  className={`hiu-preset-btn ${roofPreset?.id === preset.id ? "active" : ""}`}
                  onClick={() => setRoofPreset(preset)}
                >
                  <span className="hiu-preset-icon">{preset.icon}</span>
                  <span>{preset.label}</span>
                </button>
              ))}
              <button
                className={`hiu-preset-btn ${!roofPreset && roofPoints.length > 0 ? "active" : ""}`}
                onClick={clearRoofPoints}
              >
                <span className="hiu-preset-icon">✏️</span>
                <span>Draw Manually</span>
              </button>
            </div>
          </div>

          {/* Image Canvas */}
          <div className="hiu-canvas-wrap animate-in stagger-2" ref={containerRef}>
            {imageDataUrl && (
              <img
                ref={imageRef}
                src={imageDataUrl}
                alt="Your home"
                style={{ display: "none" }}
              />
            )}
            <canvas
              ref={canvasRef}
              className="hiu-canvas"
              onClick={handleCanvasClick}
            />
            {!roofPreset && roofPoints.length > 0 && (
              <div className="hiu-canvas-hint">
                {roofPoints.length < 3
                  ? `Click ${3 - roofPoints.length} more corner${3 - roofPoints.length > 1 ? "s" : ""} to mark the roof`
                  : "Roof marked! You can add more points or click 'See Solar View'"}
              </div>
            )}
            {!roofPreset && roofPoints.length === 0 && (
              <div className="hiu-canvas-hint">
                Click on the corners of your roof in the image above
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="hiu-actions animate-in stagger-3">
            <button className="gov-btn-outline" onClick={handleReset}>
              Upload Different Photo
            </button>
            <button
              className="gov-btn"
              onClick={handleGenerateSolarView}
              disabled={roofPoints.length < 3 && !roofPreset}
              style={{
                opacity: roofPoints.length < 3 && !roofPreset ? 0.5 : 1,
                cursor: roofPoints.length < 3 && !roofPreset ? "not-allowed" : "pointer",
              }}
            >
              ☀️ See Solar View
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Done — Solar Views ── */}
      {step === "done" && (
        <div className="hiu-container">
          <div className="hiu-header animate-in">
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <button className="hiu-back-btn" onClick={() => setStep("markup")}>
                ← Back
              </button>
              <h1 className="hiu-title" style={{ margin: 0, fontSize: 24 }}>
                Your Solar-Powered Home
              </h1>
            </div>
            <p className="hiu-subtitle">
              Here's how solar panels would look on your roof, with estimated savings.
            </p>
          </div>

          {/* View Toggle */}
          <div className="hiu-view-tabs animate-in stagger-1">
            {[
              { id: "front", label: "Front View", icon: "🏠" },
              { id: "top", label: "Top View", icon: "🔽" },
              { id: "angle", label: "Angled View", icon: "↗️" },
              { id: "overlay", label: "Overlay", icon: "🔲" },
            ].map((v) => (
              <button
                key={v.id}
                className={`hiu-view-tab ${activeView === v.id ? "active" : ""}`}
                onClick={() => setActiveView(v.id)}
              >
                <span>{v.icon}</span>
                <span>{v.label}</span>
              </button>
            ))}
          </div>

          {/* View Display */}
          <div className="hiu-view-display animate-in stagger-2">
            {activeView === "overlay" && imageDataUrl ? (
              <canvas
                ref={(el) => {
                  if (!el || !imageDataUrl) return;
                  const ctx = el.getContext("2d");
                  const img = new Image();
                  img.onload = () => {
                    el.width = Math.min(img.naturalWidth, 800);
                    el.height = Math.min(img.naturalHeight, 500);
                    drawRoofOverlay(ctx, img, roofPoints.length > 0 ? roofPoints : [
                      { x: el.width * 0.15, y: el.height * 0.35 },
                      { x: el.width * 0.85, y: el.height * 0.35 },
                      { x: el.width * 0.85, y: el.height * 0.65 },
                      { x: el.width * 0.15, y: el.height * 0.65 },
                    ]);
                  };
                  img.src = imageDataUrl;
                }}
                className="hiu-view-canvas"
              />
            ) : (
              <div className={`hiu-view-scene hiu-view-${activeView}`}>
                {/* 3D-like scene representation */}
                <div className="hiu-scene-house">
                  <div className="hiu-scene-roof">
                    <div className="hiu-scene-panels">
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="hiu-scene-panel">
                          <div className="hiu-scene-cell-grid">
                            {Array.from({ length: 24 }).map((_, j) => (
                              <div key={j} className="hiu-scene-cell" />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="hiu-scene-walls">
                    <div className="hiu-scene-wall hiu-scene-wall-front">
                      <div className="hiu-scene-window" />
                      <div className="hiu-scene-door" />
                    </div>
                    <div className="hiu-scene-wall hiu-scene-wall-side" />
                  </div>
                </div>
                {/* Sun */}
                <div className="hiu-scene-sun">
                  <div className="hiu-scene-sun-core" />
                  <div className="hiu-scene-sun-rays">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="hiu-scene-sun-ray"
                        style={{ transform: `rotate(${i * 45}deg)` }}
                      />
                    ))}
                  </div>
                </div>
                {/* Energy flow arrows */}
                <div className="hiu-scene-arrow hiu-scene-arrow-1">⚡</div>
                <div className="hiu-scene-arrow hiu-scene-arrow-2">💰</div>
              </div>
            )}
          </div>

          {/* Solar Details */}
          {solarDetails && (
            <div className="hiu-details animate-in stagger-3">
              <div className="hiu-details-grid">
                <div className="hiu-detail-card">
                  <span className="hiu-detail-icon">☀️</span>
                  <div className="hiu-detail-value">{solarDetails.capacity} kW</div>
                  <div className="hiu-detail-label">System Size</div>
                </div>
                <div className="hiu-detail-card">
                  <span className="hiu-detail-icon">📊</span>
                  <div className="hiu-detail-value">{solarDetails.dailyGen} kWh</div>
                  <div className="hiu-detail-label">Daily Generation</div>
                </div>
                <div className="hiu-detail-card">
                  <span className="hiu-detail-icon">💰</span>
                  <div className="hiu-detail-value">₹{solarDetails.savings.toLocaleString()}</div>
                  <div className="hiu-detail-label">Yearly Savings</div>
                </div>
                <div className="hiu-detail-card">
                  <span className="hiu-detail-icon">🌱</span>
                  <div className="hiu-detail-value">{solarDetails.co2} t</div>
                  <div className="hiu-detail-label">CO₂ Saved/yr</div>
                </div>
              </div>

              <div className="hiu-detail-bar">
                <div className="hiu-detail-bar-label">
                  <span>Payback Period</span>
                  <b>{solarDetails.payback} years</b>
                </div>
                <div className="hiu-detail-bar-track">
                  <div
                    className="hiu-detail-bar-fill"
                    style={{ width: `${(solarDetails.payback / 25) * 100}%` }}
                  />
                </div>
                <span className="hiu-detail-bar-hint">vs 25-year system life</span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="hiu-actions animate-in stagger-4">
            <button className="gov-btn-outline" onClick={handleReset}>
              🆕 Try Another Photo
            </button>
            <button className="gov-btn" onClick={handleGoTo3D}>
              🎮 Explore in 3D Visualiser
            </button>
          </div>
        </div>
      )}
    </div>
  );
}