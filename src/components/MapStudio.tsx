import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  Layers,
  MapPin,
  Plus,
  Printer,
  Redo2,
  Shuffle,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import type {
  MapDocument,
  MapMode,
  StampKind,
  TerrainKind,
} from '../types/wetpaint';
import { downloadDataUrl, downloadTextFile, makeId } from '../lib/storage';

interface MapStudioProps {
  maps: MapDocument[];
  activeMapId: string;
  onSelectMap: (id: string) => void;
  onUpdateMap: (next: MapDocument) => void;
  onAddMap: (doc: MapDocument) => void;
  onDeleteMap: (id: string) => void;
}

type ToolKind = 'rect' | 'brush' | 'erase' | 'stamp' | 'label' | 'token';

const TERRAIN_SWATCHES: { kind: TerrainKind; label: string; bp: string; paint: string }[] = [
  { kind: 'floor', label: 'Floor', bp: '#ffffff', paint: '#efe9dc' },
  { kind: 'stone', label: 'Stone', bp: '#eef1f5', paint: '#d4d7dc' },
  { kind: 'grass', label: 'Land', bp: '#f3f5f0', paint: '#cad7b7' },
  { kind: 'water', label: 'Water', bp: '#e1ecf7', paint: '#9cc0dc' },
  { kind: 'road', label: 'Road', bp: '#e5e0d5', paint: '#d8c39e' },
  { kind: 'wash_blue', label: 'Cobalt', bp: '#dbeafe', paint: '#9bbbf0' },
  { kind: 'wash_ochre', label: 'Ochre', bp: '#fef3c7', paint: '#e5c47f' },
  { kind: 'wash_red', label: 'Cadmium', bp: '#fee2e2', paint: '#df9c92' },
  { kind: 'wash_green', label: 'Viridian', bp: '#dcfce7', paint: '#9ac6ae' },
];

const STAMP_OPTIONS: { kind: StampKind; label: string }[] = [
  { kind: 'door', label: 'Door' },
  { kind: 'stairs', label: 'Stairs' },
  { kind: 'pillar', label: 'Pillar' },
  { kind: 'tree', label: 'Tree' },
  { kind: 'ruin', label: 'Ruin' },
  { kind: 'altar', label: 'Altar' },
  { kind: 'chest', label: 'Chest' },
  { kind: 'well', label: 'Well' },
];

const TOKEN_COLORS = ['#1D4ED8', '#C83E2B', '#1F6E52', '#C28218', '#1E242B'];

const CELL_PX = 36;

