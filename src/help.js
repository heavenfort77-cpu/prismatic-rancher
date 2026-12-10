// ===== HELP =====
// How to play (owner 2026-12-10): every control, tool and place in one list, from the title and the
// pause menu. Built once, the first time it is opened.
import { CONFIG, t } from './config.js';
import { dom, show, setText } from './ui.js';

let built = false;

function add(parent, tag, cls, text) {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  parent.appendChild(e);
  return e;
}

// Every colour with its number, as on the markers and the pens.
function addColours(parent) {
  const line = add(parent, 'span', 'help__colours', '');
  CONFIG.rarity.colors.forEach((c, i) => {
    add(line, 'i', 'help__colour' + (i >= CONFIG.rarity.gemFrom ? ' is-gem' : ''), '').style.setProperty('--c', c);
    add(line.lastChild, 'b', '', String(CONFIG.rarity.steps[i]));
  });
}

export function openHelp() {
  if (!built) {
    built = true;
    for (const [icon, name, keys, how] of CONFIG.text.helpRows) {
      const row = add(dom.helpList, 'li', 'help__row', '');
      const pic = add(row, 'i', 'help__pic', '');
      if (icon === 'colours') {
        pic.style.borderRadius = '50%';
        pic.style.backgroundImage = 'conic-gradient(' + CONFIG.rarity.colors.slice(0, 7).join(',') + ')';
      } else if (icon) pic.style.backgroundImage = `var(--i-${icon})`;
      else pic.classList.add('is-plain');
      const words = add(row, 'div', 'help__words', '');
      const head = add(words, 'b', 'help__name', name);
      if (keys) add(head, 'kbd', 'help__keys', keys);
      add(words, 'span', 'help__how', how);
      if (icon === 'colours') addColours(words);
    }
  }
  show(dom.help, true);
  dom.helpList.scrollTop = 0;
  dom.btnHelpClose.focus({ preventScroll: true });
}

export function closeHelp() {
  show(dom.help, false);
}

export function helpOpen() {
  return !dom.help.classList.contains('is-hidden');
}

export function nameHelp() {
  setText(dom.helpHead, t('help'));
  setText(dom.btnHelp, t('help'));
  setText(dom.btnHelpPause, t('help'));
  setText(dom.btnHelpClose, t('close'));
}
