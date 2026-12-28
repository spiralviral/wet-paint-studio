export type DistMap = Map<number, number>;

export interface DiceSeries {
  name: string;
  expr: string;
  dist: { value: number; prob: number; atLeast: number; atMost: number }[];
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  mode: number;
  modeProb: number;
}

const MAX_STATES = 4000;

function normalizeDist(d: DistMap): DistMap {
  let sum = 0;
  for (const p of d.values()) sum += p;
  if (sum <= 0) return new Map([[0, 1]]);
  const out = new Map<number, number>();
  for (const [k, v] of d.entries()) {
    if (v > 1e-12) out.set(k, v / sum);
  }
  return out;
}

function pruneDist(d: DistMap): DistMap {
  if (d.size <= MAX_STATES) return d;
  const sorted = Array.from(d.entries()).sort((a, b) => b[1] - a[1]).slice(0, MAX_STATES);
  return normalizeDist(new Map(sorted));
}

function convolve(a: DistMap, b: DistMap, op: (x: number, y: number) => number): DistMap {
  const out = new Map<number, number>();
  for (const [ka, va] of a.entries()) {
    for (const [kb, vb] of b.entries()) {
      const k = op(ka, kb);
      out.set(k, (out.get(k) || 0) + va * vb);
    }
  }
  return pruneDist(out);
}

function singleDieDist(sides: number, explode = false): DistMap {
  const s = Math.max(1, Math.min(100, Math.floor(sides)));
  const out = new Map<number, number>();
  if (!explode || s === 1) {
    for (let i = 1; i <= s; i++) out.set(i, 1 / s);
    return out;
  }
  // Exact geometric truncation up to 4 explosions
  const maxExp = 4;
  let probPrefix = 1;
  for (let e = 0; e <= maxExp; e++) {
    const base = e * s;
    const isLast = e === maxExp;
    const limit = isLast ? s : s - 1;
    for (let i = 1; i <= limit; i++) {
      const key = base + i;
      out.set(key, (out.get(key) || 0) + probPrefix / s);
    }
    probPrefix *= 1 / s;
  }
  return normalizeDist(out);
}

// Keep highest / lowest exact distribution via sorted multinomial enumeration (capped)
function dicePoolDist(
  count: number,
  sides: number,
  mode: 'sum' | 'kh' | 'kl' | 'dh' | 'dl' | 'gt' | 'ge' | 'lt' | 'le',
  param: number,
  explode: boolean
): DistMap {
  const n = Math.max(0, Math.min(12, Math.floor(count)));
  const s = Math.max(1, Math.min(100, Math.floor(sides)));
  if (n === 0) return new Map([[0, 1]]);

  if (mode === 'gt' || mode === 'ge' || mode === 'lt' || mode === 'le') {
    const die = singleDieDist(s, explode);
    let pSuccess = 0;
    for (const [val, p] of die.entries()) {
      const hit =
        mode === 'gt'
          ? val > param
          : mode === 'ge'
          ? val >= param
          : mode === 'lt'
          ? val < param
          : val <= param;
      if (hit) pSuccess += p;
    }
    const single = new Map<number, number>([
      [1, pSuccess],
      [0, 1 - pSuccess],
    ]);
    let acc = new Map<number, number>([[0, 1]]);
    for (let i = 0; i < n; i++) acc = convolve(acc, single, (x, y) => x + y);
    return normalizeDist(acc);
  }

  if (mode === 'sum') {
    const die = singleDieDist(s, explode);
    let acc = new Map<number, number>([[0, 1]]);
    for (let i = 0; i < n; i++) acc = convolve(acc, die, (x, y) => x + y);
    return normalizeDist(acc);
  }

  const keepCount =
    mode === 'kh' || mode === 'kl'
      ? Math.max(1, Math.min(n, param))
      : Math.max(1, n - Math.max(0, param));
  const keepHigh = mode === 'kh' || mode === 'dl';

  // Exact enumeration for small state space, Monte Carlo fallback if s^n > 60000
  if (Math.pow(s, n) <= 60000 && !explode) {
    const out = new Map<number, number>();
    const total = Math.pow(s, n);
    const rolls = new Array<number>(n).fill(1);
    const walk = (idx: number) => {
      if (idx === n) {
        const sorted = [...rolls].sort((a, b) => (keepHigh ? b - a : a - b));
        let sum = 0;
        for (let i = 0; i < keepCount; i++) sum += sorted[i];
        out.set(sum, (out.get(sum) || 0) + 1 / total);
        return;
      }
      for (let v = 1; v <= s; v++) {
        rolls[idx] = v;
        walk(idx + 1);
      }
    };
    walk(0);
    return normalizeDist(out);
  }

  // High-sample deterministic simulation fallback
  const trials = 18000;
  const out = new Map<number, number>();
  let seed = (n * 73856093) ^ (s * 19349663) ^ (keepCount * 83492791);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let t = 0; t < trials; t++) {
    const rolls: number[] = [];
    for (let i = 0; i < n; i++) {
      let r = Math.floor(rand() * s) + 1;
      if (explode && s > 1) {
        let extra = 0;
        while (r % s === 0 && extra < 4) {
          r += Math.floor(rand() * s) + 1;
          extra++;
        }
      }
      rolls.push(r);
    }
    rolls.sort((a, b) => (keepHigh ? b - a : a - b));
    let sum = 0;
    for (let i = 0; i < keepCount; i++) sum += rolls[i];
    out.set(sum, (out.get(sum) || 0) + 1 / trials);
  }
  return normalizeDist(out);
}

