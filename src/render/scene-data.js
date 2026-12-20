// Raw, original pixel-art data for the combat backgrounds.
// This module deliberately has no imports, canvas calls, or drawing loops.
// Matrix characters map to palette roles through MATRIX_ROLE_KEYS; dots are
// transparent. Landmark anchors are expressed in 16px tile coordinates.

export const TILE_SIZE = 16;

export const PALETTE_ROLES = Object.freeze([
  'floor',
  'floorAlt',
  'floorDark',
  'grid',
  'detail',
  'landmarkDark',
  'landmarkLight',
  'ambient',
]);

export const MATRIX_ROLE_KEYS = Object.freeze({
  f: 'floor',
  a: 'floorAlt',
  d: 'floorDark',
  g: 'grid',
  t: 'detail',
  l: 'landmarkDark',
  L: 'landmarkLight',
  M: 'landmarkLight',
  T: 'detail',
  m: 'ambient',
});

// Shared ground tiles. Every matrix is exactly 16 rows of 16 characters.
export const TILE_MATRICES = Object.freeze({
  flagA: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffdfffffffffffff",
  "ffffffffffffffff",
  "ffffffffffdfffff",
  "ffffffffffffffff",
  "ffffffdfffffffff",
  "ffffffffffffffff",
  "ffffffffffffdfff",
  "ffffffffffffffff",
  "ffdfffffffffffff",
  "ffffffffffffffff",
  "ffffffffdfffffff",
  "ffffffffffffffff",
  "ffffffffffffdfff",
  "ffffffffffffffff"
]),
  flagB: Object.freeze([
  "aaaaaaaaaaaaaaaa",
  "aaffaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaffaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaffaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaff",
  "aaaaaaaaaaaaaaaa",
  "aaaaaataaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaffaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaffaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaffaaaa"
]),
  flagC: Object.freeze([
  "dddddddddddddddd",
  "ddddffddddddffdd",
  "ffffffffffffffff",
  "ddffddddddffdddd",
  "dddddddddddddddd",
  "dffddddddddddffd",
  "ffffffffffffffff",
  "ffddddddddddddff",
  "dddddddddddddddd",
  "fddddffddddffddf",
  "ffffffffffffffff",
  "ddddffddddddffdd",
  "dddddddddddddddd",
  "ddffddddddffdddd",
  "ffffffffffffffff",
  "dffddddddddddffd"
]),
  brickA: Object.freeze([
  "gggggggggggggggg",
  "gfffffffggfffffg",
  "gfffffffggfffffg",
  "gggggggggggggggg",
  "ggfffffggfffffgg",
  "ggfffffggfffffgg",
  "gggggggggggggggg",
  "gdddddddggdddddg",
  "gdddddddggdddddg",
  "gggggggggggggggg",
  "ggdddddggdddddgg",
  "ggdddddggdddddgg",
  "gggggggggggggggg",
  "gfffffffggfffffg",
  "gfffffffggfffffg",
  "gggggggggggggggg"
]),
  brickB: Object.freeze([
  "gggggggggggggggg",
  "gaaaaaaaaggaaaaa",
  "gaaaaaaaaggaaaaa",
  "gggggggggggggggg",
  "ggaaaaaggaaaaagg",
  "ggaaaaaggaaaaagg",
  "gggggggggggggggg",
  "gdddddddggdddddg",
  "gdddddddggdddddg",
  "gggggggggggggggg",
  "ggdddddggdddddgg",
  "ggdddddggdddddgg",
  "gggggggggggggggg",
  "gaaaaaaaaggaaaaa",
  "gaaaaaaaaggaaaaa",
  "gggggggggggggggg"
]),
  stoneA: Object.freeze([
  "ddddffddddddffdd",
  "ddffddddddffdddd",
  "dffddddddddddffd",
  "ffddddddddddddff",
  "fddddffddddffddf",
  "ddddffddddddffdd",
  "ddffddddddffdddd",
  "dffddddddddddffd",
  "ffddddddddddddff",
  "fddddffddddffddf",
  "ddddffddddddffdd",
  "ddffddddddffdddd",
  "dffddddddddddffd",
  "ffddddddddddddff",
  "fddddffddddffddf",
  "ddddffddddddffdd"
]),
  stoneB: Object.freeze([
  "aaaaffaaaaaaffaa",
  "aaffaaaaaaaaffaa",
  "affaaaaaaaaaaaff",
  "ffaaaaaaaaaaaaff",
  "faaaaffaaaaaffaf",
  "aaaaffaaaaaaffaa",
  "aaffaaaaaaaaffaa",
  "affaaaaaaaaaaaff",
  "ffaaaaaaaaaaaaff",
  "faaaaffaaaaaffaf",
  "aaaaffaaaaaaffaa",
  "aaffaaaaaaaaffaa",
  "affaaaaaaaaaaaff",
  "ffaaaaaaaaaaaaff",
  "faaaaffaaaaaffaf",
  "aaaaffaaaaaaffaa"
]),
  soilA: Object.freeze([
  "ffffffffffffffff",
  "ffdfffffffffffff",
  "ffffffffffffffff",
  "fffLffffffffLfff",
  "ffffffffffdfffff",
  "ffffffffffffffff",
  "ffffffffLfffffff",
  "ffffffffffffffff",
  "ffdfffffffffffff",
  "ffffLffffffffLff",
  "ffffffffffffffff",
  "ffffffffffdfffff",
  "ffffffffffffffff",
  "fffLffffffffLfff",
  "ffffffffffffffff",
  "ffffffffLfffffff"
]),
  soilB: Object.freeze([
  "dddddddddddddddd",
  "ddddffddddddffdd",
  "dddddddddddddddd",
  "ddffddddddffdddd",
  "dffddddddddddffd",
  "dddddddddddddddd",
  "ffddddddddddddff",
  "dddddddddddddddd",
  "fddddffddddffddf",
  "dddddddddddddddd",
  "ddddffddddddffdd",
  "dddddddddddddddd",
  "ddffddddddffdddd",
  "dddddddddddddddd",
  "dffddddddddddffd",
  "dddddddddddddddd"
]),
  woodA: Object.freeze([
  "tttttttttttttttt",
  "ttlltttttttttttt",
  "tttttttttttttttt",
  "ttttttlltttttttt",
  "tttttttttttttttt",
  "ttttttttttlltttt",
  "tttttttttttttttt",
  "ttttttttttttttll",
  "tttttttttttttttt",
  "ttlltttttttttttt",
  "tttttttttttttttt",
  "ttttttlltttttttt",
  "tttttttttttttttt",
  "ttttttttttlltttt",
  "tttttttttttttttt",
  "ttttttttttttttll"
]),
  woodB: Object.freeze([
  "llllllllllllllll",
  "llttttttttttttll",
  "llllllllllllllll",
  "ttlltttttttttttt",
  "llllllllllllllll",
  "ttttlltttttttttt",
  "llllllllllllllll",
  "ttttttttlltttttt",
  "llllllllllllllll",
  "ttttttttttlltttt",
  "llllllllllllllll",
  "ttttttttttttttll",
  "llllllllllllllll",
  "llttttttttttttll",
  "llllllllllllllll",
  "ttttlltttttttttt"
]),
  grassA: Object.freeze([
  "ffffffffffffffff",
  "fffLffffffffLfff",
  "ffffffffffffffff",
  "ffffffffLfffffff",
  "ffdfffffffffffff",
  "ffffffffffffffff",
  "ffffLffffffffLff",
  "ffffffffffffffff",
  "ffffffffmfffffff",
  "ffffffffffffffff",
  "fffLffffffffLfff",
  "ffffffffffffffff",
  "ffffffffLfffffff",
  "ffffffffffffffff",
  "ffffLffffffffLff",
  "ffffffffffffffff"
]),
  grassB: Object.freeze([
  "aaaaaaaaaaaaaaaa",
  "fffLffffffffLfff",
  "aaaaaaaaaaaaaaaa",
  "ffffffffLfffffff",
  "aaffaaaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "ffffLffffffffLff",
  "aaaaaaaaaaaaaaaa",
  "ffffffffmfffffff",
  "aaaaaaaaaaaaaaaa",
  "fffLffffffffLfff",
  "aaaaaaaaaaaaaaaa",
  "ffffffffLfffffff",
  "aaaaaaaaaaaaaaaa",
  "ffffLffffffffLff",
  "aaaaaaaaaaaaaaaa"
]),
  pathA: Object.freeze([
  "tttttttttttttttt",
  "ttlltttttttttttt",
  "tttttttttttttttt",
  "ttttttlltttttttt",
  "tttttttttttttttt",
  "ttttttttttlltttt",
  "tttttttttttttttt",
  "ttttttttttttttll",
  "tttttttttttttttt",
  "ttlltttttttttttt",
  "tttttttttttttttt",
  "ttttttlltttttttt",
  "tttttttttttttttt",
  "ttttttttttlltttt",
  "tttttttttttttttt",
  "ttttttttttttttll"
]),
  pathB: Object.freeze([
  "lttttttttttttttl",
  "ttlltttttttttttt",
  "lttttttttttttttl",
  "ttttttlltttttttt",
  "lttttttttttttttl",
  "ttttttttttlltttt",
  "lttttttttttttttl",
  "ttttttttttttttll",
  "lttttttttttttttl",
  "ttlltttttttttttt",
  "lttttttttttttttl",
  "ttttttlltttttttt",
  "lttttttttttttttl",
  "ttttttttttlltttt",
  "lttttttttttttttl",
  "ttttttttttttttll"
]),
  sandA: Object.freeze([
  "ffffffffffffffff",
  "fffftfffffffffff",
  "ffffffffffffffff",
  "fffffffffftfffff",
  "ffdfffffffffffff",
  "ffffffffffffffff",
  "fffffffffftfffff",
  "ffffffffffffffff",
  "fffftfffffffffff",
  "ffffffffffffffff",
  "fffffffffftfffff",
  "ffffffffffffffff",
  "fffffffffftfffff",
  "ffffffffffffffff",
  "fffftfffffffffff",
  "ffffffffffffffff"
]),
  sandB: Object.freeze([
  "aaaaaaaaaaaaaaaa",
  "aaaaffaaaaaaffaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaffaaaaaaaa",
  "aaaataaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaffaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaffaaaaaaffaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaffaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaataaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "aaaaaaaaaaffaaaa",
  "aaaaaaaaaaaaaaaa"
]),
  waterA: Object.freeze([
  "dddddddddddddddd",
  "ddddLddddddLdddd",
  "dddLddddddddLddd",
  "dddddddddddddddd",
  "aaaaaaaaaaaaaaaa",
  "aaLaaaaaaaLaaaaa",
  "aaaLaaaaaaaaLaaa",
  "aaaaaaaaaaaaaaaa",
  "dddddddddddddddd",
  "ddddLddddddLdddd",
  "dddLddddddddLddd",
  "dddddddddddddddd",
  "aaaaaaaaaaaaaaaa",
  "aaLaaaaaaaLaaaaa",
  "aaaLaaaaaaaaLaaa",
  "aaaaaaaaaaaaaaaa"
]),
  waterB: Object.freeze([
  "aaaaaaaaaaaaaaaa",
  "aaaLaaaaaaaaLaaa",
  "aaLaaaaaaaLaaaaa",
  "aaaaaaaaaaaaaaaa",
  "dddddddddddddddd",
  "ddddLddddddLdddd",
  "dddLddddddddLddd",
  "dddddddddddddddd",
  "aaaaaaaaaaaaaaaa",
  "aaaLaaaaaaaaLaaa",
  "aaLaaaaaaaLaaaaa",
  "aaaaaaaaaaaaaaaa",
  "dddddddddddddddd",
  "ddddLddddddLdddd",
  "dddLddddddddLddd",
  "dddddddddddddddd"
]),
  carpetA: Object.freeze([
  "llllllllllllllll",
  "LLLLLLLLLLLLLLLL",
  "lLLLLmmmmmmLLLLl",
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "LLLLLLLLLLLLLLLL",
  "lLLLmmmmmmmmLLLl",
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "LLLLLLLLLLLLLLLL",
  "lLLLLmmmmmmLLLLl",
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "LLLLLLLLLLLLLLLL",
  "lLLmmmmmmmmmmLLl",
  "LLLLLLLLLLLLLLLL"
]),
  carpetB: Object.freeze([
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "lLLLmmmmmmmmLLLl",
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "LLLLLLLLLLLLLLLL",
  "lLLLLmmmmmmLLLLl",
  "LLLLLLLLLLLLLLLL",
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "lLLmmmmmmmmmmLLl",
  "LLLLLLLLLLLLLLLL",
  "llllllllllllllll",
  "LLLLLLLLLLLLLLLL",
  "lLLLLmmmmmmLLLLl",
  "LLLLLLLLLLLLLLLL"
]),
  lavaA: Object.freeze([
  "dddddddddddddddd",
  "ddddmddddddmdddd",
  "dddmddddddddmddd",
  "dddddddddddddddd",
  "ddddddmddddddmdd",
  "dddddddddddddddd",
  "ddddmddddddmdddd",
  "dddmddddddddmddd",
  "dddddddddddddddd",
  "ddddddmddddddmdd",
  "dddddddddddddddd",
  "ddddmddddddmdddd",
  "dddmddddddddmddd",
  "dddddddddddddddd",
  "ddddddmddddddmdd",
  "dddddddddddddddd"
]),
  lavaB: Object.freeze([
  "dddddddddddddddd",
  "dddmddddddddmddd",
  "ddddddmddddddmdd",
  "dddddddddddddddd",
  "ddddmddddddmdddd",
  "dddddddddddddddd",
  "dddmddddddddmddd",
  "ddddddmddddddmdd",
  "dddddddddddddddd",
  "ddddmddddddmdddd",
  "dddddddddddddddd",
  "dddmddddddddmddd",
  "ddddddmddddddmdd",
  "dddddddddddddddd",
  "ddddmddddddmdddd",
  "dddddddddddddddd"
]),
  caveDepthA: Object.freeze([
  "dddddddddddddddd",
  "ddllddddddddlldd",
  "dddllddddddllddd",
  "dddddddddddddddd",
  "ddddllddddlldddd",
  "dddddddddddddddd",
  "ddllddddddddlldd",
  "dddllddddddllddd",
  "dddddddddddddddd",
  "ddddllddddlldddd",
  "dddddddddddddddd",
  "ddllddddddddlldd",
  "dddllddddddllddd",
  "dddddddddddddddd",
  "ddddllddddlldddd",
  "dddddddddddddddd"
]),
  caveDepthB: Object.freeze([
  "dddddddddddddddd",
  "dddllddddddllddd",
  "ddddllddddlldddd",
  "dddddddddddddddd",
  "ddllddddddddlldd",
  "dddddddddddddddd",
  "dddllddddddllddd",
  "ddddllddddlldddd",
  "dddddddddddddddd",
  "ddllddddddddlldd",
  "dddddddddddddddd",
  "dddllddddddllddd",
  "ddddllddddlldddd",
  "dddddddddddddddd",
  "ddllddddddddlldd",
  "dddddddddddddddd"
]),
  ornateA: Object.freeze([
  "ffffffffffffffff",
  "fffftfffffffffff",
  "ffffffffffffffff",
  "fffLffffffffLfff",
  "ffffffffffffffff",
  "ffffffffmfffffff",
  "ffffffffffffffff",
  "fffftfffffffffff",
  "ffffffffffffffff",
  "fffLffffffffLfff",
  "ffffffffffffffff",
  "ffffffffmfffffff",
  "ffffffffffffffff",
  "fffftfffffffffff",
  "ffffffffffffffff",
  "fffLffffffffLfff"
]),
  ornateB: Object.freeze([
  "aaaaaaaaaaaaaaaa",
  "aaaataaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "fffLffffffffLfff",
  "aaaaaaaaaaaaaaaa",
  "ffffffffmfffffff",
  "aaaaaaaaaaaaaaaa",
  "aaaataaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "fffLffffffffLfff",
  "aaaaaaaaaaaaaaaa",
  "ffffffffmfffffff",
  "aaaaaaaaaaaaaaaa",
  "aaaataaaaaaaaaaa",
  "aaaaaaaaaaaaaaaa",
  "fffLffffffffLfff"
]),
});

