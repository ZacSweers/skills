# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["kokoro-onnx==0.6.1", "numpy>=2.0.2,<3", "onnxruntime>=1.20.1,<2"]
# ///
"""Synthesize a local narration WAV for the sketch renderer. Cache verified models outside the skill."""

import argparse
import hashlib
import json
import math
import os
import shutil
import sys
import tempfile
import wave
from pathlib import Path
from urllib.request import urlopen

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

RELEASE = "model-files-v1.1"
BASE = f"https://github.com/thewh1teagle/kokoro-onnx/releases/download/{RELEASE}"
MODEL = "kokoro-v1.0.fp16.onnx"
VOICES = "voices-v1.0.bin"
# SHA-256 digests published with the release, checked before ONNX or NumPy reads either file.
DIGESTS = {
    MODEL: "f3a290d384fbb27966d462905c71a46cef9e5fd00516b40df32a0b4afe77ac96",
    VOICES: "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}


def model_dir():
    """Allow a preloaded directory for hosts with restricted networking."""
    if override := os.getenv("SKETCH_VIZ_KOKORO_DIR"):
        return Path(override).expanduser()
    default = Path.home() / ("Library/Caches" if sys.platform == "darwin" else ".cache")
    return Path(os.getenv("XDG_CACHE_HOME") or default) / "sketch-viz" / RELEASE


def verify(path, name):
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != DIGESTS[name]:
            raise ValueError(f"SHA-256 mismatch for {name}. Check the file in {path.parent}.")


def asset(name, offline):
    """Publish a finished file atomically, even if several renders start at once."""
    path = model_dir() / name
    if path.is_file():
        verify(path, name)
    else:
        if offline:
            raise FileNotFoundError(f"Missing {path}. Preload it from {BASE}/{name}.")
        path.parent.mkdir(parents=True, exist_ok=True)
        print(f"Downloading {name} to {path.parent}", file=sys.stderr)
        with tempfile.TemporaryDirectory(dir=path.parent) as folder:
            temp = Path(folder) / name
            with urlopen(f"{BASE}/{name}", timeout=90) as response, temp.open("wb") as out:
                shutil.copyfileobj(response, out)
            verify(temp, name)
            temp.replace(path)
    return str(path)


def load_model(offline):
    """Use the CPU runtime, which lacks kernels for folding some FP16 constants."""
    session = ort.InferenceSession(
        asset(MODEL, offline),
        providers=["CPUExecutionProvider"],
        disabled_optimizers=["ConstantFolding"],
    )
    return Kokoro.from_session(session, asset(VOICES, offline))


def save_wav(path, audio, rate):
    """Write a mono PCM take with peak headroom for AAC encoding."""
    peak = np.max(np.abs(audio)) if audio.size else 0
    if not math.isfinite(peak) or peak <= 0:
        raise ValueError("Kokoro returned empty or invalid audio.")
    with wave.open(str(path), "wb") as output:
        output.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        output.writeframes(np.rint(audio * (26000 / peak)).astype("<i2").tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("script", nargs="?", type=Path, help="Plain UTF-8 narration text")
    parser.add_argument("output", nargs="?", type=Path, help="Destination .wav file")
    parser.add_argument(
        "--voice",
        default=os.getenv("SKETCH_VIZ_KOKORO_VOICE") or "bm_george",
        help="Override SKETCH_VIZ_KOKORO_VOICE for this recording (default: %(default)s)",
    )
    parser.add_argument("--lang", help="eSpeak language, inferred for American and British voices")
    parser.add_argument("--speed", type=float, default=1.0, help="Speaking rate from 0.5 to 2 (default: %(default)s)")
    parser.add_argument("--sentence-pause", type=float, default=0.35, help="Target sentence gap in seconds (default: %(default)s)")
    parser.add_argument("--timings", type=Path, help="Optional JSON file with phoneme times in seconds")
    parser.add_argument("--list-voices", action="store_true", help="List the IDs in the voice bank")
    parser.add_argument("--offline", action="store_true", help="Require previously downloaded models")
    args = parser.parse_args()
    if args.list_voices:
        with np.load(asset(VOICES, args.offline)) as bank:
            print("\n".join(sorted(bank.files)))
        return
    if not args.script or not args.output or args.output.suffix.lower() != ".wav":
        parser.error("Provide a text file and an output .wav path.")
    paths = [p.resolve() for p in (args.script, args.output, args.timings) if p]
    if len(set(paths)) != len(paths):
        parser.error("Use separate files for the script, WAV and timings.")
    if not 0.5 <= args.speed <= 2:
        parser.error("Use a speed from 0.5 to 2.")
    if not math.isfinite(args.sentence_pause) or args.sentence_pause < 0:
        parser.error("Use a finite, nonnegative sentence pause in seconds.")
    language = args.lang or {"a": "en-us", "b": "en-gb"}.get(args.voice[:1])
    if not language:
        parser.error("Specify --lang for voices outside US and UK English.")
    text = args.script.read_text(encoding="utf-8").strip()
    if not text:
        parser.error("The narration text is empty.")

    model = load_model(args.offline)
    if args.voice not in model.get_voices():
        parser.error(f"Unknown voice {args.voice!r}. Check --list-voices.")
    audio, rate, timings = model.create_timed(
        text, voice=args.voice, speed=args.speed, lang=language, sentence_pause=args.sentence_pause
    )
    save_wav(args.output, audio, rate)
    if args.timings:
        data = [{"phoneme": t.phoneme, "start": t.start, "end": t.end} for t in timings]
        args.timings.write_text(json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {args.output} ({args.voice}, {len(audio) / rate:.3f}s, {rate} Hz)")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError) as error:
        sys.exit(f"Kokoro: {error}")