export const MapStudio: React.FC<MapStudioProps> = ({
  maps,
  activeMapId,
  onSelectMap,
  onUpdateMap,
  onAddMap,
  onDeleteMap,
}) => {
  const activeMap = maps.find((m) => m.id === activeMapId) || maps[0];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paperImgRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<ToolKind>('brush');
  const [terrain, setTerrain] = useState<TerrainKind>('floor');
  const [stampKind, setStampKind] = useState<StampKind>('pillar');
  const [labelText, setLabelText] = useState('Gallery');
  const [tokenLabel, setTokenLabel] = useState('P1');
  const [tokenColor, setTokenColor] = useState('#1D4ED8');
  const [showLayers, setShowLayers] = useState(false);

  const [undoStack, setUndoStack] = useState<MapDocument[]>([]);
  const [redoStack, setRedoStack] = useState<MapDocument[]>([]);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const [rectStart, setRectStart] = useState<{ x: number; y: number } | null>(null);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = '/src/assets/images/paper_grain_texture_1798488601161.jpg';
    img.onload = () => {
      paperImgRef.current = img;
      drawCanvas(activeMap);
    };
  }, []);

  const pushUndo = (snapshot: MapDocument) => {
    setUndoStack((prev) => [...prev.slice(-24), structuredClone(snapshot)]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r.slice(-24), structuredClone(activeMap)]);
    setUndoStack((u) => u.slice(0, -1));
    onUpdateMap(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u.slice(-24), structuredClone(activeMap)]);
    setRedoStack((r) => r.slice(0, -1));
    onUpdateMap(next);
  };

  const drawCanvas = useCallback(
    (doc: MapDocument, previewRect?: { x0: number; y0: number; x1: number; y1: number } | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = doc.cols * CELL_PX;
      const H = doc.rows * CELL_PX;
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }

      const isBP = doc.mode === 'blueprint';

      // Base background
      ctx.fillStyle = isBP ? '#edf0f4' : '#8cb3d1';
      ctx.fillRect(0, 0, W, H);

      // Subtle paper grain in painterly mode
      if (!isBP && paperImgRef.current) {
        const pat = ctx.createPattern(paperImgRef.current, 'repeat');
        if (pat) {
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }

      // Crosshatch background in blueprint mode
      if (isBP && doc.layers.hatch) {
        ctx.save();
        ctx.strokeStyle = 'rgba(17, 20, 24, 0.08)';
        ctx.lineWidth = 1;
        for (let i = -H; i < W + H; i += 10) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + H, H);
          ctx.stroke();
        }
        ctx.restore();
      }

      const swatchMap = new Map(TERRAIN_SWATCHES.map((s) => [s.kind, s]));

      // Terrain cells
      for (let y = 0; y < doc.rows; y++) {
        for (let x = 0; x < doc.cols; x++) {
          const cell = doc.cells[y * doc.cols + x];
          if (cell === 'void') continue;
          const sw = swatchMap.get(cell);
          if (!sw) continue;
          const isWash = cell.startsWith('wash_');
          if (isWash && !doc.layers.wash) {
            ctx.fillStyle = isBP ? '#ffffff' : '#efe9dc';
          } else {
            ctx.fillStyle = isBP ? sw.bp : sw.paint;
          }
          ctx.fillRect(x * CELL_PX, y * CELL_PX, CELL_PX, CELL_PX);

          // Painterly wet-edge texture dab
          if (!isBP) {
            if (cell === 'water') {
              ctx.fillStyle = 'rgba(255,255,255,0.18)';
              if ((x + y * 3) % 4 === 0) {
                ctx.fillRect(x * CELL_PX + 6, y * CELL_PX + 14, 16, 2);
              }
            } else if (cell === 'grass' || cell === 'wash_green') {
              ctx.fillStyle = 'rgba(31,110,82,0.08)';
              ctx.beginPath();
              ctx.arc(x * CELL_PX + ((x * 13) % 24) + 6, y * CELL_PX + ((y * 17) % 22) + 6, 8, 0, Math.PI * 2);
              ctx.fill();
            } else if (isWash) {
              ctx.fillStyle = 'rgba(255,255,255,0.15)';
              ctx.beginPath();
              ctx.arc(x * CELL_PX + 18, y * CELL_PX + 18, 13, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Drop shadow / coastline / crisp blueprint walls between filled and void
      for (let y = 0; y < doc.rows; y++) {
        for (let x = 0; x < doc.cols; x++) {
          const cell = doc.cells[y * doc.cols + x];
          const isSolid = cell !== 'void' && (isBP || cell !== 'water');
          if (!isSolid) continue;
          const px = x * CELL_PX;
          const py = y * CELL_PX;

          const neighborVoid = (nx: number, ny: number) => {
            if (nx < 0 || ny < 0 || nx >= doc.cols || ny >= doc.rows) return true;
            const nc = doc.cells[ny * doc.cols + nx];
            return isBP ? nc === 'void' : nc === 'void' || nc === 'water';
          };

          const top = neighborVoid(x, y - 1);
          const bottom = neighborVoid(x, y + 1);
          const left = neighborVoid(x - 1, y);
          const right = neighborVoid(x + 1, y);

          if (isBP) {
            ctx.strokeStyle = '#111418';
            ctx.lineWidth = 3;
            ctx.lineCap = 'square';
            if (top) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px + CELL_PX, py);
              ctx.stroke();
            }
            if (bottom) {
              ctx.beginPath();
              ctx.moveTo(px, py + CELL_PX);
              ctx.lineTo(px + CELL_PX, py + CELL_PX);
              ctx.stroke();
            }
            if (left) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px, py + CELL_PX);
              ctx.stroke();
            }
            if (right) {
              ctx.beginPath();
              ctx.moveTo(px + CELL_PX, py);
              ctx.lineTo(px + CELL_PX, py + CELL_PX);
              ctx.stroke();
            }
          } else {
            // Soft coastal ink line
            ctx.strokeStyle = 'rgba(42, 62, 79, 0.55)';
            ctx.lineWidth = 2.2;
            if (top) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px + CELL_PX, py);
              ctx.stroke();
            }
            if (bottom) {
              ctx.beginPath();
              ctx.moveTo(px, py + CELL_PX);
              ctx.lineTo(px + CELL_PX, py + CELL_PX);
              ctx.stroke();
            }
            if (left) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px, py + CELL_PX);
              ctx.stroke();
            }
            if (right) {
              ctx.beginPath();
              ctx.moveTo(px + CELL_PX, py);
              ctx.lineTo(px + CELL_PX, py + CELL_PX);
              ctx.stroke();
            }
          }
        }
      }

      // Grid layer
      if (doc.layers.grid) {
        ctx.save();
        ctx.strokeStyle = isBP ? 'rgba(29, 78, 216, 0.14)' : 'rgba(17, 20, 24, 0.11)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= doc.cols; x++) {
          ctx.beginPath();
          ctx.moveTo(x * CELL_PX + 0.5, 0);
          ctx.lineTo(x * CELL_PX + 0.5, H);
          ctx.stroke();
        }
        for (let y = 0; y <= doc.rows; y++) {
          ctx.beginPath();
          ctx.moveTo(0, y * CELL_PX + 0.5);
          ctx.lineTo(W, y * CELL_PX + 0.5);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Stamps layer
      if (doc.layers.stamps) {
        for (const st of doc.stamps) {
          const cx = st.x * CELL_PX + CELL_PX / 2;
          const cy = st.y * CELL_PX + CELL_PX / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = '#111418';
          ctx.fillStyle = '#ffffff';
          ctx.lineWidth = 1.8;

          if (st.kind === 'pillar') {
            ctx.fillStyle = isBP ? '#111418' : '#7b8088';
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (st.kind === 'door') {
            ctx.fillStyle = '#c28218';
            ctx.fillRect(-13, -4, 26, 8);
            ctx.strokeRect(-13, -4, 26, 8);
          } else if (st.kind === 'stairs') {
            ctx.fillStyle = '#e5e7eb';
            ctx.fillRect(-14, -12, 28, 24);
            ctx.strokeRect(-14, -12, 28, 24);
            for (let i = -8; i <= 8; i += 5) {
              ctx.beginPath();
              ctx.moveTo(-14, i);
              ctx.lineTo(14, i);
              ctx.stroke();
            }
          } else if (st.kind === 'chest') {
            ctx.fillStyle = '#925d2c';
            ctx.fillRect(-10, -7, 20, 14);
            ctx.strokeRect(-10, -7, 20, 14);
            ctx.fillStyle = '#e5c47f';
            ctx.fillRect(-2, -2, 4, 4);
          } else if (st.kind === 'altar') {
            ctx.fillStyle = '#dce1e8';
            ctx.fillRect(-12, -8, 24, 16);
            ctx.strokeRect(-12, -8, 24, 16);
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.stroke();
          } else if (st.kind === 'well') {
            ctx.fillStyle = '#1D4ED8';
            ctx.beginPath();
            ctx.arc(0, 0, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#93c5fd';
            ctx.beginPath();
            ctx.arc(-2, -2, 5, 0, Math.PI * 2);
            ctx.fill();
          } else if (st.kind === 'tree') {
            ctx.fillStyle = isBP ? '#d1fae5' : '#437a57';
            ctx.beginPath();
            ctx.arc(0, 0, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(-4, -3, 5, 0, Math.PI * 2);
            ctx.fillStyle = isBP ? '#a7f3d0' : '#5e9970';
            ctx.fill();
          } else if (st.kind === 'ruin') {
            ctx.fillStyle = '#d4d7dc';
            ctx.fillRect(-11, -11, 9, 9);
            ctx.strokeRect(-11, -11, 9, 9);
            ctx.fillRect(2, 1, 10, 9);
            ctx.strokeRect(2, 1, 10, 9);
          }
          ctx.restore();
        }
      }

      // Tokens layer
      if (doc.layers.tokens) {
        for (const tk of doc.tokens) {
          const cx = tk.x * CELL_PX + CELL_PX / 2;
          const cy = tk.y * CELL_PX + CELL_PX / 2;
          ctx.save();
          ctx.fillStyle = tk.color;
          ctx.beginPath();
          ctx.arc(cx, cy, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tk.label.slice(0, 2), cx, cy + 0.5);
          ctx.restore();
        }
      }

      // Labels layer
      if (doc.layers.labels) {
        for (const lb of doc.labels) {
          ctx.save();
          const px = lb.x * CELL_PX;
          const py = lb.y * CELL_PX;
          const fs = lb.size === 'lg' ? 18 : lb.size === 'md' ? 14 : 11;
          ctx.font = `600 ${fs}px "Fraunces", Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = isBP ? 'rgba(255,255,255,0.9)' : 'rgba(246,247,248,0.85)';
          ctx.strokeText(lb.text, px, py);
          ctx.fillStyle = '#111418';
          ctx.fillText(lb.text, px, py);
          ctx.restore();
        }
      }

      // Painterly Compass Rose in bottom-right
      ctx.save();
      ctx.translate(W - 44, H - 44);
      ctx.strokeStyle = 'rgba(17,20,24,0.45)';
      ctx.fillStyle = 'rgba(17,20,24,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 15);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('N', 0, -21);
      ctx.restore();

      // Title plate in bottom-left
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = 'rgba(17,20,24,0.18)';
      ctx.lineWidth = 1;
      ctx.fillRect(14, H - 48, 220, 34);
      ctx.strokeRect(14, H - 48, 220, 34);
      ctx.fillStyle = '#111418';
      ctx.font = '600 13px "Fraunces", Georgia, serif';
      ctx.fillText(doc.name, 24, H - 30);
      ctx.fillStyle = '#525a65';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText(`${doc.gridScaleLabel} · ${doc.mode.toUpperCase()}`, 24, H - 19);
      ctx.restore();

      // Preview rect overlay
      if (previewRect) {
        const minX = Math.min(previewRect.x0, previewRect.x1);
        const minY = Math.min(previewRect.y0, previewRect.y1);
        const w = Math.abs(previewRect.x1 - previewRect.x0) + 1;
        const h = Math.abs(previewRect.y1 - previewRect.y0) + 1;
        ctx.save();
        ctx.fillStyle = 'rgba(29, 78, 216, 0.16)';
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 2;
        ctx.fillRect(minX * CELL_PX, minY * CELL_PX, w * CELL_PX, h * CELL_PX);
        ctx.strokeRect(minX * CELL_PX, minY * CELL_PX, w * CELL_PX, h * CELL_PX);
        ctx.restore();
      }
    },
    []
  );

  useEffect(() => {
    const preview =
      isPointerDown && tool === 'rect' && rectStart && hoverCell
        ? { x0: rectStart.x, y0: rectStart.y, x1: hoverCell.x, y1: hoverCell.y }
        : null;
    drawCanvas(activeMap, preview);
  }, [activeMap, drawCanvas, isPointerDown, tool, rectStart, hoverCell]);

  const getCellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    return {
      x: Math.max(0, Math.min(activeMap.cols - 1, Math.floor(px / CELL_PX))),
      y: Math.max(0, Math.min(activeMap.rows - 1, Math.floor(py / CELL_PX))),
      fx: px / CELL_PX,
      fy: py / CELL_PX,
    };
  };

  const paintCell = (x: number, y: number, kind: TerrainKind) => {
    const idx = y * activeMap.cols + x;
    if (activeMap.cells[idx] === kind) return;
    const nextCells = [...activeMap.cells];
    nextCells[idx] = kind;
    onUpdateMap({ ...activeMap, cells: nextCells });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y, fx, fy } = getCellFromEvent(e);
    setIsPointerDown(true);

    if (tool === 'rect') {
      setRectStart({ x, y });
      setHoverCell({ x, y });
      return;
    }

    pushUndo(activeMap);

    if (tool === 'brush') {
      paintCell(x, y, terrain);
    } else if (tool === 'erase') {
      const nextCells = [...activeMap.cells];
      nextCells[y * activeMap.cols + x] = activeMap.mode === 'painterly' ? 'water' : 'void';
      onUpdateMap({
        ...activeMap,
        cells: nextCells,
        stamps: activeMap.stamps.filter((s) => s.x !== x || s.y !== y),
        tokens: activeMap.tokens.filter((t) => t.x !== x || t.y !== y),
        labels: activeMap.labels.filter((l) => Math.hypot(l.x - fx, l.y - fy) > 0.8),
      });
    } else if (tool === 'stamp') {
      const existing = activeMap.stamps.findIndex((s) => s.x === x && s.y === y);
      const next = [...activeMap.stamps];
      if (existing >= 0) next.splice(existing, 1);
      else next.push({ id: makeId('st'), x, y, kind: stampKind, rotation: 0 });
      onUpdateMap({ ...activeMap, stamps: next });
    } else if (tool === 'label') {
      if (!labelText.trim()) return;
      onUpdateMap({
        ...activeMap,
        labels: [
          ...activeMap.labels,
          { id: makeId('lb'), x: fx, y: fy, text: labelText.trim(), size: 'md' },
        ],
      });
    } else if (tool === 'token') {
      const existing = activeMap.tokens.findIndex((t) => t.x === x && t.y === y);
      const next = [...activeMap.tokens];
      if (existing >= 0) next.splice(existing, 1);
      else
        next.push({
          id: makeId('tk'),
          x,
          y,
          label: tokenLabel.trim() || 'P',
          color: tokenColor,
        });
      onUpdateMap({ ...activeMap, tokens: next });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getCellFromEvent(e);
    setHoverCell({ x, y });
    if (!isPointerDown) return;
    if (tool === 'brush') paintCell(x, y, terrain);
    else if (tool === 'erase') {
      const nextCells = [...activeMap.cells];
      nextCells[y * activeMap.cols + x] = activeMap.mode === 'painterly' ? 'water' : 'void';
      onUpdateMap({ ...activeMap, cells: nextCells });
    }
  };

  const handlePointerUp = () => {
    if (tool === 'rect' && rectStart && hoverCell) {
      pushUndo(activeMap);
      const minX = Math.min(rectStart.x, hoverCell.x);
      const maxX = Math.max(rectStart.x, hoverCell.x);
      const minY = Math.min(rectStart.y, hoverCell.y);
      const maxY = Math.max(rectStart.y, hoverCell.y);
      const nextCells = [...activeMap.cells];
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          nextCells[y * activeMap.cols + x] = terrain;
        }
      }
      onUpdateMap({ ...activeMap, cells: nextCells });
    }
    setIsPointerDown(false);
    setRectStart(null);
  };

  const generateRandomDungeon = () => {
    pushUndo(activeMap);
    const { cols, rows, mode } = activeMap;
    const cells: TerrainKind[] = Array(cols * rows).fill(mode === 'painterly' ? 'water' : 'void');
    const rooms: { x: number; y: number; w: number; h: number }[] = [];
    const stamps: MapDocument['stamps'] = [];
    const washes: TerrainKind[] = ['wash_blue', 'wash_ochre', 'wash_red', 'wash_green'];

    for (let attempt = 0; attempt < 26 && rooms.length < 6; attempt++) {
      const w = 4 + Math.floor(Math.random() * 4);
      const h = 3 + Math.floor(Math.random() * 4);
      const x = 1 + Math.floor(Math.random() * (cols - w - 2));
      const y = 1 + Math.floor(Math.random() * (rows - h - 2));
      const overlap = rooms.some(
        (r) => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y
      );
      if (overlap) continue;
      rooms.push({ x, y, w, h });
      const fill: TerrainKind =
        mode === 'painterly'
          ? attempt % 3 === 0
            ? 'grass'
            : washes[attempt % washes.length]
          : attempt === 0
          ? 'floor'
          : attempt % 3 === 0
          ? washes[attempt % washes.length]
          : 'stone';
      for (let ry = y; ry < y + h; ry++) {
        for (let rx = x; rx < x + w; rx++) {
          cells[ry * cols + rx] = fill;
        }
      }
      if (attempt % 2 === 0) {
        stamps.push({
          id: makeId('st'),
          x: x + Math.floor(w / 2),
          y: y + Math.floor(h / 2),
          kind: mode === 'painterly' ? 'tree' : attempt === 0 ? 'well' : 'altar',
          rotation: 0,
        });
      }
    }

    for (let i = 1; i < rooms.length; i++) {
      const a = rooms[i - 1];
      const b = rooms[i];
      let cx = Math.floor(a.x + a.w / 2);
      let cy = Math.floor(a.y + a.h / 2);
      const tx = Math.floor(b.x + b.w / 2);
      const ty = Math.floor(b.y + b.h / 2);
      const pathType: TerrainKind = mode === 'painterly' ? 'road' : 'floor';
      while (cx !== tx) {
        cells[cy * cols + cx] = pathType;
        cx += cx < tx ? 1 : -1;
      }
      while (cy !== ty) {
        cells[cy * cols + cx] = pathType;
        cy += cy < ty ? 1 : -1;
      }
    }

    const labels = rooms.map((r, i) => ({
      id: makeId('lb'),
      x: r.x + r.w / 2,
      y: r.y + 0.65,
      text: i === 0 ? 'Entry Hall' : `Chamber ${i + 1}`,
      size: 'sm' as const,
    }));

    onUpdateMap({ ...activeMap, cells, stamps, labels, tokens: [] });
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCanvas(activeMap, null);
    downloadDataUrl(
      `${activeMap.name.toLowerCase().replace(/\s+/g, '-')}.png`,
      canvas.toDataURL('image/png')
    );
  };

  const handleImportMap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MapDocument;
        if (parsed && Array.isArray(parsed.cells) && parsed.cols && parsed.rows) {
          onAddMap({ ...parsed, id: makeId('map') });
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const setMode = (mode: MapMode) => {
    pushUndo(activeMap);
    onUpdateMap({ ...activeMap, mode });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="no-print border-b border-hairline bg-surface px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeMap.id}
            onChange={(e) => onSelectMap(e.target.value)}
            aria-label="Select map"
            className="px-3 py-1.5 text-sm font-medium bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
          >
            {maps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <button
            onClick={() =>
              onAddMap({
                id: makeId('map'),
                name: `Untitled Map ${maps.length + 1}`,
                cols: 28,
                rows: 18,
                mode: activeMap.mode,
                gridScaleLabel: '1 sq = 5 ft',
                cells: Array(28 * 18).fill(activeMap.mode === 'painterly' ? 'water' : 'void'),
                stamps: [],
                labels: [],
                tokens: [],
                layers: { grid: true, hatch: true, wash: true, stamps: true, labels: true, tokens: true },
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>

          {maps.length > 1 && (
            <button
              onClick={() => onDeleteMap(activeMap.id)}
              title="Delete current map"
              className="p-1.5 text-graphite hover:text-red-700 border border-hairline rounded-md hover:bg-well"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Dual mode switch: Dungeon Scrawl vs Inkarnate */}
          <div className="flex items-center gap-0.5 p-0.5 bg-well rounded-md ml-1">
            <button
              onClick={() => setMode('blueprint')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                activeMap.mode === 'blueprint' ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
              }`}
            >
              Blueprint
            </button>
            <button
              onClick={() => setMode('painterly')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                activeMap.mode === 'painterly' ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
              }`}
            >
              Painterly
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo"
            className="p-1.5 border border-hairline rounded-md hover:bg-well disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo"
            className="p-1.5 border border-hairline rounded-md hover:bg-well disabled:opacity-40"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={generateRandomDungeon}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Generate
          </button>
          <button
            onClick={() => setShowLayers((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md whitespace-nowrap ${
              showLayers ? 'bg-cobalt-soft border-cobalt/40 text-cobalt-deep' : 'bg-white border-hairline hover:bg-well'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Layers
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Import
            <input type="file" accept=".json" onChange={handleImportMap} className="hidden" />
          </label>
          <button
            onClick={() =>
              downloadTextFile(
                `${activeMap.name.toLowerCase().replace(/\s+/g, '-')}.json`,
                JSON.stringify(activeMap, null, 2)
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well whitespace-nowrap"
          >
            JSON
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export PNG
          </button>
        </div>
      </div>

      {/* Tool Strip */}
      <div className="no-print border-b border-hairline bg-canvas px-5 py-2.5 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1">
          {[
            { id: 'brush' as ToolKind, label: 'Paint', icon: Square },
            { id: 'rect' as ToolKind, label: 'Room', icon: Square },
            { id: 'erase' as ToolKind, label: 'Erase', icon: Eraser },
            { id: 'stamp' as ToolKind, label: 'Stamp', icon: Stamp },
            { id: 'label' as ToolKind, label: 'Label', icon: Type },
            { id: 'token' as ToolKind, label: 'Token', icon: MapPin },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tool === t.id
                    ? 'bg-cobalt text-white'
                    : 'text-graphite hover:bg-well hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {(tool === 'brush' || tool === 'rect') && (
          <div className="flex flex-wrap items-center gap-1.5 border-l border-hairline pl-4">
            {TERRAIN_SWATCHES.map((s) => (
              <button
                key={s.kind}
                onClick={() => setTerrain(s.kind)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs rounded border transition-colors whitespace-nowrap ${
                  terrain === s.kind
                    ? 'border-cobalt bg-cobalt-soft text-cobalt-deep font-medium'
                    : 'border-hairline bg-white text-graphite hover:text-ink'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-sm border border-black/15"
                  style={{ backgroundColor: activeMap.mode === 'blueprint' ? s.bp : s.paint }}
                />
                {s.label}
              </button>
            ))}
          </div>
        )}

        {tool === 'stamp' && (
          <div className="flex flex-wrap items-center gap-1.5 border-l border-hairline pl-4">
            {STAMP_OPTIONS.map((st) => (
              <button
                key={st.kind}
                onClick={() => setStampKind(st.kind)}
                className={`px-2.5 py-1 text-xs rounded border whitespace-nowrap ${
                  stampKind === st.kind
                    ? 'border-cobalt bg-cobalt-soft text-cobalt-deep font-medium'
                    : 'border-hairline bg-white text-graphite hover:text-ink'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}

        {tool === 'label' && (
          <div className="flex items-center gap-2 border-l border-hairline pl-4">
            <span className="text-xs text-graphite">Text:</span>
            <input
              value={labelText}
              onChange={(e) => setLabelText(e.target.value)}
              placeholder="Room name"
              className="px-2.5 py-1 text-xs bg-white border border-hairline rounded-md w-40"
            />
          </div>
        )}

        {tool === 'token' && (
          <div className="flex items-center gap-2 border-l border-hairline pl-4">
            <input
              value={tokenLabel}
              onChange={(e) => setTokenLabel(e.target.value)}
              maxLength={2}
              className="px-2 py-1 text-xs font-mono-tabular bg-white border border-hairline rounded-md w-14 text-center"
            />
            {TOKEN_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setTokenColor(c)}
                className={`w-5 h-5 rounded-full border-2 ${
                  tokenColor === c ? 'border-ink scale-110' : 'border-white'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Token color ${c}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Main Canvas Stage */}
      <div className="flex-1 overflow-auto p-5 bg-well/70 relative flex items-start justify-center">
        {showLayers && (
          <div className="no-print absolute top-4 right-4 z-10 w-60 bg-surface border border-hairline rounded-lg p-4 space-y-3 shadow-sm">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-graphite">Map Name</span>
              <input
                value={activeMap.name}
                onChange={(e) => onUpdateMap({ ...activeMap, name: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded-md"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-graphite">Grid Scale (VTT)</span>
              <input
                value={activeMap.gridScaleLabel}
                onChange={(e) => onUpdateMap({ ...activeMap, gridScaleLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-canvas border border-hairline rounded-md"
              />
            </div>
            <div className="space-y-2 pt-2 border-t border-hairline">
              {(
                [
                  ['grid', 'VTT Grid'],
                  ['hatch', 'Crosshatch'],
                  ['wash', 'Pigment Washes'],
                  ['stamps', 'Stamps & Props'],
                  ['labels', 'Map Labels'],
                  ['tokens', 'Tokens'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between text-xs text-ink">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={activeMap.layers[key]}
                    onChange={(e) =>
                      onUpdateMap({
                        ...activeMap,
                        layers: { ...activeMap.layers, [key]: e.target.checked },
                      })
                    }
                    className="accent-cobalt"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="print-only-area bg-white border border-hairline rounded-md shadow-sm overflow-hidden max-w-full">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="block max-w-full h-auto cursor-crosshair touch-none"
          />
        </div>
      </div>

      {/* Subtle Coordinate Footer */}
      <div className="no-print border-t border-hairline bg-surface px-5 py-2 flex items-center justify-between text-xs text-graphite tabular-nums">
        <span>
          {activeMap.cols} × {activeMap.rows} cells · {activeMap.stamps.length} stamps ·{' '}
          {activeMap.tokens.length} tokens · Roll20 PNG ready
        </span>
        <span className="font-mono-tabular">
          {hoverCell ? `Cell ${hoverCell.x + 1}, ${hoverCell.y + 1}` : 'Click or drag to draw'}
        </span>
      </div>
    </div>
  );
};
