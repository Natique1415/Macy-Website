import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function renderPdfThumbnail(data) {
  // PDF.js takes ownership of its input. Keep the original download intact.
  const task = getDocument({ data: new Uint8Array(data) });
  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(1);
    const { width, height } = page.getViewport({ scale: 1 });
    // Render at triple the desktop icon resolution for high-density displays.
    const viewport = page.getViewport({ scale: 3 * Math.min(56 / width, 68 / height) });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
    return await canvas.encode('webp', 90);
  } finally {
    await task.destroy();
  }
}
