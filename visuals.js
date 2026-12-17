const paths = {
  cards: '<rect x="8" y="3" width="13" height="17" rx="2" transform="rotate(10 14 12)"/><path d="M5 6l-3 1 3 14 5-1M15 9v5m-2.5-2.5h5"/>',
  history: '<path d="M3 11a9 9 0 1 1 2.5 7M3 5v6h6m3-4v6l3 2"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
  book: '<path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zM17 10l5 5m-5 0 5-5"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  settings: '<path d="m10 2-.8 2.3-2.1 1.2-2.3-.4L2.7 9l1.6 1.9v2.2L2.7 15l2.1 3.9 2.3-.4 2.1 1.2.8 2.3h4l.8-2.3 2.1-1.2 2.3.4 2.1-3.9-1.6-1.9v-2.2L21.3 9l-2.1-3.9-2.3.4-2.1-1.2L14 2z"/><circle cx="12" cy="12" r="3.5"/>',
  hit: '<path d="M12 4v16M4 12h16"/>',
  stand: '<path d="M6.5 12V6a1.7 1.7 0 0 1 3.4 0v5-7.5a1.7 1.7 0 0 1 3.4 0V11 5a1.7 1.7 0 0 1 3.4 0v7-4.5A1.7 1.7 0 0 1 20 7.5V15a7 7 0 0 1-7 7c-3 0-5-1-7-4L2 12a1.9 1.9 0 0 1 3-2.2L8 13"/>',
  double: '<path d="M2.5 8a4 4 0 0 1 8 0c0 3-4.5 5.8-8 10h8m4-9 7 9m0-9-7 9"/>',
  split: '<path d="M12 21v-5Q12 11 5 5M3 10V3h7m2 13q0-5 7-11m2 5V3h-7"/>',
  surrender: '<path d="M5 22V4q4-3 8-1 4 2 7 0v10q-3 2-7 0t-8 1"/>',
  bulb: '<path d="M9 17c0-3-4-4-4-9a7 7 0 1 1 14 0c0 5-4 6-4 9zm1 4h4M10 9l2 2 2-2m-2 2v6"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  edit: '<path d="M15 5l4 4m-2-6 4 4L8 20l-5 1 1-5z"/>',
  replay: '<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/>'
};

export function icon(name) {
  return `<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

const suits = {
  S: ['spades', 'M0-11C-2-7-10-3-10 2c0 5 6 7 9 3q0 4-4 6H5Q1 9 1 5c3 4 9 2 9-3 0-5-8-9-10-13Z'],
  H: ['hearts', 'M0 10C-3 5-11 0-11-5c0-6 8-8 11-2 3-6 11-4 11 2C11 0 3 5 0 10Z'],
  D: ['diamonds', 'M0-12Q4-5 9 0 4 5 0 12-4 5-9 0-4-5 0-12Z'],
  C: ['clubs', 'M-3-1a5.7 5.7 0 1 1 6 0C13-6 14 9 5 7Q2 7 1 4q0 5 4 7H-5q4-2 4-7-1 3-4 3C-14 9-13-6-3-1Z']
};
const pipRows = {
  2: [0, 1], 3: [0, 0.5, 1], 4: [0, 1], 5: [0, 1],
  6: [0, 0.5, 1], 7: [0, 0.5, 1], 8: [0, 0.5, 1],
  9: [0, 1/3, 2/3, 1], 10: [0, 1/3, 2/3, 1]
};
const middle = { 5: [0.5], 7: [0.25], 8: [0.25, 0.75], 9: [0.5], 10: [1/6, 5/6] };

export function card(code, position = 0) {
  const style = `style="--pos:${position}"`;
  if (!code) return `<img class="card" ${style} src="art/back.svg" alt="Face-down card">`;
  const rank = code.slice(0, -1);
  const suit = code.at(-1);
  const [name, shape] = suits[suit];
  const ink = 'HD'.includes(suit) ? '#cc283a' : '#112829';
  const corner = `<text x="14" y="26" font-size="${rank === '10' ? 21 : 25}" font-family="Georgia,serif" font-weight="bold" text-anchor="middle">${rank}</text>
    <path d="${shape}" transform="translate(14 38) scale(.69)"/>`;
  let center;
  if ('KQJ'.includes(rank)) {
    center = `<image href="art/${rank}.svg" x="25" y="28" width="70" height="112"/>`;
  } else if (rank === 'A') {
    center = `<path d="${shape}" transform="translate(60 84) scale(2.65)"/>`;
  } else {
    const pip = (x, y) => `<path d="${shape}" transform="translate(${x} ${32 + 104*y}) rotate(${y > .5 ? 180 : 0}) scale(1.09)"/>`;
    center = pipRows[rank].map(y => rank < 4 ? pip(60, y) : pip(39, y) + pip(81, y)).join('');
    center += (middle[rank] || []).map(y => pip(60, y)).join('');
  }
  return `<svg ${style} viewBox="0 0 120 168" role="img" aria-label="${rank} of ${name}" class="card" fill="${ink}">
    ${corner}${center}<g transform="rotate(180 60 84)">${corner}</g></svg>`;
}

export function stack(amount, count = 1) {
  const color = ({1:'white', 5:'red', 10:'blue', 25:'green', 50:'purple'})[amount] || 'black';
  const edges = Array.from({length: count - 1}, (_, i) =>
    `<i style="--z:${i};--angle:${(i * 13) % 40}deg"></i>`).join('');
  return `<span class="stack ${color}" aria-hidden="true">${edges}<i style="--z:${count - 1}"><b>${amount}</b></i></span>`;
}
