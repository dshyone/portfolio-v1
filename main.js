import { mountLantern } from './lantern/lantern.js?v=b434c137';

// Sizes and light come from tokens.css, so the page and the panel share one source.
const token = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
const light = () => ({
  reach: token('--light-reach'), falloff: token('--light-falloff'), floor: token('--light-floor'),
  warmth: token('--light-warmth'), flicker: token('--light-flicker'),
});

// Phones and tablets show the page behind the clock, so the rope swings from up there (about 60px).
const touch = matchMedia('(pointer: coarse)');

const lantern = window.lantern = mountLantern({
  ...light(),
  flameHeight: .64, frameShadow: 2,
  label: false,
  storageKey: 'portfolio-lantern',
  place: ({ width }) => ({ x: width - token('--lantern-right') - (token('--safe-right') || 0), wire: token('--lantern-rope'), height: token('--lantern-size'), above: touch.matches ? 60 : 0 }),
});

// The panel calls this after changing a token.
window.refreshLantern = relight => lantern.set(relight ? light() : {});
