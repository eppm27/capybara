// ---------- Flowers ----------
// The Flowers card under the spring: a meadow grows each day, the same on both phones and a little
// different every day and season. Pick up to nine, wrap them, add a tag, and they go to the other one,
// where they wait in a jar on the card until midnight (the next night, if they came in the evening, and
// longer if they're watered). Each flower given is pressed into their book, some mixes are secret
// bouquets with names of their own, and one stem can be sent back, into the giver's jar.

// Every flower there is: when it grows (any time, its own season, or now and then), and what it says.
const FLOWERS = [
  ['daisy', 'Daisy', 'any', 'you make me smile'], ['tulip', 'Tulip', 'any', 'I’m yours'],
  ['rose', 'Rose', 'any', 'I love you'], ['babys', 'Baby’s breath', 'any', 'always'],
  ['carnation', 'Carnation', 'any', 'you’re lovely'], ['forgetmenot', 'Forget-me-not', 'any', 'don’t forget me'],
  ['jasmine', 'Jasmine', 'any', 'stay a little longer'], ['orchid', 'Orchid', 'any', 'one of a kind'],
  ['sunflower', 'Sunflower', 'summer', 'you’re my sunshine'], ['frangipani', 'Frangipani', 'summer', 'summer with you'],
  ['cosmos', 'Cosmos', 'summer', 'you calm me'], ['lavender', 'Lavender', 'summer', 'thinking of you'],
  ['hibiscus', 'Hibiscus', 'summer', 'you’re gorgeous'], ['zinnia', 'Zinnia', 'summer', 'missing you'],
  ['lotus', 'Lotus', 'summer', 'my quiet place'], ['hydrangea', 'Hydrangea', 'summer', 'all my thanks'],
  ['chrysanthemum', 'Chrysanthemum', 'autumn', 'you make me laugh'], ['dahlia', 'Dahlia', 'autumn', 'forever yours'],
  ['aster', 'Aster', 'autumn', 'my favourite'], ['marigold', 'Marigold', 'autumn', 'warm thoughts'],
  ['poppy', 'Poppy', 'autumn', 'remember this day'], ['anemone', 'Anemone', 'autumn', 'see you soon'],
  ['camellia', 'Camellia', 'winter', 'longing for you'], ['wattle', 'Wattle', 'winter', 'home is you'],
  ['pansy', 'Pansy', 'winter', 'you’re on my mind'], ['snowdrop', 'Snowdrop', 'winter', 'hope'],
  ['hellebore', 'Hellebore', 'winter', 'through every winter'], ['paperwhite', 'Paperwhite', 'winter', 'a fresh start'],
  ['jacaranda', 'Jacaranda', 'spring', 'new beginnings'], ['cherry', 'Cherry blossom', 'spring', 'this moment with you'],
  ['peony', 'Peony', 'spring', 'happy together'], ['sweetpea', 'Sweet pea', 'spring', 'thank you'],
  ['daffodil', 'Daffodil', 'spring', 'here comes the sun'], ['bluebell', 'Bluebell', 'spring', 'always beside you'],
  ['waratah', 'Waratah', 'rare', 'brave heart'], ['clover', 'Four-leaf clover', 'rare', 'lucky me'],
  ['moonflower', 'Moonflower', 'rare', 'dream of me'], ['flannel', 'Flannel flower', 'rare', 'a soft place to land'],
].map(([kind, name, grows, says]) => ({ kind, name, grows, says }));
const flowerOf = (k) => FLOWERS.find((f) => f.kind === k) || FLOWERS[0];
const FLOWER_GROUPS = [['any', 'Any time'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter'], ['spring', 'Spring'], ['rare', 'Rare']];
// Hidden mixes: a bouquet with at least these many of each has a name of its own (the server keeps
// the same list, to know which ones have been found).
const FLOWER_SECRETS = [
  { name: 'Sunday morning', needs: { sunflower: 1, daisy: 1, babys: 1 }, hint: 'a bright, easy start to the day' },
  { name: 'Big romance', needs: { rose: 2, tulip: 1 }, hint: 'all the classics, twice over' },
  { name: 'Island holiday', needs: { frangipani: 2, cosmos: 1 }, hint: 'feels like a beach trip' },
  { name: 'Lavender fields', needs: { lavender: 3 }, hint: 'lots of one purple flower' },
  { name: 'Daydream', needs: { cosmos: 1, lavender: 1, babys: 1 }, hint: 'soft and dreamy' },
  { name: 'Just us', needs: { orchid: 1, jasmine: 2 }, hint: 'two little white stars and a pink orchid' },
  { name: 'By the spring', needs: { lotus: 1, hydrangea: 1 }, hint: 'a pink water flower and a cloud of blue' },
  { name: 'Moonlit walk', needs: { moonflower: 1, jasmine: 1 }, hint: 'two white flowers, one named for the moon' },
];
// A mix that makes more than one secret bouquet counts as one not found yet, if there is one (the
// server picks the same way).
const secretOfStems = (stems) => {
  const n = {};
  for (const s of stems) n[s.k] = (n[s.k] || 0) + 1;
  const hits = FLOWER_SECRETS.filter((x) => Object.entries(x.needs).every(([k, c]) => (n[k] || 0) >= c));
  return hits.find((x) => !foundSecrets.includes(x.name)) || hits[0] || null;
};
const WRAPS = {
  kraft: ['Kraft', '#ecd2ae', '#ddb98b'], blush: ['Blush', '#ffd9e4', '#ffc0d3'], lilac: ['Lilac', '#e6dafd', '#d4c2fa'],
  mint: ['Mint', '#d6f2e4', '#bfe7d3'], cream: ['Cream', '#fff3de', '#f5e2c0'],
};
const RIBBONS = { pink: ['Pink', '#f28bb0'], lavender: ['Lavender', '#a68ee6'], red: ['Red', '#d9506b'], cream: ['Cream', '#f6e7cf'] };
const STEMS_MAX = 9;
// Where each stem goes, in the order they're picked: [lean in degrees, stem length with the flower].
const STEM_SLOTS = [[0, 152], [-14, 140], [14, 140], [-6, 124], [7, 122], [-25, 128], [25, 128], [-2, 168], [3, 114]];
// A jar from before had room for a few more than a bouquet (stems sent back, tucked in at the edges).
STEM_SLOTS.push([-19, 108], [20, 106], [-10, 100]);

// Each flower, drawn flat and pastel like the rest of the spring, in a 60 by 60 box round (0, 0).
const petalsAround = (n, shape, turn = 0) => Array.from({ length: n }, (_, i) =>
  `<g transform="rotate(${turn + 360 * i / n})">${shape}</g>`).join('');
const pollen = (colour, ring) => `<circle r="6" fill="${colour}"/>` +
  petalsAround(9, `<circle cy="-5.5" r="1.2" fill="${ring}"/>`) + '<circle cx="-1" cy="-1" r="2" fill="#fff6c2"/>';
const whiteStar = petalsAround(6, '<path d="M0 0Q-9 -10 0 -23Q9 -10 0 0" fill="#fffef5" stroke="#cab983" stroke-width="1.35"/>');
const FLOWER_ART = {
  jasmine: '<path d="M-3 26Q-12 2 10 -25Q20 4 -3 26" fill="#8cbb88"/><path d="M0 13Q-16 18 -25 4Q-8 -1 0 13" fill="#64a58a"/>' +
    petalsAround(5, '<path d="M0 1C-6 -4 -9 -21 5 -24Q8 -10 0 1" fill="#fffdf3" stroke="#e9dbc7"/>') + pollen('#ffce68', '#ffec95'),
  orchid: '<path d="M0 4Q-18 -28 0 -26Q18 -28 0 4M0 1Q29 20 14 22Q6 22 0 1Q-8 26 -17 20Q-25 14 0 1" fill="#db87bf"/>' +
    '<path d="M0 2C-3 -18 -27 -22 -26 -4Q-25 14 0 2C25 14 30 1 24 -11Q16 -24 0 2" fill="#ffc1e0" stroke="#e596c5"/>' +
    '<path d="M-9 4Q-9 -4 0 4Q9 -4 9 4L6 10Q0 23 -6 10Z" fill="#bd4783"/><ellipse rx="5" ry="4" fill="#ffde7c"/>',
  lotus: '<ellipse cy="15" rx="25" ry="6" fill="#77b59b"/><path d="M0 15Q-23 16 -28 -7Q-4 -6 0 15Q4 -6 28 -7Q23 16 0 15" fill="#e6739b"/>' +
    '<path d="M0 15Q-20 6 -17 -17Q2 -10 0 15Q-2 -10 17 -17Q20 6 0 15" fill="#ff9fbf"/><path d="M0 15Q-19 0 0 -26Q19 0 0 15" fill="#ffd4df"/>' +
    '<ellipse cy="9" rx="7" ry="4" fill="#ffd169"/><path d="M0 17Q-14 16 -18 3Q-3 2 0 15Q3 2 18 3Q14 16 0 17" fill="#ffb4ca"/>',
  hydrangea: [[-8,-15],[7,-15],[16,-4],[-17,-2],[-12,12],[12,11],[0,17],[-6,0],[5,2]].map(([x,y],i) =>
    `<g transform="translate(${x} ${y}) rotate(${i*31})" fill="${['#92b3ed','#bcb9f7','#a4d6f4'][i%3]}">` +
    petalsAround(4, '<ellipse cy="-5" rx="4.6" ry="5.5" stroke="#e0ebff" stroke-width=".7"/>') + '<circle r="2.3" fill="#fff6cf"/></g>').join(''),
  poppy: petalsAround(4, '<path d="M0 5C-22 -2 -18 -26 -6 -23Q0 -27 8 -23C19 -24 23 -1 0 5" fill="#ff816f" stroke="#eb635e"/><ellipse cy="-6" rx="5" ry="7" fill="#d84e59"/>', 20) +
    pollen('#563e57', '#392e42'),
  anemone: petalsAround(8, '<path d="M0 2C-11 -5 -11 -22 0 -24C11 -22 11 -5 0 2" fill="#cbadff" stroke="#ae8cda"/><ellipse cy="-8" rx="3" ry="7" fill="#f9defc"/>') +
    '<circle r="9" fill="#69558c"/>' + petalsAround(15, '<circle cy="-9" r="1.25" fill="#755b8e"/>') + pollen('#433c62', '#b288cc'),
  hellebore: petalsAround(5, '<path d="M0 5C-15 0 -17 -19 -1 -25Q19 -18 0 5" fill="#b65c89" stroke="#984475"/><path d="M0 -1Q-10 -7 -3 -19Q8 -13 0 -1" fill="#dd90ad"/><circle cy="-13" r="1" fill="#a0476c"/>') +
    petalsAround(10, '<ellipse cy="-7" rx="1.5" ry="4" fill="#fff0b6"/>') + pollen('#b2c766', '#f7de8d'),
  paperwhite: [[-10,-10],[12,-5],[-2,12]].map(([x,y]) =>
    `<g transform="translate(${x} ${y}) scale(.65)">` + whiteStar + pollen('#f4b94e', '#fff1a3') + '</g>').join(''),
  daffodil: petalsAround(6, '<path d="M0 5Q-15 -10 0 -26Q15 -10 0 5" fill="#ffe275" stroke="#ebb957"/>') +
    '<circle r="11" fill="#ff963e"/>' + petalsAround(9, '<circle cy="-9" r="3" fill="#ffb841"/>') + pollen('#ef863e', '#ffe36e'),
  bluebell: '<path d="M-5 28Q-10 -34 11 -21M-5 7Q-12 -7 -18 1M-6 -7Q4 -14 10 -4" fill="none" stroke="#75aa86" stroke-width="2.6"/>' +
    [[12,-21,-24],[11,-5,-15],[-18,0,18],[6,10,-20]].map(([x,y,r]) =>
      `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-9 12Q-7 -2 0 0Q7 -2 9 12L4 11L0 15L-4 11Z" fill="#858de9" stroke="#7470ca"/><path d="M-4 9Q-4 4 -1 3" stroke="#cdd9ff" fill="none" stroke-width="2"/></g>`).join(''),
  moonflower: '<circle r="24" fill="#c6bcf5"/>' + petalsAround(5, '<path d="M0 0L-14 -19Q-3 -21 0 -27Q5 -21 14 -19Z" fill="#fffdf8" stroke="#b3a5ed"/><path d="M0 0L-4 -12L0 -21L4 -12Z" fill="#d5ceff"/>') +
    pollen('#ffdc7a', '#d7dc8b'),
  flannel: petalsAround(10, '<path d="M0 0Q-8 -14 0 -27Q8 -14 0 0" fill="#fffef3" stroke="#cbd7bf"/><path d="M0 -26L-2 -20L2 -20Z" fill="#b8cfa6"/>') +
    '<circle r="9" fill="#a4b978"/>' + pollen('#c5d993', '#edf6bd'),
  daisy: "<g fill=\"#fffaf2\" stroke=\"#eadbd0\" stroke-width=\"1\"><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(0)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(36)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(72)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(108)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(144)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(180)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(216)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(252)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(288)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"5.5\" ry=\"11\" transform=\"rotate(324)\"/></g><circle r=\"8\" fill=\"#ffcf5c\" stroke=\"#f0b63e\" stroke-width=\"1.2\"/><circle cx=\"-2.5\" cy=\"-2.5\" r=\"2.2\" fill=\"#ffe7a3\"/>",
  tulip: "<path d=\"M-15 -8 Q-16 16 0 18 Q16 16 15 -8 Q9 2 4 -14 Q0 -4 -4 -14 Q-9 2 -15 -8Z\" fill=\"#ff9fb8\" stroke=\"#f08aa6\" stroke-width=\"1\"/><path d=\"M-5 -16 Q0 -24 5 -16 Q3 8 0 10 Q-3 8 -5 -16Z\" fill=\"#ffc2d3\"/><path d=\"M-10 4 Q-6 12 0 13\" fill=\"none\" stroke=\"#ffd6e1\" stroke-width=\"2\" stroke-linecap=\"round\"/>",
  rose: "<circle r=\"17\" fill=\"#f48aa4\" stroke=\"#e0718e\" stroke-width=\"1\"/><path d=\"M0 -2 a3 3 0 1 1 3 3 a6 6 0 1 1 -6 -6 a9 9 0 1 1 9 9 a12 12 0 0 1 -12 -8\" fill=\"none\" stroke=\"#c9536f\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><circle cx=\"-6\" cy=\"-9\" r=\"3\" fill=\"#f9adc0\"/>",
  sunflower: "<g fill=\"#ffc93c\" stroke=\"#f0ae22\" stroke-width=\"0.8\"><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(0)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(24)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(48)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(72)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(96)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(120)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(144)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(168)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(192)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(216)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(240)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(264)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(288)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(312)\"/><path d=\"M0 -9 Q6 -19 0 -28 Q-6 -19 0 -9Z\" transform=\"rotate(336)\"/></g><circle r=\"11\" fill=\"#8a5a3c\"/><g fill=\"#6b432c\"><circle cx=\"-4\" cy=\"-3\" r=\"1.4\"/><circle cx=\"3\" cy=\"-5\" r=\"1.4\"/><circle cx=\"5\" cy=\"2\" r=\"1.4\"/><circle cx=\"-1\" cy=\"4\" r=\"1.4\"/><circle cx=\"-6\" cy=\"3\" r=\"1.4\"/><circle cx=\"1\" cy=\"-1\" r=\"1.4\"/></g>",
  frangipani: "<g fill=\"#fffaf0\" stroke=\"#eadfca\" stroke-width=\"0.9\"><path d=\"M0 0 C-11 -4 -10 -25 2 -26 C12 -23 9 -6 0 0Z\" transform=\"rotate(0)\"/><path d=\"M0 0 C-11 -4 -10 -25 2 -26 C12 -23 9 -6 0 0Z\" transform=\"rotate(72)\"/><path d=\"M0 0 C-11 -4 -10 -25 2 -26 C12 -23 9 -6 0 0Z\" transform=\"rotate(144)\"/><path d=\"M0 0 C-11 -4 -10 -25 2 -26 C12 -23 9 -6 0 0Z\" transform=\"rotate(216)\"/><path d=\"M0 0 C-11 -4 -10 -25 2 -26 C12 -23 9 -6 0 0Z\" transform=\"rotate(288)\"/></g><g fill=\"#ffd36e\"><path d=\"M0 0 C-5 -2 -4 -12 1 -13 C6 -11 4 -3 0 0Z\" transform=\"rotate(0)\"/><path d=\"M0 0 C-5 -2 -4 -12 1 -13 C6 -11 4 -3 0 0Z\" transform=\"rotate(72)\"/><path d=\"M0 0 C-5 -2 -4 -12 1 -13 C6 -11 4 -3 0 0Z\" transform=\"rotate(144)\"/><path d=\"M0 0 C-5 -2 -4 -12 1 -13 C6 -11 4 -3 0 0Z\" transform=\"rotate(216)\"/><path d=\"M0 0 C-5 -2 -4 -12 1 -13 C6 -11 4 -3 0 0Z\" transform=\"rotate(288)\"/></g><circle r=\"2.6\" fill=\"#f2b93f\"/>",
  cosmos: "<g fill=\"#f7a6cf\" stroke=\"#e88bbb\" stroke-width=\"0.8\"><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(0)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(45)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(90)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(135)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(180)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(225)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(270)\"/><path d=\"M0 -6 C-9 -10 -9 -24 -4 -26 L0 -23 L4 -26 C9 -24 9 -10 0 -6Z\" transform=\"rotate(315)\"/></g><circle r=\"6\" fill=\"#ffd36e\" stroke=\"#f0b63e\" stroke-width=\"1\"/>",
  lavender: "<line x1=\"0\" y1=\"28\" x2=\"0\" y2=\"-24\" stroke=\"#7fb77e\" stroke-width=\"2\" stroke-linecap=\"round\"/><g fill=\"#a78bdc\"><ellipse cx=\"-3.5\" cy=\"20\" rx=\"3.4\" ry=\"4.4\"/><ellipse cx=\"3.5\" cy=\"16\" rx=\"3.4\" ry=\"4.4\"/><ellipse cx=\"-3.5\" cy=\"11\" rx=\"3.4\" ry=\"4.4\"/><ellipse cx=\"3.5\" cy=\"6\" rx=\"3.4\" ry=\"4.4\"/><ellipse cx=\"-3.5\" cy=\"1\" rx=\"3.4\" ry=\"4.4\"/><ellipse cx=\"3.5\" cy=\"-4\" rx=\"3.4\" ry=\"4.4\"/><ellipse cx=\"-3\" cy=\"-9\" rx=\"3\" ry=\"4\"/><ellipse cx=\"3\" cy=\"-14\" rx=\"3\" ry=\"4\"/></g><g fill=\"#c7b3f0\"><ellipse cx=\"-2.5\" cy=\"-19\" rx=\"2.6\" ry=\"3.4\"/><ellipse cx=\"1.5\" cy=\"-23\" rx=\"2.2\" ry=\"3\"/></g>",
  babys: "<g fill=\"none\" stroke=\"#8fbf8a\" stroke-width=\"1.3\" stroke-linecap=\"round\"><path d=\"M0 28 L0 4 L-12 -10\"/><path d=\"M0 4 L10 -14\"/><path d=\"M0 10 L-18 4\"/><path d=\"M0 12 L17 2\"/><path d=\"M-6 -2 L-3 -20\"/><path d=\"M5 -5 L18 -10\"/></g><g fill=\"#fffaf5\" stroke=\"#e3d6d2\" stroke-width=\"0.8\"><circle cx=\"-12\" cy=\"-10\" r=\"3.2\"/><circle cx=\"-15\" cy=\"-15\" r=\"2.6\"/><circle cx=\"-8\" cy=\"-14\" r=\"2.4\"/><circle cx=\"10\" cy=\"-14\" r=\"3.2\"/><circle cx=\"14\" cy=\"-19\" r=\"2.6\"/><circle cx=\"6\" cy=\"-19\" r=\"2.4\"/><circle cx=\"-18\" cy=\"4\" r=\"3\"/><circle cx=\"-21\" cy=\"-1\" r=\"2.4\"/><circle cx=\"17\" cy=\"2\" r=\"3\"/><circle cx=\"21\" cy=\"-3\" r=\"2.4\"/><circle cx=\"-3\" cy=\"-20\" r=\"3\"/><circle cx=\"0\" cy=\"-25\" r=\"2.4\"/><circle cx=\"18\" cy=\"-10\" r=\"2.6\"/><circle cx=\"2\" cy=\"-9\" r=\"2.2\"/></g>",
  carnation: "<circle cx=\"0.0\" cy=\"-13.0\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"7.6\" cy=\"-10.5\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"12.4\" cy=\"-4.0\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"12.4\" cy=\"4.0\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"7.6\" cy=\"10.5\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"0.0\" cy=\"13.0\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"-7.6\" cy=\"10.5\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"-12.4\" cy=\"4.0\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"-12.4\" cy=\"-4.0\" r=\"6\" fill=\"#ff8fab\"/><circle cx=\"-7.6\" cy=\"-10.5\" r=\"6\" fill=\"#ff8fab\"/><circle r=\"12\" fill=\"#ffb3c6\"/><circle cx=\"0.0\" cy=\"-6.0\" r=\"4\" fill=\"#ffc9d6\"/><circle cx=\"5.7\" cy=\"-1.9\" r=\"4\" fill=\"#ffc9d6\"/><circle cx=\"3.5\" cy=\"4.9\" r=\"4\" fill=\"#ffc9d6\"/><circle cx=\"-3.5\" cy=\"4.9\" r=\"4\" fill=\"#ffc9d6\"/><circle cx=\"-5.7\" cy=\"-1.9\" r=\"4\" fill=\"#ffc9d6\"/><circle r=\"3\" fill=\"#ff8fab\"/>",
  forgetmenot: "<g fill=\"none\" stroke=\"#8fbf8a\" stroke-width=\"1.3\"><path d=\"M0 28 L0 8 L-9 -4 M0 8 L8 -7 M0 14 L12 7 M0 16 L-11 9\"/></g><g transform=\"translate(-9 -6)\"><circle r=\"5.6\" fill=\"#8fc3f2\"/><path d=\"M0 0 L0 -6 M0 0 L5.7 -1.9 M0 0 L3.5 4.9 M0 0 L-3.5 4.9 M0 0 L-5.7 -1.9\" stroke=\"#ffffff\" stroke-width=\"1\"/><circle r=\"1.7\" fill=\"#ffe07a\"/></g><g transform=\"translate(8 -9)\"><circle r=\"5.6\" fill=\"#8fc3f2\"/><path d=\"M0 0 L0 -6 M0 0 L5.7 -1.9 M0 0 L3.5 4.9 M0 0 L-3.5 4.9 M0 0 L-5.7 -1.9\" stroke=\"#ffffff\" stroke-width=\"1\"/><circle r=\"1.7\" fill=\"#ffe07a\"/></g><g transform=\"translate(0 6)\"><circle r=\"5.6\" fill=\"#8fc3f2\"/><path d=\"M0 0 L0 -6 M0 0 L5.7 -1.9 M0 0 L3.5 4.9 M0 0 L-3.5 4.9 M0 0 L-5.7 -1.9\" stroke=\"#ffffff\" stroke-width=\"1\"/><circle r=\"1.7\" fill=\"#ffe07a\"/></g><g transform=\"translate(12 7)\"><circle r=\"5.6\" fill=\"#8fc3f2\"/><path d=\"M0 0 L0 -6 M0 0 L5.7 -1.9 M0 0 L3.5 4.9 M0 0 L-3.5 4.9 M0 0 L-5.7 -1.9\" stroke=\"#ffffff\" stroke-width=\"1\"/><circle r=\"1.7\" fill=\"#ffe07a\"/></g><g transform=\"translate(-11 9)\"><circle r=\"5.6\" fill=\"#8fc3f2\"/><path d=\"M0 0 L0 -6 M0 0 L5.7 -1.9 M0 0 L3.5 4.9 M0 0 L-3.5 4.9 M0 0 L-5.7 -1.9\" stroke=\"#ffffff\" stroke-width=\"1\"/><circle r=\"1.7\" fill=\"#ffe07a\"/></g><g transform=\"translate(-1 -17)\"><circle r=\"5.6\" fill=\"#8fc3f2\"/><path d=\"M0 0 L0 -6 M0 0 L5.7 -1.9 M0 0 L3.5 4.9 M0 0 L-3.5 4.9 M0 0 L-5.7 -1.9\" stroke=\"#ffffff\" stroke-width=\"1\"/><circle r=\"1.7\" fill=\"#ffe07a\"/></g>",
  hibiscus: "<path d=\"M0 0 C-14 -6 -12 -26 0 -25 C12 -26 14 -6 0 0Z\" fill=\"#ff6f8e\" stroke=\"#ea5577\" stroke-width=\"0.8\" transform=\"rotate(0)\"/><path d=\"M0 0 C-14 -6 -12 -26 0 -25 C12 -26 14 -6 0 0Z\" fill=\"#ff6f8e\" stroke=\"#ea5577\" stroke-width=\"0.8\" transform=\"rotate(72)\"/><path d=\"M0 0 C-14 -6 -12 -26 0 -25 C12 -26 14 -6 0 0Z\" fill=\"#ff6f8e\" stroke=\"#ea5577\" stroke-width=\"0.8\" transform=\"rotate(144)\"/><path d=\"M0 0 C-14 -6 -12 -26 0 -25 C12 -26 14 -6 0 0Z\" fill=\"#ff6f8e\" stroke=\"#ea5577\" stroke-width=\"0.8\" transform=\"rotate(216)\"/><path d=\"M0 0 C-14 -6 -12 -26 0 -25 C12 -26 14 -6 0 0Z\" fill=\"#ff6f8e\" stroke=\"#ea5577\" stroke-width=\"0.8\" transform=\"rotate(288)\"/><circle r=\"5\" fill=\"#b8335a\"/><path d=\"M0 0 L9 -15\" stroke=\"#ffd36e\" stroke-width=\"2\" stroke-linecap=\"round\"/><circle cx=\"9\" cy=\"-16\" r=\"2.2\" fill=\"#ffd36e\"/>",
  zinnia: "<ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(0)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(30)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(60)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(90)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(120)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(150)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(180)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(210)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(240)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(270)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(300)\"/><ellipse cx=\"0\" cy=\"-15\" rx=\"4.2\" ry=\"9\" fill=\"#ff9a62\" transform=\"rotate(330)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(22)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(67)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(112)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(157)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(202)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(247)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(292)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"3.6\" ry=\"6\" fill=\"#ffb27f\" transform=\"rotate(337)\"/><circle r=\"4.5\" fill=\"#ffd36e\"/><circle cx=\"-1.5\" cy=\"-1\" r=\"0.9\" fill=\"#e8a33a\"/><circle cx=\"1.6\" cy=\"1\" r=\"0.9\" fill=\"#e8a33a\"/>",
  chrysanthemum: "<ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(0)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(22.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(45)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(67.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(90)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(112.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(135)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(157.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(180)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(202.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(225)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(247.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(270)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(292.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(315)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.7\" ry=\"12\" fill=\"#ffc857\" transform=\"rotate(337.5)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(18)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(54)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(90)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(126)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(162)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(198)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(234)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(270)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(306)\"/><ellipse cx=\"0\" cy=\"-8\" rx=\"2.5\" ry=\"8\" fill=\"#ffdb85\" transform=\"rotate(342)\"/><circle r=\"3.6\" fill=\"#f0a92e\"/>",
  dahlia: "<path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(0)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(30)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(60)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(90)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(120)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(150)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(180)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(210)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(240)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(270)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(300)\"/><path d=\"M0 -6 Q4.5 -16 0 -27 Q-4.5 -16 0 -6Z\" fill=\"#e8578a\" transform=\"rotate(330)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(15)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(45)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(75)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(105)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(135)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(165)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(195)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(225)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(255)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(285)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(315)\"/><path d=\"M0 -3 Q3.4 -11 0 -18 Q-3.4 -11 0 -3Z\" fill=\"#f27fa6\" transform=\"rotate(345)\"/><circle r=\"4\" fill=\"#f9b3cb\"/>",
  aster: "<ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(0)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(22.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(45)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(67.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(90)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(112.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(135)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(157.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(180)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(202.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(225)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(247.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(270)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(292.5)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(315)\"/><ellipse cx=\"0\" cy=\"-14\" rx=\"2.3\" ry=\"10.5\" fill=\"#b49af0\" transform=\"rotate(337.5)\"/><circle r=\"6.5\" fill=\"#ffcf5c\" stroke=\"#f0b63e\" stroke-width=\"1\"/>",
  marigold: "<circle r=\"15\" fill=\"#ff9f3d\"/><circle cx=\"0.0\" cy=\"-13.0\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"7.6\" cy=\"-10.5\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"12.4\" cy=\"-4.0\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"12.4\" cy=\"4.0\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"7.6\" cy=\"10.5\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"0.0\" cy=\"13.0\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"-7.6\" cy=\"10.5\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"-12.4\" cy=\"4.0\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"-12.4\" cy=\"-4.0\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"-7.6\" cy=\"-10.5\" r=\"5.5\" fill=\"#ffaa4f\"/><circle cx=\"3.0\" cy=\"-5.2\" r=\"4\" fill=\"#ffbe63\"/><circle cx=\"6.0\" cy=\"-0.0\" r=\"4\" fill=\"#ffbe63\"/><circle cx=\"3.0\" cy=\"5.2\" r=\"4\" fill=\"#ffbe63\"/><circle cx=\"-3.0\" cy=\"5.2\" r=\"4\" fill=\"#ffbe63\"/><circle cx=\"-6.0\" cy=\"0.0\" r=\"4\" fill=\"#ffbe63\"/><circle cx=\"-3.0\" cy=\"-5.2\" r=\"4\" fill=\"#ffbe63\"/><circle r=\"3\" fill=\"#e8771e\"/>",
  camellia: "<circle cx=\"0.0\" cy=\"-10.5\" r=\"9.5\" fill=\"#f58fb1\" stroke=\"#e97aa0\" stroke-width=\"0.8\"/><circle cx=\"9.1\" cy=\"-5.3\" r=\"9.5\" fill=\"#f58fb1\" stroke=\"#e97aa0\" stroke-width=\"0.8\"/><circle cx=\"9.1\" cy=\"5.2\" r=\"9.5\" fill=\"#f58fb1\" stroke=\"#e97aa0\" stroke-width=\"0.8\"/><circle cx=\"0.0\" cy=\"10.5\" r=\"9.5\" fill=\"#f58fb1\" stroke=\"#e97aa0\" stroke-width=\"0.8\"/><circle cx=\"-9.1\" cy=\"5.3\" r=\"9.5\" fill=\"#f58fb1\" stroke=\"#e97aa0\" stroke-width=\"0.8\"/><circle cx=\"-9.1\" cy=\"-5.3\" r=\"9.5\" fill=\"#f58fb1\" stroke=\"#e97aa0\" stroke-width=\"0.8\"/><circle cx=\"2.9\" cy=\"-4.0\" r=\"6.5\" fill=\"#f9b0c8\"/><circle cx=\"4.8\" cy=\"1.5\" r=\"6.5\" fill=\"#f9b0c8\"/><circle cx=\"0.0\" cy=\"5.0\" r=\"6.5\" fill=\"#f9b0c8\"/><circle cx=\"-4.8\" cy=\"1.5\" r=\"6.5\" fill=\"#f9b0c8\"/><circle cx=\"-2.9\" cy=\"-4.0\" r=\"6.5\" fill=\"#f9b0c8\"/><circle r=\"3.6\" fill=\"#ffd36e\"/>",
  wattle: "<path d=\"M-2 28 Q0 6 -6 -12 M0 10 Q8 2 14 -8 M-1 0 Q-12 -4 -18 -2\" fill=\"none\" stroke=\"#8fbf8a\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><circle cx=\"-6\" cy=\"-14\" r=\"4.6\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"-1\" cy=\"-21\" r=\"3.8\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"-10\" cy=\"-6\" r=\"4\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"14\" cy=\"-9\" r=\"4.6\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"9\" cy=\"-16\" r=\"3.8\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"18\" cy=\"-2\" r=\"3.6\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"-18\" cy=\"-3\" r=\"4.2\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"-14\" cy=\"4\" r=\"3.6\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"5\" cy=\"-3\" r=\"4\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/><circle cx=\"-3\" cy=\"-6\" r=\"3.4\" fill=\"#ffd84d\" stroke=\"#f0c02f\" stroke-width=\"0.9\"/>",
  pansy: "<ellipse cx=\"-7\" cy=\"-10\" rx=\"10\" ry=\"11\" fill=\"#7d63c9\"/><ellipse cx=\"7\" cy=\"-10\" rx=\"10\" ry=\"11\" fill=\"#8a71d6\"/><ellipse cx=\"-12\" cy=\"3\" rx=\"9\" ry=\"8\" fill=\"#b49af0\"/><ellipse cx=\"12\" cy=\"3\" rx=\"9\" ry=\"8\" fill=\"#b49af0\"/><ellipse cx=\"0\" cy=\"10\" rx=\"11\" ry=\"10\" fill=\"#ffd84d\"/><path d=\"M0 2 L-4 12 M0 2 L0 14 M0 2 L4 12\" stroke=\"#5b3f9e\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><circle cy=\"2\" r=\"2.6\" fill=\"#fff3a8\"/>",
  snowdrop: "<path d=\"M-6 30 Q-8 -8 4 -16 L9 -13\" fill=\"none\" stroke=\"#7fb77e\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M-6 16 Q-14 8 -16 -2\" fill=\"none\" stroke=\"#9fd18f\" stroke-width=\"3\" stroke-linecap=\"round\"/><g fill=\"#ffffff\" stroke=\"#b9cbbf\" stroke-width=\"1.2\"><ellipse cx=\"5\" cy=\"0\" rx=\"5\" ry=\"11\" transform=\"rotate(14 5 0)\"/><ellipse cx=\"15\" cy=\"0\" rx=\"5\" ry=\"11\" transform=\"rotate(-14 15 0)\"/><ellipse cx=\"10\" cy=\"2\" rx=\"4.5\" ry=\"11\"/></g><circle cx=\"10\" cy=\"-10\" r=\"3\" fill=\"#9fd18f\"/><path d=\"M8 10 Q10 12 12 10\" fill=\"none\" stroke=\"#9fd18f\" stroke-width=\"1.4\"/>",
  jacaranda: "<path d=\"M-20 -18 Q0 -22 8 -6 Q14 8 10 26 M2 -16 Q-4 0 -8 14\" fill=\"none\" stroke=\"#8a6f5a\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><ellipse cx=\"-18\" cy=\"-14\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"-13\" cy=\"-12\" rx=\"3.3\" ry=\"4.4\" fill=\"#c4aef2\"/><ellipse cx=\"-8\" cy=\"-15\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"-3\" cy=\"-12\" rx=\"3.3\" ry=\"4.4\" fill=\"#b99cf0\"/><ellipse cx=\"5\" cy=\"-10\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"10\" cy=\"-4\" rx=\"3.3\" ry=\"4.4\" fill=\"#c4aef2\"/><ellipse cx=\"14\" cy=\"2\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"12\" cy=\"9\" rx=\"3.3\" ry=\"4.4\" fill=\"#b99cf0\"/><ellipse cx=\"6\" cy=\"4\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"-3\" cy=\"-4\" rx=\"3.3\" ry=\"4.4\" fill=\"#c4aef2\"/><ellipse cx=\"-6\" cy=\"4\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"-9\" cy=\"11\" rx=\"3.3\" ry=\"4.4\" fill=\"#b99cf0\"/><ellipse cx=\"-12\" cy=\"-6\" rx=\"3.3\" ry=\"4.4\" fill=\"#a98be8\"/><ellipse cx=\"1\" cy=\"-20\" rx=\"3.3\" ry=\"4.4\" fill=\"#c4aef2\"/>",
  cherry: "<path d=\"M0 0 C-9 -4 -10 -20 -3.5 -23 L0 -19 L3.5 -23 C10 -20 9 -4 0 0Z\" fill=\"#ffd6e3\" stroke=\"#f5b3c8\" stroke-width=\"0.9\" transform=\"rotate(0)\"/><path d=\"M0 0 C-9 -4 -10 -20 -3.5 -23 L0 -19 L3.5 -23 C10 -20 9 -4 0 0Z\" fill=\"#ffd6e3\" stroke=\"#f5b3c8\" stroke-width=\"0.9\" transform=\"rotate(72)\"/><path d=\"M0 0 C-9 -4 -10 -20 -3.5 -23 L0 -19 L3.5 -23 C10 -20 9 -4 0 0Z\" fill=\"#ffd6e3\" stroke=\"#f5b3c8\" stroke-width=\"0.9\" transform=\"rotate(144)\"/><path d=\"M0 0 C-9 -4 -10 -20 -3.5 -23 L0 -19 L3.5 -23 C10 -20 9 -4 0 0Z\" fill=\"#ffd6e3\" stroke=\"#f5b3c8\" stroke-width=\"0.9\" transform=\"rotate(216)\"/><path d=\"M0 0 C-9 -4 -10 -20 -3.5 -23 L0 -19 L3.5 -23 C10 -20 9 -4 0 0Z\" fill=\"#ffd6e3\" stroke=\"#f5b3c8\" stroke-width=\"0.9\" transform=\"rotate(288)\"/><circle r=\"3.4\" fill=\"#f27fa6\"/><circle cx=\"3.8\" cy=\"-5.3\" r=\"1.2\" fill=\"#e0577f\"/><circle cx=\"6.2\" cy=\"2.0\" r=\"1.2\" fill=\"#e0577f\"/><circle cx=\"0.0\" cy=\"6.5\" r=\"1.2\" fill=\"#e0577f\"/><circle cx=\"-6.2\" cy=\"2.0\" r=\"1.2\" fill=\"#e0577f\"/><circle cx=\"-3.8\" cy=\"-5.3\" r=\"1.2\" fill=\"#e0577f\"/>",
  peony: "<circle r=\"17\" fill=\"#ffb0c8\"/><circle cx=\"0.0\" cy=\"-13.0\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"9.2\" cy=\"-9.2\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"13.0\" cy=\"-0.0\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"9.2\" cy=\"9.2\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"0.0\" cy=\"13.0\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"-9.2\" cy=\"9.2\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"-13.0\" cy=\"0.0\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"-9.2\" cy=\"-9.2\" r=\"7\" fill=\"#ff9fbc\"/><circle cx=\"3.5\" cy=\"-6.1\" r=\"5.5\" fill=\"#ffc2d4\"/><circle cx=\"7.0\" cy=\"-0.0\" r=\"5.5\" fill=\"#ffc2d4\"/><circle cx=\"3.5\" cy=\"6.1\" r=\"5.5\" fill=\"#ffc2d4\"/><circle cx=\"-3.5\" cy=\"6.1\" r=\"5.5\" fill=\"#ffc2d4\"/><circle cx=\"-7.0\" cy=\"0.0\" r=\"5.5\" fill=\"#ffc2d4\"/><circle cx=\"-3.5\" cy=\"-6.1\" r=\"5.5\" fill=\"#ffc2d4\"/><circle r=\"4\" fill=\"#ffd9e4\"/>",
  sweetpea: "<path d=\"M2 26 Q4 14 0 8 M4 18 Q14 16 14 8 Q14 3 10 4\" fill=\"none\" stroke=\"#7fb77e\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><ellipse cx=\"0\" cy=\"-7\" rx=\"15\" ry=\"13\" fill=\"#e9a6f0\" stroke=\"#d98fe2\" stroke-width=\"0.8\"/><ellipse cx=\"-5\" cy=\"5\" rx=\"8\" ry=\"7\" fill=\"#f2c4f5\" transform=\"rotate(-20 -5 5)\"/><ellipse cx=\"4\" cy=\"7\" rx=\"5.5\" ry=\"4.2\" fill=\"#fbe3fc\"/><path d=\"M-8 -12 Q0 -16 8 -12\" fill=\"none\" stroke=\"#f6d3f8\" stroke-width=\"2\" stroke-linecap=\"round\"/>",
  waratah: "<path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(-75)\"/><path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(-23.5714)\"/><path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(27.8571)\"/><path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(79.2857)\"/><path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(130.714)\"/><path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(182.143)\"/><path d=\"M0 6 Q6 16 3 27 Q-2 16 0 6Z\" fill=\"#c92f42\" transform=\"rotate(233.571)\"/><ellipse cx=\"0\" cy=\"-5\" rx=\"11\" ry=\"15\" fill=\"#e2445a\"/><circle cx=\"-5\" cy=\"-14\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"0\" cy=\"-16\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"5\" cy=\"-14\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"-7\" cy=\"-8\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"-2\" cy=\"-9\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"3\" cy=\"-9\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"7\" cy=\"-7\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"-6\" cy=\"-2\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"-1\" cy=\"-3\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"4\" cy=\"-2\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"-3\" cy=\"4\" r=\"2.1\" fill=\"#ff8594\"/><circle cx=\"2\" cy=\"4\" r=\"2.1\" fill=\"#ff8594\"/>",
  clover: "<path d=\"M0 2 Q7 14 3 28\" fill=\"none\" stroke=\"#5fae5c\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M0 0 C-2 -6 -12 -8 -12 -14 C-12 -20 -4 -21 0 -15 C4 -21 12 -20 12 -14 C12 -8 2 -6 0 0Z\" fill=\"#7cc47a\" stroke=\"#5fae5c\" stroke-width=\"1\" transform=\"rotate(45)\"/><path d=\"M0 0 C-2 -6 -12 -8 -12 -14 C-12 -20 -4 -21 0 -15 C4 -21 12 -20 12 -14 C12 -8 2 -6 0 0Z\" fill=\"#7cc47a\" stroke=\"#5fae5c\" stroke-width=\"1\" transform=\"rotate(135)\"/><path d=\"M0 0 C-2 -6 -12 -8 -12 -14 C-12 -20 -4 -21 0 -15 C4 -21 12 -20 12 -14 C12 -8 2 -6 0 0Z\" fill=\"#7cc47a\" stroke=\"#5fae5c\" stroke-width=\"1\" transform=\"rotate(225)\"/><path d=\"M0 0 C-2 -6 -12 -8 -12 -14 C-12 -20 -4 -21 0 -15 C4 -21 12 -20 12 -14 C12 -8 2 -6 0 0Z\" fill=\"#7cc47a\" stroke=\"#5fae5c\" stroke-width=\"1\" transform=\"rotate(315)\"/><circle r=\"2\" fill=\"#5fae5c\"/>",
};
const flowerSvg = (k, size, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="-30 -30 60 60" aria-hidden="true">${FLOWER_ART[k] || ''}</svg>`;
const LADYBIRD = '<g transform="rotate(30)"><circle cx="0" cy="-6" r="3.2" fill="#3b2a2f"/><ellipse rx="7" ry="6.5" fill="#e8484f"/><line x1="0" y1="-6" x2="0" y2="6.5" stroke="#3b2a2f" stroke-width="1"/><circle cx="-3.5" cy="-1" r="1.4" fill="#3b2a2f"/><circle cx="3.5" cy="-1" r="1.4" fill="#3b2a2f"/><circle cx="-3" cy="3.5" r="1.4" fill="#3b2a2f"/><circle cx="3" cy="3.5" r="1.4" fill="#3b2a2f"/></g>';
const SPARK = 'M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6Z';

// The jar's mouth: how high its rim is, and how far either side of the middle a stem can lean out of it.
const JAR_RIM = 166, JAR_MOUTH = 30;
// A bouquet as a picture. Wrapped (as it's made): paper behind and in front, a bow where the stems
// meet. In a jar (once it's arrived): the stems stand in water, drooping a little if they're thirsty.
// Each flower carries data-i, so a tap on it can say which.
const bouquetSvg = ({ stems, paper, ribbon, jar = false, droop = false, popLast = false, waterLow = false, tappable = false, tagged = false }) => {
  const H = jar ? 252 : 220, tie = jar ? 222 : 190, extra = jar ? 20 : 0;
  const [, back, front] = WRAPS[paper] || WRAPS.blush;
  const bow = (RIBBONS[ribbon] || RIBBONS.pink)[1];
  const order = stems.map((s, i) => i).sort((a, b) => STEM_SLOTS[b][1] - STEM_SLOTS[a][1]);
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 354 ${H}" width="354" height="${H}" role="img" aria-label="${stems.length ? `A bouquet of ${stems.map((s) => flowerOf(s.k).name.toLowerCase()).join(', ')}` : 'An empty bouquet'}">`;
  if (!jar) out += `<path d="M92 58 L130 84 L177 52 L224 84 L262 58 L188 196 L166 196 Z" fill="${back}"/><path d="M166 196 L156 216 L198 216 L188 196 Z" fill="${back}"/>`;
  for (const i of order) {
    const s = stems[i];
    let [lean, len] = STEM_SLOTS[i];
    len += extra;
    let nod = 0;
    if (droop) { lean = lean * 1.8 + (lean < 0 ? -7 : 7) + (i === 0 ? 9 : 0); len -= 16; nod = lean < 0 ? -24 : 24; }
    const reach = len - 27;
    const name = flowerOf(s.k).name.toLowerCase();
    const tap = tappable ? ` role="button" tabindex="0" aria-label="${name}"` : '';
    // In a jar, a stem that leans further than the mouth allows (thirsty ones flop) bends over the rim
    // instead of going through the glass.
    const a = (lean * Math.PI) / 180, up = tie - JAR_RIM, cross = Math.tan(a) * up;
    const rimX = Math.max(-JAR_MOUTH, Math.min(JAR_MOUTH, cross));
    let headX = Math.sin(a) * reach, headY = -Math.cos(a) * reach, bend = '';
    if (jar && rimX !== cross) {
      const left = Math.max(0, reach - Math.hypot(rimX, up));
      headX = rimX + Math.sin(a) * left; headY = -up - Math.cos(a) * left;
      bend = ` L${rimX.toFixed(1)} ${-up}`;
    }
    out += `<g transform="translate(177 ${tie})"><path d="M0 0${bend} L${headX.toFixed(1)} ${headY.toFixed(1)}" fill="none" stroke="${droop ? '#93b88a' : '#7fb77e'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<g transform="translate(${headX.toFixed(1)} ${headY.toFixed(1)}) rotate(${lean + nod})" data-i="${i}"${tap}><g class="${popLast && i === stems.length - 1 ? 'bloom-pop' : ''}">`
      + `<svg x="-27" y="-27" width="54" height="54" viewBox="-30 -30 60 60">${FLOWER_ART[s.k] || ''}</svg>`
      + (s.b ? `<g transform="translate(9 -17) scale(.8)">${LADYBIRD}</g>` : '')
      + '</g></g></g>';
  }
  if (jar) {
    out += `<rect x="137" y="168" width="80" height="76" rx="18" fill="#e6f4f7" fill-opacity=".78" stroke="#c3dfe5" stroke-width="2"/>`
      + `<rect x="141" y="${waterLow ? 222 : 196}" width="72" height="${waterLow ? 18 : 44}" rx="14" fill="#a9d8e3" fill-opacity=".75"/>`
      + `<rect x="131" y="160" width="92" height="12" rx="6" fill="#ddeff3" stroke="#c3dfe5" stroke-width="2"/>`
      + '<path d="M149 182 L149 226" stroke="#fff" stroke-opacity=".8" stroke-width="4" stroke-linecap="round"/>'
      + `<g transform="translate(177 168)"><ellipse cx="-9" cy="-2" rx="9" ry="5" fill="${bow}" transform="rotate(-20 -9 -2)"/><ellipse cx="9" cy="-2" rx="9" ry="5" fill="${bow}" transform="rotate(20 9 -2)"/><circle r="3.6" fill="${bow}"/></g>`;
  } else {
    out += `<path d="M108 112 L145 130 L177 114 L209 130 L246 112 L189 198 L165 198 Z" fill="${front}"/>`
      + '<path d="M120 118 L145 130 L150 127" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>'
      + `<ellipse cx="165" cy="191" rx="12" ry="7" fill="${bow}" transform="rotate(-20 165 191)"/><ellipse cx="189" cy="191" rx="12" ry="7" fill="${bow}" transform="rotate(20 189 191)"/>`
      + `<path d="M175 195 L167 214 L173 211 Z" fill="${bow}"/><path d="M179 195 L188 213 L182 211 Z" fill="${bow}"/>`
      + `<circle cx="177" cy="193" r="5" fill="${bow}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>`;
    // A little paper tag on a string from the bow, when there's a message with them.
    if (tagged) {
      out += '<path d="M181 196 Q190 206 202 207" fill="none" stroke="#c9b39e" stroke-width="1.4" stroke-linecap="round"/>'
        + '<g transform="translate(212 207) rotate(12)"><path d="M14 -9 H-10 L-16 0 L-10 9 H14 Z" fill="#fffaf2" stroke="#e5d3c2" stroke-width="1.4" stroke-linejoin="round"/>'
        + '<circle cx="-10" cy="0" r="1.8" fill="#e5d3c2"/><path d="M-4 -2.5 H9 M-4 2.5 H5" stroke="#e0b9c6" stroke-width="1.6" stroke-linecap="round"/></g>';
    }
  }
  return `${out}</svg>`;
};
// What a bouquet says: what each kind of flower in it means, in the order they were picked.
// What a bouquet says, flower by flower. While picking it's one line (the first three, then …); in the
// jar it's all of it, as the one it's for should read every word.
const bouquetSays = (stems, all = false) => {
  const said = [];
  for (const s of stems) { const w = flowerOf(s.k).says; if (!said.includes(w)) said.push(w); }
  const shown = all ? said : said.slice(0, 3);
  return said.length ? `It says: ${shown.join(' · ')}${said.length > shown.length ? ' …' : ''}` : 'Each flower says something';
};

// ---------- The day's meadow ----------
const dayString = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayAfter = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const midnightAfter = (ms) => { const d = new Date(ms); d.setHours(24, 0, 0, 0); return d.getTime(); };
// The seasons, the Australian way.
const seasonOf = (d) => { const m = d.getMonth(); return m === 11 || m <= 1 ? 'summer' : m <= 4 ? 'autumn' : m <= 7 ? 'winter' : 'spring'; };
// The meadow's spots, left to right: where a flower's head is and how big.
const MEADOW_SPOTS = [[40, 66, 44], [84, 36, 34], [122, 84, 44], [164, 24, 34], [200, 62, 44], [242, 34, 34], [280, 78, 44],
  [322, 28, 34], [360, 68, 44], [404, 14, 40], [444, 52, 44], [482, 28, 34], [518, 74, 44], [556, 38, 34],
  [594, 80, 44], [632, 26, 34], [668, 64, 44], [704, 34, 34], [740, 72, 44], [776, 28, 34], [810, 68, 44]];
// Today's meadow: four any-time flowers and five of the season's, each in a little patch;
// about one day in five a rare one grows too (and always, the day after the bee leaves a seed). The
// same day grows the same meadow on both phones; only the bee's seed is your own.
const meadowFor = (date, seeded) => {
  const day = dayString(date), season = seasonOf(date);
  let s = 0;
  for (const ch of `${day} meadow`) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const of = (g) => FLOWERS.filter((f) => f.grows === g).map((f) => f.kind);
  const kinds = shuffle([...shuffle(of('any')).slice(0, 4), ...shuffle(of(season)).slice(0, 5)]);
  const rareRoll = rnd(), rareKind = shuffle(of('rare'))[0], bugRoll = rnd();
  const rare = rareRoll < 0.2 || seeded ? rareKind : null;
  const counts = kinds.map(() => 2);
  // Leave the centre spot for the bee. A seed on one phone mustn't move
  // the other twenty stems on the other phone.
  for (let n = MEADOW_SPOTS.length - 1 - counts.length * 2; n > 0; n--) counts[Math.floor(rnd() * counts.length)] += 1;
  const order = [];
  kinds.forEach((k, i) => { for (let c = 0; c < counts[i]; c++) order.push(k); });
  order.splice(10, 0, rare || order[9]);
  const spots = MEADOW_SPOTS.map(([x, y, size], i) => ({ id: `${day}-${i}`, k: order[i], x, y, size, rare: order[i] === rare }));
  // Some days a ladybird is sitting on one of them; whoever picks that one takes it along.
  const bugAt = bugRoll < 0.5 ? spots[Math.floor(bugRoll * 2 * spots.length)] : null;
  if (bugAt && !bugAt.rare) bugAt.bug = true;
  return { day, season, spots };
};

// ---------- Making a bouquet ----------
const bloomDialog = document.getElementById('bloom');
const bloomArt = document.getElementById('bloom-art');
const bloomChip = document.getElementById('bloom-chip');
const bloomSays = document.getElementById('bloom-says');
const bloomTrack = document.getElementById('bloom-track');
const bloomNote = document.getElementById('bloom-note');
const bloomTag = document.getElementById('bloom-tag');
const bloomSend = document.getElementById('bloom-send');
const bloomEmpty = document.getElementById('bloom-empty');
const bloomMore = document.getElementById('bloom-more');
// The hint to swipe goes once the meadow's been swiped.
bloomTrack.parentElement.addEventListener('scroll', (e) => { bloomMore.classList.toggle('gone', e.currentTarget.scrollLeft > 24); }, { passive: true });
// Done on the tag just puts the keyboard away.
bloomTag.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); bloomTag.blur(); } });
let bloom = { stems: [], paper: 'blush', ribbon: 'pink', popLast: false, meadow: null, bee: true };
// While a bouquet's flying off (it can't be sent twice, or the box opened again mid-flight).
let sendingOff = false;
// What's been picked and sent today is gone from the meadow until midnight.
// What's been picked from today's meadow and sent: by this phone (kept here, for before the server's
// heard) and by either of you (from the server). Each spot's name starts with its day.
let fieldPicks = [];
const pickedHere = () => {
  try { const p = JSON.parse(saved.get('flowers.picked') || 'null'); return p && p.day === dayString(homeNow()) ? p.ids : []; } catch { return []; }
};
const pickedToday = () => [...pickedHere(), ...fieldPicks.filter((id) => id.startsWith(`${dayString(homeNow())}-`))];
const keepPicked = (ids) => saved.set('flowers.picked', JSON.stringify({ day: dayString(homeNow()), ids }));
let seedDay = null, flowerBouquets = { Jonny: null, Ellis: null }, pressedKinds = [], foundSecrets = [];

