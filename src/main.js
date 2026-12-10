// ===== MAP =====
// config.js    CONFIG (every tunable value and string), t()
// materials.js makeMaterials() (the only place materials are made), makeGeometries(), paint()
// world.js     makeWorld(), primeWorld(), updateStreaming() HOT, collide() HOT, ringAt(), worldStats(), propCount()
// player.js    makePlayer(), resetPlayer(), stepPlayer() HOT, drawPlayer() HOT
// input.js     bindInput(), setInputEnabled(), readInput() HOT, takeActions() HOT, takeTools() HOT, releaseAll()
// save.js      loadSave(), writeSave(), clearSave(), settings, loadSettings(), writeSettings()
// upload.js    sent() HOT (a pool's matrices to the graphics chip, only on a change; R3)
// perf.js      markEvent() HOT, recordFrame() HOT, resetPerf(), judge(), meterText(), gpuBegin()/gpuEnd() HOT, longFrames()
// ui.js        grabDom(), show(), setText() HOT, setPerfButton(), setReverseButtons()
// unicorns.js  makeUnicorns(), resetUnicorns(), spawnAt(), stepUnicorns() HOT, netHit(), clampHit(), releaseFromCart(), hitTest() HOT, nearestTangled() HOT, addTaps() HOT, drawUnicorns() HOT, corkTarget() HOT, corkIt() (4b);
//              bait seeking: lookForBait() HOT, stepBait() HOT (states SEEK, EAT)
// trails.js    makeTrails(), clearTrails(), dropTrail() HOT
// nets.js      makeNets(), resetNets(), fireNet() HOT, stepNets() HOT, takePickedUp(), drawNets() HOT
// hunt.js      hunt, resetHunt(), huntSave(), stepHunt() HOT, applyGas() HOT, deliverAtBarn(), refillAtPost(), makeCart(), drawCart() HOT, checkInvariants()
// clamps.js    makeClamps(), resetClamps(), placeClamp() HOT, stepClamps() HOT, takeClampsPicked(), recallClamps(), clampCounts(), drawClamps() HOT
// bait.js      makeBait(), clearBait(), dropBait() HOT, throwBait() HOT, stepBait() HOT, baitedAt() HOT, boostColor() HOT, baitCounts(), drawBait() HOT
// heat.js      resetHeat(), stepHeat() HOT, drawHeat() HOT, checkHeat() (5b.1 volcano heat)
// elder.js     makeElder(), makeElderHud(), resetElder(), stepElder() HOT, drawElder() HOT, drawElderHud() HOT, checkElder() (5b.2 the Elder, blasts, craters)
// craters.js   craters, elderBody, collideCraters() HOT (leaf: crater and Elder circles for world collide)
// track.js     LEN, trackS() HOT, trackOff() HOT, trackPoint() HOT, holdInRails() HOT, onCourse() HOT (leaf: the racecourse's shape, 6a.1)
// race.js      race, makeRace(), resetRace(), atGate() HOT, racePick(), stepRace() HOT, drawRace() HOT, checkRace(), raceInfo() (the racecourse, 6a.1)
// meet.js      meet, resetMeet(), meetSave(), stepMeet() HOT, atTote() HOT, totePick(), calling() HOT, checkMeet(), meetInfo() (race meets and bets, 6b)
// office.js    owe() HOT, owed() HOT, officePanel() HOT, officePick(), closeOffice() HOT, stepOffice() HOT, resetOffice(), officeSave(), checkOffice() (the race office, R1)
// officehud.js makeOfficeHud(), drawOfficeHud() HOT, fitRacers() HOT (the clerk's line)
// racehud.js   makeRaceHud(), drawRaceHud() HOT (the race board, 6a.1)
// gait.js      gaitFrame() HOT, makeGait(), gaitStep() HOT, dress() HOT (leaf: the walk, W1)
// music.js     music, makeMusic(), stepMusic() HOT, musicInfo() (leaf: the players, M1)
// score.js     pickTrack() HOT (which track the scene wants, M1)
// rodeo.js     rodeo, resetRodeo() (leaf: the rider's side of the Elder rodeo, 5c.1)
// buck.js      makeBuck(), resetBuck(), stepBuck() HOT (leaf: one bucking clock, rodeo now, racecourse later)
// sonic.js     makeSonic(), resetSonic(), askSonic() HOT, stepSonic() HOT, drawSonic() HOT, checkSonic() (5a.2 sonic pulses)
// gas.js       makeGas(), resetGas(), stepGas() HOT, pickEffect() HOT, forceJet() (test), drawGas() HOT, jet
// posts.js     posts, makePosts(), resetPosts(), postsSave(), putInPost(), takeFromPost(), takePostsDirty(), drawPosts() HOT,
//              checkPosts(), heldAt() HOT, postIndexAt() HOT, atPost() HOT, nearPost() HOT, collidePosts() HOT
// hud.js       makeHud(), updateHud() HOT (net pips, cart slots, struggle meter, track pings, knockdown pips, clamps, bait, smear, reverse, faint)
// yard.js     makeYard(), setPenCount(), penX(), gateZ(), penAtGate() HOT, inPopReach() HOT, collideYard() HOT
// ranch.js    ranch, INTAKE, POST0, makeRanch(), resetRanch(), ranchSave(), placeInPen(), takeFromPen(), countHarvest(), bankResource() HOT, stepRanch() HOT,
//              takeRanchDirty(), drawRanch() HOT, checkRanch(), breakRanchForTest()
// harvester.js harv, makeHarvester(), resetHarvester(), harvSave(), trySend(), stepHarvester() HOT, drawHarvester() HOT,
//              checkHarvester(), harvInfo(), debrisSpots() (conveyor, pop tap, burst, debris pool)
// feed.js      feed, makeFeed(), resetFeed(), feedSave(), stepFeed() HOT, takeFeedDirty(), drawFeed() HOT, postPhase() HOT,
//              checkFeed(), setHungerForTest(), feedInfo() (feed bin, hungry pens and posts, escapes; 3b.1)
// shop.js      shop, makeShop(), resetShop(), shopSave(), atCounter() HOT, buy(), stepShop() HOT, takeShopDirty(), checkShop() (counter, 3b.2)
// bounty.js    bounty, makeBoard(), resetBounty(), bountySave(), atBoard() HOT, handIn(), stepBounty() HOT, takeBountyDirty(), checkBounty(), bountyInfo() (board, 3b.3)
// genes.js     gene helpers: hasTrait() HOT, traitsOf(), genOf(), isBred(), packGene(), cleanGene(), fadeOdds(), rollWildGene() (3c, leaf module)
// breed.js     breed, resetBreed(), breedSave(), stepBreed() HOT, breeding() HOT, rollFoal() HOT, takeBreedDirty(), checkBreed(), breedInfo() (3c)
// crops.js     crops, makeCrops(), resetCrops(), cropsSave(), stepCrops() HOT, plotPick(), drawCrops() HOT, takeCropsDirty(), checkCrops(), cropsInfo() (crops, plots, wild patches, grass feed; 4c.1)
// kettle.js    kettle, makeKettle(), resetKettle(), kettleSave(), atKettle() HOT, stepKettle() HOT, kettlePick(), checkKettle(), kettleInfo() (candy kettle, 4d)
// machine.js   machine, makeMachine(), resetMachine(), machineSave(), atWorkshop() HOT, machinePick(), stepMachine() HOT, takeMachineDirty(), checkMachine(), machineInfo() (machine worker, 4g.1)
// troll.js     troll, makeTroll(), resetTroll(), trollSave(), atDen() HOT, trollPick(), stepTroll() HOT, drawTroll() HOT, takeTrollDirty(), checkTroll(), trollInfo() (troll worker, 4g.2)
// orc.js       orc, makeOrc(), resetOrc(), orcSave(), atHut() HOT, orcPick(), stepOrc() HOT, drawOrc() HOT, takeOrcDirty(), checkOrc(), orcInfo() (orc worker, 4g.3)
// book.js      book, makeBook(), resetBook(), bookSave(), atBook() HOT, keepUnicorn() HOT, popUnicorn() HOT, keepElder() HOT, popElder() HOT, stepBook() HOT, takeBookDirty(), checkBook(), bookInfo() (trait book, 5d)
// bookhud.js   makeBookHud(), drawBookHud() HOT (trait book panel and new-entry mark, 5d)
// guide.js     guide, resetGuide(), guideSave(), skipGuide(), stepGuide() HOT, takeGuideDirty(), checkGuide(), guideInfo() (guided first trip, 5e.1)
// guidehud.js  makeGuideHud(), drawGuideHud() HOT (the old poacher's prompt card, pause-menu skip, 5e.1)
// away.js      away, runAway(), awaySeconds(), stepAway() HOT, resetAway(), awayInfo() (away progress, 4f)
// worker.js    worker, makeWorker(), resetWorker(), workerSave(), atShed() HOT, workerPick(), stepWorker() HOT, drawWorker() HOT, takeWorkerDirty(), checkWorker(), workerInfo() (goblin janitor, 4e)
// treats.js    treats, resetTreats(), treatsSave(), useCharge() HOT, useCorn() HOT, takeTreatsDirty(), checkTreats(), treatsInfo() (non-bait crop charges, 4c.2)
// sustain.js   sustain, makeSustain(), resetSustain(), sustainSave(), stepSustain() HOT, producing() HOT, collect(), drawSustain() HOT, takeSustainDirty(), checkSustain(), sustainInfo() (tap pens 4a, horn trim 4b.1)
// mud.js       makeMud(), inMud() HOT, mudShare() HOT, mudPools() (toffee mud, 3b.2)
// ranchhud.js  makeRanchHud(), updateRanchHud() HOT (resources, pens full, pen panel, pop-tap bar)
// minimap.js   makeMinimap(), resizeMinimap(), updateMinimap() HOT, minimapInfo() (ranch, player, clamps, nets)
// testbot.js  setAutoBot(), stepAutoBot() HOT (in-page bot for perf runs, ?test only)
// main.js      boot(), newRun(), continueRun(), scenes {loading, title, play, pause}, setScene(), frame() HOT, tick() HOT
// Test hook, only with ?test: window.__game = { newRun, continueRun, scene(), state(), stats(), bot(x, z, run, aimX, aimZ),
//   botOff(), action(n), setTier(name), fast(n), spawnAt(x, z, color, big), unicorns(), hunt(), violations(),
//   netsLanded(), autoBot('off'|'run'|'hunt'|'yard'|'econ'), breakInvariant(), longFrames(), judgeRunner(),
//   press(kind, n), forceJet(effect), gasPick(n), setReverse(on), clamps(), baits(), jet(), placeClampAt(x, z),
//   ranch(), harv(), debris(), send(slot), breakRanch(), minimap(), posts(), propHits(), yard(), yardPush(x, z),
//   feed(), setHunger(unit, food, hungry), shop(), mudPools(), bounty(), setBounty(k, color, kind, left), econ(), breed(), crops(), cropNames(), postSpots(),
//   rollFoals(n, colorA, bigA, geneA, colorB, bigB, geneB), rollWild(n, x, z), rates(i), sustain(), breakSustain(), breakHorn(),
//   tame(x, z, phase), breakLead(), knock(), sendElder(), ending(), closeEnding() (5c.2),
//   treats(), breakTreats(), setCrop(c, n), setPips(n) (4c.2), kettle(), breakKettle(), baitBoost(), spawnRoll(n, x, z) (4d), worker(), breakWorker(), setWorkerTier(n) (4e), away(), runAway(secs) (4f), machine(), breakMachine() (4g.1), troll(), breakTroll() (4g.2), orc(), breakOrc() (4g.3), elder(), placeElder(x, z), elderClock(secs), blastAt(x, z, big), breakElder(x, z) (5b.2), elderNatural(n), breakBuck() (5c.1), book(), breakBook(kind) (5d), guide(), skipGuide(), breakGuide() (5e.1), race(), breakRace(), placeRacer(i, run, off), view() (6a.1), setRacer(i, buckWait, charge) (6a.2), meet(), setMeet(phase, secs), breakMeet(), simBets(n) (6b) }.
//   spawnAt takes an optional 5th argument: seconds of wariness, a 6th: the gene (3c), and a 7th:
//   the gas sack, 0 flat, 1 bloated, 2 corked (4b). rockets() counts rockets and cork pops,
//   bloatRoll(n) rolls n natural spawns' gas sacks and counts bloated ones (4b).
//   Writers: bot, action, press, setTier, fast, spawnAt, breakInvariant, forceJet, setReverse, placeClampAt, send, breakRanch, setHunger, setBounty, breakSustain, breakHorn, breakCrops, breakToot, breakTreats, setCrop, setPips, breakKettle, breakWorker, setWorkerTier, runAway, breakMachine, breakTroll, breakOrc, placeElder, elderClock, blastAt, breakElder, elderNatural, breakBuck, tame, breakLead, knock, sendElder, closeEnding, breakBook, skipGuide, breakGuide, breakRace, placeRacer, setRacer, setMeet, breakMeet, simBets, seekMusic.
// URL flags: ?perf=1 shows the meter, ?tier=low|medium locks the tier, ?test adds the hook,
//   ?noping turns pings off, ?nounicorns stops natural spawns,
//   ?stream=off|noground|noprops turns parts of streaming off (heap control ladder only).
import * as THREE from 'three';
import { CONFIG, t } from './config.js';
import { makeMaterials, makeGeometries } from './materials.js';
import { makeGround, setYardGround, drawGround } from './ground.js';
import { loadSprites, spritesReady, setSpriteView } from './sprites.js';
import { makeWorld, primeWorld, updateStreaming, updateRoofs, ringAt, worldStats, propCount, propHits, chamberInfo, checkWorld, breakRoofForTest } from './world.js';
import { makePlayer, resetPlayer, stepPlayer, drawPlayer } from './player.js';
import { input, bindInput, bindPenPanel, setInputEnabled, readInput, takeActions, takeTools, takePick, takeMode } from './input.js';
import { makeUnicorns, resetUnicorns, spawnAt, setWary, stepUnicorns, drawUnicorns, unicornInfo, unicornRates, wildGeneAt, rocketCounts, rollBloat, breakTootForTest, stickForTest, cardsForTest } from './unicorns.js';
import { makeTrails, clearTrails } from './trails.js';
import { makeNets, resetNets, stepNets, drawNets, netCounts } from './nets.js';
import { hunt, violations, resetHunt, huntSave, stepHunt, applyGas, deliverAtBarn, refillAtPost, postPick, makeCart, drawCart, checkInvariants, breakInvariantForTest } from './hunt.js';
import { makeClamps, resetClamps, placeClamp, stepClamps, drawClamps, clampCounts } from './clamps.js';
import { makeBait, clearBait, stepBait, drawBait, baitCounts } from './bait.js';
import { jet, makeGas, resetGas, stepGas, drawGas, forceJet, pickEffect } from './gas.js';
import { makeSonic, resetSonic, stepSonic, drawSonic, checkSonic, sonicInfo, firePulseForTest } from './sonic.js';
import { resetHeat, stepHeat, drawHeat, checkHeat, heatInfo, breakHeatForTest } from './heat.js';
import { makeElder, makeElderHud, resetElder, stepElder, drawElder, drawElderHud, checkElder, elderInfo, placeElderForTest, setElderClockForTest, blastAtForTest, breakElderForTest, setNaturalForTest, breakBuckForTest, tameForTest, breakLeadForTest, elderSave } from './elder.js';
import { takeRodeoDirty } from './rodeo.js';
import { ending, resetEnding, endingSave, stepEnding, takeEndingDirty } from './ending.js';
import { posts, makePosts, atPost, resetPosts, postsSave, takePostsDirty, drawPosts, checkPosts } from './posts.js';
import { makeHud, updateHud, paintIcons } from './hud.js';
import { setAutoBot, stepAutoBot, econInfo } from './testbot.js';
import { makeYard, pushOutOfYard, YARD_X0, YARD_X1, YARD_Z0, YARD_Z1 } from './yard.js';
import { ranch, INTAKE, SHOP, BOARD, KETTLE, WORKER, MACHINE, DEN, HUT, BOOK, RACE, TOTE, OFFICE, PLOT0, makeRanch, resetRanch, ranchSave, stepRanch, takeRanchDirty, drawRanch, checkRanch, breakRanchForTest } from './ranch.js';
import { makeHarvester, resetHarvester, harvSave, trySend, trySendElder, stepHarvester, drawHarvester, checkHarvester, harvInfo, debrisSpots } from './harvester.js';
import { makeRanchHud, updateRanchHud, noticeUp } from './ranchhud.js';
import { shop, makeShop, resetShop, shopSave, atCounter, buy, stepShop, takeShopDirty, checkShop } from './shop.js';
import { breed, resetBreed, breedSave, stepBreed, takeBreedDirty, checkBreed, breedInfo, rollFoalsForTest } from './breed.js';
import { crops, makeCrops, resetCrops, cropsSave, stepCrops, plotPick, drawCrops, takeCropsDirty, checkCrops, cropsInfo, breakCropsForTest } from './crops.js';
import { chamberAt } from './caverns.js';
import { rollSpawnsForTest, bigChanceIn, fleeIn, pool as unicornPool, setBoltChanceForTest } from './unicorns.js';
import { makeKettle, resetKettle, kettleSave, atKettle, stepKettle, kettlePick, checkKettle, kettleInfo, breakKettleForTest } from './kettle.js';
import { makeMachine, resetMachine, machineSave, atWorkshop, machinePick, stepMachine, takeMachineDirty, checkMachine, machineInfo, breakMachineForTest } from './machine.js';
import { makeTroll, resetTroll, trollSave, atDen, trollPick, stepTroll, drawTroll, takeTrollDirty, checkTroll, trollInfo, breakTrollForTest } from './troll.js';
import { makeBook, resetBook, bookSave, atBook, stepBook, takeBookDirty, checkBook, bookInfo, breakBookForTest, inferStart, inferEnd, keepUnicorn, keepElder, popElder } from './book.js';
import { makeBookHud, drawBookHud } from './bookhud.js';
import { resetGuide, guideSave, skipGuide, stepGuide, takeGuideDirty, checkGuide, guideInfo, breakGuideForTest } from './guide.js';
import { makeGuideHud, drawGuideHud, lessonLines } from './guidehud.js';
import { makeRace, resetRace, atGate, racePick, stepRace, drawRace, checkRace, raceInfo, breakRaceForTest, placeRacerForTest, setRacerForTest, simBetsForTest } from './race.js';
import { OFFICE_ON, resetOffice, officeSave, officePanel, closeOffice, officePick, stepOffice, takeOfficeDirty, checkOffice, oweForTest, breakOfficeForTest, officeInfo } from './office.js';
import { makeOfficeHud, drawOfficeHud } from './officehud.js';
import { resetMeet, meetSave, stepMeet, atTote, totePick, takeMeetDirty, checkMeet, meetInfo, setMeetForTest, breakMeetForTest } from './meet.js';
import { makeRaceHud, drawRaceHud } from './racehud.js';
import { makeOrc, resetOrc, orcSave, atHut, orcPick, stepOrc, drawOrc, takeOrcDirty, checkOrc, orcInfo, breakOrcForTest } from './orc.js';
import { runAway, awaySeconds, stepAway, resetAway, awayInfo } from './away.js';
import { makeWorker, resetWorker, workerSave, atShed, workerPick, stepWorker, drawWorker, takeWorkerDirty, checkWorker, workerInfo, breakWorkerForTest, setWorkerTierForTest } from './worker.js';
import { readBoost } from './bait.js';
import { resetTreats, treatsSave, takeTreatsDirty, checkTreats, treatsInfo, breakTreatsForTest } from './treats.js';
import { makeSustain, resetSustain, sustainSave, stepSustain, collect, drawSustain, takeSustainDirty, checkSustain, sustainInfo, breakSustainForTest, breakHornForTest } from './sustain.js';
import { makeBoard, resetBounty, bountySave, atBoard, handIn, stepBounty, takeBountyDirty, checkBounty, bountyInfo, setBountyForTest } from './bounty.js';
import { makeMud, mudPools } from './mud.js';
import { makeFeed, resetFeed, feedSave, stepFeed, takeFeedDirty, drawFeed, checkFeed, setHungerForTest, feedInfo, giveTreat } from './feed.js';
import { makeMinimap, resizeMinimap, updateMinimap, minimapInfo } from './minimap.js';
import { loadSave, writeSave, clearSave, settings, loadSettings, writeSettings } from './save.js';
import { perfState, markEvent, noteJs, noteStep, noteRender, recordFrame, resetPerf, judge, meterText, initGpuTimer, gpuBegin, gpuEnd, longFrames } from './perf.js';
import { dom, grabDom, show, setText, setPerfButton, setReverseButtons, setMusicButtons } from './ui.js';
import { gaitFrame } from './gait.js';
import { makeMusic, stepMusic, musicInfo, seekForTest } from './music.js';
import { pickTrack } from './score.js';
import { stepTips, resetTips } from './tips.js';
import { openHelp, closeHelp, helpOpen, nameHelp } from './help.js';
import { makeTitle, sizeTitle, titleIn, titleOut, playSting } from './title.js';

