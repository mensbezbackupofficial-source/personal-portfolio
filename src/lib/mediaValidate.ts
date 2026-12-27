import { BLOCKED_EXT, Category, ExtInfo, MAX_FILE_MB, MediaSettings, extOf, fmtBytes, infoFor } from "./mediaTypes";
const A = (b: Uint8Array, off: number, s: string | number[]) => { const a = typeof s === "string" ? [...s].map(c => c.charCodeAt(0)) : s; return a.every((v, i) => b[off + i] === v); };
const SIGS: Record<string, (b: Uint8Array) => boolean> = {
  jpg: b => A(b, 0, [0xff, 0xd8, 0xff]), png: b => A(b, 0, [0x89, 0x50, 0x4e, 0x47]), gif: b => A(b, 0, "GIF8"), webp: b => A(b, 0, "RIFF") && A(b, 8, "WEBP"),
  avif: b => A(b, 4, "ftyp") && (A(b, 8, "avif") || A(b, 8, "avis")), ftyp: b => A(b, 4, "ftyp"), mov: b => A(b, 4, "ftyp") || ["moov", "mdat", "wide", "free", "skip"].some(k => A(b, 4, k)),
  ebml: b => A(b, 0, [0x1a, 0x45, 0xdf, 0xa3]), mp3: b => A(b, 0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), wav: b => A(b, 0, "RIFF") && A(b, 8, "WAVE"),
  adts: b => b[0] === 0xff && (b[1] & 0xf0) === 0xf0, ogg: b => A(b, 0, "OggS"), flac: b => A(b, 0, "fLaC"), pdf: b => A(b, 0, "%PDF"), pdfps: b => A(b, 0, "%PDF") || A(b, 0, "%!PS"),
  eps: b => A(b, 0, "%!PS") || A(b, 0, [0xc5, 0xd0, 0xd3, 0xc6]), zip: b => A(b, 0, "PK"), rar: b => A(b, 0, "Rar!"), "7z": b => A(b, 0, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]),
  gz: b => A(b, 0, [0x1f, 0x8b]), ole: b => A(b, 0, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), psd: b => A(b, 0, "8BPS"), blend: b => A(b, 0, "BLENDER"), glb: b => A(b, 0, "glTF"),
  woff: b => A(b, 0, "wOFF"), woff2: b => A(b, 0, "wOF2"), ttf: b => A(b, 0, [0, 1, 0, 0]) || A(b, 0, "true"), otf: b => A(b, 0, "OTTO"), ico: b => A(b, 0, [0, 0, 1, 0]),
  text: b => !b.slice(0, 4096).includes(0) || A(b, 0, [0xff, 0xfe]) || A(b, 0, [0xfe, 0xff]), svg: b => !b.slice(0, 4096).includes(0),
};
export type Validated = { ok: true; ext: string; info: ExtInfo; verified: boolean } | { ok: false; error: string };
/** Extension allow/block list, size limit, and real file-signature check. (Server-side: bucket size limit + blocked-extension policy.) */
export async function validateFile(file: File, s: MediaSettings): Promise<Validated> {
  const ext = extOf(file.name);
  if (BLOCKED_EXT.includes(ext)) return { ok: false, error: `".${ext}" files are blocked for security reasons.` };
  const info = infoFor(ext, s);
  if (!info) return { ok: false, error: ext ? `".${ext}" is not a supported file type. Add it under Settings → extra extensions if it is safe.` : "The file has no extension, so its type cannot be determined." };
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  const limit = Math.min(s.limits_mb[info.cat as Category] ?? 25, MAX_FILE_MB) * 1024 * 1024;
  if (file.size > limit) return { ok: false, error: `Too large: ${fmtBytes(file.size)} (limit for ${info.cat} is ${fmtBytes(limit)}).` };
  if (info.sig) { const head = new Uint8Array(await file.slice(0, 4100).arrayBuffer());
    if (!SIGS[info.sig](head)) return { ok: false, error: `The file content does not look like a real .${ext} file (signature mismatch).` }; }
  return { ok: true, ext, info, verified: !!info.sig };
}
const BAD_EL = new Set(["script", "foreignobject", "iframe", "object", "embed", "audio", "video", "animate", "set", "handler", "listener", "canvas", "link", "meta"]);
/** Removes active content from an SVG (scripts, event handlers, external/JS references). Throws if it is not valid SVG. */
export function sanitizeSvg(src: string): string {
  if (/<!(DOCTYPE|ENTITY)/i.test(src)) throw new Error("SVG files with DOCTYPE/ENTITY declarations are not allowed.");
  const doc = new DOMParser().parseFromString(src, "image/svg+xml");
  if (doc.querySelector("parsererror") || doc.documentElement.localName.toLowerCase() !== "svg") throw new Error("Not a valid SVG file.");
  const walk = (el: Element) => {
    for (const c of Array.from(el.children)) {
      const n = c.localName.toLowerCase();
      if (BAD_EL.has(n)) { c.remove(); continue; }
      if (n === "style" && /@import|expression\(|javascript:|url\(\s*['"]?(?!#)/i.test(c.textContent ?? "")) { c.remove(); continue; }
      walk(c);
    }
    for (const a of Array.from(el.attributes)) {
      const name = a.name.toLowerCase(), v = a.value.trim();
      if (name.startsWith("on")) el.removeAttribute(a.name);
      else if ((name === "href" || name.endsWith(":href") || name === "src") && !/^(#|data:image\/(png|jpe?g|gif|webp);)/i.test(v)) el.removeAttribute(a.name);
      else if (name === "style" && /javascript:|expression\(|url\(\s*['"]?(?!#)/i.test(v)) el.removeAttribute(a.name);
    }
  };
  walk(doc.documentElement);
  return new XMLSerializer().serializeToString(doc);
}
