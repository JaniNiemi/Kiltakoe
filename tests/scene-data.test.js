import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TILE_SIZE,
  PALETTE_ROLES,
  MATRIX_ROLE_KEYS,
  TILE_MATRICES,
  LANDMARK_MATRICES,
  SCENE_ART,
  SCENE_IDS,
} from '../src/render/scene-data.js';

const EXPECTED_SCENE_IDS = [
  'sewer',
  'cave',
  'hallway',
  'castle-hallway',
  'dragon-den',
  'necromancer-main-room',
  'cultist-ritual-room',
  'forest',
  'graveyard',
  'arcane-library',
  'sunlit-ruins',
  'mushroom-grotto',
];

function assertMatrix(rows, label) {
  assert.ok(Array.isArray(rows), `${label} must be an array of rows`);
  assert.equal(rows.length, TILE_SIZE, `${label} must have 16 rows`);
  rows.forEach((row, rowIndex) => {
    assert.equal(typeof row, 'string', `${label} row ${rowIndex} must be a string`);
    assert.equal(row.length, TILE_SIZE, `${label} row ${rowIndex} must be 16 pixels wide`);
    for (const character of row) {
      assert.ok(character === '.' || MATRIX_ROLE_KEYS[character], `${label} contains unknown pixel key ${character}`);
      if (character !== '.') {
        assert.ok(PALETTE_ROLES.includes(MATRIX_ROLE_KEYS[character]), `${label} maps to an unknown palette role`);
      }
    }
  });
}

test('SCENE_ART contains exactly the 12 canonical scene IDs', () => {
  assert.deepEqual(Object.keys(SCENE_ART), EXPECTED_SCENE_IDS);
  assert.deepEqual(SCENE_IDS, EXPECTED_SCENE_IDS);
  assert.equal(new Set(SCENE_IDS).size, 12);
  for (const id of EXPECTED_SCENE_IDS) {
    assert.equal(SCENE_ART[id].id, id);
    assert.equal(typeof SCENE_ART[id].name, 'string');
    assert.ok(SCENE_ART[id].name.length > 0);
  }
});

test('all shared tile and landmark matrices are original 16x16 pixel maps', () => {
  for (const [name, rows] of Object.entries(TILE_MATRICES)) assertMatrix(rows, `tile ${name}`);
  for (const [name, rows] of Object.entries(LANDMARK_MATRICES)) assertMatrix(rows, `landmark ${name}`);
  assert.ok(Object.keys(TILE_MATRICES).length > 0);
  assert.ok(Object.keys(LANDMARK_MATRICES).length > 0);
});