const renderBloomStage = () => {
  const secret = secretOfStems(bloom.stems);
  bloomArt.innerHTML = bouquetSvg({ stems: bloom.stems, paper: bloom.paper, ribbon: bloom.ribbon, popLast: bloom.popLast, tappable: true });
  bloom.popLast = false;
  bloomArt.closest('.stage').classList.toggle('secret', !!secret);
  bloomChip.innerHTML = secret ? `<svg width="13" height="13" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SPARK}"/></svg>${secret.name}`
    // Until it's been done once, it says a stem can go back.
    : bloom.stems.length ? `${bloom.stems.length} of ${STEMS_MAX}${saved.get('flowers.putback') ? ' stems' : ' · tap one to put it back'}` : 'Tap a flower to pick it';
  bloomSays.textContent = bouquetSays(bloom.stems);
  bloomSend.disabled = !bloom.stems.length;
};
// One flower in the meadow. data-n keeps its place, so one put back goes where it grew.
const meadowButton = (m, i) => {
  const name = flowerOf(m.k).name.toLowerCase();
  return `<button type="button" class="grow${m.size > 40 ? ' front' : ''}" data-spot="${m.id}" data-n="${i}" aria-label="Pick ${m.rare ? 'the rare' : /^[aeiou]/.test(name) ? 'an' : 'a'} ${name}${m.bug ? ', with a ladybird on it' : ''}"`
    + ` style="left:${m.x - 22}px;top:${m.y - (44 - m.size) / 2}px;height:${150 - m.y + (44 - m.size) / 2}px;--head:${m.size}px;animation-delay:-${((i * 0.37) % 3.2).toFixed(2)}s">`
    + `<span class="stem"></span><span class="leaf${i % 2 ? ' flip' : ''}"></span>${flowerSvg(m.k, m.size, 'head')}`
    + (m.bug ? `<svg class="bug" width="15" height="15" viewBox="-10 -10 20 20" aria-hidden="true">${LADYBIRD}</svg>` : '')
    + (m.rare ? `<svg class="spark" width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SPARK}"/></svg>` : '')
    + '</button>';
};
// The whole meadow, drawn once as the box opens. After that a pick or a put-back only touches that one
// flower, so the rest keep swaying (and the bee keeps flying) without a jump.
const renderMeadow = () => {
  const gone = new Set([...pickedToday(), ...bloom.stems.map((s) => s.spot)]);
  let html = '<svg class="hills" width="840" height="166" viewBox="0 0 840 166" aria-hidden="true">'
    + '<path class="far" d="M0 60 Q90 30 190 52 T400 44 T610 50 T840 40 L840 166 L0 166 Z"/>'
    + '<path class="near" d="M0 104 Q120 80 250 98 T520 92 T840 96 L840 166 L0 166 Z"/>'
    + '<g class="cloud"><ellipse cx="120" cy="22" rx="26" ry="9"/><ellipse cx="140" cy="16" rx="16" ry="9"/><ellipse cx="560" cy="18" rx="24" ry="8"/><ellipse cx="578" cy="13" rx="14" ry="8"/></g></svg>';
  bloom.meadow.spots.forEach((m, i) => { if (!gone.has(m.id)) html += meadowButton(m, i); });
  html += '<svg class="grass" width="840" height="166" viewBox="0 0 840 166" aria-hidden="true"><path d="M0 148 Q200 136 420 146 T840 142 L840 166 L0 166 Z"/>'
    + '<path class="tufts" d="M30 152 l-3 -10 M34 152 l2 -12 M38 152 l5 -9 M150 150 l-4 -9 M154 150 l1 -12 M158 150 l4 -8 M290 152 l-3 -10 M294 152 l2 -11 M298 152 l5 -8 M430 150 l-4 -9 M434 150 l1 -12 M438 150 l4 -9 M590 152 l-3 -10 M594 152 l2 -12 M598 152 l5 -9 M730 150 l-4 -9 M734 150 l1 -12 M738 150 l4 -8"/></svg>';
  if (bloom.bee) {
    html += '<button type="button" class="bee" id="bloom-bee" aria-label="Catch the bee"><svg width="30" height="30" viewBox="-15 -15 30 30" aria-hidden="true">'
      + '<ellipse cx="-3" cy="-8" rx="6" ry="4.5" fill="#eaf6ff" stroke="#c9e2f2" transform="rotate(-25 -3 -8)"/><ellipse cx="4" cy="-8" rx="5" ry="4" fill="#eaf6ff" stroke="#c9e2f2" transform="rotate(20 4 -8)"/>'
      + '<ellipse rx="10" ry="7" fill="#ffd84d" stroke="#e8b52e"/><path d="M-3 -6.5 Q-1 0 -3 6.5 M3 -6.8 Q5 0 3 6.8" stroke="#5e3d2c" stroke-width="2.2" fill="none"/><circle cx="8" cy="-1.5" r="1.3" fill="#3b2a2f"/></svg></button>';
  }
  bloomTrack.innerHTML = html;
  updateMeadow();
};
// What changes as flowers are picked: whether there's room in your hands, and the note over the field.
const updateMeadow = () => {
  const full = bloom.stems.length >= STEMS_MAX;
  const left = bloomTrack.querySelectorAll('.grow:not(.plucked)').length;
  for (const b of bloomTrack.querySelectorAll('.grow')) b.disabled = full;
  bloomNote.textContent = full ? 'Your hands are full' : bloom.seedNote || 'Grows back at midnight';
  bloomEmpty.hidden = left > 0;
  bloomMore.hidden = left === 0;
};
const renderSwatches = () => {
  document.getElementById('bloom-papers').innerHTML = Object.entries(WRAPS).map(([key, [name, , front]]) =>
    `<button type="button" data-paper="${key}" aria-label="${name} paper" aria-pressed="${key === bloom.paper}"><span style="background:${front}"></span></button>`).join('');
  document.getElementById('bloom-ribbons').innerHTML = Object.entries(RIBBONS).map(([key, [name, colour]]) =>
    `<button type="button" data-ribbon="${key}" aria-label="${name} ribbon" aria-pressed="${key === bloom.ribbon}"><span style="background:${colour}"></span></button>`).join('');
};
const openBloom = () => {
  if (sendingOff) return;
  if (!paired()) { openPair(); return; }
  if (bloomDialog.open) return;
  // The meadow goes by the day at home, so it's the same field on both phones.
  const today = homeNow();
  // A new day grows a new meadow (and puts back anything half-picked from yesterday's).
  if (!bloom.meadow || bloom.meadow.day !== dayString(today)) {
    bloom.meadow = meadowFor(today, seedDay === dayString(today));
    bloom.stems = []; bloom.bee = Math.random() < 0.6 && seedDay !== dayString(dayAfter(today, 1)); bloom.seedNote = '';
  }
  const other = me === 'Jonny' ? 'Ellis' : 'Jonny';
  document.getElementById('bloom-title').textContent = `Flowers for ${other}`;
  document.getElementById('bloom-day').textContent = `${today.toLocaleDateString('en-AU', { weekday: 'long' })}’s field · ${bloom.meadow.season}`;
  renderBloomStage(); renderMeadow(); renderSwatches();
  openPanel(bloomDialog);
  bloomTrack.parentElement.scrollLeft = 0;
  bloomMore.classList.remove('gone');
};
bloomTrack.addEventListener('click', (e) => {
  const bee = e.target.closest('#bloom-bee');
  if (bee) {
    // The bee leaves a seed: something rare grows in your meadow tomorrow. Off it buzzes.
    bloom.bee = false;
    bloom.seedNote = 'The bee left you a seed';
    const tomorrow = dayString(dayAfter(homeNow(), 1));
    seedDay = tomorrow;
    api('seed', { day: tomorrow }).catch(() => {});
    if (navigator.vibrate) navigator.vibrate(10);
    bee.disabled = true;
    bee.classList.add('caught');
    setTimeout(() => bee.remove(), reduce ? 0 : 700);
    updateMeadow();
    return;
  }
  const b = e.target.closest('[data-spot]');
  if (!b || b.classList.contains('plucked') || bloom.stems.length >= STEMS_MAX) return;
  const m = bloom.meadow.spots.find((x) => x.id === b.dataset.spot);
  if (!m) return;
  bloom.stems.push({ k: m.k, spot: m.id, b: m.bug ? 1 : 0 });
  bloom.popLast = true;
  if (navigator.vibrate) navigator.vibrate(8);
  // A little tug, and it's out of the ground and into the bouquet.
  b.classList.add('plucked');
  setTimeout(() => b.remove(), reduce ? 0 : 320);
  renderBloomStage(); updateMeadow();
});
// A flower tapped in the bouquet goes back where it grew.
const putBack = (e) => {
  const g = e.target.closest('[data-i]');
  if (!g) return;
  const [stem] = bloom.stems.splice(Number(g.dataset.i), 1);
  saved.set('flowers.putback', '1');
  const n = bloom.meadow.spots.findIndex((m) => m.id === stem.spot);
  // Still on its way out (put back straight after picking): that one goes now, and it grows in afresh.
  const leaving = bloomTrack.querySelector(`.plucked[data-spot="${stem.spot}"]`);
  if (leaving) leaving.remove();
  if (n >= 0 && !bloomTrack.querySelector(`[data-spot="${stem.spot}"]`)) {
    const after = [...bloomTrack.querySelectorAll('.grow')].find((x) => Number(x.dataset.n) > n) || bloomTrack.querySelector('.grass');
    after.insertAdjacentHTML('beforebegin', meadowButton(bloom.meadow.spots[n], n));
    after.previousElementSibling.classList.add('replanted');
  }
  renderBloomStage(); updateMeadow();
};
bloomArt.addEventListener('click', putBack);
bloomArt.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); putBack(e); } });
document.getElementById('bloom-papers').addEventListener('click', (e) => {
  const b = e.target.closest('[data-paper]');
  if (b) { bloom.paper = b.dataset.paper; renderBloomStage(); renderSwatches(); }
});
document.getElementById('bloom-ribbons').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ribbon]');
  if (b) { bloom.ribbon = b.dataset.ribbon; renderBloomStage(); renderSwatches(); }
});
document.getElementById('bloom-later').addEventListener('click', () => bloomDialog.close());
document.getElementById('bloom-book').addEventListener('click', () => { bloomDialog.close(); openPressed(); });
bloomDialog.addEventListener('click', (e) => { if (e.target === bloomDialog) bloomDialog.close(); });
const sendBouquet = (payload, other, before) => api('bouquet', payload).then((r) => {
  if (r.secret && !foundSecrets.includes(r.secret)) foundSecrets.push(r.secret);
}).catch((err) => {
  // No signal: it waits on this phone, and goes once there is.
  if (err.reason === 'offline') { queue('bouquet', { ...payload, at: payload.at }); return; }
  // Anything else: their jar goes back to how it was, and the card says so for a moment.
  flowerBouquets[other] = before;
  sayFlowers('Didn\u2019t send. Try again', 6000);
});
// Sending off: the bouquet gives a little squash, hops, and floats up and away with petals and hearts
// trailing after it, then the box closes and it lands in their jar on the card.
const SEND_OFF_MS = 1150;
const sendOff = (other) => {
  const stage = bloomArt.closest('.stage');
  bloomChip.innerHTML = `Off to ${other} <span class="heart" aria-hidden="true"></span>`;
  stage.classList.add('sending');
  const bits = Array.from({ length: 9 }, (_, i) => {
    const heart = i % 3 === 0, x = 30 + Math.random() * 40, drift = (Math.random() - 0.5) * 60;
    return `<i class="${heart ? 'h' : 'p'}" style="left:${x.toFixed(1)}%;--dx:${drift.toFixed(0)}px;--rot:${Math.round(Math.random() * 360)}deg;`
      + `animation-delay:${(0.25 + i * 0.07).toFixed(2)}s;background:${heart ? '#f28bb0' : ['#ffc2d3', '#fff3c4', '#e6dafd', '#d6f2e4'][i % 4]}"></i>`;
  }).join('');
  stage.insertAdjacentHTML('beforeend', `<span class="trail" aria-hidden="true">${bits}</span>`);
};
bloomDialog.addEventListener('close', () => {
  const stage = bloomArt.closest('.stage');
  stage.classList.remove('sending');
  stage.querySelector('.trail')?.remove();
});
bloomSend.addEventListener('click', () => {
  if (!bloom.stems.length || sendingOff) return;
  const other = me === 'Jonny' ? 'Ellis' : 'Jonny';
  const payload = { id: noteId(), stems: bloom.stems.map((s) => (s.b ? { k: s.k, b: 1 } : { k: s.k })), paper: bloom.paper, ribbon: bloom.ribbon,
    tag: bloomTag.value.trim().slice(0, 60) || null, at: Date.now(), spots: bloom.stems.map((s) => s.spot) };
  keepPicked([...pickedHere(), ...payload.spots]);
  if (navigator.vibrate) navigator.vibrate(10);
  if (reduce) { sentOff(payload, other); return; }
  sendingOff = true;
  bloomSend.disabled = true;
  sendOff(other);
  setTimeout(() => { sendingOff = false; sentOff(payload, other); }, SEND_OFF_MS);
});
const sentOff = (payload, other) => {
  bloom.stems = [];
  bloomTag.value = '';
  bloomDialog.close();
  // It shows in their jar straight away, on this phone too.
  const secret = secretOfStems(payload.stems), before = flowerBouquets[other];
  flowerBouquets[other] = { ...payload, from: me, secret: secret ? secret.name : null, days: 0, fresh: true };
  jarArrives(other);
  sayFlowers(`Sent to ${other}`, 5000);
  // The card comes into sight, so the jar's seen landing.
  flowerCard.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  if (navigator.vibrate) navigator.vibrate(15);
  sendBouquet(payload, other, before);
};

