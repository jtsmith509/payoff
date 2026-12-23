import { h } from './dom';

/** The frame and the page ship in two inline sheets (I434). Change only the type, once,
 * including responsive rules that may become active later. Keep em and inherited
 * sizes relative to their parent. A rem follows the reader's browser preference. */
function relativeType(rules: CSSRuleList): void {
  for (const rule of rules) {
    if (rule instanceof CSSGroupingRule) relativeType(rule.cssRules);
    if (!(rule instanceof CSSStyleRule)) continue;
    const style = rule.style;
    // A font shorthand containing var() has no individual longhands until computed.
    const key = style.fontSize ? 'font-size' : 'font';
    const value = style.getPropertyValue(key);
    if (!value) continue;
    const scaled = value.replace(/([\d.]+)(px|rem|vw|svh|cqi)\b/g, (size, n: string, unit: string) =>
      `calc(${unit === 'px' ? Number(n) / 16 + 'rem' : size} * var(--type-scale))`);
    if (value !== scaled) style.setProperty(key, scaled, style.getPropertyPriority(key));
  }
}

function choice(key: string, values: string[]) {
  const storageKey = 'payoff-' + key;
  let current = values[0]!;
  let temporary = false;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved && values.includes(saved)) current = saved;
  } catch { temporary = true; }
  const apply = () => {
    if (current === values[0]) delete document.documentElement.dataset[key];
    else document.documentElement.dataset[key] = current.toLowerCase();
  };
  apply();
  return {
    temporary: () => temporary,
    row(label: string, example: HTMLElement, refresh: (id: string) => void) {
      return h('div', { class: 'set-row reading', role: 'group', 'aria-labelledby': key + '-name' },
        h('div', { class: 'set-text' }, h('span', { class: 'set-name', id: key + '-name' }, label), example),
        h('div', { class: 'reading-choices' }, values.map(value => {
          const id = key + '-' + value.toLowerCase();
          return h('button', { id, 'aria-pressed': String(value === current), onclick: () => {
            current = value;
            apply();
            try { localStorage.setItem(storageKey, value); temporary = false; } catch { temporary = true; }
            refresh(id);
          } }, value);
        })));
    },
  };
}

export function readingSettings() {
  for (const { sheet } of document.querySelectorAll('style')) if (sheet) relativeType(sheet.cssRules);
  const text = choice('text', ['Standard', 'Large', 'Largest']);
  const tables = choice('tables', ['Comfortable', 'Compact']);

  // Firefox can leave a focused button partly behind the dock even with scroll
  // padding. After native focus scrolling, reveal only the portion still covered.
  document.addEventListener('focusin', ({ target }) => {
    if (!document.documentElement.dataset.text || !(target instanceof HTMLElement) ||
      target.closest('dialog, .week-dock') || !target.matches('button, a, input, select, textarea, summary, [tabindex="0"]')) return;
    requestAnimationFrame(() => {
      if (target !== document.activeElement) return;
      const dock = document.querySelector('.week-dock:not([hidden])');
      if (!dock) return;
      const bottom = dock.getBoundingClientRect().top - 8;
      const box = target.getBoundingClientRect();
      if (box.height <= bottom && box.bottom > bottom) window.scrollBy({ top: box.bottom - bottom, behavior: 'instant' });
    });
  });
  return {
    temporary: () => text.temporary() || tables.temporary(),
    rows: (refresh: (id: string) => void) => [
      text.row('Text size', h('span', { id: 'text-example', class: 'note' }, 'The bell rings at eight.'), refresh),
      tables.row('Tables', h('table', { id: 'table-example', 'aria-label': 'Example gate' },
        h('tbody', {}, h('tr', {}, h('td', {}, 'Paid'), h('td', { class: 'r' }, '1,250')))), refresh),
    ],
  };
}
