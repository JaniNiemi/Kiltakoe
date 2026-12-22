<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { gameAudio } from '../audio/game-audio.js';
import { LUTE_THEME, MUSIC_TRACKS, SFX_DEFS } from '../audio/audio-config.js';
import { BOSS_SCENE_IDS, SCENE_DEFS, STORY_DEFS } from '../game/config.js';
import { DEBUG_FAME_GRANT, DEBUG_GOLD_GRANT } from '../game/debug.js';

const props = defineProps({
  state: { type: Object, required: true },
});

const emit = defineEmits(['action']);
const open = ref(false);
const inAction = computed(() => (
  props.state.phase === 'action' && props.state.combat && !props.state.combat.over
));
const leaderAI = computed(() => Boolean(props.state.debug && props.state.debug.leaderAI));
const invulnerable = computed(() => Boolean(props.state.debug && props.state.debug.invulnerable));

function displayName(id) {
  return id === 'ui' ? 'UI' : id.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase());
}

const bosses = Object.entries(BOSS_SCENE_IDS).map(([story, scene]) => ({
  label: STORY_DEFS[story].antagonist, track: MUSIC_TRACKS[scene], boss: true,
}));
const musicGroups = [
  { label: 'Final bosses', options: bosses },
  { label: 'Tavern & outcomes', options: [
    { label: 'Back by the Hearth', track: MUSIC_TRACKS.guild },
    { label: 'Original lute', track: LUTE_THEME },
    { label: 'Victory', track: MUSIC_TRACKS.victory },
    { label: 'Defeat', track: MUSIC_TRACKS.defeat },
  ] },
  { label: 'Arenas', options: Object.keys(SCENE_DEFS).map(id => ({
    label: displayName(id), track: MUSIC_TRACKS[id],
  })) },
];
const music = ref(bosses[0]);
const effect = ref('legendary');
const previewLabel = ref('');
const audioHint = ref('');

function preview(isMusic) {
  const started = isMusic
    ? gameAudio.previewMusic(music.value.track, music.value.boss)
    : gameAudio.previewEffect(effect.value);
  audioHint.value = started ? '' : 'Turn sound on to preview.';
  if (started) previewLabel.value = isMusic ? music.value.label : displayName(effect.value);
}

function stopPreview() {
  gameAudio.endPreview();
  previewLabel.value = '';
  audioHint.value = '';
}

watch([open, () => props.state.phase], stopPreview, { flush: 'sync' });

function toggleDebugMenu(event) {
  if (event.key !== 'F3' || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (!event.repeat) open.value = !open.value;
}

// Capture F3 even when the audio selectors stop gameplay key events.
onMounted(() => window.addEventListener('keydown', toggleDebugMenu, true));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', toggleDebugMenu, true);
  stopPreview();
});

function command(name) {
  emit('action', { command: name });
}

function toggle(name, key) {
  emit('action', {
    command: name,
    enabled: !(props.state.debug && props.state.debug[key]),
  });
}
</script>

