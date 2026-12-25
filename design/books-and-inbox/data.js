// One real week of a Road to December career (opening 2), as the game saved it. See README.md.
const NIGHTS = [
  { id: 'mil', town: 'Millbrook', hall: 'Millbrook Armory', day: 'Tues. Oct. 21', sold: 1539, seats: 2500, since: 51, price: 2.25, gate: 3462.75, con: 384.75, pool: 1685.92, rent: 675, net: 1223.92, fc: [1323, 1817, 'As forecast'], stock: '#cfdcbd' },
  { id: 'fai', town: 'Fairview', hall: 'Fairview Sports Arena', day: 'Wed. Oct. 22', sold: 1052, seats: 1800, since: -12, price: 2.25, gate: 2367, con: 263, pool: 1152.43, rent: 486, net: 728.91, fc: [703, 966, 'Above'], stock: '#efd58c' },
  { id: 'ced', town: 'Cedar Falls', hall: 'Cedar Falls Legion Hall', day: 'Thurs. Oct. 23', sold: 685, seats: 1200, since: 181, price: 2.25, gate: 1541.25, con: 171.25, pool: 750.39, rent: 324, net: 375.45, fc: [422, 579, 'Above'], stock: '#eebb9f' },
  { id: 'lon', town: 'Lone Pine', hall: 'Lone Pine Grange Hall', day: 'Fri. Oct. 24', sold: 239, seats: 600, since: 83, price: 2.25, gate: 537.75, con: 59.75, pool: 261.82, rent: 162, net: -88.98, fc: [146, 200, 'Above'], stock: '#bcd0d8' },
  { id: 'por', town: 'Port Quinlan', hall: 'Port Quinlan Memorial Hall', day: 'Sat. Oct. 25', sold: 4000, seats: 4000, big: true, price: 2, gate: 8000, con: 1000, pool: 3894.98, rent: 1080, net: 3762.36, stock: '#f5ecd2' },
];
const TRAVEL = 162.66, PRODUCTION = 100;
const WEEKS = [
  { w: 43, span: 'Oct. 20–25', paid: 7515, gate: 15909, net: 2734, note: 'full house Sat.', big: true },
  { w: 42, span: 'Oct. 13–18', paid: 7212, gate: 16227, net: 2822, note: 'full house Mon.' },
  { w: 41, span: 'Oct. 6–11', paid: 6561, gate: 14762, net: 1908 },
  { w: 40, span: 'Sept. 29–Oct. 4', paid: 6648, gate: 14958, net: 635, note: 'full house Mon.' },
];
const CHECKS = [
  { no: 1041, legal: 'Sam Hale', ring: '“Sunny” Sam Hale', total: 1427.78, words: 'One thousand four hundred twenty-seven and 78/100', g: 73, main: true, n: [294.88, 201.57, 131.25, 45.80, 681.28] },
  { no: 1051, legal: 'Gil Boyle', ring: '“Red” Gil Boyle', total: 1412.57, words: 'One thousand four hundred twelve and 57/100', g: 65, main: true, n: [293.32, 200.50, 130.55, 45.55, 677.65] },
  { no: 1049, legal: 'Curt Stroud', ring: 'The Midnight Condor', total: 1021.77, words: 'One thousand twenty-one and 77/100', g: 110, n: [198.46, 135.66, 88.33, 30.82, 458.50] },
  { no: 1050, legal: 'Earl Radford', ring: '“Flash” Earl Radford', total: 1008.75, words: 'One thousand eight and 75/100', g: 211, n: [173.64, 118.69, 77.29, 26.97, 401.16] },
];
const usd = (n, plus) => (n < 0 ? '−' : plus ? '+' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = (n, plus) => (n < 0 ? '−' : plus ? '+' : '') + '$' + Math.abs(n).toLocaleString('en-US');
const num = (n) => n.toLocaleString('en-US');
const signed = (n) => (n < 0 ? '−' : '+') + Math.abs(n);
