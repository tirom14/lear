'use strict';

/* ==========================================================
   ЧАСТИНА A: загальні функції + рівень 1 («Числовий ліс»)
   + рівень 2 («Терези порівняння»)

   Кожен рівень має 20 підрівнів × 10 завдань. Складність задає
   число t від 0 до 1: t = (підрівень − 1 + номер завдання / 10) / 20.
   Тобто кожен наступний підрівень трохи складніший (приблизно на 5%),
   а всередині підрівня завдання теж ідуть від легших до складніших.
   ========================================================== */

/* ---------- Загальні допоміжні функції ---------- */
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Вибір з вагами: [[вага, значення], ...] */
function weighted(list) {
  let total = 0;
  for (const x of list) total += Math.max(0, x[0]);
  let r = Math.random() * total;
  for (const x of list) {
    if (x[0] <= 0) continue;
    r -= x[0];
    if (r < 0) return x[1];
  }
  return list.find((x) => x[0] > 0)[1];
}

/* Українська множина: 1 яблуко, 2 яблука, 5 яблук */
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/* ---------- Візуальні помічники ---------- */
const FRUITS = ['🍎', '🍐', '🍓', '🍪', '🧸', '🚗', '🐟', '⚽', '⭐', '🎈'];

function items(n, emoji, crossed) {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<span class="item${i >= n - (crossed || 0) ? ' crossed' : ''}">${emoji}</span>`;
  }
  return s;
}
const group = (n, emoji, crossed) => `<div class="group">${items(n, emoji, crossed)}</div>`;
const op = (s) => `<span class="op-sign">${s}</span>`;
const qMark = '<span class="op-sign cmp-q">?</span>';
const coin = (v) => `<span class="coin"><b>${v}</b><small>грн</small></span>`;

/* Блоки по 10 (для десятків) */
const bundles = (n, crossed) => '<div class="group">' +
  Array.from({ length: n }, (_, i) =>
    `<span class="ten-block${i >= n - (crossed || 0) ? ' crossed' : ''}">10</span>`).join('') + '</div>';

/* Числовий рядок: показує числа, а потрібне замінює на «?» */
function numline(vals, hole) {
  return '<div class="numline">' + vals.map((v) =>
    v === hole ? '<span class="nl-cell nl-q">?</span>' : `<span class="nl-cell">${v}</span>`).join('') + '</div>';
}

/* Варіанти відповідей-чисел (завжди унікальні, в межах lo..hi) */
function numOptions(correct, o) {
  o = o || {};
  const count = o.count || 4;
  const lo = o.lo === undefined ? 0 : o.lo;
  let hi = o.hi === undefined ? 100 : o.hi;
  hi = Math.max(hi, lo + count - 1, correct);
  const unit = o.unit ? ' ' + o.unit : '';
  const set = new Set([correct]);
  const pool = shuffle([correct - 1, correct + 1, correct - 2, correct + 2, correct + 3, correct - 3, correct + 10, correct - 10])
    .filter((v) => v >= lo && v <= hi && v !== correct);
  for (const v of pool) { if (set.size >= count) break; set.add(v); }
  let guard = 0;
  while (set.size < count && guard++ < 80) set.add(rnd(lo, hi));
  return [...set].sort((a, b) => a - b).map((v) => ({ label: v + unit, value: String(v) }));
}

/* ==========================================================
   РІВЕНЬ 1 — «Числовий ліс»
   Підрівні 1–7: усе в межах 10 (суми дедалі більші).
   Підрівні 8–11: числа до 20 без переходу через десяток.
   Підрівні 12–20: поступово з переходом через десяток,
   десятки до 100, лічба по 2 і по 5.
   ========================================================== */
const crossAdd = (a, b) => a % 10 !== 0 && (a % 10) + b > 10;
const crossSub = (a, b) => a > 10 && a < 20 && b > a % 10;

function fcfg(t) {
  let max;
  if (t < 0.35) max = 4 + Math.floor(t / 0.35 * 7);
  else if (t < 0.65) max = 10 + Math.floor((t - 0.35) / 0.30 * 11);
  else max = 20;
  max = clamp(max, 4, 20);
  const crossP = t < 0.55 ? 0 : clamp((t - 0.55) / 0.35, 0, 1) * 0.75;
  return { t, max, crossP };
}

function addPair(c, wantCross) {
  let a, b, g = 0;
  do {
    a = rnd(1, c.max - 1);
    b = rnd(1, Math.min(9, c.max - a));
    g++;
  } while (g < 80 && crossAdd(a, b) !== wantCross);
  return [a, b];
}

function subPair(c, wantCross) {
  let a, b, g = 0;
  do {
    a = rnd(2, Math.min(c.max, 19));
    b = rnd(1, Math.min(9, a - 1));
    g++;
  } while (g < 80 && crossSub(a, b) !== wantCross);
  return [a, b];
}

function fAdd(c) {
  const [a, b] = addPair(c, Math.random() < c.crossP);
  const e = pick(FRUITS);
  let hintText;
  if (crossAdd(a, b)) hintText = `${a} і ${10 - a} — це 10. Додай ще ${b - (10 - a)}.`;
  else if (a > 10) hintText = 'Десяток лишається. Додай одиниці.';
  else hintText = 'Порахуй усі предмети разом.';
  return {
    key: `+${a}_${b}`,
    text: `Скільки буде ${a} + ${b}?`,
    visual: '',
    options: numOptions(a + b, { lo: 0, hi: c.max }),
    correct: String(a + b),
    hintText,
    hintVisual: group(a, e) + op('+') + group(b, e)
  };
}

function fSub(c) {
  const [a, b] = subPair(c, Math.random() < c.crossP);
  const e = pick(FRUITS);
  let hintText;
  if (crossSub(a, b)) { const x = a - 10; hintText = `${a} − ${x} = 10. Ще мінус ${b - x}.`; }
  else if (a > 10) hintText = 'Забери одиниці. Десяток не чіпай.';
  else hintText = 'Закреслені забрали. Порахуй решту.';
  return {
    key: `-${a}_${b}`,
    text: `Скільки буде ${a} − ${b}?`,
    visual: '',
    options: numOptions(a - b, { lo: 0, hi: c.max }),
    correct: String(a - b),
    hintText,
    hintVisual: group(a, e, b)
  };
}

/* Сусіди числа: після, перед, між */
function fNext(c) {
  const max = Math.max(c.max, 5);
  const kind = pick(['after', 'before', 'between']);
  let ans, text;
  if (kind === 'after') { const n = rnd(1, max - 1); ans = n + 1; text = `Яке число після ${n}?`; }
  else if (kind === 'before') { const n = rnd(2, max); ans = n - 1; text = `Яке число перед ${n}?`; }
  else { const n = rnd(1, max - 2); ans = n + 1; text = `Яке число між ${n} і ${n + 2}?`; }
  const vals = [];
  for (let v = ans - 2; v <= ans + 2; v++) if (v >= 0) vals.push(v);
  return {
    key: `nx_${kind}_${ans}`,
    text,
    visual: '',
    options: numOptions(ans, { lo: 0, hi: max }),
    correct: String(ans),
    hintText: 'Дивись на числовий рядок.',
    hintVisual: numline(vals, ans)
  };
}

/* Склад числа: 7 — це 3 і скільки? */
function fDecomp(c) {
  const e = pick(FRUITS);
  let n, a;
  if (c.t >= 0.4 && c.max >= 11 && Math.random() < 0.45) { n = rnd(11, Math.min(19, c.max)); a = 10; }
  else { n = rnd(3, Math.min(10, c.max)); a = rnd(1, n - 1); }
  const ans = n - a;
  return {
    key: `dc_${n}_${a}`,
    text: `${n} — це ${a} і скільки?`,
    visual: '',
    options: numOptions(ans, { lo: 0, hi: Math.max(n, 6) }),
    correct: String(ans),
    hintText: `Закреслені — це ${a}. Порахуй решту.`,
    hintVisual: group(n, e, a)
  };
}

/* Пропущений доданок: 3 + ? = 8 */
function fMissAdd(c) {
  const [a, b] = addPair(c, Math.random() < c.crossP);
  const s = a + b, e = pick(FRUITS), swap = Math.random() < 0.5;
  const known = swap ? b : a, ans = swap ? a : b;
  return {
    key: `ma_${a}_${b}_${swap ? 1 : 0}`,
    text: 'Яке число пропущено?',
    visual: swap ? qMark + op(`+ ${b} = ${s}`) : op(`${a} +`) + qMark + op(`= ${s}`),
    options: numOptions(ans, { lo: 0, hi: c.max }),
    correct: String(ans),
    hintText: `Скільки додати, щоб стало ${s}?`,
    hintVisual: group(known, e) + op('→') + group(s, e)
  };
}

/* Пропущене віднімання: 8 − ? = 5  або  ? − 3 = 4 */
function fMissSub(c) {
  const [a, b] = subPair(c, Math.random() < c.crossP);
  const d = a - b, e = pick(FRUITS);
  if (c.t > 0.5 && Math.random() < 0.4) {
    return {
      key: `mm_${a}_${b}`,
      text: 'Яке число пропущено?',
      visual: qMark + op(`− ${b} = ${d}`),
      options: numOptions(a, { lo: 0, hi: c.max }),
      correct: String(a),
      hintText: `Додай ${b} до ${d}.`,
      hintVisual: group(d, e) + op('+') + group(b, e)
    };
  }
  return {
    key: `ms_${a}_${b}`,
    text: 'Яке число пропущено?',
    visual: op(`${a} −`) + qMark + op(`= ${d}`),
    options: numOptions(b, { lo: 0, hi: c.max }),
    correct: String(b),
    hintText: 'Порахуй закреслені.',
    hintVisual: group(a, e, b)
  };
}

/* Задачі з коротким сюжетом */
const NOUNS = [
  { one: 'яблуко', few: 'яблука', many: 'яблук', e: '🍎' },
  { one: 'груша', few: 'груші', many: 'груш', e: '🍐' },
  { one: 'цукерка', few: 'цукерки', many: 'цукерок', e: '🍬' },
  { one: 'кулька', few: 'кульки', many: 'кульок', e: '🎈' },
  { one: 'олівець', few: 'олівці', many: 'олівців', e: '✏️' },
  { one: 'квітка', few: 'квітки', many: 'квіток', e: '🌷' },
  { one: 'зірка', few: 'зірки', many: 'зірок', e: '⭐' },
  { one: 'рибка', few: 'рибки', many: 'рибок', e: '🐟' },
  { one: 'м’яч', few: 'м’ячі', many: 'м’ячів', e: '⚽' },
  { one: 'пташка', few: 'пташки', many: 'пташок', e: '🐦' }
];
const nn = (n, N) => `${n} ${plural(n, N.one, N.few, N.many)}`;

function fStory(c) {
  const N = pick(NOUNS);
  if (Math.random() < 0.5 || c.t < 0.12) {
    const [a, b] = addPair(c, Math.random() < c.crossP);
    const tpl = rnd(0, 2);
    const text = [
      `Було ${nn(a, N)}. Додали ${b}. Скільки стало?`,
      `У Сови ${nn(a, N)}, у Кота ${b}. Скільки разом?`,
      `На столі ${nn(a, N)}. Принесли ще ${b}. Скільки тепер?`
    ][tpl];
    return {
      key: `s+${a}_${b}_${tpl}`,
      text,
      visual: '',
      options: numOptions(a + b, { lo: 0, hi: c.max }),
      correct: String(a + b),
      hintText: 'Додай. Порахуй усе разом.',
      hintVisual: group(a, N.e) + op('+') + group(b, N.e)
    };
  }
  const [a, b] = subPair(c, Math.random() < c.crossP);
  const tpl = rnd(0, 2);
  const text = [
    `Було ${nn(a, N)}. Забрали ${b}. Скільки лишилось?`,
    `У Сови ${nn(a, N)}. Віддала ${b}. Скільки лишилось?`,
    `У коробці ${nn(a, N)}. Узяли ${b}. Скільки лишилось?`
  ][tpl];
  return {
    key: `s-${a}_${b}_${tpl}`,
    text,
    visual: '',
    options: numOptions(a - b, { lo: 0, hi: c.max }),
    correct: String(a - b),
    hintText: 'Забрали — закреслено. Порахуй решту.',
    hintVisual: group(a, N.e, b)
  };
}

/* «На 2 більше» / «на 3 менше» */
function fMore(c) {
  const more = Math.random() < 0.55;
  const b = rnd(1, Math.min(5, c.max - 1));
  const a = more ? rnd(1, c.max - b) : rnd(b + 1, c.max);
  const ans = more ? a + b : a - b;
  const vals = [];
  for (let v = Math.min(a, ans) - 1; v <= Math.max(a, ans) + 1; v++) if (v >= 0) vals.push(v);
  return {
    key: `mo${more ? '+' : '-'}${a}_${b}`,
    text: `Яке число на ${b} ${more ? 'більше' : 'менше'} за ${a}?`,
    visual: '',
    options: numOptions(ans, { lo: 0, hi: c.max }),
    correct: String(ans),
    hintText: `Лічи ${more ? 'вперед' : 'назад'} від ${a}.`,
    hintVisual: numline(vals, ans)
  };
}

/* Вираз із заданим результатом: 3 + 5 або 11 − 3 */
function exprWithResult(r, maxV) {
  const canAdd = r >= 2, canSub = r + 1 <= maxV;
  const useAdd = canAdd && (!canSub || Math.random() < 0.5);
  if (useAdd) { const a = rnd(1, r - 1); return { t: `${a} + ${r - a}`, v: r }; }
  const b = rnd(1, Math.min(9, maxV - r));
  return { t: `${r + b} − ${b}`, v: r };
}

/* «Який приклад дорівнює 8?» */
function fWhich(c) {
  const N = rnd(3, c.max);
  const maxV = Math.min(20, c.max + 2);
  const right = exprWithResult(N, maxV);
  const cands = shuffle([N - 2, N - 1, N + 1, N + 2]).filter((v) => v >= 1);
  const opts = [right];
  for (const r of cands) {
    if (opts.length >= 4) break;
    const x = exprWithResult(r, maxV);
    if (!opts.some((o) => o.t === x.t)) opts.push(x);
  }
  return {
    key: `wh${N}_${right.t}`,
    text: `Який приклад дорівнює ${N}?`,
    visual: '',
    options: shuffle(opts).map((o) => ({ label: o.t, value: o.t })),
    correct: right.t,
    hintText: 'Порахуй кожен приклад по черзі.',
    hintVisual: group(N, pick(FRUITS))
  };
}

/* Послідовності: лічба десятками, по 2, по 5 */
function seqTask(start, step, hole, text, hintText) {
  const seq = [0, 1, 2, 3].map((k) => start + k * step);
  const ans = seq[hole];
  const shown = seq.map((v, k) => (k === hole ? qMark : op(v))).join('');
  const abs = Math.abs(step);
  const pool = shuffle([ans + abs, ans - abs, ans + 1, ans - 1, ans + 2 * abs, ans - 2 * abs])
    .filter((v) => v >= 0 && v !== ans);
  const opts = [ans].concat(pool.slice(0, 3)).sort((a, b) => a - b)
    .map((v) => ({ label: String(v), value: String(v) }));
  return {
    key: `sq${start}_${step}_${hole}`,
    text,
    visual: shown,
    options: opts,
    correct: String(ans),
    hintText,
    hintVisual: op(step > 0 ? `+${abs} &nbsp; +${abs} &nbsp; +${abs}` : `−${abs} &nbsp; −${abs} &nbsp; −${abs}`)
  };
}

function fTens(c) {
  const t = c.t;
  const kind = weighted([
    [3, 'seq'],
    [t < 0.35 ? 0 : 2, 'count'],
    [t < 0.45 ? 0 : 2, 'plus'],
    [t < 0.5 ? 0 : 2.5, 'ones'],
    [t < 0.55 ? 0 : 2.5, 'add'],
    [t < 0.6 ? 0 : 2, 'sub']
  ]);
  if (kind === 'seq') {
    const down = Math.random() < 0.3;
    const start = down ? rnd(5, 9) * 10 : rnd(1, 7) * 10;
    return seqTask(start, down ? -10 : 10, rnd(1, 3), 'Лічимо десятками. Яке число пропущено?',
      down ? 'Щоразу мінус 10.' : 'Щоразу плюс 10.');
  }
  if (kind === 'count') {
    const k = rnd(1, 9);
    return {
      key: `tc${k}`,
      text: `Скільки десятків у ${k * 10}?`,
      visual: '',
      options: numOptions(k, { lo: 1, hi: 10 }),
      correct: String(k),
      hintText: 'У кожному блоці 10. Порахуй блоки.',
      hintVisual: bundles(k)
    };
  }
  if (kind === 'ones') {
    const d = rnd(1, 9), u = rnd(1, 9), n = d * 10 + u;
    const swapped = u * 10 + d;
    const set = new Set([n]);
    if (swapped !== n) set.add(swapped);
    shuffle([n + 1, n - 1, n + 10, n - 10]).forEach((v) => { if (set.size < 4 && v >= 10 && v <= 99) set.add(v); });
    return {
      key: `to${n}`,
      text: `${d} ${plural(d, 'десяток', 'десятки', 'десятків')} і ${u} ${plural(u, 'одиниця', 'одиниці', 'одиниць')}. Яке число?`,
      visual: '',
      options: [...set].sort((a, b) => a - b).map((v) => ({ label: String(v), value: String(v) })),
      correct: String(n),
      hintText: 'Спочатку десятки, потім одиниці.',
      hintVisual: bundles(d) + op('+') + group(u, '🔹')
    };
  }
  if (kind === 'plus') {
    const a = rnd(1, 9) * 10, u = rnd(1, 9);
    return {
      key: `tp${a}_${u}`,
      text: `Скільки буде ${a} + ${u}?`,
      visual: '',
      options: numOptions(a + u, { lo: 10, hi: 99 }),
      correct: String(a + u),
      hintText: 'Десятки лишаються. Додай одиниці.',
      hintVisual: bundles(a / 10) + op('+') + group(u, '🔹')
    };
  }
  if (kind === 'add') {
    const a = rnd(1, 8) * 10, b = rnd(1, (100 - a) / 10) * 10;
    return {
      key: `ta${a}_${b}`,
      text: `Скільки буде ${a} + ${b}?`,
      visual: '',
      options: numOptions(a + b, { lo: 10, hi: 100 }),
      correct: String(a + b),
      hintText: `Додай десятки: ${a / 10} + ${b / 10}.`,
      hintVisual: bundles(a / 10) + op('+') + bundles(b / 10)
    };
  }
  const a = rnd(2, 10) * 10, b = rnd(1, a / 10 - 1) * 10;
  return {
    key: `ts${a}_${b}`,
    text: `Скільки буде ${a} − ${b}?`,
    visual: '',
    options: numOptions(a - b, { lo: 0, hi: 100 }),
    correct: String(a - b),
    hintText: `Відніми десятки: ${a / 10} − ${b / 10}.`,
    hintVisual: bundles(a / 10, b / 10)
  };
}

function fSkip(c) {
  const five = c.t >= 0.6 && Math.random() < 0.45;
  if (five) {
    const start = rnd(1, 6) * 5;
    return seqTask(start, 5, rnd(1, 3), 'Лічимо по 5. Яке число пропущено?', 'Щоразу плюс 5.');
  }
  const start = pick([2, 4, 6, 1, 3, 5, 8]);
  return seqTask(start, 2, rnd(1, 3), 'Лічимо по 2. Яке число пропущено?', 'Щоразу плюс 2.');
}

function forestTask(t) {
  const c = fcfg(t);
  const fn = weighted([
    [4, fAdd],
    [t < 0.04 ? 0 : 4, fSub],
    [3 * clamp(1 - t * 2.2, 0, 1), fNext],
    [t < 0.38 ? 2.2 : 0.8, fDecomp],
    [t < 0.12 ? 0 : 2.4, fMissAdd],
    [t < 0.28 ? 0 : 1.6, fMissSub],
    [t < 0.10 ? 0 : 3, fStory],
    [t < 0.20 ? 0 : 1.4, fMore],
    [t < 0.25 ? 0 : 1.5, fWhich],
    [t < 0.32 ? 0 : clamp((t - 0.3) * 5, 0.5, 3), fTens],
    [t < 0.40 ? 0 : 1.2, fSkip]
  ]);
  return fn(c);
}

/* ==========================================================
   РІВЕНЬ 2 — «Терези порівняння» (>, <, =)
   Числа до 10 → до 20 → до 50 → до 100, потім вирази.
   ========================================================== */
function sMax(t) {
  let m;
  if (t < 0.30) m = 4 + Math.floor(t / 0.30 * 7);
  else if (t < 0.55) m = 10 + Math.floor((t - 0.30) / 0.25 * 11);
  else if (t < 0.80) m = 20 + Math.floor((t - 0.55) / 0.25 * 30);
  else m = 50 + Math.floor((t - 0.80) / 0.20 * 50);
  return clamp(m, 4, 100);
}

const plain = (n) => ({ t: String(n), v: n, isExpr: false });

function badge(n) {
  return `<div class="group">${op(Math.floor(n / 10) + ' дес. ' + (n % 10) + ' од.')}</div>`;
}

function cmpTask(L, R, mode) {
  const vL = L.v, vR = R.v;
  const correct = vL > vR ? '>' : vL < vR ? '<' : '=';
  const e = pick(FRUITS);
  let hintText, hintVisual;
  if (mode === 'big') {
    hintText = 'Спершу порівняй десятки.';
    hintVisual = badge(vL) + qMark + badge(vR);
  } else if (mode === 'expr') {
    const parts = [L, R].filter((x) => x.isExpr).map((x) => `${x.t} = ${x.v}`);
    hintText = `${parts.join('. ')}. Тепер порівняй.`;
    hintVisual = group(vL, e) + qMark + group(vR, e);
  } else {
    hintText = 'Де більше предметів — те число більше.';
    hintVisual = group(vL, e) + qMark + group(vR, e);
  }
  return {
    key: `cmp_${L.t}?${R.t}`,
    text: 'Який знак поставити?',
    visual: op(L.t) + qMark + op(R.t),
    options: [{ label: '<', value: '<' }, { label: '=', value: '=' }, { label: '>', value: '>' }],
    correct,
    hintText,
    hintVisual
  };
}

function sCmp(c) {
  const eq = c.t < 0.04 ? 0.08 : 0.2;
  const lo = c.max > 20 ? 10 : 1;
  const a = rnd(lo, c.max);
  let b;
  const r = Math.random();
  if (r < eq) b = a;
  else if (c.max > 20 && r < 0.6) b = clamp(Math.floor(a / 10) * 10 + rnd(0, 9), lo, c.max);
  else b = rnd(lo, c.max);
  return cmpTask(plain(a), plain(b), c.max > 20 ? 'big' : 'small');
}

/* «Яке число більше / найбільше / менше / найменше?» */
function sPickMax(c) {
  const k = c.t < 0.25 ? 2 : 3;
  const mode = pick(['max', 'min']);
  const lo = c.max > 20 ? 10 : 1;
  const nums = new Set();
  let g = 0;
  while (nums.size < k && g++ < 80) nums.add(rnd(lo, c.max));
  const arr = [...nums];
  const ans = mode === 'max' ? Math.max(...arr) : Math.min(...arr);
  const text = k === 2
    ? (mode === 'max' ? 'Яке число більше?' : 'Яке число менше?')
    : (mode === 'max' ? 'Яке число найбільше?' : 'Яке число найменше?');
  const e = pick(FRUITS);
  const sorted = arr.slice().sort((x, y) => x - y);
  return {
    key: `pm_${mode}_${sorted.join('_')}`,
    text,
    visual: '',
    options: shuffle(arr).map((v) => ({ label: String(v), value: String(v) })),
    correct: String(ans),
    hintText: c.max > 20
      ? 'Спершу порівняй десятки.'
      : (mode === 'max' ? 'Де предметів більше — те число більше.' : 'Де предметів менше — те число менше.'),
    hintVisual: c.max > 20 ? arr.map(badge).join('') : arr.map((v) => group(v, e)).join(op('·'))
  };
}

function rndExpr(maxV) {
  if (Math.random() < 0.5) {
    const a = rnd(1, Math.min(12, maxV - 1)), b = rnd(1, Math.min(9, maxV - a));
    return { t: `${a} + ${b}`, v: a + b, isExpr: true };
  }
  const a = rnd(3, maxV), b = rnd(1, Math.min(9, a - 1));
  return { t: `${a} − ${b}`, v: a - b, isExpr: true };
}

function sCmpExprNum(c) {
  const e = rndExpr(c.t < 0.5 ? 10 : 20);
  const n = clamp(e.v + pick([-2, -1, 0, 0, 1, 2]), 1, 20);
  return Math.random() < 0.5 ? cmpTask(e, plain(n), 'expr') : cmpTask(plain(n), e, 'expr');
}

function sCmpExprExpr(c) {
  const maxV = c.t < 0.6 ? 10 : 20;
  let L, R, g = 0;
  do { L = rndExpr(maxV); R = rndExpr(maxV); }
  while ((Math.abs(L.v - R.v) > 4 || L.t === R.t) && ++g < 60);
  return cmpTask(L, R, 'expr');
}

/* «Яке число підходить?  ? > 7» */
function sFill(c) {
  const max = Math.min(c.max, 30);
  const gt = Math.random() < 0.5;
  const b = rnd(3, Math.max(4, max - 3));
  const valid = (x) => (gt ? x > b : x < b);
  const all = [];
  for (let x = 0; x <= max; x++) all.push(x);
  const right = pick(all.filter(valid));
  const wrong = shuffle(all.filter((x) => !valid(x))).slice(0, 3);
  const flip = Math.random() < 0.5;
  const vis = gt
    ? (flip ? op(`${b} <`) + qMark : qMark + op(`> ${b}`))
    : (flip ? op(`${b} >`) + qMark : qMark + op(`< ${b}`));
  const vals = [];
  for (let v = Math.max(0, b - 3); v <= b + 3; v++) vals.push(v);
  return {
    key: `fl_${gt ? 'gt' : 'lt'}_${b}_${right}`,
    text: 'Яке число підходить?',
    visual: vis,
    options: [right].concat(wrong).sort((x, y) => x - y).map((v) => ({ label: String(v), value: String(v) })),
    correct: String(right),
    hintText: 'Дивись на числовий рядок.',
    hintVisual: numline(vals, -1)
  };
}

function sBetween(c) {
  const a = rnd(1, Math.max(2, c.max - 2));
  const ans = a + 1;
  return {
    key: `bt_${a}`,
    text: `Яке число більше ${a} і менше ${a + 2}?`,
    visual: '',
    options: numOptions(ans, { lo: 0, hi: c.max }),
    correct: String(ans),
    hintText: 'Дивись на числовий рядок.',
    hintVisual: numline([Math.max(0, a - 1), a, ans, a + 2, a + 3], ans)
  };
}

function sDiff(c) {
  const max = Math.min(c.max, 20);
  const a = rnd(3, max), b = rnd(1, a - 1), e = pick(FRUITS);
  return {
    key: `df_${a}_${b}`,
    text: `На скільки ${a} більше за ${b}?`,
    visual: '',
    options: numOptions(a - b, { lo: 0, hi: max }),
    correct: String(a - b),
    hintText: 'Закреслено менше число. Порахуй решту.',
    hintVisual: group(a, e, b)
  };
}

/* Терези з предметами: яка чаша важча? */
function sBalance(c) {
  const max = Math.min(c.max, 10);
  const n1 = rnd(1, max);
  const n2 = Math.random() < 0.15 ? n1 : rnd(1, max);
  const e = pick(FRUITS);
  return {
    key: `bl_${n1}_${n2}`,
    text: 'Яка чаша важча?',
    visual: group(n1, e) + op('⚖️') + group(n2, e),
    options: [{ label: 'ліва', value: 'L' }, { label: 'права', value: 'R' }, { label: 'однаково', value: 'E' }],
    correct: n1 > n2 ? 'L' : n1 < n2 ? 'R' : 'E',
    hintText: 'Де предметів більше — та чаша важча.',
    hintVisual: op(`${n1}`) + qMark + op(`${n2}`)
  };
}

function scalesTask(t) {
  const c = { t, max: sMax(t) };
  const fn = weighted([
    [5, sCmp],
    [t < 0.5 ? 2.5 * (1 - 2 * t) + 0.2 : 0, sBalance],
    [t < 0.08 ? 0 : 2, sPickMax],
    [t < 0.20 ? 0 : 2, sFill],
    [t < 0.30 ? 0 : 3, sCmpExprNum],
    [t < 0.40 ? 0 : 1.2, sBetween],
    [t < 0.50 ? 0 : 3, sCmpExprExpr],
    [t < 0.60 ? 0 : 1.5, sDiff]
  ]);
  return fn(c);
}

/* ==========================================================
   ЧАСТИНА B: рівень 3 («Країна величин»),
   рівень 4 («Геометричний замок») і вибір завдання.
   ========================================================== */

/* ==========================================================
   РІВЕНЬ 3 — «Країна величин»: см, дм, кг, гривні, копійки
   ========================================================== */
function rulerSVG(a, b, mark) {
  const u = 32, x0 = 18, W = x0 * 2 + u * 10, H = 108;
  let s = `<svg class="wide" viewBox="0 0 ${W} ${H}" role="img" aria-label="Лінійка">`;
  s += `<rect x="${x0 + a * u}" y="8" width="${(b - a) * u}" height="26" rx="6" fill="#ff8a65" stroke="#d84315" stroke-width="3"/>`;
  s += `<rect x="${x0 - 8}" y="46" width="${u * 10 + 16}" height="54" rx="8" fill="#fff3c4" stroke="#f9a825" stroke-width="3"/>`;
  for (let k = 0; k <= 10; k++) {
    const x = x0 + k * u;
    s += `<line x1="${x}" y1="46" x2="${x}" y2="${k % 5 === 0 ? 72 : 64}" stroke="#795548" stroke-width="3"/>`;
    s += `<text x="${x}" y="92" text-anchor="middle" font-size="17" font-weight="700" fill="#5d4037">${k}</text>`;
  }
  if (mark) {
    [a, b].forEach((n) => {
      const x = x0 + n * u;
      s += `<line x1="${x}" y1="34" x2="${x}" y2="46" stroke="#1e88e5" stroke-width="4" stroke-dasharray="4 3"/>`;
      s += `<circle cx="${x}" cy="87" r="13" fill="none" stroke="#1e88e5" stroke-width="3"/>`;
    });
  }
  return s + '</svg>';
}

/* Дві смужки для порівняння довжини */
function barsSVG(n1, n2) {
  const u = 26, x0 = 44, W = x0 + u * 10 + 16;
  let s = `<svg class="wide" viewBox="0 0 ${W} 112" role="img" aria-label="Дві смужки">`;
  [[n1, 12, '1', '#ff8a65', '#d84315'], [n2, 64, '2', '#64b5f6', '#1565c0']].forEach(([n, y, lab, f, st]) => {
    s += `<circle cx="20" cy="${y + 18}" r="15" fill="#fff" stroke="${st}" stroke-width="3"/>`;
    s += `<text x="20" y="${y + 25}" text-anchor="middle" font-size="20" font-weight="800" fill="${st}">${lab}</text>`;
    s += `<rect x="${x0}" y="${y}" width="${n * u}" height="36" rx="8" fill="${f}" stroke="${st}" stroke-width="3"/>`;
  });
  return s + '</svg>';
}

function uRuler(c) {
  const rmax = clamp(4 + Math.floor(c.t / 0.5 * 7), 4, 10);
  const n = rnd(2, rmax);
  return {
    key: `ru${n}`,
    text: 'Скільки сантиметрів?',
    visual: rulerSVG(0, n, false),
    options: numOptions(n, { lo: 1, hi: 10, unit: 'см' }),
    correct: String(n),
    hintText: 'Прочитай число під кінцем смужки.',
    hintVisual: rulerSVG(0, n, true),
    hintReplace: true
  };
}

function uSegment(c) {
  const a = rnd(1, 7), b = rnd(a + 2, 10);
  return {
    key: `sg${a}_${b}`,
    text: 'Яка довжина смужки?',
    visual: rulerSVG(a, b, false),
    options: numOptions(b - a, { lo: 1, hi: 10, unit: 'см' }),
    correct: String(b - a),
    hintText: `Від ${a} до ${b}: ${b} − ${a}.`,
    hintVisual: rulerSVG(a, b, true),
    hintReplace: true
  };
}

function uBars(c) {
  const n1 = rnd(2, 10);
  const n2 = Math.random() < 0.15 ? n1 : rnd(2, 10);
  const longer = Math.random() < 0.7;
  let ans;
  if (n1 === n2) ans = 'E'; else if (longer) ans = n1 > n2 ? '1' : '2'; else ans = n1 < n2 ? '1' : '2';
  return {
    key: `br${n1}_${n2}_${longer ? 'l' : 's'}`,
    text: longer ? 'Яка смужка довша?' : 'Яка смужка коротша?',
    visual: barsSVG(n1, n2),
    options: [{ label: 'перша', value: '1' }, { label: 'друга', value: '2' }, { label: 'однакові', value: 'E' }],
    correct: ans,
    hintText: longer ? 'Довша — та, що йде далі.' : 'Коротша — та, що закінчується раніше.',
    hintVisual: ''
  };
}

function uDm(c) {
  const kinds = ['dm2cm', 'cm2dm', 'one'];
  if (c.t >= 0.7) kinds.push('mix', 'mix');
  const kind = pick(kinds);
  if (kind === 'dm2cm') {
    const n = rnd(1, 5);
    return {
      key: `d2c${n}`, text: `${n} дм — це скільки см?`, visual: op(`${n} дм = ?`),
      options: numOptions(n * 10, { lo: 10, hi: 100, unit: 'см' }), correct: String(n * 10),
      hintText: '1 дм = 10 см.', hintVisual: op('1 дм = 10 см')
    };
  }
  if (kind === 'cm2dm') {
    const n = rnd(2, 6);
    return {
      key: `c2d${n}`, text: `${n * 10} см — це скільки дм?`, visual: op(`${n * 10} см = ?`),
      options: numOptions(n, { lo: 1, hi: 10, unit: 'дм' }), correct: String(n),
      hintText: '10 см = 1 дм.', hintVisual: op('10 см = 1 дм')
    };
  }
  if (kind === 'one') {
    return {
      key: 'dm_one', text: 'Скільки сантиметрів в одному дециметрі?', visual: op('1 дм = ?'),
      options: [1, 10, 20, 100].map((x) => ({ label: x + ' см', value: String(x) })), correct: '10',
      hintText: '1 дм = 10 см.', hintVisual: op('1 дм = 10 см')
    };
  }
  const cmv = rnd(1, 9);
  const total = 10 + cmv;
  return {
    key: `dmx${cmv}`, text: `1 дм ${cmv} см — це скільки см?`, visual: op(`1 дм ${cmv} см = ?`),
    options: numOptions(total, { lo: 11, hi: 30, unit: 'см' }), correct: String(total),
    hintText: '1 дм = 10 см. Додай ще сантиметри.', hintVisual: op(`10 + ${cmv}`)
  };
}

const THINGS = ['олівець', 'гумка', 'стрічка', 'мотузка', 'ручка', 'лінійка', 'паличка'];

function uLenAdd(c) {
  const A = pick(THINGS);
  let B = pick(THINGS);
  while (B === A) B = pick(THINGS);
  const a = rnd(2, 9), b = rnd(2, Math.min(10, 20 - a));
  return {
    key: `la${A}${a}_${B}${b}`,
    text: `${cap(A)} ${a} см, ${B} ${b} см. Скільки разом?`,
    visual: '',
    options: numOptions(a + b, { lo: 2, hi: 20, unit: 'см' }),
    correct: String(a + b),
    hintText: 'Додай довжини.',
    hintVisual: op(`${a} + ${b}`)
  };
}

function uLenDiff(c) {
  const A = pick(THINGS);
  let B = pick(THINGS);
  while (B === A) B = pick(THINGS);
  const b = rnd(2, 9), a = rnd(b + 1, 15);
  return {
    key: `ld${A}${a}_${B}${b}`,
    text: `${cap(A)} ${a} см, ${B} ${b} см. На скільки різниця?`,
    visual: '',
    options: numOptions(a - b, { lo: 1, hi: 15, unit: 'см' }),
    correct: String(a - b),
    hintText: 'Від більшого відніми менше.',
    hintVisual: op(`${a} − ${b}`)
  };
}

/* Що важче / легше */
const HEAVY = [
  ['🐘', '🐄', '🐕', '🐈', '🐁'],
  ['🚌', '🚗', '🚲'],
  ['🍉', '🍎', '🍒']
];

function uHeavy(c) {
  const list = pick(HEAVY);
  let i, j, g = 0;
  do { i = rnd(0, list.length - 1); j = rnd(0, list.length - 1); g++; }
  while ((i === j || (list.length >= 4 && c.t < 0.3 && Math.abs(i - j) < 2)) && g < 50);
  const x = list[i], y = list[j];
  const heavy = Math.random() < 0.6;
  const ans = heavy ? (i < j ? x : y) : (i < j ? y : x);
  return {
    key: `hv${x}${y}${heavy ? 'h' : 'l'}`,
    text: heavy ? 'Що важче?' : 'Що легше?',
    visual: `<span class="item big">${x}</span>${op('чи')}<span class="item big">${y}</span>`,
    options: [x, y].map((v) => ({ label: v, value: v })),
    correct: ans,
    hintText: 'Великий — важчий. Малий — легший.',
    hintVisual: ''
  };
}

const MASS_FOOD = [
  { n: 'Яблука', e: '🍎' }, { n: 'Груші', e: '🍐' },
  { n: 'Картопля', e: '🥔' }, { n: 'Морква', e: '🥕' }, { n: 'Цибуля', e: '🧅' }
];
const weight = (k) => `<span class="weight">${k} кг</span>`;

function uMassAdd(c) {
  const A = pick(MASS_FOOD);
  let B = pick(MASS_FOOD);
  while (B === A) B = pick(MASS_FOOD);
  const a = rnd(1, 9), b = rnd(1, 10);
  return {
    key: `m+${A.e}${a}_${B.e}${b}`,
    text: `${A.n} ${a} кг, ${B.n.toLowerCase()} ${b} кг. Скільки разом?`,
    visual: `<span class="item">${A.e}</span>${weight(a)}${op('+')}<span class="item">${B.e}</span>${weight(b)}`,
    options: numOptions(a + b, { lo: 2, hi: 20, unit: 'кг' }),
    correct: String(a + b),
    hintText: 'Додай вагу разом.',
    hintVisual: op(`${a} + ${b}`)
  };
}

function uMassSub(c) {
  const a = rnd(4, 15), b = rnd(1, a - 1), F = pick(MASS_FOOD);
  return {
    key: `m-${F.e}${a}_${b}`,
    text: `У мішку ${a} кг. Взяли ${b} кг. Скільки лишилось?`,
    visual: `<span class="item">${F.e}</span>${weight(a)}${op('−')}${weight(b)}`,
    options: numOptions(a - b, { lo: 1, hi: 15, unit: 'кг' }),
    correct: String(a - b),
    hintText: 'Від більшого відніми менше.',
    hintVisual: op(`${a} − ${b}`)
  };
}

function uMassRep(c) {
  const m = rnd(2, 4), a = rnd(2, Math.floor(20 / m));
  return {
    key: `mr${m}_${a}`,
    text: `${m} мішки по ${a} кг. Скільки кг всього?`,
    visual: Array.from({ length: m }, () => weight(a)).join(op('+')),
    options: numOptions(m * a, { lo: 4, hi: 20, unit: 'кг' }),
    correct: String(m * a),
    hintText: 'Додай вагу всіх мішків.',
    hintVisual: op(Array.from({ length: m }, () => a).join(' + '))
  };
}

/* Гроші */
const TOYS = [
  { e: '🧸', n: 'ведмедик' }, { e: '🚗', n: 'машинка' }, { e: '⚽', n: 'м’яч' },
  { e: '🎈', n: 'кулька' }, { e: '🥁', n: 'барабан' }, { e: '📕', n: 'книжка' },
  { e: '🪁', n: 'повітряний змій' }, { e: '🍦', n: 'морозиво' }, { e: '🍪', n: 'печиво' }
];
const priceTag = (t, p) => `<span class="price"><span class="item">${t.e}</span><b>${p} грн</b></span>`;
const note = (v) => `<span class="note"><b>${v}</b><small>грн</small></span>`;

function twoToys() {
  const A = pick(TOYS);
  let B = pick(TOYS);
  while (B === A) B = pick(TOYS);
  return [A, B];
}

function uCoins(c) {
  const limit = c.t < 0.55 ? 20 : 30;
  let vals, sum, g = 0;
  do {
    const n = rnd(2, clamp(3 + Math.floor(c.t * 3), 3, 5));
    vals = Array.from({ length: n }, () => pick([1, 2, 5, 10]));
    sum = vals.reduce((x, y) => x + y, 0);
  } while ((sum > limit || sum < 3) && ++g < 80);
  let withNote = false;
  if (c.t >= 0.7 && Math.random() < 0.35 && sum <= 20) { withNote = true; sum += 20; }
  const shown = vals.map(coin).join('') + (withNote ? note(20) : '');
  return {
    key: `cn${vals.join('_')}${withNote ? 'n' : ''}`,
    text: 'Скільки це всього гривень?',
    visual: shown,
    options: numOptions(sum, { lo: 2, hi: limit + 20, unit: 'грн' }),
    correct: String(sum),
    hintText: 'Додавай гроші по одному.',
    hintVisual: op((withNote ? [20].concat(vals) : vals).join(' + '))
  };
}

function uTotal(c) {
  const [A, B] = twoToys();
  const top = c.t < 0.5 ? 10 : 15;
  const a = rnd(1, top - 1), b = rnd(1, top);
  return {
    key: `t$${A.n}${a}_${B.n}${b}`,
    text: `${cap(A.n)} ${a} грн, ${B.n} ${b} грн. Скільки разом?`,
    visual: priceTag(A, a) + op('+') + priceTag(B, b),
    options: numOptions(a + b, { lo: 2, hi: 30, unit: 'грн' }),
    correct: String(a + b),
    hintText: 'Додай ціни.',
    hintVisual: coin(a) + op('+') + coin(b)
  };
}

function uChange(c) {
  const T = pick(TOYS), m = pick(c.t < 0.6 ? [10, 10, 15] : [10, 15, 20]);
  const p = rnd(2, m - 1);
  return {
    key: `c$${T.n}${m}_${p}`,
    text: `У тебе ${m} грн. ${cap(T.n)} — ${p} грн. Скільки решти?`,
    visual: coin(m) + op('−') + priceTag(T, p),
    options: numOptions(m - p, { lo: 1, hi: 20, unit: 'грн' }),
    correct: String(m - p),
    hintText: 'Від грошей відніми ціну.',
    hintVisual: op(`${m} − ${p}`)
  };
}

function uBuy(c) {
  const T = pick(TOYS), h = rnd(2, 12), p = rnd(2, 12);
  return {
    key: `by${T.n}${h}_${p}`,
    text: `Є ${h} грн. ${cap(T.n)} — ${p} грн. Вистачить?`,
    visual: coin(h) + qMark + priceTag(T, p),
    options: [{ label: 'Так', value: 'Y' }, { label: 'Ні', value: 'N' }],
    correct: h >= p ? 'Y' : 'N',
    hintText: `Порівняй: ${h} і ${p}.`,
    hintVisual: op(String(h)) + qMark + op(String(p))
  };
}

function uCheaper(c) {
  const [A, B] = twoToys();
  const p1 = rnd(1, 15);
  let p2 = rnd(1, 15);
  if (p2 === p1) p2 = p1 === 15 ? 14 : p1 + 1;
  const cheaper = Math.random() < 0.6;
  const ans = cheaper ? (p1 < p2 ? A : B) : (p1 < p2 ? B : A);
  return {
    key: `ch${A.n}${p1}_${B.n}${p2}${cheaper ? 'c' : 'd'}`,
    text: cheaper ? 'Що дешевше?' : 'Що дорожче?',
    visual: priceTag(A, p1) + op('чи') + priceTag(B, p2),
    options: [A, B].map((x) => ({ label: x.e, value: x.e })),
    correct: ans.e,
    hintText: `Порівняй ціни: ${p1} і ${p2}.`,
    hintVisual: ''
  };
}

function randCombo(N) {
  for (let g = 0; g < 60; g++) {
    const coins = [];
    let rem = N;
    while (rem > 0 && coins.length < 6) {
      const c = pick([10, 5, 5, 2, 2, 1].filter((x) => x <= rem));
      coins.push(c);
      rem -= c;
    }
    if (rem === 0 && coins.length <= 4) return coins.sort((a, b) => b - a);
  }
  return [N];
}

function uPay(c) {
  const N = rnd(3, 20);
  const right = randCombo(N).join(' + ');
  const opts = [right];
  shuffle([N - 1, N + 1, N - 2, N + 2, N + 3]).forEach((v) => {
    if (opts.length >= 4 || v < 2) return;
    const s = randCombo(v).join(' + ');
    if (!opts.includes(s)) opts.push(s);
  });
  return {
    key: `py${N}_${right}`,
    text: `Чим можна заплатити ${N} грн?`,
    visual: '',
    options: shuffle(opts).map((o) => ({ label: o, value: o })),
    correct: right,
    hintText: `Додай числа. Має вийти ${N}.`,
    hintVisual: op(`${N} грн`)
  };
}

const KOP = [
  { key: 'k1', text: 'Скільки копійок у 1 гривні?', vis: coin(1) + op('=') + qMark + op('коп.'),
    opts: [10, 50, 100, 5].map((v) => [v + ' коп.', String(v)]), ans: '100', hint: '100 копійок — це 1 гривня.' },
  { key: 'k2', text: '50 коп. і 50 коп. — це скільки гривень?', vis: op('50 коп. + 50 коп.') + op('=') + qMark,
    opts: [1, 2, 5, 10].map((v) => [v + ' грн', String(v)]), ans: '1', hint: '100 копійок — це 1 гривня.' },
  { key: 'k3', text: 'Скільки гривень у 100 копійках?', vis: op('100 коп. = ?'),
    opts: [1, 10, 100, 5].map((v) => [v + ' грн', String(v)]), ans: '1', hint: '100 копійок — це 1 гривня.' },
  { key: 'k4', text: '1 грн. Віддали 50 коп. Скільки лишилось?', vis: coin(1) + op('−') + op('50 коп.'),
    opts: [10, 25, 50, 100].map((v) => [v + ' коп.', String(v)]), ans: '50', hint: '1 гривня — це 100 копійок.' },
  { key: 'k5', text: '25 коп. і 25 коп. — це скільки?', vis: op('25 коп. + 25 коп.'),
    opts: [25, 50, 75, 100].map((v) => [v + ' коп.', String(v)]), ans: '50', hint: 'Додай: 25 + 25.' },
  { key: 'k6', text: 'Що більше: 1 гривня чи 50 копійок?', vis: coin(1) + qMark + op('50 коп.'),
    opts: [['1 гривня', 'g'], ['50 копійок', 'k'], ['однаково', 'e']], ans: 'g', hint: '1 гривня — це 100 копійок.' },
  { key: 'k7', text: 'Скільки копійок у 2 гривнях?', vis: coin(2) + op('=') + qMark + op('коп.'),
    opts: [20, 100, 200, 50].map((v) => [v + ' коп.', String(v)]), ans: '200', hint: '1 грн = 100 коп. Дві гривні?' }
];

function uKop(c) {
  const k = pick(KOP);
  return {
    key: k.key,
    text: k.text,
    visual: k.vis,
    options: shuffle(k.opts.map((o) => ({ label: o[0], value: o[1] }))),
    correct: k.ans,
    hintText: k.hint,
    hintVisual: ''
  };
}

function unitsTask(t) {
  const c = { t };
  const fn = weighted([
    [t < 0.5 ? 3 : 1, uRuler],
    [t < 0.32 ? 0 : (t < 0.75 ? 2 : 1.2), uSegment],
    [t < 0.05 ? 0 : 1.6, uBars],
    [t < 0.25 ? 0 : 1.8, uDm],
    [t < 0.40 ? 0 : 1.4, uLenAdd],
    [t < 0.55 ? 0 : 1.0, uLenDiff],
    [t < 0.5 ? 2 : 0.8, uHeavy],
    [t < 0.12 ? 0 : 2.2, uMassAdd],
    [t < 0.20 ? 0 : 1.6, uMassSub],
    [t < 0.60 ? 0 : 1.2, uMassRep],
    [t < 0.08 ? 0 : 2.2, uCoins],
    [t < 0.20 ? 0 : 1.8, uTotal],
    [t < 0.30 ? 0 : 1.8, uChange],
    [t < 0.22 ? 0 : 1.4, uBuy],
    [t < 0.15 ? 0 : 1.2, uCheaper],
    [t < 0.45 ? 0 : 1.4, uPay],
    [t < 0.50 ? 0 : 1.0, uKop]
  ]);
  return fn(c);
}

/* ==========================================================
   РІВЕНЬ 4 — «Геометричний замок»
   ========================================================== */
const PALETTES = [
  ['#ff8a65', '#d84315'], ['#64b5f6', '#1565c0'], ['#81c784', '#2e7d32'],
  ['#ffd54f', '#f9a825'], ['#ba68c8', '#7b1fa2'], ['#4dd0e1', '#00838f']
];
/* Постійні кольори для сцен із підрахунком */
const TYPE_COLOR = { triangle: 0, square: 1, rectangle: 2, circle: 3 };

function flatInner(key, o) {
  o = o || {};
  const col = PALETTES[o.col === undefined ? TYPE_COLOR[key] : o.col];
  const st = `fill="${col[0]}" stroke="${col[1]}" stroke-width="4" stroke-linejoin="round"`;
  let body;
  if (key === 'triangle') body = o.right
    ? `<polygon points="14,84 14,16 86,84" ${st}/>`
    : `<polygon points="50,12 90,86 10,86" ${st}/>`;
  else if (key === 'square') body = (o.rot === 45)
    ? `<rect x="26" y="26" width="48" height="48" rx="3" ${st}/>`
    : `<rect x="18" y="18" width="64" height="64" rx="3" ${st}/>`;
  else if (key === 'rectangle') body = `<rect x="6" y="28" width="88" height="44" rx="3" ${st}/>`;
  else body = `<circle cx="50" cy="50" r="38" ${st}/>`;
  const rot = o.rot || 0;
  return rot ? `<g transform="rotate(${rot} 50 50)">${body}</g>` : body;
}

const SOLID_DRAW = {
  cube: '<polygon points="50,8 90,28 50,48 10,28" fill="#90caf9" stroke="#1565c0" stroke-width="3" stroke-linejoin="round"/>' +
        '<polygon points="10,28 50,48 50,92 10,72" fill="#42a5f5" stroke="#1565c0" stroke-width="3" stroke-linejoin="round"/>' +
        '<polygon points="90,28 50,48 50,92 90,72" fill="#1e88e5" stroke="#1565c0" stroke-width="3" stroke-linejoin="round"/>',
  sphere: '<circle cx="50" cy="50" r="38" fill="#ef5350" stroke="#c62828" stroke-width="3"/>' +
          '<ellipse cx="37" cy="34" rx="10" ry="7" fill="#fff" opacity=".55" transform="rotate(-30 37 34)"/>',
  cylinder: '<path d="M18 26 V74 A32 12 0 0 0 82 74 V26 Z" fill="#ba68c8" stroke="#7b1fa2" stroke-width="3" stroke-linejoin="round"/>' +
            '<ellipse cx="50" cy="26" rx="32" ry="12" fill="#e1bee7" stroke="#7b1fa2" stroke-width="3"/>'
};

const SHAPES = {
  triangle:  { name: 'трикутник',   gen: 'трикутника',   hint: 'У нього 3 кути і 3 сторони.',    emoji: '🔺', flat: true,  sides: 3, corners: 3 },
  square:    { name: 'квадрат',     gen: 'квадрата',     hint: 'Усі 4 сторони однакові.',         emoji: '🟦', flat: true,  sides: 4, corners: 4 },
  rectangle: { name: 'прямокутник', gen: 'прямокутника', hint: 'Є 4 кути. Дві сторони довші.',    emoji: '🚪', flat: true,  sides: 4, corners: 4 },
  circle:    { name: 'круг',        gen: 'круга',        hint: 'Він круглий. Кутів немає.',       emoji: '🔵', flat: true,  sides: 0, corners: 0 },
  cube:      { name: 'куб',         gen: 'куба',         hint: 'Як кубик. Усі грані — квадрати.', emoji: '🎲', flat: false },
  sphere:    { name: 'куля',        gen: 'кулі',         hint: 'Круглий, як м’яч.',               emoji: '⚽', flat: false },
  cylinder:  { name: 'циліндр',     gen: 'циліндра',     hint: 'Схожий на банку.',                emoji: '🥫', flat: false }
};
const FLAT = ['triangle', 'square', 'rectangle', 'circle'];
const SOLID = ['cube', 'sphere', 'cylinder'];

/* Випадкове «обличчя» фігури: поворот, колір, вид */
function look(key, c) {
  const o = { col: rnd(0, PALETTES.length - 1) };
  if (key === 'triangle') { if (Math.random() < 0.5) o.rot = 180; if (c && c.t > 0.3 && Math.random() < 0.3) { o.right = true; o.rot = pick([0, 90, 180, 270]); } }
  if (key === 'rectangle' && Math.random() < 0.4) o.rot = 90;
  if (key === 'square' && c && c.t > 0.5 && Math.random() < 0.35) o.rot = 45;
  return o;
}
const lookKey = (o) => `${o.col}${o.rot || 0}${o.right ? 'r' : ''}`;

const HUES = [0, 50, 100, 160, 220, 280];
function svgOf(key, o, cls) {
  const flat = SHAPES[key].flat;
  const inner = flat ? flatInner(key, o) : SOLID_DRAW[key];
  const st = !flat && o && o.hue ? ` style="filter:hue-rotate(${o.hue}deg)"` : '';
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"${st}>${inner}</svg>`;
}
const nameOptions = (keys) => shuffle(keys).map((k) => ({ label: SHAPES[k].name, value: k }));
const bigEmoji = (e) => `<span class="item big">${e}</span>`;

