<script setup>
import PixelArt from './PixelArt.vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { tick } from '../game/engine.js';
import { createPixelRenderer } from '../render/pixel.js';
import { CLASS_DEFS, QUEST_TYPE_DEFS } from '../game/config.js';

const props = defineProps({
  state: { type: Object, required: true },
});

const canvas = ref(null);
const canvasFrame = ref(null);
const paused = ref(false);
const keys = new Set();
const CONTROL_CODES = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'KeyP',
]);
const DASH_COOLDOWN_SECONDS = 1.8;

let renderer = null;
let resizeObserver = null;
let animationFrame = 0;
let previousTime = 0;
let seconds = 0;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let lastImpact = -Infinity;
let lastHeavyEffect = null;
let disposed = false;

const combat = computed(() => props.state.combat || {});
const quest = computed(() => props.state.activeQuest || props.state.currentQuest || combat.value.quest || {});
const combatParty = computed(() => combat.value.party || props.state.party || []);
const leaderDown = computed(() => {
  if (typeof combat.value.leaderDown === 'boolean') return combat.value.leaderDown;
  const leader = combatParty.value.find((actor) => actor.classId === 'leader') || combatParty.value[0];
  return leader ? isDowned(leader) : false;
});
const partyStatus = computed(() => leaderDown.value ? 'Companions autonomous' : 'Automatic combat');
const dashCooldown = computed(() => Math.max(0, Number(combat.value.dashCooldown) || 0));
const dashReady = computed(() => !leaderDown.value && dashCooldown.value <= 0 && !(Number(combat.value.dashTime) > 0));
const dashPercent = computed(() => {
  if (leaderDown.value) return 0;
  return dashReady.value ? 100 : Math.max(0, Math.min(100, (1 - dashCooldown.value / DASH_COOLDOWN_SECONDS) * 100));
});
const dashStatus = computed(() => {
  if (leaderDown.value) return 'Unavailable';
  return dashReady.value ? 'Ready' : `${dashCooldown.value.toFixed(1)}s`;
});
const dashDescription = computed(() => (
  leaderDown.value
    ? 'Movement and dash unavailable.'
    : 'Brief invulnerability · No damage dealt.'
));
const controlsDescription = computed(() => (
  leaderDown.value
    ? 'Companions pursue objective. Pause available.'
    : 'Auto-attacks & skills'
));
const canvasLabel = computed(() => (
  leaderDown.value
    ? 'Pixel-art quest arena. Leader down; companions are pursuing the objective autonomously. Movement and dash are unavailable. Pause with P.'
    : 'Pixel-art quest arena. Move with WASD or arrow keys, dash with Space, and pause with P.'
));

const objective = computed(() => {
  const currentCombat = combat.value;
  const currentQuest = quest.value;
  const type = currentQuest.type || 'clear';
  const definition = QUEST_TYPE_DEFS[type] || QUEST_TYPE_DEFS.clear;
  let current = Number(currentCombat.objectiveProgress ?? currentCombat.progress ?? 0) || 0;
  let target = Number(currentQuest.target || definition.target || 1);
  let label = definition.name || 'Objective';

  if (type === 'survive') {
    current = Number(currentCombat.elapsed ?? currentCombat.time ?? current) || 0;
    target = Number(currentQuest.duration || definition.duration || 25);
    label = 'Survival time';
  } else if (type === 'collect') {
    current = Number(currentCombat.collected ?? current) || 0;
    label = 'Relics recovered';
  } else if (type === 'boss') {
    current = Number(currentCombat.objectiveProgress ?? current) || 0;
    label = 'Antagonist defeated';
  } else {
    current = Number(currentCombat.kills ?? current) || 0;
    label = 'Enemies defeated';
  }

  return {
    label,
    current: Math.min(current, target),
    rawCurrent: current,
    target,
    percent: target > 0 ? Math.max(0, Math.min(100, (current / target) * 100)) : 0,
    text: type === 'survive' ? `${Math.floor(current)} / ${target}s` : `${Math.floor(current)} / ${target}`,
  };
});

function className(actor) {
  if (actor.classId === 'leader') return 'Leader';
  return CLASS_DEFS[actor.classId]?.name || actor.classId;
}

