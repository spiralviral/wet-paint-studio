import React, { useMemo, useState } from 'react';
import { Dices, Play, RotateCcw } from 'lucide-react';
import { parseDiceScript, rollDiceExpression, type DiceSeries } from '../lib/diceEngine';
import { makeId } from '../lib/storage';

interface DiceLabProps {
  script: string;
  history: { id: string; expr: string; total: number; detail: string; at: string }[];
  onUpdateScript: (script: string) => void;
  onAddRoll: (entry: { id: string; expr: string; total: number; detail: string; at: string }) => void;
  onClearHistory: () => void;
}

const SERIES_COLORS = ['#1D4ED8', '#C83E2B', '#1F6E52', '#C28218'];

const PRESETS: { label: string; script: string }[] = [
  {
    label: 'Wet Paint 2d6',
    script: `output 2d6 + 2 named "Wet Paint Check"\noutput 2d6 + 3 named "With Wet Ink"\noutput 3d6kh2 + 2 named "Advantage"`,
  },
  {
    label: 'd20 vs Adv/Dis',
    script: `output 1d20 named "Normal"\noutput 2d20kh1 named "Advantage"\noutput 2d20kl1 named "Disadvantage"`,
  },
  {
    label: 'Ability 4d6dl1',
    script: `output 4d6dl1 named "4d6 Drop Low"\noutput 3d6 named "3d6 Straight"`,
  },
  {
    label: 'Exploding 2d6!',
    script: `output 2d6! named "Exploding 2d6"\noutput 2d6 named "Flat 2d6"`,
  },
  {
    label: 'Dice Pool Hits',
    script: `output 4d6>=5 named "4d6 pool (5+)"\noutput 6d6>=5 named "6d6 pool (5+)"`,
  },
];

type Mode = 'normal' | 'atLeast' | 'atMost';

