// Browser-only helpers: hashing, dimensions, duration, thumbnails/posters. All best-effort: failures return {} / null.
export async function sha256Hex(blob: Blob): Promise<string> { const d = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const withUrl = async <T,>(blob: Blob, fn: (u: string) => Promise<T>): Promise<T> => { const u = URL.createObjectURL(blob); try { return await fn(u); } finally { URL.revokeObjectURL(u); } };
const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>(r => c.toBlob(r, type, q));
function drawScaled(src: CanvasImageSource, w: number, h: number, max: number) { const k = Math.min(1, max / Math.max(w, h)); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext("2d")!.drawImage(src, 0, 0, c.width, c.height); return c; }
export const imageMeta = (blob: Blob) => withUrl(blob, u => new Promise<{ width?: number; height?: number; thumb?: Blob | null }>(res => {
  const img = new Image(); img.onerror = () => res({});
  img.onload = async () => { try { res({ width: img.naturalWidth, height: img.naturalHeight, thumb: img.naturalWidth ? await toBlob(drawScaled(img, img.naturalWidth, img.naturalHeight, 480), "image/webp", 0.8) : null }); } catch { res({ width: img.naturalWidth, height: img.naturalHeight }); } };
  img.src = u; }));
export const videoMeta = (blob: Blob) => withUrl(blob, u => new Promise<{ width?: number; height?: number; duration?: number; thumb?: Blob | null }>(res => {
  const v = document.createElement("video"); v.muted = true; v.preload = "metadata"; v.playsInline = true; let done = false;
  const finish = (x: any) => { if (!done) { done = true; res(x); } }; setTimeout(() => finish({ duration: isFinite(v.duration) ? v.duration : undefined }), 8000);
  v.onerror = () => finish({});
  v.onloadedmetadata = () => { const base = { width: v.videoWidth || undefined, height: v.videoHeight || undefined, duration: isFinite(v.duration) ? v.duration : undefined }; v.onseeked = async () => { try { finish({ ...base, thumb: await toBlob(drawScaled(v, v.videoWidth, v.videoHeight, 480), "image/webp", 0.8) }); } catch { finish(base); } }; try { v.currentTime = Math.min(1, (v.duration || 2) / 2); } catch { finish(base); } };
  v.src = u; }));
export const audioMeta = (blob: Blob) => withUrl(blob, u => new Promise<{ duration?: number }>(res => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => res({ duration: isFinite(a.duration) ? a.duration : undefined }); a.onerror = () => res({}); setTimeout(() => res({}), 8000); a.src = u; }));
