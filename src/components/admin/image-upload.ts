/** Turns an uploaded picture into a small data URL that fits in browser storage. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_STORED_CHARS = 450_000;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];

export function checkUpload(file: { type: string; size: number }): string | null {
  if (!TYPES.includes(file.type)) return "Choose a JPG, PNG, WebP, GIF or SVG picture.";
  if (file.size > MAX_UPLOAD_BYTES) return "That picture is over 5 MB. Choose a smaller one.";
  return null;
}

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("read failed"));
    r.readAsDataURL(file);
  });

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("decode failed"));
    img.src = src;
  });

export async function processImage(file: File): Promise<{ url: string } | { error: string }> {
  const problem = checkUpload(file);
  if (problem) return { error: problem };
  try {
    const original = await readDataUrl(file);
    if (original.length <= MAX_STORED_CHARS) return { url: original };
    const img = await loadImage(original);
    for (const [maxSide, quality] of [[1600, 0.82], [1400, 0.75], [1100, 0.7], [800, 0.65]] as const) {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // WebP keeps transparency; browsers without it fall back to PNG, which the size check covers.
      const url = canvas.toDataURL("image/webp", quality);
      if (url.length <= MAX_STORED_CHARS) return { url };
    }
    return { error: "That picture is too detailed to store in this browser. Use a smaller one or paste an image link." };
  } catch {
    return { error: "That file could not be read as a picture." };
  }
}