// ---------- The flowers card, under the spring ----------
// A line to pick some for the other one; under it, while there are flowers in a jar, the jars
// themselves, big: the ones you were given, and the ones you gave. Each stays the day the flowers came
// (until midnight on the phone looking), and a day more for each day they're watered. Late on their
// last day they get a little thirsty. Tap a jar to look closer or water it.
const flowerCard = document.getElementById('flowers');
// Flowers that come in the evening (from 6pm, on the phone looking) stay through the next day too, so
// ones sent late at night aren't gone within the hour.
const LATE_HOUR = 18;
const bouquetUntil = (b) => midnightAfter(b.at) + ((b.days || 0) + (new Date(b.at).getHours() >= LATE_HOUR ? 1 : 0)) * 864e5;
// The night they go, in words: tonight, tomorrow night, or the day's name.
const nightOf = (b) => {
  const last = new Date(bouquetUntil(b) - 1), today = new Date();
  if (dayString(last) === dayString(today)) return 'midnight';
  if (dayString(last) === dayString(dayAfter(today, 1))) return 'tomorrow night';
  return `${last.toLocaleDateString('en-AU', { weekday: 'long' })} night`;
};
const bouquetFresh = (b) => b && Date.now() < bouquetUntil(b);
const bouquetThirsty = (b) => bouquetUntil(b) - Date.now() < 6 * 36e5;
// The card's little tulip, where other cards have a dot.
const FLOWER_ICON = '<span class="mini" aria-hidden="true"><svg viewBox="0 0 24 24">'
  + '<path d="M12 22V12" stroke="#7fb77e" stroke-width="2" stroke-linecap="round"/>'
  + '<path d="M12 19c-4 0-6-2.5-6.5-5 3 .2 5.3 1.6 6.5 4" fill="#9fd19b"/>'
  + '<path d="M6.5 5.5 9 8l3-5 3 5 2.5-2.5V10a5.5 5.5 0 0 1-11 0Z" fill="#f7a8c4"/>'
  + '<path d="M12 3 9 8v4.6a5.5 5.5 0 0 0 3 .9 5.5 5.5 0 0 0 3-.9V8Z" fill="#f28bb0"/></svg></span>';
