// Shamir secret sharing, drawn. The secret is where a polynomial of degree
// k-1 crosses x = 0, and share i is the point at x = i.
//
// Two views of the same idea:
//   real  - smooth curves over the real numbers, for intuition
//   field - the same sharing modulo a small prime, which is what an
//           implementation computes

import { miniSvg, seededRandom } from './minis.js';

const PRIME = 97;
const SVG_NS = 'http://www.w3.org/2000/svg';
const WIDTH = 800;
const HEIGHT = 470;
const MARGIN = { left: 56, right: 22, top: 22, bottom: 44 };
const FAN_SIZE = 19;

const state = { k: 4, n: 6, secret: 42, seed: 7, held: [1, 3, 5], mode: 'real', show: true };

const byId = (id) => document.getElementById(id);

function svgElement(name, attributes, text) {
  const element = document.createElementNS(SVG_NS, name);
  for (const key in attributes) element.setAttribute(key, attributes[key]);
  if (text != null) element.textContent = text;
  return element;
}

// --- Real numbers -----------------------------------------------------------

// The curve is fixed by the secret at x = 0 and k-1 random heights spread over
// the shares. Choosing heights rather than coefficients keeps it on the page.
function realCurvePoints() {
  const random = seededRandom(state.seed * 1000 + state.k * 17 + state.n);
  const points = [[0, state.secret]];
  for (let j = 1; j < state.k; j++) {
    points.push([(state.n * j) / (state.k - 1), 12 + random() * 76]);
  }
  return points;
}

function interpolate(points, x) {
  return points.reduce((sum, [xi, yi], i) => {
    const weight = points.reduce((w, [xj], j) => (j === i ? w : (w * (x - xj)) / (xi - xj)), 1);
    return sum + yi * weight;
  }, 0);
}

// Every curve through the held shares is the real curve plus a multiple of a
// polynomial that is zero at each held share. Each fan curve is one such
// multiple, scaled to land on its own secret at x = 0. Shares that are still
// missing leave spare degrees, filled here with roots outside the chart.
function fanCurves(real, low, high) {
  const { k, n, held, seed, secret } = state;
  const random = seededRandom(seed * 77 + held.length * 13 + k);
  const spareDegrees = k - 1 - held.length;
  const zeroAtHeld = (x) => held.reduce((product, xi) => product * (x - xi), 1);

  return Array.from({ length: FAN_SIZE }, (_, t) => {
    const target = low + ((high - low) * (t + 0.5)) / FAN_SIZE;
    const roots = Array.from({ length: spareDegrees }, () =>
      random() < 0.5 ? -n * (0.6 + random() * 2) : n * (1.4 + random() * 2));
    const scale = (target - secret) / zeroAtHeld(0);
    const curve = (x) =>
      real(x) + scale * zeroAtHeld(x) * roots.reduce((product, root) => product * (1 - x / root), 1);
    return { target, curve };
  });
}

// --- Modulo a prime ---------------------------------------------------------

const mod = (value) => ((value % PRIME) + PRIME) % PRIME;

function fieldCoefficients() {
  const random = seededRandom(state.seed * 2000 + state.k * 31);
  const coefficients = [state.secret % PRIME];
  for (let j = 1; j < state.k; j++) coefficients.push(1 + Math.floor(random() * (PRIME - 1)));
  return coefficients;
}

const fieldValue = (coefficients, x) =>
  coefficients.reduceRight((value, coefficient) => mod(value * x + coefficient), 0);

function modPower(base, exponent) {
  let result = 1;
  for (let b = mod(base), e = exponent; e > 0; e >>= 1, b = mod(b * b)) {
    if (e & 1) result = mod(result * b);
  }
  return result;
}

// Lagrange interpolation at x = 0. Division is multiplication by the inverse,
// and the inverse of d is d^(p-2) (Fermat).
function fieldSecret(points) {
  return points.reduce((sum, [xi, yi], i) => {
    let numerator = 1;
    let denominator = 1;
    points.forEach(([xj], j) => {
      if (j === i) return;
      numerator = mod(numerator * -xj);
      denominator = mod(denominator * (xi - xj));
    });
    return mod(sum + yi * numerator * modPower(denominator, PRIME - 2));
  }, 0);
}

