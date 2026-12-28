// Export an SVG scene with the same font and fixed timestamps for stills and movies.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { parseArgs } from 'node:util'
import { icons } from './icons.mjs'
import { paletteFor } from './theme.mjs'

const fps = 30
const read = (file, encoding = 'utf8') => readFileSync(new URL(file, import.meta.url), encoding)
const chromePath = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(path => existsSync(path))

// A private pipe avoids opening a debug port. An isolated profile keeps the user's tabs separate.
// Commands run sequentially. Chrome can interleave notifications with their replies.
function protocol(chrome) {
  const input = chrome.stdio[3]
  const output = chrome.stdio[4].setEncoding('utf8')[Symbol.asyncIterator]()
  let id = 0
  let buffer = ''
  return async (method, params = {}, sessionId) => {
    input.write(JSON.stringify({ id: ++id, method, params, sessionId }) + '\0')
    while (true) {
      while (!buffer.includes('\0')) {
        const { value, done } = await output.next()
        if (done) { throw Error('Chrome closed before completing ' + method) }
        buffer += value
      }
      const end = buffer.indexOf('\0')
      const reply = JSON.parse(buffer.slice(0, end))
      buffer = buffer.slice(end + 1)
      if (reply.id !== id) { continue }
      if (reply.error) { throw Error(reply.error.message) }
      return reply.result
    }
  }
}