function hpFor(actor) {
  return Math.max(0, Number(actor.hp ?? actor.health ?? 0));
}

function maxHpFor(actor) {
  return Math.max(1, Number(actor.maxHp ?? actor.maxHealth ?? hpFor(actor) ?? 1));
}

function hpPercent(actor) {
  return Math.max(0, Math.min(100, (hpFor(actor) / maxHpFor(actor)) * 100));
}

function isDowned(actor) {
  return Boolean(actor.down || actor.downed) || hpFor(actor) <= 0;
}

function clearKeys() {
  keys.clear();
}

watch(leaderDown, (down) => {
  if (down) clearKeys();
}, { flush: 'sync' });

function togglePause() {
  paused.value = !paused.value;
  clearKeys();
}

function onKeyDown(event) {
  if (!CONTROL_CODES.has(event.code)) return;
  event.preventDefault();
  if (event.code === 'KeyP') {
    if (!event.repeat) togglePause();
    return;
  }
  if (!paused.value && !leaderDown.value) keys.add(event.code);
}

function onKeyUp(event) {
  if (!CONTROL_CODES.has(event.code)) return;
  event.preventDefault();
  keys.delete(event.code);
}

function onBlur() {
  clearKeys();
}

function fitCanvas() {
  if (!canvasFrame.value || !canvas.value) return;
  const frameStyle = window.getComputedStyle(canvasFrame.value);
  const horizontalPadding = parseFloat(frameStyle.paddingLeft) + parseFloat(frameStyle.paddingRight);
  const verticalPadding = parseFloat(frameStyle.paddingTop) + parseFloat(frameStyle.paddingBottom);
  const availableWidth = Math.max(1, canvasFrame.value.clientWidth - horizontalPadding);
  const availableHeight = Math.max(1, canvasFrame.value.clientHeight - verticalPadding);
  const scale = Math.min(availableWidth / 480, availableHeight / 270);
  canvas.value.style.width = `${Math.max(1, Math.floor(480 * scale))}px`;
  canvas.value.style.height = `${Math.max(1, Math.floor(270 * scale))}px`;
}

function renderNow(shake = 0) {
  if (disposed || !renderer || !props.state.combat) return;
  renderer.render(props.state.combat, seconds, shake, reducedMotion.matches);
}

function stopLoop() {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }
  previousTime = 0;
}

const frame = (time) => {
  if (disposed || paused.value || props.state.phase !== 'action') {
    animationFrame = 0;
    previousTime = 0;
    return;
  }
  const dt = previousTime ? Math.min(0.05, Math.max(0, (time - previousTime) / 1000)) : 0;
  previousTime = time;
  if (dt > 0) {
    // Only freeze the new impact, even on high refresh rate displays.
    if (reducedMotion.matches || time - lastImpact >= 40) {
      tick(props.state, dt, keys);
      seconds += dt;
      const heavy = props.state.combat?.effects.findLast(effect => effect.heavy);
      if (heavy && heavy !== lastHeavyEffect) {
        lastHeavyEffect = heavy;
        if (!reducedMotion.matches && time - lastImpact > 650) lastImpact = time;
      }
    }
  }
  const age = time - lastImpact;
  const shake = reducedMotion.matches || age >= 85 ? 0 : age < 40 ? 1 : -1;
  renderNow(shake);
  if (!disposed && !paused.value && props.state.phase === 'action') {
    animationFrame = requestAnimationFrame(frame);
  } else {
    animationFrame = 0;
    previousTime = 0;
  }
};

function startLoop() {
  if (disposed || paused.value || props.state.phase !== 'action' || animationFrame) return;
  previousTime = 0;
  animationFrame = requestAnimationFrame(frame);
}

function onReducedMotionChange() {
  if (paused.value) renderNow(0);
}

watch(paused, (isPaused) => {
  if (isPaused) {
    stopLoop();
    renderNow(0);
  } else {
    startLoop();
  }
});

watch(
  [() => props.state.revision, () => props.state.combat, () => props.state.combat?.sceneId, () => props.state.phase],
  () => {
    if (props.state.phase !== 'action') {
      stopLoop();
    } else if (paused.value) {
      renderNow(0);
    } else if (!animationFrame) {
      startLoop();
    }
  },
);

