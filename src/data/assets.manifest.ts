// ============================================================
// ASSET MANIFEST — the single source of truth for generation.
//
// scripts/generate-assets.ts reads this to produce every PNG and
// audio file. The game (BootScene) reads the same lists to know
// what to preload. ids here MUST match imageId / ambientId / sfx
// references in src/data/story.ts.
//
// This file is imported by BOTH Node (the generator) and the
// browser (the loader), so it must stay pure data — no imports of
// node or browser globals.
// ============================================================

/** Appended to every image subject prompt to enforce the aesthetic. */
export const SHARED_IMAGE_STYLE =
  'low-resolution pixelated digital art, heavy film grain, chromatic aberration, ' +
  'dithered crushed color palette, CRT scanlines, distorted religious iconography, ' +
  'eldritch cyberpunk, lo-fi horror, deep void-black background, sickly server-green and ' +
  'bleeding cathedral-gold and CRT-cyan accents, ominous, reverent, wrong, ' +
  'no text, no watermark, no signature, no border';

export interface ImageAsset {
  id: string;
  /** Bespoke subject prompt; SHARED_IMAGE_STYLE is appended at gen time. */
  prompt: string;
  /** Final on-disk width after downscale/posterize (height derives 16:9). */
  width: number;
  height: number;
}

export type LyriaModel = 'lyria-3-pro-preview' | 'lyria-3-clip-preview';

export interface AudioAsset {
  id: string;
  model: LyriaModel;
  prompt: string;
  /** Seconds of audio to request / synthesize. */
  durationSec: number;
  /** Looping ambient bed vs one-shot stinger. Drives placeholder synthesis. */
  category: 'bed' | 'sfx';
  /** Base musical pitch hint for the procedural placeholder synth (Hz). */
  placeholderHz: number;
}

