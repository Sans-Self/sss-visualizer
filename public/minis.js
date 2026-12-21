// The share owners: the mini from the Sans Self logo, with the coat and the
// hair recoloured from a seed, so the same seed always gives the same crowd.
// Colours are steps of the Sans Self palette.

const SVG_NS = 'http://www.w3.org/2000/svg';

// The sprite, 13 by 15 pixels, one path per colour. `role` names the parts
// that take a generated colour; the rest keep the colour they were drawn in.
const SPRITE = [
  { fill: '#2a2630', d: 'M3 0h7v1h-7zM2 1h1v1h-1zM10 1h1v1h-1zM2 2h1v1h-1zM10 2h1v1h-1zM1 3h1v1h-1zM11 3h1v1h-1zM1 4h1v1h-1zM11 4h1v1h-1zM0 5h1v1h-1zM12 5h1v1h-1zM0 6h1v1h-1zM5 6h1v1h-1zM7 6h1v1h-1zM12 6h1v1h-1zM0 7h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM8 7h1v1h-1zM12 7h1v1h-1zM0 8h1v1h-1zM12 8h1v1h-1zM1 9h2v1h-2zM10 9h2v1h-2zM2 10h1v1h-1zM10 10h1v1h-1zM2 11h1v1h-1zM10 11h1v1h-1zM2 12h1v1h-1zM6 12h1v1h-1zM10 12h1v1h-1zM3 13h1v1h-1zM6 13h1v1h-1zM9 13h1v1h-1zM4 14h2v1h-2zM7 14h2v1h-2z' },
  { role: 'hair', d: 'M3 1h1v1h-1zM5 1h5v1h-5zM3 2h2v1h-2zM6 2h2v1h-2zM9 2h1v1h-1zM2 3h3v1h-3zM8 3h3v1h-3zM2 4h2v1h-2zM9 4h1v1h-1zM1 5h1v1h-1zM3 5h1v1h-1zM9 5h3v1h-3zM1 6h1v1h-1zM3 6h1v1h-1zM9 6h3v1h-3zM1 7h2v1h-2zM10 7h2v1h-2zM1 8h2v1h-2zM10 8h2v1h-2z' },
  { role: 'hairLight', d: 'M4 1h1v1h-1zM5 2h1v1h-1zM8 2h1v1h-1zM10 4h1v1h-1zM2 5h1v1h-1zM2 6h1v1h-1z' },
  { fill: '#ebd8b8', d: 'M5 3h3v1h-3zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM4 5h5v1h-5zM3 10h1v1h-1zM9 10h1v1h-1z' },
  { fill: '#323555', d: 'M5 4h1v1h-1zM7 4h1v1h-1z' },
  { fill: '#f6f4ef', d: 'M4 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1zM7 7h1v1h-1zM9 7h1v1h-1z' },
  { role: 'coat', d: 'M3 8h7v1h-7zM3 9h1v1h-1zM5 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM5 10h3v1h-3z' },
  { role: 'coatShade', d: 'M4 9h1v1h-1zM8 9h1v1h-1zM4 10h1v1h-1zM8 10h1v1h-1z' },
  { role: 'coatDark', d: 'M6 9h1v1h-1z' },
  { fill: '#4e5893', d: 'M3 11h7v1h-7zM3 12h3v1h-3zM7 12h3v1h-3z' },
  { fill: '#7a8896', d: 'M4 13h2v1h-2zM7 13h2v1h-2z' },
];

// Coats as [light, shade, dark]. No green coat: that one is taken.
const COATS = [
  ['#f09874', '#c96550', '#8f4341'],
  ['#f2cc6d', '#c7a026', '#9d7120'],
  ['#67bde6', '#388fc3', '#33608e'],
  ['#eb9792', '#c16870', '#874658'],
  ['#c99edf', '#9673bd', '#665189'],
  ['#9fabf5', '#6783cf', '#4e5893'],
  ['#b2b49a', '#848a6f', '#5d5f4b'],
  ['#d1a977', '#ac7b48', '#7e5235'],
];

// Hair as [dark, light].
const HAIR = [
  ['#4c3025', '#7e5235'],
  ['#7e5235', '#ac7b48'],
  ['#9d7120', '#c7a026'],
  ['#8f4341', '#c96550'],
  ['#33393e', '#555f69'],
  ['#7a8896', '#a5b3c0'],
  ['#665189', '#9673bd'],
  ['#874658', '#c16870'],
  ['#33608e', '#388fc3'],
];

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function miniSvg(seed) {
  const random = seededRandom(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const [coat, coatShade, coatDark] = pick(COATS);
  const [hair, hairLight] = pick(HAIR);
  const colours = { coat, coatShade, coatDark, hair, hairLight };

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 13 15');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  for (const { fill, role, d } of SPRITE) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('fill', fill ?? colours[role]);
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}