onMounted(() => {
  renderer = createPixelRenderer(canvas.value);
  resizeObserver = new ResizeObserver(fitCanvas);
  resizeObserver.observe(canvasFrame.value);
  window.addEventListener('resize', fitCanvas);
  fitCanvas();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  reducedMotion.addEventListener('change', onReducedMotionChange);
  renderNow(0);
  startLoop();
});

onBeforeUnmount(() => {
  disposed = true;
  stopLoop();
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onBlur);
  window.removeEventListener('resize', fitCanvas);
  reducedMotion.removeEventListener('change', onReducedMotionChange);
  if (resizeObserver) resizeObserver.disconnect();
  resizeObserver = null;
  clearKeys();
  if (renderer && typeof renderer.destroy === 'function') renderer.destroy();
  renderer = null;
});
</script>

<template>
  <section class="action-shell" aria-labelledby="action-title">
    <div class="action-heading">
      <div>
        <h2 id="action-title"><PixelArt :icon="quest.type === 'clear' ? 'weapon' : quest.type" />{{ quest.title || quest.name || 'Quest in progress' }}</h2>
        <p v-if="quest.type === 'collect'">Touch a relic to recover it. The next one appears after a short delay.</p>
      </div>
      <div class="objective-card">
        <small>{{ objective.label }}</small>
        <strong>{{ objective.text }}</strong>
        <div class="pixel-meter" role="progressbar" :aria-label="objective.label" :aria-valuenow="objective.rawCurrent" aria-valuemin="0" :aria-valuemax="objective.target">
          <span :style="{ width: `${objective.percent}%` }" />
        </div>
      </div>
    </div>

    <div ref="canvasFrame" class="canvas-frame">
      <canvas
        ref="canvas"
        class="action-canvas"
        width="480"
        height="270"
        role="img"
        :aria-label="canvasLabel"
      />
      <div v-if="paused" class="pause-overlay" role="status" aria-live="polite">
        <div>
          <h3>Paused</h3>
          <p>Press P or use the button to return to the contract.</p>
          <button class="pixel-button primary" type="button" @click="togglePause">Resume</button>
        </div>
      </div>
    </div>

    <div class="action-hud">
      <div class="party-hud">
        <div class="hud-label"><span>Party HP</span><span>{{ partyStatus }}</span></div>
        <div class="party-hp-list">
          <div
            v-for="actor in combatParty"
            :key="actor.id"
            class="party-hp-row"
            :class="{ downed: isDowned(actor) }"
          >
            <span :title="`${actor.name} | ${className(actor)}`"><PixelArt :portrait="actor.classId" />{{ actor.name }}</span>
            <div class="pixel-meter" role="progressbar" :aria-label="`${actor.name} health`" :aria-valuenow="hpFor(actor)" aria-valuemin="0" :aria-valuemax="maxHpFor(actor)">
              <span :style="{ width: `${hpPercent(actor)}%` }" />
            </div>
            <span class="hp-number">{{ isDowned(actor) ? 'DOWN' : `${Math.ceil(hpFor(actor))}/${Math.round(maxHpFor(actor))}` }}</span>
          </div>
        </div>
      </div>

      <div class="dash-hud">
        <div class="hud-label"><span>Defensive dash</span><span>{{ dashStatus }}</span></div>
        <div class="pixel-meter dash-meter" role="progressbar" aria-label="Dash cooldown" :aria-valuenow="dashPercent" aria-valuemin="0" aria-valuemax="100">
          <span :style="{ width: `${dashPercent}%` }" />
        </div>
        <p>{{ dashDescription }}</p>
      </div>

      <div class="controls-card">
        <strong>Controls</strong>
        <span v-if="!leaderDown"><span class="key">WASD</span><span class="key">Arrows</span> Move</span>
        <span v-if="!leaderDown"><span class="key">Space</span> Dash</span>
        <button class="pixel-button small controls-pause" type="button" @click="togglePause">
          <span class="key">P</span>{{ paused ? 'Resume' : 'Pause' }}
        </button>
        <span class="muted">{{ controlsDescription }}</span>
      </div>
    </div>
  </section>
</template>
