import { ACTION_SFX, BOSS_CHANT, LUTE_THEME, MUSIC_TRACKS, SFX_DEFS } from './audio-config.js';

const SFX_MIN_INTERVAL = Object.freeze({
  hit: 0.16,
  damage: 0.23,
  skill: 0.38,
  critical: 0.28,
  dash: 0.1,
  heal: 0.34,
});

function degreeFrequency(track, degree, octaveOffset = 0) {
  const scaleLength = track.scale.length;
  const octave = Math.floor(degree / scaleLength) + octaveOffset;
  const index = ((degree % scaleLength) + scaleLength) % scaleLength;
  const midi = track.root + octave * 12 + track.scale[index];
  return 440 * 2 ** ((midi - 69) / 12);
}

export class GameAudio {
  constructor() {
    this.enabled = true;
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.sceneKey = 'guild';
    this.guildTrack = MUSIC_TRACKS.guild;
    this.boss = false;
    this.preview = null;
    this.waves = {};
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteTime = 0;
    this.musicNodes = new Set();
    this.sfxNodes = new Set();
    this.lastSfxAt = {};
    this.lastSfx = null;
    this.sfxCount = 0;
    this.sfxCounts = {};
    this.musicLoops = 0;
  }

  ensureContext() {
    if (this.context) return this.context;
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    const context = new AudioContextClass();
    this.context = context;
    this.master = context.createGain();
    this.musicGain = context.createGain();
    this.sfxGain = context.createGain();
    const compressor = context.createDynamicsCompressor();
    this.master.gain.value = 0.8;
    this.musicGain.gain.value = 0.5;
    this.sfxGain.gain.value = 0.65;
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(compressor);
    compressor.connect(context.destination);
    this.noiseBuffer = this.createNoiseBuffer();
    // Harmonics soften the hard edges of unfiltered chip waves.
    const wave = partials => context.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
    this.waves = {
      lute: wave([0, 1, 0.52, 0.24, 0.08, 0.1, 0.05]),
      strings: wave([0, 1, 0.38, 0.26, 0.13, 0.09, 0.07, 0.04]),
      choir: wave([0, 1, 0.4, 0.63, 0.22, 0.05, 0.03, 0.11, 0.09]),
    };
    return context;
  }

