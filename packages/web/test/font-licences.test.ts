import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { fontLicences } from '../scripts/font-licences';

it('preserves the notice of every font and shares only identical full terms', () => {
  const files = ['public-sans', 'cutive-mono'].map(pkg => readFileSync(join(__dirname, '../node_modules/@fontsource', pkg, 'LICENSE'), 'utf8').trim());
  const text = fontLicences(files);
  for (const file of files) {
    const at = file.indexOf('SIL OPEN FONT LICENSE');
    expect(text).toContain(file.slice(0, at).split('-----')[0]!.trim());
    expect(text).toContain(file.slice(at));
  }
  expect(text.match(/SIL OPEN FONT LICENSE/g)).toHaveLength(1);
  const other = files[0] + '\nDifferent terms.';
  expect(fontLicences([...files, other]).match(/SIL OPEN FONT LICENSE/g)).toHaveLength(2);
  expect(fontLicences(['Another licence without an OFL heading'])).toContain('Another licence without an OFL heading');
});
