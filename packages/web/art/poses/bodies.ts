/** Full figure animation drawings. All coordinates in the tables refer to the unscaled 1536 × 1024 masters.
 * Register the boots to the floor or a wrist to the referee's palm. Never stretch a limb to meet its mark.
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { patches } from '../body-layers';
import { REFEREE_SKIN, refereeSkin, STANDING } from '../referee-skin';
import { women } from './women';

type Mark = [x: number, y: number];
// Top of the collar and the two slopes into the trapezius. The drawing is kept below this line.
type Collar = [top: number, left: number, right: number, leftBase: number, rightBase: number];
export type Cut = [
  origin: Mark, floor: number, scale: number, targetX: number,
  chin: Mark, tilt: number, collar: Collar, bootY: number, rearBoot?: Mark,
];
export type Sheet<Build extends string = 'heavy' | 'light'> = { name: string; badges?: Record<Build, Mark[]> } & Record<Build, Cut[]>;
type Official = [x: number, floor: number, scale: number, targetX: number];
type Scene = { a: Sheet; b: Sheet; ref: string; row: number; official: Official[] };

// The man on one knee watches the call and then looks down. His back boot lies on its side.
const watching: Sheet = {
  name: 'knee',
  heavy: [
    [[268, 0], 499, .61, 220, [200, 201], -18, [144, 181, 224, 154, 134], 386, [378, 429]],
    [[767, 0], 499, .61, 220, [714, 156], -3, [141, 709, 736, 160, 138], 386, [874, 429]],
    [[1262, 0], 499, .61, 220, [1228, 129], 6, [117, 1223, 1246, 141, 132], 386, [1371, 429]],
  ],
  light: [
    [[268, 512], 990, .58, 220, [200, 689], -17, [632, 184, 221, 669, 640], 878, [374, 922]],
    [[767, 512], 990, .58, 220, [715, 644], -3, [633, 712, 735, 657, 642], 878, [874, 922]],
    [[1262, 512], 990, .58, 220, [1225, 622], 6, [612, 1222, 1245, 636, 632], 878, [1374, 922]],
  ],
};
const recovering: Sheet = {
  name: 'rest',
  heavy: [
    [[270, 0], 489, .60, 220, [239, 103], 6, [92, 234, 260, 114, 104], 370, [387, 413]],
    [[771, 0], 489, .60, 220, [717, 127], -2, [109, 714, 741, 133, 113], 370, [890, 413]],
    [[1273, 0], 489, .60, 220, [1205, 156], -15, [104, 1191, 1231, 138, 105], 370, [1391, 413]],
  ],
  light: [
    [[270, 505], 990, .56, 220, [239, 605], 6, [593, 234, 264, 624, 616], 868, [387, 913]],
    [[771, 505], 990, .56, 220, [713, 630], -2, [613, 712, 733, 644, 618], 868, [890, 913]],
    [[1273, 505], 990, .56, 220, [1207, 657], -15, [599, 1192, 1223, 644, 612], 868, [1391, 913]],
  ],
};
const stance: Sheet = {
  name: 'stance',
  heavy: [
    [[255, 0], 498, .755, 159, [300, 134], 19, [84, 274, 311, 83, 115], 407],
    [[751, 0], 498, .755, 159, [753, 89], 4, [71, 724, 765, 90, 100], 407],
    [[1263, 0], 498, .755, 159, [1261, 89], 4, [71, 1236, 1277, 90, 100], 407],
  ],
  light: [
    [[257, 512], 1009, .735, 159, [303, 631], 18, [602, 282, 313, 596, 629], 921],
    [[751, 512], 1009, .735, 159, [751, 592], 4, [577, 727, 760, 599, 609], 921],
    [[1263, 512], 1009, .735, 159, [1262, 592], 4, [577, 1240, 1272, 599, 609], 921],
  ],
};
const lifted: Sheet = {
  name: 'lift',
  heavy: [
    [[379, 0], 497, .79, 251, [272, 110], 5, [92, 246, 283, 100, 115], 408],
    [[891, 0], 497, .78, 261, [758, 110], 0, [92, 732, 768, 100, 115], 408],
    [[1354, 0], 497, .78, 250, [1249, 110], -6, [92, 1226, 1263, 100, 112], 408],
  ],
  light: [
    [[365, 512], 1009, .765, 251, [265, 612], 5, [595, 244, 275, 611, 621], 921],
    [[872, 512], 1009, .777, 261, [751, 612], 0, [595, 730, 762, 611, 621], 921],
    [[1336, 512], 1009, .775, 250, [1242, 612], -6, [595, 1223, 1255, 611, 615], 921],
  ],
};
// The brass plate remains in the detail column. It passes over the chin cut on the way up.
const present: Sheet = {
  name: 'present',
  heavy: [
    [[273, 0], 503, .754, 136, [291, 111], 16, [79, 258, 299, 88, 105], 415],
    [[766, 0], 503, .754, 136, [756, 97], 5, [77, 733, 772, 94, 102], 415],
    [[1260, 0], 503, .754, 136, [1237, 86], -2, [66, 1216, 1251, 90, 98], 415],
  ],
  light: [
    [[277, 512], 1013, .723, 136, [291, 606], 14, [577, 265, 295, 594, 615], 927],
    [[763, 512], 1013, .723, 136, [755, 591], 4, [572, 734, 766, 601, 611], 927],
    [[1260, 512], 1013, .723, 136, [1242, 585], -3, [568, 1228, 1253, 602, 608], 927],
  ],
  badges: { heavy: [[299, 270], [775, 231], [1264, 167]], light: [[300, 778], [775, 727], [1266, 674]] },
};
const crown: Sheet = {
  name: 'crown',
  heavy: [
    [[275, 0], 503, .77, 136, [270, 100], 0, [81, 247, 279, 106, 111], 415],
    [[768, 0], 503, .77, 136, [761, 145], 0, [124, 739, 779, 139, 144], 415],
    [[1267, 0], 503, .77, 136, [1259, 145], -6, [127, 1235, 1270, 137, 144], 415],
  ],
  light: [
    [[275, 512], 1015, .749, 136, [267, 612], 1, [590, 253, 281, 620, 622], 931],
    [[768, 512], 1015, .749, 136, [763, 651], -2, [632, 747, 775, 649, 657], 931],
    [[1267, 512], 1015, .749, 136, [1257, 649], -7, [630, 1239, 1268, 651, 654], 931],
  ],
  badges: { heavy: [[277, 136], [768, 45], [1262, 31]], light: [[277, 648], [767, 556], [1261, 545]] },
};
// On the break both men open their hands. The first backs up and the second puts his hands on his hips.
const halt: Sheet = {
  name: 'break',
  heavy: [
    [[243, 0], 490, .754, 151, [319, 120], 13, [95, 294, 329, 90, 127], 394],
    [[744, 0], 490, .754, 146, [765, 96], 6, [75, 742, 778, 86, 102], 395],
    [[1239, 0], 494, .754, 142, [1261, 85], 2, [67, 1241, 1274, 84, 98], 396],
  ],
  light: [
    [[248, 512], 1007, .726, 151, [309, 625], 14, [591, 289, 314, 605, 631], 913],
    [[745, 512], 1007, .726, 146, [752, 597], 6, [575, 735, 761, 600, 616], 913],
    [[1235, 512], 1008, .726, 142, [1250, 593], 2, [573, 1233, 1259, 601, 604], 913],
  ],
};
const retreat: Sheet = {
  name: 'retreat',
  heavy: [
    [[298, 0], 499, .734, 208, [231, 115], -12, [95, 226, 253, 121, 81], 397],
    [[758, 0], 499, .734, 215, [732, 94], -3, [76, 727, 749, 106, 79], 400],
    [[1248, 0], 500, .734, 222, [1242, 79], 5, [63, 1239, 1268, 92, 84], 400],
  ],
  light: [
    [[296, 512], 1015, .715, 208, [247, 619], -9, [599, 246, 270, 626, 604], 914],
    [[756, 512], 1015, .715, 215, [744, 592], -4, [577, 740, 763, 609, 598], 914],
    [[1240, 512], 1015, .715, 222, [1252, 585], 5, [569, 1250, 1270, 600, 605], 914],
  ],
};
const corner: Sheet = {
  name: 'corner',
  heavy: [
    [[272, 0], 497, .741, 139, [274, 84], 0, [65, 249, 285, 81, 96], 403],
    [[765, 0], 497, .741, 139, [760, 80], -4, [63, 739, 775, 83, 93], 403],
    [[1264, 0], 497, .741, 139, [1286, 105], 14, [76, 1260, 1294, 72, 97], 401],
  ],
  light: [
    [[274, 512], 1013, .711, 139, [277, 589], 1, [572, 259, 286, 598, 611], 918],
    [[762, 512], 1013, .711, 139, [761, 585], -5, [568, 745, 770, 599, 607], 918],
    [[1265, 512], 1013, .711, 139, [1278, 607], 13, [576, 1256, 1280, 598, 609], 918],
  ],
};
const winded: Sheet = {
  name: 'winded',
  heavy: [
    [[252, 0], 503, .73, 222, [245, 78], 4, [60, 243, 270, 95, 85], 404],
    [[763, 0], 503, .73, 222, [735, 96], -4, [76, 732, 759, 108, 85], 405],
    [[1274, 0], 503, .73, 222, [1228, 117], -17, [88, 1213, 1249, 101, 65], 404],
  ],
  light: [
    [[252, 512], 1015, .704, 222, [254, 585], 4, [565, 251, 273, 601, 602], 913],
    [[765, 512], 1015, .704, 222, [744, 590], -4, [572, 738, 762, 608, 603], 913],
    [[1275, 512], 1015, .704, 222, [1232, 616], -16, [586, 1223, 1247, 613, 585], 912],
  ],
};
// The giant's two beats share a master. The wrist, rather than the middle
// of the picture, registers the winner against the official's three grips.
const giants: Partial<Record<string, { name: string; cuts: Cut[]; badges?: Mark[] }>> = {
  stance: { name: 'giant-salute', cuts: [
    [[263, 0], 493, .79, 156, [316, 102], 17, [53, 291, 326, 63, 98], 400],
    [[757, 0], 493, .79, 156, [773, 72], 3, [52, 746, 784, 72, 85], 400],
    [[1237, 0], 493, .79, 135, [1254, 72], 2, [52, 1226, 1264, 72, 85], 400],
  ] },
  lift: { name: 'giant-salute', cuts: [
    [[363, 512], 1006, .776, 252, [276, 584], 4, [565, 249, 286, 584, 596], 913],
    [[876, 512], 1006, .805, 261, [766, 584], 0, [565, 739, 777, 584, 596], 913],
    [[1360, 512], 1006, .770, 260, [1254, 584], -5, [565, 1227, 1266, 584, 596], 913],
  ] },
  knee: { name: 'giant-reeling', cuts: [
    [[268, 0], 486, .64, 217, [195, 172], -18, [103, 181, 221, 136, 109], 365, [390, 404]],
    [[771, 0], 486, .64, 217, [721, 125], 1, [104, 710, 757, 129, 116], 365, [892, 406]],
    [[1267, 0], 486, .64, 217, [1239, 99], 6, [79, 1217, 1272, 116, 102], 365, [1391, 406]],
  ] },
  rest: { name: 'giant-reeling', cuts: [
    [[267, 512], 996, .64, 217, [231, 609], 7, [587, 207, 260, 624, 615], 875, [383, 916]],
    [[768, 512], 996, .64, 217, [714, 628], -4, [598, 697, 746, 634, 614], 875, [888, 916]],
    [[1267, 512], 996, .64, 217, [1211, 662], -17, [594, 1192, 1243, 642, 606], 875, [1391, 917]],
  ] },
  break: { name: 'giant-backstep', cuts: [
    [[241, 0], 493, .795, 134, [318, 104], 12, [60, 291, 326, 71, 107], 400],
    [[744, 0], 493, .795, 132, [749, 78], 5, [57, 722, 764, 79, 90], 401],
    [[1242, 0], 493, .795, 130, [1247, 73], 2, [53, 1224, 1262, 80, 87], 400],
  ] },
  corner: { name: 'giant-backstep', cuts: [
    [[259, 512], 1010, .78, 130, [264, 582], 2, [559, 238, 278, 590, 598], 921],
    [[751, 512], 1010, .78, 130, [749, 578], -2, [555, 725, 762, 587, 599], 921],
    [[1245, 512], 1010, .78, 130, [1261, 610], 15, [563, 1230, 1266, 581, 606], 921],
  ] },
  retreat: { name: 'giant-dispute', cuts: [
    [[297, 0], 494, .793, 212, [229, 122], -12, [78, 225, 257, 119, 96], 401],
    [[755, 0], 494, .793, 219, [741, 94], -4, [68, 732, 762, 100, 82], 403],
    [[1253, 0], 494, .793, 230, [1246, 77], 4, [53, 1234, 1269, 84, 76], 405],
  ] },
  winded: { name: 'giant-dispute', cuts: [
    [[261, 512], 1007, .782, 230, [255, 576], 7, [556, 239, 282, 591, 581], 918],
    [[758, 512], 1007, .782, 230, [727, 605], -8, [567, 720, 757, 603, 581], 918],
    [[1254, 512], 1007, .782, 230, [1220, 618], -15, [583, 1206, 1245, 621, 582], 918],
  ] },
  present: { name: 'giant-champion', cuts: [
    [[274, 0], 492, .79, 144, [278, 94], 14, [58, 249, 281, 70, 92], 400],
    [[774, 0], 492, .79, 144, [775, 74], 4, [52, 747, 793, 81, 86], 400],
    [[1277, 0], 492, .79, 144, [1273, 70], 0, [50, 1249, 1292, 79, 87], 400],
  ], badges: [[291, 252], [786, 200], [1285, 145]] },
  crown: { name: 'giant-champion', cuts: [
    [[275, 512], 1009, .778, 144, [273, 580], 1, [565, 246, 289, 591, 594], 922],
    [[775, 512], 1009, .789, 144, [770, 645], -1, [629, 746, 784, 654, 653], 923],
    [[1274, 512], 1009, .789, 144, [1271, 645], -6, [629, 1247, 1284, 654, 654], 923],
  ], badges: [[280, 625], [771, 552], [1277, 539]] },
};

export const builds = ['heavy', 'light', 'strong', 'lean', 'giant'] as const;
export const views = ['decisive-1', 'decisive-2', 'belt-1', 'belt-2', 'called_off-1', 'called_off-2'] as const;
export const scenes: Record<typeof views[number], Scene> = {
  'called_off-1': { a: halt, b: retreat, ref: 'wave', row: 0, official: [
    [271, 478, .705, 360], [751, 478, .705, 360], [1268, 478, .705, 360],
  ] },
  'called_off-2': { a: corner, b: winded, ref: 'wave', row: 1, official: [
    [273, 1005, .677, 360], [748, 1005, .677, 360], [1268, 1005, .677, 360],
  ] },
  'belt-1': { a: present, b: watching, ref: 'announce', row: 0, official: [
    [264, 479, .706, 365], [763, 479, .706, 369], [1278, 479, .706, 374],
  ] },
  'belt-2': { a: crown, b: recovering, ref: 'announce', row: 1, official: [
    [272, 1009, .685, 373], [766, 1009, .685, 365], [1268, 1009, .685, 360],
  ] },
  'decisive-1': { a: stance, b: watching, ref: 'official', row: 0, official: [
    [271, 474, .715, 360], [717, 474, .715, 360], [1235, 474, .715, 360],
  ] },
  'decisive-2': { a: lifted, b: recovering, ref: 'official', row: 1, official: [
    [131, 997, .703, 252], [627, 997, .717, 261], [1139, 997, .73, 260],
  ] },
};

const sources = new Map<string, Promise<Buffer>>();
async function readSheet(name: string) {
  const file = fileURLToPath(new URL('./cels/' + name + '.webp', import.meta.url));
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== 1536 || info.height !== 1024) throw Error('Wrong sheet size for ' + name);
  return data;
}
function pixels(name: string) {
  if (!sources.has(name)) sources.set(name, readSheet(name));
  return sources.get(name)!;
}
const paper = '#00000000';
const floor = 402;
const panel = async (data: Buffer, w: number, h: number, x: number, y: number, scale: number, pos: number, sole: number, width: number) => {
  const left = Math.round(pos - x * scale), top = Math.round(floor - (sole - y) * scale);
  const sw = Math.round(w * scale), sh = Math.round(h * scale);
  const image = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).resize(sw, sh, { fit: 'fill' })
    .extract({ left: Math.max(0, -left), top: Math.max(0, -top),
      width: Math.min(width, left + sw) - Math.max(0, left), height: Math.min(432, top + sh) - Math.max(0, top) })
    .png().toBuffer();
  return { input: image, left: Math.max(0, left), top: Math.max(0, top) };
};
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
// Black ink, the wrestler's swatch and the reflected light use the compositor's three points.
// Cut the light out of the print in broad planes. Only edges facing the overhead lamps get a rim of stock.
// The colour swatch is flat across the rest of the lit plane, even on a source printed with paper flecks.
function flesh(src: Buffer, k: number, v: number, depth: number) {
  if (v < 152) return Math.max(29, Math.round(29 + (v - 34) * .56));
  if (v < 189) return byte(95 + (v - 152) * 2);
  let exposure = 0;
  if (depth > 15) for (const line of [7, 14]) for (const offset of [-8, -3, 2, 7]) {
    const i = k - 4 * (line * 1536 + offset);
    if (src[i + 3]! < 80 || src[i + 1]! < 93) exposure++;
  }
  if (exposure >= 6) return 221;
  if (exposure >= 4) return 197;
  return 169;
}
async function wrestler(sheet: Sheet, build: typeof builds[number], n: number, side: 'a' | 'b') {
  const woman = build === 'strong' || build === 'lean';
  const giant = giants[sheet.name];
  const source = build === 'giant' ? giant! : woman ? women[sheet.name]! : sheet;
  const cutList = build === 'giant' ? giant!.cuts : woman ? women[sheet.name]![build] : sheet[build];
  const [[ox, y0], sole, s, pos, [cx, cy], tilt, [cut, l, rgt, lowL, lowR], boot, rear] = cutList[n]!;
  const x0 = n * 512, w = 512, topRow = build === 'heavy' || build === 'strong';
  // Allow room for a fist that rises just above the middle of the sheet.
  const split = woman && sheet !== lifted ? 512 : 504;
  const h = build === 'giant' ? 512 : (topRow ? split : 1024) - y0;
  const badge = build === 'giant' ? giant!.badges?.[n] : woman ? women[sheet.name]!.badges?.[build][n] : sheet.badges?.[build][n];
  const src = await pixels(source.name);
  const skin = Buffer.alloc(w * h * 4), kit = Buffer.alloc(skin.length), trim = Buffer.alloc(skin.length);
  const lightAt = (k: number) => .4 * src[k]! + .5 * src[k + 1]! + .1 * src[k + 2]!;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i, y = y0 + j, k = 4 * (1536 * y + x), d = 4 * (w * j + i);
    const alpha = src[k + 3]!;
    if (alpha < 8) continue;
    if (badge && ((x - badge[0]) / 54) ** 2 + ((y - badge[1]) / 27) ** 2 < 1) {
      trim.set(src.subarray(k, k + 4), d);
      continue;
    }
    const overhead = sheet === crown && n > 0 && y < badge![1] + 29;
    // Stop at the slope of the shoulder. Outside the neck, the raised arm can run back over this line.
    const flank = Math.max(l - x, x - rgt, 0);
    const base = x < l ? lowL : lowR;
    const edge = cut + Math.min(1, flank / (x < l && side === 'b' ? 4 : 9)) * (base - cut);
    if (sheet !== crown && sheet !== lifted && Math.abs(x - cx) < 78 && y < edge) continue;
    const slope = sheet === crown && n > 0 ? 12 : 21;
    if (!overhead && flank < 41 && y < edge - Math.max(0, flank - slope) ** 2 / 5) continue;
    const r = src[k]!, g = src[k + 1]!, b = src[k + 2]!;
    if (y >= boot && (!rear || x - x0 < 172 || (x >= rear[0] && y >= rear[1] - 18))) {
      trim.set(src.subarray(k, k + 4), d);
      continue;
    }
    // A red separation leaves the fingers in front of the trunks on the skin plate.
    const red = r > 1.8 * g && r > 1.65 * b && g < 121;
    const dst = red ? kit : skin;
    const behind = side === 'a' ? cx - x : x - cx;
    const under = cy + 6 - Math.abs(behind - 4) * .35;
    const collar = Math.max(0, Math.min(1, (under + 3 - y) / 5, (32 - Math.abs(behind)) / 10, (y - cut) / 9));
    const shade = y < cy + 4 - Math.abs(behind - 2) * .5 ? 123 : 169;
    const tone = flesh(src, k, lightAt(k), j);
    const grey = red ? byte(r * 1.48) : byte(tone + collar * (shade - tone));
    dst[d] = dst[d + 1] = dst[d + 2] = grey;
    dst[d + 3] = alpha;
  }
  // The boot line and the title plate are cut as a level and an oval. Skin on the far side is still skin: follow it from
  // the lit skin it touches until the outline of the boot, the plate or a finger stops it. It goes only where the light is
  // five pixels broad, so not into a lace, and only just past the cut, so not into the gold.
  const source4 = (p: number) => 4 * (1536 * (y0 + Math.floor(p / w)) + x0 + p % w);
  const bare = Uint8Array.from({ length: w * h }, (_, p) => {
    const k = source4(p), warm = src[k]! - src[k + 2]!, x = x0 + p % w, y = y0 + Math.floor(p / w);
    const plate = badge ? ((x - badge[0]) / 54) ** 2 + ((y - badge[1]) / 27) ** 2 : 1;
    return src[k + 3]! > 200 && lightAt(k) > 128 && warm > 35 && warm < 150 && plate > .6 && (y < boot + 40 || Boolean(rear)) ? 1 : 0;
  });
  const broad = (p: number) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!bare[p + j * w + i]) return false; return true; };
  const onto = (p: number) => {
    skin.fill(flesh(src, source4(p), lightAt(source4(p)), Math.floor(p / w)), 4 * p, 4 * p + 3);
    skin[4 * p + 3] = trim[4 * p + 3]!;
    trim[4 * p + 3] = 0;
  };
  const queue: number[] = [], reached: number[] = [];
  for (let p = 0; p < w * h; p++) if (skin[4 * p + 3]! > 200 && bare[p]) queue.push(p);
  for (let p = queue.pop(); p !== undefined; p = queue.pop()) for (const q of [p - w, p + w, p - 1, p + 1]) {
    if (!trim[4 * q + 3] || !broad(q)) continue;
    onto(q);
    queue.push(q);
    reached.push(q);
  }
  for (const p of reached) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = p + j * w + i; if (bare[q] && trim[4 * q + 3]) onto(q); }
  // What's left of the head this body came with hangs in the air beside the raised arms, by a thread too faint to see.
  const most = (p: number) => Math.max(skin[4 * p + 3]!, kit[4 * p + 3]!, trim[4 * p + 3]!);
  const pieces = patches(Uint8Array.from({ length: w * h }, (_, p) => (most(p) > 100 ? 1 : 0)), w), body = Math.max(...pieces.map(p => p.length));
  const wipe = (p: number) => { skin[4 * p + 3] = kit[4 * p + 3] = trim[4 * p + 3] = 0; };
  for (const piece of pieces) if (piece.length < body / 20) for (const p of piece) {
    wipe(p);
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const q = p + j * w + i; if (q >= 0 && q < w * h && most(q) <= 100) wipe(q); }
  }
  // Both sides of a cut soften when the sheet is made smaller, and the ring showed through. Run the skin on beneath.
  for (let n = 0; n < 2; n++) {
    const next: [number, number][] = [];
    for (let p = w; p < w * h - w; p++) if (!skin[4 * p + 3] && kit[4 * p + 3]! + trim[4 * p + 3]! > 200) {
      const from = [p - 1, p + 1, p - w, p + w].find(q => skin[4 * q + 3]! > 200);
      if (from !== undefined) next.push([p, skin[4 * from]!]);
    }
    for (const [p, grey] of next) skin.fill(grey, 4 * p, 4 * p + 3).fill(255, 4 * p + 3, 4 * p + 4);
  }
  const panels = await Promise.all([skin, kit, trim].map(data => panel(data, w, h, ox - x0, y0, s, pos, sole, 360)));
  const anchor = [Math.round(pos + (cx - ox) * s) + (side === 'a' ? 0 : 360),
    Math.round(floor + (cy - sole) * s), sheet === crown && n > 0 ? 46 : topRow ? 55 : build === 'giant' ? 49 : 51, tilt];
  return { panels, anchor };
}
/** Where each official's head is on his sheet: the middle of it, spots of shine on the forehead that aren't hair, and hair the walk below can't reach. */
const HEADS: Record<string, { x: number; skin?: [number, number, number]; also?: [number, number] }[]> = {
  wave: [{ x: 271 }, { x: 751 }, { x: 1268 }, { x: 273, skin: [53, 15, 4], also: [68, 27] }, { x: 748, also: [71, 27] }, { x: 1268, skin: [53, 15, 5] }],
  announce: [{ x: 264 }, { x: 763, skin: [28, 21, 5] }, { x: 1278 }, { x: 272 }, { x: 766 }, { x: 1268 }],
  official: [{ x: 271 }, { x: 717 }, { x: 1235 }, { x: 264, skin: [37, 14, 4] }, { x: 770, skin: [50, 13, 4] }, { x: 1270 }],
};
/** The three sheets drew the official grey. Every other picture of him has dark hair (I518), so his is inked dark here: the grey
 *  that joins on to the crown, and none of the shine on his face. */
