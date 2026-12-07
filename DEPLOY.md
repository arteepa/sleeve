# sleeve on piserver

Public page: `https://tools.artee.xyz/sleeve/`

The site is static. The browser does the work; the server only stores the built files. No secrets, no database, no user uploads, and no external backup. A new build replaces the files. The previous build is not kept on the Pi.

| | |
|---|---|
| Version | 0.1.0 |
| Source | git `main`, clean build of the commit that last changed this file or later; deployed 2026-12-06 |
| Listen | none. The tools gateway mounts this directory. |
| Files | `/srv/apps/sleeve/public` |
| Route | `/sleeve/` on `tools.artee.xyz` |

## Usage count

When a video finishes on `tools.artee.xyz`, the page sends `navigator.sendBeacon('/_e/sleeve/render_ok')` (`src/ui/usage.ts`): no body, no parameters. The tools gateway writes whitelisted events to `/srv/apps/tools/logs/events.log` without IP or user agent; see `tools/DEPLOY.md` in the piserver repository. Nothing is sent on localhost or with `?mock=1`.

## Deploy

Build on the Mac. The Pi does not need Node.

```sh
npm ci
npm run build
```

`dist/` is the site. Sync its contents to `/srv/apps/sleeve/public/` (not the `dist` directory itself). Then confirm from the Pi:

```sh
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8100/sleeve/
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8100/sleeve/es/
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8100/sleeve/ffmpeg/manifest.json
```

The built pages use relative URLs, so they have to be opened at `/sleeve/` and `/sleeve/es/` (Spanish), with the slash. `/sleeve` redirects there. Hashed files under `assets/` can be cached for a year. `index.html` is `no-cache`. The ffmpeg core is the split files under `ffmpeg/`; the page checks their size and SHA-256.

The gateway config is the `tools/` directory in the piserver repository. This application does not run its own container.

## Network

Nothing runs in the background. If the Pi loses its network, an open browser tab can still finish a video it has already started, because the audio and the cover stay on that computer. Loading the page or the ffmpeg core waits until the tunnel is back.
