// ===== CONFIG =====
// Every speed, colour, timing, size and player-facing string in the game.
// One comment line above each value. Owner decisions carry their date.
// Units: world units are metres; times are seconds unless named ms.

// Feature switch for the Rock-Candy Caverns ring (batch 5a.1); read by the world, posts and crops blocks below.
const CAVERNS_ON = true;
// Feature switch for the Cake Volcano ring (batch 5b.1); read by the world, posts and crops blocks below. Needs the caverns.
const VOLCANO_ON = CAVERNS_ON && true;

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
    viewHeightPhone: 20,
    // Shorter screen side in CSS px below which the phone view is used.
    phoneBelowPx: 600,
    // Camera height above the ground; it looks straight down (GDD 2).
    height: 30,
    // Near plane, world units.
    near: 1,
    // Far plane, world units (owner rule 35: tight far plane).
    far: 45,
  }),

  // The owner's music (M1, owner 2026-12-10): MP3 files in dist/music.
  // The V logo shown once at the start; a tap or a key skips it (owner 2026-12-10).
  splash: Object.freeze({
    // Feature switch. Off: straight to the title.
    enabled: true,
    // Seconds it shows, and the last of them it fades for.
    seconds: 3,
    fade: 0.4,
    // Seconds at which the first horn lands, the second lands and the light runs over them.
    first: 0.5,
    second: 0.85,
    glint: 1.35,
    // Most of the screen's width and height the V takes.
    wide: 0.8,
    high: 0.62,
    // Loudness of its sound, the first horn's ring (E5) and the glint's notes (E6, G#6, B6, E7), Hz.
    volume: 0.35,
    ring: 659.25,
    glintNotes: Object.freeze([1318.51, 1661.22, 1975.53, 2637.02]),
  }),

  // The title screen: barn doors that part when a game is chosen (owner 2026-12-10).
  title: Object.freeze({
    // Seconds the doors take to open or shut.
    doorSeconds: 0.9,
    // Most of the screen's width and height the lettering takes.
    logoWide: 0.94,
    logoHigh: 0.36,
    // Most of the screen the unicorn and the machine take: on a wide screen, and on an upright phone.
    figureWide: 0.25,
    figureHigh: 0.46,
    figureWideTall: 0.42,
    figureHighTall: 0.2,
    // Screen pixels to a door pixel; a plank's width and the frame's, in door pixels.
    doorPixel: 4,
    plank: 16,
    frame: 8,
    // Door colours, from the barn's (light, base, dark, line).
    colors: Object.freeze({ wood: Object.freeze(['#D09A62', '#B87A45', '#94602F', '#5A361A']), cane: Object.freeze(['#E8394F', '#F6EEF0']), icing: Object.freeze(['#FBF2F5', '#E3D3DB']), gold: Object.freeze(['#F7DA88', '#E2B850']) }),
  }),

  music: Object.freeze({
    // Feature switch. Off: no player is made and no file is fetched.
    enabled: true,
    // Where the files sit beside the page, and their names.
    path: 'music/',
    tracks: Object.freeze(['meadow', 'bog', 'caverns', 'volcano', 'ranch', 'chase', 'harvester', 'raceday', 'race', 'elder']),
    // Stand-ins until these have a track of their own: the title and the ending credits.
    title: 'ranch',
    ending: 'caverns',
    // Tracks that begin again each time; the others go on from where they stopped.
    fresh: Object.freeze(['race', 'elder']),
    // Loudness, and the share of it while paused.
    volume: 0.6,
    pausedShare: 0.35,
    // Seconds a change of track takes to fade, and a track's end overlaps its start.
    fade: 2,
    loopFade: 1.5,
    // Seconds a new scene must last before its track starts.
    settle: 1,
    // The chase: a running or netted unicorn this near (metres), and seconds it plays on after the last.
    chaseRange: 18,
    chaseHold: 6,
    // Metres from a wild Elder, and from the racecourse gate during a meet, at which their tracks play.
    elderRange: 30,
    courseRange: 30,
  }),

  // The walk (W1): four drawn steps, shown by the ground covered.
  walk: Object.freeze({
    // Metres a step covers: unicorns, the rancher and workers, the Elder.
    unicornStride: 0.21,
    footStride: 0.15,
    elderStride: 0.5,
    // Most steps a second: at a run, and for the Elder's slow bob.
    rate: 12,
    elderRate: 4,
    // Slower than this (metres a second) for this many seconds is standing.
    slowest: 0.12,
    rest: 0.1,
    // A jump farther than this in one drawn frame is not walking, metres.
    jump: 2,
  }),

  sprites: Object.freeze({
    // Art pixels to one world unit (art pass, G1): the rancher stands about 2 units tall, the Elder about 7.
    pixels: 24,
    // The view is nudged until one art pixel is a whole number of screen pixels, if that changes its height by no more than this share.
    snap: 0.25,
    // A unicorn drawn past this many times life size uses the big sheet (big unicorns are drawn larger, never stretched).
    bigFrom: 1.3,
    // Sprites stack at this height, above every box in the world, plus this much for each unit further down the screen.
    deck: 5.5,
    slope: 0.03,
    // Contact shadow: height over the ground, colour, strength (0 to 1).
    shadowY: 0.06,
    shadowColor: '#3a2230',
    shadowStrength: 0.22,
    // The grown horn over a pen unicorn: art pixels above its feet, and toward the way it faces.
    hornUp: 42,
    hornOut: 18,
  }),

  // The land's colours (art pass, G2): two close tones a ring in broad swirls, sparse specks (approved meadow and ranch, art/scenes).
  land: Object.freeze({
    // Card size around the camera, metres (wider than any view).
    size: 130,
    // Frosting Meadows: two mint tones and its sprinkles; share of art pixels that carry one.
    meadow: Object.freeze(['#bde8d1', '#abddc3']),
    sprinkles: Object.freeze(['#f28c8c', '#f2c94c', '#7cc0ee', '#b79bea']),
    sprinkleShare: 0.0015,
    // Syrup Bog (toffee), Rock-Candy Caverns (violet sugar), Cake Volcano (chocolate cake and caramel), and past the edge of the world.
    bog: Object.freeze(['#b98a58', '#a87a4a']),
    caverns: Object.freeze(['#d6cbef', '#c8bbe6']),
    volcano: Object.freeze(['#6b4330', '#5f3a29']),
    caramel: '#c9852e',
    edge: '#4a3448',
    // The ranch yard: biscuit and crumbs; how far past the yard it reaches, metres.
    yard: Object.freeze(['#f0dbb0', '#e8ce9c']),
    crumb: '#d6b07a',
    yardPad: 2,
    // Plot soil (two furrows and the edge), the running track (two tones and a speck), its start line, and the candy rail (red, white, outline).
    soil: Object.freeze(['#7a5032', '#6a4329', '#9a6a44']),
    track: Object.freeze(['#e3bc84', '#d8ae74', '#c99c62']),
    chequer: '#6a3b22',
    rail: Object.freeze(['#e8394f', '#f6eef0', '#6e1424']),
    // The piped icing between one ground and the next: colour, scallop width and width of the line, metres.
    icing: '#fff6f0',
    scallop: 1.5,
    icingWide: 0.3,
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
    // Outer radius of Syrup Bog; the world edge while the caverns are switched off.
    bogRadius: 320,
    // Outer radius of Rock-Candy Caverns (GDD 14 item 152): the world edge with the caverns on; Flatulon comes past it in 5b.
    cavernRadius: 480,
    // Outer radius of Cake Volcano / Mount Flatulon (GDD 14 item 189): the world edge with the volcano on.
    volcanoRadius: 640,
    // Width of the colour blend at each ring boundary.
    ringBlend: 10,
    // Seed for prop placement and ground pattern.
    seed: 7177,
    // Props kept clear of the barn centre within this radius; props on the yard are skipped too (owner grill 2026-12-07 22:00: back to 14).
    barnClearRadius: 14,
  }),

  caverns: Object.freeze({
    // Feature switch: Rock-Candy Caverns ring (batch 5a.1, GDD 14 items 152 to 164). Off: the world edge stays at 320 and there is no cavern post.
    enabled: CAVERNS_ON,
    // Chance a cavern chunk holds a crystal chamber (GDD 14 item 154: about one per two cavern chunks).
    chamberChance: 0.5,
    // Clearing radius inside the walls, lowest and highest (10 to 16 m across).
    clearMin: 5,
    clearMax: 8,
    // Crystal wall boxes per chamber, lowest and highest; one more slot is left open as the entrance.
    wallsMin: 6,
    wallsMax: 8,
    // Wall box thickness and height; walls overlap their neighbours by this share of their length.
    wallThick: 1.2,
    wallHeight: 2.4,
    wallOverlap: 0.08,
    // Roof slab height above the ground and thickness (above the tallest big unicorn).
    roofY: 9,
    roofThick: 0.3,
    // A chamber sits wholly inside the ring by this margin, and this far from any pickup post.
    ringMargin: 4,
    postClear: 6,
    // Most crystal walls in one chunk (fixes the instance pool size).
    maxWalls: 8,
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
    scaleJitter: 0,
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
    // Save format version; versions 1 to 27 are migrated, unknown versions start fresh (28: batch R1, the race office).
    version: 28,
    // localStorage key for settings (kept apart from the save; New game keeps them).
    settingsKey: 'prismatic-rancher.settings',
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
    // The approved felt colours (art pass, G1; art/scenes/scenes_round2.py).
    colors: Object.freeze(['#d95b5b', '#e8893e', '#e8c64a', '#6dbe6a', '#5b8fd9', '#5d5cb8', '#b481af', '#f29bc1', '#4a4350', '#e8e0d2', '#bfc6cf', '#e0b13a']),
    // Rarity step shown on the pip (black and bone-white are equal, step 9).
    steps: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 11]),
    // First off-rainbow index: pips for these use the gem shape.
    gemFrom: 7,
    // Spawn weights in Frosting Meadows, one per colour (pink only, and rarely).
    meadowWeights: Object.freeze([30, 22, 16, 12, 8, 6, 4, 0.6, 0, 0, 0, 0]),
    // Spawn weights in Syrup Bog (pink and bone-white grow here, GDD 7).
    bogWeights: Object.freeze([18, 16, 14, 12, 10, 8, 6, 2, 0, 1.2, 0, 0]),
    // Spawn weights in Rock-Candy Caverns (5a.1, GDD 14 item 156): leaning to black and silver, bone-white more common than the bog, no gold until the volcano.
    cavernWeights: Object.freeze([10, 10, 10, 10, 10, 9, 8, 3, 4, 2, 2.5, 0]),
    // Spawn weights in Cake Volcano (5b.1, GDD 14 item 192): leaning to the rarest colours; gold only here.
    volcanoWeights: Object.freeze([6, 6, 6, 6, 7, 7, 7, 4, 5, 4, 4, 2.5]),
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
    // Unicorns kept alive in Rock-Candy Caverns around the player (5a.1: as the bog).
    cavernTarget: 6,
    // Unicorns kept alive in Cake Volcano around the player (5b.1: as the bog and caverns).
    volcanoTarget: 6,
    // Seconds between spawn checks.
    spawnEvery: 1.0,
    // Nearest spawn distance from the player (off screen on every layout).
    spawnMin: 34,
    // Farthest spawn distance from the player.
    spawnMax: 46,
    // Distance at which a free-roaming unicorn is returned to the pool.
    despawnDist: 64,
    // No spawns within this radius of the barn centre; spawns inside the yard are pushed out (owner grill 2026-12-07 22:00: back to 24).
    barnClear: 24,
    // Body radius for collision and net hits.
    radius: 0.6,
    // Chance a bog unicorn is a big type (needs 2 nets, GDD 5).
    bigChanceBog: 0.2,
    // Chance a cavern unicorn is a big type (5a.1, GDD 14 item 156).
    bigChanceCavern: 0.2,
    // Chance a volcano unicorn is a big type (5b.1, GDD 14 item 192).
    bigChanceVolcano: 0.25,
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
    // Flee speed in Rock-Candy Caverns (5a.1; with the 1.4x rarity cap still under 9.3).
    fleeCavern: 6.6,
    // Flee speed in Cake Volcano (5b.1; with the 1.4x rarity cap 9.8).
    fleeVolcano: 7.0,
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
    // Aim help (owner 2026-12-10): a net fired within this many degrees of a unicorn flies to where she will be. 0 turns it off.
    aimHelpDeg: 12,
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
    // A netted one this near, metres, but out of reach: the game says to walk up, and a press fires no net unless at another (first-time-player test 2026-12-10).
    near: 16,
    // Struggle meter filled by one tap.
    // Owner 2026-12-10 14:06 (novices could not tie): 0.085 to 0.11, measured by bots (GDD 14 item 365).
    tapFill: 0.11,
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

  toot: Object.freeze({
    // Feature switch: bloated unicorns, the balloon rocket and the Toot Tap in the field (batch 4b).
    enabled: true,
    // Share of natural wild spawns that come bloated, meadow and bog (4b assumption, GDD 14 item 53).
    bloatChance: 0.12,
    // A bloated unicorn waddles: its wander and flee speeds times this.
    bloatSpeed: 0.75,
    // Its box is this much wider (x and z), the always-visible tell that a net or clamp is the wrong tool.
    bloatWidth: 1.35,
    // Corks per trip; refilled at the barn and at pickup posts with the nets (item 55).
    corks: 3,
    // Metres from the player to a bloated unicorn's body edge within which the Toot Tap reaches.
    reach: 2.2,
    // Seconds a cork holds before it pops (play time; item 56).
    corkTime: 14,
    // The cork's last seconds shake the box: the tell before the pop (at least 0.4 s).
    warnTime: 3,
    // Balloon rocket: speed (m/s) and flight time straight away from the player (item 54).
    rocketSpeed: 22,
    rocketTime: 1.2,
    // Peak height of the rocket's arc, metres (drawing only).
    rocketLift: 2.5,
    // Seconds it stands dazed after landing, before it flees wary.
    dazeTime: 2,
    // Rainbow Fuel in one fuel canister (a corked unicorn tied before the pop); a big type x2.
    canister: 3,
    // Shake amplitude (metres) of the box during the pop tell (drawing only).
    shake: 0.12,
  }),

  clamp: Object.freeze({
    // Candy-cane clamps carried per trip (GDD 5; Batch 2b assumption 2026-12-07).
    count: 3,
    // Distance from a clamp's centre at which a unicorn's body springs it.
    radius: 0.7,
    // Distance at which a sprung or left clamp is picked back up by walking over it.
    pickupRadius: 1.2,
    // The player must first step this far from a clamp they placed before it can be picked up.
    awayDist: 2.5,
    // Rarity step from which unicorns dodge an unbaited clamp (6 = indigo and rarer).
    dodgeFromStep: 6,
    // A dropped bait portion within this distance of a clamp makes it baited (no dodging).
    baitRadius: 2.0,
    // Distance ahead of the player where a clamp is set down.
    placeAhead: 0.9,
  }),

  bait: Object.freeze({
    // Bait portions the bag holds; a new run starts with this many plain portions. From 4d bait comes only from the kettle (no free restock at the barn).
    stack: 4,
    // Seconds a dropped portion lasts (GDD 5: about 30 s).
    dropTime: 30,
    // Range in which a calm unicorn smells a dropped portion and walks to it.
    attract: 14,
    // Unicorns that can eat one dropped portion at once.
    maxEaters: 2,
    // Distance a thrown handful travels before it lands.
    throwDist: 6,
    // Seconds a thrown handful is in the air.
    throwTime: 0.35,
    // Bits a thrown portion splits into (GDD 5: a few).
    split: 3,
    // Sideways spread between thrown bits.
    spread: 1.6,
    // Seconds a unicorn eats one thrown bit (GDD 5: about 3 s).
    bitEat: 3,
    // Range in which a unicorn notices a thrown bit (inside its sight cone).
    seeRange: 9,
    // Range at which a thrown bit is noticed whatever way the unicorn faces.
    nearRange: 3,
    // Distance from the bait at which a unicorn stops and eats.
    eatRadius: 0.9,
    // Walking speed toward bait.
    seekSpeed: 1.6,
    // Dropped portions on the ground at once (pool).
    dropPool: 4,
    // Thrown bits on the ground or in the air at once (pool).
    bitPool: 12,
    // Spawn weight multiplier for the colour of an active dropped portion, by grade: 0 plain (no colour), 1 average (missed mix, or a worker's), 2 strong (hand mix in the sweet zone). Placeholders (4d).
    gradeBoost: Object.freeze([1, 2, 4]),
    // Chance a new wild unicorn gets the dropped portion's spice trait, by grade (never past 3 traits). Placeholders (4d).
    gradeTrait: Object.freeze([0, 0.25, 0.5]),
  }),

  away: Object.freeze({
    // Feature switch: away progress (batch 4f, ADR 0002; GDD 14 items 112 to 118).
    enabled: true,
    // Most away seconds applied at once (ADR 0002: about 8 h).
    cap: 28800,
    // Away time runs the play rules in steps of this many seconds.
    step: 1,
    // The welcome-back card shows after at least this many seconds away (and only if something was gained).
    cardAfter: 60,
    // Seconds the welcome-back card stays up.
    cardTime: 5,
  }),

  machine: Object.freeze({
    // Feature switch: the machine worker (batch 4g.1; GDD 14 items 119 to 126). Opens once the waders are owned (the bog).
    enabled: true,
    // Workshop position, x (east of the goblin shed; placeholder box until the art pass).
    x: 17.5,
    // Workshop position, z.
    z: 6,
    // The workshop panel opens within this distance.
    radius: 1.8,
    // Workshop box size: width, height, depth.
    size: Object.freeze([1.8, 1.4, 1.2]),
    // Prices in Rainbow Fuel, per part (tap pump, kettle stirrer) and level; untuned. Three levels each (owner 2026-12-11).
    prices: Object.freeze([Object.freeze([120, 150, 250]), Object.freeze([150, 180, 300])]),
    // Per level: Fuel the tap pump keeps to run, per full tank it empties; and how many times as fast tap pens fill while it is on.
    pumpFee: Object.freeze([1, 0, 0]),
    pumpPull: Object.freeze([1, 1.5, 2]),
    // Per level: play seconds between the stirrer's batches, and the Fuel each batch costs.
    stirEvery: Object.freeze([30, 20, 12]),
    stirFee: Object.freeze([1, 1, 0]),
    // Per level: portions a batch makes from one sweet.
    stirYield: Object.freeze([2, 3, 4]),
    // Seconds the Company notice card stays up after a purchase.
    noticeTime: 4,
  }),

  troll: Object.freeze({
    // Feature switch: the troll worker (batch 4g.2; GDD 14 items 127 to 138). Opens once the waders are owned (the bog).
    enabled: true,
    // Den position, x (east of the workshop; placeholder box until the art pass).
    x: 22.5,
    // Den position, z.
    z: 6,
    // The den panel opens within this distance.
    radius: 1.8,
    // Den box size: width, height, depth.
    size: Object.freeze([2.2, 1.8, 1.4]),
    // Where the troll waits and unloads, south of the den.
    homeX: 22.5,
    homeZ: 7.4,
    // Lane walked in the yard between far spots (the goblin's lane), z.
    laneZ: 8,
    // Spots more than this far apart in x are reached by the lane.
    laneFar: 2.5,
    // A target more than this far from the lane in z is outside the yard: walked to straight from the lane.
    farZ: 20,
    // Distance at which a spot counts as reached.
    reach: 0.25,
    // Where the troll stands at a post: this far south of it.
    postOut: 1.5,
    // Hire and tier-up prices, Sparkle-Steaks (resource kind 1); untuned. Four tiers (owner 2026-12-11: "each tier should be better").
    priceKind: 1,
    prices: Object.freeze([200, 200, 300, 400]),
    // Per tier: walk speed in m/s (big and slow; toffee mud slows only the player).
    speed: Object.freeze([3.0, 3.6, 4.2, 5.0]),
    // Per tier: seconds a load at a post, a plot harvest or an unload takes on the spot.
    work: Object.freeze([2.0, 1.6, 1.2, 0.8]),
    // Per tier: unicorns its cart holds; past two it goes on to the next post that holds any.
    cart: Object.freeze([2, 3, 4, 5]),
    // Box size: width, height (big: about twice the goblin T1).
    boxWidth: 1.1,
    height: 1.9,
    // Seconds the Company notice card stays up after the hire.
    noticeTime: 4,
  }),

  orc: Object.freeze({
    // Feature switch: the orc worker (batch 4g.3; GDD 14 items 139 to 151). Opens once the waders are owned (the bog).
    enabled: true,
    // Hut position, x (east of the troll den; placeholder box until the art pass).
    x: 27.5,
    // Hut position, z.
    z: 6,
    // The hut panel opens within this distance.
    radius: 1.8,
    // Hut box size: width, height, depth.
    size: Object.freeze([1.8, 1.5, 1.4]),
    // Where the orc waits and unloads, south of the hut.
    homeX: 27.5,
    homeZ: 7.4,
    // Lane walked in the yard between far spots (the goblin's lane), z.
    laneZ: 8,
    // Spots more than this far apart in x are reached by the lane.
    laneFar: 2.5,
    // A spot more than this far from the lane in z is outside the yard: no lane on that side.
    farZ: 20,
    // Distance at which a spot counts as reached.
    reach: 0.25,
    // Where the orc stands at a post: this far south of it; at the feed bin: this far south of it.
    postOut: 1.5,
    binOut: 1.2,
    // Hire and tier-up prices, Horn-Shrapnel (resource kind 2); untuned. Four tiers (owner 2026-12-11: "each tier should be better").
    priceKind: 2,
    prices: Object.freeze([120, 100, 150, 200]),
    // Per tier: run speed in m/s (fast: above a meadow flee; the last two outrun the player).
    speed: Object.freeze([7.0, 7.4, 7.9, 8.5]),
    // Per tier: seconds feeding a post, picking a patch or an unload takes on the spot.
    work: Object.freeze([1.0, 0.8, 0.6, 0.4]),
    // Per tier: an escapee within this distance of the orc is grabbed.
    grab: Object.freeze([1.2, 1.5, 1.8, 2.2]),
    // Per tier: play seconds the orc chases one escapee before it gives up and goes home.
    chaseMax: Object.freeze([40, 50, 60, 75]),
    // Box size: width, height.
    boxWidth: 0.8,
    height: 1.6,
    // Seconds the Company notice card stays up after the hire.
    noticeTime: 4,
  }),

  worker: Object.freeze({
    // Feature switch: the goblin janitor (batch 4e; owner 2026-12-09 "update and go"; GDD 14 items 100 to 111).
    enabled: true,
    // Switch: the goblin gives treats (Nougat Pumpkin to a rattling pen with an empty bin, a fed pen's mode treat at 0 charges).
    treats: true,
    // Goblin shed position, x (east of the kettle; placeholder box until the art pass).
    x: 12.5,
    // Goblin shed position, z.
    z: 6,
    // The shed panel opens within this distance.
    radius: 1.8,
    // Shed box size: width, height, depth.
    size: Object.freeze([1.6, 1.6, 1.2]),
    // Where the goblin waits, south of the shed.
    homeX: 12.5,
    homeZ: 7.4,
    // Lane the goblin walks between far spots (clear of the counter, kettle and barn), z.
    laneZ: 8,
    // Spots more than this far apart in x are reached by the lane.
    laneFar: 2.5,
    // Distance at which a spot counts as reached.
    reach: 0.25,
    // Where the goblin stands at the feed bin: this far south of the bin.
    binOut: 1.2,
    // Hire and tier-up prices, Sparkle-Steaks (resource kind 1); placeholders, untuned (the econ bot does not hire).
    priceKind: 1,
    prices: Object.freeze([100, 125, 200, 300]),
    // Per tier T1 to T4: walk speed in m/s.
    speed: Object.freeze([2.6, 3.2, 3.8, 4.5]),
    // Per tier: seconds a job takes on the spot.
    work: Object.freeze([1.6, 1.3, 1.0, 0.7]),
    // Per tier: box height in m (box width is boxWidth).
    height: Object.freeze([0.9, 1.05, 1.2, 1.4]),
    boxWidth: 0.7,
    // Per tier: box colour, darker each tier (the menace is for the art pass).
    colors: Object.freeze(['#7fbf4d', '#5f9e3a', '#457a2c', '#2f5a20']),
    // Seconds a grown horn waits before the goblin trims it (the x1.5 hand trim stays the player's first).
    trimWait: 60,
    // Gobstopper Gourd snack: speed multiplier (walk and work) and play seconds it lasts.
    snackMult: 1.5,
    snackTime: 90,
    // Seconds the Company notice card stays up after a hire or tier-up.
    noticeTime: 4,
  }),

  kettle: Object.freeze({
    // Feature switch: the candy kettle (batch 4d). Off: no bait is made (the starting bag only).
    enabled: true,
    // Kettle position beside the counter, east of the barn door; the panel opens within radius.
    x: 7.5,
    z: 5.8,
    radius: 1.8,
    // Kettle box size: width, height, depth (placeholder until the art pass).
    size: Object.freeze([1.4, 1.1, 1.4]),
    // Portions one mix makes (one sweet plus an optional spice).
    mixYield: 2,
    // Mix tap sweep: seconds per sweep and the sweet zone (same as the pop and trim taps).
    sweepTime: 1.2,
    zoneFrom: 0.6,
    zoneTo: 0.8,
    // Sweet crop ids (GDD 7 order) and the rarity colour each lures; spice crop ids and the trait bit each lures (Fizz, Heat, Spike, Swirl, Puff, Hush, Glow).
    sweets: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
    sweetColor: Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 9, 8, 10, 11]),
    spices: Object.freeze([13, 14, 15, 16, 17, 18, 19]),
    spiceTrait: Object.freeze([0, 1, 2, 3, 4, 5, 6]),
  }),

  gas: Object.freeze({
    // Feature switch: gas jets during the tie (GDD 5).
    enabled: true,
    // Shortest wait, seconds of tying, before the first jet.
    firstMin: 1.4,
    // Longest wait before the first jet.
    firstMax: 3.0,
    // Shortest wait between later jets.
    againMin: 2.6,
    // Longest wait between later jets.
    againMax: 4.2,
    // Radius around the locked target point that the jet hits.
    radius: 1.5,
    // Tell length per effect (launch, smear, reverse), seconds; owner rule: at least 0.4 s.
    tells: Object.freeze([0.6, 0.6, 0.6]),
    // Effect weights (launch, smear, reverse); reverse drops out when switched off in settings.
    weights: Object.freeze([0.4, 0.35, 0.25]),
    // The same in Frosting Meadows: seldom a launch, so a beginner's misses seldom end in a faint (owner 2026-12-10 14:06; GDD 4: glitter puffs).
    weightsMeadow: Object.freeze([0.1, 0.55, 0.35]),
    // Seconds the gas cloud stays visible after a jet.
    cloudTime: 0.6,
    // Seconds the smear effect lasts (no pip).
    smearTime: 4,
    // Seconds the reverse effect lasts (no pip).
    reverseTime: 4,
    // Seconds the player lies down after a launch.
    downTime: 1.2,
    // Launch speed, units per second, away from the unicorn.
    launchSpeed: 9,
    // How fast the launch speed fades while down, per second.
    launchDrag: 3,
  }),

  pens: Object.freeze({
    // Pens owned at the start (owner grill 2026-12-07 22:00: 4; was 2).
    start: 4,
    // Most pens the yard has room for; bought pens extend the row east (counter in 3b; 3a.1 assumption: 6).
    max: 6,
    // Unicorns per pen (GDD 7).
    slots: 2,
    // Centre of the first pen, x: east of the barn, as in the approved ranch scene.
    firstX: 9.5,
    // Centre of every pen, z.
    z: -1.5,
    // Distance between pen centres along x.
    spacing: 5.5,
    // Pen width along x.
    width: 4.6,
    // Pen depth along z.
    depth: 4.4,
    // Fence height.
    fence: 1.3,
    // Gate point distance south of a pen's south fence.
    gateOut: 1.2,
    // The pen panel opens within this distance of a pen's gate point.
    gateRadius: 2.2,
    // Pen modes in switch order (GDD 7).
    modes: Object.freeze(['breed', 'tap', 'trim']),
    // Which modes can be chosen now: tap and trim open in batch 4a (owner 2026-12-07: tap and trim join in batch 4).
    modesOpen: Object.freeze([true, true, true]),
  }),

  harvester: Object.freeze({
    // Feature switch: harvester, conveyor, pop tap and debris (batch 3a).
    enabled: true,
    // Harvester centre, x (south-east of the barn, as in the ranch scene).
    x: 16,
    // Harvester centre, z.
    z: 12,
    // Body width along x.
    width: 4,
    // Body depth along z.
    depth: 4,
    // Body height (about twice a unicorn's height, GDD 7).
    height: 5,
    // Conveyor start, x; it runs east into the mouth on the west face.
    conveyorX: 6.5,
    // Conveyor height at the start.
    conveyorY0: 0.4,
    // Conveyor height at the mouth (raised conveyor, approved scene).
    conveyorY1: 0.7,
    // Conveyor belt width.
    conveyorWidth: 1.4,
    // Ride speed on a clean floor, units per second.
    rideSpeed: 1.7,
    // The pop tap is taken with the action input within this distance of the harvester centre
    // (12.5 covers both starting pen gates, so a player who just sent a unicorn can tap).
    reach: 12.5,
    // Seconds for the marker to sweep the pop-tap bar once.
    sweep: 1.2,
    // Sweet zone start on the bar, 0 to 1.
    zoneFrom: 0.6,
    // Sweet zone end on the bar, 0 to 1 (0.2 of 1.2 s = 0.24 s window).
    zoneTo: 0.8,
    // Yield multiplier for a pop tap inside the sweet zone.
    hitMult: 1.5,
    // Seconds from the tap (or the end of the sweep) to the burst.
    popDelay: 0.35,
  }),

  intake: Object.freeze({
    // Catches that do not fit the pens wait here and pop only when sent (owner grill 2026-12-07 22:00).
    // How many can wait at once (3a.1 assumption: 2, one panel like a pen); more stay in the cart.
    slots: 2,
    // Waiting spot centre, x (west of the conveyor start).
    x: 4.6,
    // Waiting spot centre, z.
    z: 12,
    // The intake panel opens within this distance of the waiting spot.
    radius: 2.2,
  }),

  feed: Object.freeze({
    // Feature switch: feed bin, hungry pens and posts, escapes (batch 3b.1).
    enabled: true,
    // Play seconds a fed pen or post stays fed while it holds a unicorn (3b.1 assumption; clock stops while the game is closed).
    full: 240,
    // Seconds hungry (hungry icon) before the gate starts to rattle.
    warnAfter: 60,
    // Seconds of rattling (the escape tell, far over the 0.4 s floor) before one unicorn escapes.
    rattle: 20,
    // Version 12 saves only: the most the old free bin held; its portions become Cotton Candy Grass on load (4c.1 removed the refill).
    binMax: 4,
    // A pen or post takes a portion only once its food is at or below this share (top-up from half; 3b.1 assumption).
    topUp: 0.5,
    // Portions the player can carry; one portion feeds one pen or one post.
    carry: 2,
    // Feed bin position, x (beside the barn door).
    binX: -3.5,
    // Feed bin position, z.
    binZ: 5.8,
    // The action takes feed within this distance of the bin.
    binRadius: 1.8,
    // Bin box size: width, full height.
    binSize: 1.1,
    // Hungry marker: box size and height above the pen or post.
    markSize: 0.55,
    markY: 2.4,
    // Escape runs from the pen; a player farther than this sees it appear this far away toward the pen instead.
    escapeNear: 56,
    // Rattle shake: offset in units and shakes per second.
    shake: 0.09,
    shakeHz: 11,
  }),

  shop: Object.freeze({
    // Feature switch: the upgrade counter (batch 3b.2).
    enabled: true,
    // Counter position, x (beside the barn door, across from the feed bin).
    x: 3.5,
    // Counter position, z.
    z: 5.8,
    // The counter panel opens within this distance.
    radius: 1.8,
    // Counter box size: width, height, depth; the cocolito box stands behind it.
    size: Object.freeze([1.8, 1.0, 0.9]),
    // Prices, tuned in 3b.3 by econ bot runs (tools/econ-run.cjs; 3b.2 had 8, 12 +4, 20). Resource kind: 0 Fuel, 1 Steaks, 2 Shrapnel.
    // Targets: waders right after the first bog-edge trip; sixth pen late in batch 3 (bot: about 33 min).
    // Waders: gear, Horn-Shrapnel line (GDD 8).
    wadersKind: 2,
    wadersPrice: 20,
    // One more pen: Sparkle-Steaks (GDD 14 item 7); price rises per pen past the starting 4.
    penKind: 1,
    penPrice: 200,
    penStep: 50,
    // Conveyor capacity (Fuel line, owner grill 2026-12-07 22:00): riders on the belt at once after the upgrade.
    beltKind: 0,
    beltPrice: 90,
    beltMax: 2,
    // One more plot (4c.2, GDD 14 item 7: Sparkle-Steaks); price rises per plot past the starting 4. Placeholders, tuned in 4c.3.
    plotKind: 1,
    plotPrice: 80,
    plotStep: 30,
    // Seconds the Company notice card stays up after a purchase.
    noticeTime: 4,
    // Sonic earmuffs (5a.2, GDD 14 item 153): the gear row's next item once the waders are owned, Horn-Shrapnel line. Placeholder, untuned.
    earmuffsKind: 2,
    earmuffsPrice: 45,
    // Insulated suit (5b.1, GDD 14 item 191): the gear row's next item after the earmuffs, Horn-Shrapnel line. Placeholder, untuned.
    suitKind: 2,
    suitPrice: 80,
    // Elder harness (5c.1, GDD 14 item 228): the gear row's next item after the suit, Horn-Shrapnel line. Placeholder, untuned.
    harnessKind: 2,
    harnessPrice: 120,
  }),

  volcano: Object.freeze({
    // Feature switch: Cake Volcano ring and its heat (batch 5b.1, GDD 14 items 189 to 210). Off: the world edge stays at 480, no fifth post, no suit.
    enabled: VOLCANO_ON,
    // Play seconds for an unsuited player's heat to fill in the ring (GDD 14 item 190).
    heatTime: 10,
    // Heat drains this many times faster out of the ring.
    coolMul: 2,
    // From this share the heat bar flashes (the tell: 3 s before full at the fill rate).
    warnAt: 0.7,
    // Heat left after a heat knockdown.
    afterKnock: 0.5,
    // Heat bar steps written to the page (writes only on a change of step).
    barSteps: 50,
  }),

  elder: Object.freeze({
    // Feature switch: the Elder Mega-Unicorn in the volcano (batch 5b.2, GDD 14 items 195 to 203). Off: the ring keeps its heat and has no Elder.
    enabled: VOLCANO_ON && true,
    // It appears this many metres from the player, along the ring, when the player enters the volcano (GDD 14 item 195).
    appearMin: 40,
    appearMax: 50,
    // Size against a unicorn box (placeholder look until the Elder designs, GDD 13).
    scale: 3,
    // Walking speed, metres per second (GDD 14 item 196).
    walk: 1.4,
    // It sees the player within this distance: turns toward them and starts the blast clock.
    seeRange: 35,
    // It closes on a seen player to this distance and never walks nearer.
    keepAway: 14,
    // Circle the player and unicorns collide with, metres.
    radius: 2.4,
    // Stays this far inside the volcano's inner and outer edges.
    bandClear: 4,
    // Seconds between new wander headings (shortest, longest).
    wanderMin: 3,
    wanderMax: 6,
    // Turn rate, radians per second.
    turnRate: 1.6,
    // Play seconds after it first sees the player before the first blast tell starts (GDD 14 item 198: no sooner than 3 s).
    firstBlast: 3,
    // Play seconds between blasts while the player is in sight range (shortest, longest), from one blast to the next tell.
    gapMin: 6,
    gapMax: 9,
    // Blast tell: a red ring of the true hit area at the locked spot and the Elder squats and shakes (owner rule: at least 0.4 s; GDD 14 item 198: 1.0 s).
    tell: 1.0,
    // Blast hit radius at the locked spot, metres.
    blastRadius: 3,
    // Squat (height share) and shake (metres) of the Elder during the tell.
    squat: 0.75,
    shake: 0.12,
    // Crater radius left by a blast (inside the blast ring), metres; the player and wild unicorns cannot walk in.
    craterRadius: 2.5,
    // Craters at once (fixed pool, the oldest reused).
    craters: 12,
    // A crater's edge stays at least this far from a post or a wild patch centre (so neither is ever blocked), metres.
    craterClear: 4,
    // Off-screen edge ping for the Elder within this distance of the player (HUD, wordless).
    pingRange: 60,
  }),

  harness: Object.freeze({
    // Feature switch: the Elder harness, the big blast and the rodeo (batch 5c.1, GDD 14 items 227 to 232; owner "fo" read as go, 2026-12-09 16:16). Off: every blast is a normal one, no harness on the gear row.
    enabled: VOLCANO_ON && true,
    // The big blast: the bigFirst-th blast of a visit the Elder starts by itself, then every bigEvery-th after it (test blasts do not count).
    bigFirst: 4,
    bigEvery: 3,
    // Big blast tell, seconds (owner rule: at least 0.4 s; GDD 14 item 229: 1.5 s).
    bigTell: 1.5,
    // Big blast hit radius, metres.
    bigRadius: 5,
    // Big blast crater radius, metres.
    bigCrater: 4,
    // Seconds the Elder sits dazed after a big blast (no moving, no blasts): the window to clip the harness on.
    daze: 5,
    // The harness clips on within this distance of the Elder's body edge, metres (the yellow ring around it shows the reach).
    reach: 3,
    // Buck tell: the Elder leans and a mark shows the side it will shove to (owner rule: at least 0.4 s; GDD 14 item 231: 0.6 s).
    buckTell: 0.6,
    // Shove: seconds the move stick is read against the shove.
    shove: 0.3,
    // Seconds between the end of one shove and the next tell (shortest, longest); also the wait before the first tell.
    gapMin: 1.2,
    gapMax: 2.0,
    // Share of the shove the stick must be held against it to counter it.
    counterHold: 0.5,
    // Stick push against the shove (0 to 1) that counts as holding against it.
    counterPush: 0.5,
    // Balance pips at the start of a ride; a missed buck costs one, the last one throws the rider off.
    balance: 3,
    // Countered bucks that tame the Elder.
    tame: 8,
    // Elder lean during a buck tell, radians.
    lean: 0.25,
    // How far up the Elder's side the rider sits, and how far towards its head, metres.
    saddle: 2.6,
    saddleAhead: -0.25,
    // Facing us its head hides its back: the rider sits behind the head, this far up.
    saddleFront: 3.6,
    // Rider slide on a missed buck, metres, and how long it shows, seconds.
    slide: 0.8,
    slideTime: 0.4,
    // The side mark: a ring this far from the Elder's centre on the shove side, this radius, metres.
    markOff: 3.4,
    markRadius: 0.8,
    // 5c.2 (GDD 14 items 233 to 236; owner "go" 2026-12-09 17:30). Leading: the gap kept between the Elder's body and the player's, metres.
    leadGap: 2,
    // The led Elder's top speed, m/s (just over the player's walk, so it keeps up; the player cannot run while leading).
    leadSpeed: 4.6,
    // The Elder spot beside the harvester, x and z (north of the conveyor, inside the yard).
    spotX: 10,
    spotZ: 15.2,
    // Walking speed from the yard edge to the spot, m/s.
    spotSpeed: 3,
    // Jackpot: the pop pays this many times the yield of a big unicorn of colour index jackpotColor (gold, rarity step 11; placeholders).
    jackpotMult: 2,
    jackpotColor: 11,
    // Colour index the Elder rides the conveyor in (bone-white) and its rider scale (placeholder until the Elder designs).
    riderColor: 9,
    riderScale: 2,
  }),

  ending: Object.freeze({
    // Feature switch: the Elder ending, credits on the first Elder harvest ever (batch 5c.2, GDD 9 and 14 item 237). Off: the jackpot pays, no credits.
    enabled: true,
    // Seconds of play after the jackpot burst before the credits fade in (so the burst reads).
    delay: 2,
    // Seconds the credits show before they can be closed.
    skipAfter: 3,
  }),

  book: Object.freeze({
    // Feature switch: the trait book (batch 5d, GDD 9 and 14 items 261 to 273). Off: no prop, no tracking.
    enabled: true,
    // Book prop position, x (west of the bounty board; a lectern box until the art pass).
    x: -11.5,
    // Book prop position, z.
    z: 5.8,
    // The book panel opens within this distance.
    radius: 1.8,
    // Prop box size: width, height, depth.
    size: Object.freeze([1.0, 1.1, 0.8]),
    // Play seconds the new-entry mark shows beside the pip row.
    tellTime: 3,
    // Play seconds a medal's Company notice card shows.
    noticeTime: 4,
    // Traits a kept unicorn needs for the Triple medal (wild ones carry at most 2: breeding only).
    tripleTraits: 3,
  }),

  guide: Object.freeze({
    // Feature switch: the guided first trip with the old poacher (batch 5e.1, GDD 9 and 14 items 280 on) and his unlock lines (5e.2). Off: no prompts or lines.
    enabled: true,
    // Metres from the barn centre that count as out past the fence (the first step).
    leaveDist: 30,
    // Play seconds a prompt card shows when its step starts.
    showTime: 6,
    // Play seconds without progress before the same prompt shows again.
    remindEvery: 45,
    // The old poacher teaches the Elder ride until one is tamed, from this many metres off (owner 2026-12-10).
    elderNear: 26,
    // Times the old poacher says the player is out of nets, at most (the missed-net line is said once).
    netSays: 3,
    // One-time lessons (tips.js): seconds between looks, seconds of quiet after one, and how near (metres) a unicorn is for one about it.
    tipLook: 0.25,
    tipGap: 10,
    tipNear: 14,
  }),

  race: Object.freeze({
    // Feature switch: the racecourse (batch 6a.1, GDD 13 Racecourse; GDD 14 items 301 on). Off: no course, no counter row.
    enabled: true,
    // Course centre, x and z (Frosting Meadows south-west of the yard; clear of every wild crop patch).
    x: -40,
    z: 70,
    // Length of each straight, radius of the bends to the centre line, and width between the rails, metres (one lap 249.7 m).
    straight: 62,
    radius: 20,
    width: 10,
    // Height of the running surface above the ground (no z-fighting), metres between rail posts.
    y: 0.025,
    railGap: 5,
    // Start gate: where the panel opens (north of the start line), and within what distance.
    gateX: -40,
    gateZ: 42,
    gateRadius: 2,
    // Props keep this far clear of the rails.
    clear: 2,
    // Price at the counter once the bog is open (resource kind 1, Sparkle-Steaks; owner 2026-12-07). Placeholder, untuned.
    priceKind: 1,
    price: 300,
    // Racers in a race (the player and the rivals) and laps (owner: two laps, 45 to 60 s).
    field: 5,
    laps: 2,
    // Seconds of countdown (three lamps), of the result board, and the wait after the last rival before the player is placed last.
    count: 3,
    resultTime: 4,
    lateLimit: 15,
    // Top speed of a plain racer, speeding up, slowing down, metres and seconds.
    speed: 9,
    accel: 6,
    brake: 8,
    // Turning, radians a second; share of speed lost in the hardest turn; speed lost a second along a rail.
    turn: 2.8,
    turnDrag: 0.35,
    railDrag: 0.6,
    // Heat trait: top speed times this. Rivals share this much of it when any of the player's racers has Heat (they scale to the best racer).
    heatMult: 1.06,
    heatShare: 0.5,
    // Puff trait: bump weight (a plain racer weighs 1).
    puffWeight: 1.25,
    // Racer body radius; share of speed an even bump costs; seconds before the same racer can be slowed by a bump again; hop height.
    body: 0.9,
    bumpLoss: 0.15,
    bumpEvery: 0.6,
    bumpHop: 0.5,
    // Sideways knock an even bump gives the pair, metres a second, and how fast it fades, per second.
    bumpKick: 5,
    kickFade: 4,
    // Metres between racers on the grid.
    gridGap: 1.9,
    // Rivals: top speed as a share of the plain speed, and the lane each keeps (metres from the centre line, inside negative).
    rivalSpeed: Object.freeze([0.955, 0.97, 0.985, 1]),
    rivalLane: Object.freeze([-3, -2, -1, 0]),
    // How much a rival's speed share and lane vary from race to race, either way.
    rivalForm: 0.015,
    // A rival more than easeGap metres ahead of the player goes at easeSpeed of its speed (1: never eases off).
    easeGap: 3,
    easeSpeed: 0.75,
    laneForm: 0.6,
    // Rivals and the bot aim this far ahead along the lane; a rival looks this far ahead for someone to pass.
    lookAhead: 7,
    passAhead: 3.5,
    // Each place pays this share of the Fuel and Horn-Shrapnel a harvest of the same unicorn would (rounded up), first to last (balance 2026-12-11, GDD 14 item 379); a place with none pays this much Fuel.
    placeShare: Object.freeze([1, 0.5, 0.25, 0, 0]),
    fee: 1,
    // Races a unicorn can run before it is worn out (at most 7: three bits of the gene).
    wearMax: 3,
    // Bucks (batch 6a.2, GDD 14 items 319 on; the clock is buck.js): the tell (owner rule: at least 0.4 s), the shove, seconds between bucks, and the share of the shove the stick must push this hard against it.
    buck: Object.freeze({ enabled: true, buckTell: 0.6, shove: 0.35, gapMin: 5, gapMax: 8, counterHold: 0.4, counterPush: 0.5 }),
    // Hush trait: this many times longer between bucks.
    hushGap: 2,
    // A missed buck: share of speed lost, sideways knock in metres a second. Chance a rival counters one of its own.
    buckLoss: 0.6,
    buckKick: 9,
    // Steering against a shove turns the racer at this share of its turn rate; a countered buck adds this much boost charge (0 to 1).
    braceTurn: 0.15,
    counterCharge: 0.2,
    rivalCounter: 0.6,
    // The tell: the racer leans (radians) and an orange ring of this radius shows this far out on the side it will shove to.
    lean: 0.35,
    markOff: 2.4,
    markRadius: 0.6,
    // Fart boost (batch 6a.2): on or off, seconds to charge, seconds it lasts, top speed and speeding up times these, and the top speed with Fizz. No racer ever passes capMult times the plain speed.
    boost: true,
    boostCharge: 8,
    boostTime: 1.5,
    boostMult: 1.22,
    boostFizz: 1.32,
    boostAccel: 2.5,
    capMult: 1.4,
    // The player's boost gasses a rival this close behind: share of speed it loses. A charged rival boosts within this many seconds.
    gasReach: 4,
    gasLoss: 0.25,
    rivalWait: 4,
    // Rider height on a racer and size of the rival riders.
    seat: 1.05,
    riderScale: 0.8,
    // Camera: view this much larger during a race, seconds to ease there, and the most metres shown to each side (loaded land).
    viewScale: 1.5,
    viewEase: 0.6,
    viewHalfMax: 47,
  }),

  meet: Object.freeze({
    // Feature switch: race meets and betting (batch 6b, GDD 14 items 332 on). Off: the ride race can start at the gate at any time, no tote board.
    enabled: true,
    // Play seconds between a meet's end and the next call, and from the call to the first bets (owner 2026-12-07: a meet every 10 minutes, pinged 60 s ahead; a whole meet takes about 3).
    idle: 360,
    call: 60,
    // Bet races in a meet, seconds bets stay open before each, seconds its result shows, and seconds the ride race can still be started after them.
    heats: 2,
    bet: 30,
    result: 6,
    ride: 60,
    // Laps in a bet race.
    laps: 1,
    // Form, favourite first: top speed as a share of the plain speed and how much it varies either way; the measured chance to win (simBets, 10,000 races, balance 2026-12-11); what 1 staked pays. Chance times pay is about 0.9 (owner: a house edge, so betting is a sink).
    speeds: Object.freeze([1.025, 0.979, 0.9605, 0.941, 0.9245]),
    form: 0.02,
    chance: Object.freeze([0.455, 0.221, 0.147, 0.107, 0.07]),
    odds: Object.freeze([2, 4, 6, 8, 13]),
    // Stakes, in Rainbow Fuel or Horn-Shrapnel.
    stakes: Object.freeze([5, 20, 50]),
    // Tote board: where the panel opens, and within what distance.
    toteX: -34,
    toteZ: 42,
    toteRadius: 1.8,
  }),

  office: Object.freeze({
    // Feature switch: the race office, the building at the racecourse gate (batch R1, owner 2026-12-10, GDD 14 items 356 on). Off: the gate and the tote board open their own panels, and winnings bank at once.
    enabled: true,
    // Centre of the building, x and z, and its solid footprint, metres. Its panel opens at race.gateX, gateZ, in front of it.
    x: -40,
    z: 39.4,
    width: 6.1,
    depth: 2.4,
    // Props keep this far clear of it (the lamps and the tote board beside it included).
    clear: 4.5,
    // Where the start lamps stand, beside it.
    lampsX: -45.6,
    // Seconds the clerk talks about a payout.
    paidTime: 4,
  }),

  sonic: Object.freeze({
    // Feature switch: sonic farts in Rock-Candy Caverns (batch 5a.2, GDD 14 items 155 and 177 to 188). Off: cavern unicorns use gas jets.
    enabled: CAVERNS_ON,
    // Chance a cavern unicorn fires a pulse when it bolts (5a.2 assumption).
    boltChance: 0.5,
    // Tell before every pulse: the unicorn shakes and a ring closes in on it (GDD 14 item 155: 0.5 s; owner rule: at least 0.4 s).
    tell: 0.5,
    // Pulse speed, metres per second, and the farthest it runs, metres (walls bounce it, the path still counts).
    speed: 14,
    range: 40,
    // A pulse hits the player within this distance of its centre.
    hit: 0.8,
    // Pulse body radius against crystal walls (it bounces off them).
    body: 0.2,
    // Pulses at once (fixed pool, oldest never reused: a pulse past the pool is not fired).
    pool: 8,
    // Longest move between wall tests, metres (no tunnelling through a 1.2 m wall).
    substep: 0.4,
    // Drawn ring: radius while flying (the hit area), and the tell ring's start and end radius.
    ringFly: 0.8,
    ringTellFrom: 1.6,
    ringTellTo: 0.5,
    // Shake of a unicorn during its tell, metres.
    shake: 0.08,
  }),

  bounty: Object.freeze({
    // Feature switch: the bounty board (batch 3b.3).
    enabled: true,
    // Board position, x (west of the feed bin, beside the barn's south side).
    x: -7.5,
    // Board position, z.
    z: 5.8,
    // The board panel opens within this distance.
    radius: 1.8,
    // Board box size: width, height, depth.
    size: Object.freeze([1.6, 2.0, 0.3]),
    // Bounties open at once (one panel row each).
    slots: 3,
    // Play seconds an open bounty stays up (3b.3 assumption).
    life: 480,
    // Seconds before it closes that its swatch starts to blink (the tell).
    warn: 60,
    // Play seconds an empty row waits before a new bounty opens in it.
    refill: 90,
    // Chance a new bounty pays Rainbow Fuel; otherwise Horn-Shrapnel (never steaks, ADR 0004).
    fuelShare: 0.5,
    // How often each colour is asked for, commonest first (only meadow and bog colours; tuned in 3b.3).
    weights: Object.freeze([4, 8, 10, 10, 9, 8, 6, 3, 0, 2, 0, 0]),
    // Fuel pay: base plus this per rarity step (placeholder, tuned in 3b.3).
    fuelBase: 6,
    fuelPerStep: 5,
    // Shrapnel pay: base plus this per rarity step.
    shrapBase: 3,
    shrapPerStep: 2,
    // Pay multiplier for a big type.
    bigMult: 2,
    // Seconds the Company notice card stays up after a hand-in.
    noticeTime: 3,
  }),

  breed: Object.freeze({
    // Feature switch: breeding, traits and foals (batch 3c).
    enabled: true,
    // Play seconds a fed breed pen of two needs per foal (3c assumption, GDD 14 item 36).
    time: 300,
    // Fade odds per bred generation (GDD 14 item 41).
    fadePerGen: 0.08,
    // Cap on the fade odds.
    fadeCap: 0.6,
    // Chance each parent passes on each of its traits.
    inherit: 0.5,
    // Most traits one unicorn carries (GDD 6).
    maxTraits: 3,
    // First colour index that can fade a rarity step in a foal (pink and rarer).
    colorFadeFrom: 7,
    // Wild unicorns: weights for 0, 1 and 2 traits.
    wildCount: Object.freeze([55, 33, 12]),
    // Wild trait weights in Frosting Meadows, in bit order Fizz, Heat, Spike, Swirl, Puff, Hush, Glow (no Glow).
    traitWeightsMeadow: Object.freeze([1, 1, 1, 1, 1, 1, 0]),
    // Wild trait weights in Syrup Bog (Glow is rare and bog-only in the prototype).
    traitWeightsBog: Object.freeze([1, 1, 1, 1, 1, 1, 0.15]),
    // Wild trait weights in Cake Volcano (5b.1, GDD 14 item 192): Glow at twice its bog weight.
    traitWeightsVolcano: Object.freeze([1, 1, 1, 1, 1, 1, 0.3]),
    // Heat: speed multiplier (inside the 1.4x rarity cap).
    heatSpeed: 1.1,
    // Hush: tie struggle drain multiplier.
    hushDrain: 0.85,
    // Fizz: multiplier on the gaps before gas jets in the tie (smaller: sooner).
    fizzJet: 0.8,
    // Fizz: extra Rainbow Fuel at harvest.
    fizzFuel: 1,
    // Puff: extra Sparkle-Steaks at harvest.
    puffSteaks: 2,
    // Spike: extra Horn-Shrapnel at harvest.
    spikeShrap: 1,
    // Swirl: multiplier on the trail mark gap (smaller: a denser trail).
    swirlGap: 0.6,
    // Glow: harvest yield multiplier, rounded up.
    glowMult: 1.25,
    // Size of a foal its pen holds (no free slot), as a unicorn scale.
    heldScale: 0.55,
  }),

  sustain: Object.freeze({
    // Feature switch: tap and trim pens (batch 4a). Off: also set pens.modesOpen back to breed only.
    enabled: true,
    // Play seconds per drip of Rainbow Fuel, per fed unicorn in a tap pen (4a assumption, GDD 14 item 46).
    tapTime: 60,
    // Most Rainbow Fuel a tap pen's tank holds; a full tank stops the pen.
    tapCap: 20,
    // Play seconds for a horn to regrow, per fed unicorn in a trim pen (GDD 14 item 47).
    trimTime: 90,
    // Version 11 saves only: the most a 4a trim bin held; a saved bin is banked as Horn-Shrapnel on load (4b.1 removed the bin).
    oldBinCap: 6,
    // Trim tap (4b.1, owner grill 2026-12-08): seconds for the marker to sweep the bar once (same as the pop tap).
    sweep: 1.2,
    // Trim tap sweet zone start on the bar, 0 to 1 (same as the pop tap).
    zoneFrom: 0.6,
    // Trim tap sweet zone end on the bar, 0 to 1 (same as the pop tap).
    zoneTo: 0.8,
    // Horn-Shrapnel multiplier for a trim tap inside the sweet zone (a miss pays the plain amount).
    hitMult: 1.5,
    // Seconds a trimmed unicorn's box hops (placeholder gag until the art pass).
    hopTime: 0.35,
    // Height of the hop in units.
    hopHeight: 0.6,
    // Horn chips in the fixed pool (one flies per trim; the oldest is reused when all fly).
    chips: 4,
    // Seconds a horn chip flies before it is hidden.
    chipTime: 0.7,
    // Horn chip speed forward along the unicorn's heading, and upward, in units per second.
    chipSpeed: 4,
    chipUp: 5,
    // Gravity on a flying horn chip, units per second squared.
    chipGravity: 14,
    // Colour of a grown horn and of a flying chip (gold).
    hornColor: '#e8b83a',
    // One more per drip or horn for every this many rarity steps past red (red to green 1, blue to pink 2, rarer 3).
    perSteps: 4,
    // Fizz: extra Rainbow Fuel per drip.
    fizzTap: 1,
    // Spike: extra Horn-Shrapnel per horn.
    spikeTrim: 1,
    // Multiplier for a big type.
    bigMult: 2,
  }),

  mud: Object.freeze({
    // Feature switch: toffee mud pools in the bog (batch 3b.2).
    enabled: true,
    // Speed share in toffee mud without waders (a crawl) and with them (3b.2 assumption).
    slow: 0.25,
    wadersSlow: 0.75,
    // Pools as x, z, radius in units, all in Syrup Bog (160 to 320 from the barn), clear of the posts.
    list: Object.freeze([0, 200, 10, 140, 150, 8, 200, -60, 12, -180, 90, 9, -120, -200, 11, 60, -260, 8, 250, 140, 10, -260, -60, 12, 100, 280, 9, -60, 250, 8]),
    // Height above the ground (no z-fighting) and circle segments.
    y: 0.03,
    segments: 20,
  }),

  yard: Object.freeze({
    // Margin around the barn, pens (all that can be bought), intake, harvester and spill area that makes the yard, units.
    margin: 2,
  }),

  yield: Object.freeze({
    // Rainbow Fuel per harvest: base plus this per rarity step (3a assumption).
    fuelBase: 2,
    // Rainbow Fuel per rarity step.
    fuelPerStep: 1,
    // Sparkle-Steaks per harvest: base (steaks come only from a harvest, ADR 0004).
    steakBase: 4,
    // Sparkle-Steaks per rarity step.
    steakPerStep: 2,
    // Horn-Shrapnel per harvest: base plus one per two rarity steps, rounded up.
    shrapBase: 1,
    // Past this rarity step every step pays this much more Fuel, Steaks and Shrapnel: a trip to the deep rings is long (balance 2026-12-11, GDD 14 item 379).
    rareFrom: 3,
    rareMore: Object.freeze([2, 3, 1]),
    // Multiplier on every yield for a big type.
    bigMult: 2,
  }),

  debris: Object.freeze({
    // Debris pieces that can exist at once (fixed pool, built at load).
    pool: 30,
    // Pieces per pop: base.
    base: 6,
    // Extra pieces per rarity step.
    perStep: 1,
    // Extra pieces for a big type.
    bigExtra: 4,
    // Spill area east of the chute: x from.
    spillX0: 19.5,
    // Spill area: x to.
    spillX1: 24,
    // Spill area: z from.
    spillZ0: 8.5,
    // Spill area: z to.
    spillZ1: 15.5,
    // Seconds a piece flies from the chute to the floor.
    flight: 0.5,
    // Highest point of the flight arc.
    arc: 2.5,
    // Pieces within this distance of the player are pulled in (magnet, GDD 7).
    magnet: 2.5,
    // Pull speed, units per second.
    pullSpeed: 9,
    // A pulled piece is collected within this distance.
    collect: 0.7,
    // Conveyor speed lost per piece on the floor.
    slowPerPiece: 0.06,
    // Slowest the conveyor gets, as a share of the clean speed.
    minSpeed: 0.3,
    // Piece box size.
    size: 0.4,
  }),

  minimap: Object.freeze({
    // Feature switch: minimap of the ranch, the player, clamps and nets (owner request 2026-12-07).
    enabled: true,
    // World radius shown on the map, units (player at the centre, north up like the camera).
    range: 60,
    // Map diameter on touch screens, CSS px.
    sizePhone: 88,
    // Map diameter with a mouse, CSS px.
    sizeDesk: 120,
    // Fewest seconds between redraws; it redraws only when something moved or changed.
    every: 0.1,
    // Player movement that counts as a change, units.
    moveEps: 0.3,
    // Clamp and net marker size, CSS px.
    marker: 7,
    // Ranch marker at the map edge when the barn is out of range, CSS px.
    edgeMarker: 10,
  }),

  pips: Object.freeze({
    // Knockdown pips per trip (GDD 5); the last knockdown is a faint.
    count: 3,
    // Seconds the faint card shows while the player wakes in the barn.
    faintCard: 1.5,
  }),

  posts: Object.freeze({
    // Feature switch: pickup posts (GDD 5; unlock at the upgrade counter waits for batch 4).
    enabled: true,
    // Post positions as x, z pairs: one in Frosting Meadows, two in Syrup Bog, and with the caverns on one in Rock-Candy Caverns (5a.1, GDD 14 item 158).
    list: Object.freeze(VOLCANO_ON ? [0, -100, 210, 60, -170, -180, 0, 400, -390, -390] : CAVERNS_ON ? [0, -100, 210, 60, -170, -180, 0, 400] : [0, -100, 210, 60, -170, -180]),
    // Distance from a post at which nets and pips refill.
    radius: 3,
    // Post body radius for collision; props keep clear of it.
    body: 0.6,
    // Props are not placed within this distance of a post.
    clear: 5,
    // Caught unicorns a post holds (owner grill 2026-12-07 22:00); dropped off and fetched with the cart.
    hold: 2,
    // Where held unicorns stand, offset from the post along x (one each side).
    holdDX: 1.2,
    // Held unicorns' offset along z.
    holdDZ: 0.6,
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
    // H1 (clean HUD): the rarest one only.
    max: 1,
    // Ping inset from the screen edge, CSS px.
    inset: 30,
    // The top right corner kept clear for the pause button and the minimap, CSS px.
    cornerW: 140,
    cornerH: 200,
    // And the bottom right corner, for the buttons.
    buttonsH: 160,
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
    // Beyond the world edge (the bog while the caverns are off, the caverns while on).
    edge: '#4a3448',
    // Rock-Candy Caverns ground (pale violet crystal, placeholder; 5a.1).
    caverns: '#cbbde6',
    // Lighter crystal facets in the caverns ground.
    cavernFacet: '#e2d9f3',
    // Crystal chamber walls (rock candy, placeholder box).
    chamberWall: '#9f86d6',
    // Crystal chamber roofs (hidden while the player stands inside, the cutaway).
    chamberRoof: '#6f5c9c',
    // Cake Volcano ground (chocolate cake) and its caramel streaks (placeholders, 5b.1).
    volcano: '#5a3424',
    volcanoStreak: '#c9852e',
    // Elder Mega-Unicorn body (bone-white) and horn (gold), its blast tell ring and a crater (placeholders, 5b.2).
    elder: '#efe6d4',
    elderHorn: '#e8b923',
    elderTell: '#ff3b3b',
    crater: '#24120a',
    // Elder dazed: the harness reach ring (5c.1); the buck side mark; a tamed Elder's tint (multiplies its colours). Placeholders.
    elderDaze: '#ffd84a',
    elderBuck: '#ff8a2a',
    elderTame: '#ffc2e2',
    // Sonic pulse ring and its tell ring (5a.2).
    sonic: '#7fe8ff',
    sonicTell: '#ffffff',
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
    // Brass cork on a corked unicorn's back (Toot Tap, 4b).
    cork: '#c9973a',
    // Net in flight, landed and wrapped around a unicorn.
    net: '#ffffff',
    // Haul cart.
    cart: '#8a5a2b',
    // Candy-cane clamp, set and holding.
    clamp: '#e8475f',
    // Candy-cane clamp, sprung and empty.
    clampSprung: '#a8838f',
    // Bait portion and thrown bits (no-colour starting stack).
    bait: '#f6e7b0',
    // Gas tell and cloud per effect: launch, smear, reverse.
    gas: Object.freeze(['#ff7a2f', '#7a5230', '#9a5fd6']),
    // Pickup post cap.
    post: '#46a8e0',
    // Pickup post ground pad (shows the refill radius).
    postPad: '#a9d8f2',
    // Pen fence posts (candy-cane white).
    fence: '#fff4fa',
    // Pen fence rails (candy-cane red).
    fenceRail: '#e8475f',
    // Harvester body (carnival pink).
    harvester: '#f59ac4',
    // Harvester stripes and the face.
    harvesterStripe: '#fff4fa',
    // Harvester glass dome (opaque placeholder; no big transparent surfaces, rule 40).
    dome: '#a9d8f2',
    // Harvester mouth (tunnel-of-fun opening).
    mouth: '#3a1f2e',
    // Conveyor belt and legs.
    conveyor: '#6b4a2b',
    // Debris chute and rails.
    chute: '#e8b83a',
    // Minimap disc.
    mapBg: 'rgba(42, 29, 41, 0.78)',
    // Minimap rim, north tick and loose-net rings.
    mapInk: '#fff4fa',
    // Minimap ranch shapes (barn, pens, harvester) and the edge marker pointing home.
    mapRanch: '#f4dd4a',
    // Minimap player arrow.
    mapPlayer: '#4fa3d9',
    // Minimap clamps (clamp red).
    mapClamp: '#e8475f',
    // Minimap: pickup post marker and its held-count dots.
    mapPost: '#c9a46a',
    // Debris pieces by the resource they carry (match the HUD icons): Rainbow Fuel, Sparkle-Steaks, Horn-Shrapnel.
    debrisPay: Object.freeze(['#46a8e0', '#f59ac4', '#c9ced6']),
    // The counter and the cocolito box (3b.2).
    counter: '#d8b07a',
    cocolito: '#5a3424',
    // Candy kettle box (4d placeholder until the art pass).
    kettle: '#b07cc6',
    // Goblin shed box (4e placeholder until the art pass).
    shed: '#8a6a4a',
    // Machine workshop box (4g.1 placeholder until the art pass).
    workshop: '#7d8a99',
    // Troll den box and the troll box (4g.2 placeholders until the art pass).
    den: '#6e5d4b',
    troll: '#9a8f6a',
    // Minimap troll dot while it is out of the yard (4g.2).
    mapTroll: '#a0642d',
    // Orc hut box, the orc box and its minimap dot out of the yard (4g.3 placeholders).
    hut: '#5d6b4a',
    orc: '#6f9a3e',
    mapOrc: '#7fd14a',
    // The bounty board box (3b.3).
    board: '#b98a52',
    // Racecourse (6a.1 placeholders): running surface, start line and white posts, red posts, gate post, rival riders, minimap mark.
    raceTrack: '#dfb67d',
    raceLine: '#fff6ee',
    raceRail: '#e8394f',
    raceGate: '#5a3f9a',
    rivalRider: '#6d6470',
    mapCourse: '#ffd23f',
    // Race buck mark and boost puff (6a.2 placeholders).
    raceBuck: '#ff9d2e',
    racePuff: '#9be37a',
    // The trait book lectern box (5d placeholder).
    book: '#7a4a2e',
    // Feed bin, hungry marker and rattling marker (3b.1).
    feedBin: '#a7d36b',
    // Plot soil (4c.1).
    soil: '#7a4b35',
    hungry: '#ffd23f',
    rattle: '#e8475f',
    // Minimap tangled unicorn in a net (go tie it).
    mapTangled: '#6cc24a',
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

  crops: Object.freeze({
    // Feature switch: candy crops, plots and wild patches (batch 4c.1). Off: the feed bin needs grass from a save only.
    enabled: true,
    // Kind per crop (GDD 7 crop list, index = crop id): 0 Cotton Candy Grass (pen feed), 1 sweet (bait colour), 2 spice (bait trait), 3 other (not bait).
    kind: Object.freeze([0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3]),
    // Ring each crop grows wild in: 0 Frosting Meadows, 1 Syrup Bog, 2 Rock-Candy Caverns, 3 Cake Volcano (only 0 and 1 exist in the prototype; 4c.1 assumption for spices and non-bait crops).
    ring: Object.freeze([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 0, 0, 1, 0, 0, 1, 3, 0, 0, 1, 1, 1, 0, 1, 0]),
    // Colour per crop: sweets take their rarity colour; spices and the rest a colour of their own.
    color: Object.freeze(['#f9c6e0', '#e8475f', '#f7a531', '#f4dd4a', '#6cc24a', '#46a8e0', '#4b4fc4', '#9a5fd6', '#f59ac4', '#efe6d2', '#26222b', '#c9ced6', '#e8b83a',
      '#7fe0d0', '#e8603a', '#8c6b4a', '#b98be0', '#f2c48a', '#8aa6b8', '#ffd84a',
      '#ff8fc8', '#d9b48a', '#9fe3ff', '#ff9e5e', '#ff5c8a', '#8ff0b0', '#a06cff', '#fff3a0']),
    // Crop id of Cotton Candy Grass (the pen feed).
    grass: 0,
    // Play seconds for a plot to ripen: grass, and every other crop (4c.1 assumption). 4c.3 econ runs: grass 120 s for 3 gave about 4x what 3 kept pens eat (grass piled to 136); 240 s for 2 aims at the 4 starting plots covering 3 eagerly fed kept pens (at most 1.5 portions a minute) about 1.3x.
    grassGrow: 240,
    grow: 300,
    // Portions a ripe plot gives: grass, and every other crop.
    grassYield: 2,
    yield: 2,
    // Grass a new run starts with (the old bin held 4), and plots that start sown with grass.
    startGrass: 6,
    startSown: 2,
    // Plots west of the barn: the ranch starts with this many (4c.1); more are bought at the counter up to plotsMax (4c.2), extending the row west.
    plots: 4,
    plotsMax: 8,
    // First centre x, spacing, z, soil size.
    plotX: -9.5,
    plotSpacing: 4,
    plotZ: -1.5,
    plotSize: 3,
    // The plot panel opens within this distance of a plot's front point (plotFront units south of its centre).
    plotFront: 2.5,
    plotRadius: 1.8,
    // Wild patches per crop wild in the prototype rings (grass gets more), placed once at load on a golden-angle spiral.
    patchesPer: 2,
    grassPatches: 4,
    // Ring bounds from the barn centre, in units: meadow from, bog from, bog to (bog matches the toffee pools).
    meadowFrom: 40,
    bogFrom: 165,
    bogTo: 310,
    // Wild patches keep this far from toffee pools and pickup posts (and crystal chamber walls, 5a.1).
    patchClear: 6,
    // Caverns ring patch bounds from the barn centre (5a.1, GDD 14 item 157): Black Licorice Root and Dragee Pod.
    cavernFrom: 335,
    cavernTo: 465,
    // Volcano ring patch bounds (5b.1, GDD 14 item 193): Honeycomb Hive-Plant and Saffron Spark.
    volcanoFrom: 495,
    volcanoTo: 625,
    // Portions a ripe wild patch gives (grass 3) and play seconds until it is ripe again.
    patchYield: 2,
    patchGrassYield: 3,
    patchRegrow: 240,
    // The action picks a ripe wild patch within this distance of the player.
    pickRadius: 1.6,
    // Patch and plot crop shape: radius, height; a picked patch shows at this scale.
    moundR: 0.55,
    moundH: 0.7,
    pickedScale: 0.3,
    // Grass in the barn's grass bin that draws it full height (the bin shows share of this).
    binShow: 12,
  }),

  treats: Object.freeze({
    // Feature switch: the effects of the crops that are not bait (batch 4c.2, GDD 7; stated assumptions GDD 14 items 76 to 86).
    enabled: true,
    // Crop ids (index into crops.kind, GDD 7 crop list order).
    clover: 20,
    pumpkin: 21,
    soda: 22,
    carrot: 23,
    melon: 24,
    leaf: 25,
    gourd: 26,
    corn: 27,
    // Love-Heart Melon: one melon makes the pen's next foal; its breed clock runs this many times faster. A pen holds at most melonMax.
    melonFoals: 1,
    melonSpeed: 2,
    melonMax: 3,
    // Soda Bean: one bean adds sodaBonus Rainbow Fuel to each of the tap pen's next sodaDrips drips. A pen holds at most sodaMax extra drips.
    sodaDrips: 5,
    sodaBonus: 1,
    sodaMax: 10,
    // Rock-Candy Carrot: one carrot makes the trim pen's next carrotHorns horns grow this many times faster. A pen holds at most carrotMax.
    carrotHorns: 3,
    carrotSpeed: 2,
    carrotMax: 6,
    // Sprinkle Clover: share of a growing plot's remaining time it cuts, once per growth.
    cloverCut: 0.5,
    // Popping Corn: the next pop's yields and debris pieces are multiplied by these (rounded up); one loaded at a time.
    cornYield: 1.5,
    cornDebris: 1.5,
  }),

  text: Object.freeze({
    // Title screen heading.
    title: 'Rainbow Rancher',
    // Title screen subtitle.
    subtitle: 'Guts & Glitter',
    // Start button, and the same with a ranch saved.
    play: 'Play',
    playOn: 'Continue',
    // New game button (clears the save).
    newGame: 'New game',
    // The same button once pressed with a ranch saved (R2): the next press starts over.
    newGameSure: 'Lose this ranch? Press again',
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
    // The action button's word for what it does now, and the tools' words and keys (H1).
    wordNet: 'Net',
    wordTie: 'Tie',
    wordFeed: 'Feed',
    wordPick: 'Pick',
    wordPop: 'Pop',
    wordBoost: 'Boost',
    wordHook: 'Hook',
    wordClamp: 'Trap',
    wordThrow: 'Throw',
    wordDrop: 'Bait',
    wordCork: 'Cork',
    keyClamp: 'Q',
    keyThrow: 'R',
    keyDrop: 'G',
    keyCork: 'T',
    swapLabel: 'Next tool',
    // Clamp button label for screen readers.
    clampLabel: 'Set clamp',
    // Toot Tap tool button (4b), for screen readers.
    corkLabel: 'Toot Tap',
    // Fuel canisters riding in the cart (4b), for screen readers.
    canisterLabel: 'Fuel canisters',
    // Throw bait button label for screen readers.
    throwLabel: 'Throw bait',
    // Drop bait button label for screen readers.
    dropLabel: 'Drop bait',
    // Music toggle, on.
    musicOn: 'Music: on',
    // Music toggle, off.
    musicOff: 'Music: off',
    // Settings toggle for the reverse gas effect, on.
    reverseOn: 'Reverse gas: on',
    // Settings toggle for the reverse gas effect, off.
    reverseOff: 'Reverse gas: off',
    // Pen panel heading before the pen number.
    pen: 'Pen',
    // Pen mode button: breed.
    modeBreed: 'Breed',
    // Pen mode button: Toot Tap (open from batch 4a).
    modeTap: 'Tap',
    // Pen mode button: horn trim (open from batch 4a).
    modeTrim: 'Trim',
    // Pen panel third row at a tap pen: bank what the tank holds (4a).
    collect: 'Collect',
    // Plot panel heading before the plot number (4c.1).
    plot: 'Plot',
    // Plot panel: sow the chosen crop on an empty plot, or swap a growing one for it.
    plant: 'Plant',
    replant: 'Replant',
    // Plot panel: a ripe plot, harvest it (it is sown again with the same crop).
    reap: 'Harvest',
    // Plot panel: the crop being grown is not ripe yet.
    ripening: 'Growing',
    // Plot growth bar label for screen readers.
    plotLabel: 'Crop growth',
    // Crop names, index = crop id (GDD 7 crop list).
    cropNames: Object.freeze(['Cotton Candy Grass', 'Cherry Gumdrop Bush', 'Taffy Vine', 'Lemon Drop Shrub', 'Sour Apple Jelly-Bean Stalk', 'Blue Raspberry Rock-Candy Reed', 'Bilberry Bonbon Tree', 'Violet Cream Bulb', 'Bubblegum Blossom', 'Marshmallow Mushroom', 'Black Licorice Root', 'Dragee Pod', 'Honeycomb Hive-Plant',
      'Sherbet Root', 'Cinnamon Fire Pepper', 'Clove Thorn', 'Star-Anise Swirl', 'Ginger Puffball', 'Cardamom Hush Pod', 'Saffron Spark',
      'Sprinkle Clover', 'Nougat Pumpkin', 'Soda Bean', 'Rock-Candy Carrot', 'Love-Heart Melon', 'Peppermint Leaf', 'Gobstopper Gourd', 'Popping Corn']),
    // Pen panel third row at a trim pen with a grown horn: the trim tap (4b.1).
    trimTap: 'Trim',
    // Pen panel third row at a trim pen with no grown horn yet (4b.1).
    growing: 'Growing',
    // Production bar label for screen readers at a tap or trim pen.
    tapLabel: 'Fuel tank',
    trimLabel: 'Horn growth',
    // Pen panel: send this unicorn to the harvester.
    harvest: 'Harvest',
    // Pen panel: an empty pen slot.
    empty: 'Empty',
    // Pen panel: the conveyor already carries a unicorn.
    busy: 'Busy',
    // Screen-reader label of the pens-full icon on the cart counter (the icon itself is wordless, GDD 1).
    pensFull: 'Pens full',
    // Screen-reader label: feed portions carried.
    feedLabel: 'Feed carried',
    // Counter panel heading, item names, and button states.
    counter: 'Counter',
    waders: 'Waders',
    morePen: 'Pen',
    belt: 'Belt +1',
    morePlot: 'Plot',
    owned: 'Owned',
    maxed: 'Max',
    // Company notice cards on purchase (tone brief: bright marketing copy; at most 2 lines of about 60 characters).
    noticeWaders: 'Toffee-proof to the hip!\nThe best stock hides in the sticky bits.',
    noticePen: 'More pens, more friends!\nEvery one a future steak.',
    noticeBelt: 'Twice the riders, half the waiting!\nOur harvester loves a crowd.',
    noticePlot: 'More soil, more sugar!\nA well-fed herd pops bigger.',
    // Counter row for the racecourse (6a.1) and its Company notice; the start gate's panel and the race board.
    course: 'Racecourse',
    noticeCourse: 'A grand day out at the races!\nEvery loser has a second career.',
    nextRacer: 'Next',
    // Tote board (6b): heading, the runner, stake and bet buttons, and the Company notices: a meet called, a bet won, a bet lost.
    tote: 'Tote board',
    nextRunner: 'Runner',
    stakeNext: 'Stake',
    placeBet: 'Bet',
    betPlaced: 'Bet placed',
    lastWinner: 'Last winner',
    betsClosed: 'Closed',
    noticeMeet: 'Race day at the course in one minute!\nBring a friend you can spare.',
    noticeWon: 'A winner! We had no doubt!\nCollect it at the race office.',
    noticeLost: 'So close! Your stake found a good home.\nOurs.',
    // The race office (R1): heading, its three buttons and the way back; the clerk's name and lines. A line is at most 2 rows of about 29 characters; {t} is the meet clock, {n} a sum.
    office: 'Race office',
    officeRace: 'Race',
    officeBet: 'Bet',
    officeCollect: 'Collect',
    officeBack: 'Back',
    clerkName: 'Goblin clerk',
    clerk0: 'Paid: {n}.\nCome back and lose it properly.',
    clerk1: 'You won: {n}.\nI hoped you would forget.',
    clerk2: 'Not with that one in tow.\nIt eats the other runners.',
    clerk3: 'No racing yet. Come in {t}.\nGo and catch something fast.',
    clerk4: 'Racing opens in {t}!\nThe runners are nearly up.',
    clerk5: 'Race now, or bet: {t} left.\nWe make money either way.',
    clerk6: 'Bets close in {t}. To race,\nbring a fresh unicorn home.',
    clerk7: 'You have had your race.\nBets close in {t}.',
    clerk8: 'Bet taken! Off in {t}.\nNo, you cannot have it back.',
    clerk9: 'Bet taken! Off in {t}.\nYou can still race your own.',
    clerk10: 'They are off! No more bets\ntill one falls over the line.',
    clerk11: 'Last call to race: {t}!\nMind the one that bites.',
    clerk12: 'Last call: {t}. But you have\nno unicorn fit to race.',
    clerk13: 'The track is open, race away.\nThey never learn.',
    clerk14: 'No unicorn fit to race?\nBring a fresh one home.',
    noRacer: 'No racer',
    raceGo: 'Race',
    racePlace: 'Place',
    raceLap: 'Lap',
    raceBoost: 'Boost',
    // Counter gear row after the waders (5a.2) and its Company notice (GDD 14 item 153).
    earmuffs: 'Earmuffs',
    noticeEarmuffs: 'Hear no fart, fear no fart!\nDeep stock, deep profits.',
    // Counter gear row after the earmuffs (5b.1) and its Company notice (GDD 14 item 191).
    suit: 'Suit',
    noticeSuit: 'Fireproof to the eyebrows!\nOur finest stock comes pre-roasted.',
    // Counter gear row after the suit (5c.1) and its Company notice (GDD 14 item 228).
    harness: 'Harness',
    noticeHarness: 'Built for the big ones!\nEvery Elder is a jackpot on legs.',
    // 5c.2: the Elder row on the intake panel; the Elder ending (old poacher, tone brief: upbeat about grim work, 2 lines of about 60 characters).
    elder: 'Elder',
    endingHead: 'The Elder Harvest',
    endingLine: 'Biggest pop this ranch ever saw! Gentle as you like.\nThe old girl\'s in every steak now. Proud of you.',
    endingClose: 'Back to the ranch',
    // Goblin shed panel (4e): head with the tier added, hire, tier up, snack (a Gobstopper Gourd).
    goblin: 'Goblin',
    hire: 'Hire',
    tierUp: 'Tier up',
    snack: 'Snack',
    // Company notice cards (4e, tone brief voice): hire and tier up.
    noticeGoblin: 'A janitor for every ranch!\nHe works for gourds and asks no questions.',
    noticeGoblinTier: 'Bigger brush, longer teeth!\nThe Company rewards loyal staff.',
    // Workshop panel (4g.1): head, parts, on/off states, locked before the bog.
    workshop: 'Workshop',
    tapPump: 'Tap pump',
    stirrer: 'Stirrer',
    pumpOn: 'Pump on',
    pumpOff: 'Pump off',
    stirrerOn: 'Stirrer on',
    stirrerOff: 'Stirrer off',
    locked: 'Locked',
    // Company notice cards (4g.1, tone brief voice): tap pump and kettle stirrer bought.
    noticePump: 'Tanks that empty themselves!\nYour herd never stops giving.',
    noticeStirrer: 'It never stops stirring!\nHand-mixing is for hobbyists.',
    // Workshop rows 3 and 4: the next level of each part, {n} its number; and the card when one is bought.
    pumpLevel: 'Pump {n}',
    stirrerLevel: 'Stirrer {n}',
    noticeMachineLevel: 'More pressure, fewer questions!\nThe Company calls it progress.',
    // Troll den panel (4g.2): head, the posts and plots switches.
    trollDen: 'Troll den',
    troll: 'Troll',
    postsOn: 'Posts on',
    postsOff: 'Posts off',
    plotsOn: 'Plots on',
    plotsOff: 'Plots off',
    // Company notice card (4g.2, tone brief voice): troll hired.
    noticeTroll: 'Strong back, no questions asked!\nEvery stray finds its way home.',
    noticeTrollTier: 'Bigger troll, same wage!\nHe took it out of somebody else.',
    // Orc hut panel (4g.3): head, the patches and escapees switches (posts reuse the troll's).
    orcHut: 'Orc hut',
    orc: 'Orc',
    patchesOn: 'Patches on',
    patchesOff: 'Patches off',
    escapeesOn: 'Strays on',
    escapeesOff: 'Strays off',
    // Company notice card (4g.3, tone brief voice): orc hired.
    noticeOrc: 'Fast feet, firm grip!\nNo stray gets far on our watch.',
    noticeOrcTier: 'Longer reach, shorter temper!\nThe strays have stopped trying.',
    // Welcome-back card (4f, Company notice voice): the line, then each gain ({n} is the count).
    noticeAway: 'The ranch kept busy while you were out!',
    awayFoals: '{n} foals',
    awayFuel: '{n} fuel dripped',
    awayHorns: '{n} horns grown',
    awayRipe: '{n} crops ripe',
    // Kettle panel (4d): head, no sweet or spice chosen, mix, swap (tips the bag's other recipe).
    kettle: 'Kettle',
    noSweet: 'No sweet',
    noSpice: 'No spice',
    mix: 'Mix',
    swap: 'Swap',
    // Treat row (4c.2): give the treat shown (pens, posts), load Popping Corn (intake), fertilise a plot.
    give: 'Give',
    load: 'Load',
    loaded: 'Loaded',
    fertilise: 'Fertilise',
    // Peppermint Leaf button (4c.2), for screen readers: eat one, refill a knockdown pip.
    leafLabel: 'Eat peppermint',
    // Treat charges badge, for screen readers.
    chargesLabel: 'Treat charges',
    // Bounty board (3b.3): panel head, hand-in button, nothing to hand in, an empty row.
    board: 'Bounties',
    handIn: 'Hand in',
    noMatch: 'None here',
    soon: 'Soon',
    // Company notice card on a hand-in (tone brief voice, new line, stated in GDD 14).
    noticeBounty: 'Bounty filled, payment sent!\nThe Company always pays its partners.',
    // Trait marks on the pen panel (3c, wordless), one per trait in bit order Fizz, Heat, Spike, Swirl, Puff, Hush, Glow.
    traitGlyphs: '\u25cb\u25b2\u25c6\u25ce\u25cf\u25bd\u2605',
    // Mark before the next foal's fade odds on the pen panel.
    fadeMark: '\u25d0',
    // Breed progress bar label for screen readers.
    breedLabel: 'Breeding',
    // Trait marks label for screen readers.
    traitsLabel: 'Traits and generation',
    // Panel heading at the harvester intake.
    intake: 'Intake',
    // Panel heading before the post number.
    post: 'Post',
    // Post panel: take this unicorn into the cart.
    fetch: 'Fetch',
    // Post panel: leave the newest cart catch in this slot.
    drop: 'Drop',
    // Post panel: the cart has no room to fetch.
    cartFull: 'Cart full',
    // Screen-reader label: Liquid Rainbow Fuel count.
    fuelLabel: 'Rainbow Fuel',
    // Screen-reader label: Sparkle-Steaks count.
    steaksLabel: 'Sparkle-Steaks',
    // Screen-reader label: Horn-Shrapnel count.
    shrapLabel: 'Horn-Shrapnel',
    // Pop-tap bar label for screen readers.
    popLabel: 'Pop tap',
    // Guided first trip (5e.1): the old poacher's name tag, the pause-menu skip, and one prompt per step (tone brief voice;
    // at most two lines of about 60 characters; guide1's first line is locked line 1).
    guideName: 'Old poacher',
    skipGuide: 'Skip guide',
    // Owner 2026-12-10: a new player is told who they are and what for.
    guide0: "Morning, rancher! It's your ranch now. Fill those pens.\nHead for the grass: dotted tracks lead to unicorns.",
    guide1: "Net 'em gentle! Bruised stock pops uneven.\nWalk, don't run. Net button, click or Space fires.",
    guide2: "Got her! Walk up and tie: click, Space or Tie, fast.\nThey kick, but they don't mean it.",
    guide3: "Into the cart she goes. Home to the barn!\nThe pens are warm. She'll love it there.",
    guide4: "Now pick one for the harvester.\nStand at its pen and send it up. It's quick.",
    guide5: 'Watch the bar and tap in the yellow!\nA clean pop is a kind pop.',
    guide6: "Pick up every piece. That's your pay.\nNothing wasted, that's respect.",
    guide7: 'Spend it at the stripy counter by the barn door.\nThe Company looks after its ranchers.',
    guide8: "That's the whole job! The rest you'll learn.\nI'll be about when there's news.",
    // Unlock lines (5e.2): the old poacher once after each gear unlock (waders, earmuffs, suit, harness); unlock0 is locked line 3.
    unlock0: "Bog's open! Mind the mud. The screaming's just frogs.",
    unlock1: "Caverns are open! Earmuffs on, love.\nThat ringing is just the stock singing.",
    unlock2: "Volcano's open! The suit's fireproof, mostly.\nThe big girl lives up there. Be polite.",
    unlock3: "A harness! Now you can bring the old girl home.\nGentle on the lead. She's earned it.",
    // How to ride the Elder, each as it comes up, until one is tamed: near it with the harness, it is
    // dazed, riding, tamed; and near it with no harness.
    ride0: "Dodge her blasts! The big one tires her out.\nThen she sits, and that's your chance.",
    ride1: "She's sat down! Into the yellow ring, quick,\nand press Hook.",
    ride2: "She leans before she bucks.\nPush the other way! Eight and she's yours.",
    ride3: "There's a good girl. Walk her home slow.\nThe harvester's nice and warm.",
    ride4: "Too big for a net, that one.\nThe counter sells a harness.",
    // Nets (owner 2026-12-10): the first one that misses, and running out.
    net0: "Missed! That net's still good.\nWalk over it to pick it back up.",
    net1: "Out of nets! Pick up the ones you missed,\nor come home for a fresh lot.",
    // One-time lessons (owner 2026-12-10, "any usage of any and to pick up and how to"), in tips.js order.
    tip0: "She's about to let one rip!\nStep aside, then go back to tapping.",
    tip1: "That's one knock. Three and you faint,\nand lose the cart. Home patches you up.",
    tip2: "See that puffed-up one? Cork her first.\nNet her bare and she's off like a rocket.",
    tip3: "Big 'un! One net only slows her.\nHit her again, quick.",
    tip4: "Cart's full! Haul them home,\nor leave them at a post for later.",
    tip5: "Sore? Press H, or the leaf button.\nA Peppermint Leaf heals one knock.",
    tip6: "Ripe! Press Pick to take the crop.\nOnce found, you can grow it at home.",
    tip7: "A post! It fills your nets and patches you up.\nLeave unicorns here, fetch them later.",
    tip8: "Toffee mud! Slow work without waders.\nThe counter sells them.",
    tip9: "Hear that ringing? It'll flatten you.\nThe counter sells earmuffs.",
    tip10: "Hot, isn't it? Too hot to stay.\nThe counter sells a suit.",
    tip11: "Try Trap: set one down, chase one over it.\nWalk over a trap to pick it back up.",
    tip12: "Bait draws them to a spot. Throw scatters it,\nand they stop to eat. Sneak up then.",
    tip13: "They're hungry, and hungry ones run off!\nTake grass at the feed bin, then feed the pen.",
    tip14: "Breed makes foals, Tap makes fuel, Trim takes horn.\nHarvest is for good.",
    tip15: "No pen free, so she waits here.\nHarvest sends her straight up.",
    tip16: "Spend it here, rancher. The top row's gear,\nand gear opens new land.",
    tip17: "Bounties! Bring the colour it asks for.\nHand it in for extra pay.",
    tip18: "Mix bait here. Sweets pick the colour,\nspices pick the trait. Time your tap on Mix.",
    tip19: "Your plot! Choose a crop, then Plant.\nGrass feeds the pens. Sweets make bait.",
    tip20: "Hire a goblin and he'll feed and trim for you.\nDon't ask what he eats.",
    tip21: "Machines work for fuel, not wages.\nOne taps your pens, one stirs the kettle.",
    tip22: "The troll minds the plots and clears the posts.\nSlow, but he never complains.",
    tip23: "The orc feeds your posts and runs down strays.\nMind your fingers.",
    tip24: "Every kind you catch or breed goes in here.\nFill a page, earn a medal.",
    tip25: "Ride your own for steady pay, or bet on theirs.\nWinnings wait here at the desk.",
    tip26: "Steer hard, and lean against the bucks!\nPress Boost when it lights up.",
    tip27: "Numbers at the edge lead to unicorns. Red's 1,\ngold's 11: rarer pays more, and runs faster.",
    // Over the tying bar and the harvester's bar: what to press, by mouse or by thumb (owner 2026-12-10).
    tieMouse: 'Click or tap Space, fast!',
    tieTouch: 'Tap Tie, fast!',
    tieFar: 'Walk up to her!',
    popMouse: 'Click or Space, in the yellow!',
    popTouch: 'Tap, in the yellow!',
    // How to play: icon, name, keys, how. Title and pause menus.
    help: 'How to play',
    helpRows: Object.freeze([
      ["", "Your job", "", "You're the rancher. Catch unicorns, bring them to your pens, and send them up the harvester. Spend what pops out at the counter."],
      ["", "Move", "WASD, arrows or the left thumb", "Walk to stay quiet. Running spooks them: hold Shift, or push your thumb all the way."],
      ["", "Aim", "Mouse or the right thumb", "Point at a unicorn. Close is good enough: the net flies to where she's running. No mouse? You aim the way you walk."],
      ["net", "Net", "Click, Space or Net", "Fire at a unicorn. Big ones take two. Walk over a missed net to pick it up."],
      ["netted", "Tie", "Click, Space or Tie, again and again", "Stand by a netted one and press fast until the green bar fills, before the yellow one runs out. Holding it down does nothing."],
      ["colours", "Rarity", "", "The number is how rare she is. Rarer ones pay more, run faster and fight harder."],
      ["clamp", "Trap", "Q or Trap", "Set it down and chase one over it. Walk over a trap to pick it up."],
      ["crumb", "Throw", "R or Throw", "Scatters bait. One that sees it stops to eat."],
      ["bait", "Bait", "G or Bait", "Leaves a pile that draws them in. Mix more at the kettle."],
      ["cork", "Cork", "T or Cork", "Cork a puffed-up one before you net her. You get extra fuel."],
      ["leaf", "Peppermint Leaf", "H or the leaf", "Heals one knock. Pick them wild or grow them."],
      ["cart", "Cart", "", "Holds your catch. Walk it home to the barn, or leave unicorns at a post."],
      ["heart", "Knocks", "", "Three and you faint and lose your cart. The barn and the posts heal you and refill your nets and corks."],
      ["crop", "Crops", "Pick", "Pick ripe ones in the wild, then grow them in the plots west of the barn."],
      ["", "Pens", "1 and 2 to harvest", "Stand at the gate. Two in Breed make a foal. Tap makes fuel. Trim takes horn."],
      ["bin", "Feeding", "Feed", "Take grass at the feed bin by the barn, then feed a hungry pen. Hungry ones run off."],
      ["star", "Harvester", "Click, Space or the button", "Press once when the mark is in the yellow. Walk over the pieces to collect them."],
      ["fuel", "Counter", "1 to 5", "Buy gear, pens, belts and plots. Waders, earmuffs and a suit open new land."],
      ["steak", "Bounty board", "1 to 3", "Bring the colour it asks for and hand it in."],
      ["bait", "Kettle", "1 to 3", "Mix a sweet, for colour, and a spice, for traits, into better bait."],
      ["", "Helpers", "", "Goblin, machines, troll and orc do the chores. Pay again at their place to make each one better. They never run the harvester."],
      ["elder", "The Elder", "Hook", "At the volcano, with the harness. Dodge until a big blast tires her, step in the yellow ring and press Hook. Then push against each lean."],
      ["puff", "Races", "Boost", "Buy the course, then ride or bet at its desk. Lean against the bucks."],
      ["heart", "Saving", "", "The game saves by itself at the barn and whenever you stop."],
    ]),
    // Trait book (5d): panel head, count label for screen readers, the Elder entry's mark.
    book: 'Trait book',
    bookCount: 'Entries kept',
    elderGlyph: '\u265b',
    // Medal marks (5d, wordless), one per medal in order Rainbow, Off the Rainbow, Spice Rack, Triple, Elder, Full Book, Ledger.
    medalGlyphs: '\u25e0\u25c7\u2726\u2234\u265b\u25a0\u25a4',
    // Medal names for screen readers, in the same order, separated by |.
    medalNames: 'Rainbow|Off the Rainbow|Spice Rack|Triple|Elder|Full Book|Ledger',
    // New-entry mark beside the pip row, for screen readers.
    bookTell: 'New book entry',
    // Company notice cards (tone brief voice, new lines, GDD 14 item 268): any medal, then the full book.
    noticeMedal: 'A new page for the Company scrapbook!\nCollect them all. Keep none of them.',
    noticeFullBook: 'Every page filled, every friend accounted for!\nThe Company admires thoroughness.',
    // Credits button and heading.
    credits: 'Credits',
    // Close button on the credits panel.
    close: 'Close',
    // Credits lines (standing rule 1); the CREDITS.md file holds the same entries.
    creditsBody: 'Game: heavenfort77. Music: made with Google Gemini (AI). Built with three.js r170 (MIT licence, Copyright 2010-2024 three.js authors, threejs.org).',
  }),
});

// Reads a player-facing string; a missing key throws so a test fails.
export function t(key) {
  const s = CONFIG.text[key];
  if (typeof s !== 'string') throw new Error('missing text key: ' + key);
  return s;
}
