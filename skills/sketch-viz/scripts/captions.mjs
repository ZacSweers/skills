// Captions use scene seconds, so changing the playback duration also retimes the highlights.
const escapeText = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Keep deliberate line breaks. Otherwise balance two lines by measured width.
function wrap(text, measure, room) {
  const lines = text.trim().split('\n').map(line => line.trim().replace(/\s+/g, ' '))
  if (lines.length > 2 || lines.some(line => !line)) { throw Error('Use one or two nonempty lines per caption.') }
  const [line] = lines
  if (lines.length === 2 || measure(line) <= room) { return lines }
  let best = lines
  let widest = Infinity
  for (let i = line.indexOf(' '); i >= 0; i = line.indexOf(' ', i + 1)) {
    const pair = [line.slice(0, i), line.slice(i + 1)]
    const width = Math.max(...pair.map(measure))
    if (width < widest) {
      best = pair
      widest = width
    }
  }
  return best
}

/** Lay out the entire cue once. Each frame changes only the ink on the words. */
export function setupCaptions(cues, context, options) {
  const { mode, width, height, family, spoken, upcoming } = options
  if (mode === 'off' || mode === 'track') { return () => '' }
  if (!['highlight', 'plain'].includes(mode)) { throw Error('Unknown caption mode: ' + mode) }
  const portrait = height > width
  const size = options.size ?? (portrait ? 64 : 36)
  const y = options.y ?? (!portrait ? 1026 : options.story ? 1438 : 1730)
  if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(y) || y < 0 || y > height) {
    throw Error('Choose a positive caption size and a center within the frame.')
  }
  const room = width - (portrait ? 156 : 192)
  const font = family + ', sans-serif'
  const measure = value => context.measureText(value).width

  const layouts = cues.map(({ start, end, text, starts }, i) => {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= end || (i && start < cues[i - 1].end)) {
      throw Error('Use increasing, nonoverlapping caption intervals in seconds.')
    }
    if (typeof text !== 'string' || !text.trim()) { throw Error('Each caption needs text.') }
    context.font = size + 'px ' + font
    const lines = wrap(text, measure, room)
    const px = Math.min(size, size * room / Math.max(...lines.map(measure)))
    if (px < Math.min(size, portrait ? 52 : 30)) { throw Error('Split this long caption into shorter cues: ' + text) }

    const words = text.trim().split(/\s+/).length
    const duration = end - start
    const times = starts ?? Array.from({ length: words }, (_, n) => n / words * duration * .9)
    if (mode === 'highlight' && (!Array.isArray(times) || times.length !== words ||
      times.some((s, n) => !Number.isFinite(s) || s < 0 || s >= duration || (n && s < times[n - 1])))) {
      throw Error('Supply one increasing start time per word within the cue.')
    }

    context.font = px + 'px ' + font
    let n = 0
    const rows = lines.map((line, index) => {
      const baseline = y + px * (.32 + (index - (lines.length - 1) / 2) * 1.22)
      const bounds = context.measureText(line)
      if (baseline < bounds.actualBoundingBoxAscent || baseline + bounds.actualBoundingBoxDescent > height) {
        throw Error('Move the caption center or reduce its size to keep it in the frame.')
      }
      const tokens = line.split(' ').map(word => ({ value: escapeText(word), at: start + times[n++] }))
      return { baseline, tokens }
    })
    return { start, end, px, rows }
  })

  return time => {
    const cue = layouts.findLast(c => time >= c.start)
    if (!cue || time >= cue.end) { return '' }
    const rows = cue.rows.map(({ baseline, tokens }) => {
      const spans = tokens.map(({ value, at }) => {
        const color = mode === 'plain' || time >= at ? spoken : upcoming
        return `<tspan fill="${color}">${value}</tspan>`
      })
      return `<text x="${width / 2}" y="${baseline}">${spans.join(' ')}</text>`
    })
    return `<g font-family="${font}" font-size="${cue.px}" text-anchor="middle">${rows.join('')}</g>`
  }
}