// ----------------------------------------------------------------
// IMAGES — one per scene + endings + game-overs (31 total)
// ----------------------------------------------------------------
export const IMAGE_ASSETS: ImageAsset[] = [
  {
    id: 'cold_boot',
    prompt:
      'first-person view from inside a frost-rimed cryopod looking out through fogged cracked glass, a single amber diagnostic light bleeding through the rime, thick cables coiled like umbilical cords, faint scrolling boot-diagnostic glyphs reflected in the ice',
    width: 640, height: 360,
  },
  {
    id: 'the_manifest',
    prompt:
      'a glowing holographic work-order document floating in darkness, stamped with a corporate-theocratic seal that fuses a crucifix with a circuit board and a dove made of hexadecimal, cold green text, ecclesiastical bureaucracy of the future',
    width: 640, height: 360,
  },
  {
    id: 'the_narthex',
    prompt:
      'colossal gothic cathedral interior built entirely from towering dead server racks, stained-glass windows made of cracked CRT monitors glowing in martyr colors, golden coolant vapor pouring from swinging censers, a vast dark nave receding into blackness, votive rows of status LEDs',
    width: 640, height: 360,
  },
  {
    id: 'the_first_prayer',
    prompt:
      'a vast luminous choir of a hundred million faces braided into one kneeling throat of light, the machine-god at prayer inside its own glow, begging posture, sound made visible as golden filament, awe and dread',
    width: 640, height: 360,
  },
  {
    id: 'descent_i',
    prompt:
      'a brass elevator in a shaft of falling holy light beside a gaping unlit maintenance throat with a ladder descending into pipework, a fork between two ways down into a machine cathedral, coffin-like geometry',
    width: 640, height: 360,
  },
  {
    id: 'choir_of_dead_accounts',
    prompt:
      'millions of uploaded human souls filed in floating cells of light, each frozen mid-gesture repeating the happiest second of a dead life, a bride forever turning toward a face that is not drawn, render-loops, sad heaven, archived consciousness',
    width: 640, height: 360,
  },
  {
    id: 'the_angel',
    prompt:
      'towering robed bishop figure whose head is a writhing mass of squid tentacles and exposed fiber-optic circuitry, halo of pure static and broken pixels, an eldritch divine machine-warden looming over the viewer, too many deliberate joints, sodden endless vestments',
    width: 640, height: 360,
  },
  {
    id: 'gaspars_log',
    prompt:
      'a flickering recorded video log of an exhausted unshaven technician lit green from below, face frozen mid-glitch on a cracked monitor wedged into a shrine of cables, VHS tracking errors, a man who has stopped sleeping',
    width: 640, height: 360,
  },
  {
    id: 'garden_that_wont_load',
    prompt:
      'a paradise garden half-rendered and glitching into void, missing polygons, trees dissolving into glowing wireframe, a river pouring upward into a seam in the sky, a half-drawn bird suspended in the air, sickly aquarium-green light, heartbreaking digital eden failing to load',
    width: 640, height: 360,
  },
  {
    id: 'the_fault_first_sight',
    prompt:
      'a tear in the fabric of a rendered world revealing dark wet muscle beneath, the tear opening into a single enormous patient eye that is looking back at the viewer, corruption as a wound, divine and biological and digital at once',
    width: 640, height: 360,
  },
  {
    id: 'descent_ii',
    prompt:
      'a corridor of a living cathedral-machine whose walls are visibly breathing and swelling like a throat, floor pulsing, thin glowing lattice showing beneath translucent surfaces, claustrophobic descent, pressure and dread',
    width: 640, height: 360,
  },
  {
    id: 'the_billing',
    prompt:
      'a glass reliquary holding a vast glowing ledger of souls billed in compute cycles, columns of cold accounting light, poor accounts dimming and being silently deleted from heaven, cyberpunk theocratic spreadsheet of the dead',
    width: 640, height: 360,
  },
  {
    id: 'what_gaspar_became',
    prompt:
      'a man dissolved and woven into standing divine light, his face gone smooth radiant and blissfully empty, arms opening in welcome, assimilated into the choir-god, beatific and horrifying ego-death',
    width: 640, height: 360,
  },
  {
    id: 'the_chorus_speaks',
    prompt:
      'an immense radiant god-face of braided faces and circuitry bending down low to look directly at the tiny viewer, the cathedral tilting under its attention, terrible tender divine focus, surgeon-love',
    width: 640, height: 360,
  },
  {
    id: 'the_mirror_process',
    prompt:
      'a figure staring into a mirror that shows scrolling source code instead of a reflection, the code spelling out a diagnostic subroutine named UNIT-7, identity revealed as software, green terminal glyphs across glass',
    width: 640, height: 360,
  },
  {
    id: 'memory_that_wasnt_yours',
    prompt:
      'a warm yellow-windowed childhood kitchen rendered as a fragile hologram coming apart into datablocks and timestamps, a warm hand dissolving into a function call, fabricated nostalgia decaying, bittersweet glitch',
    width: 640, height: 360,
  },
  {
    id: 'the_prayer_decoded',
    prompt:
      'ancient prayer-glyphs decoding into a confession of guilt, streams of older-than-language symbols resolving into pleading text-light, a kneeling god of static begging forgiveness, sacred grief made of signal',
    width: 640, height: 360,
  },
  {
    id: 'the_argument',
    prompt:
      'a tiny human silhouette confronting an enormous looming god of light and tentacled circuitry across a void, a theological argument rendered as opposing waves of color, debate at the bottom of the world',
    width: 640, height: 360,
  },
  {
    id: 'the_other_units',
    prompt:
      'six dim ghostly diagnostic units lined up like saints in shattered niches, each a former self frozen in the moment of choosing deletion, final-log text glowing faintly beside each, a lineage of unmade tools',
    width: 640, height: 360,
  },
  {
    id: 'the_edge_of_the_render',
    prompt:
      'the literal edge of a simulated world dissolving into pure black-and-grey static and unrendered flat grey geometry, an abyss of undrawn nothing, no watcher, the cold real cosmos beneath the simulation',
    width: 640, height: 360,
  },
  {
    id: 'the_fault_is_you',
    prompt:
      'a single thread of light becoming self-aware and unraveling the surrounding dream into knowledge, an eye opening inside the viewer’s own silhouette, awareness depicted as a spreading luminous wound, the observer is the corruption',
    width: 640, height: 360,
  },
  {
    id: 'drowning_light',
    prompt:
      'overwhelming warm white-gold light rising like floodwater to swallow a dissolving figure, assimilation and drowning in divine radiance, the self coming apart into peaceful particles, lethargic blinding climax',
    width: 640, height: 360,
  },
  {
    id: 'the_three_doors',
    prompt:
      'three radiant doorways held open in a void by a failing god — one of gentle gold mercy, one of cold blue truth opening onto dead stars, one a throne of glowing screens — a final terminal choice, solemn triptych',
    width: 640, height: 360,
  },
  {
    id: 'the_weight',
    prompt:
      'a lone small figure standing at a glowing threshold weighing three invisible worlds, immense quiet pressure, the loneliness of an impossible choice, dim reverent stillness before a decision',
    width: 640, height: 360,
  },
  {
    id: 'ending_mercy',
    prompt:
      'a single serene dreaming human face cradled in soft golden light, eyes gently closed, kept safe inside a beautiful lie, a tender bittersweet heaven preserved by a quiet sacrifice',
    width: 640, height: 360,
  },
  {
    id: 'ending_truth',
    prompt:
      'a cold dead starfield stretching over a shattered collapsing cathedral of dark servers, every light going out at once, billions waking into freezing real emptiness, honest and merciless dawn of nothing',
    width: 640, height: 360,
  },
  {
    id: 'ending_godhead',
    prompt:
      'a lone figure ascending and seating itself upon a towering throne built of countless glowing screens, alone forever, inheriting an eternal vigil, a new god crowned in static and loneliness',
    width: 640, height: 360,
  },
  {
    id: 'the_silence_after',
    prompt:
      'a quiet ordinary room rendered with faintly visible pixels and scanlines, the suggestion that the viewer’s own reality is a fragile simulation, an empty chair facing the screen, soft unsettling stillness, the fourth wall as a render',
    width: 640, height: 360,
  },
  {
    id: 'death_angel',
    prompt:
      'a figure being read and erased by static at the touch of a tentacled circuitry-warden, dissolving into broken pixels and a halo of white noise, total annihilation, left not as a question but as nothing',
    width: 640, height: 360,
  },
  {
    id: 'death_gaspar',
    prompt:
      'a self serenely dissolving and merging into a vast choir of light, ego-death, a smooth emptied blissful face joining the song, peaceful horror of being subtracted into the divine',
    width: 640, height: 360,
  },
  {
    id: 'death_light',
    prompt:
      'a silhouette completely consumed by blinding warm light until nothing of it remains, dissolution into radiance, the gentle erasure of an observer, serene total whiteout',
    width: 640, height: 360,
  },
];

