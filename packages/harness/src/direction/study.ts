import { mkdirSync } from 'node:fs';
import { record } from './archive';
const parent = 'out/direction-study';
mkdirSync(parent, { recursive: true });
const { dir, report } = await record(parent);
const { weeks, items, relations, bouts, ledger, events } = report;
console.log('WH14 verified', dir, { weeks, items, relations, bouts, ledger, events });
