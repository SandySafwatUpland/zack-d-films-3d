#!/usr/bin/env python3
"""Render The Last Lantern with a local browser and original synthesized audio."""

import argparse
import array
import functools
import http.server
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import wave

ROOT = Path(__file__).resolve().parent
RATE = 22050


def create_audio(path, duration):
    """A gentle original arpeggio, melody, and timed magical sound effects."""
    chords = ((0, 4, 7), (5, 9, 12), (7, 11, 14), (0, 4, 7),
              (9, 12, 16), (5, 9, 12), (2, 5, 9), (7, 11, 14))
    melody = (12, 16, 19, 16, 14, 12, 9, 7, 9, 12, 14, 16, 19, 16, 14, 12)
    effects = (23, 39, 68, 96, 123, 151, 185, 213, 239, 265, 281)
    samples = array.array("h")
    for i in range(round(duration * RATE)):
        t = i / RATE
        beat = int(t / 0.75)
        phase = t % 0.75
        chord = chords[(beat // 8) % len(chords)]
        note = chord[beat % 3]
        freq = 130.8128 * 2 ** (note / 12)
        bell = math.exp(-phase * 3.2) * (
            math.sin(2 * math.pi * freq * t) + 0.25 * math.sin(2 * math.pi * freq * 2 * t))
        bass_freq = 65.4064 * 2 ** (chord[0] / 12)
        bass = math.sin(2 * math.pi * bass_freq * t) * 0.25
        phrase = t % 1.5
        mf = 130.8128 * 2 ** (melody[(beat // 2) % len(melody)] / 12)
        lead = math.sin(2 * math.pi * mf * t) * math.exp(-phrase * 1.8) * 0.26
        shimmer = 0.0
        for cue in effects:
            elapsed = t - cue
            if 0 <= elapsed < 2:
                shimmer += math.sin(2 * math.pi * (620 + elapsed * 210) * elapsed) * math.exp(-elapsed * 2) * 0.18
        fade = min(1.0, t / 3, max(0, (duration - t) / 4))
        value = (bell * 0.20 + bass + lead + shimmer) * fade
        samples.append(max(-32768, min(32767, int(value * 20000))))
    if sys.byteorder != "little":
        samples.byteswap()
    with wave.open(str(path), "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(RATE)
        audio.writeframes(samples.tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="film/the-last-lantern.mp4")
    parser.add_argument("--fps", type=int, default=8)
    parser.add_argument("--width", type=int, default=480)
    parser.add_argument("--height", type=int, default=270)
    parser.add_argument("--duration", type=int, default=300,
                        help="Seconds to render from the beginning (default: complete film)")
    args = parser.parse_args()
    if args.fps < 1 or args.duration < 1 or args.duration > 300 or min(args.width, args.height) < 2 or args.width % 2 or args.height % 2:
        parser.error("Use positive fps, duration 1–300, and positive even dimensions")
    for tool in ("node", "ffmpeg"):
        if not shutil.which(tool):
            parser.error(f"{tool} is required")
    output = Path(args.output).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/?render=1"
    try:
        with tempfile.TemporaryDirectory() as temp:
            audio = Path(temp) / "score.wav"
            video = Path(temp) / "film.mp4"
            print("Composing original audio...", flush=True)
            create_audio(audio, args.duration)
            print("Rendering frames and encoding...", flush=True)
            frames = subprocess.Popen(
                ["node", str(ROOT / "render_frames.cjs"), url, str(args.width),
                 str(args.height), str(args.fps), str(args.duration)], stdout=subprocess.PIPE, cwd=ROOT)
            try:
                encoded = subprocess.run(
                    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                     "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(args.fps),
                     "-i", "pipe:0", "-i", str(audio), "-c:v", "libx264", "-preset", "ultrafast",
                     "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k",
                     "-t", str(args.duration), "-movflags", "+faststart", str(video)],
                    stdin=frames.stdout, check=False)
                frames.stdout.close()
                frame_status = frames.wait()
                if encoded.returncode or frame_status:
                    raise RuntimeError(f"Rendering failed (browser {frame_status}, ffmpeg {encoded.returncode})")
            finally:
                if frames.poll() is None:
                    frames.kill()
                    frames.wait()
            shutil.copyfile(video, output)
            print(f"Finished: {output}", flush=True)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
