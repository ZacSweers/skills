// Keep data geometry exact and draw the pen marks freehand in either orientation.
const escapeText = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const ramp = (t, start, span) => Math.max(0, Math.min(1, (t - start) / span))
const ease = x => x * x * (3 - 2 * x)
const group = (opacity, body) => opacity <= 0 ? '' : `<g opacity="${opacity}">${body}</g>`
const path = (d, color, width, extra = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${extra}/>`
const dot = (x, y, r, fill, line = 'none', width = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="${width}"/>`
const guide = (x, y, w, color) => path(`M${x} ${y}h${w}`, color, 2.4, 'stroke-dasharray="7 12"')
const reveal = amount => `pathLength="1" stroke-dasharray="${amount} 2"`

/** Catch ambiguous input before spending time on a movie. */
function validate(data, icons, view) {
  const maxRows = 5
  const { rows, title, symbol, relativeTo, focus, decimals, change } = data
  if (!title?.trim() || !Array.isArray(rows) || !rows.length || rows.length > maxRows) {
    throw Error(`Provide a title and 1 to ${maxRows} rows.`)
  }
  if (change != null && !['absolute', 'percent'].includes(change)) { throw Error('Use absolute or percent for change.') }
  if (decimals != null && (!Number.isInteger(decimals) || decimals < 0 || decimals > 6)) {
    throw Error('decimals must be an integer from 0 to 6.')
  }
  if (data.comparisonDecimals != null && (!Number.isInteger(data.comparisonDecimals) || data.comparisonDecimals < 0 || data.comparisonDecimals > 6)) {
    throw Error('comparisonDecimals must be an integer from 0 to 6.')
  }
  const labels = new Set()
  for (const { label, values, icon } of rows) {
    if (!label?.trim() || labels.has(label)) { throw Error('Each row needs a unique label.') }
    labels.add(label)
    if (!Array.isArray(values) || values.length < (view === 'bars' ? 1 : 2) || !values.every(Number.isFinite)) {
      throw Error(`${label} needs finite numeric values. Trends need at least two observations.`)
    }
    if (view !== 'trend' && values.at(-1) < 0) { throw Error('Bars require nonnegative ending values.') }
    if (view !== 'bars' && change === 'percent' && values[0] <= 0) { throw Error('Use absolute change for nonpositive starts.') }
    if (icon && !Object.hasOwn(icons, icon)) { throw Error('Unknown icon: ' + icon) }
  }
  if (symbol && !Object.hasOwn(icons, symbol)) { throw Error('Unknown title symbol: ' + symbol) }
  if (focus != null && !labels.has(focus)) { throw Error('focus must match a row label.') }
  if (view !== 'trend' && relativeTo != null && !(rows.find(r => r.label === relativeTo)?.values.at(-1) > 0)) {
    throw Error('relativeTo must name a row with a positive final value.')
  }
}

// Fit to the actual glyphs. Reject unreadable labels instead of clipping or wrapping them.
function lettering(context, ink) {
  function width(text, size) {
    context.font = size + 'px Excalifont, sans-serif'
    return context.measureText(text).width
  }
  function fit(text, size, room) {
    const adjusted = Math.min(size, size * room / width(text, size))
    if (adjusted < Math.min(30, size)) { throw Error(`Shorten “${text}” or rescale the units to fit.`) }
    return adjusted
  }
  function text(value, x, y, size, color = ink, room = Infinity, anchor = 'middle', weight = 0.011) {
    const px = fit(value, size, room)
    return `<text x="${x}" y="${y + px * .32}" font-size="${px}" text-anchor="${anchor}"
      fill="${color}" stroke="${color}" stroke-width="${px * weight}">${escapeText(value)}</text>`
  }
  function bottom(value, size) {
    context.font = size + 'px Excalifont, sans-serif'
    return .32 * size + context.measureText(value).actualBoundingBoxDescent
  }
  return { text, width, fit, bottom }
}

// Paint a translucent wash with fixed diagonal pencil strokes, clipped to the plotted area.
function hatch(id, { color, tint }, d, dense) {
  const size = dense ? 10 : 16
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}"
    patternTransform="rotate(${dense ? 43 : 27})">
    <rect width="100%" height="100%" fill="${tint}"/>
    <path d="M4 -1V${size + 1}" stroke="${color}" stroke-width="${dense ? 3.2 : 2.6}" opacity=".50"/></pattern>
    <path d="${d}" fill="url(#${id})"/>`
}

/** Draw the annotations last so that the comparison has time to settle. */
function answer(type, value, row, emphasis, progress) {
  const { text, width, fit, color, ink, labelY: y, portrait } = row
  const x = portrait ? 835 : type === 'value' ? 1710 : 1688
  const size = fit(value, portrait ? 54 : type === 'ratio' ? 66 : 62, 244)
  const half = width(value, size) / 2
  // Leave room for descenders in units like "pp".
  const extra = Math.max(0, row.bottom(value, size) - 25)
  const label = text(value, x, y, size, type === 'ratio' ? ink : color, Infinity, 'middle', .029)
  let mark = ''
  if (progress > 0 && emphasis) {
    const r = half + 41
    const height = (portrait ? .8 : 1) + extra / 85
    mark = `<g transform="translate(${x} ${y + extra * .55}) rotate(-4) scale(1 ${height})">` +
      path(`M${r * .43} -52 C${r} -47 ${r * 1.32} 7 ${r * .72} 39
        C${r * .34} 62 ${-r * .78} 64 ${-r} 13 C${-r * 1.23} -45 ${-r * .35} -68 ${r * .45} -48`, color, 4.5, reveal(progress)) + '</g>'
  } else if (progress > 0) {
    mark = path(`M${x - half} ${y + 41 + extra}q${half} -8 ${2 * half} -5`, row.guide, 6, reveal(progress))
  }
  return group(.5 + .5 * progress, label) + mark
}

/** Advance along the horizontal axis. The fill ends at the pen and returns to the opening value. */
function trend(row, time, scale, absolute, focus) {
  const { y, i, color, ink, paper, muted, text, values, diffs, start, end, amount } = row
  const [startX, x, w] = row.portrait ? [161, 306, 468] : [574, 706, 560]
  const center = (Math.max(...diffs) + Math.min(...diffs)) / 2
  const points = diffs.map((v, n) => [x + w * n / (values.length - 1), y - (v - center) * scale])
  const base = points[0][1]
  const p = ease(ramp(time, -.26 + .09 * i, 6.04))
  const k = p * (points.length - 1)
  const last = Math.floor(k)
  const next = points[Math.min(last + 1, points.length - 1)]
  const tx = x + w * p
  const ty = points[last][1] + (next[1] - points[last][1]) * (k - last)
  const line = pts => 'M' + pts.join('L')
  const segment = line([...points.slice(0, last + 1), [tx, ty]])
  const marker = (pt, n) => (n === 0 || n === points.length - 1)
    ? dot(...pt, 9.5, paper, color, 7)
    : points.length <= 24 ? dot(...pt, 8, color, paper, 2.5) : ''
  const delta = diffs.at(-1)
  const percent = Math.abs(delta * 100)
  const change = absolute ? amount(Math.abs(delta), true) : row.comparison(percent) + '%'
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : ''
  const marks = ramp(time, 5.9 + i * .17, .62)
  let plot = guide(x, base, w, row.guide)
  if (p < 1) {
    plot += group(.24, path(line(points), color, 7) + points.map(marker).join(''))
  }
  plot += hatch('line' + i, row, segment + `V${base}H${x}Z`, false) + path(segment, color, 8)
  plot += points.slice(0, last + 1).map(marker).join('')
  if (p < 1) {
    plot += group(.4, dot(tx, ty, 22, color)) + dot(tx, ty, 9, paper, color, 7)
  }
  return text(amount(values[0]), startX, y - (start ? 19 : 0), 55, ink, 218)
    + text(start, startX, y + 43, 31, muted, 215)
    + plot + text(amount(values.at(-1)), row.endX, y - (end ? 19 : 0), 55, color, 218)
    + text(end, row.endX, y + 43, 31, muted, 215)
    + answer('change', sign + change, row, focus, marks)
}

/** Map all final values to one zero-based axis. Never give zero a visible bar. */
function bars(row, time, max, denominator, focus) {
  const { text, color, i, y, amount, values } = row
  const value = values.at(-1)
  const [x, w] = row.portrait ? [70, denominator ? 704 : 940] : [472, denominator ? 804 : 1090]
  const h = 78
  const length = max ? w * value / max * ease(ramp(time, .23 + .08 * i, 2.06)) : 0
  const bend = Math.min(4, length / 4)
  const d = `M0 4Q0 0 ${bend} 0 Q${length * .47} -2 ${length - bend} 0 Q${length} 0 ${length} 4
    V${h - 3}Q${length} ${h} ${length - bend} ${h}
    Q${length / 2} ${h + 2} ${bend} ${h}Q0 ${h} 0 ${h - 4}Z`
  let plot = guide(x + length, y, w - length, row.guide)
  if (length > 0) {
    plot += `<g transform="translate(${x} ${y - h / 2})">` + hatch('bar' + i, row, d, true)
      + path(d, color, Math.min(5, length / 2)) + '</g>'
  }
  const marks = ramp(time, 2.03 + i * .11, .63)
  if (!denominator) { return plot + answer('value', amount(value), row, focus, marks) }
  const ratio = value / denominator
  const multiple = row.comparison(ratio)
  return plot + text(amount(value), row.endX, y, 61, color, 220)
    + answer('ratio', multiple + '×', row, focus, marks)
}

// Icons inherit the outline and inset colors. Each symbol uses currentColor for its tint.
const iconPaint = ({ color, tint, iconTint, ink, inset }) => `color="${iconTint ?? tint}" stroke="${iconTint ? ink : color}" fill="${inset}"`

// The title, symbols and labels stay in place while the data columns change.
function heading(data, icons, pen, time, stamp) {
  const { title, symbol, note = '', end = '' } = data
  const { fit, text, width, ink, inset, muted, marker, portrait } = pen
  const x = symbol ? 205 : 90
  // In portrait, the note and date share a second line below the title.
  const noteWidth = note ? width(note, fit(note, 46, 412)) + 94 : 0
  const noteX = portrait ? 88 : 1816 - noteWidth
  const noteY = portrait ? 198 : 106
  const room = portrait ? 1004 - x : noteX - x - 48 - (stamp != null && end ? 270 : 0)
  const size = fit(title, 78, room)
  const right = x + width(title, size)
  const left = right - width(title.trim().split(/\s+/).at(-1), size)
  const underline = path(`M${left} ${102 + .76 * size}Q${(left + right) / 2} ${102 + .70 * size} ${right + 6} ${102 + .69 * size}`,
    marker, .105 * size, reveal(ramp(time, -.054, .38)))
  let body = symbol ? `<g transform="translate(88 57) scale(.92)" ${iconPaint(pen)}>${icons[symbol]}</g>` : ''
  body += underline + text(title, x, 101, size, ink, room, 'start', .03)
  if (stamp != null && end) { body += group(stamp, text(end, portrait ? 1004 : noteX - 40, noteY, 36, muted, 260, 'end')) }
  if (note) {
    body += `<g transform="translate(${noteX} ${noteY - 32}) rotate(-3 30 30)">
      <path d="M2 12Q1 6 6 6H56Q62 6 62 12V56Q62 60 57 60H6Q2 60 2 56Z" fill="${inset}" stroke="${ink}" stroke-width="4"/>
      <path d="M4 8H60V22H4Z" fill="${ink}"/>` + path('M2 22H62M16 0V13M48 0V13M23 33L41 33L30 52M27 43L38 43', ink, 4) + '</g>'
      + text(note, portrait ? 182 : 1822, noteY, 46, ink, 412, portrait ? 'start' : 'end')
  }
  return body
}

function identity(row, icons, flash) {
  const { icon, label, labelY: y, color, ink, i, text, portrait } = row
  const picture = icon ? icons[icon] : dot(50, 50, 39, row.paper, color, 7) + text(i + 1, 50, 50, 52, ink)
  const scale = portrait ? .92 : 1.1
  return `<g ${iconPaint(row)} transform="translate(85 ${y - 50 * scale}) scale(${scale})">${picture}`
    + group(flash, path('M0 20l-11 -9M10 10L5 -4M-5 33l-14 -1', color, 4)) + '</g>'
    + text(label, 214, y, 54, ink, portrait ? 410 : 226, 'start', .018)
}

/** Generate one complete frame from normalized time, with no frame-to-frame random jitter. */
export function setup(data, icons, view, context, palette) {
  const { ink, paper, marker, series: paints, wash } = palette
  validate(data, icons, view)
  const { rows, relativeTo, focus, prefix = '', suffix = '', decimals } = data
  const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals ?? 0, maximumFractionDigits: decimals ?? 6 })
  const amount = (v, difference) => (v < 0 ? '−' : '') + prefix + number.format(Math.abs(v))
    + (difference && suffix === '%' ? ' pp' : suffix)
  const rounded = new Intl.NumberFormat('en-US', { maximumFractionDigits: data.comparisonDecimals ?? 1 })
  // Preserve the direction of small differences that would otherwise display as zero.
  const comparison = v => v > 0 && rounded.format(v) === '0' ? String(+v.toPrecision(2)) : rounded.format(v)
  const absolute = data.change === 'absolute' || rows.some(r => r.values[0] <= 0)
  const portrait = context.canvas?.height > context.canvas?.width
  const [width, height] = portrait ? [1080, 1920] : [1920, 1080]
  const pen = { ...palette, ...lettering(context, ink), portrait }
  const primary = { color: marker, tint: wash.accent }
  const neutral = { color: palette.muted, tint: wash.neutral }
  // When the colors identify series, unassigned rows stay neutral even when circled.
  const bySeries = rows.some(row => row.color !== undefined)
  // Stack the label and comparison above each portrait plot. Leave room below for two caption lines.
  const gap = portrait ? Math.min(430, 1370 / rows.length) : Math.min(306, 800 / rows.length)
  // Keep the pen tip clear of the comparison circle, including units with descenders.
  const plotHeight = Math.min(124, portrait ? gap - 196 : gap * .60)
  const labelOffset = portrait ? 88 + plotHeight / 2 : 0
  const series = rows.map((r, i) => {
    let paint = neutral
    if (r.color !== undefined) {
      if (typeof r.color !== 'string' || !Object.hasOwn(paints, r.color)) {
        throw Error(`Choose a color for ${r.label} from ${Object.keys(paints).join(', ')}.`)
      }
      paint = paints[r.color]
    }
    const y = (portrait ? 994 : 590) + (i - (rows.length - 1) / 2) * gap
    return {
      ...pen, ...paint, i, amount, comparison,
      label: r.label, icon: r.icon, values: r.values,
      y, labelY: y - labelOffset, endX: portrait ? 919 : 1402,
      start: r.start ?? data.start ?? '', end: r.end ?? data.end ?? '',
      diffs: r.values.map(v => (v - r.values[0]) / (absolute ? 1 : r.values[0])),
    }
  })
  const span = Math.max(...series.map(r => Math.max(...r.diffs) - Math.min(...r.diffs)))
  const scale = plotHeight / (span || 1)
  const biggest = Math.max(...series.map(r => Math.abs(r.diffs.at(-1))))
  const trendFocus = focus ?? series.find(r => Math.abs(r.diffs.at(-1)) === biggest).label
  const max = Math.max(...series.map(r => r.values.at(-1)))
  const denominator = series.find(r => r.label === relativeTo)?.values.at(-1)
  const barFocus = relativeTo ?? focus ?? series.find(r => r.values.at(-1) === max).label
  const headingPen = { ...pen, ...primary }
  // Only single-color charts move the accent when the focus changes.
  const plot = (row, selected) => selected && !bySeries ? { ...row, ...primary } : row
  function draw(progress) {
    const time = progress * { trend: 8, bars: 5.5, both: 14 }[view]
    const barTime = view === 'both' ? time - 8.46 : time
    const stamp = view === 'trend' ? null : view === 'bars' ? 1 : ramp(time, 8.1, .5)
    let svg = `<title>${escapeText(data.title)}</title><rect width="${width}" height="${height}" fill="${paper}"/>
      <g font-family="Excalifont, sans-serif" stroke-linecap="round" stroke-linejoin="round">`
    svg += heading(data, icons, headingPen, time, stamp)
    for (const row of series) {
      const out = view === 'trend' ? 1 : 1 - ease(ramp(time, 8 + row.i * .15, .43))
      const enter = view === 'bars' ? 1 : ease(ramp(barTime, row.i * .15, .43))
      // Mark the largest change, then give each icon a brief flick as its bar starts.
      const highlight = row.label === trendFocus && view !== 'bars' ? ramp(time, 5.95, .25) * out : 0
      const age = barTime - row.i * .12
      const flick = view === 'trend' ? 0 : ramp(age, .36, .16) * (1 - ramp(age, .81, .27))
      svg += identity(row, icons, Math.max(highlight, flick))
      if (view !== 'bars' && out > 0) {
        const selected = row.label === trendFocus
        svg += group(out, trend(plot(row, selected), time, scale, absolute, selected))
      }
      if (view !== 'trend' && enter > 0) {
        const selected = row.label === barFocus
        svg += group(enter, bars(plot(row, selected), barTime, max, denominator, selected))
      }
    }
    return svg + '</g>'
  }
  return { draw, seconds: { trend: 8, bars: 5, both: 14 }[view] }
}
