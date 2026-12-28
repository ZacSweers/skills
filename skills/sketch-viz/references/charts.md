# Charts

Start with [trips.json](../assets/trips.json). The sample counts are fictional. Replace the title, dates, rows and comparison baseline together.

```sh
node "$skill/scripts/render.mjs" data.json changes.png trend --accent "$accent"
node "$skill/scripts/render.mjs" data.json latest.svg bars --theme dark --orientation portrait --accent "$accent"
node "$skill/scripts/render.mjs" data.json comparison.mp4 both 14 --audio voice.wav --captions track --accent "$accent"
```

## Choose colors

When the viewer needs to follow several series, set `color` on each row as in [trips.json](../assets/trips.json). Use the [saved accent](../SKILL.md#color-the-drawing) for one series. Choose distinct pens for the others from the same pool. Keep each category's color across views, row order changes and themes.

```json
{ "label": "Bike", "icon": "bike", "color": "purple", "values": [450, 398, 180] }
```

Each color connects the icon, plot, ending value and change. Keep the row label and icon readable without color. Unassigned rows stay neutral. The circle marks the focus, so changing focus preserves each series color. Use one series color for the title with `--accent NAME`.

For a single takeaway, omit `color` on every row. The title and focused plot share the accent. Other rows stay neutral.

## Data

Use one to five rows with unique `label` strings and numeric `values` in chronological order. Each row spans the plot at equal intervals. For two observations, use just the two endpoints. Keep missing observations distinct from zero. If time gaps are unequal, adapt the x positions in a working copy of [scene.mjs](../scripts/scene.mjs) or label the observations as separate periods.

- `title` is required. Use `note` for a short time window, unit or source. Optional `start` and `end` label the endpoints. A row can override either date. Compare final values only if they represent comparable periods and units.
- Set `prefix` or `suffix` for units, such as `"$"` or `" ms"`. Set `decimals` to fix the number of decimal places. Calculations use the raw values.
- Set `symbol` beside the title and `icon` on each row. The built-ins are `bike`, `bus`, `train`, `plane`, `clock`, `bolt`, `box` and `star`. Omit a row icon for a numbered badge. For subject-specific icons, copy the skill to your work directory and add 100 × 100 SVG fragments to [icons.mjs](../scripts/icons.mjs). Inherit the outline from the parent. Use `fill="currentColor"` for tinted areas and `fill="none"` for open strokes. Leave the fill unset on inset areas like windows. Keep small glints white.
- `trend` needs at least two values per row. Heights show change from each row’s opening value on a shared percentage scale. The dashed line marks the opening value. Set `change` to `"absolute"` for differences in the original units. With `suffix: "%"`, this gives percentage points. A nonpositive starting value switches all rows to absolute differences by default. `focus` names the row to circle. The default is the largest absolute change on the selected scale.
- `bars` uses each row’s last value and a shared zero baseline. Values must be nonnegative. To show multiples, set `relativeTo` to the label of a positive reference row. The pen circles its 1×. Omit it for plain bars. Percent changes and multiples round to one decimal place by default. Use `comparisonDecimals` to keep more precision. Both chart types support PNG, SVG and MP4.

## Animate the comparison

Add the spoken phrases to `cues` as shown in [voice and captions](voice.md). Use `both` for a two-part video. Use a single view when it answers the question on its own. Landscape uses 1920 × 1080. With `--orientation portrait`, labels and comparisons move above each plot on a 1080 × 1920 canvas. Use Excalifont with near-black ink on white or off-white ink on charcoal. Keep labels and icons fixed through the transition. Leave open space between columns.

| Time in the 14-second cut | Visible action |
| --- | --- |
| 0–6 s | Show the whole faint plot. Sweep the highlighter under the keyword. Trace each series left to right with a ring at the pen tip. Reveal diagonal hatching only between the completed line and its starting level. |
| 6–8 s | Bring each change to full opacity, circle the focus and underline the others. Hold the finished comparison. |
| 8–9.5 s | Keep the title, icons and labels fixed. Clear the data columns in a short cascade down the rows. Bring in final values and guides. |
| 9–11.7 s | Grow hatched bars from the same origin with a short stagger. Trace the comparison marks after the bars approach their final lengths. |
| 11.7–14 s | Leave the result still. |

For a custom chart, keep the measured data points exact. Put the irregularity in the contours and annotations. Use stable strokes across frames to avoid flicker.
