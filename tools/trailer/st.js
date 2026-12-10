import { sting } from '../../src/title.js';
window.__sting = async () => { const c = new OfflineAudioContext(1, 44100 * 4, 44100); sting(c, 0); const b = await c.startRendering(); return Array.from(b.getChannelData(0), (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)); };
