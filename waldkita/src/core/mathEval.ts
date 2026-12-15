export interface FractionEvalResult {
  ok: boolean;
  status: 'correct' | 'unreduced' | 'wrong_format' | 'wrong';
  feedback?: string;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function parseNumberDE(raw: string): number {
  const clean = raw
    .trim()
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\s+/g, '')
    .replace(',', '.');
  if (!/^[+-]?\d+(\.\d+)?$/.test(clean)) return NaN;
  return Number(clean);
}

export function parseFraction(raw: string): { num: number; den: number } | null {
  const clean = raw
    .trim()
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\s+/g, '');
  const m = clean.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
  if (!m) return null;
  const num = Number(m[1]);
  const den = Number(m[2]);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return null;
  return { num, den };
}

/**
 * Strict fraction evaluation with non-punitive ggT reduction coaching
 * and rejection of copied decimals when a fraction is requested.
 */
export function evaluateFractionInput(
  raw: string,
  expected: string,
  requireReduced = true
): FractionEvalResult {
  let exp = parseFraction(expected);
  if (!exp) {
    const expInt = parseNumberDE(expected);
    if (Number.isFinite(expInt) && Number.isInteger(expInt)) {
      exp = { num: expInt, den: 1 };
    } else {
      return { ok: false, status: 'wrong' };
    }
  }
  const expIsInteger = exp.num % exp.den === 0;

  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, status: 'wrong_format', feedback: 'Bitte gib einen Bruch ein (z. B. 3/4).' };

  // Handle inputs without '/' (accept exact whole number if expected result is an integer; otherwise reject decimals)
  if (!trimmed.includes('/')) {
    const asNum = parseNumberDE(trimmed);
    if (Number.isFinite(asNum)) {
      if (expIsInteger) {
        if (Math.abs(asNum - exp.num / exp.den) < 1e-6) {
          return { ok: true, status: 'correct' };
        }
        return { ok: false, status: 'wrong' };
      }
      return {
        ok: false,
        status: 'wrong_format',
        feedback: 'Schreibe das Ergebnis bitte als Bruch mit Schrägstrich (z. B. 1/2 oder 3/4), nicht als Dezimalzahl.'
      };
    }
    return {
      ok: false,
      status: 'wrong_format',
      feedback: 'Gib den Bruch bitte im Format Zähler/Nenner ein (z. B. 3/4).'
    };
  }

  const parsed = parseFraction(trimmed);
  if (!parsed) {
    return {
      ok: false,
      status: 'wrong_format',
      feedback: 'Prüfe deine Bruch-Schreibweise – der Nenner muss größer als 0 sein (z. B. 3/4).'
    };
  }

  // Exact cross-multiplication equality
  if (parsed.num * exp.den !== exp.num * parsed.den) {
    return { ok: false, status: 'wrong' };
  }

  // Value is mathematically equal! Check reduction if required
  if (requireReduced) {
    const g = gcd(parsed.num, parsed.den);
    if (g > 1) {
      return {
        ok: false,
        status: 'unreduced',
        feedback: `Dein Bruch ${parsed.num}/${parsed.den} ist mathematisch schon richtig! Du kannst ihn aber noch durch ${g} kürzen.`
      };
    }
  }

  return { ok: true, status: 'correct' };
}

export function evaluateNumberInput(raw: string | number, expected: number): boolean {
  const val = typeof raw === 'number' ? raw : parseNumberDE(String(raw));
  if (!Number.isFinite(val)) return false;
  return Math.abs(val - expected) < 1e-6;
}
