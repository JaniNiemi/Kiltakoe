<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { PERIL, STORY_DEFS, WORLD } from '../game/config.js';
import { paintCamp, paintValley } from '../render/title-scene.js';
import PixelArt from './PixelArt.vue';

const props = defineProps({
  initialView: {
    type: String,
    default: 'title',
    validator: (value) => ['title', 'questlines'].includes(value),
  },
});
const emit = defineEmits(['new-game']);

const backdrop = ref(null);
const view = ref(props.initialView === 'questlines' ? 'questlines' : 'title');
const menu = ref(null);
const back = ref(null);
const questNav = ref(null);
const questBack = ref(null);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let timer;
let frame = 0;
let valley;

const questlines = Object.values(STORY_DEFS);

function draw() {
  const ctx = backdrop.value.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(valley, 0, 0);
  paintCamp(ctx, frame++);
}

function animate() {
  clearInterval(timer);
  if (!reducedMotion.matches && !document.hidden) timer = setInterval(draw, 140);
}

onMounted(() => {
  valley = document.createElement('canvas');
  valley.width = WORLD.WIDTH;
  valley.height = WORLD.HEIGHT;
  paintValley(valley.getContext('2d'));
  draw();
  animate();
  reducedMotion.addEventListener('change', animate);
  document.addEventListener('visibilitychange', animate);
  focusView();
});

onBeforeUnmount(() => {
  clearInterval(timer);
  reducedMotion.removeEventListener('change', animate);
  document.removeEventListener('visibilitychange', animate);
});

watch(() => props.initialView, (value) => {
  const next = value === 'questlines' ? 'questlines' : 'title';
  if (next !== view.value) {
    view.value = next;
    focusView();
  }
});

async function focusView() {
  await nextTick();
  if (view.value === 'guide') back.value?.focus();
  else if (view.value === 'questlines') questNav.value?.querySelector('button')?.focus();
  else menu.value?.querySelector('button')?.focus();
}

async function showGuide(value) {
  if (value) {
    view.value = 'guide';
    await nextTick();
    back.value?.focus();
    return;
  }
  view.value = 'title';
  await nextTick();
  const buttons = menu.value ? menu.value.querySelectorAll('button') : [];
  buttons[buttons.length - 1]?.focus();
}

async function openQuestlines() {
  view.value = 'questlines';
  await nextTick();
  questNav.value?.querySelector('button')?.focus();
}

async function showTitle() {
  view.value = 'title';
  await nextTick();
  menu.value?.querySelector('button')?.focus();
}

function chooseQuestline(id) {
  emit('new-game', { questlineId: id });
}

function viewButtons() {
  if (view.value === 'title') return menu.value ? [...menu.value.querySelectorAll('button')] : [];
  if (view.value === 'guide') return back.value ? [back.value] : [];
  const cards = questNav.value ? [...questNav.value.querySelectorAll('button')] : [];
  return questBack.value ? [...cards, questBack.value] : cards;
}

function navigate(event) {
  if (event.key === 'Escape') {
    if (view.value === 'guide') {
      event.preventDefault();
      showGuide(false);
    } else if (view.value === 'questlines') {
      event.preventDefault();
      showTitle();
    }
    return;
  }
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const buttons = viewButtons();
  if (!buttons.length) return;
  event.preventDefault();
  const direction = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
  const index = buttons.indexOf(document.activeElement);
  buttons[(index + direction + buttons.length) % buttons.length].focus();
}
</script>

