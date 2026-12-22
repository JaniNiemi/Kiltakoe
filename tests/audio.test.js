import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { LUTE_THEME, ACTION_SFX, MUSIC_TRACKS, SFX_DEFS } from '../src/audio/audio-config.js';
import { createAudioSnapshot, deriveAudioEvents } from '../src/audio/audio-events.js';
import { GameAudio } from '../src/audio/game-audio.js';
import { CLASS_DEFS, SCENE_DEFS } from '../src/game/config.js';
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
    assert.equal(track.lead.length, id === 'guild' ? 64 : 16, id);
    assert.equal(track.bass.length, id === 'guild' ? 8 : 4, id);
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
  for (const name of Object.keys(SFX_DEFS)) {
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
  assert.deepEqual(deriveAudioEvents(previous, current), ['damage', 'hit']);
});

test('kill counts detect enemies removed after lethal damage', () => {
  const previous = snapshot({ enemies: [{ id: 'enemy', hp: 1 }] });
  const current = snapshot({ enemies: [], kills: 1 });
  assert.deepEqual(deriveAudioEvents(previous, current), ['hit']);
});

test('class skill effects play once in place of a generic hit', () => {
  const firstSkill = { kind: 'skill', skill: 'ember_slash' };
  const secondSkill = { kind: 'skill', skill: 'ember_slash' };
  const previous = snapshot();
  const current = snapshot({
    enemies: [{ id: 'enemy', hp: 20 }],
    effects: [firstSkill, secondSkill],
  });
  assert.deepEqual(deriveAudioEvents(previous, current), ['skill']);
  assert.deepEqual(deriveAudioEvents(current, snapshot({ enemies: [{ id: 'enemy', hp: 20 }], effects: [firstSkill, secondSkill] })), []);
});

test('healing, leader dashes, and relics have distinct effects', () => {
  const previous = snapshot();
  const healed = snapshot({ party: [{ id: 'leader', hp: 100 }], effects: [{ text: '+12' }] });
  assert.deepEqual(deriveAudioEvents(snapshot({ party: [{ id: 'leader', hp: 80 }] }), healed), ['heal']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ dashTime: 0.18 })), ['dash']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ effects: [{ kind: 'dash' }] })), ['dash']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ collected: 1 })), ['relic']);
  assert.deepEqual(deriveAudioEvents(previous, snapshot({ effects: [{ healing: true }] })), ['heal']);
});