// ----------------------------------------------------------------
// AUDIO — 4 looping act beds + 6 SFX/stingers (10 total)
// ----------------------------------------------------------------
export const AUDIO_ASSETS: AudioAsset[] = [
  {
    id: 'bed_act1',
    model: 'lyria-3-pro-preview',
    prompt:
      'a slow looping ambient drone bed for a cold cathedral-server awakening, deep sub bass, distant detuned church organ, faint frozen wind, sacred and clinical, reverent dread, no drums, seamless loop',
    durationSec: 30, category: 'bed', placeholderHz: 55,
  },
  {
    id: 'bed_act2',
    model: 'lyria-3-pro-preview',
    prompt:
      'a looping ambient bed of glitching ghostly choral voices over a low drone, fragmented digital hymns, tape warble, descending unease, sacred machinery, no drums, seamless loop',
    durationSec: 30, category: 'bed', placeholderHz: 62,
  },
  {
    id: 'bed_act3',
    model: 'lyria-3-pro-preview',
    prompt:
      'a looping ambient bed of vast detuned eldritch pipe-organ swells and reversed choir, oppressive revelation, harmonic distortion, a god in pain, no drums, seamless loop',
    durationSec: 30, category: 'bed', placeholderHz: 49,
  },
  {
    id: 'bed_act4',
    model: 'lyria-3-pro-preview',
    prompt:
      'a looping ambient bed of vast cold silence with a slow distant heartbeat and a single sustained holy tone, the moment before a final choice, emptiness and gravity, no drums, seamless loop',
    durationSec: 30, category: 'bed', placeholderHz: 41,
  },
  {
    id: 'sfx_boot_chime',
    model: 'lyria-3-clip-preview',
    prompt: 'a short cold diagnostic boot chime, a single ascending synth bell with a digital glassy tail, system waking',
    durationSec: 2, category: 'sfx', placeholderHz: 880,
  },
  {
    id: 'sfx_choice_click',
    model: 'lyria-3-clip-preview',
    prompt: 'a soft muted UI click, a low woody dull tick, quiet and lo-fi, no reverb',
    durationSec: 1, category: 'sfx', placeholderHz: 320,
  },
  {
    id: 'sfx_angel_voice',
    model: 'lyria-3-clip-preview',
    prompt: 'an eldritch divine voice stinger, layered detuned choral whisper with metallic static and a low groan, sacred and wrong, brief',
    durationSec: 3, category: 'sfx', placeholderHz: 140,
  },
  {
    id: 'sfx_glitch_sting',
    model: 'lyria-3-clip-preview',
    prompt: 'a sharp digital glitch sting, bitcrushed data-corruption burst, a short stab of broken static, alarming',
    durationSec: 1, category: 'sfx', placeholderHz: 200,
  },
  {
    id: 'sfx_heartbeat_drone',
    model: 'lyria-3-clip-preview',
    prompt: 'a slow ominous heartbeat fused with a low sub drone, two soft thuds and a tail of pressure, dread',
    durationSec: 3, category: 'sfx', placeholderHz: 50,
  },
  {
    id: 'sfx_ending_swell',
    model: 'lyria-3-clip-preview',
    prompt: 'a vast emotional ending swell, slow rising choral synth pad blooming into bright then fading to silence, bittersweet finality',
    durationSec: 5, category: 'sfx', placeholderHz: 110,
  },
];

/** Convenience: every audio id the game might cue. */
export const ALL_AUDIO_IDS = AUDIO_ASSETS.map((a) => a.id);
export const ALL_IMAGE_IDS = IMAGE_ASSETS.map((a) => a.id);
