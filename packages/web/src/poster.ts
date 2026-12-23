/** The Show File's public printing (I414). No career, report, account or decision enters the compositor. */
import { admission, type BillBout, type ShowBill } from './bill';
import { dateFull, dayName, fromIsoDay } from './civil';

const display = '800 1px "Big Shoulders Display"';
const roman = '700 1px "Old Standard TT"';
const blue = '#1f3a5f', paper = '#efe6d2';

export function posterFilename(b: ShowBill): string {
  const slug = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 75).replace(/^-|-$/g, '');
  return [slug(b.promotion), slug(b.event || b.town), slug(b.date)].filter(Boolean).join('-') + '.png';
}

/** The same square, top-aligned bust as the wall poster, printed in the blue ink against its paper. */
function printFace(c: CanvasRenderingContext2D, photo: HTMLImageElement, x: number, y: number, side: number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = side * 2;
  const p = tile.getContext('2d')!;
  const w = Math.min(photo.naturalWidth, photo.naturalHeight);
  p.drawImage(photo, (photo.naturalWidth - w) / 2, 0, w, w, 0, 0, tile.width, tile.height);
  const image = p.getImageData(0, 0, tile.width, tile.height), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const tone = (0.213 * d[i]! + 0.715 * d[i + 1]! + 0.072 * d[i + 2]!) / 255;
    d[i] = 31 + 208 * tone;
    d[i + 1] = 58 + 172 * tone;
    d[i + 2] = 95 + 115 * tone;
  }
  p.putImageData(image, 0, 0);
  c.drawImage(tile, x, y, side, side);
}

type Picture = HTMLImageElement | null;

/** Fixed 1200 × 1600 print coordinates, two pixels per unit. Each line has its own box, even on a nine-bout card. */
export function paintPoster(c: CanvasRenderingContext2D, b: ShowBill, proof: boolean, pictures: Picture[]): void {
  const deluxe = b.kind === 'tentpole';
  const ground = deluxe ? '#582a33' : paper, ink = deluxe ? '#f1e6cf' : blue, accent = deluxe ? '#c6a15b' : '#a3302b';
  const rect = (x: number, y: number, w: number, h: number, color = ink) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const rule = (y: number, h = 3, color = ink) => rect(60, y, 1080, h, color);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  // Keep the whole line. Reduce the type before asking the press to condense an exceptionally long name.
  function line(value: string, y: number, size: number, color = ink, width = 1060, face = display, x = 600) {
    if (!value) return;
    const text = face === display ? value.toUpperCase() : value;
    c.font = face.replace('1px', size + 'px');
    const natural = c.measureText(text).width;
    if (natural > width) c.font = face.replace('1px', Math.max(size * 0.65, size * width / natural) + 'px');
    const m = c.measureText(text);
    c.fillStyle = color;
    c.fillText(text, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, width);
  }
  function heading(text: string, y: number) {
    rect(61, y - 2, 333, 4, accent);
    rect(806, y - 2, 333, 4, accent);
    line(text, y, 34, accent, 390);
  }
  rect(0, 0, 1200, 1600, ground);
  for (const [edge, weight] of [[18, 8], [34, 2]] as const) {
    const color = edge === 18 ? ink : accent;
    rect(edge, edge, 1200 - edge * 2, weight, color);
    rect(edge, 1600 - edge - weight, 1200 - edge * 2, weight, color);
    rect(edge, edge, weight, 1600 - edge * 2, color);
    rect(1200 - edge - weight, edge, weight, 1600 - edge * 2, color);
  }

  const mark = proof ? 'Proof' : !b.advertised ? 'Reconstructed' : '';
  rule(58, 65, deluxe ? accent : ink);
  line(b.promotion + ' presents', 90, 43, ground, mark ? 785 : 1030, display, mark ? 496 : 600);
  if (mark) {
    rect(931, 64, 202, 53, ground);
    line(mark, 90, 36, accent, 188, display, 1032);
  }
  if (b.slogan) line(b.slogan, 150, 29, ink, 1050, roman);
  const event = b.event || (deluxe ? 'The Classic' : '');
  if (deluxe) {
    const own = event.startsWith(b.town + ' ') ? event.slice(b.town.length + 1) : event;
    const [first, ...rest] = own.split(' ');
    line(b.town, b.slogan ? 194 : 159, 44);
    line(first!, rest.length ? (b.slogan ? 265 : 238) : 294, rest.length ? (b.slogan ? 95 : 128) : 172, accent);
    if (rest.length) line(rest.join(' '), 355, b.slogan ? 117 : 137);
  } else {
    if (event) line(event, b.slogan ? 197 : 159, 44);
    const top = (b.slogan ? 45 : 0) + (event ? 45 : 0);
    line('Wrestling', 244 + top / 2, 239 - top, accent);
  }
  const date = fromIsoDay(b.date), shift = deluxe ? 62 : 0;
  rule(366 + shift, 5);
  line(dayName(date) + ' night · ' + dateFull(date), 402 + shift, 52);
  line(b.venue.name, 459 + shift, 65, accent);
  line(b.venue.street + ' · ' + b.town, 509 + shift, 30, ink, 1060, roman);

  const [main, semi, ...rest] = b.bouts;
  const billing = (x: BillBout) => [x.attraction && 'Special attraction', x.title, x.stip].filter(Boolean).join(' · ');
  const mainTop = 553 + shift, mainEnd = 980;
  heading('Main event', mainTop);
  if (main) {
    const mid = (mainTop + mainEnd) / 2;
    const portraits = !deluxe && (pictures[0] || pictures[1]);
    const width = portraits ? 515 : 1060;
    if (portraits) {
      if (pictures[0]) printFace(c, pictures[0], 58, mid - 131, 262);
      if (pictures[1]) printFace(c, pictures[1], 880, mid - 131, 262);
    }
    line(billing(main), mainTop + 45, 41, accent);
    const gap = deluxe ? 66 : 82;
    line(main.a, mid - gap, deluxe ? 93 : 110, ink, width);
    line('— vs —', mid, 38, accent, 220, roman);
    line(main.b, mid + gap, deluxe ? 93 : 110, ink, width);
    if (main.premise) line(main.premise, mainEnd - 42, 32, ink, 1050, roman);
  } else line('Main event to be announced', 760, 75);
  const bottom = deluxe ? 1304 : 1339;
  if (semi) {
    heading('Semi-main event', mainEnd);
    const terms = billing(semi);
    let cursor = mainEnd + 26;
    if (terms) { line(terms, cursor + 15, 30, accent); cursor += 34; }
    line(semi.a + '  vs  ' + semi.b, cursor + 33, 65);
    cursor += 69;
    if (semi.premise) { line(semi.premise, cursor + 15, 28, ink, 1060, roman); cursor += 35; }
    if (rest.length) {
      heading(deluxe ? 'Also on the card' : 'Preliminaries', cursor + 23);
      cursor += 48;
      const row = (bottom - cursor - 12) / rest.length;
      for (const [i, bout] of rest.entries()) {
        const y = cursor + row * (i + 0.5);
        const note = [billing(bout), bout.premise].filter(Boolean).join(' · ');
        line(bout.a + '  vs  ' + bout.b, y - (note ? row * 0.21 : 0), Math.min(42, row * (note ? 0.56 : 0.72)));
        if (note) line(note, y + row * 0.27, Math.min(28, row * 0.38), accent);
      }
    }
  } else if (proof && main) line('Supporting bouts to be announced', 1110, 50);
  rule(bottom, 6);
  rule(bottom + 12, 2);
  line('Admission ' + admission(b.price), bottom + 58, 72, accent);
  line('Doors open ' + b.venue.doors + '     ·     First bout ' + b.venue.bell, bottom + 120, 47);
  line('Card subject to change', bottom + 163, 30);
  if (deluxe && pictures[0]) c.drawImage(pictures[0], 450, 1483, 300, 52);
  line('Printed with PAYOFF Wrestling · payoffwrestling.com', 1549, 21, ink, 1000, roman);
}