type Token =
  | { type: 'num'; val: number }
  | { type: 'dice'; count: number; sides: number; explode: boolean; mod?: string; param?: number }
  | { type: 'op'; val: string }
  | { type: 'lp' }
  | { type: 'rp' };

function tokenize(raw: string): Token[] {
  const s = raw.replace(/\s+/g, '').toLowerCase();
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '(') {
      tokens.push({ type: 'lp' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rp' });
      i++;
      continue;
    }
    if ('+-*/'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    const diceMatch = s
      .slice(i)
      .match(/^(\d*)d(\d+)(!)?((?:kh|kl|dh|dl)\d+|(?:>=|<=|>|<)\d+)?/);
    if (diceMatch && (diceMatch[0].includes('d'))) {
      const count = diceMatch[1] ? parseInt(diceMatch[1], 10) : 1;
      const sides = parseInt(diceMatch[2], 10);
      const explode = Boolean(diceMatch[3]);
      const tail = diceMatch[4];
      let mod: string | undefined;
      let param: number | undefined;
      if (tail) {
        const m = tail.match(/^(kh|kl|dh|dl|>=|<=|>|<)(\d+)$/);
        if (m) {
          mod = m[1];
          param = parseInt(m[2], 10);
        }
      }
      tokens.push({ type: 'dice', count, sides, explode, mod, param });
      i += diceMatch[0].length;
      continue;
    }
    const numMatch = s.slice(i).match(/^\d+/);
    if (numMatch) {
      tokens.push({ type: 'num', val: parseInt(numMatch[0], 10) });
      i += numMatch[0].length;
      continue;
    }
    throw new Error(`Unexpected symbol "${ch}" in expression`);
  }
  return tokens;
}

export function evaluateDiceDist(expr: string): DistMap {
  const tokens = tokenize(expr);
  let pos = 0;

  const parseAddSub = (): DistMap => {
    let left = parseMulDiv();
    while (pos < tokens.length) {
      const t = tokens[pos];
      if (t.type === 'op' && (t.val === '+' || t.val === '-')) {
        pos++;
        const right = parseMulDiv();
        left = convolve(left, right, t.val === '+' ? (a, b) => a + b : (a, b) => a - b);
      } else break;
    }
    return left;
  };

  const parseMulDiv = (): DistMap => {
    let left = parseUnary();
    while (pos < tokens.length) {
      const t = tokens[pos];
      if (t.type === 'op' && (t.val === '*' || t.val === '/')) {
        pos++;
        const right = parseUnary();
        left = convolve(
          left,
          right,
          t.val === '*' ? (a, b) => a * b : (a, b) => (b === 0 ? 0 : Math.floor(a / b))
        );
      } else break;
    }
    return left;
  };

  const parseUnary = (): DistMap => {
    const t = tokens[pos];
    if (t && t.type === 'op' && t.val === '-') {
      pos++;
      const inner = parseUnary();
      const out = new Map<number, number>();
      for (const [k, v] of inner.entries()) out.set(-k, v);
      return out;
    }
    return parsePrimary();
  };

  const parsePrimary = (): DistMap => {
    const t = tokens[pos];
    if (!t) throw new Error('Incomplete dice expression');
    if (t.type === 'num') {
      pos++;
      return new Map([[t.val, 1]]);
    }
    if (t.type === 'dice') {
      pos++;
      let mode: 'sum' | 'kh' | 'kl' | 'dh' | 'dl' | 'gt' | 'ge' | 'lt' | 'le' = 'sum';
      if (t.mod === 'kh') mode = 'kh';
      else if (t.mod === 'kl') mode = 'kl';
      else if (t.mod === 'dh') mode = 'dh';
      else if (t.mod === 'dl') mode = 'dl';
      else if (t.mod === '>=') mode = 'ge';
      else if (t.mod === '<=') mode = 'le';
      else if (t.mod === '>') mode = 'gt';
      else if (t.mod === '<') mode = 'lt';
      return dicePoolDist(t.count, t.sides, mode, t.param ?? 1, t.explode);
    }
    if (t.type === 'lp') {
      pos++;
      const inner = parseAddSub();
      if (!tokens[pos] || tokens[pos].type !== 'rp') {
        throw new Error('Missing closing parenthesis');
      }
      pos++;
      return inner;
    }
    throw new Error('Invalid token in expression');
  };

  const result = parseAddSub();
  if (pos < tokens.length) throw new Error('Unexpected trailing input');
  return normalizeDist(result);
}

export function buildSeries(name: string, expr: string): DiceSeries {
  const distMap = evaluateDiceDist(expr);
  const keys = Array.from(distMap.keys()).sort((a, b) => a - b);
  const min = keys[0];
  const max = keys[keys.length - 1];

  let mean = 0;
  let mode = keys[0];
  let modeProb = 0;
  for (const k of keys) {
    const p = distMap.get(k) || 0;
    mean += k * p;
    if (p > modeProb) {
      modeProb = p;
      mode = k;
    }
  }
  let variance = 0;
  for (const k of keys) {
    const p = distMap.get(k) || 0;
    variance += Math.pow(k - mean, 2) * p;
  }

  let running = 0;
  const dist = keys.map((value) => {
    const prob = distMap.get(value) || 0;
    const atMost = running + prob;
    const atLeast = Math.max(0, 1 - running);
    running += prob;
    return {
      value,
      prob: prob * 100,
      atLeast: atLeast * 100,
      atMost: atMost * 100,
    };
  });

  return {
    name,
    expr,
    dist,
    mean,
    stdDev: Math.sqrt(Math.max(0, variance)),
    min,
    max,
    mode,
    modeProb: modeProb * 100,
  };
}

export function parseDiceScript(script: string): { series: DiceSeries[]; error: string | null } {
  const lines = script
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('#'));

  if (lines.length === 0) {
    return { series: [], error: 'Enter at least one expression, e.g. output 2d6+2 named "Check"' };
  }

  const series: DiceSeries[] = [];
  for (const line of lines.slice(0, 4)) {
    try {
      const m = line.match(/^(?:output\s+)?(.+?)(?:\s+named\s+"([^"]+)")?$/i);
      if (!m) continue;
      const expr = m[1].trim();
      const name = m[2]?.trim() || expr;
      series.push(buildSeries(name, expr));
    } catch (err) {
      return {
        series: [],
        error: err instanceof Error ? `${err.message} (${line})` : `Could not parse "${line}"`,
      };
    }
  }
  return { series, error: null };
}

