import { mountLantern } from './lantern/lantern.js';

mountLantern({
  // Look carried over from hero-kit-lantern/lantern-settings.js
  flameHeight: .64, reach: 210, falloff: 2.2, floor: .6, warmth: .32, frameShadow: 2,
  label: false,
  storageKey: 'portfolio-lantern',
  // Figma: 31px of rope, 112.6px lantern, rope 55px from the right edge.
  // Phones: 30% smaller, moved right so it keeps the same 24px margin.
  place: ({ width }) => width < 768
    ? { x: width - 46, wire: 31, height: 78.8 }
    : { x: width - 55, wire: 31, height: 112.6 },
});