  createNoiseBuffer() {
    const length = this.context.sampleRate;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x51f15e;
    for (let index = 0; index < length; index += 1) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      data[index] = seed / 0xffffffff * 2 - 1;
    }
    return buffer;
  }

  async setEnabled(value) {
    const enabled = Boolean(value);
    if (this.enabled === enabled) {
      if (enabled) {
        const context = this.ensureContext();
        if (!context) return false;
        if (context.state === 'suspended') await context.resume();
        if (!this.enabled || context.state !== 'running') return false;
        if (this.musicTimer === null) {
          this.master.gain.setTargetAtTime(0.8, context.currentTime, 0.015);
          this.startMusic(this.sceneKey);
        }
      }
      return this.enabled;
    }
    if (!enabled) {
      this.enabled = false;
      this.lastSfxAt = {};
      this.stopMusic();
      this.stopNodes(this.sfxNodes);
      if (this.master && this.context) {
        this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.015);
      }
      if (this.context?.state === 'running') await this.context.suspend();
      return false;
    }

    const context = this.ensureContext();
    if (!context) return false;
    if (context.state === 'suspended') await context.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.8, context.currentTime, 0.015);
    this.startMusic(this.sceneKey);
    return true;
  }

  syncScene(phase, sceneId, boss = false) {
    const key = phase === 'action'
      ? (sceneId || 'hallway')
      : phase === 'victory'
        ? 'victory'
        : phase === 'defeat'
          ? 'defeat'
          : 'guild';
    const finalBattle = phase === 'action' && boss;
    if (key === this.sceneKey && this.boss === finalBattle) return;
    this.boss = finalBattle;
    this.lastSfxAt = {};
    this.sceneKey = key;
    if (phase === 'action' || phase === 'defeat' || phase === 'victory' || phase === 'result') {
      this.stopNodes(this.sfxNodes);
    }
    if (this.enabled && this.context) this.startMusic(key);
  }

  previewMusic(track, boss = false) {
    if (!this.enabled || !this.context) return false;
    this.preview = { track, boss };
    this.stopNodes(this.sfxNodes);
    this.startMusic(this.sceneKey);
    return true;
  }

  previewEffect(name) {
    if (!this.enabled || !this.context || !Object.hasOwn(SFX_DEFS, name)) return false;
    this.preview = { effect: name };
    this.stopMusic();
    this.stopNodes(this.sfxNodes);
    return this.playSfx(name, true);
  }

  endPreview() {
    if (!this.preview) return;
    this.preview = null;
    this.stopNodes(this.sfxNodes);
    if (this.enabled && this.context) this.startMusic(this.sceneKey);
  }

  startMusic(key) {
    this.stopMusic();
    if (!this.enabled || !this.context || !MUSIC_TRACKS[key]) return;
    this.sceneKey = key;
    if (this.preview?.effect) return;
    this.musicStep = 0;
    this.nextNoteTime = this.context.currentTime + 0.06;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 50);
    this.scheduleMusic();
  }

  stopMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
    }
    this.musicTimer = null;
    // Release the outgoing phrase before disconnecting its voices.
    if (this.context && this.musicNodes.size && this.enabled) {
      const now = this.context.currentTime;
      this.musicGain.gain.setTargetAtTime(0, now, 0.012);
      this.musicGain.gain.setTargetAtTime(0.5, now + 0.06, 0.06);
      for (const node of this.musicNodes) node.stop(now + 0.055);
    } else this.stopNodes(this.musicNodes);
  }

  stopNodes(nodes) {
    for (const node of nodes) {
      try {
        node.stop();
      } catch {
        // A node that already ended needs no further cleanup.
      }
    }
    nodes.clear();
  }

  scheduleMusic() {
    if (!this.enabled || !this.context || this.musicTimer === null) return;
    const track = this.preview?.track ?? (this.sceneKey === 'guild' ? this.guildTrack : MUSIC_TRACKS[this.sceneKey]);
    const boss = this.preview?.boss ?? this.boss;
    const stepDuration = 30 / (track.tempo + (boss ? 14 : 0));
    // A throttled tab must never replay a backlog of voices at once.
    if (this.nextNoteTime < this.context.currentTime) this.nextNoteTime = this.context.currentTime + 0.01;
    while (this.nextNoteTime < this.context.currentTime + 0.18) {
      this.scheduleMusicStep(track, this.musicStep, this.nextNoteTime, stepDuration, boss);
      this.nextNoteTime += stepDuration;
      this.musicStep = (this.musicStep + 1) % 64;
    }
  }

  scheduleMusicStep(track, step, time, beat, boss = this.boss) {
    const guild = track === LUTE_THEME;
    const defeat = track === MUSIC_TRACKS.defeat;
    const battle = !guild && !defeat && track !== MUSIC_TRACKS.victory;
    const bar = Math.floor(step / 8);
    const pulse = step % 8;
    const voice = { time, destination: this.musicGain, channel: 'music' };
    const play = (degree, octave, length, gain, type, attack = 0.012, detune = 1) => {
      this.tone({ ...voice, frequency: degreeFrequency(track, degree, octave) * detune,
        duration: beat * length, gain, type, attack });
    };
    if (step === 0) this.musicLoops++;
    if (track === MUSIC_TRACKS.guild) {
      const root = track.bass[bar];
      const note = track.lead[step];
      // Slightly late offbeats and a plucked fifth keep the rhythm light.
      if (pulse % 2) voice.time += beat * 0.1;
      if (pulse === 0 || pulse === 4) {
        play(root + (pulse === 4 ? 4 : 0), -1, 3.2, 0.103, 'triangle', 0.024);
      }
      if (pulse === 2 || pulse === 6) {
        play(root + 2, 0, 1.65, 0.037, 'lute');
        play(root + 4, 0, 1.7, 0.033, 'lute');
      }
      if (note !== null) {
        play(note, 1, track.lead[step + 1] === null ? 3.3 : 1.85, pulse % 2 ? 0.068 : 0.092, 'lute');
      }
      if (bar >= 4 && pulse === 0) play(root + 4, 0, 6, 0.032, 'strings', 0.21);
      if (bar === 7 && pulse === 4) play(4, 0, 3, 0.047, 'lute');
      return;
    }
    if (defeat && step < 8) return; // Give the bell room to decay.
    const bass = guild ? track.bass[bar] : track.bass[Math.floor(step / 4) % 4];
    if (pulse === 0 || (!guild && pulse === 4)) {
      play(bass, -1, guild ? 8 : 4, track.bassGain * 0.85, track.bassWave === 'sine' ? 'sine' : 'triangle', 0.055);
      play(bass + 4, -1, guild ? 9 : 5, track.droneGain, 'strings', 0.22);
      if (boss) {
        play(bass + 2, 0, 5, 0.054, 'choir', 0.29);
        play(bass + 4, 0, 5, 0.046, 'choir', 0.34, 1.004);
      }
    }
    const chant = boss && bar % 4 < 2;
    const melody = chant ? BOSS_CHANT : track.lead;
    const degree = melody[step % melody.length];
    if (degree !== null && (bar !== 7 || pulse < 5)) {
      const answer = !guild && (bar === 2 || bar === 3);
      const note = answer ? degree - 2 : degree;
      const octave = guild || (bar >= 4 && !defeat) ? 1 : 0;
      const type = chant ? 'choir' : guild ? 'lute' : track.leadWave === 'sawtooth' ? 'strings'
        : track.leadWave === 'square' ? 'lute' : track.leadWave;
      play(note, octave, guild ? 3.8 : 1.8, track.leadGain * (battle ? 0.72 : 0.88), type);
      if (guild) {
        play(note, 2, 0.68, 0.019, 'sine');
        this.tone({ ...voice, time: time + 0.26, frequency: degreeFrequency(track, note, 1),
          duration: 1.1, type: 'lute', gain: 0.013 });
      }
    }
    if (guild) {
      if (pulse === 3 || pulse === 6) play(bass + 4, 0, 2.8, 0.048, 'lute');
    } else if (battle) {
      if (pulse === 0 || pulse === 4 || (boss && (pulse === 3 || pulse === 6))) {
        this.tone({ ...voice, frequency: boss ? 135 : 156, endFrequency: boss ? 44 : 65,
          duration: 0.32, gain: boss ? 0.19 : 0.13, attack: 0.005 });
      }
      if (pulse === 2 || pulse === 6) play(bass, 0, 1.4, 0.047, 'strings', 0.055);
      if (step % track.percussionStep === 0) {
        this.noise({ ...voice, duration: 0.14, gain: track.percussionGain * 2, frequency: track.percussionFrequency });
      }
    }
  }

  registerNode(node, channel, cleanup) {
    const nodes = channel === 'music' ? this.musicNodes : this.sfxNodes;
    nodes.add(node);
    node.onended = () => {
      nodes.delete(node);
      cleanup();
    };
  }

  tone(options) {
    if (!this.context) return;
    const context = this.context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = options.time;
    const end = start + options.duration;
    if (this.waves[options.type]) oscillator.setPeriodicWave(this.waves[options.type]);
    else oscillator.type = options.type || 'sine';
    oscillator.frequency.setValueAtTime(Math.max(20, options.frequency), start);
    if (options.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFrequency), end);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(options.gain, start + Math.min(options.attack ?? 0.008, options.duration / 3));
    const sustained = options.attack > 0.04;
    gain.gain.exponentialRampToValueAtTime(options.gain * (sustained ? 0.72 : 0.12),
      start + options.duration * (sustained ? 0.79 : 0.64));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(options.destination || this.sfxGain);
    this.registerNode(oscillator, options.channel, () => {
      oscillator.disconnect();
      gain.disconnect();
    });
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }

  noise(options) {
    if (!this.context || !this.noiseBuffer) return;
    const context = this.context;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const start = options.time;
    const end = start + options.duration;
    source.buffer = this.noiseBuffer;
    filter.type = 'bandpass';
    filter.frequency.value = options.frequency || 1200;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(options.gain, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(options.destination || this.sfxGain);
    this.registerNode(source, options.channel, () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    });
    source.start(start);
    source.stop(end);
  }

  playSfx(name, preview = false) {
    if (!this.enabled || (this.preview && !preview)) return false;
    const context = this.ensureContext();
    const definition = SFX_DEFS[name];
    if (!context || !definition) return false;
    if (context.state === 'suspended') context.resume().catch(() => {});
    const now = context.currentTime;
    const attack = ['leader', 'vanguard', 'rogue', 'mender', 'arcanist', 'ranger', 'hit'].includes(name);
    const group = attack ? 'hit' : name;
    if (!preview) {
      if (now - (this.lastSfxAt[group] ?? -Infinity) < (SFX_MIN_INTERVAL[group] || 0)) return false;
      if (attack && this.sfxNodes.size >= 6) return false;
      this.lastSfxAt[group] = now;
    }
    for (const event of definition) {
      const options = { ...event, time: now + 0.005 + (event.delay || 0), channel: 'sfx' };
      if (event.kind === 'noise') this.noise(options);
      else this.tone(options);
    }
    this.lastSfx = name;
    this.sfxCount += 1;
    this.sfxCounts[name] = (this.sfxCounts[name] || 0) + 1;
    return true;
  }

  handleAction(action, result, purchase) {
    if (!result.ok) {
      this.playSfx('error');
      return;
    }
    const sound = action === 'buy' && purchase?.rarity === 'legendary' ? 'legendary' : ACTION_SFX[action];
    if (sound) this.playSfx(sound);
  }

  getDiagnostics() {
    return {
      enabled: this.enabled,
      contextState: this.context?.state || 'uninitialized',
      sceneKey: this.sceneKey,
      musicPlaying: this.musicTimer !== null,
      musicLoops: this.musicLoops,
      sfxCount: this.sfxCount,
      sfxCounts: { ...this.sfxCounts },
      lastSfx: this.lastSfx,
      activeMusicNodes: this.musicNodes.size,
      activeSfxNodes: this.sfxNodes.size,
    };
  }

  destroy() {
    this.preview = null;
    this.enabled = false;
    this.stopMusic();
    this.stopNodes(this.sfxNodes);
    if (this.context) this.context.close().catch(() => {});
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.enabled = true;
  }
}

export const gameAudio = new GameAudio();
