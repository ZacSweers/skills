# Illustrated stories

Copy [the shared client example](../assets/client.mjs) to a local `.mjs` file for the new subject. It shows how to position two callers beside one client in landscape and above it in portrait. Keep the drawing functions that fit and replace the others. The file runs in Chrome. Use code you wrote or reviewed. It receives drawing helpers and needs no imports.

```sh
node "$skill/scripts/render.mjs" story.mjs explanation.mp4 story --theme dark --audio voice.wav --accent "$accent"
node "$skill/scripts/render.mjs" story.mjs vertical.mp4 story --orientation portrait --audio voice.wav --accent "$accent"
node "$skill/scripts/render.mjs" story.mjs final.png story --theme dark --accent "$accent"
node "$skill/scripts/render.mjs" "$skill/assets/cache.mjs" cover.png cover --theme dark --accent "$accent"
```

## Plan the motion

For a process, draw and label the object, then follow it through each step. For a comparison, draw the axis once, grow one bar per claim and write each number as the bar settles. Keep earlier strokes visible until the viewer can read the result.

Use a still camera, fine contours and Patrick Hand lettering. Draw in near-black ink on white or off-white ink on charcoal. In the client example the same pen traces both requests and the globe. Its wash fills the plane and highlights the result. The speaker points to the plane twice, so the same short strokes appear next to it both times.

Use `frameWidth` and `frameHeight` to lay out the drawing. Keep the action above y=940 in landscape (1920 × 1080) or y=1300 in portrait (1080 × 1920) with default captions. Reposition the labels and reroute the arrows for each orientation. The renderer sizes the paper and captions. The story controls the coordinates. The [build cache](../assets/cache.mjs) and [queue](../assets/queue.mjs) examples support both layouts. `short` is shorthand for `story --orientation portrait`.

Group related actions on one page. Each beat pairs one phrase with one visible action, usually over two to four seconds. Trace an outline over about 0.4–0.8 seconds, then reveal its label from left to right. Let connected marks overlap slightly in time. Leave a reading pause after the last stroke. Clear the drawing at a change of idea. Reuse positions across pages when comparing two paths.

## Write a scene

```js
export default function story({ frameWidth, text, path, box, arrow, part, ink, accent, wash }) {
  const x = frameWidth / 2
  return {
    topic: 'Work queue',
    pages: [[
      {
        seconds: 2.1, caption: 'A job enters the queue.',
        art: p => box(x - 270, 220, 540, 176, part(p, 0, .35), accent, wash.accent)
          + text('Waiting', x, 308, 80, ink, part(p, .25, .65)),
      },
      {
        seconds: 2.4, caption: 'A worker picks it up.',
        art: p => arrow(x, 432, x, 614, part(p, 0, .3), accent)
          + text('Running', x, 702, 84, ink, part(p, .25, .58))
          + path(`M${x - 130} 770q130 -7 260 0`, part(p, .55, .77), accent, 6),
      },
    ]],
  }
}
```

- Each inner array is a page. Each `art(p)` returns SVG markup at progress 0 through 1. Previous beats on this page render at 1. `part(p, start, end)` maps a smaller interval to 0 through 1. Draw deterministic geometry so completed lines stay still.
- `path(d, p, color, strokeWidth, fill)` traces a path in command order and adds the fill near completion. `box(x, y, width, height, p, color, fill)` starts at the upper left. `arrow(x, y, endX, endY, p, color)` adds the arrowhead after the shaft. `place(x, y, svg)` moves a group. Use separate paths to sequence different strokes.
- `text(value, x, y, size, color, p, maxWidth)` centers and reveals a label. For counters, interpolate the number inside `art` and keep its center fixed. Use the real final value.
- Use `ink` on `paper` for labels and outlines. Use the [saved pen](../SKILL.md#render) through `accent` and `wash.accent` for strokes and fills. Both adapt to the background. Use `wash.neutral` for secondary fills.
- When a second concept needs a distinct color, use a muted pen from `soft`. For several categories, give each a consistent pen and label as in the [chart guide](charts.md#choose-colors). Use `paint(lightColor, darkColor)` for custom pairs.
- Use `caption` for each spoken phrase. Set `seconds` and optional word `starts` from the recording as described in [voice and captions](voice.md). Omit `caption` during deliberate pauses.

## Move an object across captions

For continuous motion, define `motion(t)` alongside `pages`. It receives elapsed seconds from the beginning of the story. It draws once per frame above the accumulated artwork. Put a moving object here so that its old position disappears. A beat can then contain only `seconds` and `caption`. Keep the travel path clear of labels.

See [queue.mjs](../assets/queue.mjs) for two tickets that move across three captions. The clock advances while the second ticket waits. The first ticket leaves before the second reaches the worker.

## Make a cover

The `cover` view always renders a standalone portrait still. Add `question` and `cover` alongside `topic`. Write a short question and a one- or two-line topic. Draw one large, original illustration in `cover` as an SVG fragment in a local 900 × 710 area. The renderer places it between the question and a large topic lettered and underlined in the main pen. For example, show a ticket leaving a stack for a work queue. Keep the silhouette readable at thumbnail size. The video starts with the first drawing beat.
