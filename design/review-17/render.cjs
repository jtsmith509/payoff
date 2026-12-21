// From the root, with the web dependencies and Chromium installed:
// CHROMIUM_PATH=/usr/bin/chromium node design/review-17/render.cjs
// Omit CHROMIUM_PATH for Playwright's own Chromium. No server or game build needed.
const path = require('node:path')
const { readFileSync } = require('node:fs')
const { chromium } = require('playwright')
const sharp = require('../../packages/web/node_modules/sharp')

const root = path.resolve(__dirname, '../..')
const views = ['calendar', 'reserve', 'card', 'review', 'town', 'pause']
const widths = new Map([[1280,960], [390,844], [320,568], [360,800], [430,932], [768,1024], [840,900], [841,900], [1024,768]])
const captures = new Map([[1280, 'desktop'], [390, 'phone']])

// Measure the button, including its full label, even if the text itself is short.
function inspect() {
  const errors = []
  const buttons = [...document.querySelectorAll('button')].filter(el => el.getClientRects().length)
  const label = el => el.textContent.trim().slice(0, 40)
  const paper = document.querySelector('.paper')
  const dock = document.querySelector('footer')
  if (dock.clientHeight && paper.getBoundingClientRect().bottom > dock.getBoundingClientRect().top)
    errors.push('Dock covers the paper')
  const primary = buttons.filter(el => el.classList.contains('primary'))
  if (primary.length !== 1) errors.push('Expected a single primary action')
  if (document.documentElement.scrollWidth > innerWidth) errors.push('Horizontal scroll')
  let target = Infinity
  for (const [i, el] of buttons.entries()) {
    const r = el.getBoundingClientRect()
    target = Math.min(target, r.width, r.height)
    if (r.width < 44 || r.height < 44) errors.push('Small target ' + label(el))
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
      errors.push('Overflow in ' + label(el))
    // Compare targets on the same scrolling surface. Separately check that each
    // control on the paper can actually be brought into view above the dock.
    if (paper.contains(el) && dock.clientHeight) {
      el.scrollIntoView({block:'center'})
      const rect = el.getBoundingClientRect()
      if (!el.contains(document.elementFromPoint(rect.x + rect.width/2,rect.y + rect.height/2)))
        errors.push('Cannot reach ' + label(el))
      paper.scrollTop = 0
    }
    for (const other of buttons.slice(i + 1)) {
      if (paper.contains(el) !== paper.contains(other)) continue
      const t = other.getBoundingClientRect()
      if (Math.min(r.right,t.right) > Math.max(r.left,t.left) && Math.min(r.bottom,t.bottom) > Math.max(r.top,t.top))
        errors.push('Targets overlap ' + label(el) + ' / ' + label(other))
    }
  }
  const badFonts = [...document.fonts].filter(font => font.status === 'error')
  if (badFonts.length || document.fonts.size !== 7) errors.push('Missing font')
  return { errors, target }
}

// Use actual text line boxes. The companion capture keeps the grain, rules, tints and
// backgrounds intact and removes just the glyphs, so antialiasing cannot alter a sample.
function textBoxes() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const boxes = []
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim() || node.parentElement.closest('script')) continue
    range.selectNodeContents(node)
    const color = getComputedStyle(node.parentElement).color.match(/\d+/g).map(Number)
    for (const {left,top,right,bottom} of range.getClientRects()) {
      if (right > left) boxes.push({left,top,right,bottom,color,text:node.data.trim()})
    }
  }
  return boxes
}

const linear = Array.from({length:256}, (_, i) => {
  const c = i / 255
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
})
const luminance = (r,g,b) => .2126 * linear[r] + .7152 * linear[g] + .0722 * linear[b]

async function contrast(page) {
  await page.addStyleTag({content:'body { height:auto } .paper { flex:auto; overflow:visible }'})
  const boxes = await page.evaluate(textBoxes)
  // A line box can touch a pencilled circle at the corners. Use the difference
  // between two solid fills to find glyph pixels independently of the ink colour.
  async function sample(fill) {
    await page.addStyleTag({content:'* { -webkit-text-fill-color:' + fill + ' !important; text-decoration-color:transparent !important }'})
    const png = await page.screenshot({fullPage:true})
    return sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true})
  }
  const black = await sample('black')
  const white = await sample('white')
  const {data, info} = await sample('transparent')
  let min = Infinity
  let where
  for (const {left,top,right,bottom,color,text} of boxes) {
    const ink = luminance(...color)
    for (let y = Math.ceil(top); y < Math.floor(bottom); y++) {
      for (let x = Math.ceil(left); x < Math.floor(right); x++) {
        const k = (y * info.width + x) * 3
        if (black.data[k] === white.data[k]) continue
        const bg = luminance(data[k], data[k+1], data[k+2])
        const ratio = (Math.max(bg,ink) + .05) / (Math.min(bg,ink) + .05)
        if (ratio < min) { min = ratio; where = {text, x, y} }
      }
    }
  }
  if (!Number.isFinite(min) || min < 4.5) throw Error(JSON.stringify({min,where}))
  return min
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  const failures = []
  try {
    console.log('Chromium', browser.version())
    for (const colorScheme of ['light','dark']) {
      let min = Infinity, target = Infinity
      for (const [width,height] of widths) {
        const page = await browser.newPage({
          viewport:{width,height}, deviceScaleFactor:1, colorScheme, hasTouch:width <= 760, reducedMotion:'reduce'
        })
        page.on('pageerror', err => failures.push(err.message))
        page.on('requestfailed', r => failures.push(r.url()))
        await page.route('**/*', route => {
          const {origin, pathname} = new URL(route.request().url())
          const file = path.resolve(root, '.' + pathname)
          if (origin !== 'https://study.test' || !file.startsWith(root + path.sep)) return route.abort()
          return route.fulfill({path:file})
        })
        for (const view of views) {
          const tag = [view, width, colorScheme].join(' ')
          await page.goto('https://study.test/design/review-17/sheets.html?view=' + view)
          await page.evaluate(() => document.fonts.ready)
          const result = await page.evaluate(inspect)
          target = Math.min(target, result.target)
          failures.push(...result.errors.map(msg => tag + ' ' + msg))
          if (!captures.has(width)) continue
          const out = path.join(__dirname, 'proposed', [view, captures.get(width), colorScheme].join('-') + '.png')
          await page.screenshot({path:out})
          const png = readFileSync(out)
          if (png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) failures.push(tag + ' size')
          try { min = Math.min(min, await contrast(page)) }
          catch (e) { failures.push(tag + ' contrast ' + e.message) }
        }
        await page.close()
      }
      console.log(colorScheme, 'minimum target dimension', target, 'px, minimum text contrast', min.toFixed(3))
    }
  } finally {
    await browser.close()
  }
  if (failures.length) throw Error(failures.join('\n'))
}
run().catch(e => { console.error(e); process.exitCode = 1 })
