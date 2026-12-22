import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ACTION_SFX, MUSIC_TRACKS, SFX_DEFS } from '../src/audio/audio-config.js';
import { createAudioSnapshot, deriveAudioEvents } from '../src/audio/audio-events.js';
import { GameAudio } from '../src/audio/game-audio.js';
import { SCENE_DEFS } from '../src/game/config.js';
import { SCENE_IDS } from '../src/render/scene-data.js';

function snapshot(overrides = {}) {
  return {
    phase: 'action',
    sceneId: 'cave',
    questId: 'quest-test',
    party: [{ id: 'leader', hp: 100 }],
    enemies: [{ id: 'enemy', hp: 50 }],
    effects: [],
    kills: 0,
    collected: 0,
    dashTime: 0,
    ...overrides,
  };
}

test('music covers the guild, outcomes, and every canonical scene with valid distinct data', () => {
  const sceneIds = Object.keys(SCENE_DEFS);
  assert.deepEqual([...SCENE_IDS].sort(), [...sceneIds].sort());
  assert.equal(Object.keys(MUSIC_TRACKS).length, sceneIds.length + 3);
  for (const id of ['guild', 'victory', 'defeat', ...sceneIds]) {
    const track = MUSIC_TRACKS[id];
    assert.ok(track, `missing track ${id}`);
    assert.ok(track.tempo >= 40 && track.tempo <= 160, id);
    assert.ok(track.root >= 24 && track.root <= 84, id);
    assert.equal(track.lead.length, 16, id);
    assert.equal(track.bass.length, 4, id);
    assert.equal(track.scale.length, 7, id);
    assert.ok(['sine', 'square', 'sawtooth', 'triangle'].includes(track.leadWave), id);
    assert.ok(['sine', 'square', 'sawtooth', 'triangle'].includes(track.bassWave), id);
    assert.ok(track.lead.every((degree) => degree === null || Number.isInteger(degree)), id);
    assert.ok(track.bass.every(Number.isInteger), id);
    assert.ok(track.percussionStep >= 0, id);
  }
  const sceneSignatures = new Set(sceneIds.map((id) => JSON.stringify(MUSIC_TRACKS[id])));
  assert.equal(sceneSignatures.size, sceneIds.length, 'scene placeholders should not be identical');
});

test('sound effect recipes are valid and every mapped guild action has a sound', () => {
  for (const name of ['ui', 'error', 'buy', 'quest', 'hit', 'damage', 'skill', 'dash', 'relic', 'heal', 'complete', 'victory', 'defeat']) {
    const definition = SFX_DEFS[name];
    assert.ok(definition && definition.length > 0, name);
    for (const event of definition) {
      assert.ok(['tone', 'noise'].includes(event.kind), name);
      assert.ok(event.duration > 0, name);
      assert.ok(event.gain > 0 && event.gain <= 0.3, name);
      assert.ok((event.delay || 0) >= 0, name);
      if (event.kind === 'tone') assert.ok(event.frequency > 0, name);
    }
  }
  for (const sound of Object.values(ACTION_SFX)) assert.ok(SFX_DEFS[sound], sound);
});

test('audio event derivation is silent initially and for unchanged snapshots', () => {
  const current = snapshot();
  assert.deepEqual(deriveAudioEvents(null, current), []);
  assert.deepEqual(deriveAudioEvents(current, snapshot()), []);
});

test('phase transitions map to quest and outcome sounds without duplicate combat events', () => {
  const action = snapshot();
  assert.deepEqual(deriveAudioEvents(snapshot({ phase: 'guild' }), action), ['quest']);
  assert.deepEqual(deriveAudioEvents(action, snapshot({ phase: 'result' })), ['complete']);
  assert.deepEqual(deriveAudioEvents(action, snapshot({ phase: 'victory' })), ['victory']);
  assert.deepEqual(deriveAudioEvents(action, snapshot({ phase: 'defeat' })), ['defeat']);
  assert.deepEqual(deriveAudioEvents(action, snapshot({ phase: 'guild' })), []);
});

