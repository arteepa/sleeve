/**
 * Anonymous usage count. When a video finishes, the page asks its own server for
 * `/_e/sleeve/render_ok`: no body, no parameters, nothing about the files or the person.
 * The tools gateway counts that line (see piserver `tools/DEPLOY.md`).
 * Only on the published site, so local development and tests never count.
 */
const HOST = 'tools.artee.xyz';

export function countRender(): void {
  if (location.hostname !== HOST || typeof navigator.sendBeacon !== 'function') return;
  try {
    navigator.sendBeacon('/_e/sleeve/render_ok');
  } catch {
    // Counting must never affect the tool.
  }
}
