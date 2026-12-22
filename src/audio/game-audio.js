import { ACTION_SFX, MUSIC_TRACKS, SFX_DEFS } from './audio-config.js';

const SFX_MIN_INTERVAL = Object.freeze({
  hit: 0.06,
  damage: 0.12,
  skill: 0.08,
  dash: 0.1,
  heal: 0.12,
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
    this.enabled = false;
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.sceneKey = 'guild';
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
      if (enabled && this.context?.state === 'suspended') await this.context.resume();
      return this.enabled;
    }
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
      this.stopNodes(this.sfxNodes);
      if (this.master && this.context) {
        this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.015);
      }
      if (this.context?.state === 'running') await this.context.suspend();
      return false;
    }

    const context = this.ensureContext();
    if (!context) {
      this.enabled = false;
      return false;
    }
    if (context.state === 'suspended') await context.resume();
    this.master.gain.setTargetAtTime(0.8, context.currentTime, 0.015);
    this.startMusic(this.sceneKey);
    return true;
  }

  syncScene(phase, sceneId) {
    const key = phase === 'action'
      ? (sceneId || 'hallway')
      : phase === 'victory'
        ? 'victory'
        : phase === 'defeat'
          ? 'defeat'
          : 'guild';
    if (key === this.sceneKey) return;
    this.sceneKey = key;
    if (this.enabled && this.context) this.startMusic(key);
  }

  startMusic(key) {
    this.stopMusic();
    if (!this.enabled || !this.context || !MUSIC_TRACKS[key]) return;
    this.sceneKey = key;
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
    this.stopNodes(this.musicNodes);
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
    const track = MUSIC_TRACKS[this.sceneKey] || MUSIC_TRACKS.guild;
    const stepDuration = 60 / track.tempo / 2;
    while (this.nextNoteTime < this.context.currentTime + 0.18) {
      this.scheduleMusicStep(track, this.musicStep, this.nextNoteTime, stepDuration);
      this.nextNoteTime += stepDuration;
      this.musicStep = (this.musicStep + 1) % track.lead.length;
    }
  }

  scheduleMusicStep(track, step, time, stepDuration) {
    const leadDegree = track.lead[step];
    if (leadDegree !== null && leadDegree !== undefined) {
      this.tone({
        frequency: degreeFrequency(track, leadDegree),
        time,
        duration: stepDuration * 0.82,
        type: track.leadWave,
        gain: track.leadGain,
        destination: this.musicGain,
        channel: 'music',
      });
    }
    if (step % 4 === 0) {
      const bassDegree = track.bass[(step / 4) % track.bass.length];
      this.tone({
        frequency: degreeFrequency(track, bassDegree, -1),
        time,
        duration: stepDuration * 3.6,
        type: track.bassWave,
        gain: track.bassGain,
        destination: this.musicGain,
        channel: 'music',
      });
    }
    if (step === 0) {
      this.musicLoops += 1;
      this.tone({
        frequency: degreeFrequency(track, 0, -1),
        time,
        duration: stepDuration * track.lead.length,
        type: 'sine',
        gain: track.droneGain,
        destination: this.musicGain,
        channel: 'music',
      });
    }
    if (track.percussionStep > 0 && step % track.percussionStep === 0) {
      this.noise({
        time,
        duration: 0.045,
        gain: track.percussionGain,
        frequency: track.percussionFrequency,
        destination: this.musicGain,
        channel: 'music',
      });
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
    oscillator.type = options.type || 'sine';
    oscillator.frequency.setValueAtTime(Math.max(20, options.frequency), start);
    if (options.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFrequency), end);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, options.gain), start + Math.min(0.015, options.duration / 3));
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
    gain.gain.setValueAtTime(Math.max(0.0001, options.gain), start);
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

  playSfx(name) {
    if (!this.enabled) return false;
    const context = this.ensureContext();
    const definition = SFX_DEFS[name];
    if (!context || !definition) return false;
    if (context.state === 'suspended') context.resume().catch(() => {});
    const now = context.currentTime;
    const minimumInterval = SFX_MIN_INTERVAL[name] || 0;
    if (now - (this.lastSfxAt[name] ?? -Infinity) < minimumInterval) return false;
    this.lastSfxAt[name] = now;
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

  handleAction(action, result) {
    if (!result.ok) {
      this.playSfx('error');
      return;
    }
    const sound = ACTION_SFX[action];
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
    this.enabled = false;
    this.stopMusic();
    this.stopNodes(this.sfxNodes);
    if (this.context) this.context.close().catch(() => {});
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}

export const gameAudio = new GameAudio();
