<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watchEffect } from 'vue';
import { WORLD } from '../game/config.js';
import { paintTavern, paintFirelight } from '../render/tavern.js';
import { paintRoom, paintTable, ROOM_HEIGHT, ROOM_WIDTH } from '../render/party-room.js';

const props = defineProps({
  full: Boolean,
  party: { type: Array, required: true },
  tier: { type: Number, required: true },
});
const canvas = ref(null);
const table = ref(null);
const frame = ref(3);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let timer;

function updateAnimation() {
  clearInterval(timer);
  if (!reducedMotion.matches && !document.hidden) {
    timer = setInterval(() => { frame.value++; }, 240);
  }
}

onMounted(() => {
  reducedMotion.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
  updateAnimation();
});
onBeforeUnmount(() => {
  clearInterval(timer);
  reducedMotion.removeEventListener('change', updateAnimation);
  document.removeEventListener('visibilitychange', updateAnimation);
});

// Cache the masonry and window until the mantel trophies change.
const background = computed(() => {
  const layer = document.createElement('canvas');
  layer.width = WORLD.WIDTH;
  layer.height = WORLD.HEIGHT;
  paintTavern(layer.getContext('2d'), props.tier);
  return layer;
});
watchEffect(() => {
  if (!canvas.value) return;
  const ctx = canvas.value.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (props.full) {
    ctx.drawImage(background.value, 0, 0);
    paintFirelight(ctx, frame.value);
    const guests = table.value.getContext('2d');
    guests.clearRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
    paintTable(guests, props.party, frame.value);
  } else {
    paintRoom(ctx, props.party, props.tier, frame.value);
  }
}, { flush: 'post' });
</script>

<template>
  <canvas v-if="full" ref="table" class="tavern-table" :width="ROOM_WIDTH" :height="ROOM_HEIGHT" aria-hidden="true" />
  <canvas ref="canvas" :class="{ 'tavern-scene': full }" :width="full ? WORLD.WIDTH : ROOM_WIDTH" :height="full ? WORLD.HEIGHT : ROOM_HEIGHT" aria-hidden="true" />
</template>
