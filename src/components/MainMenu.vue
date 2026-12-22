<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { WORLD } from '../game/config.js';
import { paintCamp, paintValley } from '../render/title-scene.js';
import PixelArt from './PixelArt.vue';

const emit = defineEmits(['new-game']);
const backdrop = ref(null);
const guide = ref(false);
const menu = ref(null);
const back = ref(null);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let timer;
let frame = 0;
let valley;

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
  menu.value.firstElementChild.focus();
});

onBeforeUnmount(() => {
  clearInterval(timer);
  reducedMotion.removeEventListener('change', animate);
  document.removeEventListener('visibilitychange', animate);
});

async function showGuide(value) {
  guide.value = value;
  await nextTick();
  if (value) back.value.focus();
  else menu.value.lastElementChild.focus();
}

function navigate(event) {
  if (event.key === 'Escape' && guide.value) {
    showGuide(false);
    return;
  }
  if (!menu.value || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const buttons = [...menu.value.children];
  const direction = event.key === 'ArrowDown' ? 1 : -1;
  buttons[(buttons.indexOf(document.activeElement) + direction + buttons.length) % buttons.length].focus();
}
</script>

<template>
  <section class="title-screen" aria-label="Main menu" @keydown="navigate">
    <canvas ref="backdrop" :width="WORLD.WIDTH" :height="WORLD.HEIGHT" aria-hidden="true" />
    <div v-if="!guide" class="title-content">
      <div class="crest" aria-hidden="true">
        <PixelArt icon="weapon" color="#ffca70" />
      </div>
      <h1>Kiltakoe</h1>
      <p class="oath">The Ember Oath</p>
      <nav ref="menu" aria-label="Main menu">
        <button id="new-game" type="button" @click="emit('new-game')">New Game</button>
        <button type="button" @click="showGuide(true)">How to Play</button>
      </nav>
    </div>

    <section v-else class="field-guide pixel-panel" aria-labelledby="guide-title">
      <h2 id="guide-title">How to Play</h2>
      <h3>Choose a contract</h3>
      <p>Select a quest, then choose <strong>Start Quest</strong>. Your early contracts shape the story and the final enemy.</p>
      <h3>Lead your party</h3>
      <p>Move with <strong>WASD</strong> or the <strong>arrow keys</strong>. Press <strong>Space</strong> to dodge and <strong>P</strong> to pause. Everyone attacks and uses skills automatically.</p>
      <p>If you fall, your companions fight on. The run ends when the whole party falls.</p>
      <h3>Prepare for the next journey</h3>
      <p>Spend gold on recruits, equipment and training. Fame unlocks better offers. Your party recovers on returning to the guild.</p>
      <button ref="back" class="pixel-button primary" type="button" @click="showGuide(false)">Back to Menu</button>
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
@media (max-aspect-ratio: 6/5), (max-width: 760px) {
  .title-screen > canvas { object-position: 69% 50%; }
  .title-content { width: 100%; background: #100f20bb; padding: 4vh 0; }
  h1 { font-size: 13vw; }
  .oath { font-size: 3vw; }
  .field-guide { width: 90%; margin: auto; }
}
@media (max-height: 660px), (max-width: 500px) {
  .field-guide { font-size: 14px; max-height: 78dvh; overflow-y: auto; }
  nav { margin-top: 3vh; }
}
</style>
