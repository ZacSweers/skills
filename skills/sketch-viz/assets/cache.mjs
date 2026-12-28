// Each art function receives progress from 0 to 1. The finished strokes remain through the page.
export default function buildCache({ frameWidth, frameHeight, path, text, arrow, box, part, place, ink, paper, wash, accent }) {
  const wide = frameWidth > frameHeight
  const center = frameWidth / 2
  const [inputX, outputX, fileY] = wide ? [410, 1510, 223] : [230, 846, 505]
  const cacheY = wide ? 630 : 984
  const status = svg => place(center - 540, cacheY - 984, svg)
  const betweenFiles = svg => place(center - 540, fileY - 505, svg)

  function pageTitle(label, p) {
    return text(label, center, wide ? 99 : 337, 86, ink, part(p, 0, .27))
  }

  // Draw both files at fixed coordinates so the second page can take a different route.
  function file(source, p) {
    const mark = source
      ? path('M74 83L37 119L74 150M139 82L177 117L139 151M120 68L91 167', part(p, .35, .68), ink, 7)
      : text('0101', 106, 96, 50, accent, part(p, .34, .55))
        + text('1010', 106, 151, 50, accent, part(p, .48, .66))
    return place((source ? inputX : outputX) - 105, fileY,
      path('M5 3Q74 0 147 3L208 62L206 252Q116 255 4 252Z', part(p, 0, .42), source ? ink : accent, 4, source ? wash.neutral : paper)
      + path('M146 4L145 63L206 62Z', part(p, .27, .44), ink, 4, source ? paper : wash.accent)
      + mark + path('M42 204Q111 201 163 204', part(p, .6, .8), ink, 5)
      + text(source ? 'Main.kt' : 'Main.class', 105, 316, 64, ink, part(p, .61, 1)))
  }

  // The colored tab identifies the compiled file as it moves into the cache.
  function cache(p) {
    return place(center - 178, cacheY,
      path('M2 52L44 4L311 3L354 52', part(p, 0, .25), ink, 4, wash.neutral)
      + path('M31 54V24H98L108 14H185L200 25H321V55Z', part(p, .14, .43), accent, 4, wash.accent)
      + path('M1 53Q183 55 354 52L352 214Q173 218 4 215Z', part(p, .24, .6), ink, 4, wash.neutral)
      + box(55, 91, 248, 88, part(p, .49, .79), ink, paper)
      + text('Cache', 178, 135, 62, ink, part(p, .68, 1)))
  }

  return {
    topic: 'Build cache',
    question: 'Can we skip the compiler?',
    cover: illustration({ ink, paper, wash, accent }),
    header: text('Build cache', 185, 102, 48),
    pages: [
      [
        {
          seconds: 2.5, caption: 'The compiler reads Main.kt.',
          art: p => pageTitle('First build', p) + file(true, part(p, .17, .81)),
        },
        {
          seconds: 2.4, caption: 'It produces Main.class.',
          art: p => arrow(inputX + 137, fileY + 130, outputX - 140, fileY + 130, part(p, 0, .36))
            + text('Compile', center, fileY + 58, 58, ink, part(p, .13, .42))
            + file(false, part(p, .35, .82)),
        },
        {
          seconds: 2.6, caption: 'The build cache saves a copy.',
          art: p => arrow(outputX, fileY + 386, center + 184, cacheY + 43, part(p, .02, .34), accent)
            + cache(part(p, .23, .78)) + text('Store', outputX + 25, cacheY + 58, 50, ink, part(p, .5, .72)),
        },
      ],
      [
        {
          seconds: 2.7, caption: 'Another build needs the same class.',
          art: p => pageTitle('Same task and inputs', p) + file(true, part(p, .1, .55))
            + cache(part(p, .42, .82)),
        },
        {
          seconds: 2.7, caption: 'The cache key matches.',
          art: p => arrow(inputX - 2, fileY + 382, center - 192, cacheY + 44, part(p, 0, .37), ink)
            + text('Lookup', inputX - 39, cacheY + 56, 50, ink, part(p, .21, .5))
            + status(path('M453 1249L475 1271L516 1222', part(p, .43, .64), accent, 8)
              + text('Hit', 583, 1248, 60, accent, part(p, .59, .77))),
        },
        {
          seconds: 3.1, caption: 'The build restores Main.class\nwithout compiling it again.',
          art: p => arrow(center + 191, cacheY + 44, outputX + 2, fileY + 382, part(p, 0, .26), accent)
            + text('Restore', outputX + 51, cacheY + 56, 50, ink, part(p, .12, .32))
            + file(false, part(p, .23, .59))
            + betweenFiles(text('Skipped', 534, 591, 58, ink, part(p, .55, .72))
              + text('compiler', 534, 665, 58, ink, part(p, .65, .8))
              + path('M416 718Q515 713 650 715', part(p, .78, .87), accent, 6)),
        },
      ],
    ],
  }
}

