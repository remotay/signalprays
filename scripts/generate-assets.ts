/* ============================================================
 * WHERE THE SIGNAL PRAYS — asset generation pipeline.
 *
 *   npm run generate              real APIs, skip existing
 *   npm run generate:force        real APIs, overwrite all
 *   npm run generate:placeholder  procedural art + synth audio
 *
 * Images : OpenAI gpt-image-2  -> downscale + palette/dither (sharp) -> PNG
 * Audio  : Google Lyria        -> WAV   (best-effort; falls back to synth)
 *
 * Robust by design: missing keys or API errors never abort the run.
 * On any failure a coherent procedural placeholder is written instead,
 * so the game is always fully playable. Idempotent unless --force.
 * ============================================================ */

import { config as loadEnv } from 'dotenv';
import sharp from 'sharp';
import { promises as fs, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  IMAGE_ASSETS,
  AUDIO_ASSETS,
  SHARED_IMAGE_STYLE,
  type ImageAsset,
  type AudioAsset,
} from '../src/data/assets.manifest';
import { buildSceneSVG } from './scene-art';

loadEnv();

const ROOT = path.resolve(fileURLToPath(import.meta.url), '../..');
const IMG_DIR = path.join(ROOT, 'public', 'assets', 'img');
const AUD_DIR = path.join(ROOT, 'public', 'assets', 'audio');

const ARGS = process.argv.slice(2);
const FORCE = ARGS.includes('--force');
const PLACEHOLDER = ARGS.includes('--placeholder');

const OPENAI_KEY = process.env.OPENAI_API_KEY ?? '';
const GEMINI_KEY = process.env.GEMINI_API_KEY ?? '';

// ----------------------------------------------------------------
// small utilities
// ----------------------------------------------------------------
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function log(msg: string): void {
  console.log(msg);
}
function warn(msg: string): void {
  console.warn(`  ! ${msg}`);
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** deterministic PRNG so placeholder art is stable across runs */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function withRetry<T>(fn: () => Promise<T>, label: string, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const wait = 500 * 2 ** (i - 1);
      warn(`${label}: attempt ${i}/${attempts} failed (${(err as Error).message}). retry in ${wait}ms`);
      if (i < attempts) await sleep(wait);
    }
  }
  throw lastErr;
}

// ----------------------------------------------------------------
// IMAGES
// ----------------------------------------------------------------
async function callOpenAIImage(asset: ImageAsset): Promise<Buffer> {
  if (!OPENAI_KEY) throw new Error('OPENAI_API_KEY missing');
  const prompt = `${asset.prompt}. ${SHARED_IMAGE_STYLE}`;
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: 'gpt-image-2', prompt, size: '1536x1024', n: 1 }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = (await res.json()) as {
    data?: { b64_json?: string; url?: string }[];
  };
  const entry = json.data?.[0];
  if (entry?.b64_json) return Buffer.from(entry.b64_json, 'base64');
  if (entry?.url) {
    const img = await fetch(entry.url);
    return Buffer.from(await img.arrayBuffer());
  }
  throw new Error('OpenAI response contained no image data');
}

/** a faint greyscale grain layer, composited in 'overlay' for lo-fi texture */
function grainLayer(W: number, H: number, rng: () => number): Buffer {
  const buf = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const v = Math.max(0, Math.min(255, 128 + (rng() - 0.5) * 58));
    buf[i * 3] = v;
    buf[i * 3 + 1] = v;
    buf[i * 3 + 2] = v;
  }
  return buf;
}

/**
 * Bespoke procedural placeholder: a code-drawn SVG scene (see scene-art.ts)
 * rasterized, grained, and lightly dithered. No API, fully deterministic.
 */