<template>
  <aside v-if="open" class="debug-menu" aria-label="Development debug tools" aria-keyshortcuts="F3">
    <section id="debug-panel" class="debug-panel pixel-panel" aria-labelledby="debug-title">
      <header class="debug-header">
        <div>
          <p class="eyebrow">Development only</p>
          <h2 id="debug-title">Debug tools</h2>
        </div>
        <button id="debug-close" class="pixel-button small" type="button" @click="open = false">
          Close
        </button>
      </header>

      <p class="debug-help">
        Phase: <strong>{{ state.phase }}</strong>. Autopilot overrides manual movement and dash.
        Other controls are explicit testing cheats.
      </p>

      <div class="debug-toggles">
        <button
          id="debug-leader-ai"
          class="pixel-button"
          :class="{ primary: leaderAI }"
          type="button"
          :aria-pressed="leaderAI"
          title="Overrides manual movement and dash while enabled"
          @click="toggle('leaderAI', 'leaderAI')"
        >
          Leader AI: {{ leaderAI ? 'On' : 'Off' }}
        </button>
        <button
          id="debug-invulnerable"
          class="pixel-button"
          :class="{ primary: invulnerable }"
          type="button"
          :aria-pressed="invulnerable"
          @click="toggle('invulnerable', 'invulnerable')"
        >
          Invulnerability: {{ invulnerable ? 'On' : 'Off' }}
        </button>
      </div>

      <div class="debug-grid">
        <button class="pixel-button small" type="button" data-debug-command="reviveParty" :disabled="!inAction" @click="command('reviveParty')">
          Revive party
        </button>
        <button class="pixel-button small" type="button" data-debug-command="downLeader" :disabled="!inAction" @click="command('downLeader')">
          Down leader
        </button>
        <button class="pixel-button small" type="button" data-debug-command="defeatEnemies" :disabled="!inAction" @click="command('defeatEnemies')">
          Defeat enemies
        </button>
        <button class="pixel-button small" type="button" data-debug-command="completeQuest" :disabled="!inAction" @click="command('completeQuest')">
          Complete quest
        </button>
      </div>

      <div class="debug-grid">
        <button id="debug-add-gold" class="pixel-button small" type="button"
          :disabled="state.phase !== 'guild'" @click="command('addGold')">
          Add {{ DEBUG_GOLD_GRANT }} gold
        </button>
        <button id="debug-add-fame" class="pixel-button small" type="button"
          :disabled="state.phase !== 'guild'" @click="command('addFame')">
          Add {{ DEBUG_FAME_GRANT }} fame
        </button>
      </div>

      <section class="debug-audio" aria-label="Audio preview" @keydown.stop>
        <label for="debug-music">Music</label>
        <select id="debug-music" v-model="music">
          <optgroup v-for="group in musicGroups" :key="group.label" :label="group.label">
            <option v-for="option in group.options" :key="option.label" :value="option">{{ option.label }}</option>
          </optgroup>
        </select>
        <button class="pixel-button small" type="button" aria-label="Play music" @click="preview(true)">Play</button>

        <label for="debug-effect">Sound effect</label>
        <select id="debug-effect" v-model="effect">
          <option v-for="id in Object.keys(SFX_DEFS)" :key="id" :value="id">{{ displayName(id) }}</option>
        </select>
        <button class="pixel-button small" type="button" aria-label="Play sound effect" @click="preview(false)">Play</button>

        <span role="status">{{ audioHint || (previewLabel ? 'Preview · ' + previewLabel : 'Game audio') }}</span>
        <button class="pixel-button small" type="button" :disabled="!previewLabel"
          aria-label="Resume game audio" @click="stopPreview">Resume</button>
      </section>

      <p class="debug-status" role="status" aria-live="polite">{{ state.message }}</p>
    </section>
  </aside>
</template>

<style scoped>
.debug-menu {
  position: fixed;
  z-index: 90;
}

.debug-panel {
  position: fixed;
  top: 12px;
  right: 12px;
  width: min(360px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  padding: 18px;
  overflow-y: auto;
  background: var(--deep);
}

.debug-panel::before,
.debug-panel::after {
  display: none;
}

.debug-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.debug-header h2 {
  margin-bottom: 0;
  font-size: 1.15rem;
}

.debug-help,
.debug-status {
  color: var(--muted);
  font-size: 0.72rem;
  line-height: 1.45;
}

.debug-help {
  margin-bottom: 14px;
}

.debug-help strong {
  color: var(--gold);
  text-transform: uppercase;
}

.debug-toggles,
.debug-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
}

.debug-toggles {
  margin-bottom: 9px;
}

.debug-grid {
  margin-bottom: 9px;
}

.debug-toggles .pixel-button,
.debug-grid .pixel-button {
  width: 100%;
  padding-right: 8px;
  padding-left: 8px;
}

.debug-audio {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px 9px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
  font-size: 13px;
}
.debug-audio label {
  grid-column: 1 / -1;
  color: var(--gold);
  font-weight: bold;
}
.debug-audio select {
  min-width: 0;
  padding: 7px;
  border: 1px solid #665269;
  color: var(--text);
  background: #191523;
  font: inherit;
}

.debug-status {
  min-height: 2.9em;
  margin-bottom: 0;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  color: var(--text);
}

@media (max-width: 600px) {
  .debug-toggles,
  .debug-grid {
    grid-template-columns: 1fr;
  }
}
</style>
