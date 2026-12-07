// ===== CONFIG =====
// Every speed, colour, timing, size and player-facing string in the game.
// One comment line above each value. Owner decisions carry their date.
// Units: world units are metres; times are seconds unless named ms.

export const CONFIG = Object.freeze({
  loop: Object.freeze({
    // Logic steps per second (fixed step; drawing interpolates between steps).
    stepHz: 60,
    // Largest frame time fed to the loop, seconds (owner rule 27).
    dtMax: 0.05,
    // Most logic steps in one drawn frame; extra time is dropped after this.
    maxStepsPerFrame: 4,
  }),

  tier: Object.freeze({
    // Starting tier (owner rule 31: default medium, never high).
    start: 'medium',
    // Pixel ratio cap on the medium tier (owner rule 31: max 1.25).
    pixelRatioMedium: 1.25,
    // Pixel ratio cap on the low tier.
    pixelRatioLow: 1.0,
    // Average frame time in ms above which the game steps down to low.
    stepDownMs: 20,
    // Seconds the average must stay above stepDownMs before stepping down.
    stepDownAfter: 3,
  }),

  camera: Object.freeze({
    // World units visible top to bottom on laptop and desktop (master view).
    viewHeight: 26,
    // World units visible top to bottom on phones (GDD 2: closer camera).
    viewHeightPhone: 17,
    // Shorter screen side in CSS px below which the phone view is used.
    phoneBelowPx: 600,
    // Camera height above the ground; it looks straight down (GDD 2).
    height: 30,
    // Near plane, world units.
    near: 1,
    // Far plane, world units (owner rule 35: tight far plane).
    far: 45,
  }),

  world: Object.freeze({
    // Chunk edge length, world units.
    chunkSize: 24,
    // Chunks kept loaded around the player in each direction (2 means 5 x 5).
    loadRadius: 2,
    // Ground grid cells along one chunk edge.
    groundSegments: 12,
    // Chunks rebuilt per drawn frame while streaming (spreads the cost).
    buildsPerFrame: 1,
    // Outer radius of Frosting Meadows around the barn (GDD 4).
    meadowRadius: 160,
    // Outer radius of Syrup Bog; the world edge until the caverns batch.
    bogRadius: 320,
    // Width of the colour blend at each ring boundary.
    ringBlend: 10,
    // Seed for prop placement and ground pattern.
    seed: 7177,
    // Props kept clear of the barn within this radius.
    barnClearRadius: 14,
  }),

  props: Object.freeze({
    // Most props of one type in one chunk (fixes the instance pool size).
    maxPerChunk: 8,
    // Lollipop trees per meadow chunk, lowest and highest.
    lollipopMin: 2,
    // Lollipop trees per meadow chunk, highest.
    lollipopMax: 6,
    // Gumdrop bushes per meadow chunk, lowest.
    gumdropMin: 2,
    // Gumdrop bushes per meadow chunk, highest.
    gumdropMax: 7,
    // Jelly-bean stalks per bog chunk, lowest.
    stalkMin: 3,
    // Jelly-bean stalks per bog chunk, highest.
    stalkMax: 8,
    // Toffee mud pools per bog chunk, lowest (no collision; deep mud is batch 3).
    mudMin: 1,
    // Toffee mud pools per bog chunk, highest.
    mudMax: 3,
    // Collision radius of a lollipop tree trunk.
    lollipopHit: 0.45,
    // Collision radius of a gumdrop bush.
    gumdropHit: 0.9,
    // Collision radius of a jelly-bean stalk.
    stalkHit: 0.55,
    // Random scale range around 1 for props (plus or minus).
    scaleJitter: 0.2,
  }),

  player: Object.freeze({
    // Walking speed, units per second (walking is quiet, GDD 5).
    walkSpeed: 4.2,
    // Running speed, units per second (running makes noise, GDD 5).
    runSpeed: 7.5,
    // How fast velocity reaches its target, per second.
    accel: 14,
    // Player body radius for collision.
    radius: 0.45,
    // Spawn point beside the barn door, x.
    spawnX: 0,
    // Spawn point beside the barn door, z.
    spawnZ: 9,
  }),

  barn: Object.freeze({
    // Barn footprint width (x), box placeholder.
    width: 10,
    // Barn footprint depth (z).
    depth: 8,
    // Barn wall height.
    height: 4,
    // Radius around the barn centre that counts as "at the barn" for autosave.
    saveRadius: 11,
  }),

  input: Object.freeze({
    // Twin-stick radius in CSS px (touch targets stay at least 44 px).
    stickRadius: 56,
    // Left stick push (0 to 1) beyond which the player runs.
    runPush: 0.85,
    // Stick push below which input is ignored.
    deadZone: 0.12,
  }),

  save: Object.freeze({
    // localStorage key for the save.
    key: 'prismatic-rancher.save',
    // Save format version; an unknown version starts a new game.
    version: 1,
  }),

  perf: Object.freeze({
    // Frames kept for the meter's statistics (about 20 s at 60 fps).
    window: 1200,
    // Seconds after play starts before the meter judges (settle time).
    settle: 6,
    // Seconds of play the meter judges after settling.
    timed: 20,
    // Meter refresh interval, seconds (DOM written only when the text changes).
    refresh: 0.5,
    // Lowest average fps for PASS on a vsync-locked phone or desktop (60 Hz shows 59.x).
    meterMinFps: 57,
    // Lowest average fps for PASS on the uncapped real-GPU runner.
    runnerMinFps: 60,
    // Highest 95th-percentile frame time for PASS, ms.
    maxP95Ms: 25,
    // Worst single frame allowed for PASS, ms.
    maxWorstMs: 100,
    // Draw-call budget for the heaviest scene (owner rule 32).
    maxCalls: 500,
    // Triangle budget for the heaviest scene (owner rule 32).
    maxTriangles: 500000,
    // Shader programs allowed per scene (perf skill section 0).
    maxPrograms: 40,
    // Frames slower than this are logged with the events before them, ms.
    longFrameMs: 100,
    // Events kept for the long-frame log (look-back is lookBackMs).
    eventRing: 64,
    // How far before a long frame its events are reported, ms.
    lookBackMs: 200,
  }),

  colors: Object.freeze({
    // Frosting Meadows ground (pink frosting).
    meadow: '#f4bcd2',
    // Piped frosting ridges in the meadow.
    meadowRidge: '#fbdbe7',
    // Syrup Bog ground (toffee).
    bog: '#9a6434',
    // Darker toffee swirls in the bog.
    bogSwirl: '#7a4a24',
    // Beyond the bog (closed until the caverns batch).
    edge: '#4a3448',
    // Barn walls.
    barn: '#c4473a',
    // Barn roof.
    barnRoof: '#f2efe6',
    // Player body (box placeholder).
    player: '#4fa3d9',
    // Player nose, shows facing.
    playerNose: '#1d3d57',
    // Lollipop stick.
    stick: '#fff8ee',
    // Lollipop and gumdrop candy colours (picked per prop).
    candy: Object.freeze(['#e8475f', '#f7a531', '#f4dd4a', '#6cc24a', '#46a8e0', '#8a63d2']),
    // Jelly-bean stalk colours.
    stalk: Object.freeze(['#6cc24a', '#9bd65b', '#f28fb0', '#f4dd4a']),
    // Toffee mud pool.
    mud: '#5e3518',
    // Hemisphere light, sky side.
    sky: '#fff4fa',
    // Hemisphere light, ground side.
    ground: '#b88aa0',
    // Key light colour.
    sun: '#ffffff',
  }),

  light: Object.freeze({
    // Hemisphere light strength (one of the 2 fixed lights, owner rule 38).
    hemi: 1.6,
    // Key light strength.
    sun: 1.4,
  }),

  text: Object.freeze({
    // Title screen heading.
    title: 'Prismatic Rancher',
    // Title screen subtitle.
    subtitle: 'Guts & Glitter',
    // Continue (or start) button.
    play: 'Play',
    // New game button (clears the save).
    newGame: 'New game',
    // Perf meter toggle, off.
    perfOff: 'Perf meter: off',
    // Perf meter toggle, on.
    perfOn: 'Perf meter: on',
    // Pause heading.
    paused: 'Paused',
    // Resume button.
    resume: 'Resume',
    // Back to title button.
    quit: 'Title',
    // Loading card text.
    loading: 'Loading',
    // Error screen heading.
    error: 'Something broke',
    // Pause button label for screen readers.
    pauseLabel: 'Pause',
    // Credits button and heading.
    credits: 'Credits',
    // Close button on the credits panel.
    close: 'Close',
    // Credits lines (standing rule 1); the CREDITS.md file holds the same entries.
    creditsBody: 'Game: heavenfort77. Built with three.js r170 (MIT licence, Copyright 2010-2024 three.js authors, threejs.org).',
  }),
});

// Reads a player-facing string; a missing key throws so a test fails.
export function t(key) {
  const s = CONFIG.text[key];
  if (typeof s !== 'string') throw new Error('missing text key: ' + key);
  return s;
}
