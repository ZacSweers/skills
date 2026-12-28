// Draw in a 100 by 100 viewBox. Inherit the outline and inset fill from the chart.
// Use currentColor for the tinted parts. Keep highlights white and shadows navy.
const drawing = paths => `<g stroke-width="4.8" stroke-linejoin="round" stroke-linecap="round">${paths}</g>`

export const icons = {
  bike: drawing(`
    <path d="M39 65C39 90 4 90 4 66C3 41 40 40 39 65ZM96 62C96 86 61 86 61 62C61 38 95 38 96 62Z" fill="currentColor"/>
    <path d="M11 65Q11 57 18 55M68 61Q69 54 76 52" stroke="white" fill="none" stroke-width="3.5"/>
    <path d="M78 62L61 21L75 17M66 35L36 39L21 66L47 65L66 35M47 65L31 28M23 29L39 27" fill="none"/>
    <circle cx="47" cy="65" r="5" fill="currentColor"/>`),

  bus: drawing(`
    <path d="M6 69Q4 52 6 27Q6 20 14 19Q45 17 74 18C82 18 87 28 89 48Q96 50 95 68Q95 74 88 74L12 76Q6 76 6 69Z" fill="currentColor"/>
    <path d="M7 61L94 59L94 70L89 73L11 75L7 72Z" fill="#162134" opacity=".13" stroke="none"/>
    <path d="M16 31L52 30L52 49L16 50ZM62 29L84 29L89 48L62 48Z" stroke-width="4"/>
    <path d="M34 31V49M86 58H93"/>
    <path d="M35 75C34 88 15 88 15 75C15 62 35 61 35 75ZM83 73C83 86 63 86 63 73C63 60 82 59 83 73Z"/>`),

  train: drawing(`
    <path d="M36 69L16 94M64 69L85 93M27 85L75 84" fill="none"/>
    <path d="M18 62L17 25Q16 8 33 7Q51 5 67 7Q82 8 82 24L83 58Q82 72 71 74L30 75Q18 74 18 62Z" fill="currentColor"/>
    <path d="M28 29Q49 27 71 28L72 48Q50 51 27 49Z" stroke-width="4"/>
    <path d="M42 18L58 17M50 29V48" fill="none" stroke-width="4"/>
    <g stroke-width="3.6"><circle cx="32" cy="62" r="5"/><circle cx="69" cy="61" r="5"/></g>`),

  plane: drawing(`
    <path d="M53 33L76 11C86 2 100 10 90 23L68 46L76 82L65 92L48 61L28 77L27 90L19 94L15 80L4 74L10 67L23 68L39 48L8 30L19 20Z" fill="currentColor"/>
    <path d="M19 78L53 53L90 17L88 22L66 46L73 81L66 88L49 57L26 76L25 89L21 91Z" fill="#162134" opacity=".14" stroke="none"/>
    <path d="M45 51L78 18Q81 15 84 15" fill="none" stroke="white" stroke-width="4"/>`),

  clock: drawing(`
    <path d="M92 48C95 105 10 108 7 53C4 -4 88 -8 92 48Z" fill="currentColor"/>
    <path d="M84 48C87 94 17 99 15 53C12 6 82 3 84 48Z" stroke="none"/>
    <path d="M50 23L49 50L68 60" fill="none" stroke-width="6"/>
    <path d="M20 52L24 52M75 48H79M50 75V79" stroke-width="4"/>
    <circle cx="49" cy="50" r="4" fill="currentColor"/>`),

  bolt: drawing(`
    <path d="M65 6Q72 1 69 10L57 40L84 39Q91 39 85 45L35 92Q28 99 31 89L43 57L15 58Q8 58 15 51Z" fill="currentColor"/>
    <path d="M33 88L45 56L79 46Z" stroke="none" fill="#162134" opacity=".13"/>
    <path d="M28 49L56 24" stroke="white" stroke-width="4"/>`),

  box: drawing(`
    <path d="M8 28L46 8Q68 15 91 23L92 70L53 93L10 74Z" fill="currentColor"/>
    <path d="M52 45L91 23L92 70L53 93Z" fill="#162134" opacity=".17" stroke="none"/>
    <path d="M8 28L46 8L91 23L52 45Z" fill="white" opacity=".28" stroke="none"/>
    <path d="M9 28L52 45L91 23M52 45L53 92" fill="none"/>
    <path d="M58 13L22 33L23 51L36 56L35 38L72 18Z" stroke-width="3.5"/>`),

  star: drawing(`
    <path d="M43 10Q46 2 51 10L65 34L91 36Q99 37 93 44L74 63L80 88Q81 94 74 91L50 79L24 93Q17 96 19 88L23 61L5 44Q0 38 9 37L34 33Z" fill="currentColor"/>
    <path d="M22 88L61 56L90 42L71 62L77 89L50 76Z" fill="#162134" opacity=".12" stroke="none"/>
    <path d="M21 44L39 41L46 24" fill="none" stroke="white" stroke-width="4"/>`),
}
