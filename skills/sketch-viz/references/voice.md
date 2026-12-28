# Voice and captions

## Record the explanation

Use one narrator for the whole video. Write the script as one person talking, with no dialogue or speaker labels. Use the same provider, voice ID and settings for every take, including retakes and continuations. If one take has to change voice, record them all again.

1. Match the audience the user names. Assume an adult peer who can follow a quick argument. For a general audience, simplify the terminology and keep the pace. Start with a situation that raises a question. Anticipate the listener’s next objection and answer it directly. Let the drawing carry names and supporting numbers.
2. Use the supplied recording or requested speaker first. For new speech, use your harness's speech generation tool if it has one, like Sound's `audiogen:generate-audio` skill in Codex. Use [local Kokoro](#local-narration-with-kokoro) when requested or when there is no such tool. For an open role, listen for a relaxed speaking register and an easy, connected delivery.
3. Direct the speaker to make a point to a colleague on the way to a meeting. Keep an ordinary speaking volume and a close mic. Run short words together. Vary the sentence lengths, answer quick questions immediately and let dry humor pass without a change in voice. Avoid exaggerated emphasis, drawn-out syllables and a pause after every clause.
4. For English, aim for 180 to 195 words per minute including pauses, about 45 to 49 words in 15 seconds. Take quick breaths between connected thoughts. Save a longer beat for a change of subject or a result the viewer needs to see. Measure the pace of the finished recording. Listen at normal speed for a natural rhythm, clear technical terms and a complete last word.
5. Time the drawing to the recording. For fixed durations, trim the script if needed or hold the finished drawing briefly. Keep the original take and any continuation file from the speech tool in the work directory.
6. Pass the finished recording as `--audio voice.wav`. The renderer embeds AAC in the MP4. Short recordings get silence at the end. An overlong recording raises an error to protect the last words. Omit the flag for silent videos. If speech generation is unavailable, finish the visuals with the requested caption settings and say what prevented narration. Keep an explicit voice choice if a provider fails. Never switch providers to bypass a refusal.

## Local narration with Kokoro

Save the spoken script as UTF-8 text in `script.txt`. Spell out technical terms as you want them pronounced. Keep the original spelling in the captions. Use the same helper from either skill.

```sh
skill="<installed sketch-viz directory>"
uv run --script "$skill/scripts/kokoro.py" script.txt voice.wav --timings speech.json --speed 1.1 --sentence-pause 0.22
```

[uv](https://docs.astral.sh/uv/) selects Python 3.11–3.13 and installs the script dependencies in isolation. The first run downloads about 192 MB of [model and voice files](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1) and checks their SHA-256 digests. Speech runs locally on the CPU.

- Kokoro defaults to George (`bm_george`). Set `SKETCH_VIZ_KOKORO_VOICE=af_heart` in your environment to use Heart by default. For a single recording, pass `--voice bf_emma` to override either default. Run the helper with `--list-voices` to see all IDs. The helper infers US or UK English. For other languages, specify a compatible voice and `--lang`.
- Adjust `--speed` for speaking rate and `--sentence-pause` for the gap in seconds. Tune both to the speaker and listen for breaths. The optional `--timings` JSON contains phonemes in seconds. Check them against the recording before grouping them into caption words.
- The cache lives under `sketch-viz/model-files-v1.1` in the system user cache. Set `SKETCH_VIZ_KOKORO_DIR` to a directory containing `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` to reuse a local copy. With dependencies and models cached, use `uv run --offline --script "$skill/scripts/kokoro.py" script.txt voice.wav --offline` to prevent downloads.

## Choose captions independently

| Request | Renderer option |
| --- | --- |
| Highlight words as they are spoken | `--captions highlight` |
| Display each complete phrase without changing its color | `--captions plain` |
| Let the viewer turn subtitles on or off | `--captions track` |
| Show only the artwork and its labels | `--captions off` |

The first two modes draw captions in the selected theme. In dark mode, captions use off-white text. Highlight mode shows upcoming words in gray. Set `--caption-size` for the maximum font size and `--caption-y` for the vertical center measured from the top, both in pixels. Landscape defaults are 36 and 1026. Portrait uses 64 and 1438 for stories or 64 and 1730 for charts. Check that captions clear the diagram at the selected position. Track mode embeds selectable MP4 subtitles. The player controls their appearance. Add `--srt captions.srt` to export a separate timed text file with any mode.

```sh
node "$skill/scripts/render.mjs" story.mjs video.mp4 story 20 --orientation portrait --audio voice.wav --captions plain --caption-size 60 --caption-y 1470 --accent "$accent"
node "$skill/scripts/render.mjs" story.mjs video-cc.mp4 story 20 --audio voice.wav --captions track --srt captions.srt --accent "$accent"
```

## Match the recording

For stories, each beat’s `caption` and `seconds` define the words and duration. For charts, put `cues` in the chart JSON next to `rows`. Each cue uses the chart’s original timeline in seconds, before any duration override. The timelines last 8 seconds for `trend`, 5 for `bars` and 14 for `both`.

```json
{
  "cues": [
    { "start": 0.1, "end": 2.4, "text": "Bike trips fell.", "starts": [0, 0.42, 0.85] },
    { "start": 2.4, "end": 4.9, "text": "Train trips rose." }
  ]
}
```

Keep the spoken words and captions in sync. For highlighted captions, supply `starts` on each beat or cue when word timing is available. Use one offset per whitespace-separated word, measured in seconds from that beat or cue’s start. Without offsets the renderer spaces the highlights evenly. Use `\n` to force a phrase break. A duration override scales the cue boundaries and word offsets with the animation. Verify the final audio against these times.

If sentences run together, extend the quiet between them with room tone from the take. Try adding about 0.1 seconds where needed. Keep the words at their original speed, even when a sentence spans several captions. Extend the preceding beat and shift later motion and cues by the added time. Keep word offsets within each beat unchanged. Check that each gesture still matches the words.

For a change to speaking speed, FFmpeg’s `atempo=1.05` makes speech 5% faster while preserving pitch. Divide the original duration by the same factor and pass it to the renderer with the adjusted audio.