// ===== STATE =====
const STEP = 1 / CONFIG.loop.stepHz;
const params = new URLSearchParams(location.search);
let renderer = null;
let camera = null;
let world3 = null;
let player = null;
let game = null;
let scene = null;
let sceneName = '';
let tier = CONFIG.tier.start;
let tierLocked = false;
let last = 0;
let acc = 0;
let needRender = true;
let contextLost = false;
let errorShown = false;
let slowTime = 0;
let slowFrames = 0;
let slowFor = 0;
let sceneNodes = 0;
let testMode = false;
let testSpeed = 1;

// A fresh run: new state object, kept meshes reset explicitly.
// The credits close back to play once they have shown skipAfter seconds (5c.2).
function closeEnding() {
  if (sceneName === 'ending' && ending.shownT >= CONFIG.ending.skipAfter) setScene('play');
}

// The New game button (R2): with a ranch saved, the first press only asks; the second starts over.
let newArmed = false;
function askNew() {
  if (loadSave() && !newArmed) {
    newArmed = true;
    setText(dom.btnNew, t('newGameSure'));
    return;
  }
  newRun();
}

function disarmNew() {
  newArmed = false;
  setText(dom.btnNew, t('newGame'));
}

function newRun() {
  clearSave();
  startRun(CONFIG.player.spawnX, CONFIG.player.spawnZ, null);
}

