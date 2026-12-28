// The illustration, direction of the pen and word highlights share one clock.
const escapeText = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const part = (p, from = 0, to = 1) => Math.max(0, Math.min(1, (p - from) / (to - from)))
const place = (x, y, svg) => `<g transform="translate(${x} ${y})">${svg}</g>`

// Bind the default stroke to this story so a custom drawing can omit its color.
function strokes(ink) {
  /** Trace in SVG path order. A closed outline gains its wash as the pen comes back around. */
  function path(d, p = 1, color = ink, stroke = 4, fill = 'none') {
    if (p <= 0) { return '' }
    const dash = p < 1 ? `pathLength="1" stroke-dasharray="${p} 2"` : ''
    return `<path d="${d}" ${dash} stroke="${color}" stroke-width="${stroke}" fill="${fill}" fill-opacity="${part(p, .55)}"/>`
  }

  function box(x, y, w, h, p, color = ink, fill = 'none') {
    return place(x, y, path(`M18 0 Q${w * .6} -3 ${w - 16} 0 Q${w} 0 ${w} 17
      L${w - 1} ${h - 16} Q${w} ${h} ${w - 17} ${h} Q${w * .4} ${h + 3} 17 ${h}
      Q0 ${h} 0 ${h - 15} L1 17 Q0 0 18 0Z`, p, color, 3.8, fill))
  }

  // The tip is a separate stroke, drawn only when the shaft reaches its destination.
  function arrow(x, y, tx, ty, p, color = ink) {
    const angle = Math.atan2(ty - y, tx - x) * 180 / Math.PI
    return path(`M${x} ${y}Q${(x + tx) / 2 + 2} ${(y + ty) / 2 - 3} ${tx} ${ty}`, part(p, 0, .8), color, 4)
      + `<g transform="translate(${tx} ${ty}) rotate(${angle})">` + path('M-27 -11L0 0L-26 11', part(p, .8), color, 4) + '</g>'
  }
  return { path, box, arrow }
}

/** Reveal letters in place without shifting the line as it appears. */
function lettering(ctx, ink) {
  let id = 0
  function width(value, size) {
    ctx.font = size + 'px PatrickHand, sans-serif'
    return ctx.measureText(value).width
  }
  function text(value, x, y, size = 64, color = ink, p = 1, room = ctx.canvas.width - 140) {
    if (p <= 0) { return '' }
    const px = Math.min(size, size * room / width(value, size))
    if (px < 32) { throw Error(`Shorten “${value}” to fit the drawing.`) }
    const label = `<text x="${x}" y="${y + .32 * px}" text-anchor="middle" font-size="${px}" fill="${color}">${escapeText(value)}</text>`
    if (p >= 1) { return label }
    const w = width(value, px) + .2 * px
    const key = 'word' + id++
    return `<clipPath id="${key}"><rect x="${x - w / 2}" y="${y - px}" width="${p * w}" height="${px * 2}"/></clipPath>
      <g clip-path="url(#${key})">${label}</g>`
  }
  return { text, width }
}

// Prefer balanced lines. An explicit newline lets the author choose the phrase break.
function lines(value, limit, width) {
  if (value.includes('\n')) {
    const parts = value.split('\n')
    if (parts.length > 2) { throw Error('Limit the cover text to two lines per block.') }
    return parts
  }
  const words = value.trim().split(/\s+/)
  if (words.length === 1 || width(value, 1) <= limit) { return [value] }
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  const widest = pair => Math.max(...pair.map(s => width(s, 1)))
  return splits.reduce((best, pair) => widest(pair) < widest(best) ? pair : best)
}

function cover(story, { text, width, path, ink, accent }) {
  const question = lines(story.question, 8.5, width)
  const topic = lines(story.topic, 5.3, width)
  function block(parts, y, size, max, color) {
    const px = Math.min(size, max / Math.max(...parts.map(s => width(s, 1))))
    return parts.map((line, i) => text(line, 540, y + (i - (parts.length - 1) / 2) * px * 1.06, px, color)).join('')
  }
  const y = topic.length === 1 ? 1608 : 1690
  return block(question, 346, 128, 908, ink) + place(90, 538, story.cover)
    + block(topic, 1440, topic.length === 1 ? 340 : 218, 884, accent)
    + path(`M113 ${y}q109 -4 224 0t207 -2t204 1t215 -1`, 1, accent, 7)
}

/** Play the active page from its first drawing through the current beat. Previous strokes stay put. */
export function setup(makeStory, icons, view, context, palette) {
  const { ink, paper, theme } = palette
  const paint = (light, dark) => theme === 'dark' ? dark : light
  const { width: frameWidth, height: frameHeight } = context.canvas
  const pen = { frameWidth, frameHeight, ...palette, ...lettering(context, ink), ...strokes(ink), part, place, paint }
  const story = makeStory(pen)
  const start = `<title>${escapeText(story.topic)}</title><rect width="${frameWidth}" height="${frameHeight}" fill="${paper}"/>
    <g font-family="PatrickHand, sans-serif" stroke-linecap="round" stroke-linejoin="round">`
  if (view === 'cover') {
    if (!story.cover || !story.question) { throw Error('A cover needs a question and cover artwork.') }
    return { seconds: 1, cues: [], draw: () => start + cover(story, pen) + '</g>' }
  }
  let seconds = 0
  const cues = []
  const beats = story.pages.flatMap(page => page.map((beat, i) => {
    const begin = seconds
    if (!Number.isFinite(beat.seconds) || beat.seconds <= 0) { throw Error('Each beat needs a positive duration.') }
    if (!beat.art && !story.motion) { throw Error('Define art(p) on the beat or motion(seconds) on the story.') }
    seconds += beat.seconds
    // Word times stay relative to the beat even when earlier beats have no caption.
    if (beat.caption?.trim()) {
      cues.push({ start: begin, end: seconds, text: beat.caption.trim(), starts: beat.starts })
    }
    return { ...beat, begin, prior: page.slice(0, i) }
  }))
  function draw(progress) {
    const time = progress * seconds
    const beat = beats.findLast(b => time >= b.begin)
    const local = time - beat.begin
    const p = part(local / beat.seconds)
    const art = beat.prior.map(b => b.art?.(1)).join('') + (beat.art?.(p) ?? '')
    // Draw moving objects once at their current position, even across caption changes.
    const moving = story.motion?.(time) ?? ''
    return start + (story.header ?? '') + art + moving + '</g>'
  }
  return { seconds, cues, draw }
}