test('skill healing plays just the heal cue', () => {
  const previous = snapshot({ party: [{ id: 'leader', hp: 50 }] });
  const current = snapshot({ party: [{ id: 'leader', hp: 80 }], effects: [{ kind: 'skill', skill: 'rally' }] });
  assert.deepEqual(deriveAudioEvents(previous, current), ['heal']);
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

test('game audio defaults on without creating a context before browser interaction', () => {
  const audio = new GameAudio();
  assert.equal(audio.enabled, true);
  assert.equal(audio.context, null);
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
  assert.equal(audio.enabled, true);
  assert.equal(audio.context, null);
});

test('default-on audio unlocks and starts music only once', async () => {
  const audio = new GameAudio();
  const context = {
    state: 'suspended',
    currentTime: 2,
    resume: async () => { context.state = 'running'; },
  };
  audio.ensureContext = () => context;
  audio.master = { gain: { setTargetAtTime: () => {} } };
  let starts = 0;
  audio.startMusic = (key) => {
    starts += 1;
    audio.sceneKey = key;
    audio.musicTimer = 1;
  };
  assert.equal(await audio.setEnabled(true), true);
  assert.equal(starts, 1);
  assert.equal(await audio.setEnabled(true), true);
  assert.equal(starts, 1);
});

test('procedural audio source does not introduce unseeded randomness', () => {
  for (const file of ['audio-config.js', 'audio-events.js', 'game-audio.js']) {
    const source = readFileSync(new URL(`../src/audio/${file}`, import.meta.url), 'utf8');
    assert.equal(source.includes('Math.random('), false, file);
  }
});

test('attack cues share a throttle and objective cues win busy frames', () => {
  const audio = new GameAudio();
  audio.context = { currentTime: 0 };
  audio.enabled = true;
  audio.tone = audio.noise = () => {};
  const effects = [];
  for (const classId of Object.keys(CLASS_DEFS)) {
    const attack = { kind: 'attack', classId };
    effects.push(attack);
    assert.deepEqual(deriveAudioEvents(snapshot(), snapshot({ effects: [attack] })), [classId]);
    assert.ok(audio.playSfx(classId));
    assert.equal(audio.playSfx('hit'), false);
    audio.context.currentTime += 0.18;
  }
  effects.push({ kind: 'number', critical: true });
  assert.deepEqual(deriveAudioEvents(snapshot(), snapshot({ effects })), ['critical']);
  assert.deepEqual(deriveAudioEvents(snapshot(), snapshot({ effects, dashTime: 0.1, collected: 1 })), ['relic', 'dash']);
  audio.handleAction('buy', { ok: true }, { rarity: 'legendary' });
  assert.equal(audio.lastSfx, 'legendary');
  audio.handleAction('buy', { ok: false }, { rarity: 'legendary' });
  assert.equal(audio.lastSfx, 'error');
});

test('guild and merchant music play the lute without noise across the whole loop', () => {
  const audio = new GameAudio();
  const track = MUSIC_TRACKS.guild;
  const tones = [];
  audio.tone = voice => tones.push(voice);
  audio.noise = () => assert.fail('Unexpected noise in the guild theme');
  const beat = 30 / track.tempo;
  for (let step = 0; step < track.lead.length; step++) {
    audio.scheduleMusicStep(track, step, step * beat, beat);
  }
  assert.ok(tones.some(voice => voice.type === 'lute'));
});

test('the tavern arrangement lifts the tempo and retains the quieter lute option', () => {
  assert.ok(MUSIC_TRACKS.guild.tempo > LUTE_THEME.tempo);
  assert.equal(MUSIC_TRACKS.guild.scale[2], 4);
  const audio = new GameAudio();
  const tones = [];
  audio.tone = voice => tones.push(voice);
  audio.noise = () => assert.fail('Unexpected ambient noise');
  for (let i = 0; i < 64; i++) audio.scheduleMusicStep(LUTE_THEME, i, i, 30 / LUTE_THEME.tempo);
  assert.ok(tones.some(v => v.type === 'lute'));
});

test('each arrangement schedules finite voices and recovers from a stalled clock', () => {
  const audio = new GameAudio();
  const voices = [];
  audio.tone = audio.noise = voice => voices.push(voice);
  for (const [key, track] of Object.entries(MUSIC_TRACKS)) {
    audio.syncScene('action', key);
    const start = voices.length;
    for (let i = 0; i < 64; i++) audio.scheduleMusicStep(track, i, i, 30 / track.tempo);
    assert.ok(voices.length > start, key);
  }
  assert.ok(voices.every(v => v.frequency > 0 && v.duration > 0 && v.gain > 0 && Number.isFinite(v.time)));
  audio.syncScene('action', 'dragon-den', true);
  voices.length = 0;
  audio.context = { currentTime: 100 };
  audio.musicTimer = 1;
  audio.enabled = true;
  audio.scheduleMusic();
  assert.ok(voices.some(v => v.type === 'choir'));
  assert.ok(voices.every(v => v.time >= 100));
  assert.equal(audio.musicStep, 1);
});

test('debug previews isolate boss music and effects without replacing the live scene', () => {
  const audio = new GameAudio();
  const voices = [];
  audio.tone = audio.noise = v => voices.push(v);
  audio.startMusic = () => {
    audio.musicTimer = 1;
    audio.musicStep = 0;
    audio.nextNoteTime = 0;
    audio.scheduleMusic();
  };
  audio.syncScene('action', 'forest');
  assert.equal(audio.previewEffect('hit'), false);
  audio.context = { currentTime: 0 };
  assert.ok(audio.previewMusic(MUSIC_TRACKS['dragon-den'], true));
  assert.ok(voices.some(v => v.type === 'choir'));
  assert.equal(audio.sceneKey, 'forest');
  assert.equal(audio.boss, false);
  assert.equal(audio.playSfx('damage'), false);
  assert.ok(audio.previewEffect('hit'));
  assert.ok(audio.previewEffect('hit'));
  assert.equal(audio.musicTimer, null);
  assert.equal(audio.sfxCount, 2);
  voices.length = 0;
  audio.endPreview();
  assert.ok(voices.length && !voices.some(v => v.type === 'choir'));
  assert.equal(audio.sceneKey, 'forest');
  assert.ok(audio.playSfx('hit'));
  audio.enabled = false;
  assert.equal(audio.previewMusic(LUTE_THEME), false);
  assert.equal(audio.previewEffect('damage'), false);
});