function cIdentFlat(c) {
  const key = pick(FLAT), o = look(key, c);
  return {
    key: `if_${key}_${lookKey(o)}`,
    text: 'Яка це фігура?',
    visual: svgOf(key, o, 'shape'),
    options: nameOptions(FLAT),
    correct: key,
    hintText: SHAPES[key].hint,
    hintVisual: bigEmoji(SHAPES[key].emoji)
  };
}

function cIdentSolid(c) {
  const key = pick(SOLID), hue = pick(HUES);
  return {
    key: `is_${key}_${hue}`,
    text: 'Яка це фігура?',
    visual: svgOf(key, { hue }, 'shape'),
    options: nameOptions(SOLID),
    correct: key,
    hintText: SHAPES[key].hint,
    hintVisual: bigEmoji(SHAPES[key].emoji)
  };
}

function cFind(c) {
  const solid = c.t > 0.3 && Math.random() < 0.35;
  const pool = solid ? SOLID : FLAT;
  const target = pick(pool);
  const opts = shuffle(pool).map((k) => {
    const o = solid ? {} : look(k, c);
    return { html: svgOf(k, o, 'ans-svg'), value: k };
  });
  return {
    key: `fd_${target}_${solid ? 's' : 'f'}_${opts.map((x) => x.value[0]).join('')}`,
    text: `Знайди: ${SHAPES[target].name}.`,
    visual: '',
    options: opts,
    correct: target,
    hintText: SHAPES[target].hint,
    hintVisual: bigEmoji(SHAPES[target].emoji)
  };
}