// --- Drawing ----------------------------------------------------------------

function tickStep(span) {
  const rough = span / 5;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / magnitude;
  return (fraction < 1.5 ? 1 : fraction < 3.5 ? 2 : fraction < 7.5 ? 5 : 10) * magnitude;
}

function curvePath(curve, xMax, toX, toY, low, high) {
  const span = high - low;
  const steps = 240;
  let path = '';
  for (let i = 0; i <= steps; i++) {
    const x = (xMax * i) / steps;
    // Far outside the chart is clipped anyway; clamping keeps the numbers sane.
    const y = Math.max(low - span * 3, Math.min(high + span * 3, curve(x)));
    path += `${i === 0 ? 'M' : 'L'}${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`;
  }
  return path;
}

function square(className, cx, cy, size) {
  return svgElement('rect', { class: className, x: cx - size / 2, y: cy - size / 2, width: size, height: size });
}

const ownerSeed = (index) => state.seed * 131 + index * 7919;

function shareSquare(index, cx, cy, size) {
  const marker = square('share' + (state.held.includes(index) ? ' held' : ''), cx, cy, size);
  marker.addEventListener('click', () => toggleShare(index));
  return marker;
}

// The owner stands on their own point of the curve, two screen pixels per
// sprite pixel.
function shareMini(index, cx, cy) {
  const mini = miniSvg(ownerSeed(index));
  const width = 26;
  const height = 30;
  mini.setAttribute('x', cx - width / 2);
  mini.setAttribute('y', cy - height / 2);
  mini.setAttribute('width', width);
  mini.setAttribute('height', height);
  const marker = svgElement('g', { class: 'share-mini' + (state.held.includes(index) ? ' held' : '') });
  marker.append(mini);
  marker.addEventListener('click', () => toggleShare(index));
  return marker;
}

