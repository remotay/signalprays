// ============================================================
// CRT / VHS post-processing: scanlines, film grain, chromatic
// aberration, glitch displacement, sickly tint + vignette.
// Intensity is bound to sanity (uSanity: 1 = sane, 0 = gone) and
// calmed by the reduce-motion accessibility toggle (uReduce).
// ============================================================

import Phaser from 'phaser';

const FRAG = /* glsl */ `
precision mediump float;

uniform sampler2D uMainSampler;
uniform float uTime;
uniform float uSanity;   // 1.0 sane .. 0.0 dissolved
uniform float uReduce;   // 0 normal, 1 reduce-motion
uniform vec2  uResolution;

varying vec2 outTexCoord;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = outTexCoord;

  // reduce-motion damps the harshest, most kinetic effects
  float calm = 1.0 - uReduce * 0.65;
  float madness = (1.0 - clamp(uSanity, 0.0, 1.0));
  float m = madness * calm;

  // --- horizontal glitch displacement on random scanline bands ---
  float band = floor(uv.y * 90.0);
  float roll = floor(uTime * (5.0 + m * 11.0));
  float g = hash(vec2(band, roll));
  float trigger = step(0.975 - m * 0.32, g);
  float shift = trigger * (0.012 + m * 0.075) * (hash(vec2(band, roll + 1.0)) - 0.5) * calm;
  uv.x += shift;

  // --- chromatic aberration (scales with madness + distance) ---
  vec2 dir = uv - 0.5;
  float ca = (0.0013 + m * 0.0070) * (0.55 + length(dir));
  float r  = texture2D(uMainSampler, uv + dir * ca).r;
  float gg = texture2D(uMainSampler, uv).g;
  float b  = texture2D(uMainSampler, uv - dir * ca).b;
  vec3 col = vec3(r, gg, b);

  // --- scanlines ---
  float sl = sin(uv.y * uResolution.y * 1.4 + uTime * 1.5);
  col *= 1.0 - (0.09 + m * 0.22) * (0.5 + 0.5 * sl);

  // --- film grain ---
  float n = hash(uv * uResolution + fract(uTime) * 131.0);
  col += (n - 0.5) * (0.035 + m * 0.20) * calm;

  // --- sickly server-green shift as sanity falls ---
  col = mix(col, col * vec3(0.78, 1.08, 0.84), m * 0.35);

  // --- vignette ---
  float vig = smoothstep(1.05, 0.22, length(dir));
  col *= mix(1.0, vig, 0.55);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class CRTPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  public uTime = 0;
  public uSanity = 1;
  public uReduce = 0;

  constructor(game: Phaser.Game) {
    super({
      game,
      name: 'CRTPipeline',
      fragShader: FRAG,
    });
  }

  // Official Phaser pattern: push custom uniforms here, just before the draw.
  override onPreRender(): void {
    this.set1f('uTime', this.uTime);
    this.set1f('uSanity', this.uSanity);
    this.set1f('uReduce', this.uReduce);
    this.set2f('uResolution', this.renderer.width, this.renderer.height);
  }
}

const PIPELINE_KEY = 'CRTPipeline';
let registered = false;

/**
 * Register (once) and attach the CRT pipeline to a scene's main camera.
 * Returns the live instance so the scene can drive uTime/uSanity/uReduce,
 * or null if the renderer is Canvas (no shader support) — the game then
 * runs without post-FX rather than crashing.
 */
export function installCRT(scene: Phaser.Scene): CRTPipeline | null {
  const game = scene.game;
  if (game.renderer.type !== Phaser.WEBGL) return null;

  const renderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  try {
    if (!registered) {
      renderer.pipelines.addPostPipeline(PIPELINE_KEY, CRTPipeline);
      registered = true;
    }
    const cam = scene.cameras.main;
    cam.setPostPipeline(PIPELINE_KEY);
    const inst = cam.getPostPipeline(PIPELINE_KEY);
    if (Array.isArray(inst)) return (inst[0] as CRTPipeline) ?? null;
    return (inst as CRTPipeline) ?? null;
  } catch (err) {
    console.warn('[Effects] CRT pipeline unavailable:', err);
    return null;
  }
}