// 5d (GDD 14 item 269): a v23 save's trait book, worked out from what it shows. Colours
// delivered and every unicorn held (cart, posts, pens and intake, held foals, the belt, the troll's
// cart and the orc's hands) are kept; a tamed Elder or "ending seen" keeps the Elder, and "ending
// seen" also pops it. No marks or cards: medals earned this way are given silently.
function inferBook() {
  inferStart();
  for (let c = 0; c < hunt.delivered.length; c++) if (hunt.delivered[c] > 0) keepUnicorn(c, 0);
  for (let i = 0; i < hunt.cartCount; i++) keepUnicorn(hunt.cartColor[i], hunt.cartGene[i]);
  for (let i = 0; i < posts.heldColor.length; i++) if (posts.heldColor[i] >= 0) keepUnicorn(posts.heldColor[i], posts.heldGene[i]);
  for (let i = 0; i < ranch.slotColor.length; i++) if (ranch.slotColor[i] >= 0) keepUnicorn(ranch.slotColor[i], ranch.slotGene[i]);
  for (let p = 0; p < breed.holdColor.length; p++) if (breed.holdColor[p] >= 0) keepUnicorn(breed.holdColor[p], breed.holdGene[p]);
  const hs = harvSave();
  if (hs.rider && hs.rider.elder) keepElder();
  else if (hs.rider) keepUnicorn(hs.rider.color, hs.rider.gene);
  for (const q of hs.queue) keepUnicorn(q.color, q.gene);
  const tr = trollInfo();
  for (let i = 0; i < tr.cart.length; i++) keepUnicorn(tr.cart[i], tr.genes[i]);
  const oc = orcSave();
  if (oc.held >= 0) keepUnicorn(oc.held, oc.gene);
  if (elderSave()) keepElder();
  if (ending.seen) {
    keepElder();
    popElder();
  }
  inferEnd();
}