// Flowers kept in a jar, or wrapped just as they came. A single stem sent back has no paper: it's always
// in a jar. Ones nobody's decided on yet are still in their wrapping.
const inAJar = (b) => b.kept === 'jar' || !b.paper;
const keptYet = (b) => inAJar(b) || b.kept === 'wrapped';
// How long they stay, in a word or two.
const keptWords = (b) => (inAJar(b) && bouquetThirsty(b) ? 'Thirsty' : `Till ${nightOf(b)}`);
// How the other one's keeping yours, in a word.
// How the ones you gave are being kept (or that they haven't been opened yet).
const keptHow = (b) => (inAJar(b) ? 'in a jar' : b.kept === 'wrapped' ? 'kept wrapped' : 'not opened yet');
// The bouquet as it's kept, drawn the whole width of the box (or just round the flowers, for the card).
// Both kinds fill the same frame, so a jar and a wrapped bouquet stand level side by side.
const keptSvg = (b, narrow = false) => {
  const jar = inAJar(b), droop = jar && bouquetThirsty(b);
  const svg = bouquetSvg({ stems: b.stems, paper: b.paper, ribbon: b.ribbon, jar, droop, waterLow: droop, tagged: !jar && !!b.tag });
  const [x, w] = narrow ? [77, 200] : [0, 354];
  return jar ? svg.replace('viewBox="0 0 354 252" width="354" height="252"', `viewBox="${x} 0 ${w} 252" width="${w}" height="252"`)
    : svg.replace('viewBox="0 0 354 220" width="354" height="220"', `viewBox="${x} -28 ${w} 252" width="${w}" height="252"`);
};
const jarSvg = (b) => keptSvg(b, true);
// A little glass jar with a bit of water in it and nothing else, for a day nobody's picked any yet.
const EMPTY_JAR = '<svg viewBox="0 0 40 48" aria-hidden="true"><ellipse cx="20" cy="45" rx="13" ry="2.4" fill="rgba(60,40,30,.1)"/>'
  + '<path d="M11 6h18v4c5 3 7 8 7 15v12c0 5-3 8-8 8H12c-5 0-8-3-8-8V25c0-7 2-12 7-15z" fill="rgba(200,230,245,.35)" stroke="#b9d6e6" stroke-width="2" stroke-linejoin="round"/>'
  + '<path d="M6 31h28v6c0 4-2.5 6-6.5 6h-15C8.5 43 6 41 6 37z" fill="rgba(150,205,230,.45)"/>'
  + '<rect x="10" y="3" width="20" height="5" rx="2.5" fill="#f7c9d8"/><path d="M9 19c0-3 1-5 3-6.5" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
