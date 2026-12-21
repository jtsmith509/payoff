// After pnpm build:web, run e.g. node packages/web/test-browser/shard.cjs 2/5.
const fs = require('node:fs');
const path = require('node:path');
const { compileFunction } = require('node:vm');

const filename = path.join(__dirname, 'smoke.cjs');
const source = fs.readFileSync(filename, 'utf8');
const headings = [...source.matchAll(/^ {2}\/\/ (\d+)\. .+$/gm)];
const close = source.search(/^ {2}await browser\.close\(\);$/m);
if (!headings.length || close < headings.at(-1).index) throw new Error('Cannot locate the smoke.cjs checks and teardown');
if (new Set(headings.map(h => h[1])).size !== headings.length) throw new Error('Duplicate smoke.cjs check number');

const arg = /^([1-9]\d*)\/([1-9]\d*)$/.exec(process.argv[2]);
if (!arg || process.argv.length !== 3 || +arg[1] > +arg[2] || +arg[2] > headings.length) {
  throw new Error('Usage: node packages/web/test-browser/shard.cjs INDEX/TOTAL (1-based, e.g. 2/5)');
}
const index = Number(arg[1]), total = Number(arg[2]);

// Round-robin in file order. Numbers have gaps and can change. Keep every use of
// the week-51 save with its producer, including the Classic/Hard check that needs it.
const blocks = headings.map((h, i) => source.slice(h.index, headings[i + 1]?.index ?? close));
const week51 = blocks.findIndex(block => /\blet week51\b/.test(block));
let script = source.slice(0, headings[0].index);
for (const [i, block] of blocks.entries()) {
  const owner = /\bweek51\b/.test(block) ? week51 : i;
  if (owner < 0) throw new Error('Cannot locate the week51 producer in smoke.cjs');
  if (owner % total + 1 === index) {
    const heading = headings[i][0].slice('  // '.length);
    script += `  startCheck(${JSON.stringify(heading)});` + block.slice(headings[i][0].length);
  } else {
    script += block.replace(/[^\n]+/g, ''); // Keep stack traces on the original lines.
  }
}
script += source.slice(close);

// Run in memory with the suite's own require paths, fixtures and failure handling.
let current;
function startCheck(heading) {
  current = heading;
  console.log('Check ' + heading);
}
const output = {
  ...console,
  log(message, ...rest) {
    if (message.startsWith('FAIL')) console.log(`[check ${current}] ${message}`, ...rest);
    else console.log(message, ...rest);
  },
};
compileFunction(script, ['require', '__dirname', 'startCheck', 'console'], { filename })(require, __dirname, startCheck, output);