// Shared 16x16 landmark matrices. Scene descriptors anchor, flip, and scale
// these maps into larger silhouettes without introducing non-pixel artwork.
export const LANDMARK_MATRICES = Object.freeze({
  grate: Object.freeze([
  "................",
  "..llllllllllll..",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  "..llllllllllll..",
  "................",
  "................"
]),
  pipe: Object.freeze([
  "................",
  "................",
  "....llllll......",
  "...lLLLLLLl.....",
  "...lL....Ll.....",
  "...lL....Ll.....",
  "...lL....Ll.....",
  "...lLLLLLLl.....",
  "....llllll......",
  "......ll........",
  "......ll........",
  "......mm........",
  ".......m........",
  "................",
  "................",
  "................"
]),
  pool: Object.freeze([
  "................",
  "................",
  "..dddddddddddd..",
  ".aaaaaaaaaaaaaa.",
  ".daattddddaattd.",
  ".aaaaaaaaaaaaaa.",
  "..dddddddddddd..",
  "...dddddddddd...",
  "..ddttddddttdd..",
  "...dddddddddd...",
  "..dddddddddddd..",
  "...dddddddddd...",
  "................",
  "................",
  "................",
  "................"
]),
  stalagmite: Object.freeze([
  "................",
  ".......ll.......",
  "......lLLl......",
  "......lLLl......",
  ".....llLLll.....",
  ".....lLLLLl.....",
  "....llLLLLll....",
  "....lLLLLLLl....",
  "...llLLLLLLll...",
  "...lLLLLLLLLl...",
  "..llLLLLLLLLll..",
  "..lLLLLLLLLLLl..",
  ".llLLLLLLLLLLll.",
  "..llllllllllll..",
  "................",
  "................"
]),
  crystal: Object.freeze([
  "................",
  ".....ll..ll.....",
  "....lLLllLLl....",
  "...llLLLLLLll...",
  "..llLLmmLLLLll..",
  "..lLLmmmmLLLLl..",
  ".llLLmmmmLLLLll.",
  ".lLLLmmmmLLLLLl.",
  "..lLLLLLLLLLLl..",
  "...llLLLLLLll...",
  "....lLLLLLLl....",
  ".....llLLll.....",
  "......llll......",
  ".....llllll.....",
  "................",
  "................"
]),
  door: Object.freeze([
  "..llllllllllll..",
  "..lLLLLLLLLLLl..",
  "..lLttttttttLl..",
  "..lLtlllllltl...",
  "..lLtlllllltl...",
  "..lLtllmmlltl...",
  "..lLtlllllltl...",
  "..lLtlllllltl...",
  "..lLttttttttLl..",
  "..lLLLLLLLLLLl..",
  "..llllllllllll..",
  "..l..........l..",
  "..l..........l..",
  "..l..........l..",
  "................",
  "................"
]),
  torch: Object.freeze([
  "................",
  ".......m........",
  "......mMm.......",
  ".....mMMMm......",
  ".....mMMMm......",
  "......mMm.......",
  ".......l........",
  ".......l........",
  "......lll.......",
  "......lll.......",
  ".......l........",
  ".......l........",
  "......lll.......",
  "................",
  "................",
  "................"
]),
  column: Object.freeze([
  "..tttttttttttt..",
  "..gggggggggggg..",
  "..tttttttttttt..",
  "....gttttttg....",
  ".....gttttg.....",
  ".....gtggtg.....",
  ".....gtggtg.....",
  ".....gtggtg.....",
  ".....gtggtg.....",
  ".....gtggtg.....",
  "....gttttttg....",
  "...gttttttttg...",
  "..ggttttttttgg..",
  "..gggggggggggg..",
  "................",
  "................"
]),
  banner: Object.freeze([
  "..LLLLLLLLLLLL..",
  "..l..........l..",
  "...llllllllll...",
  "...lLLLLLLLLl...",
  "...lLmmmmmmLl...",
  "...lLmLLLLmLl...",
  "...lLmLLLLmLl...",
  "...lLmmmmmmLl...",
  "...lLLLLLLLLl...",
  "....lLLLLLLl....",
  "....lLLLLLLl....",
  ".....lLLLLl.....",
  ".....lLLLLl.....",
  "......lLLl......",
  ".......ll.......",
  "................"
]),
  chandelier: Object.freeze([
  ".......gg.......",
  ".......gg.......",
  "....gggggg......",
  "...gttttttg.....",
  "..gt..tt..tg....",
  "..g...tt...g....",
  "..gg..tt..gg....",
  "...gttttttg.....",
  "....gggggg......",
  "...m..mm..m.....",
  "..mtm.mtm.mtm...",
  "..mtm.mtm.mtm...",
  "...m...m...m....",
  "................",
  "................",
  "................"
]),
  hoard: Object.freeze([
  "................",
  "................",
  ".....mmmm.......",
  "...mmMMMMmm.....",
  "..mMMmmmmMMm....",
  ".mMMmmmmmmMMm...",
  ".mMmmmmmmmmMm...",
  "mMMmmmmmmmmMMm..",
  "mMmmmmmmmmmmMm..",
  "lmmmmmmmmmmmml..",
  "lllmmmmmmmmlll..",
  ".llllllllllll...",
  "................",
  "................",
  "................",
  "................"
]),
  bones: Object.freeze([
  "................",
  "..LL......LL....",
  ".LllL....LllL...",
  ".LllLLLLLLllL...",
  "..LllLLLLllL....",
  "...LLLLLLLL.....",
  "..LllL..LllL....",
  ".LllL....LllL...",
  "..LL......LL....",
  "....LLLLLL......",
  "...LllLLllL.....",
  "..LllL..LllL....",
  "..LL......LL....",
  "................",
  "................",
  "................"
]),
  lavaCrack: Object.freeze([
  "................",
  ".....ll.........",
  "....lmm.l.......",
  "...lmmmMl.......",
  "..lmmMMmml......",
  "...lmmMMmml.....",
  "....lmmMMmml....",
  ".....lmmMMmml...",
  "......lmmMMmml..",
  ".......lmmMMml..",
  "........lmmml...",
  ".........lll....",
  "................",
  "................",
  "................",
  "................"
]),
  dais: Object.freeze([
  "................",
  "................",
  "....LLLLLLLL....",
  "...Lll...llL....",
  "..Lll.....llL...",
  "..l.........l...",
  ".lllllllllll....",
  ".lLLLLLLLLLl....",
  ".l..........l...",
  "lll........lll..",
  "lLLLLLLLLLLLLl..",
  "l............l..",
  "llllllllllllll..",
  "................",
  "................",
  "................"
]),
  tomb: Object.freeze([
  "....LLLLLLLL....",
  "...Lll...llL....",
  "..Lll.....llL...",
  "..l...tt...l....",
  "..l...tt...l....",
  "..l..tttt..l....",
  "..l...tt...l....",
  "..l...tt...l....",
  "..l........l....",
  "..llllllllll....",
  ".lLLLLLLLLLLl...",
  ".l..........l...",
  "lll........lll..",
  "................",
  "................",
  "................"
]),
  candle: Object.freeze([
  "................",
  "...m.....m......",
  "..mMm...mMm.....",
  "..mMm...mMm.....",
  "...L.....L......",
  "...L.....L......",
  "..LLL...LLL.....",
  "..L.L...L.L.....",
  "..LLL...LLL.....",
  "...L.....L......",
  "..lll...lll.....",
  ".lllll.lllll....",
  "................",
  "................",
  "................",
  "................"
]),
  runeCircle: Object.freeze([
  ".....mmmm.......",
  "...mm....mm.....",
  "..m..L..L..m....",
  ".m...L..L...m...",
  ".m..LLLLLL..m...",
  "m...L....L...m..",
  "m...L....L...m..",
  "m...L....L...m..",
  ".m..LLLLLL..m...",
  ".m...L..L...m...",
  "..m..L..L..m....",
  "...mm....mm.....",
  ".....mmmm.......",
  "................",
  "................",
  "................"
]),
  altar: Object.freeze([
  "................",
  "...mmmmmmmm.....",
  "..mLLLLLLLLm....",
  "..l..........l..",
  ".lllllllllll....",
  ".lLLLLLLLLLl....",
  ".l....mm....l...",
  ".l....mm....l...",
  ".l..........l...",
  "ll..........ll..",
  "lL..........Ll..",
  "lL..........Ll..",
  "lll........lll..",
  "................",
  "................",
  "................"
]),
  brazier: Object.freeze([
  "................",
  "......m.........",
  ".....mMm........",
  "....mMMMm.......",
  "...mMMMMMm......",
  "....mMMMm.......",
  "...lllllll......",
  "..lLLLLLLLl.....",
  "..lL.....Ll.....",
  "...l.....l......",
  "....l...l.......",
  "....l...l.......",
  "...ll...ll......",
  "..lll...lll.....",
  "................",
  "................"
]),
  tree: Object.freeze([
  "..ll..llll..ll..",
  ".lLLllLLLLllLLl.",
  "lLLLLLLLLLLLLLLl",
  "lLLllLLLLLLllLLl",
  "llLLLLLLLLLLLLll",
  ".lLLllLLLLllLLl.",
  "..lLLLLLLLLLLl..",
  "...llLLLLLLll...",
  "....l..ll..l....",
  ".....l.l..l.....",
  "......l..l......",
  "......lTTl......",
  ".....llTTll.....",
  "....l..TT..l....",
  "...l...TT...l...",
  "..ll..lTTl..ll.."
]),
  fern: Object.freeze([
  "................",
  ".......L........",
  "..L....L....L...",
  "...L...L...L....",
  "....L..L..L.....",
  ".....L.L.L......",
  "..L...LLL...L...",
  "...L..LlL..L....",
  "....L.LlL.L.....",
  ".....LlllL......",
  "......LlL.......",
  "......LlL.......",
  ".....LLlLL......",
  "....L..l..L.....",
  "................",
  "................"
]),
  mushroom: Object.freeze([
  "................",
  "....llllll......",
  "..llLLLLLLll....",
  ".lLLmmLLmmLLl...",
  ".lLLLLLLLLLLl...",
  "..llLLLLLLll....",
  "....lTTTTl......",
  "....lTTTTl......",
  "....lTmmTl......",
  "....lTTTTl......",
  "...llTTTTll.....",
  "..lllllllll.....",
  "................",
  "................",
  "................",
  "................"
]),
  headstone: Object.freeze([
  ".....LLLLLL.....",
  "...LLllllllLL...",
  "..Lll......llL..",
  "..l...tt...l....",
  "..l...tt...l....",
  "..l..tttt..l....",
  "..l...tt...l....",
  "..l...tt...l....",
  "..l........l....",
  "..llllllllll....",
  ".lLLLLLLLLLLl...",
  ".l..........l...",
  "lll........lll..",
  "................",
  "................",
  "................"
]),
  fence: Object.freeze([
  "................",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  ".tttttttttttttt.",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  ".tttttttttttttt.",
  "..l..l..l..l..l.",
  "..L..L..L..L..L.",
  "..l..l..l..l..l.",
  "..l..l..l..l..l.",
  "................",
  "................",
  "................"
]),
  deadTree: Object.freeze([
  "................",
  "..l........l....",
  "...l..ll..l.....",
  "....l.l..l......",
  ".....l..l.......",
  "..l..l..l..l....",
  "...l.l..l.l.....",
  "....ll..ll......",
  ".....lTTl.......",
  ".....lTTl.......",
  "....llTTll......",
  "...l..TT..l.....",
  "..l...TT...l....",
  "......TT........",
  ".....llll.......",
  "................"
]),
  bookshelf: Object.freeze([
  ".llllllllllllll.",
  ".lLLllLLllLLll..",
  ".lLmmLllLmmLll..",
  ".llllllllllllll.",
  ".tttttttttttttt.",
  ".lLLllLLllLLll..",
  ".lLmmLllLmmLll..",
  ".llllllllllllll.",
  ".tttttttttttttt.",
  ".lLLllLLllLLll..",
  ".lLmmLllLmmLll..",
  ".llllllllllllll.",
  ".tttttttttttttt.",
  ".llllllllllllll.",
  "................",
  "................"
]),
  desk: Object.freeze([
  "................",
  "................",
  "..LLLLLLLLLLLL..",
  "..l..........l..",
  ".llllllllllllll.",
  ".lLLLLLLLLLLLl..",
  ".l....mm......l.",
  ".l....mm......l.",
  ".l..........l...",
  "..l........l....",
  "..l........l....",
  "..l........l....",
  ".ll........ll...",
  "................",
  "................",
  "................"
]),
  book: Object.freeze([
  "................",
  "...LLLL..LLLL...",
  "..LllLLllLLllL..",
  ".LllttLLLLttllL.",
  ".LlttttttttttlL.",
  ".LlttmttttmttlL.",
  ".LlttttttttttlL.",
  "..LllttttttllL..",
  "...LLll..llLL...",
  ".....m..m.......",
  "....m....m......",
  "................",
  "................",
  "................",
  "................",
  "................"
]),
  vines: Object.freeze([
  "..LL....LL......",
  "..Ll....Ll......",
  "...Ll..Ll.......",
  "...Ll..Ll.......",
  "....LllL........",
  "....LllL..L.....",
  ".....LlL.Ll.....",
  ".....LlL.Ll.....",
  "..L..LlL..Ll....",
  "..Ll.LlL...Ll...",
  "...Ll.LlL...Ll..",
  "...Ll.LlL...Ll..",
  "....L..L.....L..",
  "....m..m.....m..",
  "................",
  "................"
]),
  giantMushroom: Object.freeze([
  "....llllllll....",
  "..llLLLLLLLLll..",
  ".lLLmmLLLLmmLLl.",
  "lLLLLLLLLLLLLLLl",
  "lLLmmLLLLLLmmLLl",
  ".llLLLLLLLLLLll.",
  "...llLLLLLLll...",
  ".....lTTTTl.....",
  ".....lTTTTl.....",
  ".....lTmmTl.....",
  ".....lTTTTl.....",
  "....llTTTTll....",
  "...lllTTTTlll...",
  "..lllllTTlllll..",
  "................",
  "................"
]),
  spores: Object.freeze([
  "................",
  "..m.....m.......",
  "....m......m....",
  "..m...mm....m...",
  ".....m..m.......",
  "...m......m.....",
  "..m..m.....m....",
  ".....m..m.......",
  "...m......m..m..",
  "..m....m........",
  ".....m....m.....",
  "...m......m.....",
  "................",
  "................",
  "................",
  "................"
]),
  arch: Object.freeze([
  ".....llllll.....",
  "...llLLLLLLll...",
  "..lLLddddddLLl..",
  ".lLLddddddddLLl.",
  ".lLddddddddddLl.",
  "lLLddddddddddLLl",
  "lLddddddddddddLl",
  "lLddddddddddddLl",
  "lLddddddddddddLl",
  "lLddddddddddddLl",
  "lLddddddddddddLl",
  "lLddddddddddddLl",
  "llddddddddddddll",
  "llddddddddddddll",
  "llddddddddddddll",
  "llddddddddddddll"
]),
  stalactite: Object.freeze([
  "................",
  ".....llllll.....",
  "....lLLLLLLl....",
  "...lLLLLLLLLl...",
  "...lLLllLLLLl...",
  "....lLLllLLl....",
  "....lLLLLLLl....",
  ".....lLLLLl.....",
  ".....lLllLl.....",
  "......lLLl......",
  "......lLLl......",
  ".......ll.......",
  ".......ll.......",
  "................",
  "................",
  "................"
]),
  rock: Object.freeze([
  "................",
  "......llll......",
  "....llLLLLll....",
  "...lLLLLLLLLl...",
  "..lLLllLLLLLLl..",
  ".lLLllLLLLLLLLl.",
  ".lLllLLLLLLLLLl.",
  "lLLllLLLLLLLLLLl",
  "lLllLLLLLLLLLLLl",
  "lLLLLLLLLLLLLLLl",
  ".llllllllllllll.",
  "..llllllllllll..",
  "................",
  "................",
  "................",
  "................"
]),
  window: Object.freeze([
  ".....gggggg.....",
  "...ggttttttgg...",
  "..gttttttttttg..",
  ".gttffffffffttg.",
  ".gtfffaaaaafftg.",
  ".gtffaaaaaafftg.",
  ".gtffaaaaaafftg.",
  ".gtfffaaaaafftg.",
  ".gttffffffffttg.",
  ".gttffaammffttg.",
  ".gttffaammffttg.",
  ".gttffffffffttg.",
  "..gttttttttttg..",
  "...ggttttttgg...",
  ".....gggggg.....",
  "................"
]),
  soulFire: Object.freeze([
  "................",
  ".......m........",
  "......mmm.......",
  ".....mmmmm......",
  "....mmmmmmm.....",
  "...mmmmmmmmm....",
  "...mmmtmmmmm....",
  "..mmmmtmmmmmm...",
  "..mmmmtmmmmmm...",
  "...mmmmmmmmm....",
  "....mmmmmmm.....",
  ".....mmmmm......",
  "......lll.......",
  ".....lllll......",
  "................",
  "................"
]),
  sarcophagus: Object.freeze([
  "...llllllllll...",
  "..lLLLLLLLLLLl..",
  "..lLttttttttLl..",
  "..lLtllllllLt...",
  "..lLtllmmllLt...",
  "..lLtllllllLt...",
  "..lLttttttttLl..",
  "..lLLLLLLLLLLl..",
  "...llllllllll...",
  "....l......l....",
  "....l......l....",
  "...ll......ll...",
  "................",
  "................",
  "................",
  "................"
]),
  cross: Object.freeze([
  "................",
  "......ll........",
  ".....lLLl.......",
  ".....lLLl.......",
  "..lllLLLLlll....",
  "..lLLLLLLLLl....",
  "..lllLLLLlll....",
  ".....lLLl.......",
  ".....lLLl.......",
  ".....lLLl.......",
  ".....lLLl.......",
  "....llLLll......",
  "...llllllll.....",
  "................",
  "................",
  "................"
]),
  mausoleum: Object.freeze([
  ".....llllll.....",
  "...llttttttll...",
  "..lttttttttttl..",
  ".lttttttttttttl.",
  "llttttttttttttll",
  "llllllllllllllll",
  "llttttttttttttll",
  "llttddddddddttll",
  "llttddddddddttll",
  "llttddddddddttll",
  "llttddddddddttll",
  "llttddddddddttll",
  "llttddddddddttll",
  "llllllllllllllll",
  "ll............ll",
  "................"
]),
  globe: Object.freeze([
  "................",
  ".....llllll.....",
  "...llLLLLLLll...",
  "..lLLmmmmmmLLl..",
  ".lLLmmMMMMmmLLl.",
  ".lLmmMMMMMMmmLl.",
  ".lLmmMMMMMMmmLl.",
  ".lLLmmMMMMmmLLl.",
  "..lLLmmmmmmLLl..",
  "...llLLLLLLll...",
  ".....llllll.....",
  ".......tt.......",
  ".......tt.......",
  "......tttt......",
  ".....tttttt.....",
  "................"
]),
  rubble: Object.freeze([
  "................",
  "................",
  ".....gg..gg.....",
  "...ggttggttgg...",
  "..gttttggttttg..",
  ".gttggttttggttg.",
  ".gtggttttttggtg.",
  "ggttggttttggttgg",
  "gttttttttttttttg",
  ".gggggggggggggg.",
  "..gg..gggg..gg..",
  "................",
  "................",
  "................",
  "................",
  "................"
]),
  lightShaft: Object.freeze([
  "..mm............",
  "...mm...........",
  "....mm..........",
  ".....mm.........",
  "......mm........",
  ".......mm.......",
  "........mm......",
  ".........mm.....",
  "..........mm....",
  "...........mm...",
  "............mm..",
  ".............mm.",
  "..............mm",
  "................",
  "................",
  "................"
]),
  bush: Object.freeze([
  "................",
  "................",
  ".....llllll.....",
  "...llLLLLLLll...",
  "..lLLddddddLLl..",
  ".lLLddLLLLddLLl.",
  ".lLddLLLLLLddLl.",
  "lLLddLLLLLLddLLl",
  "lLddLLLLLLLLddLl",
  "lLLddLLLLLLddLLl",
  ".lLLddddddddLLl.",
  "..llLLLLLLLLll..",
  "....llTTTTll....",
  ".....llllll.....",
  "................",
  "................"
]),
  brokenColumn: Object.freeze([
  ".....gg..gg.....",
  "....gttggttg....",
  "...gttttttttg...",
  "...gggggggggg...",
  "....gttttttg....",
  "....gtggttgg....",
  "....gtggttgg....",
  "....gtggttgg....",
  "....gtggttgg....",
  "....gtggttgg....",
  "...gttttttttg...",
  "..ggttttttttgg..",
  "..gggggggggggg..",
  "................",
  "................",
  "................"
]),
  flower: Object.freeze([
  "................",
  "................",
  "................",
  "................",
  ".......m........",
  "......mMm.......",
  ".....mMMMm......",
  "......mMm.......",
  ".......t........",
  ".......t........",
  "......tTt.......",
  ".....t...t......",
  "................",
  "................",
  "................",
  "................"
]),
});