<template>
  <section class="title-screen" aria-label="Main menu" @keydown="navigate">
    <canvas ref="backdrop" :width="WORLD.WIDTH" :height="WORLD.HEIGHT" aria-hidden="true" />

    <div v-if="view === 'title'" class="title-content">
      <div class="crest" aria-hidden="true">
        <PixelArt icon="weapon" color="#ffca70" />
      </div>
      <h1>Kiltakoe</h1>
      <p class="oath">The Ember Oath</p>
      <nav ref="menu" aria-label="Main menu">
        <button id="new-game" type="button" @click="openQuestlines">New Game</button>
        <button type="button" @click="showGuide(true)">How to Play</button>
      </nav>
    </div>

    <section v-else-if="view === 'guide'" class="field-guide pixel-panel" aria-labelledby="guide-title">
      <h2 id="guide-title">How to Play</h2>
      <h3>Choose your questline</h3>
      <p><strong>New Game</strong> asks you to choose a main questline before the run begins. Your choice is fixed for that run and decides the final enemy and your Hero title.</p>
      <h3>Choose a contract</h3>
      <p>Select a quest, then choose <strong>Start Quest</strong>. Main quests advance your chosen line toward its final boss. Side contracts pay full rewards, but each adds 1 <strong>Peril</strong>; at {{ PERIL.MAX }} Peril the kingdom falls and the run ends.</p>
      <h3>Lead your party</h3>
      <p>Move with <strong>WASD</strong> or the <strong>arrow keys</strong>. Press <strong>Space</strong> to dodge and <strong>P</strong> to pause. Everyone attacks and uses skills automatically.</p>
      <p>If you fall, your companions fight on. The run ends when the whole party falls.</p>
      <h3>Prepare for the next journey</h3>
      <p>Spend gold on recruits, equipment and training. Fame unlocks better offers. Your party recovers on returning to the guild.</p>
      <button ref="back" class="pixel-button primary" type="button" @click="showGuide(false)">Back to Menu</button>
    </section>

    <section v-else class="questline-select pixel-panel" aria-labelledby="questline-title">
      <h2 id="questline-title">Choose Your Questline</h2>
      <p class="questline-sub">Your chosen line is fixed for this run. Main contracts advance it toward the final boss; side contracts pay full rewards but add Peril.</p>
      <div v-if="questlines.length" ref="questNav" class="questline-grid">
        <button
          v-for="line in questlines"
          :key="line.id"
          class="questline-card"
          type="button"
          :style="{ '--line-color': line.color }"
          :aria-label="`Choose ${line.name}: ${line.antagonist}, ${line.requiredQuests} main contracts`"
          @click="chooseQuestline(line.id)"
        >
          <PixelArt :story="line.id" />
          <span class="questline-name">{{ line.name }}</span>
          <span class="questline-antagonist">{{ line.antagonist }}</span>
          <span class="questline-desc">{{ line.description }}</span>
          <span class="questline-meta">{{ line.requiredQuests }} main contracts to the final boss</span>
          <span class="questline-meta">Hero title: {{ line.heroTitle }}</span>
          <span class="questline-choose" aria-hidden="true">Choose this path</span>
        </button>
      </div>
      <p v-else class="questline-sub">No questlines are available.</p>
      <button ref="questBack" class="pixel-button primary questline-back" type="button" @click="showTitle">Back</button>
    </section>
  </section>
</template>