// Continues from the save, or starts fresh when there is none.
function continueRun() {
  const s = loadSave();
  if (s) startRun(s.x, s.z, s);
  else startRun(CONFIG.player.spawnX, CONFIG.player.spawnZ, null);
}

// Kept pools and meshes are reset explicitly: player, unicorns, nets, clamps, bait, gas, trails, hunt,
// pens, intake and resources, conveyor and debris, post-held unicorns.
function startRun(x, z, save) {
  game = { t: 0, player, wasAtBarn: true };
  resetPlayer(player, x, z);
  resetUnicorns();
  resetNets();
  resetClamps();
  clearBait();
  resetGas();
  resetSonic();
  resetHeat();
  resetElder(save && save.elder);
  resetEnding(save && save.ending);
  clearTrails();
  resetHunt(save);
  resetShop(save && save.shop);
  resetBounty(save && save.bounty);
  resetHarvester(save && save.harv);
  const hs = harvSave();
  resetRanch(save && save.ranch, (hs.rider ? 1 : 0) + hs.queue.length);
  resetPosts(save && save.posts);
  resetCrops(save && save.crops, save && save.feed && typeof save.feed === 'object' ? save.feed.bin : undefined);
  resetFeed(save && save.feed);
  resetBreed(save && save.breed);
  resetSustain(save && save.sustain);
  resetTreats(save && save.treats);
  resetKettle(save && save.kettle);
  resetWorker(save && save.worker);
  resetMachine(save && save.machine);
  resetTroll(save && save.troll);
  resetOrc(save && save.orc);
  resetRace();
  resetOffice(save && save.office);
  resetMeet(save && save.meet);
  // 5d: the trait book; a save from before it (v23) is filled from what it holds.
  if (!resetBook(save && save.book) && save) inferBook();
  // 5e.1: a new run starts the old poacher's guided first trip; older saves have played.
  resetGuide(save && save.guide, !save);
  resetTips();
  resetAway();
  primeWorld(x, z);
  game.wasAtBarn = atBarn();
  // 4f: the time since the save ran the barn on (gains only, capped); saved at once so it is
  // never counted twice.
  if (save && awaySeconds(save.savedAt, Date.now()) > 0) {
    runAway(awaySeconds(save.savedAt, Date.now()));
    saveGame();
  }
  setScene('play');
}

function atBarn() {
  return Math.hypot(player.x, player.z) < CONFIG.barn.saveRadius;
}

// ===== SCENES =====
const scenes = {
  loading: {
    frames: 0,
    enter() { this.frames = 0; show(dom.loading, true); },
    step() {},
    draw() {
      this.frames++;
      if (this.frames < 2 || !spritesReady()) return;
      paintIcons();
      const s = loadSave();
      primeWorld(s ? s.x : CONFIG.player.spawnX, s ? s.z : CONFIG.player.spawnZ);
      warmUp();
      setScene(CONFIG.splash.enabled && (!testMode || params.has('splash')) ? 'splash' : 'title');
    },
    exit() { show(dom.loading, false); },
  },
  title: {
    enter() {
      const saved = !!loadSave();
      disarmNew();
      setText(dom.btnPlay, t(saved ? 'playOn' : 'play'));
      show(dom.btnNew, saved);
      show(dom.btnPerf, testMode || params.has('perf'));
      show(dom.title, true);
      titleIn();
      needRender = true;
    },
    step() {},
    draw() { renderIfNeeded(); },
    exit() {
      titleOut();
      show(dom.title, false);
    },
  },
  // The V logo, once, between the loading card and the title.
  splash: {
    t: 0,
    enter() {
      this.t = 0;
      show(dom.splash, true);
      playSting(settings.music);
    },
    step(dt) {
      this.t += dt;
      if (this.t >= CONFIG.splash.seconds && sceneName === 'splash') setScene('title');
    },
    draw() {},
    exit() { show(dom.splash, false); },
  },
  play: {
    enter() {
      setInputEnabled(true);
      show(dom.btnPause, true);
      show(dom.hud, true);
      show(dom.meter, perfState.enabled);
      resetPerf(renderer);
    },
    step: stepPlay,
    draw: drawPlay,
    exit() {
      setInputEnabled(false);
      show(dom.btnPause, false);
      show(dom.hud, false);
      show(dom.meter, false);
    },
  },
  // 5c.2: the Elder ending, over the frozen yard; closable after skipAfter seconds.
  ending: {
    enter() {
      show(dom.ending, true);
      show(dom.btnEndClose, false);
      needRender = true;
    },
    step(dt) {
      if (ending.shownT >= CONFIG.ending.skipAfter) return;
      ending.shownT += dt;
      if (ending.shownT >= CONFIG.ending.skipAfter) show(dom.btnEndClose, true);
    },
    draw() { renderIfNeeded(); },
    exit() { show(dom.ending, false); },
  },
  pause: {
    enter() { show(dom.pause, true); needRender = true; },
    step() {},
    draw() { renderIfNeeded(); },
    exit() { show(dom.pause, false); },
  },
};

function setScene(name) {
  if (scene) scene.exit();
  sceneName = name;
  scene = scenes[name];
  markEvent('scene');
  scene.enter();
}

// The panel of the spot the player stands at (pens, intake, posts and plots: stepRanch).
// HOT
function openPanel() {
  if (ranch.racing >= 0) {
    ranch.open = -1;
    closeOffice();
    return;
  }
  if (ranch.open < 0 && atCounter(player.x, player.z)) ranch.open = SHOP;
  if (ranch.open < 0 && atBoard(player.x, player.z)) ranch.open = BOARD;
  if (ranch.open < 0 && atKettle(player.x, player.z)) ranch.open = KETTLE;
  if (ranch.open < 0 && atShed(player.x, player.z)) ranch.open = WORKER;
  if (ranch.open < 0 && atWorkshop(player.x, player.z)) ranch.open = MACHINE;
  if (ranch.open < 0 && atDen(player.x, player.z)) ranch.open = DEN;
  if (ranch.open < 0 && atHut(player.x, player.z)) ranch.open = HUT;
  if (ranch.open < 0 && atBook(player.x, player.z)) ranch.open = BOOK;
  const desk = ranch.open < 0 && atGate(player.x, player.z);
  if (desk) ranch.open = OFFICE_ON ? officePanel() : RACE;
  else closeOffice();
  if (ranch.open < 0 && atTote(player.x, player.z)) ranch.open = TOTE;
}

