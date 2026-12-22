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
  'material',
  'accent',
  'shade',
]);

export const MATRIX_ROLE_KEYS = Object.freeze({
  f: 'floor',
  a: 'floorAlt',
  d: 'floorDark',
  g: 'grid',
  t: 'detail',
  l: 'landmarkDark',
  L: 'landmarkLight',
  M: 'material',
  T: 'accent',
  h: 'shade',
  m: 'ambient',
});

// Shared ground tiles. Every matrix is exactly 16 rows of 16 characters.
export const TILE_MATRICES = Object.freeze({
  flagA: Object.freeze([
  "daaaaaaaaaaaaafd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "afffaaaffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "afffffffffffffdd",
  "dddddddddddddddd"
]),
  flagB: Object.freeze([
  "dffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "ffffffffffffffdd",
  "dddddddddddddddd"
]),
  flagC: Object.freeze([
  "daaaaaaaaaaaaafd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffddd",
  "affffffffffddffd",
  "afffffffffdffffd",
  "affffffffdfffffd",
  "afffaaaffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "afffffffffffffdd",
  "dddddddddddddddd"
]),
  brickA: Object.freeze([
  "ttttttttttttttdg",
  "aaaaaaaaaaaaaadg",
  "ffffffffffffffdg",
  "ffffffffffffffdg",
  "ffffffffffffffdg",
  "fffffffffffffddg",
  "dddddddddddddddg",
  "gggggggggggggggg",
  "ttttttdgtttttttt",
  "aaaaaadgaaaaaaaa",
  "ffffffdgffffffff",
  "ffffffdgffffffff",
  "ffffffdgffffffff",
  "fffffddgffffffff",
  "dddddddgdddddddd",
  "gggggggggggggggg"
]),
  brickB: Object.freeze([
  "ttttttttttdgtttt",
  "aaaaaaaaaadgaaaa",
  "ffffffffffdgffff",
  "ffffffffffdgffff",
  "ffffffffffdgffff",
  "fffffffffddgffff",
  "dddddddddddgdddd",
  "gggggggggggggggg",
  "ttdgtttttttttttt",
  "aadgaaaaaaaaaaaa",
  "ffdgffffffffffff",
  "ffdgffffffffffff",
  "ffdgffffffffffff",
  "fddgffffffffffff",
  "dddgdddddddddddd",
  "gggggggggggggggg"
]),
  stoneA: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffaaaffffff",
  "fffffaaaffffffff",
  "ffffafffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffdd",
  "ffffffffffddddff",
  "fffffffffdffffff",
  "fffffffddfffffff",
  "fffffdddaaffffff",
  "dddddaafffffffff",
  "ffafffffffffffff",
  "ffffffffffffaaff",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  stoneB: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "faaaffffffffffff",
  "aafffffffffffffa",
  "ffffffffffffffaf",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffaaffffffffffff",
  "affffffffffffffa",
  "ffffffffffffafff",
  "ffffffaaffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  soilA: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffaaaffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffffddfff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffaaaffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  soilB: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffffffaaa",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffddfffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffffffaaa",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  woodA: Object.freeze([
  "aaaaaaaaaaaaaaad",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "fffffffffffffffd",
  "ffaaaaaffffffffd",
  "fffffffffffffffd",
  "ffffffffffaaaaad",
  "dddddddddddddddd",
  "aaaaaaadaaaaaaaa",
  "fffffffdffffffff",
  "fffffffdffffffff",
  "fffffffdffffffff",
  "fffffffdffaaaaaf",
  "fffffffdffffffff",
  "ffaaaaadffffffff",
  "dddddddddddddddd"
]),
  woodB: Object.freeze([
  "aaaaaaaaaaadaaaa",
  "fffffffffffdffff",
  "fffffffffffdffff",
  "fffffffffffdffff",
  "aaaffffffffdffaa",
  "fffffffffffdffff",
  "ffffffaaaaadffff",
  "dddddddddddddddd",
  "aaadaaaaaaaaaaaa",
  "fffdffffffffffff",
  "fffdffffffffffff",
  "fffdffffffffffff",
  "fffdffaaaaafffff",
  "fffdffffffffffff",
  "aaadffffffffffaa",
  "dddddddddddddddd"
]),
  grassA: Object.freeze([
  "ffffffffffffffff",
  "ffffafffffffffff",
  "ffafafffffffffff",
  "fffaafffffffffff",
  "fffddfffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffaaff",
  "fffffffffffaffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffafaffff",
  "ffffffffffaaffff",
  "fffffffffddfffff",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  grassB: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffdf",
  "ffffffffffffdfdf",
  "fffffffffffffddf",
  "fffffffffffffddf",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffddffffffff",
  "fffffdffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffdfdffffffffff",
  "ffffddffffffffff",
  "fffddfffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  pathA: Object.freeze([
  "tttt......tttttt",
  "ttttt.......tttt",
  ".ttttt..........",
  "...ttt......tt..",
  "............t...",
  ".......tttttt...",
  "..t...tttttttt..",
  ".....tttttttt...",
  ".....ttttttt....",
  "......tttt......",
  ".tt.............",
  ".tttt......ttt..",
  "tttttt..tttttttt",
  "tttttt..tttttttt",
  "ttttt....ttttttt",
  "tttt......tttttt"
]),
  pathB: Object.freeze([
  "tttttt......tttt",
  "tttt.......ttttt",
  "..........ttttt.",
  "..tt......ttt...",
  "...t............",
  "...tttttt.......",
  "..tttttttt...t..",
  "...tttttttt.....",
  "....ttttttt.....",
  "......tttt......",
  ".............tt.",
  "..ttt......tttt.",
  "tttttttt..tttttt",
  "tttttttt..tttttt",
  "ttttttt....ttttt",
  "tttttt......tttt"
]),
  sandA: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffaaaffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffffddfff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffaaaffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  sandB: Object.freeze([
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffffffaaa",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffddfffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "ffffffffffffffff",
  "fffffffffffffaaa",
  "ffffffffffffffff",
  "ffffffffffffffff"
]),
  waterA: Object.freeze([
  "dddddddddddddddd",
  "fffffdddddddffff",
  "fffaaaffffffaaff",
  "fffffftttfffffff",
  "dddffffffffffffd",
  "dddddddddfffdddd",
  "ggggggdddddddggg",
  "ggddddddddddddgg",
  "ddddffffdddddddd",
  "ffffffaaafffffff",
  "aaatffffffffttaa",
  "ffffffffffffaaaf",
  "ddddfffffffddddd",
  "dddddddddddddddd",
  "ggggdddddddddggg",
  "dddddddddddddddd"
]),
  waterB: Object.freeze([
  "dddddddddddddddd",
  "ddddddfffffffffd",
  "ffffffaafffffaaa",
  "tttfffffffffffff",
  "fffffffffddddfff",
  "dddfffdddddddddd",
  "dddddddggggggggg",
  "ddddddddggggdddd",
  "ffddddddddddddff",
  "aaafffffffffffff",
  "ffffffttaaaaatff",
  "ffffffaaafffffff",
  "fffffdddddddddff",
  "dddddddddddddddd",
  "dddddddgggggggdd",
  "dddddddddddddddd"
]),
  carpetA: Object.freeze([
  "thhhhhhhhhhhhhht",
  "hhhhhhhhhhhhhhhh",
  "hhhhhhhtthhhhhhh",
  "hhhhhhtttthhhhhh",
  "hhhhhtthhtthhhhh",
  "hhhhtthhhhtthhhh",
  "hhhtthhtthhtthhh",
  "hhtthhtTtthhtthh",
  "hhtthhtTtthhtthh",
  "hhhtthhtthhtthhh",
  "hhhhtthhhhtthhhh",
  "hhhhhtthhtthhhhh",
  "hhhhhhtttthhhhhh",
  "hhhhhhhtthhhhhhh",
  "hhhhhhhhhhhhhhhh",
  "thhhhhhhhhhhhhht"
]),
  carpetB: Object.freeze([
  "thhhhhhhhhhhhhht",
  "hhhhhhhhhhhhhhhh",
  "hhhhhhhtthhhhhhh",
  "hhhhhhtttthhhhhh",
  "hhhhhtthhtthhhhh",
  "hhhhtthhhhtthhhh",
  "hhhtthhtthhtthhh",
  "hhtthhtttthhtthh",
  "hhtthhtttthhtthh",
  "hhhtthhtthhtthhh",
  "hhhhtthhhhtthhhh",
  "hhhhhtthhtthhhhh",
  "hhhhhhtttthhhhhh",
  "hhhhhhhtthhhhhhh",
  "hhhhhhhhhhhhhhhh",
  "thhhhhhhhhhhhhht"
]),
  lavaA: Object.freeze([
  "hhhgggggggghhhhh",
  "hhhhhhggghhhhhhh",
  "hhhTThhhhhhhhTTh",
  "hTTTTTTTTThhTThh",
  "TThhhhhhhhTTTTTT",
  "hhhhggggghhhTTTh",
  "hggggggggggghhhh",
  "gggggggggggggggg",
  "ggghhhhggggggggg",
  "ghhhhhhhhhggghhg",
  "hhhhhhTThhhhhhhh",
  "TTTTTTTTTTTTTTTT",
  "TThhhhhhhhhhTTTT",
  "hhhhgggghhhhhhhh",
  "hggggggggghhhhhh",
  "hhggggggggghhhhh"
]),
  lavaB: Object.freeze([
  "hhhhhgggggggghhh",
  "hhhhhhhggghhhhhh",
  "hTThhhhhhhhTThhh",
  "hhTThhTTTTTTTTTh",
  "TTTTTThhhhhhhhTT",
  "hTTThhhggggghhhh",
  "hhhhgggggggggggh",
  "gggggggggggggggg",
  "ggggggggghhhhggg",
  "ghhggghhhhhhhhhg",
  "hhhhhhhhTThhhhhh",
  "TTTTTTTTTTTTTTTT",
  "TTTThhhhhhhhhhTT",
  "hhhhhhhhgggghhhh",
  "hhhhhhgggggggggh",
  "hhhhhggggggggghh"
]),
  caveDepthA: Object.freeze([
  "llllllllllllllll",
  "llllllllllllllll",
  "llllllllllllllll",
  "lllllgggglllllll",
  "llggggggggglllll",
  "gggggggggggggggg",
  "ggggddgggggggggg",
  "gggddddggggggggg",
  "ggdddddddddggggg",
  "dddddfffddddgggd",
  "ddfffddddddddddd",
  "ffffddddddffffdf",
  "ffddddddffffdddd",
  "dddddfffffdddddd",
  "dddffffffddddddd",
  "ffffffddddddddff"
]),
  caveDepthB: Object.freeze([
  "llllllllllllllll",
  "llllllllllllllll",
  "llllllllllllllll",
  "gggllllllllllllg",
  "ggggglllllllgggg",
  "gggggggggggggggg",
  "ggggggggggggggdd",
  "dggggggggggggddd",
  "dddddgggggggdddd",
  "ffddddgggddddddf",
  "ddddddddddddfffd",
  "ddddffffdfffffdd",
  "ddffffddddffdddd",
  "ffffdddddddddddf",
  "fffddddddddddfff",
  "ddddddddffffffff"
]),
  ornateA: Object.freeze([
  "tttttttttttttttd",
  "affffffffffffffd",
  "afaaaaaaaaaaaffd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaaaaaaaaaaaffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "dddddddddddddddd"
]),
  ornateB: Object.freeze([
  "tttttttttttttttd",
  "affffffffffffffd",
  "afaaaaaaaaaaaffd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffaaffffafd",
  "afaffffaaffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaffffffffffafd",
  "afaaaaaaaaaaaffd",
  "affffffffffffffd",
  "affffffffffffffd",
  "dddddddddddddddd"
]),
});