function cSides(c) {
  const key = pick(FLAT), what = pick(['sides', 'corners']);
  const ans = SHAPES[key][what];
  const o = look(key, c);
  return {
    key: `sc_${key}_${what}_${lookKey(o)}`,
    text: what === 'sides' ? `Скільки сторін у ${SHAPES[key].gen}?` : `Скільки кутів у ${SHAPES[key].gen}?`,
    visual: svgOf(key, o, 'shape'),
    options: [0, 3, 4, 5].map((v) => ({ label: String(v), value: String(v) })),
    correct: String(ans),
    hintText: ans === 0 ? 'У круглої фігури немає кутів.' : 'Показуй пальчиком і рахуй.',
    hintVisual: bigEmoji(SHAPES[key].emoji)
  };
}

/* Предмети, схожі на фігури */
const OBJECTS = [
  ['🕐', 'годинник', 'circle'], ['🍪', 'печиво', 'circle'], ['🌕', 'місяць', 'circle'], ['🎯', 'мішень', 'circle'],
  ['⚠️', 'знак', 'triangle'], ['⛺', 'намет', 'triangle'], ['🍕', 'шматок піци', 'triangle'], ['🎄', 'ялинка', 'triangle'],
  ['🚪', 'двері', 'rectangle'], ['📱', 'телефон', 'rectangle'], ['📺', 'телевізор', 'rectangle'], ['🍫', 'шоколадка', 'rectangle'], ['🧱', 'цегла', 'rectangle'],
  ['🧇', 'вафля', 'square'], ['🪟', 'вікно', 'square'],
  ['🎲', 'кубик', 'cube'], ['🧊', 'крижинка', 'cube'], ['📦', 'коробка', 'cube'], ['🎁', 'подарунок', 'cube'],
  ['⚽', 'м’яч', 'sphere'], ['🍊', 'апельсин', 'sphere'], ['🌍', 'Земля', 'sphere'], ['🎈', 'кулька', 'sphere'], ['🏀', 'баскетбол', 'sphere'],
  ['🥫', 'консерва', 'cylinder'], ['🥁', 'барабан', 'cylinder'], ['🛢️', 'бочка', 'cylinder'], ['🔋', 'батарейка', 'cylinder']
];

