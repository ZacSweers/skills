---
name: sketch-viz
description: Create hand-drawn diagrams, charts and narrated videos in landscape or portrait. Use for illustrated technical flows, data comparisons and whiteboard animations.
---

# Sketch Viz

Choose the style from the request. Use the current conversation or supplied data for the subject. If the user asks for animation, render a playable video. If the format is open, use a still for a single comparison and motion for a sequence that benefits from seeing each step.

- **Processes and technical flows** use a `story` with moving objects and labels. Read [the drawing guide](references/shorts.md) for scene code, timing and covers.
- **Numerical comparisons** use the [chart guide](references/charts.md) for data, shared scales and transitions between lines and bars.

Use visual references to guide choices like line weight, spacing and timing. Write an original script and design the illustrations around the subject.

Default to 16:9 landscape. For portrait, vertical, Shorts or Reels, use `--orientation portrait` and compose for 9:16. When coming from the `explainer` skill, keep its brief and any recording already made.

Draw the subject directly on the paper. Avoid navy panels with cyan borders and mint highlights. Omit navigation, progress bars and card grids unless the interface is the subject or explicitly requested. Check that a paused frame shows how the parts relate.

Use `--theme dark` for dark mode. The default is `--theme light`. Apply the same theme to the video, stills and cover unless the user requests variants. Keep the timing and narration when switching themes.

## Color the drawing

Keep the user's palette, supplied brand colors or an existing piece's accent. Otherwise [run the random picker](#render) once before drawing. It chooses purple, blue, teal, pink or orchid. Reserve green and orange for explicit requests or supplied artwork, including for fills, highlights and status marks.

For a process or a single takeaway, draw the path the viewer should follow with `accent`. Use `wash.accent` for fills and neutral ink for labels, outlines and secondary details. Use a symbol or line pattern to distinguish states. Check custom illustrations for hard-coded colors that bypass the picker.

When viewers need to track several categories, give each a distinct color. Carry it from the icon through the line, bar and final value, even when the focus moves. Use a circle or underline for emphasis. See [chart colors](references/charts.md#choose-colors).

Check readability at thumbnail size. Avoid muddy gold and brown fills.

## Narrate videos

Speak to a peer at a brisk conversational pace. Use plain language for unfamiliar concepts. Let the listener follow the drawing while you explain why the next step matters. Read [voice and captions](references/voice.md) before writing the script. Respect requests for silence, a supplied recording or a specific voice. For new narration, use your harness's speech generation tool if it has one, like Sound in Codex. Otherwise use [local Kokoro](references/voice.md#local-narration-with-kokoro). Time the animation to the finished take. Choose captions separately from audio. Default to word highlighting in portrait videos and a selectable subtitle track in narrated landscape videos. Keep captions off in stills unless requested.

## Render

Work in the task directory. Copy the relevant example there and change its content. Keep the installed skill reusable. Set `skill` to the directory containing this file.

Use a separate working directory per piece. Save any requested pen name in `story.accent` beside the input. The commands below pick and save a random pen if that file is missing or empty. Pass recent pen names to the picker to skip them. Reuse the saved pen for covers, variants and revisions. For multicolor charts, use the accent for the title and one series.

The renderer uses `--accent` first, then `story.accent` beside the input. With neither, it picks a random pen for that export and prints its name.

```sh
skill="<directory containing this SKILL.md>"
test -s story.accent || node "$skill/scripts/theme.mjs" > story.accent
accent=$(cat story.accent)
node "$skill/scripts/render.mjs" data.json trends.png trend --accent "$accent"
node "$skill/scripts/render.mjs" data.json comparison.mp4 both --audio voice.wav --captions track --accent "$accent"
node "$skill/scripts/render.mjs" story.mjs explanation.mp4 story --theme dark --audio voice.wav --accent "$accent"
node "$skill/scripts/render.mjs" vertical.mjs reel.mp4 story --orientation portrait --audio voice.wav --captions highlight --accent "$accent"
node "$skill/scripts/render.mjs" "$skill/assets/cache.mjs" cover.png cover --accent "$accent"
```

The renderer uses Node and headless Chrome or Chromium. Set `CHROME_PATH` to the executable if needed. MP4 also needs FFmpeg with libx264. The fonts and illustrations are local. PNG and SVG capture the finished drawing. MP4 renders at 30 fps. Supply an optional duration after the view to retime the drawing and captions. The renderer preserves the speed of the recording.

## Check the export

Compare the visible numbers, units and order with the source. Review at the intended viewing size. Check that the important objects are easy to tell apart. Check contrast, line endings and overlaps, especially for long labels or scripts outside the bundled Latin fonts. For video, verify the exported duration and streams with `ffprobe`. Listen through the last word. Inspect the first frame, active drawing, transitions and final hold. Confirm that motion explains the change and the viewer has time to read it. Deliver the requested file and identify any illustrative data.
