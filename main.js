import { mountLantern } from './lantern/lantern.js?v=b595682e';

// Sizes and light come from tokens.css, so the page and the panel share one source.
const token = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
const light = () => ({
  reach: token('--light-reach'), falloff: token('--light-falloff'), floor: token('--light-floor'),
  warmth: token('--light-warmth'), flicker: token('--light-flicker'),
});

const lantern = window.lantern = mountLantern({
  ...light(),
  flameHeight: .64, frameShadow: 2,
  label: false,
  storageKey: 'portfolio-lantern',
  place: ({ width }) => ({ x: width - token('--lantern-right') - (token('--safe-right') || 0), wire: token('--lantern-rope'), height: token('--lantern-size') }),
});

// Safari only notices a new strip colour on a new element, so swap them when the lantern is lit or put out.
new MutationObserver(([m]) => {
  if (/\bnight\b/.test(m.oldValue ?? '') === document.documentElement.classList.contains('night')) return;
  for (const s of document.querySelectorAll('.strip')) s.replaceWith(s.cloneNode());
}).observe(document.documentElement, { attributeFilter: ['class'], attributeOldValue: true });

// The panel calls this after changing a token.
window.refreshLantern = relight => lantern.set(relight ? light() : {});