// Shared 16x16 landmark matrices. Scene descriptors anchor, flip, and scale
// these maps into larger silhouettes without introducing non-pixel artwork.
export const LANDMARK_MATRICES = Object.freeze({
  grate: Object.freeze([
  "................",
  ".llllllllllllll.",
  ".lLLMMMMMMMMLLl.",
  ".lMttttttttttMl.",
  ".lMlglgllglglMl.",
  ".ltlglgllglgltl.",
  ".ltlglgllglgltl.",
  ".ltlglgllglgltl.",
  ".ltlglgllglgltl.",
  ".ltlglgllglgltl.",
  ".ltlglgllglgltl.",
  ".ltlglgllglgltl.",
  ".lMttttttttttMl.",
  ".llMMMMMMMMMMll.",
  "..llllllllllll..",
  "................"
]),
  pipe: Object.freeze([
  "....lllllll.....",
  "...lLMtttttl....",
  "...lMMttggtl....",
  "...lMMtgggtl....",
  "..lLLMMtttttl...",
  "..lMtTttttTtl...",
  "...lMMttgggl....",
  "...lMMtggggll...",
  "...lMMtggglMMl..",
  "...lMMtgglMlltl.",
  "...lMMtgglMlltl.",
  "....lMtttlMlltl.",
  ".....llllltmmtl.",
  "..........lMMl..",
  "..........mMmm..",
  ".........tMtMMt."
]),
  pool: Object.freeze([
  "................",
  "................",
  "................",
  "................",
  "......ttttt.....",
  "....ttgggggtt...",
  "..ttggMMMMgggt..",
  ".tggMMtttgggggt.",
  ".tgggggggMMgggt.",
  "..ttggggggggtt..",
  "....tttttttt....",
  "................",
  "................",
  "................",
  "................",
  "................"
]),
  stalagmite: Object.freeze([
  "................",
  "..........ll....",
  ".........lMl....",
  ".........lMtl...",
  "........lLMtl...",
  ".....l..lMMtl...",
  "....lMl.lMMtl...",
  "....lMtlMMttll..",
  "...lMMtlMMttgMl.",
  "...lMMtMMttglMt.",
  "..lMMttMMttglMtl",
  "..lMMtMMtgllMttl",
  ".lMMttMtgllMtttl",
  ".lMttttglgtttggl",
  "lttgggggggggggll",
  "llllllllllllllll"
]),
  crystal: Object.freeze([
  "................",
  ".........m......",
  "........mLT.....",
  ".......mLLT.....",
  ".......LMTTh....",
  "......mLMThh....",
  "..m...LLMThh....",
  "..Lm..LMThh...m.",
  "..LMT.LMThh..mL.",
  "..LMTTLMThh.mLT.",
  "...LMTTMThhmLTT.",
  "...LMTTMThhLTT..",
  "..llMTTMThMTTh..",
  ".lttllhhhlhhhll.",
  "..llllllllllll..",
  "................"
]),
  door: Object.freeze([
  "......llll......",
  "....llLMMLll....",
  "...lLMtMMtMLl...",
  "..lLMttllttMLl..",
  ".lLMtlgllgltMLl.",
  ".lMtlgThhTgltMl.",
  "lLLlgThtthTglLLl",
  "lMMlThtttthTlMMl",
  "lttlhtthhtthlttl",
  "lLLlgggggggglLLl",
  "lMtlhtmTTmthltMl",
  "lMtlhTgTTgThltMl",
  "lMtlhtthhtthltMl",
  "lLMlgggggggglMLl",
  "lttlhthhhhthlttl",
  "llllllllllllllll"
]),
  torch: Object.freeze([
  "................",
  "........T.......",
  ".......Tm.......",
  ".......TmT......",
  ".....T.mmmT.....",
  ".....TTmmLT.....",
  ".....TmmLLT.....",
  ".....lMMMMl.....",
  "......lTtl......",
  "......lTtl......",
  ".....lMTtl......",
  ".....lMttl......",
  "......ltl.......",
  ".......l........",
  "................",
  "................"
]),
  column: Object.freeze([
  ".llllllllllllll.",
  ".lLLLLMMMMLLLLl.",
  ".lMMtMMMMMMtMMl.",
  "..lhththhththl..",
  "..lMMMMMMMMMMl..",
  "...lLMhtthMLl...",
  "...lLMhtthMLl...",
  "...lLMhtthMLl...",
  "...lLMhtthMLl...",
  "...lLMhtthMLl...",
  "...lMMhtthMMl...",
  "...lMMhtthMMl...",
  "..lLLMMMMMMLLl..",
  "..lttttttttttl..",
  ".lLMMMMMMMMMMLl.",
  ".llllllllllllll."
]),
  banner: Object.freeze([
  ".l...l....l...l.",
  ".mMMMMMMMMMMMMm.",
  "..lThTTTTTThTl..",
  "..lThhhTThhhTl..",
  "..lThThTThThTl..",
  "..lThThmmhThTl..",
  "..lThTmTTmThTl..",
  "..lThhTmmThhTl..",
  "..lThThmmhThTl..",
  "..lThhhTThhhTl..",
  "..lMhThTThThMl..",
  "..lThhTTTThhTl..",
  "..llMThTThTMll..",
  "....lMThhTMl....",
  ".....llMMll.....",
  ".......ll......."
]),
  chandelier: Object.freeze([
  ".......ll.......",
  ".......TT.......",
  ".......ll.......",
  "......lMMl......",
  ".....lMllMl.....",
  "....lMllllMl....",
  "...lMllMMllMl...",
  "..lMlllgglllMl..",
  ".mll.mlgglm.llm.",
  ".Tl..TlgglT..lT.",
  ".lMMlMlgglMlMMl.",
  "..lTMMTMMTMMTl..",
  "...lglmMMmlgl...",
  ".....llTTll.....",
  ".......mm.......",
  "................"
]),
  hoard: Object.freeze([
  "................",
  "................",
  "................",
  ".........lll....",
  "........lTmTl...",
  "......llTMMTll..",
  ".....lmmTTTTmTl.",
  "....lTTmTThTThl.",
  "..llmTTThhTmmTTl",
  ".lmTTTmmThTThhTl",
  ".lTTThhllLLLlll.",
  "lTTmhhlTMTMTTMTl",
  "lhThhhlMTTmmTMTl",
  ".lhhhhhMTTTTTMTl",
  "..lllllMMMMMMMMl",
  ".......llllllll."
]),
  bones: Object.freeze([
  "................",
  "..M...........M.",
  "..LM.........ML.",
  "...LMlllllllML..",
  "....lLLMMMMMl...",
  "....lMMtMMtttl..",
  "....lMllMMlltl..",
  "....ltllMMlltl..",
  ".....lMMllMtl...",
  "......lMttMl....",
  "...M..lMlMtl.M..",
  "....MM.llll.M...",
  ".....tM....Mt...",
  "..MMM..MMMM..MM.",
  "................",
  "................"
]),
  lavaCrack: Object.freeze([
  "...........T....",
  "..........Th....",
  "........TT......",
  ".......Tm.......",
  ".......hT.......",
  ".....hhT..TTTh..",
  "...hTTmTTT......",
  ".....Tm.........",
  "......TmT.......",
  ".......TmTh.....",
  "......TT........",
  "..hhhTm.........",
  "....Tm..........",
  "...TT...........",
  "..hT............",
  "..T............."
]),
  dais: Object.freeze([
  "................",
  "................",
  "...llllllllll...",
  "..lLLLLLLLLLLl..",
  "..lMMMMMMMMMMl..",
  ".lttttttttttttl.",
  ".lLLLLLLLLLLLLl.",
  ".lMMMMMMMMMMMMl.",
  "lttttttttttttttl",
  "lLLLLLLLLLLLLLLl",
  "lMMMMMMMMMMMMMMl",
  "llllllllllllllll",
  "................",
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
  "........m.......",
  ".......Tm.......",
  "........T.......",
  "...m...LMt......",
  "..Tm...LMt..m...",
  "...T...LMt..mT..",
  "..LMt..LMt...T..",
  "..LMt..LMt..LMt.",
  "..LMtlLMttl.LMt.",
  "..LMtMMttttlLMt.",
  ".lMMMMMMMMMMttl.",
  "...llllllllll...",
  "................",
  "................",
  "................"
]),
  runeCircle: Object.freeze([
  "......TTTT......",
  "....TT....TT....",
  "...T...TT...T...",
  "..T..TT..TT..T..",
  ".T..T......T..T.",
  ".T.T...mm...T.T.",
  "T..T..m..m..T..T",
  "T.m..m....m..m.T",
  "T.m..m....m..m.T",
  "T..T..m..m..T..T",
  ".T.T...mm...T.T.",
  ".T..T......T..T.",
  "..T..TT..TT..T..",
  "...T...TT...T...",
  "....TT....TT....",
  "......TTTT......"
]),
  altar: Object.freeze([
  "................",
  "..m..........m..",
  "..T....mm....T..",
  "..M...lLLl...M..",
  "..M..lMLLMl..M..",
  ".lMLlMllllMlLMl.",
  ".lMMlLllllLlMMl.",
  ".lttllMMMMllttl.",
  "lMMMMllllllMMMMl",
  "lLLMMTTTTTTMMLLl",
  ".lMthTTmmTThtMl.",
  ".lMthTmhhmThtMl.",
  ".lMthTTmmTThtMl.",
  ".lMthhhhhhhhtMl.",
  "lLMMMTTTTTTMMMLl",
  "llllllllllllllll"
]),
  brazier: Object.freeze([
  "................",
  ".......mm.......",
  ".....T.TT.T.....",
  ".....TmmmmT.....",
  "...T.TTmmTT.T...",
  "...TTTmmmmTTT...",
  "...TTmmLLmmTT...",
  "..lLMMMMMMMMLl..",
  "..lMtTtMMtTtMl..",
  "...lttMttMttl...",
  "....lMMttMMl....",
  ".....lMttMl.....",
  ".....lMttMl.....",
  "....lLMttMLl....",
  "...lMMMMMMMMl...",
  "...llllllllll..."
]),
  tree: Object.freeze([
  "......llll......",
  "....llLLMMll....",
  "...lLLMMMMhMl...",
  "..lMMMhhLLMMll..",
  ".llLLhMMMhhMMhl.",
  "lLLMMMhhhhhllhl.",
  "lMMhhlhhllTlhhll",
  ".lhlTlhlTtllhMMl",
  "..llTttlTlgllhhl",
  "....lTTtlgll.ll.",
  ".....lTttl......",
  ".....lTttl......",
  "....lTTttgl.....",
  "...lTltltgtl....",
  "..llgltllglltl..",
  ".ll.lll..ll.lll."
]),
  fern: Object.freeze([
  "................",
  "................",
  ".........L......",
  ".....L..LM..M...",
  ".....ML.Mh.LM...",
  "...M..M.M.LM....",
  "...ML.MhM.h..LL.",
  "....hMhMh.hLMh..",
  ".LLM..hhMhMh....",
  "...hMM.hhM..LM..",
  ".....hh.MhMMh...",
  "..LLMMh.hhh.....",
  "....hhhhhl......",
  "......lll.......",
  "................",
  "................"
]),
  mushroom: Object.freeze([
  "................",
  "................",
  "................",
  "......llll......",
  ".....lmmMMll....",
  "....lLMMmMhhl...",
  "...lMmmMhhhhhl..",
  "...lhhhTTTThhl..",
  "....lllMLMlll...",
  ".......lMtl.ll..",
  "..llll.lMtlLmMl.",
  ".lmMMhlMMtlhThhl",
  ".lhTThlMttl.lMl.",
  "..llMllthhtlltl.",
  "..lMlltllllhlll.",
  "...ll..........."
]),
  headstone: Object.freeze([
  "................",
  "................",
  "......llll......",
  "....llLMMLll....",
  "...lLLMMMMLLl...",
  "...lMMMttMMMl...",
  "..lLMttllttMLl..",
  "..lMMtlllltMMl..",
  "..lMMttllttMMl..",
  "..lMMttllttMMl..",
  "..lMMttttttMMl..",
  "..lMMtMttMtMMl..",
  "..lMtggttggtMl..",
  ".lLLMMMMMMMMLLl.",
  ".llttttttttttll.",
  "..llllllllllll.."
]),
  fence: Object.freeze([
  "................",
  "................",
  "..M....M....M...",
  ".lMl..lMl..lMl..",
  "..l....l....l...",
  "..M....M....M...",
  "..M....M....M...",
  "lMMMMMMMMMMMMMMl",
  "llllllllllllllll",
  "..M....M....M...",
  "..M....M....M...",
  "llttttttttttttll",
  "..l....l....l...",
  "..l....l....l...",
  "..l....l....l...",
  "................"
]),
  deadTree: Object.freeze([
  ".....l.....l....",
  ".l...l....lg....",
  ".ll..lg..lg..l..",
  "..lg..lggl..lg..",
  "l..lg.lMl.lll...",
  "ll..lllMllg...l.",
  ".lgg..lMtl...ll.",
  "...ll.lMtl.llg..",
  ".....llMtllg....",
  "......lMttl.....",
  ".....lMtltl.....",
  ".....lMltgl.....",
  "....lMtlltgl....",
  "...lMtl.llgtl...",
  "..lltll.l.lltl..",
  ".ll.ll.....lll.."
]),
  bookshelf: Object.freeze([
  ".llllllllllllll.",
  "lLLLLMMMMMMMMMMl",
  "lMtllllllllllltl",
  "lMlTMLThMMThMltl",
  "lMlTtLThMMThMltl",
  "lMMMMMMMMMMMMMtl",
  "lttllllllllllltl",
  "lMlLMhTMTTLMhltl",
  "lMlMMhTMTtLMhltl",
  "lMlMMhTMTTLMhltl",
  "lMMMMMMMMMMMMMtl",
  "lttllllllllllltl",
  "lMlTMhLLThMTMltl",
  "lMlTMhMMThMTMltl",
  "lMMMMMMMMMMMMMtl",
  "llllllllllllllll"
]),
  desk: Object.freeze([
  "................",
  "................",
  "...........m....",
  "...........M....",
  ".....LLMML.M....",
  "....lMMtMMlM....",
  "..lMMMMMMMMMMl..",
  ".lLLLMMMMMMMMtl.",
  ".lMtttttttttttl.",
  ".llMllllllllMll.",
  "..lMl......lMl..",
  "..ltl......ltl..",
  "..lll......lll..",
  "................",
  "................",
  "................"
]),
  book: Object.freeze([
  "................",
  "................",
  "................",
  ".......m........",
  ".....m....m.....",
  "..MMM....MMMM...",
  "..MLLMM.MMLLM...",
  ".lMLttMLMttLMl..",
  ".lMLLLMLMLLLMl..",
  ".lMLttMLMttLMl..",
  ".lMMMMMLMMMMMl..",
  ".lTTTTTmTTTTTl..",
  "..llllTTlllll...",
  ".......T........",
  "................",
  "................"
]),
  vines: Object.freeze([
  ".TT..TTT..TTT.T.",
  ".TTTT.hTTTh.TTT.",
  "..ThT.TTh...ThT.",
  "..hTT..hT..TT.h.",
  "..Th...TTh.TT...",
  "..T...TT...hT...",
  ".TT....T....Th..",
  ".Th....h....T...",
  "..T....T...TT...",
  "..h....T....h...",
  "..T....h....T...",
  ".......T....h...",
  ".......T........",
  ".......h........",
  "................",
  "................"
]),
  giantMushroom: Object.freeze([
  "......llll......",
  "....llLLMMll....",
  "...lLmMLLMMhl...",
  "..lLMMMmmMhhhl..",
  ".lLmMMhhhhhhThl.",
  ".lMMhhhhTTTTTTl.",
  "lLhhTTTmTTTThhhl",
  "lTTThhhhlllhhhhl",
  ".llllmTTTmTllll.",
  ".....lLLMtl.....",
  ".....lLMttl.....",
  "....lLMtttl.....",
  "....lMMthhtl....",
  "...lLMthlhhtl...",
  "..lMhtll.lhhhl..",
  "..llll....llll.."
]),
  spores: Object.freeze([
  "................",
  ".........m......",
  ".....T..mTm.....",
  ".........m......",
  "................",
  "..m.........T...",
  ".mTm............",
  "..m....m........",
  "......mTm.......",
  ".......m....m...",
  "...........mTm..",
  "....m.......m...",
  "...mTm..........",
  "....m.....T.....",
  "................",
  "................"
]),
  arch: Object.freeze([
  ".....llllll.....",
  "....lLLMMLLl....",
  "..llLMmttmMLll..",
  ".lLMttMllMttMLl.",
  ".lMttMlgglMttMl.",
  "lLMtMlgllglMtMLl",
  "lMtMlglMMlglMtMl",
  "lLtllglMMlglltLl",
  "lMMllglMMlgllMMl",
  "lLLllglMMlgllLLl",
  "lMtllglMMlglltMl",
  "lMtllglMMlglltMl",
  "lMMllglMMlgllMMl",
  "lLLllglMMlgllLLl",
  "lttllggggggllttl",
  "llllllllllllllll"
]),
  stalactite: Object.freeze([
  "llllllllllllllll",
  "lMtttMllLMMtltll",
  ".lMtMtllMMtltMl.",
  ".lMtltMlMMtlMtl.",
  ".lttlltlMMtlMtl.",
  "..ltlltlMttlMtl.",
  "..ltl.llMttlttl.",
  "..lll..lMttlttl.",
  "...l...lMtl.lt..",
  ".......lMtl.ll..",
  ".......lMtl..l..",
  ".......ltl......",
  ".......ltl......",
  ".......ltl......",
  "........l.......",
  "................"
]),
  rock: Object.freeze([
  "................",
  "................",
  "................",
  "................",
  ".....llllll.....",
  "....lLLMMMMl....",
  "...lMMMtttttl...",
  "..lLMtttttggl...",
  "..lMtttgggtttl..",
  ".lMttgggttgggl..",
  ".lttgllttgggggl.",
  "lttglMMlgglllll.",
  "lgglMtttllMtttl.",
  ".llgggggglgggl..",
  "...llllll.lll...",
  "................"
]),
  window: Object.freeze([
  ".......ll.......",
  "......lMMl......",
  ".....lLMMLl.....",
  "....lLMllMLl....",
  "...lLMlTTlMLl...",
  "..lLMlTmmTlMLl..",
  "..lMlTMllMTlMl..",
  ".lLMlTTMMTTlMLl.",
  ".lMtlgThhTgltMl.",
  ".lMllMlTTlMllMl.",
  ".lMtllMLLMlltMl.",
  ".lMtlMlmmlMltMl.",
  ".lMtlTlhhlTltMl.",
  ".lMMlTlhhlTlMMl.",
  "lLLMMMMMMMMMMLLl",
  ".llllllllllllll."
]),
  soulFire: Object.freeze([
  "...........m....",
  "......m...m.....",
  ".....m..mT......",
  ".....Tm.mT..m...",
  "....mTmTmT.m....",
  "....TmmmmmTT....",
  "....TmlmmlmT....",
  ".....Tmmmmm.....",
  "......TmTmT.....",
  "...lLLMMMMMMl...",
  "....lMtttttl....",
  ".....llMMll.....",
  "......lMtl......",
  ".....lLMttl.....",
  "....lMMMMttl....",
  "....llllllll...."
]),
  sarcophagus: Object.freeze([
  "......llll......",
  "....llLMMLll....",
  "...lLMttttMLl...",
  "..lMMllMMllMMl..",
  "..lMtllLLlltMl..",
  "..lMtlMllMltMl..",
  "..lMtlMLLMltMl..",
  "..lMtlhllhltMl..",
  "..lMtTMMMMTtMl..",
  "..lMtllTTlltMl..",
  "..lMtlhllhltMl..",
  "..lMtlhllhltMl..",
  "..lMtllhhlltMl..",
  "...lMMttttMMl...",
  "....lLMMMMLl....",
  ".....llllll....."
]),
  cross: Object.freeze([
  "......llll......",
  ".....lLMMLl.....",
  ".....lMMMMl.....",
  ".....lMMMMl.....",
  "..lllLMMMMLlll..",
  ".lLLMMMMMMMMLLl.",
  ".lMMttttttttMMl.",
  "..llltMttMtlll..",
  ".....lMttMl.....",
  ".....lMttMl.....",
  ".....lMttMl.....",
  ".....lMttMl.....",
  "....lLMMMMLl....",
  "...lLMMMMMMLl...",
  "...lttttttttl...",
  "...llllllllll..."
]),
  mausoleum: Object.freeze([
  ".......MM.......",
  "......MMMM......",
  ".......MM.......",
  "......lMMl......",
  "....llLMMLll....",
  "..llLMMttMMLll..",
  ".lLLMttllttMLLl.",
  "lLLttllmmllttLLl",
  "lMMMMMMMMMMMMMMl",
  ".lMltlllllltlMl.",
  ".lMtlggllggltMl.",
  ".lMtlggllggltMl.",
  ".lMtlggllggltMl.",
  ".lMtlggllggltMl.",
  "lLLMMttttttMMLLl",
  "llllllllllllllll"
]),
  globe: Object.freeze([
  "................",
  ".......m........",
  ".....lMMMll.....",
  "....lMTTTMMl....",
  "...lMLmTThhMl...",
  "...lTTmmThMTl...",
  "...lTThhMMTTl...",
  "...lThMMhhTtl...",
  "....lMhhhhhl....",
  ".....llttll.....",
  ".......Ml.......",
  "......lMl.......",
  ".....lMMMll.....",
  "....lMMMMttl....",
  ".....llllll.....",
  "................"
]),
  rubble: Object.freeze([
  "................",
  "................",
  "................",
  "................",
  "................",
  ".....lll........",
  "....lLMtl...ll..",
  "...lMMttl..lMtl.",
  "..lLtttll..ltll.",
  "..lttllLMlltttl.",
  ".lgllLMtttlgggl.",
  ".llgggggggllll..",
  "...lllllll......",
  "................",
  "................",
  "................"
]),
  lightShaft: Object.freeze([
  ".mmmTm..m.......",
  "..mmmTm..m......",
  "...mmmTm..m.....",
  "....mmmTm..m....",
  "....TmmmTm..m...",
  ".....TmmmTm..m..",
  "......TmmmTm..m.",
  ".......TmmmTm...",
  ".......TTmmmTm..",
  "........TTmmmTm.",
  ".........TTmmTm.",
  "..........TTmmT.",
  "...........TTmT.",
  "............TTT.",
  ".............T..",
  "................"
]),
  bush: Object.freeze([
  "................",
  "................",
  "................",
  "................",
  "................",
  "......ll...l....",
  "....llLMlllMl...",
  "...lLMhhMMhhll..",
  ".llMMhLLLhLLMMl.",
  "lLMhhMMhhhMMhhl.",
  "lMMhlhhMMhhlhhhl",
  ".lhhllhhhlhhllhl",
  "..llllllgllllll.",
  "................",
  "................",
  "................"
]),
  brokenColumn: Object.freeze([
  "................",
  ".........lll....",
  "........lLMtl...",
  "......llMMttl...",
  ".....lLMtMMtl...",
  "....lMMhtMMtl...",
  "....lMMhtMMtl...",
  "....lMMhtMttl...",
  "....lMtltMttl...",
  "....lMtltMttl...",
  "....lMtltMttl...",
  "...lLMMMTMMttl..",
  "...lMMTTTtttttl.",
  "..lMMMMtttggttl.",
  "..lllllllllllll.",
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
      "floor": "#203138",
      "floorAlt": "#26393f",
      "floorDark": "#19272f",
      "grid": "#101e27",
      "detail": "#345259",
      "landmarkDark": "#0c151e",
      "landmarkLight": "#739494",
      "ambient": "#73aea0",
      "material": "#46646a",
      "accent": "#976f47",
      "shade": "#273d49"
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
        "flipY": false
      }),
      Object.freeze({
        "matrix": "waterB",
        "x": 15,
        "y": 14,
        "w": 15,
        "h": 3,
        "alpha": 0.88,
        "flipX": false,
        "flipY": false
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
        "matrix": "pool",
        "anchor": Object.freeze({ "x": 1, "y": 3 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "pool",
        "anchor": Object.freeze({ "x": 25, "y": 3 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "grate",
        "anchor": Object.freeze({ "x": 8, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "grate",
        "anchor": Object.freeze({ "x": 20, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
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
      "floor": "#29283c",
      "floorAlt": "#302e44",
      "floorDark": "#222134",
      "grid": "#18172b",
      "detail": "#494161",
      "landmarkDark": "#100f20",
      "landmarkLight": "#8b86bd",
      "ambient": "#88c2cf",
      "material": "#575581",
      "accent": "#477ca1",
      "shade": "#363354"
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
        "matrix": "rock",
        "anchor": Object.freeze({ "x": 4, "y": 13 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({ "x": 2, "y": 14 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "stalagmite",
        "anchor": Object.freeze({ "x": 23, "y": 14 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({ "x": 19, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "rock",
        "anchor": Object.freeze({ "x": 26, "y": 5 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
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
      "floor": "#342d32",
      "floorAlt": "#373035",
      "floorDark": "#2a252e",
      "grid": "#201c26",
      "detail": "#54434a",
      "landmarkDark": "#14121c",
      "landmarkLight": "#99735a",
      "ambient": "#dba957",
      "material": "#695053",
      "accent": "#a06439",
      "shade": "#432e35"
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
        "matrix": "banner",
        "anchor": Object.freeze({ "x": 11, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({ "x": 17, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "door",
        "anchor": Object.freeze({ "x": 13, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 4
      }),
      Object.freeze({
        "matrix": "torch",
        "anchor": Object.freeze({ "x": 0, "y": 8 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "torch",
        "anchor": Object.freeze({ "x": 28, "y": 8 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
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
      "floor": "#293044",
      "floorAlt": "#30374b",
      "floorDark": "#222739",
      "grid": "#171c30",
      "detail": "#414965",
      "landmarkDark": "#101323",
      "landmarkLight": "#858dae",
      "ambient": "#b69055",
      "material": "#565f83",
      "accent": "#80364e",
      "shade": "#44233d"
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
        "centralFade": 0.72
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
        "centralFade": 0.72
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({ "x": 1, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "banner",
        "anchor": Object.freeze({ "x": 26, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({ "x": 1, "y": 12 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({ "x": 26, "y": 12 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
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
      "floor": "#37272d",
      "floorAlt": "#3e2e33",
      "floorDark": "#2c212a",
      "grid": "#241923",
      "detail": "#613339",
      "landmarkDark": "#150f1b",
      "landmarkLight": "#a57147",
      "ambient": "#e9ad52",
      "material": "#754646",
      "accent": "#99442e",
      "shade": "#502938"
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
        "alpha": 0.72,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "lavaB",
        "x": 20,
        "y": 14,
        "w": 10,
        "h": 3,
        "alpha": 0.72,
        "flipX": false,
        "flipY": false
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({ "x": 2, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({ "x": 25, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "bones",
        "anchor": Object.freeze({ "x": 13, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "rock",
        "anchor": Object.freeze({ "x": 8, "y": 13 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "rock",
        "anchor": Object.freeze({ "x": 19, "y": 13 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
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
      "floor": "#242639",
      "floorAlt": "#2c2d44",
      "floorDark": "#1d2032",
      "grid": "#17172c",
      "detail": "#413c60",
      "landmarkDark": "#0f1022",
      "landmarkLight": "#9086b6",
      "ambient": "#6fceb5",
      "material": "#5e5484",
      "accent": "#347975",
      "shade": "#343158"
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
        "centralFade": 0.5
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "soulFire",
        "anchor": Object.freeze({ "x": 1, "y": 12 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "soulFire",
        "anchor": Object.freeze({ "x": 27, "y": 12 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({ "x": 8, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({ "x": 19, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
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
        "alpha": 0.62,
        "scale": 4,
        "layer": "floor",
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "sarcophagus",
        "anchor": Object.freeze({
          "x": 14,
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
          "x": 14,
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
      "floor": "#37252e",
      "floorAlt": "#3d2a34",
      "floorDark": "#2e202a",
      "grid": "#221624",
      "detail": "#59313e",
      "landmarkDark": "#150f1b",
      "landmarkLight": "#9c6a5a",
      "ambient": "#d79a51",
      "material": "#70434b",
      "accent": "#993e42",
      "shade": "#492337"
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
        "centralFade": 0.55
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({ "x": 8, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "column",
        "anchor": Object.freeze({ "x": 20, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "brazier",
        "anchor": Object.freeze({ "x": 1, "y": 12 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "brazier",
        "anchor": Object.freeze({ "x": 27, "y": 12 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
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
        "alpha": 0.66,
        "scale": 4,
        "layer": "floor",
        "centralFade": 0.55
      }),
      Object.freeze({
        "matrix": "altar",
        "anchor": Object.freeze({
          "x": 14,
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
          "x": 14,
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
      "floor": "#1d3432",
      "floorAlt": "#243e37",
      "floorDark": "#182c2e",
      "grid": "#102129",
      "detail": "#365448",
      "landmarkDark": "#09171f",
      "landmarkLight": "#71945a",
      "ambient": "#b6ac65",
      "material": "#44744f",
      "accent": "#755339",
      "shade": "#244839"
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
        "alpha": 0.34,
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
        "alpha": 0.34,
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
        "alpha": 0.34,
        "flipX": false,
        "flipY": false,
        "centralFade": 0.6
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({ "x": 0, "y": 2 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({ "x": 6, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({ "x": 22, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({ "x": 27, "y": 3 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({ "x": 3, "y": 5 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "fern",
        "anchor": Object.freeze({ "x": 25, "y": 5 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({ "x": 2, "y": 12 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 4
      }),
      Object.freeze({
        "matrix": "tree",
        "anchor": Object.freeze({ "x": 24, "y": 13 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 4
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({ "x": 0, "y": 7 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({ "x": 28, "y": 8 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "fern",
        "anchor": Object.freeze({ "x": 22, "y": 14 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({ "x": 14, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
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
      "floor": "#27303b",
      "floorAlt": "#303945",
      "floorDark": "#202835",
      "grid": "#161f30",
      "detail": "#434f5e",
      "landmarkDark": "#101625",
      "landmarkLight": "#7f9199",
      "ambient": "#9e8ab6",
      "material": "#566979",
      "accent": "#5c496e",
      "shade": "#323c52"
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
        "alpha": 0.34,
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
        "matrix": "deadTree",
        "anchor": Object.freeze({ "x": 7, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "headstone",
        "anchor": Object.freeze({ "x": 1, "y": 13 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "cross",
        "anchor": Object.freeze({ "x": 3, "y": 12 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "headstone",
        "anchor": Object.freeze({ "x": 27, "y": 13 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "fence",
        "anchor": Object.freeze({ "x": 14, "y": 1 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "fence",
        "anchor": Object.freeze({ "x": 10, "y": 1 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "fence",
        "anchor": Object.freeze({ "x": 18, "y": 1 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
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
      "floor": "#30263e",
      "floorAlt": "#392e48",
      "floorDark": "#251e34",
      "grid": "#1e172c",
      "detail": "#56405a",
      "landmarkDark": "#110e21",
      "landmarkLight": "#9878ac",
      "ambient": "#ba9c63",
      "material": "#63537d",
      "accent": "#3c7490",
      "shade": "#413150"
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
        "centralFade": 0.65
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
        "centralFade": 0.65
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({ "x": 2, "y": 1 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({ "x": 26, "y": 1 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "window",
        "anchor": Object.freeze({ "x": 13, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 4
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({ "x": 0, "y": 7 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "bookshelf",
        "anchor": Object.freeze({ "x": 28, "y": 7 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "chandelier",
        "anchor": Object.freeze({ "x": 9, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "chandelier",
        "anchor": Object.freeze({ "x": 19, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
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
      "floor": "#3b3634",
      "floorAlt": "#443d36",
      "floorDark": "#302c2e",
      "grid": "#25232b",
      "detail": "#655245",
      "landmarkDark": "#191921",
      "landmarkLight": "#a8966b",
      "ambient": "#d8b869",
      "material": "#786952",
      "accent": "#517052",
      "shade": "#494339"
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
        "matrix": "arch",
        "anchor": Object.freeze({ "x": 13, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 4
      }),
      Object.freeze({
        "matrix": "vines",
        "anchor": Object.freeze({ "x": 12, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "fern",
        "anchor": Object.freeze({ "x": 2, "y": 13 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "bush",
        "anchor": Object.freeze({ "x": 25, "y": 13 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "rubble",
        "anchor": Object.freeze({ "x": 1, "y": 5 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "rubble",
        "anchor": Object.freeze({ "x": 27, "y": 5 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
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
      "floor": "#1d303e",
      "floorAlt": "#243846",
      "floorDark": "#182735",
      "grid": "#101d2d",
      "detail": "#315062",
      "landmarkDark": "#0b1223",
      "landmarkLight": "#66999a",
      "ambient": "#71c1b6",
      "material": "#416e7a",
      "accent": "#835592",
      "shade": "#38375d"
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
        "flipY": false
      }),
      Object.freeze({
        "matrix": "waterB",
        "x": 15,
        "y": 14,
        "w": 15,
        "h": 3,
        "alpha": 0.78,
        "flipX": false,
        "flipY": false
      }),
      Object.freeze({
        "matrix": "waterB",
        "x": 0,
        "y": 9,
        "w": 5,
        "h": 5,
        "alpha": 0.6,
        "flipX": false,
        "flipY": false
      })
    ]),
    "landmarks": Object.freeze([
      Object.freeze({
        "matrix": "mushroom",
        "anchor": Object.freeze({ "x": 5, "y": 4 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "mushroom",
        "anchor": Object.freeze({ "x": 23, "y": 5 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "spores",
        "anchor": Object.freeze({ "x": 20, "y": 2 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "crystal",
        "anchor": Object.freeze({ "x": 10, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({ "x": 16, "y": 0 }),
        "flipX": true, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 3
      }),
      Object.freeze({
        "matrix": "stalactite",
        "anchor": Object.freeze({ "x": 6, "y": 0 }),
        "flipX": false, "flipY": false,
        "role": "landmarkDark", "alpha": 0.78, "scale": 2
      }),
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