// The cover uses a single larger illustration and heavier strokes for thumbnail viewing.
const illustration = ({ ink, paper, wash, accent }) => `
<g fill="${wash.neutral}" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
  <path d="M35 657Q223 653 421 657T864 656" fill="none"/>
  <!-- The helper looks toward the raised sheet. -->
  <path d="M137 517Q68 515 70 614M328 497Q448 463 467 274" stroke-width="36" fill="none"/>
  <path d="M137 517Q68 515 70 614M328 497Q448 463 467 274" stroke="${paper}" stroke-width="25" fill="none"/>
  <circle cx="70" cy="620" r="32"/>
  <path d="M196 372L197 479L262 479L261 372Z" fill="${paper}"/>
  <path d="M126 612L125 502Q124 462 167 460L293 460Q337 462 336 503L337 610Q339 658 296 657L169 656Q126 657 126 612Z"/>
  <path d="M194 536L269 535" stroke="${accent}" stroke-width="13"/>
  <g transform="rotate(-5 232 285)">
    <path d="M235 172L234 92"/>
    <circle cx="234" cy="85" r="22" fill="${accent}"/>
    <path d="M83 234H55Q41 234 41 249V307Q41 319 55 319H82M377 234H405Q418 234 418 246V307Q418 319 403 319H377" fill="${paper}"/>
    <path d="M76 217Q76 155 140 154L323 153Q386 154 386 218L387 332Q387 397 324 399L139 400Q76 400 76 338Z"/>
    <g fill="white" stroke-width="4.5">
      <circle cx="169" cy="262" r="51"/>
      <circle cx="302" cy="260" r="51"/>
    </g>
    <g fill="#161616" stroke="none">
      <circle cx="190" cy="250" r="21"/>
      <circle cx="323" cy="248" r="21"/>
    </g>
    <g fill="white" stroke="none">
      <circle cx="196" cy="243" r="6"/>
      <circle cx="329" cy="241" r="6"/>
    </g>
    <path d="M126 196Q152 178 183 189M276 188Q308 177 335 192M198 338Q241 385 288 332" fill="none" stroke-width="8"/>
  </g>
  <!-- The check and lifting marks stay legible at thumbnail size. -->
  <g transform="translate(8 -11) rotate(7 623 213)">
    <path d="M480 62Q565 59 702 62L771 130L769 382Q632 386 479 382Z" fill="${paper}"/>
    <path d="M702 62L703 131L771 130Z" fill="${wash.accent}"/>
    <path d="M530 127L641 126M530 175L704 174" stroke="${ink}" opacity=".6" stroke-width="8"/>
    <path d="M554 269L605 320L701 220" stroke="${accent}" stroke-width="24" fill="none"/>
    <path d="M463 238C462 207 505 210 505 238L505 272Q504 301 475 301Q444 299 446 264Q447 248 463 238Z"/>
  </g>
  <path d="M806 93L836 56M820 121L867 111" fill="none" stroke="${accent}" stroke-width="10"/>
  <!-- Open archive box with file dividers. -->
  <path d="M425 475L460 421L804 422L844 475Z" fill="${wash.neutral}"/>
  <path d="M464 476L465 435L489 434L497 417L582 417L595 435L802 436V476Z" fill="${wash.accent}"/>
  <path d="M454 483V454L639 452L650 433L732 433L745 452L811 452L812 484Z" fill="${paper}"/>
  <path d="M424 474Q620 477 845 474L842 644Q842 657 827 657L442 657Q427 656 427 642Z" fill="${wash.neutral}"/>
  <path d="M485 515L783 515L782 615Q630 618 485 615Z" fill="${paper}" stroke-width="5"/>
  <text x="634" y="593" font-size="80" text-anchor="middle" fill="${ink}" stroke="none">CACHE</text>
</g>
`