function cObject(c) {
  const [e, name, key] = pick(OBJECTS);
  let opts;
  if (c.t < 0.55) opts = SHAPES[key].flat ? FLAT : SOLID;
  else opts = [key].concat(shuffle(FLAT.concat(SOLID).filter((k) => k !== key)).slice(0, 3));
  return {
    key: `ob_${e}`,
    text: 'На яку фігуру схожий предмет?',
    visual: `<div class="obj">${bigEmoji(e)}<small>${name}</small></div>`,
    options: nameOptions(opts),
    correct: key,
    hintText: SHAPES[key].hint,
    hintVisual: svgOf(key, {}, 'shape')
  };
}

function cFlatSolid(c) {
  const wantSolid = Math.random() < 0.5;
  const right = pick(wantSolid ? SOLID : FLAT);
  const wrongPool = wantSolid ? FLAT : SOLID;
  const others = shuffle(wrongPool).slice(0, 3);
  const keys = shuffle([right].concat(others));
  const o = {};
  keys.forEach((k) => { o[k] = SHAPES[k].flat ? look(k, c) : {}; });
  return {
    key: `fs_${wantSolid ? 's' : 'f'}_${keys.join('')}`,
    text: wantSolid ? 'Яка фігура об’ємна?' : 'Яка фігура плоска?',
    visual: '',
    options: keys.map((k) => ({ html: svgOf(k, o[k], 'ans-svg'), value: k })),
    correct: right,
    hintText: wantSolid ? 'Об’ємну можна узяти в руки.' : 'Плоска — як малюнок на папері.',
    hintVisual: bigEmoji(wantSolid ? '🎲' : '📄')
  };
}

function cOdd(c) {
  const solid = c.t > 0.6 && Math.random() < 0.3;
  const pool = solid ? SOLID : FLAT;
  const a = pick(pool);
  const b = pick(pool.filter((k) => k !== a));
  const pos = rnd(0, 3);
  const opts = [], looks = [];
  for (let i = 0; i < 4; i++) {
    const k = i === pos ? b : a;
    const o = solid ? { hue: pick(HUES) } : look(k, c);
    looks.push(solid ? o.hue : lookKey(o));
    opts.push({ html: svgOf(k, o, 'ans-svg'), value: String(i) });
  }
  return {
    key: `od_${a}_${b}_${pos}_${looks.join('-')}`,
    text: 'Яка фігура зайва?',
    visual: '',
    options: opts,
    correct: String(pos),
    hintText: 'Знайди ту, що не схожа на інші.',
    hintVisual: ''
  };
}

/* ----- сцени з підрахунком ----- */
function sceneField(items, numbered) {
  let s = '<svg class="field" viewBox="0 0 340 140" role="img" aria-label="Малюнок з фігурами">';
  let n = 0;
  items.forEach((it) => {
    const inner = SHAPES[it.key].flat ? flatInner(it.key, { col: TYPE_COLOR[it.key], rot: it.rot }) : '';
    s += `<g transform="translate(${it.x} ${it.y}) scale(.5)">${inner}</g>`;
    if (numbered && it.mark) { n++; s += `<text x="${it.x + 25}" y="${it.y + 33}" text-anchor="middle" font-size="22" font-weight="800" fill="#24304a">${n}</text>`; }
  });
  return s + '</svg>';
}

function layout(list) {
  const cols = 6, cw = 56, ch = 66;
  const slots = shuffle(Array.from({ length: cols * 2 }, (_, i) => i)).slice(0, list.length);
  return list.map((key, i) => {
    const s = slots[i];
    return { key, x: (s % cols) * cw + 4 + rnd(-2, 2), y: Math.floor(s / cols) * ch + 4 + rnd(-2, 2), rot: key === 'triangle' && Math.random() < 0.4 ? 180 : 0 };
  });
}

function cCount(c) {
  const target = pick(FLAT);
  const n = clamp(rnd(2, 3 + Math.floor(c.t * 5)), 2, 7);
  const others = rnd(2, 4);
  const list = [];
  for (let i = 0; i < n; i++) list.push(target);
  for (let i = 0; i < others; i++) list.push(pick(FLAT.filter((k) => k !== target)));
  const field = layout(shuffle(list));
  const marked = field.map((it) => Object.assign({}, it, { mark: it.key === target }));
  return {
    key: `ct_${target}_${n}_${field.map((f) => f.x + '.' + f.y).join('')}`,
    text: `Скільки тут: ${SHAPES[target].name === 'круг' ? 'кругів' : SHAPES[target].name === 'трикутник' ? 'трикутників' : SHAPES[target].name === 'квадрат' ? 'квадратів' : 'прямокутників'}?`,
    visual: sceneField(field, false),
    options: numOptions(n, { lo: 1, hi: 9 }),
    correct: String(n),
    hintText: 'Рахуй по одному. Нумерація допоможе.',
    hintVisual: sceneField(marked, true),
    hintReplace: true
  };
}

/* Потяг: вагони — прямокутники, колеса — кола. Будиночки: квадрат + трикутник */
function trainSVG(n) {
  const w = 62, W = 20 + n * (w + 8);
  let s = `<svg class="field" viewBox="0 0 ${Math.max(W, 200)} 110" role="img" aria-label="Потяг">`;
  for (let i = 0; i < n; i++) {
    const x = 10 + i * (w + 8);
    s += `<rect x="${x}" y="20" width="${w}" height="46" rx="4" fill="#81c784" stroke="#2e7d32" stroke-width="3"/>`;
    s += `<rect x="${x + 10}" y="30" width="16" height="14" fill="#e3f2fd" stroke="#1565c0" stroke-width="2"/>`;
    s += `<circle cx="${x + 16}" cy="80" r="11" fill="#ffd54f" stroke="#f9a825" stroke-width="3"/>`;
    s += `<circle cx="${x + w - 16}" cy="80" r="11" fill="#ffd54f" stroke="#f9a825" stroke-width="3"/>`;
    if (i < n - 1) s += `<line x1="${x + w}" y1="56" x2="${x + w + 8}" y2="56" stroke="#546e7a" stroke-width="4"/>`;
  }
  return s + '</svg>';
}

function housesSVG(n) {
  const w = 54, W = 20 + n * (w + 12);
  let s = `<svg class="field" viewBox="0 0 ${Math.max(W, 200)} 110" role="img" aria-label="Будиночки">`;
  for (let i = 0; i < n; i++) {
    const x = 10 + i * (w + 12);
    s += `<rect x="${x}" y="52" width="${w}" height="48" fill="#64b5f6" stroke="#1565c0" stroke-width="3"/>`;
    s += `<polygon points="${x - 4},52 ${x + w / 2},12 ${x + w + 4},52" fill="#ff8a65" stroke="#d84315" stroke-width="3" stroke-linejoin="round"/>`;
    s += `<rect x="${x + w / 2 - 8}" y="70" width="16" height="30" fill="#ffd54f" stroke="#f9a825" stroke-width="2"/>`;
  }
  return s + '</svg>';
}

function cScene(c) {
  const kind = pick(['train', 'houses']);
  const n = rnd(2, 3 + Math.min(3, Math.floor(c.t * 4)));
  if (kind === 'train') {
    const wheels = Math.random() < 0.5;
    const ans = wheels ? n * 2 : n;
    return {
      key: `tr_${n}_${wheels ? 'w' : 'v'}`,
      text: wheels ? 'Скільки кругів-коліс у потяга?' : 'Скільки вагонів-прямокутників?',
      visual: trainSVG(n),
      options: numOptions(ans, { lo: 1, hi: 14 }),
      correct: String(ans),
      hintText: wheels ? 'У кожного вагона 2 колеса.' : 'Рахуй вагони по одному.',
      hintVisual: ''
    };
  }
  const roofs = Math.random() < 0.5;
  return {
    key: `hs_${n}_${roofs ? 'r' : 'q'}`,
    text: roofs ? 'Скільки дахів-трикутників?' : 'Скільки стін-квадратів?',
    visual: housesSVG(n),
    options: numOptions(n, { lo: 1, hi: 9 }),
    correct: String(n),
    hintText: 'Рахуй будиночки по одному.',
    hintVisual: ''
  };
}

/* Продовж ряд */
function cPattern(c) {
  const pool = shuffle(FLAT);
  const A = pool[0], B = pool[1], C = pool[2];
  const kinds = [['AB', [A, B, A, B, A], B]];
  if (c.t >= 0.6) kinds.push(['AAB', [A, A, B, A, A], B]);
  if (c.t >= 0.75) kinds.push(['ABC', [A, B, C, A, B], C]);
  const [name, seq, ans] = pick(kinds);
  const cell = (k) => svgOf(k, { col: TYPE_COLOR[k] }, 'ans-svg');
  const opts = shuffle([ans].concat(FLAT.filter((k) => k !== ans)).slice(0, 3));
  if (!opts.includes(ans)) opts[0] = ans;
  return {
    key: `pt_${name}_${seq.join('')}`,
    text: 'Яка фігура наступна?',
    visual: seq.map(cell).join('') + qMark,
    options: shuffle(opts).map((k) => ({ html: svgOf(k, { col: TYPE_COLOR[k] }, 'ans-svg'), value: k })),
    correct: ans,
    hintText: 'Знайди, що повторюється.',
    hintVisual: ''
  };
}

