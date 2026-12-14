/**
 * Helpers the two test servers share (test-browser/smoke.cjs and scripts/finish-sheet.cjs), each serving dist/site the
 * way Cloudflare Pages does. Test-only.
 */

/** A `_headers` file's blocks: path line -> { header: value }. Only indented lines under a path belong to it; comments, blank lines and CRs are skipped. */
function parseHeaders(text) {
  const blocks = {};
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (!line.trim() || /^\s*#/.test(line)) continue;
    if (/^\S/.test(line)) { cur = line.trim(); blocks[cur] = {}; continue; }
    const m = line.match(/^\s+([^:]+):\s*(.+)$/);
    if (m && cur) blocks[cur][m[1].trim()] = m[2].trim();
  }
  return blocks;
}

/** decodeURIComponent that answers null for a malformed escape (a request must get a 404, not crash the server). */
function safeDecode(s) {
  try { return decodeURIComponent(s); } catch { return null; }
}

module.exports = { parseHeaders, safeDecode };
