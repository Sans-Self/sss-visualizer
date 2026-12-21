// Small pixel people for the share owners, generated from a seed so the same
// seed always gives the same crowd. Colours are steps of the Sans Self palette.

const INK = '#2a2630';

const SKIN = ['#ffcfb5', '#ebd8b8', '#d1a977', '#ac7b48', '#7e5235', '#ffcdc3'];
const HAIR = ['#4c3025', '#7e5235', '#c7a026', '#8f4341', '#a5b3c0', '#9673bd', '#33393e', '#c16870', '#388fc3'];
const LEGS = ['#33393e', '#273854', '#4c3025', '#393351'];

// Coats as [light, shadow]. No green coat: that one is taken.
const COATS = [
  ['#c96550', '#8f4341'],
  ['#c7a026', '#9d7120'],
  ['#388fc3', '#33608e'],
  ['#c16870', '#874658'],
  ['#9673bd', '#665189'],
  ['#6783cf', '#4e5893'],
  ['#848a6f', '#5d5f4b'],
  ['#ac7b48', '#7e5235'],
];

const HAIRSTYLES = ['short', 'long', 'bun', 'beanie', 'cropped'];

const WIDTH = 13;
const HEIGHT = 18;

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function miniPixels(seed) {
  const random = seededRandom(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];

  const skin = pick(SKIN);
  const hair = pick(HAIR);
  const [coat, coatShadow] = pick(COATS);
  const [hat] = pick(COATS);
  const legs = pick(LEGS);
  const style = pick(HAIRSTYLES);

  const pixels = new Map();
  const paint = (x0, x1, y0, y1, colour) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) pixels.set(x + ',' + y, colour);
    }
  };

  paint(3, 9, 3, 9, skin);
  paint(3, 9, 10, 14, coat);
  paint(9, 9, 10, 14, coatShadow);
  paint(2, 2, 11, 13, coat);
  paint(10, 10, 11, 13, coatShadow);
  paint(4, 5, 15, 16, legs);
  paint(7, 8, 15, 16, legs);

  if (style === 'cropped') {
    paint(3, 9, 3, 3, hair);
  } else if (style === 'beanie') {
    paint(3, 9, 3, 5, hat);
    paint(6, 6, 2, 2, hat);
  } else {
    paint(3, 9, 3, 4, hair);
    paint(3, 3, 5, 5, hair);
    paint(9, 9, 5, 5, hair);
    if (style === 'long') {
      paint(2, 2, 4, 9, hair);
      paint(10, 10, 4, 9, hair);
    }
    if (style === 'bun') paint(5, 7, 1, 2, hair);
  }

  paint(5, 5, 7, 7, INK);
  paint(7, 7, 7, 7, INK);

  return pixels;
}

// Every empty pixel that touches a painted one becomes outline.
function withOutline(pixels) {
  const outlined = new Map(pixels);
  for (const key of pixels.keys()) {
    const [x, y] = key.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const neighbour = (x + dx) + ',' + (y + dy);
      if (!pixels.has(neighbour)) outlined.set(neighbour, INK);
    }
  }
  return outlined;
}

export function miniSvg(seed) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  for (const [key, colour] of withOutline(miniPixels(seed))) {
    const [x, y] = key.split(',');
    const pixel = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    pixel.setAttribute('x', x);
    pixel.setAttribute('y', y);
    pixel.setAttribute('width', 1);
    pixel.setAttribute('height', 1);
    pixel.setAttribute('fill', colour);
    svg.append(pixel);
  }
  return svg;
}