let flowerPop = null, flowerShown = null, flowerNote = '', flowerNoteAt = 0;
// Flowers that have just come for you: they float down into the jar the first time the card's on
// screen (so it isn't missed while the spring's scrolled to the top, or the phone's in a pocket).
let flowerArrive = null, flowerLanding = false, flowerCardSeen = false;
const LAND_MS = 1700;
const landJar = () => {
  if (!flowerArrive || flowerLanding || !flowerCardSeen || document.visibilityState !== 'visible') return;
  flowerLanding = true;
  const id = flowerArrive;
  renderFlowerCard();
  setTimeout(() => { if (flowerArrive === id) { flowerArrive = null; flowerLanding = false; renderFlowerCard(); } }, LAND_MS);
};
if ('IntersectionObserver' in window) {
  new IntersectionObserver((es) => { flowerCardSeen = es.some((e) => e.isIntersecting); landJar(); }, { threshold: 0.3 }).observe(flowerCard);
} else flowerCardSeen = true;
document.addEventListener('visibilitychange', () => landJar());
// A few petals and hearts drifting down with it.
const fallingPetals = () => `<span class="fall" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => {
  const heart = i % 3 === 1;
  return `<i class="${heart ? 'h' : 'p'}" style="left:${(12 + ((i * 37) % 76)).toFixed(0)}%;--dx:${((i % 2 ? 1 : -1) * (8 + ((i * 13) % 22)))}px;--rot:${(i * 47) % 360}deg;`
    + `animation-delay:${(0.1 + i * 0.09).toFixed(2)}s;background:${heart ? '#f28bb0' : ['#ffc2d3', '#fff3c4', '#e6dafd', '#d6f2e4'][i % 4]}"></i>`;
}).join('')}</span>`;
// Flowers by the bunch, for "… are out today".
const MANY = { daisy: 'daisies', pansy: 'pansies', peony: 'peonies', babys: 'baby’s breath', lavender: 'lavender', cosmos: 'cosmos',
  hibiscus: 'hibiscus', jacaranda: 'jacaranda', wattle: 'wattle', cherry: 'cherry blossom', clover: 'four-leaf clovers', forgetmenot: 'forget-me-nots', sweetpea: 'sweet peas',
  poppy: 'poppies', jasmine: 'jasmine', frangipani: 'frangipani', lotus: 'lotuses' };
const manyOf = (k) => MANY[k] || `${flowerOf(k).name.toLowerCase()}s`;
const listOf = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
// What's out in today's meadow (the same field the picking box grows): the three most plentiful kinds
// still there, and a word on a rare one.
const meadowToday = () => {
  const today = homeNow(), seeded = seedDay === dayString(today);
  const field = meadowFor(today, seeded), gone = new Set(pickedToday());
  const left = field.spots.filter((m) => !gone.has(m.id));
  if (!left.length) return null;
  const count = {};
  for (const m of left) if (!m.rare) count[m.k] = (count[m.k] || 0) + 1;
  const kinds = Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, 3);
  const rare = left.find((m) => m.rare);
  const words = listOf(kinds.map(manyOf));
  return {
    kinds: rare ? [...kinds.slice(0, 2), rare.k] : kinds,
    line: words ? `In bloom today · ${words}` : 'One rare flower left today',
    more: rare ? (seeded ? `A ${flowerOf(rare.k).name.toLowerCase()} is growing for you today 🌱` : `A rare ${flowerOf(rare.k).name.toLowerCase()} is out too ✨`)
      : `${today.toLocaleDateString('en-AU', { weekday: 'long' })}’s field · ${field.season}`,
  };
};
// A few words in the card's line for a moment (sent, or not).
const sayFlowers = (text, ms) => {
  const at = (flowerNoteAt = Date.now());
  flowerNote = text; renderFlowerCard();
  setTimeout(() => { if (flowerNoteAt === at) { flowerNote = ''; renderFlowerCard(); } }, ms);
};
// One line, tapped open to show the flowers: the ones you were given big, the ones you gave smaller
// beside them, and shortcuts to pick or revisit pressed flowers. It stays open or shut as
// you left it, and opens by itself when new flowers arrive.
let flowersOpen = saved.get('flowers.open') === '1';
const setFlowersOpen = (open) => { flowersOpen = open; saved.set('flowers.open', open ? '1' : '0'); renderFlowerCard(); };
const renderFlowerCard = () => {
  const other = me === 'Jonny' ? 'Ellis' : 'Jonny';
  const got = bouquetFresh(flowerBouquets[me]) ? flowerBouquets[me] : null;
  const gave = bouquetFresh(flowerBouquets[other]) ? flowerBouquets[other] : null;
  let html = '';
  if (paired()) {
    const any = !!(got || gave), open = flowersOpen;
    const thirsty = got && inAJar(got) && bouquetThirsty(got) && canWater(got);
    const line = flowerNote ? `<b>${flowerNote}</b>`
      : got ? `<b>From ${esc(got.from)}</b>`
      : gave ? `Yours for ${esc(other)}`
      : `Pick some for ${other}`;
    const pop = flowerPop && [got?.id, gave?.id].includes(flowerPop) ? ' pop' : '';
    const turn = `<span class="turn ${open ? 'up' : 'down'}" aria-hidden="true">›</span>`;
    // Folded on a day with nothing in the jar, the line says "Pick some for…", so tapping it does; the ›
    // beside it still folds the card open. Otherwise the whole line folds it.
    const quick = !any && !open && !flowerNote;
    html = `<article class="card brief flowerbox${open ? ' open' : ''}${pop}"><div class="row">`
      + `<button type="button" class="strip" ${quick ? 'data-flowers="pick"' : `data-fold aria-expanded="${open}"`}>`
      + `${FLOWER_ICON}<span class="title">Flowers</span><span class="detail">${line}</span>`
      + (quick ? '</button>' : `<span class="side chev">${turn}</span></button>`)
      + (quick ? `<button type="button" class="side chev fold" data-fold aria-expanded="false" aria-label="More">${turn}</button>` : '')
      + (thirsty ? '<button type="button" class="water" data-water>Water</button>' : '')
      + '</div>';
    if (open && any) {
      html += '<div class="sill">';
      if (got) {
        const who = `From ${esc(got.from)}`;
        const landing = flowerArrive === got.id ? (flowerLanding ? ' arrive' : ' waiting') : '';
        html += `<button type="button" class="jar${inAJar(got) ? '' : ' wrapped'}${flowerPop === got.id ? ' pop' : ''}${landing}" data-jar="${me}" aria-label="${who}: look closer">`
          + `<span class="art">${jarSvg(got)}</span>${landing === ' arrive' ? fallingPetals() : ''}<span class="who">${who}</span>`
          + (got.secret ? `<span class="secret"><svg width="11" height="11" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SPARK}"/></svg>${esc(got.secret)}</span>` : '')
          + (got.tag ? `<span class="tag">“${esc(got.tag)}”</span>` : '')
          + (keptYet(got) ? `<span class="stays${inAJar(got) && bouquetThirsty(got) ? ' thirsty' : ''}">${keptWords(got)}</span>` : '<span class="ask">Jar or wrapped?</span>')
          + '</button>';
      }
      if (gave) {
        html += `<button type="button" class="jar${got ? ' small' : ''}${inAJar(gave) ? '' : ' wrapped'}${flowerPop === gave.id ? ' pop' : ''}" data-jar="${other}" aria-label="Yours for ${esc(other)}: look closer">`
          + `<span class="art">${jarSvg(gave)}</span><span class="who">Yours for ${esc(other)}</span><span class="stays">${keptHow(gave)}</span></button>`;
      }
      html += '</div>';
    } else if (open) {
      const out = meadowToday();
      if (out) {
        html += `<button type="button" class="sill peek meadow" data-flowers="pick" aria-label="${esc(out.line)}. Pick some for ${other}">`
          + `<span class="bunch">${out.kinds.map((k) => flowerSvg(k, 30)).join('')}</span>`
          + `<span class="words"><b>${esc(out.line)}</b><span>${esc(out.more)}</span></span></button>`;
      } else {
        html += `<div class="sill empty"><span class="art">${EMPTY_JAR}</span><span class="words"><b>The meadow’s empty today</b>`
          + '<span>More flowers grow at midnight</span></span></div>';
      }
    }
    if (open) html += `<div class="more"><button type="button" class="book" data-flowers="pick">Pick for ${other} ›</button><button type="button" class="book" data-flowers="pressed">Pressed flowers ›</button></div>`;
    html += '</article>';
  }
  if (html === flowerShown) return;
  flowerShown = html; flowerCard.innerHTML = html; flowerCard.hidden = !html;
};
flowerCard.addEventListener('click', (e) => {
  if (e.target.closest('[data-fold]')) { setFlowersOpen(!flowersOpen); return; }
  if (e.target.closest('[data-water]')) { if (waterFlowers()) sayFlowers('Watered. They’ll last another day 💧', 4000); return; }
  const jar = e.target.closest('[data-jar]');
  if (jar) { openVase(jar.dataset.jar); return; }
  const b = e.target.closest('[data-flowers]');
  if (b && b.dataset.flowers === 'pressed') openPressed();
  else if (b) openBloom();
});
// Midnight takes the jars away, and evening makes them thirsty, with or without any news.
setInterval(() => { if (document.visibilityState === 'visible') renderFlowerCard(); }, 60e3);
// A new jar pops in, and flowers for you open the card to show them.
const jarArrives = (name) => {
  const b = flowerBouquets[name];
  // Flowers for you drop into the jar (once the card's in sight); ones you sent just pop in.
  if (b && name === me && !reduce) { flowerArrive = b.id; flowerLanding = false; setTimeout(landJar, 0); }
  else if (b) { flowerPop = b.id; setTimeout(() => { if (flowerPop === b.id) { flowerPop = null; renderFlowerCard(); } }, 1500); }
  if (b && name === me && !flowersOpen) { setFlowersOpen(true); return; }
  renderFlowerCard();
};

