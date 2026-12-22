<script setup>
import { onMounted, onBeforeUnmount, ref, watchEffect } from 'vue';
import { paintRoom, ROOM_HEIGHT, ROOM_WIDTH } from '../render/party-room.js';

const props = defineProps({
  party: { type: Array, required: true },
  tier: { type: Number, required: true },
});
const canvas = ref(null);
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
watchEffect(() => {
  if (!canvas.value) return;
  const ctx = canvas.value.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paintRoom(ctx, props.party, props.tier, frame.value);
}, { flush: 'post' });
</script>

<template>
  <canvas ref="canvas" :width="ROOM_WIDTH" :height="ROOM_HEIGHT" aria-hidden="true" />
</template>