// Runs in an empty Chrome tab. Embed the font in the SVG as well as the measuring canvas.
async function prepare({ code, palette, captionCode, captions, font, family, license, spec, icons, view, width, height, story, narrated }) {
  const { setup } = await import('data:text/javascript;base64,' + code)
  const { setupCaptions } = await import('data:text/javascript;base64,' + captionCode)
  const url = 'url(data:font/woff2;base64,' + font + ')'
  document.fonts.add(await new FontFace(family, url).load())
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  const source = story ? (await import('data:text/javascript;base64,' + spec)).default : spec
  const scene = setup(source, icons, view, context, palette)
  const cues = scene.cues ?? spec.cues ?? []
  if (!Array.isArray(cues)) { throw Error('Expected an array of caption cues.') }
  // Story cues are only available after loading the drawing in Chrome.
  const automatic = height > width ? 'highlight' : narrated ? 'track' : 'off'
  const mode = captions.mode ?? (cues.length ? automatic : 'off')
  if (captions.mode && mode !== 'off' && !cues.length) { throw Error('Provide caption text for this mode.') }
  if (mode !== 'off' && cues.some(cue => cue.end > scene.seconds + 1e-6)) {
    throw Error('Caption ends after the original ' + scene.seconds + 's timeline.')
  }
  const caption = setupCaptions(cues, context, { ...captions, mode, width, height, family, story })
  const header = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <metadata>${license}</metadata><style>@font-face{font-family:${family};src:${url}}</style>`
  window.frame = async (progress, vector) => {
    // A finished still shows the last visible caption, just before the timeline ends.
    const time = progress === 1 ? scene.seconds - 1e-7 : progress * scene.seconds
    const svg = header + scene.draw(progress) + caption(time) + '</svg>'
    if (vector) { return svg }
    const img = new Image()
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    try {
      await img.decode()
      context.drawImage(img, 0, 0)
      return canvas.toDataURL('image/png').split(',')[1]
    } finally {
      URL.revokeObjectURL(img.src)
    }
  }
  return { duration: scene.seconds, cues, mode }
}

// Use the same clock for MP4 subtitles and SRT files, even when the movie is retimed.
function subtitles(cues, duration, seconds) {
  if (!cues.length) { throw Error('Subtitles require timed captions.') }
  const stamp = time => new Date(Math.round(time * seconds * 1000 / duration)).toISOString().slice(11, 23).replace('.', ',')
  return cues.map(({ start, end, text }, i) => {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= end || end > duration + 1e-6 ||
        (i && start < cues[i - 1].end) || !text?.trim() || stamp(start) === stamp(end)) {
      throw Error('Check subtitle text and times at cue ' + (i + 1))
    }
    return [i + 1, stamp(start) + ' --> ' + stamp(end), text.trim(), ''].join('\n')
  }).join('\n')
}

// A short recording can end before the last visual hold. Never silently cut a longer reading.
function voiceInput(file, seconds) {
  const raw = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries',
    'stream=duration:format=duration', '-of', 'json', resolve(file)], { encoding: 'utf8' })
  const { streams, format } = JSON.parse(raw)
  const length = Number(streams[0]?.duration ?? format.duration)
  if (!streams.length || !(length > 0)) { throw Error('Could not measure the narration.') }
  if (length > seconds + .5 / fps) {
    throw Error(`Narration lasts ${length}s. Shorten it or increase the video duration above ${seconds}s.`)
  }
  return ['-i', resolve(file)]
}

// Feed complete PNG frames to the encoder with backpressure, including an exact final pose.
async function movie(frame, output, seconds, audio, track) {
  const count = Math.round(fps * seconds)
  async function* frames() {
    for (let n = 0; n < count; n++) {
      yield Buffer.from(await frame(n === count - 1 ? 1 : n / count), 'base64')
    }
  }
  const inputs = audio ? voiceInput(audio, seconds) : []
  const streams = ['-map', '0:v:0']
  if (audio) {
    streams.push('-map', '1:a:0', '-af', `apad=whole_dur=${seconds},atrim=end=${seconds}`, '-c:a', 'aac', '-b:a', '160k', '-ar', '48000')
  }
  if (track) {
    inputs.push('-f', 'srt', '-i', track)
    streams.push('-map', audio ? '2:s:0' : '1:s:0', '-c:s', 'mov_text', '-disposition:s:0', '0', '-metadata:s:s:0', 'handler_name=Captions')
  }
  const encoder = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps),
    '-vcodec', 'png', '-i', 'pipe:0', ...inputs, ...streams, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', resolve(output)], { stdio: ['pipe', 'ignore', 'inherit'] })
  const [[status]] = await Promise.all([once(encoder, 'close'), pipeline(frames(), encoder.stdin)])
  if (status !== 0) { throw Error('FFmpeg could not write ' + output) }
}

/** Look beside the input so covers and revisions share the saved pen across output directories. */
function savedAccent(input) {
  const path = join(dirname(input), 'story.accent')
  if (existsSync(path)) { return readFileSync(path, 'utf8').trim() || undefined }
}

/** Resolve the scene relative to the skill even when run from another project or symlink. */
async function render() {
  const string = { type: 'string' }
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    orientation: string, theme: string, accent: string, audio: string, captions: string, 'caption-size': string, 'caption-y': string, srt: string,
  } })
  let [input, output, view, length] = positionals
  const { audio, srt, theme = 'light' } = values
  let mode = values.captions
  const size = values['caption-size'] == null ? undefined : Number(values['caption-size'])
  const y = values['caption-y'] == null ? undefined : Number(values['caption-y'])
  const format = extname(output || '').toLowerCase()
  if (!input || !['.png', '.svg', '.mp4'].includes(format) || positionals.length > 4) {
    throw Error('Usage: node render.mjs INPUT OUT.{png,svg,mp4} [story|trend|bars|both|short|cover] [seconds] [--orientation landscape|portrait] [--theme light|dark] [--accent NAME] [--audio FILE] [--captions highlight|plain|track|off] [--caption-size PX] [--caption-y PX] [--srt FILE]')
  }
  const palette = paletteFor(theme, values.accent ?? savedAccent(input))
  if (format !== '.mp4' && (audio || srt || mode === 'track')) { throw Error('Audio and subtitle tracks require MP4.') }
  if (srt && extname(srt).toLowerCase() !== '.srt') { throw Error('Use an .srt filename for the subtitle file.') }
  if (audio && resolve(audio) === resolve(output)) { throw Error('Use a separate path for the output video.') }
  if ((size !== undefined && !(size > 0)) || (y !== undefined && !Number.isFinite(y))) {
    throw Error('Use a positive caption size and a numeric vertical center.')
  }
  // The short and cover templates use fixed portrait coordinates.
  const fixedPortrait = view === 'short' || view === 'cover'
  const orientation = values.orientation ?? (fixedPortrait ? 'portrait' : 'landscape')
  if (!['landscape', 'portrait'].includes(orientation)) { throw Error('Choose --orientation landscape or portrait.') }
  if (fixedPortrait && orientation !== 'portrait') { throw Error('Use story for a landscape drawing.') }
  if (!view && extname(input).toLowerCase() === '.mjs') { view = 'story' }
  const story = fixedPortrait || view === 'story'
  const [width, height] = orientation === 'portrait' ? [1080, 1920] : [1920, 1080]
  const family = story ? 'PatrickHand' : 'Excalifont'
  const spec = story ? readFileSync(input, 'base64') : JSON.parse(readFileSync(input, 'utf8'))
  view ??= spec.rows?.every(r => r.values?.length === 1) ? 'bars' : 'trend'
  if (size != null || y != null) {
    mode ??= format === '.mp4' ? 'highlight' : 'plain'
    if (mode === 'off' || mode === 'track') { throw Error('Use highlight or plain to set caption size and position.') }
  }
  if (format !== '.mp4') { mode ??= 'off' }
  if (!story && !['trend', 'bars', 'both'].includes(view)) { throw Error('Unknown view: ' + view) }
  if (view === 'both' && format !== '.mp4') { throw Error('Use MP4 for a two-part chart.') }
  if (view === 'cover' && format === '.mp4') { throw Error('Use PNG or SVG for a cover.') }
  if (!chromePath || !existsSync(chromePath)) { throw Error('Set CHROME_PATH to your Chrome or Chromium executable.') }

  const profile = mkdtempSync(join(tmpdir(), 'sketch-viz-'))
  const chrome = spawn(chromePath, ['--headless', '--remote-debugging-pipe', '--disable-background-networking',
    '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + profile, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })
  // The debugging pipe can outlive Chrome. Wait for process exit before removing its profile.
  const exited = new Promise(resolve => {
    chrome.once('exit', resolve)
    chrome.once('error', resolve)
  })
  try {
    await once(chrome, 'spawn')
    const send = protocol(chrome)
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    async function evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate',
        { expression, awaitPromise: true, returnByValue: true }, sessionId)
      if (exceptionDetails) { throw Error(exceptionDetails.exception?.description?.split('\n')[0] || exceptionDetails.text) }
      return result.value
    }
    const assets = {
      spec, icons, view, width, height, family, story, narrated: Boolean(audio),
      code: read(story ? 'short.mjs' : 'scene.mjs', 'base64'),
      palette: story ? palette.story : palette.chart,
      captions: { mode, size, y, ...palette.captions }, captionCode: read('captions.mjs', 'base64'),
      font: read(`../assets/${family}-Regular.woff2`, 'base64'),
      license: read(`../assets/${family}-OFL.txt`).replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
    }
    const { duration, cues, mode: resolvedMode } = await evaluate(`(${prepare})(${JSON.stringify(assets)})`)
    const seconds = Math.round(Number(length ?? duration) * fps) / fps
    if (!Number.isFinite(seconds) || seconds < 1) { throw Error('Use a duration of at least one second.') }
    const frame = progress => evaluate(`window.frame(${progress}, ${format === '.svg'})`)
    if (format === '.mp4') {
      await evaluate('window.frame(1, true)')
      const track = resolvedMode === 'track' ? join(profile, 'subtitles.srt') : undefined
      const content = track || srt ? subtitles(cues, duration, seconds) : undefined
      if (track) { writeFileSync(track, content) }
      await movie(frame, output, seconds, audio, track)
      if (srt) { writeFileSync(srt, content) }
    } else {
      writeFileSync(output, await frame(1), format === '.svg' ? 'utf8' : 'base64')
    }
    console.log(`Wrote ${output} (${view}, ${width}×${height}, ${theme}, accent ${palette.accentName}${format === '.mp4' ? ', ' + +seconds.toFixed(3) + 's' : ''})`)
  } finally {
    chrome.kill()
    await exited
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
  }
}

render().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