// One fixed logic step of play.
// HOT
function stepPlay(dt) {
  if (testMode) stepAutoBot(player, dt);
  readInput();
  let ax = 0;
  let az = 0;
  if (input.aimActive) {
    ax = input.aimX;
    az = input.aimZ;
  } else if (input.mouseActive) {
    ax = camera.position.x + input.mouseNdcX * camera.right - player.x;
    az = camera.position.z - input.mouseNdcY * camera.top - player.z;
  }
  // Reverse gas: movement runs backwards for a few seconds (GDD 5); aim is untouched.
  if (hunt.reverse > 0) {
    input.moveX = -input.moveX;
    input.moveZ = -input.moveZ;
  }
  // 6a.1: in a race the player rides (stepRace moves them).
  if (ranch.racing < 0) stepPlayer(player, input, ax, az, dt);
  updateStreaming(player.x, player.z);
  stepRanch(player, takeMode());
  openPanel();
  stepTimers(dt);
  stepKettle(dt, ranch.open === KETTLE);
  panelPick(takePick());
  // The troll takes from posts before the hunger step, as the player's fetch does, so an emptied
  // post is back to fed in the same step (4g.2). The orc feeds posts before it too (4g.3).
  stepTroll(dt);
  stepOrc(dt);
  const presses = stepRace(dt, player, input, takeActions());
  const actions = stepCrops(dt, player, stepFeed(dt, player, stepHarvester(dt, player, presses)));
  stepBreed(dt);
  stepSustain(dt);
  stepWorker(dt);
  stepMachine(dt, ranch.open === KETTLE);
  stepAway(dt);
  stepHunt(dt, player, actions, takeTools());
  stepGas(dt, player);
  stepHeat(dt, player);
  stepElder(dt, player, input);
  // 5c.2: the credits after the first Elder harvest (play is held while they show).
  if (stepEnding(dt)) setScene('ending');
  stepNets(dt, player);
  stepBait(dt);
  stepUnicorns(dt, player);
  stepSonic(dt, player);
  stepClamps(player);
  stepBarn();
  // The cutaway after every player move of the step (walk, launch, faint): 5a.1.
  updateRoofs(player.x, player.z);
  if (testMode) checkAll();
  game.t += dt;
}

function checkAll() {
  checkInvariants(player);
  if (violations.length > 50) return;
  checkRanch(violations, checkHarvester(violations));
  checkPosts(violations);
  checkWorld(violations, player, unicornPool);
  checkFeed(violations);
  checkShop(violations);
  checkSonic(violations);
  checkHeat(violations);
  checkElder(violations, player);
  checkBounty(violations);
  checkBreed(violations);
  checkSustain(violations);
  checkCrops(violations);
  checkTreats(violations);
  checkKettle(violations);
  checkWorker(violations);
  checkMachine(violations);
  checkTroll(violations);
  checkOrc(violations);
  checkBook(violations);
  checkGuide(violations);
  checkRace(violations, player);
  checkMeet(violations);
  checkOffice(violations);
}

// A panel pick (slot index + 1, 0 = none): a pen or the intake sends that unicorn to the
// harvester; a post fetches or drops off (3a.1); key 3 at a pen collects its tank (4a) or takes
// the trim tap (4b.1); key 4 at a pen, post or the intake gives its treat (4c.2).
// HOT
function panelPick(pick) {
  // The trait book (5d) is view only; only the counter has a fifth row (6a.1).
  if (pick <= 0 || ranch.open < 0 || ranch.open === BOOK || (pick > 4 && ranch.open !== SHOP)) return;
  if (ranch.open === SHOP) {
    buy(pick - 1);
    return;
  }
  if (ranch.open === BOARD) {
    handIn(pick - 1);
    return;
  }
  if (ranch.open === KETTLE) {
    kettlePick(pick);
    return;
  }
  if (ranch.open === WORKER) {
    workerPick(pick);
    return;
  }
  if (ranch.open === MACHINE) {
    machinePick(pick);
    return;
  }
  if (ranch.open === DEN) {
    trollPick(pick);
    return;
  }
  if (ranch.open === HUT) {
    orcPick(pick);
    return;
  }
  if (ranch.open === OFFICE || ranch.open === RACE || ranch.open === TOTE) {
    coursePick(pick);
    return;
  }
  if (ranch.open >= PLOT0) {
    plotPick(ranch.open - PLOT0, pick);
    return;
  }
  // Pens, the intake and posts have two slots: key 3 at a pen collects or trims, else nothing;
  // key 4 gives the treat row's treat.
  if (pick === 4) {
    giveTreat(ranch.open);
    return;
  }
  if (pick > 2) {
    if (ranch.open < INTAKE) collect(ranch.open);
    // 5c.2: key 3 at the intake sends the tamed Elder waiting at its spot.
    else if (ranch.open === INTAKE) trySendElder();
    return;
  }
  if (ranch.open <= INTAKE) trySend(ranch.open * CONFIG.pens.slots + pick - 1);
  else postPick(ranch.open - INTAKE - 1, pick - 1);
}

// A pick at the race office: its menu, or a desk (key 4 goes back to the menu, R1).
// HOT
function coursePick(pick) {
  if (ranch.open === OFFICE) officePick(pick);
  else if (OFFICE_ON && pick === 4) closeOffice();
  else if (ranch.open === RACE) racePick(pick);
  else totePick(pick);
}

// The shop, board and book card timers, and the old poacher's guide (5e.1), play time only.
// HOT
function stepTimers(dt) {
  stepShop(dt);
  stepBounty(dt);
  stepBook(dt);
  stepGuide(dt, player, noticeUp());
  stepTips(dt, player, noticeUp());
  stepMeet(dt);
  stepOffice(dt);
}

// Entering the barn saves; being at the barn unloads the cart into pens and refills nets.
// A pickup post refills nets and pips (no save). A pop, a send or a mode change saves.
// HOT
function stepBarn() {
  const here = atBarn();
  if (!here && atPost(player.x, player.z)) refillAtPost();
  const changed = here && deliverAtBarn();
  const ranchChanged = takeRanchDirty();
  const postsChanged = takePostsDirty();
  const feedChanged = takeFeedDirty();
  const shopChanged = takeShopDirty();
  const boardChanged = takeBountyDirty();
  const bredChanged = takeBreedDirty();
  const keptChanged = takeSustainDirty();
  const cropsChanged = takeCropsDirty();
  const treatsChanged = takeTreatsDirty();
  const workerChanged = takeWorkerDirty() | takeMachineDirty() | takeTrollDirty() | takeOrcDirty() | takeRodeoDirty() | takeEndingDirty() | takeBookDirty() | takeGuideDirty() | takeMeetDirty() | takeOfficeDirty();
  if ((here && !game.wasAtBarn) || changed || ranchChanged || postsChanged || feedChanged || shopChanged || boardChanged || bredChanged || keptChanged || cropsChanged || treatsChanged || workerChanged) save();
  game.wasAtBarn = here;
}

// save() under another name, for startRun (its save parameter hides the function).
function saveGame() {
  save();
}

function save() {
  if (game) writeSave(game, { ...huntSave(), ranch: ranchSave(), harv: harvSave(), posts: postsSave(), feed: feedSave(), shop: shopSave(), bounty: bountySave(), breed: breedSave(), sustain: sustainSave(), crops: cropsSave(), treats: treatsSave(), kettle: kettleSave(), worker: workerSave(), machine: machineSave(), troll: trollSave(), orc: orcSave(), elder: elderSave(), ending: endingSave(), book: bookSave(), guide: guideSave(), meet: meetSave(), office: officeSave() });
}