export const DiceLab: React.FC<DiceLabProps> = ({
  script,
  history,
  onUpdateScript,
  onAddRoll,
  onClearHistory,
}) => {
  const [mode, setMode] = useState<Mode>('normal');
  const [chartType, setChartType] = useState<'bar' | 'line'>('line');
  const [quickExpr, setQuickExpr] = useState('2d6+2');
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const [rollErr, setRollErr] = useState<string | null>(null);

  const { series, error } = useMemo(() => parseDiceScript(script), [script]);

  const xValues = useMemo(() => {
    const set = new Set<number>();
    for (const s of series) {
      for (const p of s.dist) set.add(p.value);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [series]);

  const maxY = useMemo(() => {
    let m = 5;
    for (const s of series) {
      for (const p of s.dist) {
        const v = mode === 'normal' ? p.prob : mode === 'atLeast' ? p.atLeast : p.atMost;
        if (v > m) m = v;
      }
    }
    return Math.min(100, Math.ceil(m / 10) * 10);
  }, [series, mode]);

  const handleRoll = (exprToRoll: string) => {
    try {
      setRollErr(null);
      const { total, detail } = rollDiceExpression(exprToRoll);
      const now = new Date();
      const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      onAddRoll({ id: makeId('dh'), expr: exprToRoll, total, detail, at });
    } catch (e) {
      setRollErr(e instanceof Error ? e.message : 'Invalid expression');
    }
  };

  // Chart dimensions
  const CW = 760;
  const CH = 290;
  const PAD = { top: 20, right: 24, bottom: 38, left: 48 };
  const plotW = CW - PAD.left - PAD.right;
  const plotH = CH - PAD.top - PAD.bottom;

  const getValue = (s: DiceSeries, x: number) => {
    const point = s.dist.find((p) => p.value === x);
    if (!point) {
      if (mode === 'normal') return 0;
      if (mode === 'atLeast') return x < s.min ? 100 : 0;
      return x > s.max ? 100 : 0;
    }
    return mode === 'normal' ? point.prob : mode === 'atLeast' ? point.atLeast : point.atMost;
  };

  const xPos = (idx: number) =>
    xValues.length <= 1 ? PAD.left + plotW / 2 : PAD.left + (idx / (xValues.length - 1)) * plotW;
  const yPos = (val: number) => PAD.top + plotH - (val / Math.max(1, maxY)) * plotH;

  return (
    <div className="mx-auto max-w-[1220px] px-6 py-7 md:px-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <p className="text-xs text-graphite">Dice probability & live roller</p>
          <h1 className="font-display text-3xl font-semibold text-ink mt-1">Dice Lab</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => onUpdateScript(p.script)}
              className="px-2.5 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:border-cobalt/50 hover:text-cobalt transition-colors whitespace-nowrap"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Script + Chart Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-lg border border-hairline bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Probability Script</span>
              <span className="text-[11px] text-graphite font-mono-tabular">up to 4 outputs</span>
            </div>
            <textarea
              value={script}
              onChange={(e) => onUpdateScript(e.target.value)}
              rows={5}
              spellCheck={false}
              className="w-full p-3 text-xs font-mono-tabular leading-relaxed bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt resize-y"
            />
            {error && <p className="text-xs text-red-700">{error}</p>}
            <p className="text-[11px] leading-relaxed text-graphite">
              Syntax: <code className="font-mono-tabular">output 2d6+2 named "Label"</code>. Supports{' '}
              <code className="font-mono-tabular">kh/kl/dh/dl</code>, exploding{' '}
              <code className="font-mono-tabular">!</code>, target counts{' '}
              <code className="font-mono-tabular">&gt;=5</code>, and arithmetic.
            </p>
          </div>

          {/* Live Roller */}
          <div className="rounded-lg border border-hairline bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Quick Roller</span>
              {history.length > 0 && (
                <button
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1 text-[11px] text-graphite hover:text-ink"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={quickExpr}
                onChange={(e) => setQuickExpr(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRoll(quickExpr)}
                className="flex-1 px-3 py-2 text-sm font-mono-tabular bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
              <button
                onClick={() => handleRoll(quickExpr)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep whitespace-nowrap"
              >
                <Dices className="w-4 h-4" />
                Roll
              </button>
            </div>
            {rollErr && <p className="text-xs text-red-700">{rollErr}</p>}
            <div className="divide-y divide-hairline max-h-48 overflow-y-auto">
              {history.slice(0, 8).map((h) => (
                <div key={h.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-ink truncate">
                      {h.expr} <span className="text-graphite">· {h.detail}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-graphite tabular-nums">{h.at}</span>
                    <span className="font-mono-tabular font-semibold text-sm text-cobalt-deep w-8 text-right">
                      {h.total}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Distribution Graph */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-0.5 bg-well rounded-md">
                {(
                  [
                    ['normal', 'Normal'],
                    ['atLeast', 'At Least (≥)'],
                    ['atMost', 'At Most (≤)'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setMode(k)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      mode === k ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-well rounded-md">
                <button
                  onClick={() => setChartType('line')}
                  className={`px-2.5 py-1 text-xs font-medium rounded ${
                    chartType === 'line' ? 'bg-white text-ink shadow-sm' : 'text-graphite'
                  }`}
                >
                  Line
                </button>
                <button
                  onClick={() => setChartType('bar')}
                  className={`px-2.5 py-1 text-xs font-medium rounded ${
                    chartType === 'bar' ? 'bg-white text-ink shadow-sm' : 'text-graphite'
                  }`}
                >
                  Bars
                </button>
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              {series.map((s, idx) => (
                <button
                  key={`${s.name}-${idx}`}
                  onClick={() => {
                    setQuickExpr(s.expr);
                    handleRoll(s.expr);
                  }}
                  className="inline-flex items-center gap-2 text-ink hover:text-cobalt transition-colors"
                >
                  <span
                    className="w-3 h-0.5 rounded-full"
                    style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                  />
                  <span className="font-medium">{s.name}</span>
                  <span className="text-graphite font-mono-tabular">μ {s.mean.toFixed(2)}</span>
                  <Play className="w-3 h-3 text-graphite" />
                </button>
              ))}
            </div>

            {/* Interactive SVG Chart */}
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full h-auto block">
                {/* Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yVal = maxY * t;
                  const y = yPos(yVal);
                  return (
                    <g key={t}>
                      <line
                        x1={PAD.left}
                        y1={y}
                        x2={CW - PAD.right}
                        y2={y}
                        stroke="#e5e8ed"
                        strokeWidth={1}
                      />
                      <text
                        x={PAD.left - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[#525a65] text-[10px]"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        {yVal.toFixed(0)}%
                      </text>
                    </g>
                  );
                })}

                {/* X-axis ticks */}
                {xValues.map((xv, i) => {
                  const step = Math.max(1, Math.ceil(xValues.length / 22));
                  if (i % step !== 0 && i !== xValues.length - 1) return null;
                  return (
                    <text
                      key={xv}
                      x={xPos(i)}
                      y={CH - 14}
                      textAnchor="middle"
                      className="fill-[#525a65] text-[10px]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {xv}
                    </text>
                  );
                })}

                {/* Hover vertical line */}
                {hoverVal !== null && (() => {
                  const hi = xValues.indexOf(hoverVal);
                  if (hi < 0) return null;
                  return (
                    <line
                      x1={xPos(hi)}
                      y1={PAD.top}
                      x2={xPos(hi)}
                      y2={PAD.top + plotH}
                      stroke="#111418"
                      strokeDasharray="3 3"
                      strokeOpacity={0.3}
                    />
                  );
                })()}

                {/* Series */}
                {chartType === 'bar' &&
                  series.map((s, sIdx) => {
                    const groupW = xValues.length > 0 ? Math.min(34, plotW / xValues.length - 4) : 12;
                    const barW = Math.max(2, groupW / Math.max(1, series.length));
                    return xValues.map((xv, i) => {
                      const v = getValue(s, xv);
                      const x = xPos(i) - groupW / 2 + sIdx * barW;
                      const y = yPos(v);
                      return (
                        <rect
                          key={`${sIdx}-${xv}`}
                          x={x}
                          y={y}
                          width={barW - 1}
                          height={Math.max(0, PAD.top + plotH - y)}
                          fill={SERIES_COLORS[sIdx % SERIES_COLORS.length]}
                          opacity={hoverVal === null || hoverVal === xv ? 0.88 : 0.35}
                          rx={1}
                        />
                      );
                    });
                  })}

                {chartType === 'line' &&
                  series.map((s, sIdx) => {
                    const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
                    const d = xValues
                      .map((xv, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i)} ${yPos(getValue(s, xv))}`)
                      .join(' ');
                    return (
                      <g key={sIdx}>
                        <path d={d} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
                        {xValues.length <= 36 &&
                          xValues.map((xv, i) => (
                            <circle
                              key={xv}
                              cx={xPos(i)}
                              cy={yPos(getValue(s, xv))}
                              r={hoverVal === xv ? 4.5 : 2.6}
                              fill="#ffffff"
                              stroke={color}
                              strokeWidth={2}
                            />
                          ))}
                      </g>
                    );
                  })}

                {/* Hit targets */}
                {xValues.map((xv, i) => {
                  const colW = xValues.length > 1 ? plotW / (xValues.length - 1) : plotW;
                  return (
                    <rect
                      key={`hit-${xv}`}
                      x={xPos(i) - colW / 2}
                      y={PAD.top}
                      width={colW}
                      height={plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoverVal(xv)}
                      onMouseLeave={() => setHoverVal(null)}
                    />
                  );
                })}
              </svg>
            </div>

            {hoverVal !== null && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 border-t border-hairline text-xs tabular-nums">
                <span className="font-mono-tabular font-semibold text-ink">
                  Result {hoverVal} ({mode === 'normal' ? 'exact' : mode === 'atLeast' ? '≥' : '≤'})
                </span>
                {series.map((s, idx) => (
                  <span key={idx} className="font-mono-tabular" style={{ color: SERIES_COLORS[idx % SERIES_COLORS.length] }}>
                    {s.name}: {getValue(s, hoverVal).toFixed(2)}%
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Summary Table */}
          <div className="rounded-lg border border-hairline bg-surface overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-graphite">
                  <th className="py-2.5 px-4 font-medium">Series</th>
                  <th className="py-2.5 px-3 font-medium">Expression</th>
                  <th className="py-2.5 px-3 font-medium text-right">Mean</th>
                  <th className="py-2.5 px-3 font-medium text-right">Std Dev</th>
                  <th className="py-2.5 px-3 font-medium text-right">Range</th>
                  <th className="py-2.5 px-4 font-medium text-right">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {series.map((s, idx) => (
                  <tr key={idx} className="hover:bg-canvas/70">
                    <td className="py-2.5 px-4 font-medium text-ink">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-sm mr-2 align-middle"
                        style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                      />
                      {s.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-graphite">{s.expr}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right text-ink">{s.mean.toFixed(2)}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right text-graphite">{s.stdDev.toFixed(2)}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right text-graphite">
                      {s.min}–{s.max}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right text-ink">
                      {s.mode} ({s.modeProb.toFixed(1)}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
