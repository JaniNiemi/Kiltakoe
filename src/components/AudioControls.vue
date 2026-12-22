<script setup>
import { ref } from 'vue';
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
      gameAudio.playSfx('ui');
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
    title="Optional placeholder music and sound effects"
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
</style>
