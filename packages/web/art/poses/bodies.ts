/**
 * Reusable masters, in playing coordinates. Draw the curved outlines at master size,
 * then reduce each plate separately. Stone grey 169 takes the wrestler's exact swatch,
 * 29 takes the dark ink. The third plate keeps the boots, leather and gold in colour.
 */
type Point = [number, number];
type Side = 'a' | 'b';
type Build = 'heavy' | 'light';
const ink = '#1d1d1d', shade = '#777', deep = '#444', lit = '#a9a9a9', rim = '#e4e4e4';
const navy = '#101c2c', gold = '#dbac6b', stock = '#f4d8ab', leather = '#263348';
const path = (d: string, fill = ink, stroke = 'none', width = 1.6) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const line = (d: string, color = ink, w = 1) => path(d, 'none', color, w);
const group = (transform: string, contents: string) => `<g transform="${transform}">${contents}</g>`;
const at = ([x, y]: Point, drawing: string, sx = 1, sy = 1, turn = 0) =>
  group(`translate(${x} ${y}) rotate(${turn}) scale(${sx} ${sy})`, drawing);
const oval = (x: number, y: number, rx: number, ry: number, fill: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const dots = 'url(#dots)';
export function plate(body: string, width = 360) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 8 / 3}" height="1152"
    viewBox="0 0 ${width} 432" stroke-linecap="round" stroke-linejoin="round">
    <defs><pattern id="dots" width="3" height="3" patternUnits="userSpaceOnUse">
    <circle cx=".8" cy=".8" r=".67" fill="${ink}"/><circle cx="2.3" cy="2.3" r=".67" fill="${ink}"/>
    </pattern></defs>${body}</svg>`);
}

// Join two landmarks with a drawing whose long axis points down the page.
function span(p: Point, q: Point, drawing: string, breadth = 1) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  return at(p, drawing, breadth, Math.hypot(dx, dy) / 60, Math.atan2(-dx, dy) * 180 / Math.PI);
}
const torso = (light: boolean) =>
  path('M-17 -15 L17 -14 Q16 0 23 1 L52 13 Q64 15 68 28 L58 54 Q49 67 46 81 Q40 97 44 116 L37 128 L-41 127 Q-51 110 -48 95 L-51 78 Q-63 72 -63 47 Q-75 14 -43 9 L-22 1Z', lit, ink, 2.5) +
  path('M-16 -9 L15 -10 L17 2 L4 17 L7 9 L-5 5Z', shade) +
  path('M-10 -6 L16 -11 L15 -2 L10 6 L-2 1Z', deep) +
  path('M-57 16 L-43 10 L-22 3 L-29 8 L-45 13Z M22 4 L46 11 L35 11Z', rim) +
  path('M-49 13 L-22 2 L-15 -6 L-18 5 L-26 6 L-21 9 L-38 10Z M-40 17 Q-22 9 1 22 Q-19 16 -24 23Z M17 21 Q35 15 49 22 L43 28 L30 20Z', rim) +
  path('M-53 33 Q-43 50 -19 45 L4 39 Q11 47 16 44 Q47 51 55 27 L55 58 L43 70 L49 54 Q32 60 21 52 L12 48 L8 53 Q-16 61 -32 55 L-40 62 L-27 69 L-37 68 Q-39 81 -27 85 L-41 84 L-36 91 Q-32 104 -20 111 L11 118 L-45 118 L-48 96 L-50 76 Q-62 70 -53 33Z', shade) +
  path('M-52 32 Q-42 53 -17 50 Q-1 48 6 42 L3 50 Q-21 61 -42 50 L-34 58 L-51 53 L-44 62 L-53 59 L-48 75 Q-61 62 -52 32Z M13 43 Q40 56 54 32 L49 47 Q32 60 13 43Z M-48 83 Q-46 105 -26 115 L-42 114Z', deep) +
  path('M-52 34 Q-44 55 -14 52 L-28 54 L-44 50 L-39 54 L-52 49Z M24 51 Q42 54 51 38 L48 47 L41 51Z M-16 5 L3 18 L-3 18Z M19 6 L11 19 L14 11Z M5 25 Q11 31 7 42Z') +
  path('M-50 54 L-24 59 L-41 65 L-29 71 L-42 73 L-30 104 L-44 98Z M18 48 L49 42 L40 54Z', dots) +
  path('M4 58 L-10 68 L-21 67 L-15 63 L-8 64Z M18 55 L32 63 L30 69Z M37 67 L43 57 L43 70 L35 84 L43 80 L39 94 L40 109 L21 117 Q39 99 32 84Z', shade) +
  path('M-19 79 L-11 73 L1 73 L-8 76Z M16 73 L25 75 L28 82Z M18 86 L23 89 L19 93Z M-29 35 L-23 38 L-41 39 L-46 30Z', rim) +
  line('M-39 43 l4 1 3 -1 M39 44 l4 -1 M7 96 q3 -4 5 -1 l-4 3 M-18 108 l11 2', deep, 1.6) +
  (light ? path('M1 55 L5 67 L-12 70 L0 66Z M10 57 L13 65 L26 68 L14 69Z M-17 79 L3 77 L-7 83 L-10 90 L-9 81Z M14 78 L28 85 L17 84Z', shade) : '');

const trunks = path('M-46 -9 Q-4 1 44 -8 L50 19 Q31 18 10 42 L-8 41 Q-25 19 -52 20Z', '#eee', ink, 2.4) +
  path('M-45 -7 L-11 1 L-30 5 L3 7 L-11 11 L6 19 L-28 11 L-18 17 L-37 14 L-8 31 L-5 39 Q-30 14 -50 18Z M45 -5 L30 5 L44 2 L8 16 L36 11 L17 22 L46 13 L47 18 Q21 21 9 40 L2 37 L13 30 L-2 23 L17 27 L6 22Z', '#929292') +
  path('M-47 10 Q-27 9 -11 30 Q-35 15 -50 19Z M2 34 Q20 20 29 21 L10 40 H-5Z', '#4d4d4d') +
  line('M-45 -3 Q0 6 44 -3 M-47 14 Q-28 11 -6 36 M8 37 Q26 16 48 15', '#4b4b4b', 1.2);
const thigh = path('M-19 -6 Q-32 9 -23 31 L-18 48 Q-21 65 -5 70 Q16 70 17 56 L23 24 L21 4 Q9 -16 -19 -6Z', lit, ink, 2.3) +
  path('M-23 3 Q-30 34 -10 44 L-15 43 L-12 51 Q-4 63 11 54 L15 46 L17 59 L5 69 L-11 66 L-16 59 L-16 48 L-24 28Z M14 4 Q22 17 12 32 L20 27 L16 43 Q28 8 14 4Z', shade) +
  path('M-24 20 L-15 37 L-7 42 L-14 41 L-10 52 L-18 42Z M-14 56 Q-9 67 12 58 L5 66 L-6 69Z', deep) +
  path('M-24 14 L-13 38 L-10 55 L-21 35Z M-15 55 L8 61 L-2 66Z', dots) +
  path('M-8 5 Q-18 13 -11 30 L-8 21 L-7 29 L-4 11 L2 6Z M8 20 L6 35 L10 39 L14 27Z M-5 45 L4 43 L8 51 L1 54Z', rim) +
  line('M-19 33 L-14 38 M-9 49 L-7 55 L-3 57 M12 49 L7 54', deep);
const calf = path('M-12 -6 Q-28 19 -12 55 L-10 64 L11 64 Q22 27 13 -6', lit, ink, 2.4) +
  path('M-14 -4 L0 11 L-10 9 Q-16 24 -6 34 L1 23 L-2 57 L-12 54 Q-23 21 -14 -4Z M12 -2 L8 25 L13 22 L15 5Z', shade) +
  path('M-16 6 Q-21 26 -10 48 L-12 16Z', deep) + path('M-4 6 L2 14 L8 9 L4 36Z', rim);
const boot = path('M-17 0 Q0 -4 17 0 L13 23 L15 29 L14 37 L24 46 Q47 50 42 62 Q29 67 5 63 L-16 64 L-19 58 L-14 37Z', navy, navy, 2.6) +
  path('M-16 1 L-9 6 L-13 36 L-17 52 L-10 50 L-11 41 L-4 32 L-8 26 L-1 8 L13 2Z M-5 52 Q10 62 39 55 L25 49 L19 51 L7 44Z', leather) +
  line('M-15 1 Q-2 -2 15 1 L12 27 M-17 59 Q26 64 42 60 M-13 6 L-15 25 M-14 51 L-10 43 M17 47 L25 49 Q39 50 40 55', gold, 1.3) +
  line('M-7 35 Q-2 41 12 42 M-8 38 Q-2 44 12 44 M-11 27 L-4 30 M26 52 L35 54', stock, .9) +
  Array.from({ length: 8 }, (_, i) => at([6 + Math.max(0, i - 5) * 3, 4 + i * 5.5],
    line('M-5 0 L5 5 M5 0 L-5 5', gold, 1.4) + oval(-5, 0, 1, 1, stock) + oval(5, 0, 1, 1, stock))).join('');

const upper = path('M-17 4 C-19 -19 9 -22 17 -6 Q25 6 16 19 C21 33 9 44 11 56 Q11 69 0 69 Q-15 69 -13 50 Q-24 35 -19 21Z', lit, ink, 2.2) +
  path('M-16 2 Q-10 18 1 15 L-6 20 Q-13 33 6 45 L14 34 L8 55 L1 65 L-12 57 L-11 49 Q-23 29 -16 2Z', shade) +
  path('M-17 7 L-12 20 L-6 18 L-16 28 L-16 37 L-19 29Z M-13 33 Q-7 47 5 47 L-7 50 L-4 58 L-12 47Z', deep) +
  path('M-18 13 L-9 25 L-11 35 L3 48 L-8 53 L-16 37Z', dots) +
  path('M-13 -4 Q-4 -17 9 -10 L12 -5 L3 -8 L-5 0Z M11 17 L13 26 L5 36 L2 31 L5 23Z', rim) +
  line('M13 11 L8 17 L1 20 M-7 38 L-1 43 M9 47 L5 53', deep, 1.3);
const forearm = path('M-9 -2 C-21 12 -11 30 -8 55 L-8 62 L8 61 L8 52 Q19 12 9 0', lit, ink, 2.1) +
  path('M-11 2 Q-2 9 9 2 Q-6 15 -4 24 L-7 19 L-3 41 L1 53 L7 51 L-6 60 Q-7 34 -13 21Z', shade) +
  path('M-12 9 Q-13 26 -6 39 L-6 27Z', deep) + path('M4 11 Q13 7 10 21 L5 29 L6 18 L0 33Z', rim) +
  line('M-5 48 L5 46 M-6 51 L-1 50 M-8 9 L-6 12', shade);
const fist = path('M-8 -2 L-12 5 L-13 12 L-9 16 L-4 17 L-1 19 L4 18 L9 16 L11 9 L9 3 L6 -1', lit, ink, 2) +
  path('M-9 1 L-10 8 L-4 10 L-4 5 L0 4 L3 10 L8 6 L10 12 L7 16 L-1 18 L-10 13Z', shade) +
  path('M-10 8 L-7 1 L-3 2 L0 8 L-4 9 L-7 6Z M8 11 L5 14 L1 13 L-2 16 L-5 12 L-5 16 L2 18 L9 14Z', deep) +
  line('M-12 10 L-8 7 L-5 8 L-6 14 M-1 12 L-1 17 M4 12 L5 16 M-8 2 Q-2 2 1 8 L-2 10 L-5 8', ink, 1.25) +
  line('M0 3 L6 6 L7 9 M-6 3 L-4 4', rim, 2);
const openHand = path('M-8 -2 L-10 5 L-9 18 L-7 22 L-4 21 L-1 24 L2 22 L5 22 L8 14 L7 9 Q13 20 13 12 L8 1 L6 -2', lit, ink, 1.8) +
  path('M-8 2 L-2 7 L-3 15 L5 18 L3 22 L-8 19Z', shade) + line('M-5 12 L-4 21 M-1 13 L0 22 M4 13 L3 20 M8 9 L6 6');
function arm(shoulder: Point, elbow: Point, wrist: Point, breadth: number, hand = fist, turn?: number) {
  const angle = Math.atan2(elbow[0] - wrist[0], wrist[1] - elbow[1]) * 180 / Math.PI;
  return span(shoulder, elbow, upper, breadth) + span(elbow, wrist, forearm, breadth)
    + at(wrist, hand, breadth, 1, turn ?? angle);
}

const feet = (x: number, spread: number, light: boolean) => {
  const size = light ? .85 : 1;
  let legs = '', shoes = '';
  for (const side of [1, -1]) {
    const knee: Point = [x + side * (spread - 15), 292];
    const ankle: Point = [x + side * spread, 338];
    legs += span(knee, [ankle[0] + side * 4, 349], calf, side * size)
      + span([x + side * 25 * size, 233], knee, thigh, side * size);
    shoes += at(ankle, boot, side * size, 1, side * -2);
  }
  return { legs, shoes };
};
const lift: [Point, Point][] = [[[273, 185], [291, 156]], [[283, 141], [296, 90]], [[279, 106], [287, 47]]];
const victory = (n: number, light: boolean, moment: boolean) => {
  const x = moment ? 174 : 186, y = (moment ? 112 - n * 3 : 104 - n * 3.5) + (light ? 8 : 0);
  const size = light ? .81 : 1;
  const { legs, shoes } = feet(x, light ? 50 : 54, light);
  const [elbow, wrist] = lift[n]!;
  const near: Point = [x + 56 * size, y + 27];
  const skin = legs + at([x, y], torso(light), size, (222 - y) / 117)
    + arm([x - 57 * size, y + 27], [x - 92 * size, y + 73], [x - 53 * size, y + 94], size, fist, -74)
    + (moment ? arm(near, [x + 71 * size, 198 - n * 4], [x + 68 * size + 15 * n, 254 - 13 * n], size, openHand, 5 - n * 14)
      : arm(near, elbow, wrist, size, fist, -160 - 7 * n));
  return { skin, kit: at([x, 222], trunks, size), trim: shoes, anchor: [x, y, light ? 52 : 55, moment ? 9 - 3 * n : 7 - n * 6] };
};
// The other wrestler has taken a knee. His weight rests on the forward leg.
function kneel(n: number, light: boolean, moment: boolean) {
  const size = light ? .81 : 1;
  const x = (moment ? 211 : 195) + (moment ? -6 : 3) * n, y = (moment ? 195 - n * 6 : 180 + n * 4) + (light ? 6 : 0);
  const skin = span([242, 380], [283, 383], calf, size) + span([224, 313], [241, 379], thigh, size)
    + span([133, 295], [130, 368], calf, size) + span([175, 315], [133, 295], thigh, size)
    + at([x, y], torso(light), -.95 * size, (301 - y) / 117)
    + arm([x - 57 * size, y + 30], [106 + n * 4, 243 + (moment ? 10 : 0)], [141, 283], size, openHand, -23 + n * 5)
    + arm([x + 55 * size, y + 28], [270, y + 89], [266 + n * 2, y + 142], size, openHand, 12);
  return { skin, kit: at([201, 303], trunks, size, .93, 8), trim: at([265, 383], boot, .92 * size, .91, -88)
    + at([130, 339], boot, -size, .98, 4), anchor: [360 + x, y, light ? 51 : 54, moment ? -9 + 4 * n : -3 - n * 3] };
}

const tan = '#cc8759', umber = '#885139', lightFace = '#f1bc82';
const official = path('M-11 -4 L-10 -12 L-17 -21 L-16 -31 L-22 -40 Q-20 -49 -8 -47 C12 -54 28 -39 17 -20 L12 -12 L13 0 L0 13Z', tan, navy, 2) +
  path('M-18 -36 Q-22 -47 -5 -47 Q14 -49 19 -37 L18 -23 L11 -14 L7 -24 L2 -20 L0 -28 L-11 -39Z', leather) +
  path('M-19 -41 Q-11 -49 2 -44 L10 -42 L2 -42 L12 -38 L6 -38 L16 -32 L3 -36 L7 -32 L-7 -37 L-10 -42Z M11 -32 L18 -28 L13 -27 L16 -25 L12 -21Z', '#b9aa92') +
  path('M-15 -38 L-4 -35 L1 -27 L6 -25 Q12 -32 12 -24 L8 -17 L4 -16 L1 -10 L-11 0 L-19 -1 L-21 -9 L-19 -16 L-25 -18 L-19 -28Z', lightFace, navy, 1.6) +
  path('M-20 -5 L-12 -3 L-6 -9 L-13 -9 L-7 -18 L-14 -15 L-16 -23 L-6 -28 L-4 -34 L3 -26 L4 -18 L-1 -9 L-8 0 L2 4 L9 -8 L10 1 L1 10 L-12 4Z', umber) +
  path('M-20 -29 L-7 -26 L-16 -25 L-16 -22 L-19 -23Z M-20 -10 L-11 -11 L-16 -13 L-20 -12Z M-18 -1 L-10 -3 L-1 -9 L-7 -2 L0 4Z', navy) +
  line('M-19 -16 L-15 -17 L-13 -15 M-16 -7 L-12 -7 M6 -23 L9 -25 L7 -21 M-16 -32 L-10 -31 M-13 -22 L-6 -23', navy, 1);
const trousers = path('M-35 -6 H33 L39 38 L42 89 L52 168 L49 175 H18 L14 155 L0 51 L-23 174 H-56 L-44 88 L-39 47Z', leather, navy, 2.5) +
  path('M-38 9 L-16 2 L-25 23 L-21 14 L-27 66 L-48 151 L-39 92 L-36 88 L-37 70Z M-35 166 L-8 37 L-11 15 L-4 31 L0 8 L4 41 L22 91 L14 53 L27 92 L21 126 L21 163 L17 149 L0 60 L-19 168Z M20 4 L39 39 L43 112 L33 64 L36 81Z', navy) +
  line('M-32 28 L-40 121 M12 27 L29 95 L35 153 M-51 162 L-31 154 M32 156 L50 165', '#505566', 1.7) +
  path('M-49 164 Q-55 172 -67 176 Q-76 182 -70 185 H-23 L-25 168Z M18 168 L19 185 H66 Q71 178 57 176 L49 165Z', navy, navy) +
  line('M-68 179 L-56 175 M59 178 L51 175 M-71 183 H-26 M22 183 H65', gold);
const shirt = path('M-47 8 L-16 -6 L0 1 L14 -6 L44 8 L38 80 L42 89 L34 99 L-32 99 L-41 91 L-37 78Z', stock, navy, 2.5) +
  path('M-46 15 L-33 37 L-29 57 L-18 70 L-35 62 L-21 83 L-36 74 L-30 89 L-10 96 H-35 L-40 90 L-35 76Z M13 28 L32 20 L30 56 L18 68 L34 65 L27 84 L8 93 L22 71 L12 75 L24 57Z M-19 2 L-10 24 L5 17 L21 22 L15 -1 L8 5 L-3 11Z', '#bf8b63') +
  path('M-40 10 L-20 4 L-24 30 L-16 51 L-32 31Z M5 20 L15 24 L8 46Z M2 69 L12 84 L3 82Z', '#fff1d1') +
  path('M-15 5 L-3 9 L10 4 L11 16 L-3 13 L-16 18Z M-36 94 L36 94 L34 105 H-36Z', navy) +
  line('M-6 95 H5 V103 H-6Z', gold, 2) + line('M-2 15 L0 91 M11 46 L29 44 M-27 85 L-20 90 M34 82 L26 91', umber)
  + [23, 38, 53, 68, 83].map(y => oval(2, y, 1.3, 1.3, navy)).join('');
const sleeve = path('M-17 4 Q-16 -13 0 -11 Q13 -10 15 3 L18 46 L-17 45Z', stock, navy, 2) +
  path('M-15 -1 L-5 20 L-1 10 L-4 25 L12 13 L1 33 L-12 29 L-7 36 L-15 36Z', '#be8b60') +
  line('M-16 40 L17 41 M6 3 L4 17 M10 29 L13 19', umber);
const bare = path('M-11 -4 Q-15 5 -8 25 L-8 62 Q0 70 8 62 Q16 6 11 -2Z', lightFace, navy, 1.8)
  + path('M-8 1 L-5 24 L0 35 L1 58 L-5 59 L-11 9Z M10 3 L9 23 L3 30Z', tan);
const grip = path('M-8 6 Q-14 2 -11 -5 Q-7 -10 8 -6 L13 -2 L10 7 L2 9Z', lightFace, navy, 1.9)
  + path('M-10 2 L5 5 L9 0 L10 6 L4 8 L-7 6Z', tan) + line('M-11 -3 L-3 -2 M-11 0 L-4 1 M-10 3 L-3 4 M11 -2 L4 1 L0 -1 L4 -5', navy, 1.3);
const palm = openHand.replaceAll(ink, navy).replaceAll(lit, lightFace).replaceAll(shade, tan);
function refArm(p: Point, q: Point, r: Point, hand = palm, angle = 0) {
  return span(p, q, bare) + span(q, r, bare, .88) + span(p, q, sleeve) + at(r, hand, .94, .9, angle);
}
const point = path('M-6 -4 L-10 4 L-7 15 L0 17 L3 13 L4 28 Q6 32 8 28 L9 7 L6 -4', lightFace, navy, 1.9)
  + line('M-8 5 L-2 5 L2 10 M-8 9 L0 10 M-6 12 L0 13 M6 5 L5 12', navy, 1.2);
function signal(n: number) {
  const target: Point = [[474, 193], [501, 116], [492, 85]][n]! as Point;
  return at([359, 216], trousers, .9) + at([359, 119], shirt) + at([359, 119], official, -.95, .95, -4 * n)
    + refArm([319, 134], [299, 193], [294 - n * 6, 250 - n * 10], palm, 8 + 14 * n)
    + refArm([399, 134], [443, 166 - n * 22], target, point, n ? -104 : -52);
}
function referee(n: number) {
  const [x, y] = lift[n]!;
  const hand: Point = [y[0] - 4, y[1] + 5];
  return at([367, 216], trousers, .9) + at([367, 119], shirt) + at([367, 119], official, .95, .95, 5 * n)
    + refArm([327, 134], [[320, 188], [294, 133], [307, 103]][n]! as Point, hand, grip, Math.atan2(y[0] - x[0], x[1] - y[1]) * 180 / Math.PI)
    + refArm([407, 135], [423, 193], [414, 251], palm, 7);
}

// Break the strap at each fist. Knuckles use the skin plate, even under the studs.
const strap = path('M-65 -14 Q0 -19 65 -14 V14 Q0 19 -65 14Z', leather, navy, 3)
  + line('M-63 -11 H63 M-63 11 H63', gold, 1.4)
  + [-1, 1].map(s => at([s * 44, 0],
    path('M39 -12 Q63 -10 63 52 L51 61 Q49 10 39 11Z', leather, navy, 2.4)
      + line('M42 -8 Q60 -4 61 49 L54 55 Q53 11 42 7', gold, 1)
      + [18, 27, 36, 45].map((y, i) => oval(53 + i, y, 1.9, 1.9, gold)).join('')
      + oval(0, 0, 13, 11, navy) + oval(0, 0, 11, 10, gold) + oval(0, 0, 8, 7, umber)
      + path('M0 -7 L2 -2 L8 -2 L3 1 L5 6 L0 3 L-5 6 L-3 1 L-8 -2 L-2 -2Z', stock), s)).join('')
  + oval(0, 0, 34, 25, navy) + oval(0, 0, 32, 23, gold) + oval(0, 0, 29, 20, umber)
  + oval(0, 0, 27, 18, '#edbc63') + oval(0, 0, 19, 16, '#b27434')
  + line('M-29 -9 Q-7 -32 26 -13 M-24 -9 Q-14 -20 6 -17 M25 11 L19 15', '#fff5c8', 2)
  + path('M-22 -8 L-7 -4 L0 -12 L7 -4 L22 -8 L15 1 L7 3 L9 13 L0 9 L-9 13 L-7 3 L-15 1Z', stock, '#89562c')
  + path('M-7 -1 H7 L4 6 L0 8 L-4 6Z', '#983422');
function champion(n: number, light: boolean, moment: boolean) {
  const size = light ? .81 : 1;
  const x = 177, y = (light ? 122 : 118) + (moment ? -6 : 1) + n;
  const high = !moment && n > 0;
  const belt = (moment ? [221, 184, 166] : [155, 43, 30])[n]!;
  const { legs, shoes } = feet(x, light ? 53 : 62, light);
  let skin = legs + at([x, y], torso(light), size, (226 - y) / 117);
  for (const side of [-1, 1]) {
    skin += at([x + side * 74, belt], path('M-10 -9 H10 V9 H-10Z'));
    const hand: Point = [x + side * 74, belt + (high ? 8 : -7)];
    const elbow: Point = [x + side * (high ? 114 - n * 10 : 104), high ? belt + 55 : y + 81 - n * 3];
    skin += arm([x + side * 55 * size, y + 23], elbow, hand, size, fist, high ? 180 : 0);
  }
  return { skin, kit: at([x, 226], trunks, size), trim: shoes + at([x, belt], strap, 1, 1),
    anchor: [x, y, light ? 49 : 52, moment ? 10 - n * 4 : -2 - n * 4] };
}
function present(n: number, moment: boolean) {
  const hand: Point = (moment ? [[326, 219], [324, 198], [322, 174]] : [[322, 174], [314, 95], [343, 81]])[n]! as Point;
  const elbow: Point = (moment ? [[351, 186], [366, 182], [358, 167]] : [[358, 166], [302, 147], [304, 130]])[n]! as Point;
  return at([371, 216], trousers, .86) + at([378, 119], shirt) + at([378, 119], official, .95, .95, moment ? n * 3 : n * 7)
    + refArm([418, 134], [434, 191], [427, 247], palm, 7)
    + refArm([338, 134], elbow, hand, palm, moment || n === 0 ? 83 + n * 10 : -153 + (n - 1) * 37);
}

// At a wave-off both men drop their guard. Neither takes a victory pose.
function corner(n: number, light: boolean, moment: boolean, side: Side) {
  const sign = side === 'a' ? 1 : -1, size = light ? .81 : 1;
  const x = 180 + sign * (moment ? 20 - 18 * n : -21 - 7 * n);
  const y = (light ? 110 : 97) + (moment ? 11 - n * 5 : n * 2) + (sign === -1 ? 3 : 0);
  const { legs, shoes } = feet(x, light ? 57 : 64, light);
  const near = sign * size, wide = 75 * size;
  const elbow: Point = [x + sign * wide, y + 85];
  const wrist: Point = moment ? [x + sign * (106 - n * 10), y + 40 + 35 * n]
    : [x + sign * (77 - n * 3) * size, y + 140];
  const skin = legs + at([x, y], torso(light), near, (222 - y) / 117)
    + arm([x - 55 * near, y + 26], [x - 87 * near, y + 78],
      moment ? [x - (49 + n * 17) * near, y + 47 + 35 * n] : [x - (74 + n * 5) * near, y + 132],
      near, moment && !n ? fist : openHand)
    + arm([x + 56 * near, y + 29], elbow, wrist, near, moment && !n ? fist : openHand);
  return { skin, kit: at([x, 222], trunks, near), trim: shoes,
    anchor: [x + (side === 'a' ? 0 : 360), y, light ? 51 : 54, sign * (moment ? 10 - n * 4 : 3 + n * 3)] };
}
function wave(n: number, moment: boolean) {
  const x = 360;
  const arms = [-1, 1].map(s => {
    const shoulder: Point = [x + s * 40, 134];
    const elbow: Point = moment ? [x + s * (79 + n * 7), 173 - 14 * n] : [x + s * 42, 189 - 4 * n];
    const hand: Point = moment ? [x + s * (108 + n * 14), 156 - 11 * n] : [x - s * (21 + 6 * n), 146 - n * 5];
    return moment ? refArm(shoulder, elbow, hand, palm, s * 179) : span(shoulder, elbow, bare) + span(shoulder, elbow, sleeve);
  }).join('') + (moment ? '' : [-1, 1].map(s => {
    const elbow: Point = [x + s * 42, 189 - 4 * n];
    const hand: Point = [x - s * (21 + 6 * n), 146 - n * 5];
    return span(elbow, hand, bare) + at(hand, palm, .94, .9, s * 128);
  }).join(''));
  return at([x, 216], trousers) + at([x, 119], shirt) + at([x, 119], official, n === 1 ? -.95 : .95, .95, n * 4) + arms;
}

export const views = ['decisive-1', 'decisive-2', 'belt-1', 'belt-2', 'called_off-1', 'called_off-2'] as const;
export type View = typeof views[number];
export const builds = ['heavy', 'light'] as const;
export function figure(view: View, side: Side, build: Build, n: number) {
  const moment = view.endsWith('-1'), light = build === 'light';
  if (view.startsWith('called_off')) return corner(n, light, moment, side);
  if (side === 'b') return kneel(n, light, moment);
  return view.startsWith('belt') ? champion(n, light, moment) : victory(n, light, moment);
}
export function judge(view: View, n: number) {
  const moment = view.endsWith('-1');
  const ref = view.startsWith('called_off') ? wave(n, moment)
    : view.startsWith('belt') ? present(n, moment) : moment ? signal(n) : referee(n);
  return oval(172, 400, 127, 6, dots) + oval(362, 401, 92, 6, dots) + oval(556, 400, 150, 7, dots) + ref;
}