// HOT
function drawPlay(alpha, rawMs, now) {
  gaitFrame(rawMs);
  drawPlayer(player, alpha);
  drawCart(player.mesh);
  drawRace(alpha, player.mesh);
  easeView(rawMs);
  drawUnicorns(alpha);
  drawNets(alpha);
  drawClamps();
  drawBait(alpha);
  drawGas();
  drawSonic();
  drawHeat();
  drawElder(alpha);
  drawRanch(breed.holdColor, breed.holdGene);
  drawSustain(alpha);
  drawWorker(alpha);
  drawTroll(alpha);
  drawOrc(alpha);
  drawCrops();
  drawHarvester(alpha);
  drawPosts();
  drawFeed(game.t);
  // On whole screen pixels, so the land and the sprites keep one grid while walking.
  const dots = dom.view.height / (camera.top - camera.bottom);
  camera.position.x = Math.round(player.mesh.position.x * dots) / dots;
  camera.position.z = Math.round(player.mesh.position.z * dots) / dots;
  drawGround(camera.position.x, camera.position.z);
  render();
  updateHud(camera, innerWidth, innerHeight);
  updateRanchHud(camera, innerWidth, innerHeight);
  drawOfficeHud();
  drawBookHud();
  drawGuideHud();
  drawRaceHud();
  drawElderHud(camera, innerWidth, innerHeight);
  updateMinimap(now, player);
  watchTier(rawMs);
  if (!perfState.enabled) return;
  if (recordFrame(rawMs, renderer, now)) setText(dom.meter, meterText(tier));
}

// HOT
function render() {
  if (contextLost) return;
  const t0 = performance.now();
  gpuBegin();
  renderer.render(world3, camera);
  gpuEnd();
  frameRender = performance.now() - t0;
  needRender = false;
}

// HOT
function renderIfNeeded() {
  if (needRender) render();
}

// Steps the tier down when frames stay slow (owner rule 31); locked tiers never move.
// HOT
function watchTier(rawMs) {
  if (tierLocked || tier === 'low') return;
  slowTime += rawMs;
  slowFrames++;
  if (slowTime < 1000) return;
  slowFor = slowTime / slowFrames > CONFIG.tier.stepDownMs ? slowFor + 1 : 0;
  slowTime = 0;
  slowFrames = 0;
  if (slowFor >= CONFIG.tier.stepDownAfter) setTier('low');
}

function setTier(name) {
  tier = name === 'low' ? 'low' : 'medium';
  slowFor = 0;
  markEvent('tier');
  resize();
}

// The last frame's parts, ms (long-frame log).
let frameStep = 0;
let frameSteps = 0;
let frameRender = 0;

// ===== LOOP =====
// HOT
function frame(now) {
  requestAnimationFrame(frame);
  frameStep = frameSteps = frameRender = 0;
  const t0 = performance.now();
  try {
    tick(now);
  } catch (e) {
    showError(e);
  }
  // Read by the next frame's long-frame log, which times this one.
  noteJs(performance.now() - t0);
  noteStep(frameStep, frameSteps);
  noteRender(frameRender);
}


// HOT
function tick(now) {
  const rawMs = last ? now - last : STEP * 1000;
  last = now;
  const dt = Math.min(rawMs / 1000, CONFIG.loop.dtMax);
  acc += dt * testSpeed;
  const maxSteps = CONFIG.loop.maxStepsPerFrame * testSpeed;
  let n = 0;
  const t0 = performance.now();
  while (acc >= STEP && n < maxSteps) {
    scene.step(STEP);
    acc -= STEP;
    n++;
  }
  frameStep = performance.now() - t0;
  frameSteps = n;
  if (n === maxSteps) acc = 0;
  scene.draw(acc / STEP, rawMs, now);
  const secs = Math.min(rawMs / 1000, 0.25);
  stepMusic(secs, pickTrack(sceneName, secs, player), sceneName === 'pause' ? CONFIG.music.pausedShare : 1);
}

// ===== RENDER =====
function makeRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: dom.view, antialias: false, powerPreference: 'high-performance' });
  world3 = new THREE.Scene();
  world3.matrixWorldAutoUpdate = false;
  world3.background = new THREE.Color(CONFIG.colors.edge);
  const C = CONFIG.camera;
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, C.near, C.far);
  camera.up.set(0, 0, -1);
  camera.position.set(0, C.height, 0);
  camera.lookAt(0, 0, 0);
  const hemi = new THREE.HemisphereLight(CONFIG.colors.sky, CONFIG.colors.ground, CONFIG.light.hemi);
  const sun = new THREE.DirectionalLight(CONFIG.colors.sun, CONFIG.light.sun);
  sun.position.set(8, 20, 12);
  world3.add(hemi, sun, sun.target);
}

function buildScene() {
  const mats = makeMaterials();
  const geos = makeGeometries();
  makeGround(world3, mats);
  setYardGround(YARD_X0, YARD_Z0, YARD_X1, YARD_Z1);
  makeWorld(world3, mats, geos);
  makeTrails(world3, mats, geos);
  makeUnicorns(world3, mats, geos);
  makeNets(world3, mats, geos);
  makeClamps(world3, mats, geos);
  makeBait(world3, mats, geos);
  makeGas(world3, mats, geos);
  makeSonic(world3, mats, geos);
  makeElder(world3, mats, geos);
  makePosts(world3, mats, geos);
  makeCart(world3, mats, geos);
  makeYard(world3, mats, geos);
  makeRanch(world3, mats, geos);
  makeSustain(world3, mats, geos);
  makeCrops(world3, mats, geos);
  makeHarvester(world3, mats, geos);
  makeFeed(world3, mats, geos);
  makeShop(world3, mats);
  makeKettle(world3, mats);
  makeWorker(world3, mats, geos);
  makeMachine(world3, mats);
  makeTroll(world3, mats, geos);
  makeOrc(world3, mats, geos);
  makeBook(geos);
  makeRace(world3, mats, geos);
  makeBoard(world3, mats);
  makeMud(world3, mats, geos);
  const barn = new THREE.Mesh(geos.ranchCards, mats.sprite);
  barn.matrixAutoUpdate = false;
  world3.add(barn);
  player = makePlayer(world3, mats, geos);
  world3.updateMatrixWorld(true);
  world3.traverse(() => { sceneNodes++; });
}

// Compiles every program under the loading card so none is built during play.
// Also draws once with a camera wide enough to see every pooled chunk, so their
// buffers upload here and not on their first visible frame in play.
function warmUp() {
  renderer.compile(world3, camera);
  const keep = [camera.left, camera.right, camera.top, camera.bottom];
  const span = (CONFIG.world.loadRadius + 1) * CONFIG.world.chunkSize;
  camera.left = camera.bottom = -span;
  camera.right = camera.top = span;
  camera.updateProjectionMatrix();
  renderer.render(world3, camera);
  [camera.left, camera.right, camera.top, camera.bottom] = keep;
  camera.updateProjectionMatrix();
  renderer.render(world3, camera);
  initGpuTimer(renderer);
}

// The camera's view for this screen; viewScale enlarges it during a race (6a.1), never past the
// loaded land to the sides.
let viewScale = 1;
// Nudges a view height so one art pixel covers a whole number of screen pixels (GDD ADR 0003), when
// that is close enough.
function wholePixels(viewH) {
  const S = CONFIG.sprites;
  const k = Math.max(1, Math.round(dom.view.height / (S.pixels * viewH)));
  const snapped = dom.view.height / (S.pixels * k);
  return Math.abs(snapped / viewH - 1) <= S.snap ? snapped : viewH;
}

function setView() {
  const C = CONFIG.camera;
  const shape = innerWidth / innerHeight;
  const base = wholePixels(Math.min(innerWidth, innerHeight) < C.phoneBelowPx ? C.viewHeightPhone : C.viewHeight);
  const viewH = Math.max(base, Math.min(base * viewScale, (2 * CONFIG.race.viewHalfMax) / shape));
  const halfW = (viewH * shape) / 2;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = viewH / 2;
  camera.bottom = -viewH / 2;
  camera.updateProjectionMatrix();
}