function castleTask(t) {
  const c = { t };
  const fn = weighted([
    [t < 0.45 ? 4 * (1 - t * 1.6) + 0.3 : 0.8, cIdentFlat],
    [t < 0.12 ? 0 : (t < 0.6 ? 3 : 1.5), cIdentSolid],
    [t < 0.02 ? 0 : (t < 0.55 ? 2 : 1), cFind],
    [t < 0.20 ? 0 : 1.2, cSides],
    [t < 0.07 ? 0 : 2.6, cObject],
    [t < 0.25 ? 0 : 1.8, cFlatSolid],
    [t < 0.38 ? 0 : 2, cOdd],
    [t < 0.32 ? 0 : (t < 0.6 ? 2 : 2.8), cCount],
    [t < 0.50 ? 0 : 2.2, cPattern],
    [t < 0.55 ? 0 : 2.4, cScene]
  ]);
  return fn(c);
}

/* ==========================================================
   ВИБІР ЗАВДАННЯ
   level 1–4, sub 1–20, i 0–9.
   seen — Set ключів уже показаних завдань цієї локації:
   нове завдання вибираємо так, щоб воно не повторювалось.
   ========================================================== */
const MAKERS = { 1: forestTask, 2: scalesTask, 3: unitsTask, 4: castleTask };

function makeTask(level, sub, i, seen) {
  const t = clamp((sub - 1 + i / 10) / 20, 0, 0.999);
  const maker = MAKERS[level];
  let task, tries = 0;
  do { task = maker(t); tries++; } while (seen.has(task.key) && tries < 80);
  task.repeat = seen.has(task.key);
  seen.delete(task.key);   // щоб ключ став «найновішим» у порядку вставки
  seen.add(task.key);
  return task;
}

/* ==========================================================
   ЧАСТИНА C: бонус після кожного підрівня.
   Непарні підрівні — Сова розповідає жарт, загадку чи факт.
   Парні підрівні — коротка спокійна міні-гра (без таймерів).
   ========================================================== */

const JOKES = [
  { k: 'joke', t: '— Чому Сова не боїться темряви? — Бо вночі вона бачить найкраще!' },
  { k: 'joke', t: 'Кіт сидить біля комп’ютера. — Що ти робиш? — Ловлю мишку!' },
  { k: 'joke', t: '— Чому слон має великі вуха? — Щоб чути, як мишка просить: «Не наступи!»' },
  { k: 'joke', t: '— Чому ведмідь узимку спить? — Бо йому сниться літній мед!' },
  { k: 'joke', t: '— Що каже Сова, коли їй дарують подарунок? — У-у-у, дякую!' },
  { k: 'joke', t: '— Чому равлик такий повільний? — Бо несе весь свій дім на спині!' },
  { k: 'joke', t: '— Чому жабка добре стрибає? — Бо вчиться: раз, два, три — стриб!' },
  { k: 'joke', t: '— Хто в лісі найрозумніший? — Сова! Вона завжди каже: «У-у-умно!»' },
  { k: 'joke', t: 'Рибка питає маму: — Чому вода мокра? — Бо вона не вміє сушитися!' },
  { k: 'joke', t: '— Що робить годинник, коли втомився? — Каже: «Час відпочити!»' },
  { k: 'joke', t: '— Чому курка перейшла дорогу? — Щоб потрапити на інший бік!' },
  { k: 'joke', t: 'Пінгвін скаржиться: — У мене завжди холодні ніжки! — Так ти ж стоїш на льоду!' },
  { k: 'joke', t: '— Мамо, а де мої окуляри? — На носі! — Ой, дякую! А я вже півгодини шукаю!' },
  { k: 'joke', t: 'Зайчик рахує: три морквини та ще дві — це п’ять! Ням-ням, чудова математика!' },
  { k: 'joke', t: '— Чому слоненя не вміє літати? — Бо ще не навчилося махати вухами!' },

  { k: 'riddle', q: 'Чотири однакові сторони й чотири кути. Хто це?', a: 'Квадрат!', ok: ['квадрат'], h: 'Усі сторони рівні, як у віконця.' },
  { k: 'riddle', q: 'Три кути і три сторони. Хто це?', a: 'Трикутник!', ok: ['трикутник'], h: 'Схожий на дах будиночка.' },
  { k: 'riddle', q: 'Кутів немає, а котиться. Що це?', a: 'Куля! Наприклад, м’яч.', ok: ['куля', 'мяч', 'кулька'], h: 'Котиться, як м’ячик.' },
  { k: 'riddle', q: 'Скільки лапок у двох котиків?', a: 'Вісім!', ok: ['8', 'вісім'], h: 'У одного котика чотири лапки. Додай ще чотири.', n: 8 },
  { k: 'riddle', q: 'Скільки вушок у трьох мишок?', a: 'Шість!', ok: ['6', 'шість'], h: 'У мишки два вушка. Рахуй по два: 2, 4…', n: 6 },
  { k: 'riddle', q: 'Скільки пальчиків на двох руках?', a: 'Десять!', ok: ['10', 'десять'], h: 'На одній руці п’ять пальчиків.', n: 10 },
  { k: 'riddle', q: 'Без рук, без ніг, а ворота відчиняє. Хто це?', a: 'Вітер!', ok: ['вітер', 'вітерець'], h: 'Він дме й шумить у деревах.' },
  { k: 'riddle', q: 'Зверху зелений, всередині червоний і солодкий. Що це?', a: 'Кавун!', ok: ['кавун'], h: 'Великий, смугастий, з кісточками.' },
  { k: 'riddle', q: 'Влітку сірий, а взимку білий. Хто це?', a: 'Заєць!', ok: ['заєць', 'зайця', 'зайчик'], h: 'Довговухий, любить моркву.' },
  { k: 'riddle', q: 'Що має стрілки, але не вміє стріляти?', a: 'Годинник!', ok: ['годинник'], h: 'Показує, котра година.' },
  { k: 'riddle', q: 'Хто носить будиночок на спині?', a: 'Равлик!', ok: ['равлик', 'слимак'], h: 'Повільний і лишає блискучий слід.' },
  { k: 'riddle', q: 'Жовтий, кислий і росте на дереві. Що це?', a: 'Лимон!', ok: ['лимон'], h: 'Дуже кислий, але до чаю смачний.' },
  { k: 'riddle', q: 'Хто в лісі любить мед і довго спить узимку?', a: 'Ведмідь!', ok: ['ведмідь', 'ведмед', 'ведмедик'], h: 'Великий, клишоногий, любить малину.' },
  { k: 'riddle', q: 'Скільки ніжок у двох курочок?', a: 'Чотири!', ok: ['4', 'чотири'], h: 'У курочки дві ніжки. Додай ще дві.', n: 4 },
  { k: 'riddle', q: 'Сидить дід у сто шуб одягнений. Хто його роздягає, той сльози проливає. Що це?', a: 'Цибуля!', ok: ['цибуля', 'цибулина'], h: 'Від неї плачуть, а в борщі смачна.' },

  { k: 'fact', t: 'Сова може повернути голову майже на 270 градусів!' },
  { k: 'fact', t: 'Сови літають майже безшумно. Тихо-тихо!' },
  { k: 'fact', t: 'Є сови завбільшки з горобця!' },
  { k: 'fact', t: 'Сови полюють уночі, а вдень відпочивають.' },
  { k: 'fact', t: 'У жирафа довга шия, а кісточок у ній сім — як у людини!' },
  { k: 'fact', t: 'У восьминога вісім «рук». Порахуй: раз, два… вісім!' },
  { k: 'fact', t: 'Метелики відчувають смак лапками!' },
  { k: 'fact', t: 'Мурашка може нести вантаж, важчий за неї саму!' },
  { k: 'fact', t: 'Бджілки танцюють, щоб показати, де квіточки.' },
  { k: 'fact', t: 'У павука вісім лапок, а в комахи — шість.' },
  { k: 'fact', t: 'Деякі сонечка мають сім цяточок.' },
  { k: 'fact', t: 'Слон хоботом і п’є воду, і обіймає друзів!' },
  { k: 'fact', t: 'Совам не потрібні окуляри, але мені вони личать!' },
  { k: 'fact', t: 'Очі в сови не крутяться. Тому вона крутить головою!' }
];

/* ---------- Розпізнавання відповіді на загадку ---------- */
const NUM_WORDS = { 'нуль': 0, 'один': 1, 'одна': 1, 'два': 2, 'дві': 2, 'три': 3, 'чотири': 4, 'пять': 5, 'шість': 6, 'сім': 7, 'вісім': 8, 'девять': 9, 'десять': 10 };

const normText = (t) => String(t).toLowerCase().replace(/[’'`ʼ]/g, '').replace(/[^a-zа-яіїєґ0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const words = (t) => normText(t).split(' ').filter(Boolean);

function commonPrefix(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }

function lev1(a, b) {                     /* чи різняться слова не більш ніж на 1 літеру */
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  const [l, s] = a.length > b.length ? [a, b] : [b, a];
  return l.slice(i + 1) === s.slice(i);
}

function wordMatches(w, ok) {
  if (ok.length <= 2 || /^\d+$/.test(ok)) return w === ok;
  if (commonPrefix(w, ok) >= Math.max(3, ok.length - 2)) return true;
  return ok.length >= 5 && w.length >= 5 && lev1(w, ok);
}

function riddleCheck(riddle, text) {
  const ws = words(text);
  const oks = riddle.ok.map(normText);
  if (ws.some((w) => oks.some((o) => wordMatches(w, o)))) return { ok: true };
  let num = null;
  ws.forEach((w) => { if (/^\d+$/.test(w)) num = Number(w); else if (w in NUM_WORDS) num = NUM_WORDS[w]; });
  if (riddle.n !== undefined && num !== null) return { ok: false, dir: num > riddle.n ? 'less' : 'more' };
  const near = ws.some((w) => oks.some((o) => o.length > 3 && w.length > 2 && commonPrefix(w, o) >= 2));
  return { ok: false, near };
}

/* ---------- Голосове введення (Web Speech API; найкраще в Chrome і Edge) ---------- */
const Voice = {
  rec: null,
  supported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); },
  stop() { if (this.rec) { try { this.rec.abort(); } catch (e) { /* нічого */ } this.rec = null; } },
  listen(onText, onState, onError) {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.stop();
    const r = new Rec();
    this.rec = r;
    r.lang = 'uk-UA';
    r.interimResults = false;
    r.maxAlternatives = 5;
    r.onstart = () => onState(true);
    r.onend = () => { onState(false); if (this.rec === r) this.rec = null; };
    r.onerror = (e) => onError(e.error);
    r.onresult = (e) => {
      const alts = [];
      for (let i = 0; i < e.results[0].length; i++) alts.push(e.results[0][i].transcript);
      onText(alts);
    };
    try { r.start(); } catch (err) { onError('start'); }
    setTimeout(() => { if (this.rec === r) { try { r.stop(); } catch (e) { /* нічого */ } } }, 9000);
  }
};

function nextJoke() {
  let pool = JOKES.map((_, i) => i).filter((i) => !G.jokesSeen.includes(i));
  if (!pool.length) { G.jokesSeen = []; pool = JOKES.map((_, i) => i); }
  const i = pick(pool);
  G.jokesSeen.push(i);
  saveState();
  return JOKES[i];
}

const GAME_IDS = ['memory', 'feed', 'simon', 'stars', 'balloons', 'seek'];
const GAME_INFO = {
  memory:   { title: 'Знайди пари',      hint: 'Відкривай по дві картки.' },
  feed:     { title: 'Нагодуй Сову',     hint: 'Тицяй на смаколики для Сови.' },
  simon:    { title: 'Повтори за Совою', hint: 'Дивись, слухай і повтори.' },
  stars:    { title: 'Збери зірочки',    hint: 'Торкнись усіх зірочок.' },
  balloons: { title: 'Лопни кульки',     hint: 'Лопай від меншого до більшого.' },
  seek:     { title: 'Де Сова?',         hint: 'Знайди Сову в кущах.' }
};

/* Який бонус після підрівня: непарні — жарт, парні — гра (ігри чергуються) */
function bonusPlan(level, sub) {
  if (sub % 2 === 1) return { type: 'joke' };
  return { type: 'game', id: GAME_IDS[(sub / 2 - 1 + level * 2) % GAME_IDS.length] };
}

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

/* ---------- Міні-ігри. api: later(), say(), win() ---------- */
function gameMemory(root, api) {
  const syms = shuffle(['🍎', '🐱', '🚗', '🌟', '🐸', '🍓', '🎈', '🐟', '🍄', '🦋']).slice(0, 4);
  const grid = el('div', 'mem-grid');
  root.appendChild(grid);
  let first = null, lock = false, found = 0;
  shuffle(syms.concat(syms)).forEach((s) => {
    const b = el('button', 'mem-card', '❓');
    b.type = 'button';
    b.dataset.sym = s;
    b.addEventListener('click', () => {
      if (lock || b.classList.contains('open') || b.classList.contains('done')) return;
      SFX.click();
      b.classList.add('open');
      b.textContent = s;
      if (!first) { first = b; return; }
      if (first.dataset.sym === s) {
        first.classList.add('done'); b.classList.add('done');
        first = null; found++;
        tone(784, 0, 0.2, 'sine', 0.18);
        api.say(`Знайдено пар: ${found} з 4`);
        if (found === 4) api.win('Усі пари знайдено!');
      } else {
        lock = true;
        const a = first;
        first = null;
        api.later(() => {
          a.classList.remove('open'); a.textContent = '❓';
          b.classList.remove('open'); b.textContent = '❓';
          lock = false;
        }, 900);
      }
    });
    grid.appendChild(b);
  });
}

function gameFeed(root, api) {
  const FOOD = ['🐭', '🐛', '🦗'];
  const JUNK = ['🍕', '🍦', '🧸', '🍭', '🍟', '🍩'];
  const owl = el('div', 'feed-owl', '🦉');
  const count = el('div', 'feed-count', 'Нагодовано: 0 / 5');
  const row = el('div', 'feed-row');
  root.appendChild(owl); root.appendChild(count); root.appendChild(row);
  let fed = 0;
  function round() {
    row.innerHTML = '';
    const foods = shuffle(FOOD).slice(0, rnd(1, 2));
    const junk = shuffle(JUNK).slice(0, 4 - foods.length);
    shuffle(foods.concat(junk)).forEach((s) => {
      const b = el('button', 'feed-item', s);
      b.type = 'button';
      b.dataset.food = FOOD.includes(s) ? '1' : '0';
      b.addEventListener('click', () => {
        if (b.dataset.food === '1') {
          fed++;
          tone(600 + fed * 60, 0, 0.18, 'triangle', 0.2);
          count.textContent = `Нагодовано: ${fed} / 5`;
          owl.classList.remove('cheer'); void owl.offsetWidth; owl.classList.add('cheer');
          api.say('Ням-ням!');
          if (fed >= 5) api.win('Сова наїлась!'); else round();
        } else {
          b.classList.add('hint'); b.disabled = true;
          SFX.soft();
          api.say('Ні-ні, це не для Сови!');
        }
      });
      row.appendChild(b);
    });
  }
  round();
}

function gameSimon(root, api) {
  const COL = [['#ef5350', 262], ['#42a5f5', 330], ['#66bb6a', 392], ['#ffd54f', 523]];
  const LENS = [3, 4];
  const wrap = el('div', 'simon');
  root.appendChild(wrap);
  const pads = COL.map((c, i) => {
    const b = el('button', 'simon-pad');
    b.type = 'button';
    b.style.setProperty('--pad', c[0]);
    b.dataset.i = i;
    wrap.appendChild(b);
    return b;
  });
  let seq = [], pos = 0, round = 0, accepting = false;
  Bonus.state.simon = () => seq.slice();
  function flash(i) {
    pads[i].classList.add('lit');
    tone(COL[i][1], 0, 0.35, 'sine', 0.2);
    api.later(() => pads[i].classList.remove('lit'), 380);
  }
  function play() {
    accepting = false;
    api.say('Дивись уважно!');
    seq.forEach((v, k) => api.later(() => flash(v), 700 + k * 650));
    api.later(() => { accepting = true; pos = 0; api.say('Тепер ти!'); }, 700 + seq.length * 650);
  }
  function newRound() {
    seq = Array.from({ length: LENS[round] }, () => rnd(0, 3));
    play();
  }
  pads.forEach((p, i) => p.addEventListener('click', () => {
    if (!accepting) return;
    flash(i);
    if (i === seq[pos]) {
      pos++;
      if (pos === seq.length) {
        accepting = false;
        round++;
        if (round >= LENS.length) api.win('Яка пам’ять!');
        else { api.say('Чудово! Ще раз.'); api.later(newRound, 1000); }
      }
    } else {
      accepting = false;
      api.say('Майже! Дивись ще раз.');
      api.later(play, 1000);
    }
  }));
  newRound();
}