async function placeholderImage(asset: ImageAsset): Promise<Buffer> {
  const W = asset.width;
  const H = asset.height;
  const rng = mulberry32(hashStr(asset.id));
  const svg = buildSceneSVG(asset.id, W, H, rng);

  const grain = await sharp(grainLayer(W, H, rng), { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toBuffer();

  return sharp(Buffer.from(svg))
    .resize(W, H, { fit: 'cover' })
    .composite([{ input: grain, blend: 'overlay' }])
    // light posterize + dither: crushed but still readable gradients
    .png({ palette: true, colors: 96, dither: 1.0 })
    .toBuffer();
}

/** real-image post-processing: downscale + crush hard into a low palette */
async function postProcessImage(raw: Buffer, asset: ImageAsset): Promise<Buffer> {
  return sharp(raw)
    .resize(asset.width, asset.height, { fit: 'cover', kernel: 'lanczos3' })
    .modulate({ saturation: 1.06 })
    .png({ palette: true, colors: 32, dither: 1.0 })
    .toBuffer();
}

async function processImage(asset: ImageAsset, idx: number, total: number): Promise<'ok' | 'skip' | 'fail'> {
  const out = path.join(IMG_DIR, `${asset.id}.png`);
  const tag = `[img ${idx + 1}/${total}] ${asset.id}`;
  if (!FORCE && existsSync(out)) {
    log(`  · ${tag} — exists, skip`);
    return 'skip';
  }

  let final: Buffer;
  let failed = false;

  if (PLACEHOLDER) {
    final = await placeholderImage(asset);
  } else {
    try {
      const raw = await withRetry(() => callOpenAIImage(asset), tag);
      final = await postProcessImage(raw, asset);
    } catch (err) {
      warn(`${tag}: generation failed (${(err as Error).message}) — writing placeholder`);
      final = await placeholderImage(asset);
      failed = true;
    }
  }

  await fs.writeFile(out, final);
  log(`  ${failed ? '⚠' : '✓'} ${tag} -> ${path.relative(ROOT, out)}`);
  return failed ? 'fail' : 'ok';
}

// ----------------------------------------------------------------
// AUDIO
// ----------------------------------------------------------------
function pcm16MonoWav(samples: Float32Array, sampleRate: number): Buffer {
  const n = samples.length;
  const dataSize = n * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  let o = 44;
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE((s * 32767) | 0, o);
    o += 2;
  }
  return buf;
}

function wrapPcmAsWav(pcm: Buffer, sampleRate: number, channels: number, bits: number): Buffer {
  const blockAlign = (channels * bits) / 8;
  const buf = Buffer.alloc(44 + pcm.length);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + pcm.length, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bits, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(pcm.length, 40);
  pcm.copy(buf, 44);
  return buf;
}

/** synthesize a coherent placeholder: drone beds, shaped SFX */
function synthPlaceholderWav(asset: AudioAsset): Buffer {
  const sr = 22050;
  const n = Math.max(1, Math.floor(asset.durationSec * sr));
  const out = new Float32Array(n);
  const f = asset.placeholderHz;
  const rng = mulberry32(hashStr(asset.id));

  if (asset.category === 'bed') {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const tremolo = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.1 * t);
      let s =
        0.5 * Math.sin(2 * Math.PI * f * t) +
        0.22 * Math.sin(2 * Math.PI * f * 2 * t) +
        0.12 * Math.sin(2 * Math.PI * f * 0.5 * t + 0.6) +
        0.05 * (rng() - 0.5);
      // gentle fade at the very edges to soften the loop seam
      const edge = Math.min(1, t / 0.4, (asset.durationSec - t) / 0.4);
      out[i] = s * 0.3 * tremolo * Math.max(0, edge);
    }
  } else {
    const id = asset.id;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let s = 0;
      if (id.includes('heartbeat')) {
        const beat = (tt: number) => Math.exp(-((tt % 1.1) * 14)) * Math.sin(2 * Math.PI * f * (tt % 1.1));
        s = 0.6 * beat(t) + 0.1 * (rng() - 0.5) * Math.exp(-t);
      } else if (id.includes('glitch')) {
        s = (rng() - 0.5) * Math.exp(-t * 6) * 0.7 + 0.2 * Math.sin(2 * Math.PI * f * t * (1 + rng()));
      } else if (id.includes('angel')) {
        s =
          (0.4 * Math.sin(2 * Math.PI * f * t) +
            0.3 * Math.sin(2 * Math.PI * f * 1.5 * t) +
            0.2 * (rng() - 0.5)) *
          Math.exp(-t * 0.8);
      } else if (id.includes('choice')) {
        s = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 26);
      } else if (id.includes('boot')) {
        const sweep = f * (1 + t * 0.6);
        s = Math.sin(2 * Math.PI * sweep * t) * Math.exp(-t * 2.5);
      } else {
        // ending swell: slow bloom then decay
        const env = Math.min(1, t / (asset.durationSec * 0.4)) * Math.exp(-Math.max(0, t - asset.durationSec * 0.4) * 0.7);
        s = (0.5 * Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 1.5 * t)) * env;
      }
      out[i] = Math.max(-1, Math.min(1, s * 0.5));
    }
  }

  return pcm16MonoWav(out, sr);
}