// Each scene references shared matrices rather than owning a duplicate
// renderer or duplicate tile set. Weights are relative tile-selection weights.
// Regions are tile-unit overlays; landmark scale is integer nearest-neighbor
// scaling, and floor-layer centralFade keeps combat space readable.
export const SCENE_ART = Object.freeze({
  "sewer": Object.freeze({
    "id": "sewer",
    "name": "Sewer",
    "palette": Object.freeze({
      "floor": "#263b4a",
      "floorAlt": "#2e4656",
      "floorDark": "#162b3a",
      "grid": "#101d2a",
      "detail": "#4f7180",
      "landmarkDark": "#101c28",
      "landmarkLight": "#8aa4ad",
      "ambient": "#6ea8b8"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "flagC",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "flagA",
        "weight": 3
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 2
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "waterA",
        "x": 0,
        "y": 14,
        "w": 15,
        "h": 3,
        "alpha": 0.88,
        "flipX": false,
        "flipY": false,
        "borderRole": "landmarkLight",
        "borderAlpha": 0.5
      }),
      Object.freeze({
        "matrix": "waterB",
        "x": 15,
        "y": 14,
        "w": 15,
        "h": 3,
        "alpha": 0.88,
        "flipX": false,
        "flipY": false,
        "borderRole": "landmarkLight",
        "borderAlpha": 0.5
      }),
      Object.freeze({
        "matrix": "brickA",
        "x": 0,
        "y": 0,
        "w": 30,
        "h": 2,
        "alpha": 0.42,
        "flipX": false,
        "flipY": false
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "arch",
        "anchor": Object.freeze({
          "x": 13,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "arch",
        "anchor": Object.freeze({
          "x": 0,
          "y": 5
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.82,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "arch",
        "anchor": Object.freeze({
          "x": 27,
          "y": 5
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.82,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "pipe",
        "anchor": Object.freeze({
          "x": 2,
          "y": 2
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "pipe",
        "anchor": Object.freeze({
          "x": 25,
          "y": 2
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "grate",
        "anchor": Object.freeze({
          "x": 1,
          "y": 11
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.86,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "grate",
        "anchor": Object.freeze({
          "x": 26,
          "y": 11
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.86,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "drip",
      "role": "ambient",
      "density": 0.42,
      "speed": 0.45,
      "area": Object.freeze({
        "x": 0,
        "y": 2,
        "w": 30,
        "h": 12
      })
    })
  }),
  "cave": Object.freeze({
    "id": "cave",
    "name": "Cave",
    "palette": Object.freeze({
      "floor": "#302f46",
      "floorAlt": "#3b3853",
      "floorDark": "#1d1b30",
      "grid": "#11101f",
      "detail": "#625d78",
      "landmarkDark": "#11101d",
      "landmarkLight": "#9b8bd9",
      "ambient": "#75b9ff"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "stoneA",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "flagC",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "caveDepthA",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.9,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "caveDepthB",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.9,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "stoneB",
        "x": 0,
        "y": 14,
        "w": 30,
        "h": 3,
        "alpha": 0.42,
        "flipX": false,
        "flipY": false
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({
          "x": 1,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({
          "x": 8,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({
          "x": 15,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({
          "x": 22,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({
          "x": 26,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.85,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalagmite",
        "anchor": Object.freeze({
          "x": 1,
          "y": 13
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalagmite",
        "anchor": Object.freeze({
          "x": 26,
          "y": 13
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "rock",
        "anchor": Object.freeze({
          "x": 0,
          "y": 4
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.8,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "rock",
        "anchor": Object.freeze({
          "x": 26,
          "y": 8
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.8,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({
          "x": 3,
          "y": 11
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.95,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({
          "x": 25,
          "y": 10
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({
          "x": 7,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.72,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "dust",
      "role": "ambient",
      "density": 0.24,
      "speed": 0.2,
      "area": Object.freeze({
        "x": 1,
        "y": 2,
        "w": 28,
        "h": 14
      })
    })
  }),
  "hallway": Object.freeze({
    "id": "hallway",
    "name": "Basic hallway",
    "palette": Object.freeze({
      "floor": "#4a4140",
      "floorAlt": "#55494a",
      "floorDark": "#342e35",
      "grid": "#211d29",
      "detail": "#80706a",
      "landmarkDark": "#211a20",
      "landmarkLight": "#c49a6c",
      "ambient": "#f6c85f"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "flagA",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "flagB",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "flagC",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "brickA",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.72,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "brickB",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.72,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "brickB",
        "x": 0,
        "y": 3,
        "w": 4,
        "h": 11,
        "alpha": 0.62,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "brickA",
        "x": 26,
        "y": 3,
        "w": 4,
        "h": 11,
        "alpha": 0.62,
        "flipX": false,
        "flipY": false
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "door",
        "anchor": Object.freeze({
          "x": 2,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "door",
        "anchor": Object.freeze({
          "x": 25,
          "y": 1
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "torch",
        "anchor": Object.freeze({
          "x": 8,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.95,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "torch",
        "anchor": Object.freeze({
          "x": 20,
          "y": 1
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.95,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "grate",
        "anchor": Object.freeze({
          "x": 1,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.55,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "grate",
        "anchor": Object.freeze({
          "x": 26,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.55,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "torch",
      "role": "ambient",
      "density": 0.2,
      "speed": 0.7,
      "area": Object.freeze({
        "x": 1,
        "y": 1,
        "w": 28,
        "h": 4
      })
    })
  }),
  "castle-hallway": Object.freeze({
    "id": "castle-hallway",
    "name": "Castle hallway",
    "palette": Object.freeze({
      "floor": "#394355",
      "floorAlt": "#46516a",
      "floorDark": "#273043",
      "grid": "#171d2d",
      "detail": "#d7e6ff",
      "landmarkDark": "#3b1f2d",
      "landmarkLight": "#8f3046",
      "ambient": "#f6c85f"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "flagA",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "flagB",
        "weight": 3
      }),
      Object.freeze({
        "matrix": "ornateA",
        "weight": 2
      }),
      Object.freeze({
        "matrix": "ornateB",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "ornateA",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.7,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "ornateB",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.7,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "ornateB",
        "x": 0,
        "y": 3,
        "w": 3,
        "h": 11,
        "alpha": 0.55,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "ornateA",
        "x": 27,
        "y": 3,
        "w": 3,
        "h": 11,
        "alpha": 0.55,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "carpetA",
        "x": 12,
        "y": 3,
        "w": 3,
        "h": 14,
        "alpha": 0.64,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.72,
        "borderRole": "ambient",
        "borderAlpha": 0.62
      }),
      Object.freeze({
        "matrix": "carpetB",
        "x": 15,
        "y": 3,
        "w": 3,
        "h": 14,
        "alpha": 0.64,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.72,
        "borderRole": "ambient",
        "borderAlpha": 0.62
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({
          "x": 2,
          "y": 4
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({
          "x": 25,
          "y": 4
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({
          "x": 6,
          "y": 3
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.82,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({
          "x": 22,
          "y": 3
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.82,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({
          "x": 5,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({
          "x": 23,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "window",
        "anchor": Object.freeze({
          "x": 10,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "window",
        "anchor": Object.freeze({
          "x": 17,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "chandelier",
        "anchor": Object.freeze({
          "x": 14,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "torch",
      "role": "ambient",
      "density": 0.18,
      "speed": 0.55,
      "area": Object.freeze({
        "x": 2,
        "y": 0,
        "w": 26,
        "h": 5
      })
    })
  }),
  "dragon-den": Object.freeze({
    "id": "dragon-den",
    "name": "Dragon den",
    "palette": Object.freeze({
      "floor": "#4b3538",
      "floorAlt": "#59403e",
      "floorDark": "#302630",
      "grid": "#1d1622",
      "detail": "#8b5146",
      "landmarkDark": "#241d29",
      "landmarkLight": "#f6c85f",
      "ambient": "#ffb05c"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "stoneA",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 3
      }),
      Object.freeze({
        "matrix": "flagC",
        "weight": 2
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "caveDepthB",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.82,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "caveDepthA",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.82,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "lavaA",
        "x": 0,
        "y": 14,
        "w": 10,
        "h": 3,
        "alpha": 0.86,
        "flipX": false,
        "flipY": false,
        "borderRole": "ambient",
        "borderAlpha": 0.42
      }),
      Object.freeze({
        "matrix": "lavaB",
        "x": 20,
        "y": 14,
        "w": 10,
        "h": 3,
        "alpha": 0.86,
        "flipX": false,
        "flipY": false,
        "borderRole": "ambient",
        "borderAlpha": 0.42
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "hoard",
        "anchor": Object.freeze({
          "x": 23,
          "y": 2
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.98,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "hoard",
        "anchor": Object.freeze({
          "x": 2,
          "y": 3
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "lavaCrack",
        "anchor": Object.freeze({
          "x": 1,
          "y": 11
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "lavaCrack",
        "anchor": Object.freeze({
          "x": 26,
          "y": 10
        }),
        "flipX": true,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.85,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "lavaCrack",
        "anchor": Object.freeze({
          "x": 13,
          "y": 14
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.58,
        "scale": 2,
        "layer": "floor",
        "centralFade": 0.5
      }),
      Object.freeze({
        "matrix": "bones",
        "anchor": Object.freeze({
          "x": 5,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "bones",
        "anchor": Object.freeze({
          "x": 23,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "stalagmite",
        "anchor": Object.freeze({
          "x": 0,
          "y": 5
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.48,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "stalagmite",
        "anchor": Object.freeze({
          "x": 27,
          "y": 5
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.48,
        "scale": 3
      })
    ]),
    "ambient": Object.freeze({
      "type": "ember",
      "role": "ambient",
      "density": 0.36,
      "speed": 0.6,
      "area": Object.freeze({
        "x": 0,
        "y": 1,
        "w": 30,
        "h": 16
      })
    })
  }),
  "necromancer-main-room": Object.freeze({
    "id": "necromancer-main-room",
    "name": "Necromancer main room",
    "palette": Object.freeze({
      "floor": "#282b43",
      "floorAlt": "#303350",
      "floorDark": "#1d2033",
      "grid": "#11152a",
      "detail": "#4c506d",
      "landmarkDark": "#171b2d",
      "landmarkLight": "#9b8bd9",
      "ambient": "#78d69b"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "flagC",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "stoneA",
        "weight": 3
      }),
      Object.freeze({
        "matrix": "flagA",
        "weight": 2
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "ornateB",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.5,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "ornateA",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.5,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "carpetB",
        "x": 12,
        "y": 4,
        "w": 6,
        "h": 13,
        "alpha": 0.3,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.5,
        "borderRole": "ambient",
        "borderAlpha": 0.32
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "runeCircle",
        "anchor": Object.freeze({
          "x": 13,
          "y": 7
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.62,
        "scale": 4,
        "layer": "floor",
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "sarcophagus",
        "anchor": Object.freeze({
          "x": 12,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "dais",
        "anchor": Object.freeze({
          "x": 12,
          "y": 4
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.72,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "soulFire",
        "anchor": Object.freeze({
          "x": 3,
          "y": 5
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "soulFire",
        "anchor": Object.freeze({
          "x": 24,
          "y": 5
        }),
        "flipX": true,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({
          "x": 0,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({
          "x": 27,
          "y": 1
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "candle",
        "anchor": Object.freeze({
          "x": 7,
          "y": 11
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "candle",
        "anchor": Object.freeze({
          "x": 21,
          "y": 11
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "mote",
      "role": "ambient",
      "density": 0.28,
      "speed": 0.25,
      "area": Object.freeze({
        "x": 2,
        "y": 1,
        "w": 26,
        "h": 16
      })
    })
  }),
  "cultist-ritual-room": Object.freeze({
    "id": "cultist-ritual-room",
    "name": "Cultist ritual room",
    "palette": Object.freeze({
      "floor": "#453338",
      "floorAlt": "#513b3d",
      "floorDark": "#302630",
      "grid": "#1d1622",
      "detail": "#7d4b4b",
      "landmarkDark": "#241d29",
      "landmarkLight": "#e56b5d",
      "ambient": "#f6c85f"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "flagC",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 3
      }),
      Object.freeze({
        "matrix": "flagA",
        "weight": 2
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "brickB",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.62,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "brickA",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 3,
        "alpha": 0.62,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "brickA",
        "x": 0,
        "y": 3,
        "w": 3,
        "h": 11,
        "alpha": 0.5,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "brickB",
        "x": 27,
        "y": 3,
        "w": 3,
        "h": 11,
        "alpha": 0.5,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "carpetA",
        "x": 13,
        "y": 4,
        "w": 4,
        "h": 13,
        "alpha": 0.34,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.55,
        "borderRole": "ambient",
        "borderAlpha": 0.4
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "runeCircle",
        "anchor": Object.freeze({
          "x": 13,
          "y": 7
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.66,
        "scale": 4,
        "layer": "floor",
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "altar",
        "anchor": Object.freeze({
          "x": 12,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.98,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "dais",
        "anchor": Object.freeze({
          "x": 12,
          "y": 4
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.7,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "brazier",
        "anchor": Object.freeze({
          "x": 4,
          "y": 5
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "brazier",
        "anchor": Object.freeze({
          "x": 23,
          "y": 5
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({
          "x": 1,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({
          "x": 26,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "candle",
        "anchor": Object.freeze({
          "x": 8,
          "y": 11
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "candle",
        "anchor": Object.freeze({
          "x": 20,
          "y": 11
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "ember",
      "role": "ambient",
      "density": 0.3,
      "speed": 0.65,
      "area": Object.freeze({
        "x": 1,
        "y": 1,
        "w": 28,
        "h": 16
      })
    })
  }),
  "forest": Object.freeze({
    "id": "forest",
    "name": "Forest",
    "palette": Object.freeze({
      "floor": "#315b4d",
      "floorAlt": "#3b6854",
      "floorDark": "#23453d",
      "grid": "#172f2d",
      "detail": "#8a5a32",
      "landmarkDark": "#1d382f",
      "landmarkLight": "#78d69b",
      "ambient": "#d4e157"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "grassA",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "grassB",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "soilA",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "pathA",
        "x": 13,
        "y": 4,
        "w": 4,
        "h": 13,
        "alpha": 0.58,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.65
      }),
      Object.freeze({
        "matrix": "pathB",
        "x": 9,
        "y": 10,
        "w": 12,
        "h": 3,
        "alpha": 0.5,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.6
      }),
      Object.freeze({
        "matrix": "pathA",
        "x": 5,
        "y": 13,
        "w": 8,
        "h": 3,
        "alpha": 0.46,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.6
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({
          "x": 2,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.98,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({
          "x": 24,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.98,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({
          "x": 0,
          "y": 10
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.94,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({
          "x": 27,
          "y": 10
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.94,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({
          "x": 5,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({
          "x": 23,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "fern",
        "anchor": Object.freeze({
          "x": 8,
          "y": 13
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.82,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "fern",
        "anchor": Object.freeze({
          "x": 20,
          "y": 13
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.82,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "flower",
        "anchor": Object.freeze({
          "x": 10,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.85,
        "scale": 1
      }),
      Object.freeze({
        "matrix": "flower",
        "anchor": Object.freeze({
          "x": 18,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.85,
        "scale": 1
      }),
      Object.freeze({
        "matrix": "flower",
        "anchor": Object.freeze({
          "x": 12,
          "y": 15
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.7,
        "scale": 1
      }),
      Object.freeze({
        "matrix": "lightShaft",
        "anchor": Object.freeze({
          "x": 5,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.32,
        "scale": 4,
        "layer": "floor",
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "lightShaft",
        "anchor": Object.freeze({
          "x": 20,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.32,
        "scale": 3,
        "layer": "floor",
        "centralFade": 0.55
      })
    ]),
    "ambient": Object.freeze({
      "type": "leaf",
      "role": "ambient",
      "density": 0.24,
      "speed": 0.3,
      "area": Object.freeze({
        "x": 0,
        "y": 1,
        "w": 30,
        "h": 16
      })
    })
  }),
  "graveyard": Object.freeze({
    "id": "graveyard",
    "name": "Graveyard",
    "palette": Object.freeze({
      "floor": "#343d46",
      "floorAlt": "#404a50",
      "floorDark": "#252d38",
      "grid": "#171e29",
      "detail": "#5d6b6c",
      "landmarkDark": "#202832",
      "landmarkLight": "#a7a9b8",
      "ambient": "#9b8bd9"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "soilB",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "soilA",
        "weight": 3
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "pathB",
        "x": 13,
        "y": 5,
        "w": 4,
        "h": 12,
        "alpha": 0.32,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "caveDepthB",
        "x": 0,
        "y": 0,
        "w": 30,
        "h": 1,
        "alpha": 0.35,
        "flipX": false,
        "flipY": false
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "mausoleum",
        "anchor": Object.freeze({
          "x": 2,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "mausoleum",
        "anchor": Object.freeze({
          "x": 21,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.88,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "headstone",
        "anchor": Object.freeze({
          "x": 5,
          "y": 5
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.92,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "headstone",
        "anchor": Object.freeze({
          "x": 10,
          "y": 11
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.82,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "headstone",
        "anchor": Object.freeze({
          "x": 20,
          "y": 5
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.92,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "headstone",
        "anchor": Object.freeze({
          "x": 24,
          "y": 11
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.82,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "cross",
        "anchor": Object.freeze({
          "x": 7,
          "y": 9
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "cross",
        "anchor": Object.freeze({
          "x": 22,
          "y": 9
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "deadTree",
        "anchor": Object.freeze({
          "x": 0,
          "y": 7
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "deadTree",
        "anchor": Object.freeze({
          "x": 27,
          "y": 7
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.95,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "fence",
        "anchor": Object.freeze({
          "x": 12,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.7,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "fence",
        "anchor": Object.freeze({
          "x": 16,
          "y": 1
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.7,
        "scale": 2
      })
    ]),
    "ambient": Object.freeze({
      "type": "fog",
      "role": "ambient",
      "density": 0.38,
      "speed": 0.15,
      "area": Object.freeze({
        "x": 0,
        "y": 5,
        "w": 30,
        "h": 12
      })
    })
  }),
  "arcane-library": Object.freeze({
    "id": "arcane-library",
    "name": "Arcane library",
    "palette": Object.freeze({
      "floor": "#38304b",
      "floorAlt": "#45385b",
      "floorDark": "#272238",
      "grid": "#171426",
      "detail": "#8a5a32",
      "landmarkDark": "#211a31",
      "landmarkLight": "#c48be8",
      "ambient": "#75b9ff"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "woodA",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "woodB",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "flagC",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "carpetA",
        "x": 11,
        "y": 4,
        "w": 4,
        "h": 13,
        "alpha": 0.46,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.65,
        "borderRole": "ambient",
        "borderAlpha": 0.42
      }),
      Object.freeze({
        "matrix": "carpetB",
        "x": 15,
        "y": 4,
        "w": 4,
        "h": 13,
        "alpha": 0.46,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.65,
        "borderRole": "ambient",
        "borderAlpha": 0.42
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({
          "x": 0,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({
          "x": 5,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({
          "x": 22,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({
          "x": 27,
          "y": 1
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.96,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "desk",
        "anchor": Object.freeze({
          "x": 4,
          "y": 11
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.92,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "desk",
        "anchor": Object.freeze({
          "x": 23,
          "y": 11
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.92,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "globe",
        "anchor": Object.freeze({
          "x": 7,
          "y": 7
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "globe",
        "anchor": Object.freeze({
          "x": 21,
          "y": 7
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "book",
        "anchor": Object.freeze({
          "x": 14,
          "y": 14
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.78,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "candle",
        "anchor": Object.freeze({
          "x": 10,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.86,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "candle",
        "anchor": Object.freeze({
          "x": 18,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.86,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "runeCircle",
        "anchor": Object.freeze({
          "x": 13,
          "y": 7
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.38,
        "scale": 3,
        "layer": "floor",
        "centralFade": 0.45
      })
    ]),
    "ambient": Object.freeze({
      "type": "spark",
      "role": "ambient",
      "density": 0.24,
      "speed": 0.35,
      "area": Object.freeze({
        "x": 2,
        "y": 1,
        "w": 26,
        "h": 16
      })
    })
  }),
  "sunlit-ruins": Object.freeze({
    "id": "sunlit-ruins",
    "name": "Sunlit ruins",
    "palette": Object.freeze({
      "floor": "#5a4d42",
      "floorAlt": "#6a5949",
      "floorDark": "#403831",
      "grid": "#29251f",
      "detail": "#d8c49a",
      "landmarkDark": "#342d27",
      "landmarkLight": "#78d69b",
      "ambient": "#f6c85f"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "sandA",
        "weight": 5
      }),
      Object.freeze({
        "matrix": "sandB",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 1
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "ornateB",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.42,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "ornateA",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.42,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "stoneB",
        "x": 0,
        "y": 2,
        "w": 4,
        "h": 12,
        "alpha": 0.38,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "stoneA",
        "x": 26,
        "y": 2,
        "w": 4,
        "h": 12,
        "alpha": 0.38,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "sandB",
        "x": 12,
        "y": 4,
        "w": 6,
        "h": 13,
        "alpha": 0.3,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.6
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "brokenColumn",
        "anchor": Object.freeze({
          "x": 3,
          "y": 3
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.94,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "brokenColumn",
        "anchor": Object.freeze({
          "x": 24,
          "y": 3
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.94,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "brokenColumn",
        "anchor": Object.freeze({
          "x": 1,
          "y": 10
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "brokenColumn",
        "anchor": Object.freeze({
          "x": 26,
          "y": 10
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({
          "x": 7,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.72,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({
          "x": 20,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.72,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "rubble",
        "anchor": Object.freeze({
          "x": 6,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "rubble",
        "anchor": Object.freeze({
          "x": 22,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "rubble",
        "anchor": Object.freeze({
          "x": 11,
          "y": 14
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.7,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "vines",
        "anchor": Object.freeze({
          "x": 5,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.86,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "vines",
        "anchor": Object.freeze({
          "x": 22,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.86,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "lightShaft",
        "anchor": Object.freeze({
          "x": 9,
          "y": 0
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.34,
        "scale": 4,
        "layer": "floor",
        "centralFade": 0.6
      }),
      Object.freeze({
        "matrix": "lightShaft",
        "anchor": Object.freeze({
          "x": 18,
          "y": 0
        }),
        "flipX": true,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.34,
        "scale": 3,
        "layer": "floor",
        "centralFade": 0.6
      })
    ]),
    "ambient": Object.freeze({
      "type": "dust",
      "role": "ambient",
      "density": 0.22,
      "speed": 0.2,
      "area": Object.freeze({
        "x": 0,
        "y": 0,
        "w": 30,
        "h": 17
      })
    })
  }),
  "mushroom-grotto": Object.freeze({
    "id": "mushroom-grotto",
    "name": "Mushroom grotto",
    "palette": Object.freeze({
      "floor": "#29434b",
      "floorAlt": "#34515a",
      "floorDark": "#1d3039",
      "grid": "#111f2b",
      "detail": "#b8d8c8",
      "landmarkDark": "#172a33",
      "landmarkLight": "#78d6c8",
      "ambient": "#c48be8"
    }),
    "tiles": Object.freeze([
      Object.freeze({
        "matrix": "soilB",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "stoneA",
        "weight": 4
      }),
      Object.freeze({
        "matrix": "stoneB",
        "weight": 2
      })
    ]),
    "regions": Object.freeze([
      Object.freeze({
        "matrix": "caveDepthA",
        "x": 0,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.78,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "caveDepthB",
        "x": 15,
        "y": 0,
        "w": 15,
        "h": 2,
        "alpha": 0.78,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "waterA",
        "x": 0,
        "y": 14,
        "w": 15,
        "h": 3,
        "alpha": 0.78,
        "flipX": false,
        "flipY": false,
        "borderRole": "landmarkLight",
        "borderAlpha": 0.42
      }),
      Object.freeze({
        "matrix": "waterB",
        "x": 15,
        "y": 14,
        "w": 15,
        "h": 3,
        "alpha": 0.78,
        "flipX": false,
        "flipY": false,
        "borderRole": "landmarkLight",
        "borderAlpha": 0.42
      }),
      Object.freeze({
        "matrix": "waterB",
        "x": 0,
        "y": 9,
        "w": 5,
        "h": 5,
        "alpha": 0.6,
        "flipX": false,
        "flipY": false,
        "borderRole": "landmarkLight",
        "borderAlpha": 0.35
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "giantMushroom",
        "anchor": Object.freeze({
          "x": 2,
          "y": 1
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.98,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "giantMushroom",
        "anchor": Object.freeze({
          "x": 24,
          "y": 2
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.96,
        "scale": 4
      }),
      Object.freeze({
        "matrix": "giantMushroom",
        "anchor": Object.freeze({
          "x": 0,
          "y": 9
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "giantMushroom",
        "anchor": Object.freeze({
          "x": 27,
          "y": 9
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 3
      }),
      Object.freeze({
        "matrix": "mushroom",
        "anchor": Object.freeze({
          "x": 7,
          "y": 12
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "mushroom",
        "anchor": Object.freeze({
          "x": 21,
          "y": 12
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.88,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({
          "x": 5,
          "y": 10
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({
          "x": 23,
          "y": 10
        }),
        "flipX": true,
        "flipY": false,
        "role": "landmarkLight",
        "alpha": 0.9,
        "scale": 2
      }),
      Object.freeze({
        "matrix": "pool",
        "anchor": Object.freeze({
          "x": 12,
          "y": 13
        }),
        "flipX": false,
        "flipY": false,
        "role": "landmarkDark",
        "alpha": 0.62,
        "scale": 2,
        "layer": "floor",
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "spores",
        "anchor": Object.freeze({
          "x": 13,
          "y": 4
        }),
        "flipX": false,
        "flipY": false,
        "role": "ambient",
        "alpha": 0.52,
        "scale": 2,
        "layer": "floor",
        "centralFade": 0.5
      })
    ]),
    "ambient": Object.freeze({
      "type": "spore",
      "role": "ambient",
      "density": 0.36,
      "speed": 0.25,
      "area": Object.freeze({
        "x": 1,
        "y": 1,
        "w": 28,
        "h": 16
      })
    })
  })
});

export const SCENE_IDS = Object.freeze(Object.keys(SCENE_ART));

export default SCENE_ART;
