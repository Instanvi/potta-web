/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web';
import { PaddleOcrService } from 'ppu-paddle-ocr/web';
import { findTilt } from './tilt';

/** Reads the text of a picture, away from the page so nothing freezes. Everything it loads comes from Potta. */

export type OcrRequest = { id: number; image: Blob | ImageBitmap };
export type OcrReply =
  | { id: number; boxes: Array<{ text: string; x: number; y: number; w: number; h: number }> }
  | { id: number; error: 'engine' | 'picture'; message: string };

const FILES = '/reading';
/** Longest side. Larger photos take longer and are not read better. */
const LARGEST = 2400;

// The package points this to a public site. Empty means: the copy that was built into Potta.
ort.env.wasm.wasmPaths = undefined;
ort.env.wasm.numThreads = 1;

let engine: Promise<PaddleOcrService> | null = null;

function loadEngine() {
  engine ??= (async () => {
    const service = new PaddleOcrService({
      model: {
        detection: `${FILES}/model-v6/detection.ort`,
        recognition: `${FILES}/model-v6/recognition.ort`,
        charactersDictionary: `${FILES}/model-v6/characters.txt`,
      },
      session: { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
    });
    await service.initialize();
    return service;
  })();
  engine.catch(() => (engine = null)); // so the next try starts again
  return engine;
}

const context = (canvas: OffscreenCanvas) => canvas.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;

/** The picture upright, turned straight and not larger than needed. */
async function prepare(image: Blob | ImageBitmap): Promise<OffscreenCanvas> {
  // Phones store the way the camera was held next to the picture.
  const picture = image instanceof ImageBitmap ? image : await createImageBitmap(image, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LARGEST / Math.max(picture.width, picture.height));
  const width = Math.round(picture.width * scale);
  const height = Math.round(picture.height * scale);

  const small = new OffscreenCanvas(600, Math.max(1, Math.round((600 * height) / width)));
  const look = context(small);
  look.fillStyle = '#fff';
  look.fillRect(0, 0, small.width, small.height);
  look.drawImage(picture, 0, 0, small.width, small.height);
  const { data } = look.getImageData(0, 0, small.width, small.height);
  const gray = new Uint8Array(small.width * small.height);
  for (let i = 0; i < gray.length; i++) gray[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;

  const turn = (-findTilt(gray, small.width, small.height) * Math.PI) / 180;
  const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  const page = new OffscreenCanvas(Math.round(width * cos + height * sin), Math.round(width * sin + height * cos));
  const draw = context(page);
  draw.fillStyle = '#fff';
  draw.fillRect(0, 0, page.width, page.height);
  draw.translate(page.width / 2, page.height / 2);
  draw.rotate(turn);
  draw.drawImage(picture, -width / 2, -height / 2, width, height);
  picture.close();
  return page;
}

type Found = { text: string; confidence: number; box: { x: number; y: number; width: number; height: number } };

/** How sure the engine is, from 0 to 1. A page the right way up gives 0.94 or more, one on its side about 0.6. */
const certainty = (found: Found[]) => {
  const letters = found.reduce((n, f) => n + f.text.length, 0);
  return letters ? found.reduce((sum, f) => sum + f.confidence * f.text.length, 0) / letters : 0;
};

/** The page a quarter turn further. */
function quarterTurn(page: OffscreenCanvas): OffscreenCanvas {
  const turned = new OffscreenCanvas(page.height, page.width);
  const draw = context(turned);
  draw.translate(turned.width, 0);
  draw.rotate(Math.PI / 2);
  draw.drawImage(page, 0, 0);
  return turned;
}

async function recognize(service: PaddleOcrService, page: OffscreenCanvas): Promise<Found[]> {
  const read = async (canvas: OffscreenCanvas) => (await service.recognize(canvas)).lines.flat() as Found[];
  let best = await read(page);
  // Photographed sideways or upside down: turn it until the text makes sense.
  for (let turns = 1; turns < 4 && best.length > 2 && certainty(best) < 0.85; turns++) {
    page = quarterTurn(page);
    const next = await read(page);
    if (certainty(next) > certainty(best)) best = next;
  }
  return best;
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

self.onmessage = async ({ data: { id, image } }: MessageEvent<OcrRequest>) => {
  const reply = (message: OcrReply) => self.postMessage(message);
  // Both at once: the picture is ready by the time the engine has loaded.
  const [service, page] = await Promise.allSettled([loadEngine(), prepare(image)]);
  if (page.status === 'rejected') return reply({ id, error: 'picture', message: reason(page.reason) });
  if (service.status === 'rejected') return reply({ id, error: 'engine', message: reason(service.reason) });
  try {
    const found = await recognize(service.value, page.value);
    reply({
      id,
      boxes: found.map(({ text, box }) => ({ text: text.normalize('NFKC'), x: box.x, y: box.y, w: box.width, h: box.height })),
    });
  } catch (error) {
    reply({ id, error: 'engine', message: reason(error) });
  }
};
