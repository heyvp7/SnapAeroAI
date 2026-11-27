const ANALYSIS_MAX_PX = 1024;
const THUMBNAIL_MAX_PX = 480;
const JPEG_QUALITY = 0.8;

function drawScaled(image: ImageBitmap, maxPx: number): HTMLCanvasElement {
  const scale = Math.min(1, maxPx / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser");
  // JPEG has no alpha channel — paint white so transparent PNGs don't turn black
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Produces the upload-sized JPEG and the small thumbnail stored in IndexedDB. */
export async function compressPhoto(
  file: File
): Promise<{ upload: Blob; thumbnail: string }> {
  const image = await createImageBitmap(file);
  try {
    const upload = await new Promise<Blob>((resolve, reject) => {
      drawScaled(image, ANALYSIS_MAX_PX).toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Image compression failed"))),
        "image/jpeg",
        JPEG_QUALITY
      );
    });
    const thumbnail = drawScaled(image, THUMBNAIL_MAX_PX).toDataURL("image/jpeg", JPEG_QUALITY);
    return { upload, thumbnail };
  } finally {
    image.close();
  }
}
