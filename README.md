# The Last Lantern

An original five-minute 3D fantasy short about a child, a fallen star, and a lost sky whale. The scenes, characters, music and sound effects are procedural and original.

## Watch

The finished video is [The Last Lantern](film/the-last-lantern.mp4). It includes music, sound effects and English captions.

## Preview the animation

Install Node.js, Python 3 and the dependencies, then run:

```sh
npm ci
npm run preview
```

Open <http://localhost:8000>. Use the play/pause button and timeline to explore all five minutes. The browser preview is silent; the rendered MP4 contains the original score and effects.

## Render locally

Install FFmpeg (including `ffprobe`) and Chromium, then run:

```sh
npm ci
python3 render.py
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,pix_fmt,width,height -of json film/the-last-lantern.mp4
```

By default the renderer uses `/usr/bin/chromium` if present or Playwright's installed Chromium. For the latter, run `npx playwright install chromium` first. Set `CHROMIUM` to use another executable. The default 480×270, 8 fps render is designed for CPU-only machines and can take a long time. For a quick beginning-only check use `python3 render.py --duration 10 --output /tmp/lantern-preview.mp4`. Adjust `--width`, `--height` (both even), and `--fps` for higher quality; the complete film defaults to exactly 300 seconds.

Three.js renders the village and floating forest, Babylon.js renders the magical star world, and Python generates the audio and orchestrates frame capture and FFmpeg encoding. The **Render The Last Lantern** GitHub Actions workflow can also be started manually; its `the-last-lantern` artifact contains the full MP4.