// Whoever got flowers has a sniff: roses make them blush, baby's breath makes them sneeze, and a
// frangipani goes behind an ear for as long as the flowers last.
const sniffFlowers = (name, b, t) => {
  const c = capyNamed(name);
  if (!c) return;
  const kinds = new Set(b.stems.map((s) => s.k));
  const h = headPoint(c);
  c.happy = 1;
  if (kinds.has('rose')) for (let i = 0; i < 6; i++) hearts.push({ ...viewAt(h, rand(-16, 16), -6), vx: rand(-14, 14), age: -i * 0.14 });
  if (kinds.has('babys')) {
    const nose = { x: c.x + Math.cos(c.a) * 24 * c.k, y: c.y + Math.sin(c.a) * 24 * c.k };
    for (let i = 0; i < 7; i++) sparkles.push({ ...viewAt(nose, 0, 0), vx: Math.cos(c.a) * rand(40, 90) + rand(-20, 20), vy: Math.sin(c.a) * rand(40, 90) + rand(-20, 20), age: 0 });
  }
  if (reduce) draw(t);
};
// Flowers for you come down from the sky onto your capybara, swaying a little as they fall, and land
// with a sniff. It waits until the spring can be seen (not behind the opening screen, or while the
// phone's locked).
const DROP_SECONDS = 1.9;
let flowerDrop = null;
const dropFlowers = (name, b, t) => {
  if (reduce) { sniffFlowers(name, b, t); return; }
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(jarSvg(b))}`;
  flowerDrop = { name, b, img, at: null, jar: inAJar(b) };
};
const drawFlowerDrop = (t) => {
  if (!flowerDrop) return;
  const f = flowerDrop, c = capyNamed(f.name);
  if (!c) { flowerDrop = null; return; }
  if (f.at === null) {
    if (document.visibilityState !== 'visible' || !f.img.complete || (splash.isConnected && !splash.classList.contains('gone'))) return;
    f.at = t;
  }
  const k = (t - f.at) / DROP_SECONDS;
  if (k >= 1) { flowerDrop = null; sniffFlowers(f.name, f.b, t); return; }
  const h = toView(headPoint(c));
  // Down from above the spring, easing in to land just over their head, with a sway that settles.
  const e = 1 - (1 - Math.min(1, k / 0.82)) ** 2.2, sway = Math.sin(k * Math.PI * 3) * 26 * (1 - e);
  const x = h.x - 40 + 40 * e + sway, y = -90 + (h.y - 34 + 90) * e;
  const land = k > 0.82 ? (k - 0.82) / 0.18 : 0, squash = land ? Math.sin(land * Math.PI) * 0.12 : 0;
  const w = 86, ht = w * 252 / 200;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(sway * 0.012); ctx.scale(1 + squash, 1 - squash);
  ctx.globalAlpha = Math.min(1, k * 6) * (1 - land * 0.9);
  ctx.drawImage(f.img, -w / 2, -ht * 0.8, w, ht);
  ctx.restore();
  // Petals left behind as it falls.
  if (!f.lastPetal || t - f.lastPetal > 0.12) {
    f.lastPetal = t;
    if (k < 0.85) sparkles.push({ x: x + rand(-14, 14), y: y - ht * 0.4, vx: rand(-20, 20), vy: rand(-30, -10), age: 0 });
  }
};
const earFlowerImg = new Image();
earFlowerImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="-30 -30 60 60">${FLOWER_ART.frangipani}</svg>`)}`;
// Called while drawing each head, in the head's own frame (the snout along +x, the ears at (-12, ±20)).
const earFlower = (c) => {
  const b = flowerBouquets[c.name];
  if (!bouquetFresh(b) || !b.stems.some((s) => s.k === 'frangipani') || !earFlowerImg.complete) return;
  ctx.drawImage(earFlowerImg, -24, 12, 17, 17);
};

// Opening a jar.
const vaseDialog = document.getElementById('vase');
const vaseArt = document.getElementById('vase-art');
let vaseFor = null;
const renderVase = () => {
  const b = flowerBouquets[vaseFor];
  if (!b) { vaseDialog.close(); return; }
  const mine = vaseFor === me, jar = inAJar(b), droop = jar && bouquetThirsty(b), chosen = keptYet(b);
  document.getElementById('vase-title').textContent = mine ? `From ${b.from}` : `For ${vaseFor}`;
  vaseArt.innerHTML = keptSvg(b);
  const chip = document.getElementById('vase-chip');
  chip.hidden = !b.secret;
  chip.innerHTML = b.secret ? `<svg width="13" height="13" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SPARK}"/></svg>${b.secret}` : '';
  vaseArt.closest('.stage').classList.toggle('secret', !!b.secret);
  document.getElementById('vase-says').textContent = bouquetSays(b.stems, true);
  const tag = document.getElementById('vase-tag');
  tag.hidden = !b.tag;
  tag.querySelector('span').textContent = b.tag || '';
  // How they're kept, and the last day they stay (they go at the midnight after it).
  const fresh = document.getElementById('vase-fresh'), night = nightOf(b);
  fresh.textContent = !chosen ? (mine ? 'Where to keep them?' : `Not opened yet · till ${night}`)
    : droop ? 'Thirsty' : `${mine ? '' : jar ? 'In a jar · ' : 'Kept wrapped · '}${b.days ? 'Watered · ' : ''}Till ${night}`.replace('· Till', '· till');
  fresh.classList.toggle('thirsty', droop);
  document.getElementById('vase-keep').hidden = !mine || chosen;
  const water = document.getElementById('vase-water');
  const wateredToday = b.watered === dayString(new Date());
  water.hidden = !mine || !jar;
  document.getElementById('vase-unwrap').hidden = jar;
  water.disabled = wateredToday || (b.days || 0) >= 3;
  water.textContent = wateredToday ? 'Watered' : 'Water';
  document.getElementById('vase-actions').hidden = !mine || !chosen;
  // Both ways at once: a line to look at the other bouquet.
  const other = me === 'Jonny' ? 'Ellis' : 'Jonny', elsewhere = mine ? other : me, there = flowerBouquets[elsewhere];
  const swap = document.getElementById('vase-swap');
  swap.hidden = !bouquetFresh(there);
  swap.textContent = swap.hidden ? '' : mine ? `Yours for ${other} · ${keptHow(there)} ›` : `From ${there.from} ›`;
  swap.dataset.to = elsewhere;
  renderFlowerCard();
};
document.getElementById('vase-swap').addEventListener('click', (e) => {
  if (!flowerBouquets[e.currentTarget.dataset.to]) return;
  vaseFor = e.currentTarget.dataset.to;
  renderVase();
});
const openVase = (name) => {
  if (vaseDialog.open || !flowerBouquets[name]) return;
  vaseFor = name;
  renderVase();
  openPanel(vaseDialog);
};
// Watering the flowers in your jar keeps them another day: once a day, three times at most.
const canWater = (b) => b.watered !== dayString(new Date()) && (b.days || 0) < 3;
const waterFlowers = () => {
  const b = flowerBouquets[me];
  if (!b || !inAJar(b) || !canWater(b)) return false;
  const day = dayString(new Date());
  b.watered = day; b.days = Math.min(3, (b.days || 0) + 1);
  if (navigator.vibrate) navigator.vibrate(10);
  renderFlowerCard();
  // With no signal, it waits on this phone and goes once there is (see js/app/outbox.js).
  api('water', { day }).then((r) => { b.days = r.days; renderFlowerCard(); if (vaseDialog.open) renderVase(); })
    .catch((err) => { if (err.reason === 'offline') queue('water', { day, at: Date.now() }); });
  return true;
};
document.getElementById('vase-water').addEventListener('click', () => {
  if (!waterFlowers()) return;
  renderVase();
  vaseArt.insertAdjacentHTML('beforeend', '<span class="drop"></span><span class="drop"></span><span class="drop"></span>');
});
// Into a jar, or kept wrapped. Wrapped ones can still go into a jar later.
const keepFlowers = (how) => {
  const b = flowerBouquets[me];
  if (!b || inAJar(b)) return;
  b.kept = how; b.keptAt = Date.now();
  if (navigator.vibrate) navigator.vibrate(10);
  renderVase();
  // Unwrapped into the jar: it lands with a little pop.
  if (how === 'jar' && !reduce) vaseArt.firstElementChild?.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
  api('keep', { id: b.id, how }).catch((err) => { if (err.reason === 'offline') queue('keep', { id: b.id, how, at: Date.now() }); });
};
document.getElementById('vase-keep').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-keep]');
  if (btn) keepFlowers(btn.dataset.keep);
});
document.getElementById('vase-unwrap').addEventListener('click', () => keepFlowers('jar'));
document.getElementById('vase-done').addEventListener('click', () => vaseDialog.close());
document.getElementById('vase-book').addEventListener('click', () => { vaseDialog.close(); openPressed(); });
vaseDialog.addEventListener('click', (e) => { if (e.target === vaseDialog) vaseDialog.close(); });