<style scoped>
.title-screen {
  position: fixed;
  inset: 0;
  background: #100f20;
  display: grid;
  align-items: center;
  font-family: Georgia, "Times New Roman", serif;
}
.title-screen > canvas {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 63% 55%;
  image-rendering: pixelated;
}
.title-content {
  position: relative;
  width: 54%;
  text-align: center;
  padding-bottom: 4vh;
}
.crest, .oath {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1em;
}
.crest::before, .crest::after, .oath::before, .oath::after {
  content: "";
  background: #c89559;
  height: 2px;
  width: 5vw;
  box-shadow: 0 2px #4e2531;
}
.crest .pixel-art { width: clamp(44px, 5vw, 88px); height: auto; }
h1 {
  margin: 0.1em 0;
  font-size: min(7.5vw, 14vh);
  line-height: 1;
  letter-spacing: 0.025em;
  text-transform: uppercase;
  color: #ffe3a2;
  text-shadow: 0 3px #d4944f, 0 6px #773736, 0 9px #0e0b1c;
}
.oath {
  margin: 1em 0 0;
  color: #ffd08b;
  font: bold min(1.55vw, 3vh) Georgia, serif;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  text-shadow: 0 2px #281429;
}
nav { display: grid; justify-items: center; gap: 1vh; margin-top: 8vh; }
nav button {
  position: relative;
  width: clamp(240px, 23vw, 390px);
  padding: 0.52em 0;
  border: 2px solid transparent;
  background: transparent;
  font-size: clamp(22px, 2vw, 34px);
  font-weight: bold;
  color: #d8c6b7;
  text-shadow: 0 2px 2px #070710;
  cursor: pointer;
}
nav:not(:has(button:hover)) button:focus, nav button:hover {
  color: #fff0bd;
  background: linear-gradient(#812f3c 50%, #692039 50%);
  border-color: #dfab63;
  box-shadow: inset 0 0 0 3px #431528, 0 4px #0d0916;
  outline: none;
}
nav:not(:has(button:hover)) button:focus::before,
nav:not(:has(button:hover)) button:focus::after,
nav button:hover::before, nav button:hover::after {
  content: "";
  position: absolute;
  top: calc(50% - 5px);
  width: 10px;
  height: 10px;
  background: #ffd47c;
  transform: rotate(45deg);
}
nav button::before { left: 7%; }
nav button::after { right: 7%; }
.field-guide {
  margin-left: 7vw;
  width: min(42vw, 540px);
  padding: clamp(20px, 3vw, 44px);
  border-color: #aa7747;
  font: 16px/1.45 "Segoe UI", sans-serif;
}
.field-guide h2 { font-size: 32px; margin-bottom: 0.65em; }
.field-guide h3 { font-size: 18px; color: var(--gold); margin: 1em 0 0.4em; }
.field-guide p { margin-bottom: 0.6em; }
.field-guide button { margin-top: 1em; }
.questline-select {
  position: relative;
  justify-self: center;
  width: min(94vw, 1020px);
  padding: clamp(14px, 2.4vh, 26px) clamp(14px, 2.5vw, 32px);
  border-color: #aa7747;
  text-align: center;
  font-family: "Segoe UI", sans-serif;
}
.questline-select h2 {
  margin: 0 0 0.25em;
  font-size: clamp(24px, 4vh, 34px);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #ffe3a2;
  text-shadow: 0 2px #773736, 0 4px #0e0b1c;
}
.questline-sub {
  margin: 0 auto 0.9em;
  max-width: 75ch;
  color: var(--muted);
  font-size: clamp(13px, 1.9vh, 15px);
  line-height: 1.45;
}
.questline-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: clamp(10px, 1.6vw, 18px);
  align-items: stretch;
}
.questline-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 0 0 12px;
  border: 1px solid #74604e;
  background: linear-gradient(160deg, #241f33, #171422 70%);
  box-shadow: inset 0 0 0 2px #100e19, 0 3px #080710;
  color: var(--text);
  font: 14px/1.4 "Segoe UI", sans-serif;
  text-align: center;
  cursor: pointer;
}
.questline-card:hover, .questline-card:focus-visible {
  border-color: #dfab63;
  background: linear-gradient(160deg, #2e2740, #1d1729 70%);
}
.questline-card .pixel-art { border-bottom-color: var(--line-color, #745147); }
.questline-name {
  margin-top: 4px;
  padding: 0 10px;
  font: bold clamp(17px, 2.4vh, 21px) Georgia, serif;
  color: var(--line-color, #ffd08b);
  text-shadow: 0 2px #070710;
}
.questline-antagonist {
  padding: 0 10px;
  color: #ffd08b;
  font-size: clamp(11px, 1.7vh, 13px);
  font-weight: bold;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.questline-desc {
  flex: 1;
  padding: 2px 12px 0;
  color: var(--muted);
  font-size: clamp(12px, 1.8vh, 14px);
  line-height: 1.4;
}
.questline-meta {
  padding: 0 12px;
  color: var(--text);
  font-size: clamp(11px, 1.7vh, 13px);
}
.questline-choose {
  margin: 8px 12px 0;
  padding: 6px 0;
  border: 1px solid #dfab63;
  background: linear-gradient(#812f3c 50%, #692039 50%);
  box-shadow: inset 0 0 0 2px #431528, 0 2px #0d0916;
  color: #fff0bd;
  font-size: clamp(12px, 1.8vh, 14px);
  font-weight: bold;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.questline-card:hover .questline-choose, .questline-card:focus-visible .questline-choose {
  background: linear-gradient(#9a3a48 50%, #7d2a45 50%);
}
.questline-back { margin-top: clamp(10px, 2vh, 18px); min-width: 220px; }
@media (max-aspect-ratio: 6/5), (max-width: 760px) {
  .title-screen > canvas { object-position: 69% 50%; }
  .title-content { width: 100%; background: #100f20bb; padding: 4vh 0; }
  h1 { font-size: 13vw; }
  .oath { font-size: 3vw; }
  .field-guide { width: 90%; margin: auto; }
  .questline-select { width: min(92vw, 540px); }
  .questline-grid { grid-template-columns: 1fr; }
}
@media (max-height: 660px), (max-width: 500px) {
  .field-guide { font-size: 14px; max-height: 78dvh; overflow-y: auto; }
  nav { margin-top: 3vh; }
}
</style>
