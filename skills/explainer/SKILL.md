---
name: explainer
description: Create a short narrated explainer video or interactive visual walkthrough of any topic from a prompt, the current conversation, or supplied material.
---

# Explainer

Use the topic in the prompt. When the user says “this” or “the bug we just fixed” or gives no topic, infer the subject from the current conversation. Ask one focused question only if the subject is still unclear.

Default to a narrated 16:9 landscape video about 15 seconds long. For portrait, vertical, Shorts or Reels, compose for 9:16. Follow the user's choice of audience, length, and format. If they ask only for a script or storyboard, stop there. Make an interactive walkthrough only when requested.

## Choose what to show

Match the viewer’s experience. By default, assume a peer who knows the basics and is new to this example. Decide what they should be able to explain after one viewing. Pick one concrete example and use two or three ideas to answer the question. Start with something the viewer can see or experience.

Use the conversation and relevant sources to check the explanation. Keep hypotheses and proposed changes distinct from confirmed results.

- For a bug, show the symptom, what caused it if known, and what changed. Replay the same action after a verified fix. If the bug is still open, end with what remains uncertain.
- For a concept, show it in action. To explain why a straw looks bent in water, trace the light as it crosses the water's surface.
- For a decision, show how the options affect the same situation and explain the tradeoff that mattered.

Let the drawing show what happens and use the narration to explain why. For example, trace both requests to one client as you explain that the cart and catalog share a cache.

Keep the requested palette or the colors of an existing piece. For a new piece with no palette, [pick one random accent](../sketch-viz/SKILL.md#color-the-drawing) before drawing. Reuse it for every scene, cover and revision. Reserve green and orange for explicit requests or supplied artwork. Apply this rule to interactive walkthroughs too.

Speak to a peer who’s short on time. Explain unfamiliar ideas in everyday language and move straight to the next consequence. Use quick, connected phrases and let a dry aside land without explaining the joke. Follow [the narration guide](../sketch-viz/references/voice.md#record-the-explanation) for pacing and voice.

## Choose how to make the video

Start with the object that changes. A viewer should be able to follow the action with the captions hidden.

- For hand-drawn videos, process diagrams or animated data comparisons, read and follow [sketch-viz](../sketch-viz/SKILL.md). Use it by default for technical flows when the user leaves the style open. Carry over the example, aspect ratio, duration, background, requested colors, existing recording, voice direction and caption settings. Use its narration, rendering and checks once, then go to **Deliver**.
- For footage, product demonstrations, realistic scenes or a different requested style, use the video steps below. For an interactive request, go to **Make an interactive walkthrough**.

Inspect a middle frame. If the subject could be swapped out by changing only the text in a header, cards, tabs or a progress bar, replace that layout with a drawing of the mechanism. Keep interface elements when the interface itself is the subject or the viewer can operate them.

## Make a custom video

1. Write the script for one listener. Give each sentence a job and cut any recap the viewer can see on screen.
2. Pair each phrase with one visible change. For example, as you say “The older search finished last,” show its results replacing the newer ones. Keep the layout stable, labels short, and the result visible long enough to read.
3. Respect requests for silence, a supplied recording or a specific voice. For new narration, use your harness's speech generation tool if it has one, like Sound in Codex. Otherwise use the [Kokoro helper](../sketch-viz/references/voice.md#local-narration-with-kokoro). Time the action to the finished recording. If narration is unavailable, keep the requested caption settings and explain what prevented speech.
4. Render a playable MP4 with the narration embedded. For example, animate a diagram with SVG or Canvas, capture frames at fixed timestamps, and use FFmpeg to encode H.264 video with AAC audio.
5. Check the exported file's duration and streams with `ffprobe` or equivalent. Review it once at normal speed. Make sure the explanation makes sense without pausing, the labels are readable, and the last word is audible. Fix any clipping or drift before delivery.

## Make an interactive walkthrough

Build a self-contained HTML file. Let the viewer step through the example, change a relevant input when useful, and replay it. Highlight what changes and explain why. Test the controls and verify the file works offline.

## Deliver

Link any finished files. For a rendered video, report the measured duration and whether it includes narration. Include references when they help the user check a claim or explore the topic.
