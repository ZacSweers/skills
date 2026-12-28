// Use one timeline for all three captions so each job appears in only one place.
export default function workQueue({ frameWidth, frameHeight, path, text, arrow, box, part, place, ink, paper, wash, accent }) {
  const wide = frameWidth > frameHeight
  function ease(p) {
    return p * p * (3 - 2 * p)
  }

  // Carry a small identifying stripe with each ticket as it passes through the worker.
  function ticket(label, color, p) {
    return path('M-125 -70Q-40 -73 125 -70L125 -20Q90 0 125 20L125 70Q-24 73 -125 70L-125 20Q-90 0 -125 -20Z', part(p, 0, .67), color, 5, label === 'B' ? wash.accent : paper)
      + path('M-102 -50Q-53 -54 101 -50', part(p, .45, .73), color, 13)
      + text('Job ' + label, 0, 4, 69, ink, part(p, .46, 1))
  }

  function clock(p, angle) {
    return path('M0 -52A52 52 0 1 1 -1 -52Z', part(p,0,.67), ink, 4, paper)
      + '<g transform="rotate(' + angle + ')">' + path('M0 0L0 -40', part(p,.65,.96), accent, 5) + '</g>'
      + path('M1 0L25 12', part(p,.73,1), ink, 5)
  }

  // Each job turns the gear while it holds the worker.
  function gear(turns, p) {
    const tooth = path('M-7 -29L-5 -43H5L7 -29', p, ink, 4)
    const teeth = Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${45 * i})">${tooth}</g>`).join('')
    return `<g transform="rotate(${turns * 360})">` + teeth
      + path('M0 -29A29 29 0 1 1 -1 -29Z', p, ink, 4, wash.neutral)
      + path('M0 -10A10 10 0 1 1 -1 -10Z', p, ink, 4, paper) + '</g>'
  }

  // Keep the second ticket in the queue until the first clears the worker.
  function draw(t) {
    const aIn = ease(part(t, .92, 1.85))
    const aOut = ease(part(t, 5.6, 6.35))
    const bIn = ease(part(t, 2.36, 3.13))
    const bDown = ease(part(t, 6.18, 6.99))
    const a = part(t, 1.85, 5.55)
    const b = part(t, 7, 8.7)
    const cog = gear(a + b, part(t, .8, 1.4))
    const first = ticket('A', ink, part(t, .16, .96))
    const second = ticket('B', accent, 1)
    const wait = clock(Math.min(part(t, 3.14, 3.62), 1 - part(t, 5.6, 5.82)), 316 * part(t, 3.32, 5.6))
    const waiting = Math.min(part(t, 3.35, 3.95), 1 - part(t, 5.6, 5.86))
    const check = path('M-44 0L-18 27L44 -41', part(t, 6.35, 6.71), ink, 10)
    if (wide) {
      return text('Queue', 344, 350, 68, ink, part(t, 0, .36))
        + arrow(495, 539, 595, 539, part(t, .6, 1.1))
        + box(648, 396, 624, 300, part(t, .18, .85), ink, wash.neutral)
        + text('Worker', 960, 300, 68, ink, part(t, .58, 1.1))
        + place(960, 779, cog)
        + place(344 + 616 * (aIn + aOut), 539, first)
        + place(-140 + 484 * bIn + 616 * bDown, 539, second)
        + place(490, 731, wait)
        + text('Waiting', 281, 731, 58, ink, waiting)
        + place(1778, 541, check)
        + text('Done', 1576, 731, 62, ink, part(t, 6.42, 6.9))
    }
    return text('Queue', 540, 294, 68, ink, part(t, 0, .36))
      + arrow(540, 503, 540, 598, part(t, .6, 1.1))
      + box(210, 632, 660, 354, part(t, .18, .85), ink, wash.neutral)
      + text('Worker', 311, 818, 54, ink, part(t, .58, 1.1))
      + place(763, 818, cog)
      + place(540, 410 + 408 * aIn + 345 * aOut, first)
      + place(-140 + 680 * bIn, 410 + 408 * bDown, second)
      + place(785, 408, wait)
      + text('Waiting', 294, 410, 58, ink, waiting)
      + place(758, 1164, check)
      + text('Done', 313, 1160, 62, ink, part(t, 6.42, 6.9))
  }

  return {
    topic: 'One worker, two jobs',
    header: text('One worker, two jobs', frameWidth / 2, 140, 79, ink),
    motion: draw,
    pages: [[
      { seconds: 2.36, caption: 'Job A takes the only worker.' },
      { seconds: 3.24, caption: 'Job B waits while\nJob A runs.' },
      { seconds: 2.4, caption: 'Job A finishes.\nNow Job B can run.' },
    ]],
  }
}