function drawReal(svg) {
  const { k, n, held, secret } = state;
  const points = realCurvePoints();
  const real = (x) => interpolate(points, x);

  let low = 0;
  let high = 100;
  for (let i = 0; i <= 200; i++) {
    const y = real((n * i) / 200);
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  const padding = (high - low) * 0.12;
  low -= padding;
  high += padding;

  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const toX = (x) => MARGIN.left + (x / n) * plotWidth;
  const toY = (y) => HEIGHT - MARGIN.bottom - ((y - low) / (high - low)) * plotHeight;

  const step = tickStep(high - low);
  for (let y = Math.ceil(low / step) * step; y <= high; y += step) {
    svg.append(svgElement('line', { class: 'gridline', x1: MARGIN.left, x2: WIDTH - MARGIN.right, y1: toY(y), y2: toY(y) }));
    svg.append(svgElement('text', { class: 'tick', x: MARGIN.left - 10, y: toY(y) + 4, 'text-anchor': 'end' }, Math.round(y)));
  }
  for (let x = 0; x <= n; x++) {
    svg.append(svgElement('line', { class: x === 0 ? 'axis' : 'gridline', x1: toX(x), x2: toX(x), y1: MARGIN.top, y2: HEIGHT - MARGIN.bottom }));
    svg.append(svgElement('text', { class: 'tick', x: toX(x), y: HEIGHT - MARGIN.bottom + 18, 'text-anchor': 'middle' }, x === 0 ? 'x=0' : x));
  }
  svg.append(svgElement('text', { class: 'tick', x: MARGIN.left + plotWidth / 2, y: HEIGHT - 6, 'text-anchor': 'middle' }, 'share number'));

  const clip = svgElement('clipPath', { id: 'plot' });
  clip.append(svgElement('rect', { x: MARGIN.left, y: MARGIN.top, width: plotWidth, height: plotHeight }));
  const curves = svgElement('g', { 'clip-path': 'url(#plot)' });
  svg.append(clip, curves);

  const known = held.length >= k;
  if (!known) {
    for (const { target, curve } of fanCurves(real, low, high)) {
      curves.append(svgElement('path', { class: 'fan-curve', d: curvePath(curve, n, toX, toY, low, high) }));
      svg.append(square('fan-dot', toX(0), toY(target), 5));
    }
    svg.append(svgElement('text', { class: 'label fan', x: toX(0) + 12, y: MARGIN.top + 12 }, 'every dot is a secret that still fits'));
  }
  if (known || state.show) {
    curves.append(svgElement('path', { class: 'real-curve' + (known ? '' : ' unknown'), d: curvePath(real, n, toX, toY, low, high) }));
    svg.append(square('secret' + (known ? '' : ' unknown'), toX(0), toY(secret), 14));
    svg.append(svgElement('text', { class: 'label', x: toX(0) + 14, y: toY(secret) - 12 }, known ? `secret = ${secret}` : 'real secret'));
  }
  for (let i = 1; i <= n; i++) svg.append(shareMini(i, toX(i), toY(real(i))));

  return known ? interpolate(held.slice(0, k).map((i) => [i, real(i)]), 0).toFixed(3) : null;
}

function drawField(svg) {
  const { k, n, held } = state;
  const coefficients = fieldCoefficients();
  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const toX = (x) => MARGIN.left + (x / (PRIME - 1)) * plotWidth;
  const toY = (y) => HEIGHT - MARGIN.bottom - (y / (PRIME - 1)) * plotHeight;

  for (let value = 0; value < PRIME; value += 16) {
    svg.append(svgElement('line', { class: 'gridline', x1: MARGIN.left, x2: WIDTH - MARGIN.right, y1: toY(value), y2: toY(value) }));
    svg.append(svgElement('text', { class: 'tick', x: MARGIN.left - 10, y: toY(value) + 4, 'text-anchor': 'end' }, value));
    svg.append(svgElement('text', { class: 'tick', x: toX(value), y: HEIGHT - MARGIN.bottom + 18, 'text-anchor': 'middle' }, value === 0 ? 'x=0' : value));
  }
  svg.append(svgElement('text', { class: 'tick', x: MARGIN.left + plotWidth / 2, y: HEIGHT - 6, 'text-anchor': 'middle' }, 'x, for all 97 values of the field'));

  const known = held.length >= k;
  const secret = coefficients[0];
  if (!known) {
    svg.append(svgElement('rect', { class: 'band', x: toX(0) - 8, y: MARGIN.top, width: 16, height: plotHeight }));
    svg.append(svgElement('text', { class: 'label fan', x: toX(0) + 16, y: MARGIN.top + 12 }, 'all 97 secrets fit equally well'));
  }
  if (known || state.show) {
    for (let x = n + 1; x < PRIME; x++) svg.append(square('field-dot', toX(x), toY(fieldValue(coefficients, x)), 4));
    svg.append(square('secret' + (known ? '' : ' unknown'), toX(0), toY(secret), 12));
    svg.append(svgElement('text', { class: 'label', x: toX(0) + 16, y: toY(secret) + (secret > 85 ? 30 : -12) }, known ? `secret = ${secret}` : 'real secret'));
  }
  // Neighbouring shares sit closer together here than a mini is wide.
  for (let i = 1; i <= n; i++) svg.append(shareSquare(i, toX(i), toY(fieldValue(coefficients, i)), 10));

  return known ? String(fieldSecret(held.slice(0, k).map((i) => [i, fieldValue(coefficients, i)]))) : null;
}

// --- Page -------------------------------------------------------------------

function toggleShare(index) {
  state.held = state.held.includes(index)
    ? state.held.filter((i) => i !== index)
    : [...state.held, index].sort((a, b) => a - b);
  render();
}

function ownerButton(index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'owner';
  button.setAttribute('aria-pressed', state.held.includes(index));
  button.append(miniSvg(ownerSeed(index)), `Share ${index}`);
  button.addEventListener('click', () => toggleShare(index));
  return button;
}

function statusHtml() {
  const { k, held, mode } = state;
  const have = held.length;
  const degree = k - 1;
  if (have >= k) {
    const extra = have > k ? ` The extra shares add nothing. Any ${k} of them give the same curve.` : '';
    return `<strong>${have} of ${k} shares: one curve is left.</strong> ${k} points fix a degree ${degree} curve completely, and it crosses x = 0 at the secret.${extra}`;
  }
  if (mode === 'real') {
    return `<strong>${have} of ${k} shares: the secret is still open.</strong> A degree ${degree} curve has ${k} numbers to fix, and the collected shares fix ${have} of them. Each red curve passes through every collected share and lands on a different secret.`;
  }
  const spareDegrees = k - 1 - have;
  const fitting = spareDegrees === 0 ? 'one curve fits' : `97${spareDegrees > 1 ? `<sup>${spareDegrees}</sup>` : ''} curves fit`;
  return `<strong>${have} of ${k} shares: the secret is still open.</strong> For each of the 97 possible secrets, exactly ${fitting} the collected shares. No secret is more likely than another.`;
}

function render() {
  if (state.n < state.k) state.n = state.k;
  state.held = state.held.filter((i) => i <= state.n);
  const { k, n, secret, held, mode } = state;

  byId('k').value = k;
  byId('n').value = n;
  byId('secret').value = secret;
  byId('kOut').textContent = k;
  byId('nOut').textContent = n;
  byId('secretOut').textContent = secret;
  byId('modeReal').checked = mode === 'real';
  byId('modeField').checked = mode === 'field';
  byId('show').checked = state.show;
  byId('degreeHint').textContent = `The curve has degree ${k - 1}, so it takes ${k} points to fix it.`;
  byId('modeHint').textContent = mode === 'real'
    ? 'Smooth curves, good for intuition.'
    : 'What an implementation computes. The curve becomes a scatter of points.';

  const chart = byId('chart');
  chart.replaceChildren();
  const rebuilt = mode === 'real' ? drawReal(chart) : drawField(chart);

  byId('owners').replaceChildren(...Array.from({ length: n }, (_, i) => ownerButton(i + 1)));
  byId('status').innerHTML = statusHtml();

  const facts = [['collected', held.length], ['needed', k], ['owners', n], ['secret rebuilt', rebuilt ?? 'not possible yet']];
  byId('readout').replaceChildren(...facts.map(([term, value]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = term;
    dd.textContent = value;
    row.append(dt, dd);
    return row;
  }));

  byId('note').textContent = mode === 'real'
    ? 'On real numbers some red curves look wilder than others, so someone could guess that the calm ones are more likely. Implementations compute modulo a prime to remove that hint. Switch to Modulo 97 to see what that looks like.'
    : 'Here the same polynomial is computed modulo 97. The points no longer trace a visible shape, and that is the point: the collected shares say nothing about where the curve sits at x = 0 until there are k of them.';
}

byId('k').addEventListener('input', (event) => { state.k = Number(event.target.value); render(); });
byId('n').addEventListener('input', (event) => {
  state.n = Number(event.target.value);
  state.k = Math.min(state.k, state.n);
  render();
});
byId('secret').addEventListener('input', (event) => { state.secret = Number(event.target.value); render(); });
byId('majority').addEventListener('click', () => { state.k = Math.max(2, Math.floor(state.n / 2) + 1); render(); });
byId('reseed').addEventListener('click', () => { state.seed = (state.seed * 31 + 11) % 100003; render(); });
byId('collectAll').addEventListener('click', () => { state.held = Array.from({ length: state.n }, (_, i) => i + 1); render(); });
byId('clear').addEventListener('click', () => { state.held = []; render(); });
byId('modeReal').addEventListener('change', () => { state.mode = 'real'; render(); });
byId('modeField').addEventListener('change', () => { state.mode = 'field'; render(); });
byId('show').addEventListener('change', (event) => { state.show = event.target.checked; render(); });

render();