async function callLyria(asset: AudioAsset): Promise<Buffer> {
  if (!GEMINI_KEY) throw new Error('GEMINI_API_KEY missing');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${asset.model}:predict?key=${GEMINI_KEY}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt: asset.prompt }],
      parameters: { durationSeconds: asset.durationSec, sampleCount: 1 },
    }),
  });
  if (!res.ok) throw new Error(`Lyria ${res.status}: ${(await res.text()).slice(0, 180)}`);
  const json = (await res.json()) as {
    predictions?: { bytesBase64Encoded?: string; audioContent?: string; audio?: string }[];
  };
  const p = json.predictions?.[0];
  const b64 = p?.bytesBase64Encoded ?? p?.audioContent ?? p?.audio;
  if (!b64) throw new Error('Lyria response contained no audio data');
  const raw = Buffer.from(b64, 'base64');
  if (raw.subarray(0, 4).toString('ascii') === 'RIFF') return raw; // already WAV
  return wrapPcmAsWav(raw, 48000, 2, 16); // assume 48k stereo PCM16
}

async function processAudio(asset: AudioAsset, idx: number, total: number): Promise<'ok' | 'skip' | 'fail'> {
  const out = path.join(AUD_DIR, `${asset.id}.wav`);
  const tag = `[aud ${idx + 1}/${total}] ${asset.id}`;
  if (!FORCE && existsSync(out)) {
    log(`  · ${tag} — exists, skip`);
    return 'skip';
  }

  let buf: Buffer | null = null;
  let failed = false;

  if (PLACEHOLDER) {
    buf = synthPlaceholderWav(asset);
  } else {
    try {
      buf = await withRetry(() => callLyria(asset), tag);
    } catch (err) {
      warn(`${tag}: generation failed (${(err as Error).message}) — writing synth placeholder`);
      buf = synthPlaceholderWav(asset);
      failed = true;
    }
  }

  await fs.writeFile(out, buf);
  log(`  ${failed ? '⚠' : '✓'} ${tag} -> ${path.relative(ROOT, out)}`);
  return failed ? 'fail' : 'ok';
}

// ----------------------------------------------------------------
// main
// ----------------------------------------------------------------
async function main(): Promise<void> {
  await fs.mkdir(IMG_DIR, { recursive: true });
  await fs.mkdir(AUD_DIR, { recursive: true });

  const mode = PLACEHOLDER ? 'PLACEHOLDER (procedural)' : 'REAL (gpt-image-2 + Lyria)';
  log('============================================================');
  log(' WHERE THE SIGNAL PRAYS — asset generation');
  log(`  mode   : ${mode}${FORCE ? '  [--force]' : ''}`);
  log(`  images : ${IMAGE_ASSETS.length}   audio : ${AUDIO_ASSETS.length}`);
  if (!PLACEHOLDER) {
    log(`  openai : ${OPENAI_KEY ? 'key present' : 'NO KEY (will placeholder)'}`);
    log(`  gemini : ${GEMINI_KEY ? 'key present' : 'NO KEY (will placeholder)'}`);
  }
  log('============================================================');

  const tally = { ok: 0, skip: 0, fail: 0 };
  const bump = (r: 'ok' | 'skip' | 'fail') => (tally[r] += 1);

  log('\nIMAGES');
  for (let i = 0; i < IMAGE_ASSETS.length; i++) {
    bump(await processImage(IMAGE_ASSETS[i], i, IMAGE_ASSETS.length));
  }

  log('\nAUDIO');
  for (let i = 0; i < AUDIO_ASSETS.length; i++) {
    bump(await processAudio(AUDIO_ASSETS[i], i, AUDIO_ASSETS.length));
  }

  log('\n============================================================');
  log(` done. wrote ${tally.ok}, skipped ${tally.skip}, placeholdered-on-failure ${tally.fail}`);
  log('============================================================');
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