test('enemy and party HP changes emit one hit and one damage event per update', () => {
  const previous = snapshot({
    party: [{ id: 'leader', hp: 100 }, { id: 'ally', hp: 80 }],
    enemies: [{ id: 'one', hp: 50 }, { id: 'two', hp: 40 }],
  });
  const current = snapshot({
    party: [{ id: 'leader', hp: 70 }, { id: 'ally', hp: 65 }],
    enemies: [{ id: 'one', hp: 20 }, { id: 'two', hp: 10 }],
  });
  assert.deepEqual(deriveAudioEvents(previous, current), ['hit', 'damage']);
});

test('kill counts detect enemies removed after lethal damage', () => {
  const previous = snapshot({ enemies: [{ id: 'enemy', hp: 1 }] });
  const current = snapshot({ enemies: [], kills: 1 });
  assert.deepEqual(deriveAudioEvents(previous, current), ['hit']);
});

test('class skill effects emit skill once and can layer with hit sounds', () => {
  const firstSkill = { text: 'Ember Slash' };
  const secondSkill = { text: 'Ember Slash' };
  const previous = snapshot();
  const current = snapshot({
    enemies: [{ id: 'enemy', hp: 20 }],
    effects: [firstSkill, secondSkill],
  });
  assert.deepEqual(deriveAudioEvents(previous, current), ['hit', 'skill']);
  assert.deepEqual(deriveAudioEvents(current, snapshot({ enemies: [{ id: 'enemy', hp: 20 }], effects: [firstSkill, secondSkill] })), []);
});

test('healing, leader dashes, and relics have distinct effects', () => {
  const previous = snapshot();
  const healed = snapshot({ party: [{ id: 'leader', hp: 100 }], effects: [{ text: '+12' }] });
  assert.deepEqual(deriveAudioEvents(snapshot({ party: [{ id: 'leader', hp: 80 }] }), healed), ['heal']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ dashTime: 0.18 })), ['dash']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ effects: [{ text: 'DASH' }] })), ['dash']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ collected: 1 })), ['relic']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ effects: [{ text: 'RELIC 1/3' }] })), ['relic']);
});

test('skill healing does not also emit a generic heal event', () => {
  const previous = snapshot({ party: [{ id: 'leader', hp: 50 }] });
  const current = snapshot({ party: [{ id: 'leader', hp: 80 }], effects: [{ text: 'Rally' }] });
  assert.deepEqual(deriveAudioEvents(previous, current), ['skill']);
});

test('audio snapshots preserve scene, combat values, and effect object identity', () => {
  const effect = { text: 'HIT' };
  const state = {
    phase: 'action',
    activeQuest: { id: 'quest-live', sceneId: 'cave' },
    combat: {
      sceneId: 'cave',
      party: [{ id: 'leader', hp: 90 }],
      enemies: [{ id: 'enemy', hp: 25 }],
      effects: [effect],
      kills: 2,
      collected: 1,
      dashTime: 0.1,
    },
  };
  const result = createAudioSnapshot(state);
  assert.equal(result.sceneId, 'cave');
  assert.equal(result.questId, 'quest-live');
  assert.equal(result.kills, 2);
  assert.equal(result.collected, 1);
  assert.equal(result.dashTime, 0.1);
  assert.equal(result.effects[0], effect);
});

test('game audio defaults off and does not create a context while disabled', () => {
  const audio = new GameAudio();
  assert.equal(audio.enabled, false);
  assert.equal(audio.ensureContext(), null);
  assert.equal(audio.playSfx('hit'), false);
  audio.handleAction('buy', { ok: true });
  audio.handleAction('buy', { ok: false });
  assert.equal(audio.sfxCount, 0);
  audio.syncScene('action', 'cave');
  assert.equal(audio.sceneKey, 'cave');
  audio.syncScene('victory', null);
  assert.equal(audio.sceneKey, 'victory');
  audio.syncScene('defeat', null);
  assert.equal(audio.sceneKey, 'defeat');
  audio.syncScene('result', null);
  assert.equal(audio.sceneKey, 'guild');
  assert.equal(audio.getDiagnostics().contextState, 'uninitialized');
  audio.destroy();
});

test('procedural audio source does not introduce unseeded randomness', () => {
  for (const file of ['audio-config.js', 'audio-events.js', 'game-audio.js']) {
    const source = readFileSync(new URL(`../src/audio/${file}`, import.meta.url), 'utf8');
    assert.equal(source.includes('Math.random('), false, file);
  }
});
