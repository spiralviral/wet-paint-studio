import React, { useEffect, useRef } from 'react';
import { Download, Shuffle } from 'lucide-react';
import type { PixelConfig } from '../types/wetpaint';
import { downloadDataUrl } from '../lib/storage';

interface PixelCardStudioProps {
  pixel: PixelConfig;
  onUpdatePixel: (next: PixelConfig) => void;
}

const SKIN_SWATCHES = ['#f0d5be', '#e2c1a4', '#c99770', '#8d5d3b', '#523626', '#cbd5e1'];
const HAIR_SWATCHES = ['#22252b', '#5c3c24', '#a16207', '#b91c1c', '#1e3a8a', '#94a3b8'];
const PIGMENT_SWATCHES = ['#1D4ED8', '#C83E2B', '#C28218', '#1F6E52', '#1E242B', '#7C3AED'];

export const PixelCardStudio: React.FC<PixelCardStudioProps> = ({ pixel, onUpdatePixel }) => {
  const spriteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const sc = spriteCanvasRef.current;
    const cc = cardCanvasRef.current;
    if (!sc || !cc) return;

    // 1. Draw crisp 32x32 pixel portrait
    sc.width = 32;
    sc.height = 32;
    const sctx = sc.getContext('2d');
    if (!sctx) return;
    sctx.imageSmoothingEnabled = false;
    sctx.clearRect(0, 0, 32, 32);

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      sctx.fillStyle = color;
      sctx.fillRect(x, y, w, h);
    };

    const shade = (hex: string, amt: number) => {
      const n = parseInt(hex.replace('#', ''), 16);
      const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
      const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
      const b = Math.max(0, Math.min(255, (n & 255) + amt));
      return `rgb(${r},${g},${b})`;
    };

    // Soft pigment splash backdrop inside sprite
    px(4, 5, 24, 22, pixel.pigmentColor + '22');
    px(8, 3, 16, 26, pixel.pigmentColor + '26');
    px(22, 6, 3, 3, pixel.pigmentColor + '55');
    px(6, 22, 2, 2, pixel.pigmentColor + '55');

    // Ground shadow
    px(9, 28, 14, 2, 'rgba(17,20,24,0.22)');

    // Cape / Cloak behind
    px(9, 14, 14, 12, shade(pixel.cloakColor, -26));
    px(8, 16, 16, 10, pixel.cloakColor);

    // Legs / Boots
    px(12, 23, 3, 5, '#2b3038');
    px(17, 23, 3, 5, '#2b3038');
    px(11, 27, 4, 2, '#181a1f');
    px(17, 27, 4, 2, '#181a1f');

    // Torso / Armor
    px(11, 14, 10, 9, pixel.armorColor);
    px(11, 14, 10, 2, shade(pixel.armorColor, 26));
    px(11, 21, 10, 2, shade(pixel.armorColor, -28));
    // Belt + pigment buckle
    px(11, 20, 10, 1, '#3b2e24');
    px(15, 20, 2, 1, pixel.pigmentColor);

    // Shoulders / Arms
    px(9, 14, 2, 6, pixel.cloakColor);
    px(21, 14, 2, 6, pixel.cloakColor);
    px(9, 19, 2, 2, pixel.skinColor);
    px(21, 19, 2, 2, pixel.skinColor);

    // Head silhouette
    const headColor = pixel.bodyStyle === 'construct' ? '#94a3b8' : pixel.bodyStyle === 'inkkin' ? '#1e242b' : pixel.skinColor;
    px(12, 7, 8, 7, headColor);
    px(11, 8, 10, 5, headColor);
    px(12, 13, 8, 1, shade(headColor, -22));

    // Eyes / Mask
    if (pixel.bodyStyle === 'masked') {
      px(11, 9, 10, 3, '#f1f5f9');
      px(13, 10, 2, 1, pixel.pigmentColor);
      px(17, 10, 2, 1, pixel.pigmentColor);
    } else if (pixel.bodyStyle === 'inkkin') {
      px(13, 10, 2, 1, '#ffffff');
      px(17, 10, 2, 1, '#ffffff');
    } else {
      px(13, 10, 1, 2, '#111418');
      px(18, 10, 1, 2, '#111418');
      px(15, 12, 2, 1, shade(headColor, -34));
    }

    // Hair / Headgear
    if (pixel.hairStyle === 'short') {
      px(11, 6, 10, 3, pixel.hairColor);
      px(11, 8, 2, 2, pixel.hairColor);
    } else if (pixel.hairStyle === 'long') {
      px(11, 6, 10, 3, pixel.hairColor);
      px(10, 8, 2, 7, pixel.hairColor);
      px(20, 8, 2, 7, pixel.hairColor);
    } else if (pixel.hairStyle === 'bun') {
      px(13, 4, 6, 3, pixel.hairColor);
      px(11, 6, 10, 3, pixel.hairColor);
    } else if (pixel.hairStyle === 'hood') {
      px(10, 5, 12, 4, pixel.cloakColor);
      px(10, 7, 2, 7, pixel.cloakColor);
      px(20, 7, 2, 7, pixel.cloakColor);
    } else if (pixel.hairStyle === 'beret') {
      px(10, 5, 12, 3, pixel.cloakColor);
      px(12, 4, 9, 2, shade(pixel.cloakColor, 20));
      px(19, 3, 2, 1, pixel.pigmentColor);
    } else if (pixel.hairStyle === 'helm') {
      px(10, 5, 12, 4, '#64748b');
      px(15, 2, 2, 4, pixel.pigmentColor);
      px(10, 8, 2, 4, '#475569');
      px(20, 8, 2, 4, '#475569');
    }

    // Primary weapon (right hand / viewer left)
    if (pixel.weaponStyle === 'brush') {
      px(6, 10, 2, 14, '#7c5333');
      px(5, 7, 4, 4, pixel.pigmentColor);
      px(6, 6, 2, 2, '#93c5fd');
    } else if (pixel.weaponStyle === 'sword') {
      px(6, 7, 2, 12, '#cbd5e1');
      px(4, 18, 6, 2, '#94a3b8');
      px(6, 20, 2, 4, '#5c3c24');
    } else if (pixel.weaponStyle === 'staff') {
      px(6, 6, 2, 20, '#6b4c35');
      px(5, 4, 4, 4, pixel.pigmentColor);
    } else if (pixel.weaponStyle === 'hammer') {
      px(6, 8, 2, 16, '#5c3c24');
      px(3, 6, 8, 4, '#64748b');
    }

    // Offhand (viewer right)
    if (pixel.offhandStyle === 'palette') {
      px(22, 15, 6, 6, '#e5c49c');
      px(23, 16, 1, 1, '#1D4ED8');
      px(26, 16, 1, 1, '#C83E2B');
      px(24, 19, 1, 1, '#1F6E52');
    } else if (pixel.offhandStyle === 'shield') {
      px(22, 14, 6, 9, pixel.armorColor);
      px(23, 15, 4, 7, pixel.cloakColor);
      px(24, 17, 2, 2, pixel.pigmentColor);
    } else if (pixel.offhandStyle === 'lantern') {
      px(23, 16, 4, 6, '#f59e0b');
      px(24, 17, 2, 4, '#fef3c7');
      px(22, 15, 6, 1, '#334155');
    } else if (pixel.offhandStyle === 'tome') {
      px(22, 16, 6, 6, pixel.cloakColor);
      px(23, 17, 4, 4, '#f8fafc');
    }

    // 2. Composite collectible PNG Character Card (540x720)
    cc.width = 540;
    cc.height = 720;
    const ctx = cc.getContext('2d');
    if (!ctx) return;

    const frames = {
      archival: { bg: '#f6f7f8', card: '#ffffff', ink: '#111418', muted: '#525a65', border: '#111418' },
      blueprint: { bg: '#1e3a8a', card: '#1d4ed8', ink: '#ffffff', muted: '#dbeafe', border: '#93c5fd' },
      zine: { bg: '#f3efe6', card: '#fffdf8', ink: '#18181b', muted: '#57534e', border: '#c83e2b' },
      ink: { bg: '#111418', card: '#1c2128', ink: '#f8fafc', muted: '#94a3b8', border: '#c28218' },
    }[pixel.frameStyle];

    ctx.fillStyle = frames.bg;
    ctx.fillRect(0, 0, 540, 720);

    // Inner card frame
    ctx.fillStyle = frames.card;
    ctx.fillRect(28, 28, 484, 664);
    ctx.strokeStyle = frames.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 484, 664);

    // Header kicker
    ctx.fillStyle = frames.muted;
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('WET PAINT · CHARACTER CARD', 54, 66);

    // Portrait frame
    ctx.fillStyle = pixel.frameStyle === 'blueprint' ? 'rgba(255,255,255,0.12)' : pixel.frameStyle === 'ink' ? '#111418' : '#eef1f5';
    ctx.fillRect(54, 88, 432, 412);
    ctx.strokeStyle = frames.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(54, 88, 432, 412);

    // Crisp nearest-neighbor upscale of 32x32 sprite
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sc, 82, 98, 376, 376);

    // Name & subtitle
    ctx.fillStyle = frames.ink;
    ctx.font = '700 40px "Fraunces", Georgia, serif';
    ctx.fillText(pixel.name || 'Unnamed Painter', 54, 558);

    ctx.fillStyle = frames.muted;
    ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(pixel.subtitle || 'Adventurer', 54, 590);

    // Rule line
    ctx.strokeStyle = frames.border;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(54, 616);
    ctx.lineTo(486, 616);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Stat line
    ctx.fillStyle = frames.ink;
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(pixel.statLine || 'STRK +2 · WASH +1 · GRIT +1 · EYE 0', 54, 650);

    // Pigment swatch chip on card
    ctx.fillStyle = pixel.pigmentColor;
    ctx.fillRect(458, 528, 28, 28);
    ctx.strokeStyle = frames.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(458, 528, 28, 28);
  }, [pixel]);

  const randomize = () => {
    const bodies: PixelConfig['bodyStyle'][] = ['human', 'construct', 'inkkin', 'masked'];
    const hairs: PixelConfig['hairStyle'][] = ['short', 'long', 'bun', 'hood', 'beret', 'helm'];
    const weapons: PixelConfig['weaponStyle'][] = ['brush', 'sword', 'staff', 'hammer'];
    const offhands: PixelConfig['offhandStyle'][] = ['palette', 'shield', 'lantern', 'tome'];
    const p = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    onUpdatePixel({
      ...pixel,
      bodyStyle: p(bodies),
      hairStyle: p(hairs),
      weaponStyle: p(weapons),
      offhandStyle: p(offhands),
      skinColor: p(SKIN_SWATCHES),
      hairColor: p(HAIR_SWATCHES),
      cloakColor: p(PIGMENT_SWATCHES),
      pigmentColor: p(PIGMENT_SWATCHES),
    });
  };

  const handleExportPng = () => {
    const cc = cardCanvasRef.current;
    if (!cc) return;
    downloadDataUrl(
      `${pixel.name.toLowerCase().replace(/\s+/g, '-')}-card.png`,
      cc.toDataURL('image/png')
    );
  };

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 md:px-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <p className="text-xs text-graphite">Pixel-art character portrait & PNG card maker</p>
          <h1 className="font-display text-3xl font-semibold text-ink mt-1">Pixel Card</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={randomize}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:bg-well"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Randomize
          </button>
          <button
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
          >
            <Download className="w-3.5 h-3.5" />
            Export Card PNG
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Card Preview */}
        <div className="lg:col-span-5 flex flex-col items-center gap-3">
          <canvas ref={spriteCanvasRef} className="hidden" />
          <div className="rounded-lg border border-hairline overflow-hidden shadow-sm max-w-[380px] w-full bg-white">
            <canvas ref={cardCanvasRef} className="w-full h-auto block" />
          </div>
          <p className="text-xs text-graphite">540 × 720 crisp export · nearest-neighbor sprite</p>
        </div>

        {/* Customizer Controls */}
        <div className="lg:col-span-7 rounded-lg border border-hairline bg-surface p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Character Name</span>
              <input
                value={pixel.name}
                onChange={(e) => onUpdatePixel({ ...pixel, name: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Subtitle / Calling</span>
              <input
                value={pixel.subtitle}
                onChange={(e) => onUpdatePixel({ ...pixel, subtitle: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-graphite">Card Stat Line</span>
              <input
                value={pixel.statLine}
                onChange={(e) => onUpdatePixel({ ...pixel, statLine: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-canvas border border-hairline rounded-md"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-hairline">
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Ancestry / Form</span>
              <select
                value={pixel.bodyStyle}
                onChange={(e) =>
                  onUpdatePixel({ ...pixel, bodyStyle: e.target.value as PixelConfig['bodyStyle'] })
                }
                className="w-full px-2.5 py-2 text-sm bg-canvas border border-hairline rounded-md"
              >
                <option value="human">Human</option>
                <option value="construct">Construct</option>
                <option value="inkkin">Ink-kin</option>
                <option value="masked">Masked</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Head / Hair</span>
              <select
                value={pixel.hairStyle}
                onChange={(e) =>
                  onUpdatePixel({ ...pixel, hairStyle: e.target.value as PixelConfig['hairStyle'] })
                }
                className="w-full px-2.5 py-2 text-sm bg-canvas border border-hairline rounded-md"
              >
                <option value="short">Short</option>
                <option value="long">Long</option>
                <option value="bun">Bun</option>
                <option value="hood">Hood</option>
                <option value="beret">Beret</option>
                <option value="helm">Helm</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Card Frame</span>
              <select
                value={pixel.frameStyle}
                onChange={(e) =>
                  onUpdatePixel({ ...pixel, frameStyle: e.target.value as PixelConfig['frameStyle'] })
                }
                className="w-full px-2.5 py-2 text-sm bg-canvas border border-hairline rounded-md"
              >
                <option value="archival">Archival Paper</option>
                <option value="blueprint">Blueprint</option>
                <option value="zine">Warm Zine</option>
                <option value="ink">Carbon Ink</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Primary Weapon</span>
              <select
                value={pixel.weaponStyle}
                onChange={(e) =>
                  onUpdatePixel({ ...pixel, weaponStyle: e.target.value as PixelConfig['weaponStyle'] })
                }
                className="w-full px-2.5 py-2 text-sm bg-canvas border border-hairline rounded-md"
              >
                <option value="brush">Great Brush</option>
                <option value="sword">Sword</option>
                <option value="staff">Staff</option>
                <option value="hammer">Hammer</option>
                <option value="none">None</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-graphite">Offhand Gear</span>
              <select
                value={pixel.offhandStyle}
                onChange={(e) =>
                  onUpdatePixel({ ...pixel, offhandStyle: e.target.value as PixelConfig['offhandStyle'] })
                }
                className="w-full px-2.5 py-2 text-sm bg-canvas border border-hairline rounded-md"
              >
                <option value="palette">Wet Palette</option>
                <option value="shield">Shield</option>
                <option value="lantern">Lantern</option>
                <option value="tome">Tome</option>
                <option value="none">None</option>
              </select>
            </label>
          </div>

          {/* Color Swatches */}
          <div className="space-y-3 pt-2 border-t border-hairline">
            {[
              { label: 'Skin', key: 'skinColor' as const, list: SKIN_SWATCHES },
              { label: 'Hair', key: 'hairColor' as const, list: HAIR_SWATCHES },
              { label: 'Cloak', key: 'cloakColor' as const, list: PIGMENT_SWATCHES },
              { label: 'Armor', key: 'armorColor' as const, list: ['#3d4c5c', '#4b5563', '#7c5333', '#1e293b', '#94a3b8', '#64748b'] },
              { label: 'Accent Pigment', key: 'pigmentColor' as const, list: PIGMENT_SWATCHES },
            ].map((row) => (
              <div key={row.key} className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-graphite w-28">{row.label}</span>
                <div className="flex items-center gap-2">
                  {row.list.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => onUpdatePixel({ ...pixel, [row.key]: hex })}
                      className={`w-6 h-6 rounded border-2 transition-transform ${
                        pixel[row.key] === hex ? 'border-ink scale-110' : 'border-white shadow-sm'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`${row.label} ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={pixel[row.key]}
                    onChange={(e) => onUpdatePixel({ ...pixel, [row.key]: e.target.value })}
                    className="w-7 h-6 p-0 border border-hairline rounded cursor-pointer bg-transparent"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