function gameStars(root, api) {
  const field = el('div', 'star-field');
  const count = el('div', 'feed-count', '⭐ 0 / 8');
  root.appendChild(count); root.appendChild(field);
  let n = 0;
  const slots = shuffle(Array.from({ length: 8 }, (_, i) => i));
  slots.forEach((s, idx) => {
    const b = el('button', 'sky-star', '⭐');
    b.type = 'button';
    b.style.left = (4 + (s % 4) * 24 + rnd(0, 6)) + '%';
    b.style.top = (6 + Math.floor(s / 4) * 46 + rnd(0, 10)) + '%';
    b.style.animationDelay = (idx * 0.2) + 's';
    b.addEventListener('click', () => {
      if (b.classList.contains('gone')) return;
      b.classList.add('gone');
      n++;
      tone(440 + n * 70, 0, 0.22, 'sine', 0.2);
      count.textContent = `⭐ ${n} / 8`;
      if (n === 8) api.win('Усі зірочки зібрано!');
    });
    field.appendChild(b);
  });
}

function gameBalloons(root, api) {
  const [s, d] = pick([[1, 1], [1, 1], [2, 2], [5, 5], [10, 10]]);
  const nums = Array.from({ length: 6 }, (_, i) => s + i * d);
  const field = el('div', 'balloon-field');
  root.appendChild(field);
  const colors = ['#ef5350', '#42a5f5', '#66bb6a', '#ffd54f', '#ba68c8', '#ff8a65'];
  let next = 0;
  shuffle(nums).forEach((v, i) => {
    const b = el('button', 'balloon', `<span>${v}</span>`);
    b.type = 'button';
    b.dataset.v = v;
    b.style.setProperty('--bc', colors[i % colors.length]);
    b.style.animationDelay = (i * 0.25) + 's';
    b.addEventListener('click', () => {
      if (b.classList.contains('pop')) return;
      if (v === nums[next]) {
        b.classList.add('pop');
        tone(500 + next * 80, 0, 0.2, 'triangle', 0.2);
        next++;
        if (next === nums.length) api.win('Усі кульки лопнули!');
        else api.say(`Чудово! Далі — ${nums[next]}`);
      } else {
        b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint');
        SFX.soft();
        api.say(`Спершу ${nums[next]}!`);
      }
    });
    field.appendChild(b);
  });
}

function gameSeek(root, api) {
  const ROUNDS = 3;
  let round = 0;
  function setup() {
    root.innerHTML = '';
    const n = round < 2 ? 3 : 4;
    const hide = rnd(0, n - 1);
    root.appendChild(el('div', 'feed-count', `Раунд ${round + 1} з ${ROUNDS}`));
    const row = el('div', 'seek-row');
    for (let i = 0; i < n; i++) {
      const b = el('button', 'bush', '🌳');
      b.type = 'button';
      b.dataset.hide = i === hide ? '1' : '0';
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (i === hide) {
          b.textContent = '🦉';
          b.classList.add('found');
          tone(784, 0, 0.25, 'sine', 0.2);
          row.querySelectorAll('button').forEach((x) => { x.disabled = true; });
          round++;
          api.say('Знайшов!');
          if (round >= ROUNDS) api.win('Ти знайшов Сову!');
          else api.later(setup, 1000);
        } else {
          b.textContent = '🍃';
          b.disabled = true;
          SFX.soft();
          api.say('Тут нікого. Пошукай ще!');
        }
      });
      row.appendChild(b);
    }
    root.appendChild(row);
  }
  setup();
}

const GAME_FN = { memory: gameMemory, feed: gameFeed, simon: gameSimon, stars: gameStars, balloons: gameBalloons, seek: gameSeek };

/* ---------- Керування бонус-вікном ---------- */
const Bonus = {
  onDone: null,
  finished: false,
  reward: 0,
  timers: [],
  state: {},
  current: null,
  revealed: false,

  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); },
  cleanup() { this.timers.forEach(clearTimeout); this.timers = []; this.state = {}; Voice.stop(); this.ui = null; },

  api() {
    return {
      later: (fn, ms) => this.later(fn, ms),
      say: (t) => { $('bonus-hint').textContent = t; },
      win: (t) => { $('bonus-hint').textContent = t; this.finish(1); }
    };
  },

  run(level, sub, onDone) {
    this.cleanup();
    this.onDone = onDone;
    this.finished = false;
    this.reward = 0;
    $('bonus-hint').textContent = '';
    $('bonus-more').hidden = true;
    $('bonus-next').hidden = true;
    const body = $('bonus-body');
    body.innerHTML = '';
    const plan = bonusPlan(level, sub);
    this.plan = plan;
    openModal('modal-bonus');
    if (plan.type === 'joke') this.showJoke();
    else {
      const info = GAME_INFO[plan.id];
      $('bonus-title').textContent = info.title;
      $('bonus-hint').textContent = info.hint;
      GAME_FN[plan.id](body, this.api());
      /* Гра триває не довше ~45 с: без таймера на екрані Сова сама дякує й завершує */
      this.later(() => {
        if (this.finished) return;
        $('bonus-hint').textContent = 'Сова дякує! Ти молодець!';
        this.finish(1);
      }, 45000);
    }
  },

  showJoke() {
    const j = nextJoke();
    this.current = j;
    this.revealed = false;
    $('bonus-title').textContent = j.k === 'riddle' ? 'Загадка від Сови' : j.k === 'fact' ? 'Цікавий факт' : 'Жарт від Сови';
    const body = $('bonus-body');
    body.innerHTML = '<div class="joke"><svg class="owl owl-joke" viewBox="0 -20 200 250" aria-hidden="true"><use href="#owl-art"/></svg>' +
      '<div class="joke-bubble"><p class="joke-text"></p><p class="joke-answer" hidden></p></div></div>';
    body.querySelector('.joke-text').textContent = j.k === 'riddle' ? j.q : j.t;
    const more = $('bonus-more');
    more.hidden = false;
    if (j.k === 'riddle') {
      body.querySelector('.joke-answer').textContent = j.a;
      more.textContent = '💡 Покажи відповідь';
      $('bonus-next').hidden = !this.finished;
      this.buildAnswerUI(body, j);
    } else {
      more.textContent = '🎤 Ще одне';
      this.finish(0);
    }
  },

  /* Поле відповіді: текст або голос; Сова підказує, якщо не вгадав */
  buildAnswerUI(body, j) {
    this.tries = 0;
    const box = el('div', 'riddle-box', `
      <div class="riddle-row">
        <input class="riddle-input" type="text" inputmode="text" autocomplete="off" autocapitalize="off"
               maxlength="40" placeholder="Напиши відповідь…" aria-label="Відповідь">
        <button class="mic-btn" type="button" title="Сказати голосом" aria-label="Сказати голосом">🎤</button>
        <button class="send-btn" type="button">Відповісти ✔</button>
      </div>
      <p class="riddle-feedback" role="status"></p>`);
    body.appendChild(box);
    const input = box.querySelector('.riddle-input');
    const mic = box.querySelector('.mic-btn');
    const fb = box.querySelector('.riddle-feedback');
    this.ui = { box, input, mic, fb, send: box.querySelector('.send-btn') };

    const submit = (text) => this.checkAnswer(text);
    this.ui.send.addEventListener('click', () => { SFX.click(); submit(input.value); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(input.value); });

    if (!Voice.supported()) {
      mic.hidden = true;
    } else {
      mic.addEventListener('click', () => {
        if (this.revealed) return;
        SFX.click();
        if (Voice.rec) { Voice.stop(); mic.classList.remove('listening'); return; }
        fb.className = 'riddle-feedback';
        fb.textContent = 'Слухаю тебе… Говори!';
        Voice.listen(
          (alts) => {
            input.value = alts[0];
            const hit = alts.find((a) => riddleCheck(j, a).ok);
            submit(hit || alts[0]);
          },
          (on) => mic.classList.toggle('listening', on),
          (err) => {
            mic.classList.remove('listening');
            fb.className = 'riddle-feedback warn';
            fb.textContent = err === 'not-allowed' || err === 'service-not-allowed'
              ? 'Мікрофон вимкнений. Дозволь його або напиши відповідь.'
              : err === 'no-speech' ? 'Я нічого не почула. Спробуй ще раз!'
              : err === 'network' ? 'Для голосу потрібен інтернет. Напиши відповідь!'
              : err === 'aborted' ? '' : 'Голос не вийшов. Напиши відповідь!';
          }
        );
      });
    }
    setTimeout(() => { if (!this.revealed) input.focus(); }, 100);
  },

  checkAnswer(text) {
    const j = this.current;
    const { fb, input } = this.ui || {};
    if (!j || j.k !== 'riddle' || this.revealed || !fb) return;
    if (!normText(text)) {
      fb.className = 'riddle-feedback warn';
      fb.textContent = 'Напиши або скажи відповідь. Я чекаю.';
      return;
    }
    const r = riddleCheck(j, text);
    if (r.ok) {
      this.revealed = true;
      Voice.stop();
      fb.className = 'riddle-feedback good';
      fb.textContent = pick(VOICE.praise);
      $('bonus-body').querySelector('.joke-answer').hidden = false;
      $('bonus-more').textContent = '🎤 Ще одне';
      input.disabled = true; this.ui.send.disabled = true; this.ui.mic.disabled = true;
      SFX.correct();
      this.finish(1);
      return;
    }
    this.tries++;
    SFX.soft();
    fb.className = 'riddle-feedback warn';
    const first = j.a.trim()[0].toUpperCase();
    if (this.tries >= 4) {
      this.revealed = true;
      fb.className = 'riddle-feedback';
      fb.textContent = 'Ну добре, відповідь — ось. Наступну вгадаєш!';
      $('bonus-body').querySelector('.joke-answer').hidden = false;
      $('bonus-more').textContent = '🎤 Ще одне';
      input.disabled = true; this.ui.send.disabled = true; this.ui.mic.disabled = true;
      this.finish(0);
      return;
    }
    let msg;
    if (r.dir) msg = r.dir === 'less' ? 'Забагато! Порахуй ще раз.' : 'Замало! Порахуй ще раз.';
    else if (r.near) msg = 'Майже! Ти вже близько.';
    else msg = pick(VOICE.riddleWrong);
    if (this.tries === 1) msg += ' Підказка: ' + j.h;
    else if (this.tries >= 3) msg += ` Починається на «${first}».`;
    fb.textContent = msg;
    input.select();
  },

  onMore() {
    if (this.plan && this.plan.type === 'joke') {
      if (this.current && this.current.k === 'riddle' && !this.revealed) {
        this.revealed = true;
        Voice.stop();
        if (this.ui) { this.ui.input.disabled = true; this.ui.send.disabled = true; this.ui.mic.disabled = true; this.ui.fb.textContent = ''; }
        $('bonus-body').querySelector('.joke-answer').hidden = false;
        $('bonus-more').textContent = '🎤 Ще одне';
        SFX.buy();
        celebrate(null, false);
        this.finish(0);
      } else {
        SFX.click();
        this.showJoke();
      }
    }
  },

  finish(reward) {
    if (this.finished) return;
    this.finished = true;
    this.reward = reward;
    $('bonus-next').hidden = false;
    if (reward > 0) { SFX.win(); celebrate(null, true); }
  },

  close(skipped) {
    this.cleanup();
    closeModal('modal-bonus');
    const cb = this.onDone;
    this.onDone = null;
    if (cb) cb(skipped ? 0 : this.reward);
  }
};

/* ==========================================================
   ЧАСТИНА E: голос Сови-філософа та каталог аксесуарів.
   Стиль: добра народна іронія, трохи «хутірського» гумору —
   але без грубості й страшилок: це ж гра для семирічних.
   ========================================================== */

const VOICE = {
  hello: ['Ну здрастуйте. Я Сова. Граємо?', 'О, прийшов! А я вже думала — дощ.', 'Привіт! Рахувати будемо чи філософствувати?'],
  praise: [
    'Ото ж бо! Правильно.', 'Оце голова! Не лише для шапки.', 'Так-так-так. Таки так!',
    'Я навіть не здивувалась. Майже.', 'Ну ви подивіться на нього!', 'Оце діло! Заслужив зернятко.',
    'Розумник. Весь в мене.', 'Бачу-бачу: геній у гнізді!'
  ],
  wrong1: [
    'Ой, лишенько! Глянь на підказку.', 'Та ну, шо ти. Ще разочок!',
    'Не те, але ти ж не здаєшся?', 'Майже! У мене бувало гірше.'
  ],
  wrong2: [
    'Слухай уважно: двічі не кажу. Ну, кажу.', 'Подумай, пташеня. Думати — корисно.',
    'Ото ж не вгадав. Читай підказку!'
  ],
  wrong3: [
    'Ну добре, одну зайву приберу. Для рівноваги.', 'Бач, яка я добра. Одну неправильну забрала.'
  ],
  hintAsk: [
    'Підказка? Прошу. Мудрість — безкоштовно.', 'Ну дивись, воно ж просте.',
    'Тільки нікому не кажи, що я підказала.'
  ],
  nudge: [
    'Ти там живий? Я вмію чекати.', 'Не поспішай. Вічність — довга штука.',
    'Можна й подумати. Це не заборонено.', 'Тицьни підказку — вона не кусається.'
  ],
  intro: {
    1: ['Рахуємо! Хто ж за нас порахує?', 'Горішки самі себе не порахують.', 'Ліс шумить, а ми лічимо.'],
    2: ['Терези не брешуть. Майже ніколи.', 'Що більше — те більше. Така ось філософія.', 'Порівнюємо! Люди це люблять.'],
    3: ['Міряємо все, що не втекло.', 'Гривня до гривні — буде касочка.', 'Сантиметр — штука серйозна.'],
    4: ['Круг — він і в Африці круг.', 'У замку все гарне, а найбільше кути.', 'Фігури! Скажи ж, цікаво?']
  },
  riddleWrong: ['Хм, не те. Але думаєш ти гарно!', 'Ні-ні. Подумай ще, пташеня.', 'Ой, не вгадав. Бува й гірше!', 'Не-а. Але я не здаюсь, і ти не здавайся.'],
  winLine: ['Ото ж! Рівень пройдено.', 'Нарешті! Я вже ледь не задрімала. Жартую.', 'Красиво зробив. Аж пір’я їжиться.'],
  bonusBack: ['Гарна гра! А тепер — що далі?', 'Ну, розім’ялись. Продовжуємо?'],
  mapBack: ['Обирай країну. Я не поспішаю.', 'Куди тепер? Усі дороги — до зірочок.'],
  subsBack: ['Обери рівень. Тільки не всі одразу.', 'Рівень обираєш? Мудре діло.'],
  shopIn: ['Заходь до крамнички! Ціни — в зірочках.', 'Тут усе для краси. Для моєї, звісно.'],
  shopLocked: (n, place) => `Спершу збери ще ${n} ⭐ у країні «${place}». Така арифметика.`,
  shopPoor: (n) => `Ще ${n} ⭐ — і воно твоє. Потерпи.`,
  unwear: ['Гаразд, знімаю. Моди — вони такі.', 'Зняла. Знову гола… в сенсі, без капелюха.'],
  rewear: ['О, знову воно! Ностальгія.', 'Гарно виглядає. Я б сказала — розкішно.'],
  owlTap: [
    'Чого тицяєш? Я ж не кнопка. Ну, трохи кнопка.',
    'Чому сова мудра? Бо мовчить. Але не я.',
    'Три плюс два — п’ять. Це я так, для настрою.',
    'Ніч — не час для сну. Це час для арифметики.',
    'Мама казала: «Рахуй до десяти». Я дорахувала до двадцяти!',
    'Знаєш, що найкраще в математиці? Відповідь одна. Дуже зручно.',
    'Горішок — це їжа. Два горішки — це вже порядок.',
    'Помилки? Ні, не чула. Є лише «ще не вийшло».',
    'Хороший день для зірочок, чи не так?'
  ],
  owlTapMany: ['Усе-усе, зараз полечу! Ні, не полечу.', 'Я ж не дзвінок. Хоча приємно.'],
  levelTips: {
    1: ['Не вмієш — рахуй на пальцях. Пальці — то арифмометр.', 'Стрибай через десяток, як через калюжу.', 'Додавання: було трохи, стало більше.'],
    2: ['Рахуй спочатку, порівнюй потім. Так мудріше.', 'Дзьоб дивиться на більше число. Знак теж.', 'Знак «=» — це коли все чесно.'],
    3: ['У метрі — сто сантиметрів. Нічого не вигадую.', 'Гривня тихо рахує, а копійка — ще тихіше.', 'Дециметр — це десять сантиметрів. Запиши на лобі.'],
    4: ['У квадрата сторони однакові. Бо він справедливий.', 'Куля котиться. Куб — ні. Тому й куб.', 'Трикутник має три кути. Це не секрет.']
  }
};