test('every scene has the complete limited palette and valid weighted tile references', () => {
  const requiredRoles = [...PALETTE_ROLES].sort();
  for (const [id, scene] of Object.entries(SCENE_ART)) {
    assert.deepEqual(Object.keys(scene.palette).sort(), requiredRoles, `${id} palette roles`);
    for (const role of PALETTE_ROLES) {
      assert.match(scene.palette[role], /^#[0-9a-f]{6}$/i, `${id} ${role} must be a hex color`);
    }
    assert.ok(scene.tiles.length >= 2, `${id} needs shared tile variants`);
    for (const tile of scene.tiles) {
      assert.ok(TILE_MATRICES[tile.matrix], `${id} references missing tile ${tile.matrix}`);
      assert.ok(Number.isFinite(tile.weight) && tile.weight > 0, `${id} has an invalid tile weight`);
    }
  }
});

test('landmark references, anchors, flips, and ambient descriptors are valid', () => {
  for (const [id, scene] of Object.entries(SCENE_ART)) {
    assert.ok(scene.landmarks.length >= 2, `${id} needs landmarks`);
    for (const landmark of scene.landmarks) {
      assert.ok(LANDMARK_MATRICES[landmark.matrix], `${id} references missing landmark ${landmark.matrix}`);
      assert.ok(Number.isInteger(landmark.anchor.x) && landmark.anchor.x >= 0 && landmark.anchor.x < 30, `${id} anchor x`);
      assert.ok(Number.isInteger(landmark.anchor.y) && landmark.anchor.y >= 0 && landmark.anchor.y < 17, `${id} anchor y`);
      assert.equal(typeof landmark.flipX, 'boolean', `${id} flipX`);
      assert.equal(typeof landmark.flipY, 'boolean', `${id} flipY`);
      assert.ok(PALETTE_ROLES.includes(landmark.role), `${id} landmark role`);
      assert.ok(Number.isFinite(landmark.alpha) && landmark.alpha > 0 && landmark.alpha <= 1, `${id} landmark alpha`);
    }
    const ambient = scene.ambient;
    assert.equal(typeof ambient.type, 'string');
    assert.ok(ambient.type.length > 0);
    assert.equal(ambient.role, 'ambient');
    assert.ok(Number.isFinite(ambient.density) && ambient.density >= 0 && ambient.density <= 1);
    assert.ok(Number.isFinite(ambient.speed) && ambient.speed > 0);
    assert.ok(Number.isInteger(ambient.area.x) && ambient.area.x >= 0);
    assert.ok(Number.isInteger(ambient.area.y) && ambient.area.y >= 0);
    assert.ok(Number.isInteger(ambient.area.w) && ambient.area.w > 0);
    assert.ok(Number.isInteger(ambient.area.h) && ambient.area.h > 0);
    assert.ok(ambient.area.x + ambient.area.w <= 30, `${id} ambient area exceeds width`);
    assert.ok(ambient.area.y + ambient.area.h <= 17, `${id} ambient area exceeds height`);
  }
});

test('structured regions and scaled landmarks preserve each scene identity', () => {
  const requiredLandmarks = {
    sewer: ['arch', 'pipe', 'grate'],
    cave: ['stalactite', 'stalagmite', 'crystal', 'rock'],
    hallway: ['door', 'torch'],
    'castle-hallway': ['column', 'banner', 'window'],
    'dragon-den': ['hoard', 'lavaCrack', 'bones'],
    'necromancer-main-room': ['runeCircle', 'sarcophagus', 'soulFire', 'bookshelf', 'candle'],
    'cultist-ritual-room': ['runeCircle', 'altar', 'brazier', 'banner', 'candle'],
    forest: ['tree', 'bush', 'fern', 'flower', 'lightShaft'],
    graveyard: ['headstone', 'cross', 'mausoleum', 'deadTree'],
    'arcane-library': ['bookshelf', 'desk', 'globe', 'book', 'runeCircle'],
    'sunlit-ruins': ['brokenColumn', 'rubble', 'vines', 'lightShaft'],
    'mushroom-grotto': ['giantMushroom', 'mushroom', 'crystal', 'pool', 'spores'],
  };
  const requiredRegions = {
    sewer: ['waterA', 'waterB'],
    cave: ['caveDepthA', 'caveDepthB'],
    hallway: ['brickA', 'brickB'],
    'castle-hallway': ['carpetA', 'carpetB'],
    'dragon-den': ['lavaA', 'lavaB'],
    'necromancer-main-room': ['carpetB'],
    'cultist-ritual-room': ['carpetA'],
    forest: ['pathA', 'pathB'],
    graveyard: ['pathB'],
    'arcane-library': ['carpetA', 'carpetB'],
    'sunlit-ruins': ['sandB'],
    'mushroom-grotto': ['waterA', 'waterB'],
  };
  for (const [id, scene] of Object.entries(SCENE_ART)) {
    assert.ok(Array.isArray(scene.regions) && scene.regions.length > 0, `${id} needs structured regions`);
    const regionNames = new Set(scene.regions.map((region) => region.matrix));
    for (const name of requiredRegions[id]) assert.ok(regionNames.has(name), `${id} missing region ${name}`);
    for (const region of scene.regions) {
      assert.ok(TILE_MATRICES[region.matrix], `${id} references missing region ${region.matrix}`);
      for (const key of ['x', 'y', 'w', 'h']) assert.ok(Number.isInteger(region[key]), `${id} region ${key}`);
      assert.ok(region.x >= 0 && region.y >= 0 && region.w > 0 && region.h > 0, `${id} region bounds`);
      assert.ok(region.x + region.w <= 30 && region.y + region.h <= 17, `${id} region exceeds canvas`);
      assert.ok(Number.isFinite(region.alpha) && region.alpha > 0 && region.alpha <= 1, `${id} region alpha`);
      assert.equal(typeof region.flipX, 'boolean', `${id} region flipX`);
      assert.equal(typeof region.flipY, 'boolean', `${id} region flipY`);
      if (region.borderRole) assert.ok(PALETTE_ROLES.includes(region.borderRole), `${id} region border role`);
      if (region.borderAlpha !== undefined) assert.ok(region.borderAlpha > 0 && region.borderAlpha <= 1, `${id} region border alpha`);
      if (region.centralFade !== undefined) assert.ok(region.centralFade > 0 && region.centralFade <= 1, `${id} region central fade`);
    }
    const landmarkNames = new Set(scene.landmarks.map((landmark) => landmark.matrix));
    for (const name of requiredLandmarks[id]) assert.ok(landmarkNames.has(name), `${id} missing landmark ${name}`);
    assert.ok(scene.landmarks.filter((landmark) => landmark.scale >= 2).length >= 2, `${id} needs large silhouettes`);
    for (const landmark of scene.landmarks) {
      assert.ok(Number.isInteger(landmark.scale) && landmark.scale >= 1 && landmark.scale <= 4, `${id} landmark scale`);
      if (landmark.layer) assert.ok(['floor', 'object'].includes(landmark.layer), `${id} landmark layer`);
      if (landmark.layer === 'floor') {
        assert.ok(landmark.centralFade > 0 && landmark.centralFade <= 0.65, `${id} floor decal must stay quiet`);
      }
    }
  }
  assert.ok(SCENE_ART.forest.tiles.every((tile) => /^(grass|soil)/.test(tile.matrix)), 'forest floor must remain natural');
});

test('scene definitions are distinct rather than palette-only copies', () => {
  const signatures = new Set();
  for (const [id, scene] of Object.entries(SCENE_ART)) {
    assert.ok(new Set(scene.tiles.map((tile) => tile.matrix)).size >= 2, `${id} tile definition`);
    assert.ok(new Set(scene.landmarks.map((landmark) => landmark.matrix)).size >= 2, `${id} landmark definition`);
    const signature = JSON.stringify({
      palette: scene.palette,
      tiles: scene.tiles,
      regions: scene.regions,
      landmarks: scene.landmarks,
      ambient: scene.ambient,
    });
    assert.ok(!signatures.has(signature), `${id} duplicates another scene definition`);
    signatures.add(signature);
  }
  assert.equal(signatures.size, EXPECTED_SCENE_IDS.length);
});