// The camera pulls back for a race and returns after it (GDD 13); nothing to do otherwise.
// HOT
function easeView(rawMs) {
  const R = CONFIG.race;
  const want = ranch.racing < 0 ? 1 : R.viewScale;
  if (viewScale === want) return;
  const d = ((rawMs / 1000) * (R.viewScale - 1)) / R.viewEase;
  viewScale = want > viewScale ? Math.min(want, viewScale + d) : Math.max(want, viewScale - d);
  setView();
}

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  const cap = tier === 'low' ? CONFIG.tier.pixelRatioLow : CONFIG.tier.pixelRatioMedium;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap));
  renderer.setSize(w, h);
  setSpriteView(dom.view.width, dom.view.height);
  setView();
  resizeMinimap();
  sizeTitle(w, h, devicePixelRatio || 1);
  needRender = true;
  markEvent('resize');
}

// ===== UI =====
function showError(e) {
  if (errorShown) return;
  errorShown = true;
  setText(dom.errorText, String(e && e.message ? e.message : e));
  show(dom.error, true);
  console.error(e);
}

function bindButtons() {
  dom.btnPlay.addEventListener('click', continueRun);
  dom.btnNew.addEventListener('click', askNew);
  dom.btnPerf.addEventListener('click', () => {
    perfState.enabled = !perfState.enabled;
    setPerfButton(perfState.enabled);
  });
  dom.btnPause.addEventListener('click', () => setScene('pause'));
  dom.btnResume.addEventListener('click', () => setScene('play'));
  // Saved on the way out, so Continue goes on from here.
  dom.btnQuit.addEventListener('click', () => {
    saveGame();
    setScene('title');
  });
  const skip = () => { if (sceneName === 'splash') setScene('title'); };
  dom.splash.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
  dom.btnSkipGuide.addEventListener('click', () => {
    skipGuide();
    drawGuideHud();
    saveGame();
  });
  for (const b of [dom.btnRevTitle, dom.btnRevPause]) b.addEventListener('click', () => setReverse(!settings.reverse));
  for (const b of [dom.btnMusTitle, dom.btnMusPause]) b.addEventListener('click', () => setMusic(!settings.music));
  dom.btnHelp.addEventListener('click', openHelp);
  dom.btnHelpPause.addEventListener('click', openHelp);
  dom.btnHelpClose.addEventListener('click', closeHelp);
  dom.btnCredits.addEventListener('click', () => show(dom.credits, true));
  dom.btnEndClose.addEventListener('click', closeEnding);
  dom.btnClose.addEventListener('click', () => show(dom.credits, false));
  addEventListener('keydown', (e) => {
    if (e.repeat || e.code !== 'Escape' && e.code !== 'KeyP') return;
    if (helpOpen()) closeHelp();
    else if (sceneName === 'play') setScene('pause');
    else if (sceneName === 'pause') setScene('play');
  });
}

// Reverse gas can be switched off (GDD 5); kept in settings, not the save.
function setReverse(on) {
  settings.reverse = !!on;
  writeSettings();
  setReverseButtons(settings.reverse);
}

function setMusic(on) {
  settings.music = !!on;
  writeSettings();
  setMusicButtons(settings.music);
}

// 4f: back in a page that was hidden: the time it was hidden runs the barn on, then a save.
let hiddenAt = 0;
function backFromAway() {
  if (!game || hiddenAt <= 0) return;
  const secs = awaySeconds(hiddenAt, Date.now());
  hiddenAt = 0;
  if (secs <= 0) return;
  runAway(secs);
  save();
}

// Tab or app hidden: save, pause, and drop the frame gap when it comes back.
function bindLifecycle() {
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    acc = 0;
    if (!document.hidden) {
      backFromAway();
      return;
    }
    hiddenAt = game ? Date.now() : 0;
    save();
    if (sceneName === 'play') setScene('pause');
  });
  addEventListener('pagehide', save);
  dom.view.addEventListener('webglcontextlost', () => {
    contextLost = true;
    markEvent('context');
    if (sceneName === 'play') setScene('pause');
  });
  dom.view.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    warmUp();
    resetPerf(renderer);
    needRender = true;
  });
}

// ===== BOOT =====
function bindTestHook() {
  window.__game = Object.freeze({
    newRun,
    continueRun,
    scene: () => sceneName,
    state: () => ({ scene: sceneName, x: player.x, z: player.z, ring: ringAt(player.x, player.z), tier, t: game ? game.t : 0, world: worldStats(), props: propCount(), saved: !!loadSave() }),
    stats: () => ({ ...perfState, memory: { ...renderer.info.memory }, programCount: renderer.info.programs.length, sceneNodes, matrixNodesPerFrame: 3, heapBytes: performance.memory ? performance.memory.usedJSHeapSize : -1 }),
    bot: (x, z, run, aimX, aimZ) => {
      Object.assign(input.bot, { active: true, x, z, run: !!run, aimX: aimX || 0, aimZ: aimZ || 0 });
    },
    action: (n) => { input.actions += n || 1; },
    fast: (n) => { testSpeed = Math.max(1, n | 0); },
    spawnAt: (x, z, color, big, wary, gene, bloat) => {
      const i = spawnAt(x, z, color, !!big, gene | 0, bloat | 0);
      if (i >= 0 && wary) setWary(i, wary);
      return i;
    },
    placeClampAt: (x, z) => {
      if (hunt.clamps > 0 && placeClamp(x, z, 0)) hunt.clamps--;
    },
    unicorns: unicornInfo,
    hunt: () => ({ nets: hunt.nets, cart: hunt.cartCount, capacity: hunt.capacity, tieTarget: hunt.tieTarget, delivered: hunt.deliveredTotal, big: hunt.bigDelivered, facing: player.facing,
      clamps: hunt.clamps, bait: hunt.bait, pips: hunt.pips, smear: hunt.smear, reverse: hunt.reverse, down: player.down, knocks: hunt.knocks, faints: hunt.faints, dropped: hunt.dropped,
      corks: hunt.corks, canisters: hunt.canisters, canisterFuel: hunt.canisterFuel, corked: hunt.corked, canistersBanked: hunt.canistersBanked, leaves: hunt.leaves }),
    setPips: (n) => { hunt.pips = Math.max(1, Math.min(CONFIG.pips.count, n)); },
    rockets: rocketCounts,
    bloatRoll: (n) => { let b = 0; for (let i = 0; i < n; i++) if (rollBloat() === 1) b++; return b; },
    breakToot: breakTootForTest,
    stick: stickForTest,
    press: (kind, n) => { input.tools[kind] += n || 1; },
    forceJet,
    gasPick: (n, ring) => { const c = [0, 0, 0]; for (let i = 0; i < n; i++) c[pickEffect(Math.random(), ring === undefined ? 1 : ring)]++; return c; },
    setReverse,
    clamps: () => ({ ...clampCounts() }),
    baits: () => ({ ...baitCounts() }),
    jet: () => ({ on: jet.on, effect: jet.effect, tell: jet.tell, tellMax: jet.tellMax, x: jet.x, z: jet.z, fired: jet.fired, hits: jet.hits }),
    violations: () => violations.slice(),
    netsLanded: () => netCounts().landed,
    autoBot: setAutoBot,
    breakInvariant: breakInvariantForTest,
    botOff: () => { input.bot.active = false; },
    setTier: (name) => { tierLocked = true; setTier(name); },
    longFrames,
    judgeRunner: () => judge(CONFIG.perf.runnerMinFps),
    ...ranchHooks(),
    ...elderHooks(),
    ...bookHooks(),
  });
}

