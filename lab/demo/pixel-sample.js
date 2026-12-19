// A 32 × 32 original pixel drawing. The thumbnail and the editable sample use
// exactly the same pixels, including the sun reflected on the water.
const colors = {
  n: '#162134',
  b: '#283e68',
  c: '#3e6091',
  d: '#668cbb',
  e: '#94bad6',
  r: '#c24a3b',
  a: '#fa8061',
  p: '#ffac81',
  o: '#ffd299',
  w: '#fff3ce',
  m: '#b3c2c6',
  h: '#50717a',
  i: '#80525a',
  t: '#4c4a6d',
  s: '#d8adba',
};

export function lighthouse() {
  const pixels = {};
  const put = (x, y, key) => {
    pixels[y * 32 + x] = colors[key];
  };
  const rows = (x, y, lines) =>
    lines.forEach((row, j) => {
      [...row].forEach((key, i) => {
        if (key !== '.') put(x + i, y + j, key);
      });
    });
  const scene = 'cccdddeeeessspppoooobbcccbbbbbnn';
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const sun = (x - 9) ** 2 + (y - 14) ** 2 <= 22;
      put(x, y, sun ? 'w' : scene[y]);
    }
  }
  rows(0, 0, [
    '....e...............e..........e',
    '.............e.............d....',
    '.e....d.........................',
    '...........e.......e........d...',
    '....e..........d...............e',
    '............................ee..',
    '..........................eeesss',
    '........................ssssssss',
    '.................o.....pppppppop',
    'oo..............................',
    'oooo..........nn.n..............',
    'pppooo..........n...............',
    'ooooooo.....................oooo',
    'pppp......................oooooo',
    '....................ooooooo.....',
    '.......oooo..........pppp.......',
    '.......oooo.....................',
    '....ooooo....oooo...............',
    'ccc.....www........ccc..........',
    'bbcccc..ooo.....cccbbbbcc.......',
    '...bbbdooowwdcccbb......bb......',
    '.d....ddowood...d......d........',
    '.....dpoowwwo....e..............',
    'dd......oo.dd..d................',
    '...dd.eaapppo......d............',
    '.....d..ddap..dd................',
    '...c...dpaa.d...................',
    '....d.....d.....c.d.............',
    '.......acdd.....................',
    'ccc.d........cc.................',
    '...c..bbbbbbbb..................',
    'bb.........bb...................',
  ]);
  rows(18, 2, [
    '.....n........',
    '.....n........',
    '....rrn.......',
    '...raarn......',
    '..nnnnnnn.....',
    '...nowon......',
    '...nwwon......',
    '..nnnnnnn.....',
    '...owwmh......',
    '...ownmh......',
    '...owwmh......',
    '...arrih....n.',
    '...arrih...nnn',
    '..owwwmhh...n.',
    '..owwnmhh..nnn',
    '..owwwmhh.nnnn',
    '..aarrrii..nnn',
    '..aarrrii.nnnn',
    '.owwwwmhhhnnnn',
    '.owwnnmhhhnnnn',
    '.owwnnmhhhnnnn',
    'nnnnnnnnnnnnnn',
  ]);
  rows(9, 21, [
    '...............n..nnnnn',
    '........iaaiiiitnnnnnnn',
    '.......apaittntnnnnnnnn',
    '......aiittnnnnnnnnnnnn',
    '.....ittinnnnnnnnnnnnnn',
    '.....tinnnnnnnnnnnnnnnn',
    '...itnnnnbbbnnnnnnnnnnn',
    '...tnnnbbctbnnnnnnnnnnn',
    '.bnnnnbbbnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnn',
    'nnnnnnnnnnnnnnnnnnnnnnn',
  ]);
  return pixels;
}