export function rollDiceExpression(expr: string): { total: number; detail: string } {
  const tokens = tokenize(expr);
  let pos = 0;
  const notes: string[] = [];

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (pos < tokens.length) {
      const t = tokens[pos];
      if (t.type === 'op' && (t.val === '+' || t.val === '-')) {
        pos++;
        const right = parseMulDiv();
        left = t.val === '+' ? left + right : left - right;
      } else break;
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parseUnary();
    while (pos < tokens.length) {
      const t = tokens[pos];
      if (t.type === 'op' && (t.val === '*' || t.val === '/')) {
        pos++;
        const right = parseUnary();
        left = t.val === '*' ? left * right : right === 0 ? 0 : Math.floor(left / right);
      } else break;
    }
    return left;
  };

  const parseUnary = (): number => {
    const t = tokens[pos];
    if (t && t.type === 'op' && t.val === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    const t = tokens[pos];
    if (!t) throw new Error('Incomplete roll');
    if (t.type === 'num') {
      pos++;
      notes.push(String(t.val));
      return t.val;
    }
    if (t.type === 'dice') {
      pos++;
      const rolls: number[] = [];
      for (let i = 0; i < Math.min(30, t.count); i++) {
        let r = Math.floor(Math.random() * t.sides) + 1;
        if (t.explode && t.sides > 1) {
          let guard = 0;
          while (r % t.sides === 0 && guard < 5) {
            r += Math.floor(Math.random() * t.sides) + 1;
            guard++;
          }
        }
        rolls.push(r);
      }
      if (t.mod === '>=' || t.mod === '<=' || t.mod === '>' || t.mod === '<') {
        const p = t.param ?? 1;
        const hits = rolls.filter((r) =>
          t.mod === '>=' ? r >= p : t.mod === '<=' ? r <= p : t.mod === '>' ? r > p : r < p
        ).length;
        notes.push(`[${rolls.join(', ')}]→${hits} hits`);
        return hits;
      }
      let kept = [...rolls];
      if (t.mod === 'kh') kept = [...rolls].sort((a, b) => b - a).slice(0, t.param ?? 1);
      else if (t.mod === 'kl') kept = [...rolls].sort((a, b) => a - b).slice(0, t.param ?? 1);
      else if (t.mod === 'dh') kept = [...rolls].sort((a, b) => b - a).slice(t.param ?? 1);
      else if (t.mod === 'dl') kept = [...rolls].sort((a, b) => a - b).slice(t.param ?? 1);
      const sum = kept.reduce((acc, v) => acc + v, 0);
      notes.push(`[${rolls.join(', ')}]${t.mod ? `→(${kept.join(', ')})` : ''}`);
      return sum;
    }
    if (t.type === 'lp') {
      pos++;
      const v = parseAddSub();
      if (tokens[pos]?.type === 'rp') pos++;
      return v;
    }
    throw new Error('Invalid roll expression');
  };

  const total = parseAddSub();
  return { total, detail: notes.join(' · ') };
}
