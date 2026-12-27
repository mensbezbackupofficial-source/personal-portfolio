// Central media registry: categories, supported extensions, preview capabilities, limits and the security block list.
export type Category = "images" | "video" | "audio" | "documents" | "design" | "web" | "other";
export type Preview = "image" | "video" | "audio" | "pdf" | "text" | "font" | "none";
export type ExtInfo = { cat: Category; mime: string; preview: Preview; sig?: string };
export const CATEGORIES: Category[] = ["images", "video", "audio", "documents", "design", "web", "other"];
export const CATEGORY_LABEL: Record<Category, string> = { images: "Images & Graphics", video: "Video", audio: "Audio", documents: "Documents & Archives", design: "Design & Creative", web: "Fonts & Web Assets", other: "Other" };
const e = (cat: Category, mime: string, preview: Preview, sig?: string): ExtInfo => ({ cat, mime, preview, sig });
const OOXML = (k: string) => `application/vnd.openxmlformats-officedocument.${k}`;
export const EXT: Record<string, ExtInfo> = {
  jpg: e("images", "image/jpeg", "image", "jpg"), jpeg: e("images", "image/jpeg", "image", "jpg"), png: e("images", "image/png", "image", "png"), webp: e("images", "image/webp", "image", "webp"),
  avif: e("images", "image/avif", "image", "avif"), gif: e("images", "image/gif", "image", "gif"), svg: e("images", "image/svg+xml", "image", "svg"),
  mp4: e("video", "video/mp4", "video", "ftyp"), webm: e("video", "video/webm", "video", "ebml"), mov: e("video", "video/quicktime", "video", "mov"),
  mp3: e("audio", "audio/mpeg", "audio", "mp3"), wav: e("audio", "audio/wav", "audio", "wav"), m4a: e("audio", "audio/mp4", "audio", "ftyp"), aac: e("audio", "audio/aac", "audio", "adts"), ogg: e("audio", "audio/ogg", "audio", "ogg"), flac: e("audio", "audio/flac", "audio", "flac"),
  pdf: e("documents", "application/pdf", "pdf", "pdf"), txt: e("documents", "text/plain", "text", "text"), csv: e("documents", "text/csv", "text", "text"),
  doc: e("documents", "application/msword", "none", "ole"), docx: e("documents", OOXML("wordprocessingml.document"), "none", "zip"),
  xls: e("documents", "application/vnd.ms-excel", "none", "ole"), xlsx: e("documents", OOXML("spreadsheetml.sheet"), "none", "zip"),
  ppt: e("documents", "application/vnd.ms-powerpoint", "none", "ole"), pptx: e("documents", OOXML("presentationml.presentation"), "none", "zip"),
  zip: e("documents", "application/zip", "none", "zip"), rar: e("documents", "application/vnd.rar", "none", "rar"), "7z": e("documents", "application/x-7z-compressed", "none", "7z"),
  tar: e("documents", "application/x-tar", "none"), gz: e("documents", "application/gzip", "none", "gz"),
  psd: e("design", "image/vnd.adobe.photoshop", "none", "psd"), ai: e("design", "application/postscript", "none", "pdfps"), eps: e("design", "application/postscript", "none", "eps"),
  sketch: e("design", "application/octet-stream", "none", "zip"), fig: e("design", "application/octet-stream", "none"), xd: e("design", "application/octet-stream", "none", "zip"),
  blend: e("design", "application/octet-stream", "none", "blend"), fbx: e("design", "application/octet-stream", "none"), obj: e("design", "text/plain", "none", "text"),
  glb: e("design", "model/gltf-binary", "none", "glb"), gltf: e("design", "model/gltf+json", "none", "text"), stl: e("design", "model/stl", "none"), dxf: e("design", "application/octet-stream", "none"),
  woff: e("web", "font/woff", "font", "woff"), woff2: e("web", "font/woff2", "font", "woff2"), ttf: e("web", "font/ttf", "font", "ttf"), otf: e("web", "font/otf", "font", "otf"),
  ico: e("web", "image/x-icon", "image", "ico"), json: e("web", "application/json", "text", "text"),
};
/** Mirrors the restrictive storage policy in supabase/proposed/0005_media_library.sql — keep both lists identical. */
export const BLOCKED_EXT = ["exe","dll","bat","cmd","com","scr","msi","msp","sh","bash","zsh","ps1","psm1","vbs","vbe","js","jse","mjs","cjs","wsf","wsh","jar","apk","ipa","app","dmg","pkg","deb","rpm","lnk","reg","hta","cpl","html","htm","xhtml","xht","php","phtml","asp","aspx","jsp","cgi","pl","py","rb","swf","svgz"];
export type MediaSettings = { limits_mb: Record<Category, number>; quota_mb: number; extra_extensions: string[] };
export const MAX_FILE_MB = 50; // bucket-level cap (Supabase Free per-file limit)
export const DEFAULT_SETTINGS: MediaSettings = { limits_mb: { images: 25, video: 50, audio: 50, documents: 50, design: 50, web: 10, other: 25 }, quota_mb: 1024, extra_extensions: [] };
export const PUBLIC_BUCKET = "public-media", PRIVATE_BUCKET = "private-media";
export const extOf = (name: string) => { const i = name.lastIndexOf("."); return i > 0 ? name.slice(i + 1).toLowerCase() : ""; };
export const infoFor = (ext: string, s: MediaSettings = DEFAULT_SETTINGS): ExtInfo | null => EXT[ext] ?? (s.extra_extensions.includes(ext) && !BLOCKED_EXT.includes(ext) ? e("other", "application/octet-stream", "none") : null);
export const fmtBytes = (n: number | null | undefined) => { if (n == null) return "—"; const u = ["B", "KB", "MB", "GB"]; let i = 0, v = n; while (v >= 1024 && i < 3) { v /= 1024; i++; } return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${u[i]}`; };
export const fmtDuration = (s: number | null | undefined) => { if (s == null) return "—"; const m = Math.floor(s / 60), r = Math.round(s % 60); return `${m}:${String(r).padStart(2, "0")}`; };
export const slugify = (s: string) => s.toLowerCase().replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
/** Capability matrix row for an extension (what the UI can do with it). */
export const capabilities = (ext: string) => { const i = EXT[ext]; if (!i) return null;
  return { ext, cat: i.cat, preview: i.preview === "none" ? "Download only" : ({ image: "Inline image", video: "Video player", audio: "Audio player", pdf: "PDF viewer", text: "Text viewer", font: "Font sample" } as Record<string, string>)[i.preview],
    metadata: i.cat === "images" ? "Dimensions" : i.cat === "video" ? "Duration, resolution, poster" : i.cat === "audio" ? "Duration" : "Size & type",
    thumbnail: ext !== "svg" && ext !== "ico" && (i.cat === "images" || i.cat === "video"), verified: !!i.sig, download: true }; };
