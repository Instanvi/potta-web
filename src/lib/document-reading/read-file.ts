import type { OcrReply, OcrRequest } from './ocr.worker';
import type { Box, ReadDocument } from './types';
import { understand } from './understand';

export const MAX_FILE_MB = 15;
const MAX_PAGES = 5;

/** A message that can be shown as it is. */
export class ReadingError extends Error {}

export type ReadingStep = 'opening' | 'preparing' | 'reading' | 'understanding';
export type ReadingProgress = { step: ReadingStep; page?: number; pages?: number };

/* ---------- Pictures ---------- */

let worker: Worker | null = null;
let rest: ReturnType<typeof setTimeout> | undefined;
let nextId = 0;

function stopWorker() {
  worker?.terminate();
  worker = null;
}

/** Reads one picture in the background. The engine is let go after two quiet minutes. */
function readPicture(image: Blob | ImageBitmap): Promise<Omit<Box, 'page'>[]> {
  clearTimeout(rest);
  worker ??= new Worker(new URL('./ocr.worker.ts', import.meta.url), { type: 'module' });
  const current = worker;
  const id = ++nextId;
  return new Promise<Omit<Box, 'page'>[]>((resolve, reject) => {
    const end = () => {
      current.removeEventListener('message', onMessage);
      current.removeEventListener('error', onError);
      rest = setTimeout(stopWorker, 120_000);
    };
    const onError = () => {
      end();
      stopWorker();
      reject(new ReadingError('This browser could not start the reader. Update the browser, or fill in the form by hand.'));
    };
    const onMessage = ({ data }: MessageEvent<OcrReply>) => {
      if (data.id !== id) return;
      end();
      if ('boxes' in data) return resolve(data.boxes);
      console.error('Reading a picture failed:', data.message);
      reject(
        new ReadingError(
          data.error === 'picture'
            ? 'This picture could not be opened. Save it as JPG or PNG and try again.'
            : 'The reader could not be loaded. Check your connection and try again.',
        ),
      );
    };
    current.addEventListener('message', onMessage);
    current.addEventListener('error', onError);
    current.postMessage({ id, image } satisfies OcrRequest, image instanceof ImageBitmap ? [image] : []);
  });
}

/* ---------- PDF ---------- */

async function openPdf(file: File) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const files = `/reading/pdf-${pdfjs.version}`;
  pdfjs.GlobalWorkerOptions.workerSrc = `${files}/pdf.worker.min.mjs`;
  const loading = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: `${files}/wasm/`,
    standardFontDataUrl: `${files}/standard_fonts/`,
  });
  try {
    return { pdfjs, loading, pdf: await loading.promise };
  } catch (error) {
    void loading.destroy();
    if ((error as Error).name === 'PasswordException') {
      throw new ReadingError('This PDF is locked with a password. Remove the password, or use a photo of the document.');
    }
    throw new ReadingError('This PDF could not be opened. It may be damaged.');
  }
}

async function readPdf(file: File, onProgress: (p: ReadingProgress) => void): Promise<{ boxes: Box[]; photo: boolean }> {
  const { pdfjs, loading, pdf } = await openPdf(file);
  try {
    const pages = Math.min(pdf.numPages, MAX_PAGES);
    const boxes: Box[] = [];
    let photo = false;
    for (let page = 1; page <= pages; page++) {
      onProgress({ step: 'reading', page, pages });
      const sheet = await pdf.getPage(page);
      const view = sheet.getViewport({ scale: 2 });
      const { items } = await sheet.getTextContent();
      const own: Box[] = [];
      for (const item of items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const [a, b, , , x, y] = pdfjs.Util.transform(view.transform, item.transform);
        if (Math.abs(b) > Math.abs(a) * 0.1) continue; // text on its side: a stamp or a margin note
        const h = item.height * 2 || Math.hypot(a, b);
        own.push({ text: item.str, x, y: y - h, w: item.width * 2, h, page });
      }
      if (own.reduce((n, box) => n + box.text.length, 0) >= 40) {
        boxes.push(...own);
        continue;
      }
      // Hardly any text: the page is a scan, so it is read as a picture.
      photo = true;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(view.width);
      canvas.height = Math.round(view.height);
      await sheet.render({ canvas, viewport: view, background: '#fff' }).promise;
      boxes.push(...(await readPicture(await createImageBitmap(canvas))).map((box) => ({ ...box, page })));
    }
    return { boxes, photo };
  } finally {
    void loading.destroy();
  }
}

/* ---------- Any file ---------- */

/** The pages of a file as pictures, for on screen, and how many pages it has. Throws when it cannot be drawn. */
export async function picturesOf(file: File, width: number, most = 1): Promise<{ pages: string[]; total: number }> {
  const canvas = document.createElement('canvas');
  if (!isPdf(file)) {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    canvas.width = Math.min(width, picture.width);
    canvas.height = Math.round((canvas.width * picture.height) / picture.width);
    canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    return { pages: [canvas.toDataURL('image/jpeg', 0.8)], total: 1 };
  }
  const { loading, pdf } = await openPdf(file);
  try {
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, most); n++) {
      const sheet = await pdf.getPage(n);
      const view = sheet.getViewport({ scale: width / sheet.getViewport({ scale: 1 }).width });
      canvas.width = Math.round(view.width);
      canvas.height = Math.round(view.height);
      await sheet.render({ canvas, viewport: view, background: '#fff' }).promise;
      pages.push(canvas.toDataURL('image/jpeg', 0.8));
    }
    return { pages, total: pdf.numPages };
  } finally {
    void loading.destroy();
  }
}

const isPdf = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

/**
 * Reads an invoice or a receipt from a PDF or a picture, on this device. The file is not sent anywhere.
 * Throws a `ReadingError` with a message for the user.
 */
export async function readDocumentFile(file: File, onProgress: (p: ReadingProgress) => void = () => {}): Promise<ReadDocument> {
  const pdf = isPdf(file);
  if (!pdf && !file.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    throw new ReadingError('Use a PDF or a picture (JPG, PNG or WebP).');
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new ReadingError(`This file is larger than ${MAX_FILE_MB} MB.`);
  if (!file.size) throw new ReadingError('This file is empty.');

  onProgress({ step: 'opening' });
  let result: { boxes: Box[]; photo: boolean };
  if (pdf) result = await readPdf(file, onProgress);
  else {
    onProgress({ step: 'preparing' });
    result = { boxes: (await readPicture(file)).map((box) => ({ ...box, page: 1 })), photo: true };
  }
  if (result.boxes.length < 3) {
    throw new ReadingError('No text was found. Take the photo closer, with more light, and keep the whole page in view.');
  }
  onProgress({ step: 'understanding' });
  return understand(result.boxes, result.photo);
}