/* ---------- Каталог аксесуарів ----------
   level — країна, в якій відкривається; need — скільки ⭐ треба мати в цій країні;
   price — скільки зірочок із гаманця коштує. Слот = частина тіла; кожна країна
   має свої слоти, тож можна одягнути по одному аксесуару з кожної країни. */
const SHOP_LEVELS = {
  1: { title: '🌳 Числовий ліс',       place: 'Числовий ліс',       slots: ['back'] },
  2: { title: '⚖️ Терези порівняння',  place: 'Терези порівняння',  slots: ['face', 'ears'] },
  3: { title: '📏 Країна величин',     place: 'Країна величин',     slots: ['neck'] },
  4: { title: '🏰 Геометричний замок', place: 'Геометричний замок', slots: ['head'] }
};

const ITEMS = [
  /* Числовий ліс — «на плечах» */
  { id: 'leaf',      level: 1, slot: 'back', icon: '🍃', name: 'Листяні крильця',  price: 8,   need: 0,  line: 'Тепер я лісова. Майже фея.' },
  { id: 'satchel',   level: 1, slot: 'back', icon: '👜', name: 'Сумка з горішками', price: 20,  need: 8,  line: 'Горішки — на чорний день. День сьогодні світлий.' },
  { id: 'butterfly', level: 1, slot: 'back', icon: '🦋', name: 'Крила-метелика',   price: 50,  need: 22, line: 'Я метелик! Правда, важкий.' },
  { id: 'fairy',     level: 1, slot: 'back', icon: '🧚', name: 'Чарівні крила',    price: 100, need: 42, line: 'Оце так розкіш. Прямо в казку!' },
  /* Терези порівняння — «обличчя» та «вушка» */
  { id: 'glasses',    level: 2, slot: 'face', icon: '🕶️', name: 'Окуляри',         price: 10,  need: 0,  line: 'Тепер я ще розумніша. Хоч куди!' },
  { id: 'stargl',     level: 2, slot: 'face', icon: '🤩', name: 'Зоряні окуляри',  price: 18,  need: 6,  line: 'Бачу зірки. Не від болю — від краси.' },
  { id: 'mustache',   level: 2, slot: 'face', icon: '🥸', name: 'Вуса',            price: 30,  need: 14, line: 'Серйозна сова з вусами. Бояться всі.' },
  { id: 'monocle',    level: 2, slot: 'face', icon: '🧐', name: 'Монокль',         price: 55,  need: 26, line: 'Дивлюсь на тебе з великою повагою.' },
  { id: 'shades',     level: 2, slot: 'face', icon: '😎', name: 'Круті окуляри',   price: 90,  need: 45, line: 'Ніч — а я в окулярах. Круто ж!' },
  { id: 'headphones', level: 2, slot: 'ears', icon: '🎧', name: 'Навушники',       price: 25,  need: 10, line: 'Слухаю музику терезів: туп-туп.' },
  /* Країна величин — «шия» */
  { id: 'bowtie', level: 3, slot: 'neck', icon: '🎀', name: 'Метелик',          price: 15,  need: 0,  line: 'Оце я на прийомі! Подавайте горішки.' },
  { id: 'scarf',  level: 3, slot: 'neck', icon: '🧣', name: 'Шарфик',           price: 20,  need: 5,  line: 'Тепло, як у бабусі на печі.' },
  { id: 'tie',    level: 3, slot: 'neck', icon: '👔', name: 'Краватка',         price: 28,  need: 12, line: 'Тепер я при посаді. При якій — не скажу.' },
  { id: 'tape',   level: 3, slot: 'neck', icon: '📏', name: 'Метр на шиї',      price: 48,  need: 24, line: 'Міряю все підряд. Навіть тебе.' },
  { id: 'coins',  level: 3, slot: 'neck', icon: '🪙', name: 'Гривневе намисто', price: 70,  need: 36, line: 'Багата, як сова в казці!' },
  { id: 'medal',  level: 3, slot: 'neck', icon: '🥇', name: 'Золота медаль',    price: 110, need: 50, line: 'Медаль! Ну, давно пора.' },
  /* Геометричний замок — «голова» */
  { id: 'hat',     level: 4, slot: 'head', icon: '🎉', name: 'Капелюшок',        price: 5,   need: 0,  line: 'Свято! Невідомо чиє, але свято.' },
  { id: 'jester',  level: 4, slot: 'head', icon: '🤡', name: 'Ковпак блазня',    price: 22,  need: 8,  line: 'Дзень-дзелень! Королю — гарного дня.' },
  { id: 'crown',   level: 4, slot: 'head', icon: '👑', name: 'Корона',           price: 40,  need: 15, line: 'Ваша Совість… тобто Високість!' },
  { id: 'helmet',  level: 4, slot: 'head', icon: '🛡️', name: 'Лицарський шолом', price: 55,  need: 22, line: 'Ніхто не страшний, коли ти в шоломі.' },
  { id: 'wizard',  level: 4, slot: 'head', icon: '🧙', name: 'Чарівний капелюх', price: 85,  need: 38, line: 'Абракадабра! Дві цукерки — і п’ять.' },
  { id: 'bigcrown',level: 4, slot: 'head', icon: '🏆', name: 'Велика корона',    price: 120, need: 52, line: 'Тепер я королева лісу, замку й кухні.' }
];

const SLOTS = {};
ITEMS.forEach((it) => { (SLOTS[it.slot] = SLOTS[it.slot] || []).push(it.id); });
const ALL_ITEMS = ITEMS.map((it) => it.id);
const ITEM_BY_ID = {};
ITEMS.forEach((it) => { ITEM_BY_ID[it.id] = it; });

/* ==========================================================
   ЧАСТИНА D: рух гри — екрани, підрівні, зірочки, збереження,
   звуки, конфетті, магазин.
   ========================================================== */

const TASKS_PER_SUB = 10;   // завдань у підрівні
const SUBS = 20;            // підрівнів у кожній країні
const SEEN_CAP = 160;       // скільки останніх завдань пам’ятаємо, щоб не повторювати
const STORE_KEY = 'math-owl-v1';

/* ---------- Стан гри ---------- */
const G = {
  stars: 0,                                  // зірочки в гаманці (для магазину)
  prog: { 1: {}, 2: {}, 3: {}, 4: {} },      // prog[країна][підрівень] = найкращий рейтинг 1–3
  seen: { 1: [], 2: [], 3: [], 4: [] },      // історія завдань (щоб не повторювались)
  jokesSeen: [],                             // які жарти вже були
  soundOn: true,
  sinceExport: 0,                            // скільки підрівнів пройдено після останнього збереження у файл
  owned: [],                                 // куплені аксесуари
  worn: [],                                  // одягнені аксесуари
  level: 0,                                  // поточна країна 1–4
  sub: 0,                                    // поточний підрівень 1–20
  index: 0,                                  // номер завдання 0–9
  task: null,
  tries: 0,
  firstTry: 0,
  earned: 0,
  busy: false,
  bonusDone: false,
  nextOpen: false
};

const LEVEL_INFO = {
  1: { title: '🌳 Числовий ліс',       intro: 'Рахуємо разом!' },
  2: { title: '⚖️ Терези порівняння',  intro: 'Який знак поставити?' },
  3: { title: '📏 Країна величин',     intro: 'Міряємо і купуємо!' },
  4: { title: '🏰 Геометричний замок', intro: 'Шукаємо фігури!' }
};


/* Скільки зірочок потрібно в країні, щоб відкрити підрівень k */
const SUB_NEED = (k) => (k <= 1 ? 0 : Math.floor((k - 1) * 1.5));

function levelStars(lv) {
  return Object.keys(G.prog[lv]).reduce((s, k) => s + (G.prog[lv][k] || 0), 0);
}

/* Підрівень відкритий, якщо пройдено попередній і зібрано достатньо зірочок */
function isUnlocked(lv, k) {
  if (k <= 1) return true;
  return (G.prog[lv][k - 1] || 0) >= 1 && levelStars(lv) >= SUB_NEED(k);
}

/* ---------- Історія завдань ---------- */
const seenSets = {};
function seenSet(lv) {
  if (!seenSets[lv]) seenSets[lv] = new Set(G.seen[lv]);
  return seenSets[lv];
}
function syncSeen(lv) {
  const s = seenSet(lv);
  while (s.size > SEEN_CAP) s.delete(s.values().next().value);
  G.seen[lv] = [...s];
}

/* ==========================================================
   ЗВУКИ (Web Audio API, без зовнішніх файлів)
   ========================================================== */
let audioCtx = null;

function getCtx() {
  if (!G.soundOn) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) {
    return null;
  }
}

function tone(freq, delay, dur, type, vol) {
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SFX = {
  click()   { tone(520, 0, 0.08, 'triangle', 0.12); },
  correct() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.28, 'sine', 0.2)); },
  soft()    { tone(392, 0, 0.18, 'sine', 0.13); tone(330, 0.16, 0.3, 'sine', 0.11); },
  coin()    { tone(988, 0, 0.09, 'square', 0.06); tone(1319, 0.09, 0.24, 'square', 0.06); },
  win()     { [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.12, 0.32, 'triangle', 0.2)); },
  buy()     { [659.25, 880, 1174.7].forEach((f, i) => tone(f, i * 0.08, 0.25, 'sine', 0.18)); }
};

/* ==========================================================
   ЕКРАНИ ТА ІНТЕРФЕЙС
   ========================================================== */
function say(text) {
  const b = $('mascot-bubble');
  if (b) b.textContent = text;
}

function showScreen(name) {
  ['map', 'subs', 'game'].forEach((n) => $('screen-' + n).classList.toggle('active', n === name));
  window.scrollTo(0, 0);
}

function openModal(id) { $(id).hidden = false; }
function closeModal(id) { $(id).hidden = true; }

const starsText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function updateStarsUI(bump) {
  $('stars-count').textContent = G.stars;
  const shop = $('shop-stars');
  if (shop) shop.textContent = G.stars;
  if (bump) {
    const badge = $('stars-badge');
    badge.classList.remove('bump');
    void badge.offsetWidth;
    badge.classList.add('bump');
  }
}

function updateLocationStars() {
  for (let n = 1; n <= 4; n++) {
    const done = Object.keys(G.prog[n]).filter((k) => G.prog[n][k] > 0).length;
    $(`loc-stars-${n}`).textContent = `⭐ ${levelStars(n)} / ${SUBS * 3}  ·  рівень ${Math.min(done + 1, SUBS)} з ${SUBS}`;
  }
}

function addStars(n, fromEl) {
  G.stars += n;
  updateStarsUI(true);
  flyStar(fromEl, n);
  saveState();
}

/* ---------- Екран підрівнів ---------- */
function openSubs(lv) {
  G.level = lv;
  renderSubs();
  showScreen('subs');
  say(pick(VOICE.intro[lv]));
}

function lockedMessage(lv, k) {
  if ((G.prog[lv][k - 1] || 0) < 1) return `Спершу пройди рівень ${k - 1}!`;
  const need = SUB_NEED(k) - levelStars(lv);
  return `Збери ще ${need} ⭐ — і рівень ${k} відкриється!`;
}

function renderSubs() {
  const lv = G.level;
  $('subs-title').textContent = LEVEL_INFO[lv].title;
  $('subs-stars').textContent = `⭐ ${levelStars(lv)} / ${SUBS * 3}`;
  const grid = $('sub-grid');
  grid.innerHTML = '';
  let firstLocked = 0;
  for (let k = 1; k <= SUBS; k++) {
    const open = isUnlocked(lv, k);
    const r = G.prog[lv][k] || 0;
    if (!open && !firstLocked) firstLocked = k;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sub-tile' + (open ? '' : ' locked') + (r ? ' done' : (open ? ' next' : ''));
    b.dataset.sub = k;
    b.setAttribute('aria-label', open ? `Рівень ${k}` : `Рівень ${k} закритий`);
    b.innerHTML = `<span class="sub-num">${k}</span><span class="sub-stars">${open ? starsText(r) : '🔒'}</span>`;
    b.addEventListener('click', () => {
      if (open) { SFX.click(); startSub(lv, k); }
      else {
        SFX.soft();
        say(lockedMessage(lv, k));
        b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint');
      }
    });
    grid.appendChild(b);
  }
  $('subs-info').textContent = firstLocked
    ? `Далі: рівень ${firstLocked}. ${lockedMessage(lv, firstLocked)}`
    : 'Усі рівні відкрито! Збирай зірочки на кожному.';
}

/* ---------- Підрівень ---------- */
function startSub(lv, k) {
  G.level = lv;
  G.sub = k;
  G.index = 0;
  G.firstTry = 0;
  G.earned = 0;
  $('game-title').textContent = `${LEVEL_INFO[lv].title} · ${k}`;
  buildProgress();
  showScreen('game');
  say(pick(VOICE.intro[lv]));
  renderTask();
}

function buildProgress() {
  const box = $('progress');
  box.innerHTML = '';
  for (let i = 0; i < TASKS_PER_SUB; i++) {
    const d = document.createElement('span');
    d.className = 'dot';
    box.appendChild(d);
  }
}

function updateProgress() {
  [...$('progress').children].forEach((d, i) => {
    d.classList.toggle('done', i < G.index);
    d.classList.toggle('current', i === G.index);
  });
}

function renderTask() {
  const t = makeTask(G.level, G.sub, G.index, seenSet(G.level));
  syncSeen(G.level);
  G.task = t;
  G.tries = 0;
  G.busy = false;

  $('task-text').textContent = t.text;
  $('task-visual').innerHTML = t.visual || '';
  $('hint-text').textContent = '';

  const box = $('answers');
  box.innerHTML = '';
  /* Один розмір шрифту для всіх кнопок завдання — за найдовшим підписом */
  const maxLen = Math.max(...t.options.map((o) => (o.label ? o.label.length : 0)));
  const sizeClass = maxLen > 8 ? 'tiny-text' : maxLen > 4 ? 'small-text' : '';
  box.classList.toggle('two', t.options.length <= 2);
  t.options.forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'answer-btn';
    if (opt.html) {
      b.innerHTML = opt.html;
    } else {
      b.textContent = opt.label;
      if (sizeClass) b.classList.add(sizeClass);
    }
    b.dataset.value = opt.value;
    b.addEventListener('click', () => onAnswer(b, opt));
    box.appendChild(b);
  });
  updateProgress();
  armNudge();
}

function onAnswer(btn, opt) {
  if (G.busy || btn.disabled) return;
  if (String(opt.value) === String(G.task.correct)) handleCorrect(btn);
  else handleWrong(btn);
}

/* М'яка допомога: без слова «Помилка», з підказкою і новою спробою */
function handleWrong(btn) {
  G.tries++;
  btn.classList.add('hint');
  btn.disabled = true;
  SFX.soft();

  const t = G.task;
  if (t.hintVisual) {
    $('task-visual').innerHTML = t.hintReplace
      ? t.hintVisual
      : (t.visual || '') + `<div class="hint-visual">${t.hintVisual}</div>`;
  }
  $('hint-text').textContent = t.hintText || '';
  if (G.tries >= 3) {
    /* третя спроба: Сова прибирає одну зайву відповідь */
    const extra = [...$('answers').querySelectorAll('button')].filter(
      (b) => !b.disabled && String(b.dataset.value) !== String(t.correct));
    if (extra.length > 1) { extra[0].disabled = true; extra[0].classList.add('hint'); }
    say(pick(VOICE.wrong3));
  } else {
    say(pick(G.tries === 1 ? VOICE.wrong1 : VOICE.wrong2));
  }
  armNudge();
}

/* Підказка за бажанням: без штрафів і без «помилки» */
function askHint() {
  if (G.busy || !G.task) return;
  SFX.click();
  const t = G.task;
  if (t.hintVisual && !$('task-visual').querySelector('.hint-visual') && !t.hintReplace) {
    $('task-visual').innerHTML = (t.visual || '') + `<div class="hint-visual">${t.hintVisual}</div>`;
  } else if (t.hintVisual && t.hintReplace) {
    $('task-visual').innerHTML = t.hintVisual;
  }
  $('hint-text').textContent = t.hintText || '';
  say(pick(VOICE.hintAsk));
  armNudge();
}

/* Якщо дитина замислилась — Сова ніжно нагадує (без таймерів на екрані) */
let nudgeTimer = null;
function armNudge() {
  clearTimeout(nudgeTimer);
  nudgeTimer = setTimeout(() => {
    if ($('screen-game').classList.contains('active') && !G.busy) {
      say(pick(VOICE.nudge));
      const m = $('mascot-btn');
      m.classList.remove('cheer'); void m.offsetWidth; m.classList.add('cheer');
    }
  }, 28000);
}

function handleCorrect(btn) {
  G.busy = true;
  btn.classList.add('correct');
  $('answers').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  $('hint-text').textContent = '';

  if (G.tries === 0) G.firstTry++;
  SFX.correct();
  setTimeout(() => SFX.coin(), 380);
  say(pick(VOICE.praise));
  celebrate(btn, false);
  addStars(1, btn);
  G.earned += 1;
  G.index++;
  updateProgress();

  setTimeout(() => {
    if (G.index >= TASKS_PER_SUB) finishSub();
    else renderTask();
  }, 1500);
}

