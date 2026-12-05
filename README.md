# sleeve

A free tool for independent musicians and small labels. Drop a cover image and an audio master, click once, and download a video ready to upload to YouTube: the cover centered on a black 16:9 frame, as long as the track.

- **Private.** Everything runs in your browser tab. Your files are never uploaded, which makes it safe for unreleased masters.
- **Up to 4K.** Choose 2160p, 1440p or 1080p. Higher-resolution uploads get a sharper cover on YouTube.
- **Audio untouched.** The audio is never re-compressed. Lossless masters stay lossless.
- No accounts, no ads, no limits, no analytics. Open source.

## How it works

The page runs [FFmpeg](https://ffmpeg.org/) compiled to WebAssembly ([ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm), single-thread core, so no special cross-origin headers are needed) with the x264 encoder.

1. The cover is fitted inside the chosen frame (never cropped) and encoded once as a short still segment with x264.
2. That segment is looped for the length of the track using stream copy, so the long video is never re-encoded frame by frame.
3. The audio is attached without lossy re-encoding:
   - WAV / AIFF (PCM), MP3 and AAC are stream-copied untouched.
   - FLAC and ALAC are decoded losslessly to PCM (identical samples).
4. The output is always a `.mov` file (YouTube accepts it): it holds PCM untouched, and macOS plays MP3-in-MP4 silent.

The ffmpeg core (~32 MB) is served from this site, never from a CDN, and is downloaded in the background as soon as you add a file.

YouTube re-encodes every upload for streaming, and its audio quality does not depend on the video resolution. What this tool guarantees is that YouTube receives your master without an extra lossy generation, and a cover rendered at up to 4K.

## Development

Requires Node.js and npm.

```sh
npm install
npm run dev      # local dev server
npm run build    # typecheck + production build into dist/
```

Open `/engine-test.html` on the dev server to drive the engine directly, without the interface (useful for testing browsers). With files in the gitignored `test-assets/` folder, `?image=cover.jpg&audio=song.wav&res=1080p&run=1` loads them and renders automatically. It is left out of production builds unless `ENGINE_TEST=1` is set.

Add `?mock=1` to the URL to develop the interface against a fake engine (`src/ui/dev-mock-engine.ts`); `&fail=<error-code>` simulates an engine error. Add `?lang=en` or `?lang=es` to force a language.

Project layout:

- `src/engine/` — the ffmpeg.wasm engine. `types.ts` is the contract with the interface.
- `src/ui/` — the page: state, drop zone, preview, quality, progress/result panels.
- `src/i18n/` — English (source of truth) and Spanish strings.
- `scripts/prepare-ffmpeg.mjs` — copies the ffmpeg core into `public/ffmpeg/` before dev and build.

## Privacy

The site makes no requests other than loading its own files. Your images and audio are read and processed locally in your browser and are never sent anywhere. There are no cookies, trackers or analytics. A manual language choice is remembered in your browser's local storage.

## License

GPL-2.0-or-later. See [LICENSE](LICENSE) for the GNU General Public License, version 2. You may use, modify and redistribute this project under version 2 of the license or, at your option, any later version.

This project distributes a build of FFmpeg that includes x264, both licensed under the GPL.