// Batch 5b.2 test hooks: the Elder and craters (read-only), a placed Elder, the blast clock, a blast
// tell at a spot and a planted short tell.
function elderHooks() {
  return {
    elder: elderInfo,
    placeElder: placeElderForTest,
    elderClock: setElderClockForTest,
    blastAt: blastAtForTest,
    breakElder: breakElderForTest,
    elderNatural: setNaturalForTest,
    tame: tameForTest,
    breakLead: breakLeadForTest,
    knock: () => applyGas(0, player, player.x + 1, player.z),
    sendElder: () => trySendElder(),
    ending: () => ({ ...ending, scene: sceneName, shown: !dom.ending.classList.contains('is-hidden'), closeShown: !dom.btnEndClose.classList.contains('is-hidden'), line: dom.endLine.textContent }),
    closeEnding: () => closeEnding(),
    breakBuck: breakBuckForTest,
  };
}

// Batch 5d test hooks: the trait book (read-only) and a planted fault.
function bookHooks() {
  return {
    book: bookInfo,
    breakBook: breakBookForTest,
    guide: guideInfo,
    skipGuide: () => { skipGuide(); drawGuideHud(); },
    lessons: lessonLines,
    // Per tier and level, what the hired hands and the machine do (check-troll, check-orc, check-machine).
    tiers: () => ({ worker: CONFIG.worker, troll: CONFIG.troll, orc: CONFIG.orc, machine: CONFIG.machine }),
    breakGuide: breakGuideForTest,
    race: raceInfo,
    breakRace: breakRaceForTest,
    placeRacer: placeRacerForTest,
    setRacer: setRacerForTest,
    meet: meetInfo,
    office: officeInfo,
    owe: oweForTest,
    breakOffice: breakOfficeForTest,
    setMeet: setMeetForTest,
    breakMeet: breakMeetForTest,
    simBets: simBetsForTest,
    view: () => ({ scale: viewScale, height: camera.top - camera.bottom, halfW: camera.right }),
  };
}

// Instanced meshes the camera could wrongly skip: one whose culling sphere misses something it draws.
function badCulling() {
  const bad = [];
  const m = new THREE.Matrix4();
  const at = new THREE.Vector3();
  world3.traverse((o) => {
    if (!o.isInstancedMesh || !o.visible || o.count === 0 || !o.boundingSphere) return;
    const s = o.boundingSphere;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const e = m.elements;
      if (e[0] === 0 && e[2] === 0 && e[8] === 0 && e[10] === 0) continue;
      at.setFromMatrixPosition(m);
      if (at.x * at.x + at.z * at.z < 1e8 && !s.containsPoint(at)) {
        bad.push({ x: at.x, z: at.z, count: o.count, r: s.radius, of: i });
        return;
      }
    }
  });
  return bad;
}

// The music (M1), the walk and the trait marks (W1, W2).
function soundHooks() {
  return { badCulling, onFoot: () => player.mesh.visible, music: musicInfo, seekMusic: seekForTest, cards: cardsForTest, playerStep: () => player.mesh.matrixWorld.elements[3] };
}

// Batch 3a test hooks: read-only snapshots, plus send (as the pen panel does) and a planted fault.
function ranchHooks() {
  return {
    ranch: () => ({ pens: ranch.pens, open: ranch.open, slots: Array.from(ranch.slotColor), big: Array.from(ranch.slotBig), genes: Array.from(ranch.slotGene), modes: Array.from(ranch.mode), res: Array.from(ranch.res), harvests: ranch.harvests, penned: ranch.penned }),
    posts: () => ({ held: Array.from(posts.heldColor), big: Array.from(posts.heldBig), genes: Array.from(posts.heldGene) }),
    breed: breedInfo,
    sustain: sustainInfo,
    breakSustain: breakSustainForTest,
    breakHorn: breakHornForTest,
    crops: cropsInfo,
    cropNames: () => CONFIG.text.cropNames.slice(),
    chambers: () => chamberInfo(),
    breakRoof: breakRoofForTest,
    sonic: sonicInfo,
    firePulse: firePulseForTest,
    heat: heatInfo,
    breakHeat: breakHeatForTest,
    boltChance: setBoltChanceForTest,
    chamberAt: (cx, cz) => { const o = {}; return chamberAt(cx, cz, o) ? o : null; },
    ringStats: (x, z) => ({ ring: ringAt(x, z), big: bigChanceIn(ringAt(x, z)), flee: fleeIn(ringAt(x, z)) }),
    postSpots: () => { const out = []; for (let i = 0; i < CONFIG.posts.list.length; i += 2) out.push({ x: CONFIG.posts.list[i], z: CONFIG.posts.list[i + 1] }); return out; },
    breakCrops: breakCropsForTest,
    treats: treatsInfo,
    kettle: kettleInfo,
    worker: workerInfo,
    away: awayInfo,
    machine: machineInfo,
    breakMachine: breakMachineForTest,
    troll: trollInfo,
    breakTroll: breakTrollForTest,
    orc: orcInfo,
    breakOrc: breakOrcForTest,
    runAway: (secs) => runAway(secs),
    breakWorker: breakWorkerForTest,
    setWorkerTier: setWorkerTierForTest,
    breakKettle: breakKettleForTest,
    baitBoost: () => ({ ...readBoost() }),
    spawnRoll: rollSpawnsForTest,
    breakTreats: breakTreatsForTest,
    setCrop: (c, n) => { crops.store[c] = Math.max(0, n | 0); crops.found[c] = 1; crops.version++; },
    rollFoals: rollFoalsForTest,
    rollWild: (n, x, z) => { const o = []; for (let k = 0; k < n; k++) o.push(wildGeneAt(x, z)); return o; },
    rates: unicornRates,
    propHits,
    feed: feedInfo,
    shop: () => ({ waders: shop.waders, earmuffs: shop.earmuffs, suit: shop.suit, harness: shop.harness, course: shop.course, belt: shop.belt, notice: shop.notice, buys: shop.buys, spent: Array.from(ranch.spent) }),
    mudPools,
    bounty: bountyInfo,
    econ: econInfo,
    setBounty: setBountyForTest,
    setHunger: setHungerForTest,
    yard: () => ({ x0: YARD_X0, x1: YARD_X1, z0: YARD_Z0, z1: YARD_Z1 }),
    yardPush: (x, z) => { const o = { x: 0, z: 0 }; pushOutOfYard(x, z, o); return o; },
    harv: harvInfo,
    debris: debrisSpots,
    send: (slot) => trySend(slot),
    breakRanch: breakRanchForTest,
    minimap: minimapInfo,
    ...soundHooks(),
  };
}

function boot() {
  loadSprites();
  grabDom();
  // Stick size comes from CONFIG only (allowed style write: one custom property at boot).
  document.documentElement.style.setProperty('--stick-r', CONFIG.input.stickRadius + 'px');
  makeRenderer();
  buildScene();
  bindInput(dom.view, dom.stickL, dom.stickR, dom.btnAct, { clamp: dom.btnClamp, throws: dom.btnThrow, drops: dom.btnDrop, cork: dom.btnCork, leaf: dom.btnLeaf });
  loadSettings();
  setReverseButtons(settings.reverse);
  setMusicButtons(settings.music);
  makeMusic();
  makeHud(dom);
  makeRanchHud(dom);
  makeOfficeHud(dom);
  makeBookHud(dom);
  makeGuideHud(dom);
  makeRaceHud(dom);
  makeElderHud(dom);
  makeMinimap(dom.minimap);
  bindPenPanel([dom.btnHarv0, dom.btnHarv1, dom.btnHarv2, dom.btnHarv3, dom.btnHarv4], [dom.btnModeBreed, dom.btnModeTap, dom.btnModeTrim]);
  makeTitle();
  nameHelp();
  bindButtons();
  bindLifecycle();
  const lock = params.get('tier');
  if (lock === 'low' || lock === 'medium') { tier = lock; tierLocked = true; }
  perfState.enabled = params.get('perf') === '1';
  setPerfButton(perfState.enabled);
  testMode = params.has('test');
  if (testMode) bindTestHook();
  resize();
  setScene('loading');
  requestAnimationFrame(frame);
}

try {
  boot();
} catch (e) {
  showError(e);
}
