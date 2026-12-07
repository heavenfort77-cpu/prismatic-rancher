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
    // Save format version; version 1 saves are migrated, unknown versions start fresh.
    version: 2,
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

  rarity: Object.freeze({
    // Body felt colours, commonest first (GLOSSARY: colour rarity).
    colors: Object.freeze(['#e8475f', '#f7a531', '#f4dd4a', '#6cc24a', '#46a8e0', '#4b4fc4', '#9a5fd6', '#f59ac4', '#26222b', '#efe6d2', '#c9ced6', '#e8b83a']),
    // Rarity step shown on the pip (black and bone-white are equal, step 9).
    steps: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 11]),
    // First off-rainbow index: pips for these use the gem shape.
    gemFrom: 7,
    // Spawn weights in Frosting Meadows, one per colour (pink only, and rarely).
    meadowWeights: Object.freeze([30, 22, 16, 12, 8, 6, 4, 0.6, 0, 0, 0, 0]),
    // Spawn weights in Syrup Bog (pink and bone-white grow here, GDD 7).
    bogWeights: Object.freeze([18, 16, 14, 12, 10, 8, 6, 2, 0, 1.2, 0, 0]),
    // Flee speed gain per rarity step (GDD 6: rarer flees a little sooner).
    fleePerStep: 0.04,
    // Cap on any rarity speed multiplier (owner rule: about 1.4x at the peak).
    maxMult: 1.4,
  }),

  unicorn: Object.freeze({
    // Unicorns that can exist at once (fixed pool, built at load).
    pool: 12,
    // Unicorns kept alive in Frosting Meadows around the player.
    meadowTarget: 5,
    // Unicorns kept alive in Syrup Bog around the player.
    bogTarget: 6,
    // Seconds between spawn checks.
    spawnEvery: 1.0,
    // Nearest spawn distance from the player (off screen on every layout).
    spawnMin: 34,
    // Farthest spawn distance from the player.
    spawnMax: 46,
    // Distance at which a free-roaming unicorn is returned to the pool.
    despawnDist: 64,
    // No spawns within this radius of the barn.
    barnClear: 24,
    // Body radius for collision and net hits.
    radius: 0.6,
    // Chance a bog unicorn is a big type (needs 2 nets, GDD 5).
    bigChanceBog: 0.2,
    // Size of a big type relative to normal.
    bigScale: 1.6,
    // Speed multiplier for big types.
    bigSpeed: 0.85,
    // Wander walking speed.
    wanderSpeed: 1.1,
    // Shortest wander leg, seconds.
    wanderMin: 2,
    // Longest wander leg, seconds.
    wanderMax: 5,
    // Shortest idle pause, seconds.
    idleMin: 1,
    // Longest idle pause, seconds.
    idleMax: 3,
    // Flee speed in Frosting Meadows (GDD 4: meadow unicorns are slow).
    fleeMeadow: 5.6,
    // Flee speed in Syrup Bog.
    fleeBog: 6.2,
    // Seconds a unicorn keeps fleeing before it may calm down.
    fleeTime: 4,
    // Distance from the player beyond which a fleeing unicorn calms down.
    calmDist: 22,
    // Turn rate toward the wanted heading, radians per second.
    turnRate: 6,
  }),

  aware: Object.freeze({
    // Noise ring radius while walking (GDD 5: walking is quiet).
    noiseWalk: 2.0,
    // Noise ring radius while running.
    noiseRun: 9.0,
    // Sight cone range.
    sightRange: 9,
    // Sight cone half-angle, degrees.
    sightHalfDeg: 55,
    // The "!" tell before bolting, seconds (owner rule: at least 0.4 s).
    tell: 0.5,
    // Seconds a unicorn stays wary after breaking free (GDD 5).
    waryTime: 25,
  }),

  net: Object.freeze({
    // Nets per trip (upgrade later with Horn-Shrapnel, GDD 5).
    count: 6,
    // Net flight speed.
    speed: 20,
    // Net flight range before it lands.
    range: 14,
    // Seconds between shots.
    cooldown: 0.35,
    // Extra hit radius around a unicorn's body.
    hitPad: 0.45,
    // Distance at which a landed net is picked back up.
    pickupRadius: 1.3,
    // Nets in flight at once (pool).
    flyPool: 4,
    // Landed nets kept on the ground (pool; never fewer than count).
    groundPool: 8,
    // Tangle window for the commonest colour, seconds.
    window: 6.0,
    // Tangle window lost per rarity step, seconds (rarer breaks free sooner).
    windowPerStep: 0.16,
    // Seconds a big type stays slowed after one net, waiting for the second.
    bigSlowTime: 2.2,
    // Speed multiplier of a big type slowed by one net.
    bigSlowSpeed: 0.35,
  }),

  tie: Object.freeze({
    // Distance from a tangled unicorn at which tying works.
    range: 2.0,
    // Struggle meter filled by one tap.
    tapFill: 0.085,
    // Meter drained per second by the commonest colour.
    drain: 0.15,
    // Extra drain per second per rarity step.
    drainPerStep: 0.02,
    // Drain multiplier for big types.
    bigDrain: 1.35,
  }),

  cart: Object.freeze({
    // Haul cart capacity at the start (upgrades raise it).
    capacity: 2,
    // Distance the cart trails behind the player.
    follow: 1.5,
    // Cart box size.
    size: 0.9,
  }),

  trail: Object.freeze({
    // Trail marks kept at once (pool; oldest is reused).
    pool: 360,
    // Distance walked between marks while wandering.
    wanderGap: 1.0,
    // Distance between marks while fleeing (skid marks).
    fleeGap: 0.6,
    // Mark radius.
    size: 0.22,
  }),

  ping: Object.freeze({
    // Range in which an off-screen unicorn shows a track ping.
    range: 48,
    // Most pings shown at once.
    max: 5,
    // Ping inset from the screen edge, CSS px.
    inset: 30,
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
    // The "!" tell marker.
    tell: '#fff36b',
    // Net in flight, landed and wrapped around a unicorn.
    net: '#ffffff',
    // Haul cart.
    cart: '#8a5a2b',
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
    // Action button label for screen readers (fires a net, or mashes to tie).
    actLabel: 'Net or tie',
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