const levelRating = (firstTry) => (firstTry >= 8 ? 3 : firstTry >= 5 ? 2 : 1);

function finishSub() {
  const lv = G.level, k = G.sub;
  const rating = levelRating(G.firstTry);
  const wasOpen = k < SUBS ? isUnlocked(lv, k + 1) : false;

  G.earned += rating;
  addStars(rating, null);
  if (rating > (G.prog[lv][k] || 0)) G.prog[lv][k] = rating;
  const nowOpen = k < SUBS ? isUnlocked(lv, k + 1) : false;
  G.nextOpen = nowOpen;
  G.bonusDone = false;
  G.sinceExport++;
  saveState();
  updateLocationStars();

  $('win-rating').textContent = starsText(rating);
  $('win-stars').textContent = G.earned;
  let note;
  if (k === SUBS) note = 'Ти пройшов усі рівні цієї країни! 🎉';
  else if (!wasOpen && nowOpen) note = `🔓 Відкрито рівень ${k + 1}!`;
  else if (nowOpen) note = `Рівень ${k + 1} чекає на тебе!`;
  else note = `Збери ще ${SUB_NEED(k + 1) - levelStars(lv)} ⭐ — і рівень ${k + 1} відкриється. Зіграй ще раз!`;
  $('win-note').textContent = note;
  $('win-save').hidden = G.sinceExport < 5;
  refreshWinButtons();

  SFX.win();
  say(pick(VOICE.winLine));
  celebrate(null, true);
  openModal('modal-win');
}

function refreshWinButtons() {
  $('btn-win-bonus').hidden = G.bonusDone;
  $('btn-win-next').hidden = !(G.bonusDone && G.nextOpen && G.sub < SUBS);
  $('btn-win-again').hidden = !G.bonusDone;
  $('btn-win-map').hidden = !G.bonusDone;
}

function startBonus() {
  closeModal('modal-win');
  Bonus.run(G.level, G.sub, (reward) => {
    if (reward > 0) { G.earned += reward; addStars(reward, null); $('win-stars').textContent = G.earned; }
    G.bonusDone = true;
    refreshWinButtons();
    openModal('modal-win');
    say(pick(VOICE.bonusBack));
  });
}

/* ==========================================================
   ЗБЕРЕЖЕННЯ ПРОГРЕСУ (localStorage)
   ========================================================== */

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    applyState(JSON.parse(raw));
  } catch (e) {
    /* localStorage недоступний або дані пошкоджені — граємо з нуля */
  }
}

/* Заповнює G із збережених даних (з перевіркою кожного поля) */
function applyState(s) {
  try {
    if (!s || typeof s !== 'object') throw new Error('bad');
    if (Number.isFinite(s.sinceExport) && s.sinceExport >= 0) G.sinceExport = Math.floor(s.sinceExport);

    if (Number.isFinite(s.stars) && s.stars >= 0) G.stars = Math.floor(s.stars);

    if (s.prog && typeof s.prog === 'object') {
      for (let n = 1; n <= 4; n++) {
        const src = s.prog[n] || {};
        Object.keys(src).forEach((k) => {
          const kk = Number(k), r = clamp(Math.floor(Number(src[k]) || 0), 0, 3);
          if (kk >= 1 && kk <= SUBS && r > 0) G.prog[n][kk] = r;
        });
      }
    } else if (s.best && typeof s.best === 'object') {
      /* Старий формат: один рейтинг на країну → це підрівень 1 */
      for (let n = 1; n <= 4; n++) {
        const r = clamp(Math.floor(Number(s.best[n]) || 0), 0, 3);
        if (r > 0) G.prog[n][1] = r;
      }
    }

    if (s.seen && typeof s.seen === 'object') {
      for (let n = 1; n <= 4; n++) {
        if (Array.isArray(s.seen[n])) G.seen[n] = s.seen[n].filter((x) => typeof x === 'string').slice(-SEEN_CAP);
      }
    }
    if (Array.isArray(s.jokesSeen)) G.jokesSeen = s.jokesSeen.filter((i) => Number.isInteger(i) && i >= 0 && i < JOKES.length);
    if (Array.isArray(s.owned)) G.owned = s.owned.filter((k) => ALL_ITEMS.includes(k));
    if (Array.isArray(s.worn)) {
      const used = {};
      G.worn = s.worn.filter((k) => {
        if (!G.owned.includes(k)) return false;
        const sl = ITEM_BY_ID[k].slot;
        if (used[sl]) return false;
        used[sl] = true;
        return true;
      });
    }
    if (typeof s.soundOn === 'boolean') G.soundOn = s.soundOn;
  } catch (e) {
    /* localStorage недоступний або дані пошкоджені — граємо з нуля */
  }
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: 2,
      stars: G.stars,
      prog: G.prog,
      seen: G.seen,
      jokesSeen: G.jokesSeen,
      owned: G.owned,
      worn: G.worn,
      soundOn: G.soundOn,
      sinceExport: G.sinceExport
    }));
  } catch (e) {
    /* приватний режим тощо — просто не зберігаємо */
  }
}

/* ==========================================================
   КОНФЕТТІ ТА ЗІРОЧКИ
   ========================================================== */
const CONFETTI_COLORS = ['#ff7043', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ec407a'];
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function celebrate(fromEl, big) {
  const m = $('mascot-btn');
  m.classList.remove('cheer');
  void m.offsetWidth;
  m.classList.add('cheer');
  setTimeout(() => m.classList.remove('cheer'), 800);

  if (reduceMotion()) return;
  const layer = $('confetti-layer');
  const count = big ? 110 : 36;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'confetti-piece';
    p.style.left = rnd(0, 100) + 'vw';
    p.style.setProperty('--c', pick(CONFETTI_COLORS));
    p.style.setProperty('--x', rnd(-120, 120) + 'px');
    p.style.setProperty('--r', rnd(300, 900) + 'deg');
    p.style.setProperty('--d', (1.3 + Math.random() * 1.2).toFixed(2) + 's');
    p.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
    layer.appendChild(p);
    setTimeout(() => p.remove(), 3000);
  }
}

function flyStar(fromEl, n) {
  if (reduceMotion()) return;
  const layer = $('confetti-layer');
  const target = $('stars-badge').getBoundingClientRect();
  let sx = window.innerWidth / 2, sy = window.innerHeight / 2;
  if (fromEl) {
    const r = fromEl.getBoundingClientRect();
    sx = r.left + r.width / 2;
    sy = r.top + r.height / 2;
  }
  const tx = target.left + target.width / 2;
  const ty = target.top + target.height / 2;
  const count = clamp(n || 1, 1, 3);
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'star-fly';
    s.textContent = '⭐';
    s.style.left = (sx - 20 + i * 24) + 'px';
    s.style.top = (sy - 20) + 'px';
    s.style.setProperty('--tx', (tx - sx) + 'px');
    s.style.setProperty('--ty', (ty - sy) + 'px');
    s.style.animationDelay = (i * 0.12) + 's';
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1200 + i * 120);
  }
}

/* ==========================================================
   МАГАЗИН АКСЕСУАРІВ
   ========================================================== */
function slotOf(item) {
  return ITEM_BY_ID[item].slot;
}

function applyWorn() {
  ALL_ITEMS.forEach((k) => {
    const on = G.worn.includes(k);
    document.body.classList.toggle('has-' + k, on);
    /* Клас ставимо прямо на SVG-групу: селектори з body не працюють усередині <use> */
    document.querySelectorAll('.acc-' + k).forEach((g) => g.classList.toggle('on', on));
  });
}

/* Один аксесуар на слот; слоти різних країн не перетинаються */
function wear(item) {
  const slot = slotOf(item);
  G.worn = G.worn.filter((k) => slotOf(k) !== slot);
  G.worn.push(item);
}

const itemUnlocked = (it) => levelStars(it.level) >= it.need;

function buildShop() {
  const grid = $('shop-grid');
  grid.innerHTML = '';
  [1, 2, 3, 4].forEach((lv) => {
    const head = document.createElement('h3');
    head.className = 'shop-sec';
    head.id = 'shop-sec-' + lv;
    grid.appendChild(head);
    ITEMS.filter((it) => it.level === lv)
      .sort((x, y) => x.need - y.need || x.price - y.price)
      .forEach((it) => {
        const card = document.createElement('article');
        card.className = 'shop-item';
        card.dataset.item = it.id;
        card.dataset.price = it.price;
        card.innerHTML = `<div class="shop-icon">${it.icon}</div><div class="shop-name">${it.name}</div>` +
          `<div class="shop-need"></div><button class="buy-btn" type="button"></button>`;
        card.querySelector('.buy-btn').addEventListener('click', () => onShopClick(card));
        grid.appendChild(card);
      });
  });
}

function renderShop() {
  $('shop-stars').textContent = G.stars;
  [1, 2, 3, 4].forEach((lv) => {
    $('shop-sec-' + lv).textContent = `${SHOP_LEVELS[lv].title} · ⭐ ${levelStars(lv)} / ${SUBS * 3}`;
  });
  document.querySelectorAll('.shop-item').forEach((card) => {
    const it = ITEM_BY_ID[card.dataset.item];
    const btn = card.querySelector('.buy-btn');
    const owned = G.owned.includes(it.id);
    const worn = G.worn.includes(it.id);
    const open = itemUnlocked(it);

    card.classList.toggle('owned', owned);
    card.classList.toggle('equipped', worn);
    card.classList.toggle('sealed', !owned && !open);
    btn.classList.remove('locked', 'wear', 'sealed');
    card.querySelector('.shop-need').textContent =
      !owned && !open ? `Відкриється: ⭐ ${it.need} у цій країні` : '';

    if (!owned) {
      if (!open) {
        btn.textContent = '🔒 ' + it.price + ' ⭐';
        btn.classList.add('sealed');
      } else {
        btn.textContent = '⭐ ' + it.price;
        if (G.stars < it.price) btn.classList.add('locked');
      }
    } else if (worn) {
      btn.textContent = 'Зняти';
    } else {
      btn.textContent = 'Одягнути';
      btn.classList.add('wear');
    }
  });
}

function onShopClick(card) {
  const it = ITEM_BY_ID[card.dataset.item];
  const item = it.id;
  const btn = card.querySelector('.buy-btn');

  if (!G.owned.includes(item)) {
    if (!itemUnlocked(it)) {
      say(VOICE.shopLocked(it.need - levelStars(it.level), SHOP_LEVELS[it.level].place));
      SFX.soft();
      btn.classList.remove('hint'); void btn.offsetWidth; btn.classList.add('hint');
      return;
    }
    if (G.stars < it.price) {
      say(VOICE.shopPoor(it.price - G.stars));
      SFX.soft();
      btn.classList.remove('hint');
      void btn.offsetWidth;
      btn.classList.add('hint');
      return;
    }
    G.stars -= it.price;
    G.owned.push(item);
    wear(item);
    SFX.buy();
    say(it.line);
    celebrate(btn, true);
  } else if (G.worn.includes(item)) {
    G.worn = G.worn.filter((k) => k !== item);
    SFX.click();
    say(pick(VOICE.unwear));
  } else {
    wear(item);
    SFX.click();
    say(it.line);
  }

  applyWorn();
  updateStarsUI(false);
  renderShop();
  saveState();
}

function initShop() {
  buildShop();
  applyWorn();
  $('btn-shop').addEventListener('click', () => {
    SFX.click();
    renderShop();
    openModal('modal-shop');
    say(pick(VOICE.shopIn));
  });
}

/* ==========================================================
   ПОДІЇ ТА ЗАПУСК
   ========================================================== */
function bindEvents() {
  document.querySelectorAll('.location').forEach((card) => {
    card.addEventListener('click', () => {
      SFX.click();
      openSubs(Number(card.dataset.level));
    });
  });

  $('btn-subs-back').addEventListener('click', () => {
    SFX.click();
    showScreen('map');
    say(pick(VOICE.mapBack));
  });

  $('btn-back').addEventListener('click', () => {
    SFX.click();
    renderSubs();
    showScreen('subs');
    say(pick(VOICE.subsBack));
  });

  $('btn-win-bonus').addEventListener('click', () => { SFX.click(); startBonus(); });

  $('btn-win-next').addEventListener('click', () => {
    SFX.click();
    closeModal('modal-win');
    startSub(G.level, G.sub + 1);
  });

  $('btn-win-map').addEventListener('click', () => {
    SFX.click();
    closeModal('modal-win');
    renderSubs();
    showScreen('subs');
    say(pick(VOICE.subsBack));
  });

  $('btn-win-again').addEventListener('click', () => {
    SFX.click();
    closeModal('modal-win');
    startSub(G.level, G.sub);
  });

  $('bonus-next').addEventListener('click', () => { SFX.click(); Bonus.close(false); });
  $('bonus-skip').addEventListener('click', () => { SFX.click(); Bonus.close(true); });
  $('bonus-more').addEventListener('click', () => Bonus.onMore());

  document.querySelectorAll('.modal').forEach((m) => {
    m.addEventListener('click', (e) => {
      if (e.target === m && m.id === 'modal-shop') closeModal(m.id);
    });
    m.querySelectorAll('[data-close]').forEach((b) => {
      b.addEventListener('click', () => closeModal(m.id));
    });
  });

  $('btn-sound').addEventListener('click', () => {
    G.soundOn = !G.soundOn;
    $('btn-sound').setAttribute('aria-pressed', String(G.soundOn));
    $('btn-sound').textContent = G.soundOn ? '🔊' : '🔇';
    if (G.soundOn) SFX.click();
    saveState();
  });

  let taps = 0;
  $('mascot-btn').addEventListener('click', () => {
    SFX.click();
    taps++;
    if (taps % 7 === 0) say(pick(VOICE.owlTapMany));
    else if ($('screen-game').classList.contains('active') && taps % 2 === 0) say(pick(VOICE.levelTips[G.level]));
    else say(pick(VOICE.owlTap));
    celebrate(null, false);
  });
  $('btn-hint').addEventListener('click', askHint);
}

/* ==========================================================
   ЗБЕРЕЖЕННЯ ПРОГРЕСУ У ФАЙЛ
   ========================================================== */
function exportProgress() {
  const data = JSON.stringify({
    v: 2, app: 'math-owl', stars: G.stars, prog: G.prog, seen: G.seen, jokesSeen: G.jokesSeen,
    owned: G.owned, worn: G.worn, soundOn: G.soundOn
  });
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const name = `sova-progress-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  G.sinceExport = 0;
  saveState();
  $('win-save').hidden = true;
  $('progress-msg').classList.remove('bad');
  $('progress-msg').textContent = `✅ Збережено у файл «${name}». Покладіть його в надійне місце.`;
  say('Збережено! Тепер усе надійно, як у скрині.');
}

function importProgress(file) {
  const msg = $('progress-msg');
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const s = JSON.parse(String(r.result));
      if (!s || s.v !== 2 || !s.prog || !Array.isArray(s.owned)) throw new Error('format');
      /* спершу скидаємо, потім заповнюємо перевіреними даними */
      G.stars = 0; G.prog = { 1: {}, 2: {}, 3: {}, 4: {} }; G.seen = { 1: [], 2: [], 3: [], 4: [] };
      G.jokesSeen = []; G.owned = []; G.worn = []; G.sinceExport = 0;
      applyState(s);
      saveState();
      applyWorn(); updateStarsUI(false); updateLocationStars(); renderShop();
      msg.classList.remove('bad');
      msg.textContent = '✅ Прогрес завантажено!';
      say('О, усе на місці! Навіть зірочки не розбіглися.');
    } catch (e) {
      msg.classList.add('bad'); msg.textContent = '⚠️ Це не схоже на файл прогресу з цієї гри.';
    }
  };
  r.onerror = () => { msg.classList.add('bad'); msg.textContent = '⚠️ Не вдалося прочитати файл.'; };
  r.readAsText(file);
}

function initProgressUI() {
  const open = () => { SFX.click(); $('progress-msg').textContent = ''; $('progress-msg').classList.remove('bad'); openModal('modal-progress'); };
  $('btn-progress').addEventListener('click', open);
  $('btn-win-save').addEventListener('click', () => { open(); });
  $('btn-export').addEventListener('click', () => { SFX.click(); exportProgress(); });
  $('btn-import').addEventListener('click', () => { SFX.click(); $('file-import').click(); });
  $('file-import').addEventListener('change', (e) => { importProgress(e.target.files[0]); e.target.value = ''; });
}

function init() {
  loadState();
  say(pick(VOICE.hello));
  bindEvents();
  initShop();
  initProgressUI();
  updateStarsUI(false);
  updateLocationStars();
  $('btn-sound').setAttribute('aria-pressed', String(G.soundOn));
  $('btn-sound').textContent = G.soundOn ? '🔊' : '🔇';
}

init();
