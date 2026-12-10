// Line icons, drawn on a 32 x 32 grid. Each path carries pathLength="1" so it can be stroked in.
const PATHS = {
  tent: ['M2 26h28', 'M5 26 16 6l11 20', 'M12 26l4-8 4 8', 'M16 6V3'],
  bag: ['M9 5h14a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', 'M6 12h20', 'M16 12v15'],
  lantern: ['M11 9a5 6 0 0 1 10 0', 'M12 9h8', 'M12.5 9 11 23h10L19.500 9', 'M10 23h12v3H10z', 'M16 13c2 2.500 2 4.500 0 6-2-1.500-2-3.500 0-6z'],
  water: ['M16 4c5 6 8 10.500 8 14.500a8 8 0 0 1-16 0C8 14.500 11 10 16 4z', 'M12 19a4 4 0 0 0 4 4'],
  toilet: ['M4 27h24', 'M8 27V12l8-7 8 7v15', 'M13 27v-9h6v9', 'M16 5V2.500'],
  aid: ['M16 4a12 12 0 1 0 .01 0z', 'M16 10v12', 'M10 16h12'],
  thali: ['M16 5a11 11 0 1 0 .01 0z', 'M16 10.500a5.500 5.500 0 1 0 .01 0z', 'M25 6l3-3'],
  kettle: ['M8 14h14l2 12H6z', 'M22 17l6-4', 'M10 14a6 7 0 0 1 10 0', 'M12 9.500a4 2 0 0 1 6 0'],
  fire: ['M16 4c6 6 9 10 9 15a9 9 0 0 1-18 0c0-3 1.500-5.500 4-8 .5 3 1.500 4 3 4.500-1-4 0-8 2-11.500z', 'M7 29h18'],
};

export function icon(name) {
  const paths = (PATHS[name] || []).map((d) => `<path pathLength="1" d="${d}"/>`).join('');
  return `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true">${paths}</svg>`;
}
