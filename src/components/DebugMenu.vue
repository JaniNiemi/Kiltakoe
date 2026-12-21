<script setup>
import { computed, ref } from 'vue';
import { DEBUG_GOLD_GRANT } from '../game/debug.js';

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
  <aside class="debug-menu" aria-label="Development debug tools">
    <button
      v-if="!open"
      id="debug-toggle"
      class="pixel-button debug-toggle"
      type="button"
      aria-controls="debug-panel"
      :aria-expanded="open"
      @click="open = true"
    >
      Debug
    </button>

    <section v-else id="debug-panel" class="debug-panel pixel-panel" aria-labelledby="debug-title">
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

      <button
        id="debug-add-gold"
        class="pixel-button small debug-gold"
        type="button"
        :disabled="state.phase !== 'guild'"
        @click="command('addGold')"
      >
        Add {{ DEBUG_GOLD_GRANT }} gold
      </button>

      <p class="debug-status" role="status" aria-live="polite">{{ state.message }}</p>
    </section>
  </aside>
</template>

<style scoped>
.debug-menu {
  position: fixed;
  top: 45%;
  right: 0;
  z-index: 90;
}

.debug-toggle {
  min-height: 96px;
  padding: 12px 7px;
  writing-mode: vertical-rl;
  font-size: 0.68rem;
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
.debug-grid .pixel-button,
.debug-gold {
  width: 100%;
  padding-right: 8px;
  padding-left: 8px;
}

.debug-gold {
  margin-bottom: 12px;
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
