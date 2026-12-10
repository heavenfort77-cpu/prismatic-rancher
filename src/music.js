// ===== MUSIC =====
// The owner's tracks (M1): MP3 files beside the page, each fetched only when it is first wanted.
// Two players take turns, so one fades out as the next fades in, and a track's end overlaps its
// own start. Nothing plays before the first tap or key. A leaf module; score.js picks the track.
import { CONFIG } from './config.js';
import { settings } from './save.js';

const M = CONFIG.music;
const URLS = M.tracks.map((n) => M.path + n + '.mp3');
// These begin again each time; the others go on from where they stopped.
const FRESH = M.tracks.map((n) => M.fresh.includes(n));
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
// Where each track stopped, seconds; how often each failed to load (twice: left silent).
const stopped = new Float64Array(M.tracks.length);
const fails = new Uint8Array(M.tracks.length);
// The two players: what each plays (-1 nothing), its volume now, and the volume last written.
const players = [];
const on = new Int8Array([-1, -1]);
const gain = new Float32Array(2);
const wrote = new Float32Array([-1, -1]);
// For the checks: what plays (-1 nothing), changes of track, turns round a track's end, failed loads.
export const music = { playing: -1, changes: 0, loops: 0, fails: 0, unlocked: false };
let cur = 0;
let lookT = 0;
// False where a page may not set a player's volume (iPhones): tracks then change at once.
let canFade = true;

function noop() {}

export function makeMusic() {
  if (!M.enabled) return;
  for (let k = 0; k < 2; k++) {
    const a = document.createElement('audio');
    a.preload = 'auto';
    a.volume = 0.5;
    if (Math.abs(a.volume - 0.5) > 0.01) canFade = false;
    a.addEventListener('error', () => failed(k));
    players.push(a);
  }
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, unlock, true);
  document.addEventListener('visibilitychange', () => {
    for (let k = 0; k < 2; k++) {
      if (document.hidden) players[k].pause();
      else if (on[k] >= 0) start(k);
    }
  });
}

// The first tap or key: both players are started inside it, as phones ask.
function unlock() {
  if (music.unlocked) return;
  music.unlocked = true;
  for (const a of players) {
    a.src = SILENT;
    const p = a.play();
    if (p) p.catch(noop);
  }
}

// HOT
function start(k) {
  const p = players[k].play();
  if (p) p.catch(noop);
}

// A file that will not load is tried once more, then left silent.
function failed(k) {
  if (on[k] < 0) return;
  fails[on[k]]++;
  music.fails++;
  on[k] = -1;
}

// HOT
function load(k, track) {
  on[k] = track;
  gain[k] = 0;
  players[k].src = URLS[track];
  players[k].currentTime = stopped[track];
  start(k);
}

// Stops player k, keeping its place unless the track is at its end or always starts fresh.
// HOT
function stop(k) {
  if (on[k] < 0) return;
  const a = players[k];
  stopped[on[k]] = FRESH[on[k]] || !(a.currentTime < a.duration - M.loopFade * 2) ? 0 : a.currentTime;
  a.pause();
  on[k] = -1;
  gain[k] = 0;
}

// HOT
function changeTo(track) {
  const next = 1 - cur;
  if (on[next] !== track) {
    stop(next);
    if (track >= 0) load(next, track);
  }
  cur = next;
  music.changes++;
}

// Near its end the track begins again on the other player; one that was stopped from outside goes on.
// HOT
function turnRound() {
  const a = players[cur];
  if (on[cur] < 0) return;
  if (!(a.ended || a.currentTime > a.duration - M.loopFade)) {
    // Stopped by the page or the phone (the end of the unlocking silence can land on the new track, or a call came in).
    if (a.paused) start(cur);
    return;
  }
  const track = on[cur];
  stop(1 - cur);
  stopped[track] = 0;
  load(1 - cur, track);
  cur = 1 - cur;
  music.loops++;
}

// HOT
function fade(k, want, dt) {
  const step = canFade ? dt / M.fade : 1;
  gain[k] = gain[k] < want ? Math.min(want, gain[k] + step) : Math.max(want, gain[k] - step);
  if (gain[k] <= 0 && want <= 0 && k !== cur) stop(k);
  const v = gain[k] * M.volume;
  if (Math.abs(v - wrote[k]) < 0.004 && (v > 0 || wrote[k] === 0)) return;
  wrote[k] = v;
  players[k].volume = v;
}

// Once a drawn frame: want is the track to play (-1 none), share the loudness (0 to 1).
// HOT
export function stepMusic(dt, want, share) {
  if (!M.enabled || !music.unlocked || document.hidden) return;
  const track = settings.music && want >= 0 && fails[want] < 2 ? want : -1;
  if (track !== on[cur]) changeTo(track);
  lookT += dt;
  if (lookT > 0.25) {
    lookT = 0;
    turnRound();
  }
  // The old track holds until the new one has sound.
  const ready = on[cur] < 0 || players[cur].readyState >= 3;
  fade(cur, on[cur] >= 0 && ready ? share : 0, dt);
  fade(1 - cur, ready || on[1 - cur] < 0 ? 0 : gain[1 - cur], dt);
  music.playing = on[cur];
}

export function musicInfo() {
  return { ...music, track: music.playing < 0 ? '' : M.tracks[music.playing], stopped: Array.from(stopped), gain: Array.from(gain), time: players.length && on[cur] >= 0 ? players[cur].currentTime : 0, moving: players.length > 0 && on[cur] >= 0 && !players[cur].paused };
}

// Test hook: the playing track jumps to this many seconds before its end.
export function seekForTest(left) {
  if (on[cur] >= 0) players[cur].currentTime = players[cur].duration - left;
}