function darkHair(data: Buffer, w: number, h: number, left: number, head: { x: number; skin?: [number, number, number]; also?: [number, number] }): void {
  const cx = head.x - left, W = 97, H = 66;
  let top = 0;
  while (top < h && !Array.from({ length: 61 }, (_, j) => data[4 * (top * w + cx - 30 + j) + 3]!).some((a) => a > 200)) top++;
  const at = (i: number, j: number) => 4 * ((top - 4 + i) * w + cx - 48 + j);
  const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < H && j < W && top - 4 + i >= 0;
  const read = (i: number, j: number) => {
    const o = at(i, j), r = data[o]!, g = data[o + 1]!, b = data[o + 2]!, max = Math.max(r, g, b);
    return { a: data[o + 3]!, sat: (max - Math.min(r, g, b)) / Math.max(max, 1), light: 0.3 * r + 0.59 * g + 0.11 * b };
  };
  const shine = (i: number, j: number) => !!head.skin && Math.hypot(j - head.skin[0], i - head.skin[1]) <= head.skin[2];
  // Skin is orange, hair is grey and ink is dark. A thin link between hair and face doesn't count: every neighbour has to pass too.
  const ok = (i: number, j: number) => { if (!inside(i, j) || shine(i, j)) return false; const p = read(i, j); return p.a > 60 && (p.sat < 0.4 || p.light < 62); };
  const around = (i: number, j: number): [number, number][] => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]];
  const solid = (i: number, j: number) => ok(i, j) && around(i, j).every(([u, v]) => ok(u, v));
  const key = (i: number, j: number) => i * W + j;
  const queue: [number, number][] = [];
  for (const i of [6, 8]) for (let j = 18; j < 79; j++) if (solid(i, j)) queue.push([i, j]);
  if (head.also) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (solid(head.also[1] + i, head.also[0] + j)) queue.push([head.also[1] + i, head.also[0] + j]);
  let hair = new Set(queue.map(([i, j]) => key(i, j)));
  while (queue.length) for (const [u, v] of around(...queue.pop()!)) if (solid(u, v) && !hair.has(key(u, v))) { hair.add(key(u, v)); queue.push([u, v]); }
  for (let grow = 0; grow < 3; grow++) {
    const more = new Set(hair);
    for (const k of hair) for (const [u, v] of around(Math.floor(k / W), k % W)) if (inside(u, v) && !shine(u, v) && (grow === 2 || ok(u, v))) more.add(key(u, v));
    hair = more;
  }
  for (const k of hair) {
    const i = Math.floor(k / W), j = k % W, o = at(i, j), { sat, light } = read(i, j);
    const share = Math.max(0, Math.min(1, (0.47 - sat) / 0.1)), ink = 14 + (light / 255) ** 1.7 * 128;
    for (const [c, tone] of [ink * 0.93, ink * 0.95, ink * 1.12 + 4].entries()) data[o + c] = Math.round(data[o + c]! * (1 - share) + Math.min(tone, data[o + c]! + 6) * share);
  }
}
async function official(scene: Scene, n: number) {
  const [x, sole, s, pos] = scene.official[n]!;
  const left = n * 512, top = scene.row ? 486 : 0;
  const src = await pixels(scene.ref);
  const data = await sharp(src, { raw: { width: 1536, height: 1024, channels: 4 } })
    .extract({ left, top, width: 512, height: scene.row ? 538 : 486 }).raw().toBuffer();
  darkHair(data, 512, scene.row ? 538 : 486, left, HEADS[scene.ref]![n + 3 * scene.row]!);
  const man = refereeSkin({ data, w: 512, h: scene.row ? 538 : 486 }, {}, STANDING).data;
  const actor = await panel(man, 512, scene.row ? 538 : 486, x - left, top, s, pos, sole, 720);
  const shadow = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="432">
    <defs><pattern id="dots" width="3" height="3" patternUnits="userSpaceOnUse">
    <circle cx=".8" cy=".8" r=".62" fill="#142338"/><circle cx="2.3" cy="2.3" r=".62" fill="#142338"/></pattern></defs>
    <g fill="url(#dots)"><ellipse cx="162" cy="400" rx="128" ry="7"/><ellipse cx="357" cy="401" rx="96" ry="6"/>
    <ellipse cx="567" cy="401" rx="137" ry="7"/></g></svg>`);
  // The official's flexed fingers close around the wrist. The exposed knuckles above are on the skin plate.
  const grip = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="432">
    <g transform="translate(${pos} ${[149, 75, 49][n]}) rotate(${[2, 12, 24][n]})" fill="${REFEREE_SKIN}" stroke="#22202a" stroke-width="1.25" stroke-linejoin="round">
      <path d="M8 -5 Q5 -10 -5 -6 Q-10 -3 -8 -2 Q-8 -1 -5 -2 Q-1 -4 3 -3"/>
      <path d="M6 -3 C2 -6 -8 -1 -7 1 Q-7 3 -3 1 Q1 0 4 0"/>
      <path d="M5 0 Q2 -1 -4 2 Q-7 5 -3 5 L5 3"/>
      <path d="M6 3 Q4 3 -1 6 Q-2 8 2 8 L8 6"/>
      <path d="M5 -6 Q10 -5 9 3 L6 5Z" stroke="none"/>
      <path d="M-4 -4 L1 -6 M-3 0 L1 -1 M-2 3 L2 2" fill="none" stroke="#e6c7a9"/>
    </g></svg>`);
  return sharp({ create: { width: 720, height: 432, channels: 4, background: paper } }).composite([{ input: shadow }, actor, ...(scene.a === lifted ? [{ input: grip }] : [])]).png().toBuffer();
}
export { wrestler, official };
