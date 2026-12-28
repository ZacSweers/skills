// The callers move above the client in portrait. Both paths still end at the same drawing.
export default function client({ text, path, part, place, frameWidth, frameHeight, ink, paper, wash, accent }) {
  const vertical = frameHeight > frameWidth
  const cartX = vertical ? 242 : 350
  const bookX = vertical ? 838 : 350
  const [cx, cy] = vertical ? [540, 993] : [1345, 515]

  // Draw the basket around the parcel, then put the wheels on the axle.
  function cart(t) {
    const p = part(t, -.19, 1.31)
    const gift = path('M-31 -20L-33 -79L41 -80L43 -24Z', part(p, .11, .37), ink, 5, wash.accent)
      + path('M-39 -78L-40 -97L50 -99L50 -80L-39 -78Z', part(p, .24, .42), ink, 4, wash.accent)
      + path('M4 -96V-40M4 -96C-45 -98 -29 -147 4 -96C38 -148 56 -101 4 -96', part(p, .32, .6), ink, 5)
    const wheel = x => place(x, 98, path('M-17 0C-18 -24 18 -24 18 0C18 23 -18 23 -17 0Z', part(p, .7, .94), ink, 6, wash.neutral))
    return place(cartX, vertical ? 366 : 335,
      gift + path('M-145 -87Q-130 -90 -103 -89L-64 55Q-72 76 -53 77L94 76', part(p, 0, .56), ink, 7)
      + path('M-87 -43Q12 -46 128 -49L104 44L-64 53Z', part(p, .28, .69), ink, 6, paper)
      + path('M-45 -20L-34 28M-1 -21L3 26M42 -22L40 24M86 -23L79 22', part(p, .62, .9), ink, 5)
      + wheel(-42) + wheel(75)
      + text('Cart', 0, 166, 62, ink, part(p, .7, 1)))
  }

  function catalog(t) {
    const p = part(t, 6.15, 7.54)
    return place(bookX, vertical ? 370 : 726,
      path('M-147 -68L-152 100Q-71 81 0 119Q70 83 155 101L149 -71', part(p, 0, .34), ink, 5, wash.neutral)
      + path('M1 -69Q-58 -111 -133 -94L-137 78Q-66 64 0 104Q73 64 139 79L133 -95Q63 -111 1 -69L0 104', part(p, .12, .62), ink, 6, paper)
      + path('M-93 -44L-77 -47Q-68 -27 -54 -43L-31 -27L-19 1L-39 8L-45 -1L-46 42L-96 33L-95 -9L-102 -2L-117 -14Z', part(p, .49, .78), ink, 4, wash.accent)
      + path('M30 -39Q62 -55 106 -55M30 -10Q70 -28 106 -25M30 20Q75 3 107 6M30 50Q54 37 73 37', part(p, .65, .91), ink, 5)
      + text('Catalog', 0, 169, 62, ink, part(p, .75, 1)))
  }

  // Trace a curved reference from the caller to the shared client.
  function route(t, second) {
    const p = second ? part(t, 7.68, 8.75) : part(t, 1.07, 2.02)
    const label = second ? part(t, 8.66, 9.34) : part(t, 1.98, 2.61)
    const [line, tip, x, y] = vertical
      ? (second ? ['M830 622Q827 720 711 809', 'M746 806L711 809L720 774', 884, 758]
        : ['M251 622Q249 720 369 809', 'M334 806L369 809L360 774', 189, 758])
      : (second ? ['M554 735Q827 789 1055 648', 'M1013 646L1055 648L1042 687', 839, 821]
        : ['M554 333Q836 271 1096 412', 'M1077 376L1096 412L1055 417', 839, 255])
    // Both requests point to the same cache. The words distinguish their outcomes.
    return path(line, part(p, 0, .85), accent, 6) + path(tip, part(p, .83), accent, 6)
      + text(second ? 'Cache hit' : 'Cache miss', x, y, vertical ? 47 : 59, second ? accent : ink, label)
  }

  // The second call emphasizes the existing client without drawing another one.
  function network(t) {
    const open = part(t, 1.32, 2.14)
    const p = part(t, 3.24, 4.95)
    const saved = part(t, 5.03, 5.65)
    const globe = path('M-172 2C-172 -219 169 -233 172 -3C173 222 -168 234 -172 2Z', part(p, 0, .49), accent, 7, paper)
      + path('M-3 -170C-125 -130 -108 149 2 172C108 142 116 -137 -3 -170L1 169', part(p, .36, .82), accent, 4.5)
      + path('M-137 -97Q-17 -30 139 -99M-170 0Q0 24 170 -2M-137 98Q0 38 138 95', part(p, .54, .93), accent, 4.5)
    const plane = path('M61 -88L228 -166L176 -12L130 -55L102 -28L104 -72Z', part(p, .63, .95), ink, 6, wash.accent)
      + path('M104 -72L225 -163L130 -55L102 -28Z', part(p, .79), ink, 4, paper)
    // Leave a narrow gap where the flight path crosses the globe's grid.
    const trail = 'M-142 -75C-450 218 72 67 115 -52'
    const orbit = path(trail, part(p, .44, 1), paper, 13)
      + path(trail, part(p, .44, 1), ink, 6)
    // Point at the same plane each time the speaker refers to this client.
    const first = part(t, 5.4, 5.66) * (1 - part(t, 5.95, 6.12))
    const again = part(t, 10.23, 10.55)
    const point = path('M259 -151L289 -164M257 -118L300 -114M248 -87L277 -69', first + again, accent, 6)
    // Slide the client between the back and the lip of the tray as the app stores it.
    const back = path('M-228 152L-190 93Q-18 89 191 93L226 152Z', part(open, 0, .47), ink, 5, wash.neutral)
    const front = path('M-228 152L-66 149L-44 181L45 180L69 150L226 152L221 243Q0 249 -224 244Z', part(open, .23, .81), ink, 6, wash.neutral)
      + path('M-35 213L34 212', part(open, .76), ink, 6)
    const empty = text('Empty', 0, -8, 74, ink, part(t, 2.02, 2.54) * (1 - part(t, 3.01, 3.24)))
    const drop = saved * saved * (3 - 2 * saved)
    const object = place(0, -96 * (1 - drop), globe + orbit + plane + point)
    const label = path('M-183 319Q-94 315 185 317', part(saved, .26, .95), wash.accent, 70)
      + text('Cached client', 0, 314, 71, ink, part(saved, .38, 1))
    return place(cx, cy, `<g transform="scale(${vertical ? .89 : 1})">${back + empty + object + front + label}</g>`)
  }

  const title = 'Sharing a network client'
  const size = vertical ? 77 : 91
  return {
    topic: title,
    header: text(title, frameWidth / 2, vertical ? 112 : 94, size, ink, 1, frameWidth - 150),
    motion: t => cart(t) + catalog(t) + route(t, false) + route(t, true) + network(t),
    pages: [[
      { seconds: 1.61, caption: 'Say you open your cart.', starts: [0.15, 0.38, 0.63, 0.95, 1.07] },
      { seconds: 1.33, caption: 'The cache is empty,', starts: [0.04, 0.12, 0.55, 0.79] },
      { seconds: 2.02, caption: 'so we make a network client', starts: [0.06, 0.24, 0.33, 0.88, 0.94, 1.31] },
      { seconds: 0.96, caption: 'and put it here.', starts: [0.03, 0.23, 0.4, 0.52] },
      { seconds: 1.78, caption: 'Then you open the catalog.', starts: [0.11, 0.54, 0.68, 0.89, 0.96] },
      { seconds: 1.59, caption: 'It checks the same cache,', starts: [0.14, 0.24, 0.57, 0.66, 1.04] },
      { seconds: 1.71, caption: 'so it just uses this one.', starts: [0.07, 0.39, 0.57, 0.81, 1.11, 1.29] },
    ]],
  }
}
