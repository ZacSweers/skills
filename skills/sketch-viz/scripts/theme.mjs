// Keep pen colors and matching washes consistent across frames, views and orientations.
import { randomInt } from 'node:crypto'

const pens = {
  light: {
    purple: '#763DEB', blue: '#225ACB', teal: '#006D69', pink: '#BD1261',
    red: '#C22231', orange: '#AF400E', green: '#08743C', orchid: '#9B24B3',
  },
  dark: {
    purple: '#B68BFF', blue: '#75B0FF', teal: '#4ADBC9', pink: '#FF80B6',
    red: '#FF777D', orange: '#FF964E', green: '#60DB8C', orchid: '#EC86FF',
  },
}

// Preserve existing pen names for custom scenes.
const aliases = { violet: 'purple', leaf: 'green', coral: 'red', rose: 'pink' }

/** Pick a main pen for a new piece. Other pens remain available by request. */
function pickAccent(recent = []) {
  const choices = ['purple', 'blue', 'teal', 'pink', 'orchid']
  const fresh = choices.filter(name => !recent.includes(name))
  const pool = fresh.length ? fresh : choices
  return pool[randomInt(pool.length)]
}

/** Mix opaque sRGB colors so overlapping fills do not accumulate opacity. */
function mix(base, pen, fraction) {
  const channels = [1, 3, 5].map(i => {
    const a = parseInt(base.slice(i, i + 2), 16)
    const b = parseInt(pen.slice(i, i + 2), 16)
    return Math.round(a + (b - a) * fraction).toString(16).padStart(2, '0')
  })
  return '#' + channels.join('').toUpperCase()
}

/** Resolve the main pen, series colors and their fills against the selected paper. */
export function paletteFor(theme, name = pickAccent()) {
  if (!Object.hasOwn(pens, theme)) { throw Error('Choose --theme light or --theme dark.') }
  const colors = pens[theme]
  const key = Object.hasOwn(aliases, name) ? aliases[name] : name
  if (!Object.hasOwn(colors, key)) { throw Error('Choose --accent from ' + Object.keys(colors).join(', ') + '.') }
  const dark = theme === 'dark'
  const paper = dark ? '#0F0F11' : '#FFFFFF'
  const ink = dark ? '#FAFAFA' : '#151516'
  const muted = dark ? '#BCBBC2' : '#5C5B63'
  const accent = colors[key]
  const wash = { neutral: dark ? '#252427' : '#F5F5F7' }
  const soft = {}
  const series = {}
  // Chart labels sit on bare paper. Small icon fills can carry a brighter shade of the same hue.
  const plot = dark ? colors : { ...colors, blue: '#0867C6', orange: '#C25300', teal: '#007D6A' }
  for (const [hue, pen] of Object.entries(colors)) {
    wash[hue] = mix(paper, pen, dark ? .21 : .145)
    soft[hue] = mix(muted, pen, .46)
    series[hue] = { color: plot[hue], tint: wash[hue], iconTint: mix(paper, pens.dark[hue], dark ? .61 : .84) }
  }
  wash.accent = wash[key]
  return {
    accentName: key,
    story: { theme, paper, ink, ...colors, accent, wash, soft, fill: colors },
    captions: { spoken: ink, upcoming: dark ? '#989599' : '#B5B5B5' },
    chart: {
      ink, paper, inset: paper, muted, guide: dark ? '#6E7079' : '#B8BCC6',
      marker: accent, series, wash,
    },
  }
}

// Run once when a new subject has no color cue. Pass the result to each related export.
if (import.meta.main) {
  console.log(pickAccent(process.argv.slice(2)))
}