async function picture(url: string | undefined): Promise<Picture> {
  if (!url) return null;
  const img = new Image();
  img.src = url;
  try { await img.decode(); return img; } catch { return null; }
}

// WebKit adds a camera metadata block to canvas PNGs. Keep only pixels and colour information.
async function publicPng(blob: Blob): Promise<Blob> {
  const data = new DataView(await blob.arrayBuffer());
  const parts = [blob.slice(0, 8)];
  for (let pos = 8; pos + 12 <= data.byteLength;) {
    const end = pos + 12 + data.getUint32(pos);
    const kind = String.fromCharCode(...new Uint8Array(data.buffer, pos + 4, 4));
    if (!['eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(kind)) parts.push(blob.slice(pos, end));
    pos = end;
  }
  return new Blob(parts, { type: 'image/png' });
}

/** A viewer can decline the file or refuse the extension. Never substitute a text download for PNG bytes. */
interface Printer { save(request: { filename: string; data: Uint8Array }): Promise<unknown> }
export async function downloadPoster(b: ShowBill, proof: boolean, art: (string | undefined)[]): Promise<string> {
  try {
    const [pictures] = await Promise.all([Promise.all(art.map(picture)), document.fonts.load(display), document.fonts.load(roman)]);
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    canvas.width = 2400;
    canvas.height = 3200;
    const c = canvas.getContext('2d');
    if (!c) return 'This browser couldn’t prepare the poster.';
    c.scale(2, 2);
    paintPoster(c, b, proof, pictures);
    const raw = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!raw) return 'The printer couldn’t make a PNG. Try again.';
    const png = await publicPng(raw), filename = posterFilename(b);
    const viewer = (window as Window & { claude?: { use?: (name: string) => Promise<Printer | null> } }).claude;
    if (viewer?.use) {
      const printer = await viewer.use('downloads');
      if (!printer) return 'This view can’t save a PNG. Open the game in a browser to download the poster.';
      await printer.save({ filename, data: new Uint8Array(await png.arrayBuffer()) });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(png);
      a.download = filename;
      document.body.append(a);
      try { a.click(); } finally { a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
    }
    return 'Poster saved.';
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'declined' || (err instanceof Error && err.name === 'AbortError')) return 'Download cancelled.';
    if (code === 'rate_limited') return 'Another save is waiting for your answer. Try again in a moment.';
    if (code === 'rejected_extension' || code === 'extension_not_enabled') return 'This view can’t save PNG files. Open the game in a browser to download the poster.';
    return 'The poster couldn’t be saved. Try again or open the game in a browser.';
  }
}