// ---------- The pressed flower book ----------
// A page of the Keepsakes box (js/cards/keeps.js opens it).
const pressedPage = document.getElementById('pressed');
const pressedShowing = () => !pressedPage.hidden && pressedPage.closest('dialog').open;
let pressedTab = null;
const renderPressed = () => {
  const have = new Set(pressedKinds);
  document.getElementById('pressed-total').textContent = `From ${me === 'Jonny' ? 'Ellis' : 'Jonny'} · ${FLOWERS.filter((f) => have.has(f.kind)).length} of ${FLOWERS.length} collected`;
  document.getElementById('pressed-tabs').innerHTML = FLOWER_GROUPS.map(([key, title]) =>
    `<button type="button" data-tab="${key}" aria-pressed="${key === pressedTab}">${title}</button>`).join('');
  const [, title] = FLOWER_GROUPS.find(([key]) => key === pressedTab);
  const page = FLOWERS.filter((f) => f.grows === pressedTab);
  const got = page.filter((f) => have.has(f.kind)).length;
  document.getElementById('pressed-page-title').textContent = title;
  document.getElementById('pressed-page-count').textContent = `${got} of ${page.length} pressed`;
  document.getElementById('pressed-grid').innerHTML = page.map((f, i) => (have.has(f.kind)
    ? `<li class="got" style="--tilt:${[-8, 6, -3, 9, -6, 4][i % 6]}deg;--tape:${['#ffc2d3', '#d6f2e4', '#e6dafd', '#fff1c9'][i % 4]}">${flowerSvg(f.kind, 48)}<span>${f.name}</span></li>`
    : '<li><b aria-hidden="true">?</b><span>Not yet</span></li>')).join('');
  const done = got === page.length;
  document.getElementById('pressed-done').hidden = !done;
  document.getElementById('pressed-done-text').textContent = pressedTab === 'any' ? 'Every any-time flower, pressed' : `Every ${title.toLowerCase()} flower, pressed`;
  document.getElementById('pressed-progress').hidden = done;
  document.getElementById('pressed-bar').style.width = `${Math.round((got / page.length) * 100)}%`;
  document.getElementById('pressed-to-go').textContent = `${page.length - got} to go`;
  document.getElementById('pressed-secret-count').textContent = `${foundSecrets.length} of ${FLOWER_SECRETS.length} found`;
  document.getElementById('pressed-secrets').innerHTML = FLOWER_SECRETS.map((s) => {
    const found = foundSecrets.includes(s.name);
    const what = Object.entries(s.needs).map(([k, n]) => n > 1 ? `${n} × ${flowerOf(k).name.toLowerCase()}` : flowerOf(k).name.toLowerCase()).join(', ');
    return `<li class="${found ? 'found' : ''}"><svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SPARK}"/></svg>`
      + `<div><b>${found ? s.name : 'Not found yet'}</b><span>${found ? what : `Hint: ${s.hint}`}</span></div></li>`;
  }).join('');
};
// Opens on this season's page.
const showPressed = () => {
  pressedTab = seasonOf(homeNow());
  renderPressed();
};
const openPressed = () => openKeeps('pressed');
document.getElementById('pressed-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (b) { pressedTab = b.dataset.tab; renderPressed(); }
});

