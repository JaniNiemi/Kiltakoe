<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { gameAudio } from '../audio/game-audio.js';

const enabled = ref(gameAudio.enabled);
const pending = ref(false);
const error = ref('');

async function toggle() {
  if (pending.value) return;
  pending.value = true;
  error.value = '';
  try {
    if (gameAudio.enabled) {
      if (gameAudio.context?.state === 'running') gameAudio.playSfx('ui');
      await gameAudio.setEnabled(false);
    } else {
      const started = await gameAudio.setEnabled(true);
      if (started) gameAudio.playSfx('ui');
      else error.value = 'Audio unavailable';
    }
  } catch {
    error.value = 'Audio could not start';
  } finally {
    enabled.value = gameAudio.enabled;
    pending.value = false;
  }
}

async function unlock() {
  if (pending.value || !gameAudio.enabled || gameAudio.preview || gameAudio.musicTimer !== null) return;
  pending.value = true;
  error.value = '';
  try {
    const started = await gameAudio.setEnabled(true);
    if (!started) error.value = 'Audio unavailable';
  } catch {
    error.value = 'Audio could not start';
  } finally {
    enabled.value = gameAudio.enabled;
    pending.value = false;
  }
}

function handleInteraction() {
  void unlock();
}

onMounted(() => {
  window.addEventListener('click', handleInteraction);
  window.addEventListener('keydown', handleInteraction);
});

onBeforeUnmount(() => {
  window.removeEventListener('click', handleInteraction);
  window.removeEventListener('keydown', handleInteraction);
});
</script>

<template>
  <button
    id="audio-toggle"
    class="pixel-button audio-toggle"
    :class="{ enabled }"
    type="button"
    :aria-pressed="enabled"
    :aria-label="enabled ? 'Turn music and sound effects off' : 'Turn music and sound effects on'"
    :disabled="pending"
    title="Toggle music and sound effects"
    @click="toggle"
  >
    {{ error || (enabled ? 'Sound on' : 'Sound off') }}
  </button>
</template>

<style scoped>
.audio-toggle {
  position: fixed;
  top: 38%;
  left: 0;
  z-index: 80;
  min-width: 34px;
  min-height: 112px;
  padding: 12px 7px;
  writing-mode: vertical-rl;
  font-size: 0.66rem;
}

.audio-toggle.enabled {
  border-color: var(--gold);
  color: var(--gold);
}
.phase-menu .audio-toggle, .tavern .audio-toggle {
  top: auto;
  bottom: 4vh;
  left: 4vw;
  writing-mode: horizontal-tb;
  min-height: 36px;
  padding: 8px 16px;
  background: #100f20;
}
@media (max-height: 860px) {
  .tavern.dense-hub .audio-toggle { bottom: 6px; left: 2vw; }
}
</style>