// ---------- From the inbox ----------
const takeFlowers = (data) => {
  if (Array.isArray(data.pressed)) pressedKinds = data.pressed;
  if (Array.isArray(data.secrets)) foundSecrets = data.secrets;
  if ('seedDay' in data) seedDay = data.seedDay;
  if (Array.isArray(data.field)) {
    fieldPicks = data.field;
    // Picked on the other phone while this meadow's open: those go from here too.
    if (bloomDialog.open) {
      const gone = new Set(pickedToday());
      for (const b of bloomTrack.querySelectorAll('.grow:not(.plucked)')) {
        if (gone.has(b.dataset.spot)) { b.classList.add('plucked'); setTimeout(() => b.remove(), reduce ? 0 : 320); }
      }
      updateMeadow();
    }
  }
  const t = now();
  for (const name of ['Jonny', 'Ellis']) {
    const b = data.bouquets[name], had = flowerBouquets[name];
    // A jar sent from this phone a moment ago stays until the server has it.
    if (!b && had && had.fresh && Date.now() - had.at < 60e3) continue;
    // A jar-or-wrapped choice made here a moment ago stays until the server has it.
    if (b && had && had.id === b.id && had.kept && had.kept !== b.kept && !inAJar(b) && Date.now() - (had.keptAt || 0) < 60e3) { b.kept = had.kept; b.keptAt = had.keptAt; }
    // Watered or kept here with no signal: that stays until it's been sent.
    const waiting = outbox();
    if (b && name === me && waiting.keep && waiting.keep.id === b.id && !inAJar(b)) b.kept = waiting.keep.how;
    if (b && name === me && waiting.water && inAJar(b) && b.watered !== waiting.water.day) { b.watered = waiting.water.day; b.days = Math.min(3, (b.days || 0) + 1); }
    flowerBouquets[name] = b;
    // New flowers, or one stem sent back and tucked in with them: either way it pops in.
    const seen = b && `${b.id}:${b.stems.length}`;
    if (b && name === me && bouquetFresh(b) && saved.get('flowers.seen') !== seen) {
      saved.set('flowers.seen', seen);
      jarArrives(name);
      dropFlowers(name, b, t);
    }
  }
  if (vaseDialog.open) renderVase();
  if (pressedShowing()) renderPressed();
  renderFlowerCard();
};
