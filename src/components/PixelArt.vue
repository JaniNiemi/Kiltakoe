<script setup>
import { ref, watchEffect } from 'vue';
import { GUILD_ICONS, paintStory } from '../render/guild-art.js';
import { paintIcon, paintPortrait } from '../render/pixel.js';
import { rarityColor } from './itemView.js';

const props = defineProps({
  icon: String,
  item: Object,
  portrait: String,
  story: String,
  objective: String,
  color: { type: String, default: '#ba86ed' },
});
const surface = ref(null);

watchEffect(() => {
  const canvas = surface.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (props.story) return paintStory(ctx, props.story, props.objective);
  if (props.portrait) return paintPortrait(ctx, props.portrait);
  let key = props.item?.slot || props.icon;
  if (key === 'weapon') {
    const variant = props.item?.name.match(/staff|focus|maul/i);
    if (variant) key = variant[0].toLowerCase();
  }
  paintIcon(ctx, GUILD_ICONS[key] || GUILD_ICONS.weapon, props.item ? rarityColor(props.item) : props.color);
}, { flush: 'post' });
</script>

<template>
  <canvas ref="surface" class="pixel-art" :class="{ portrait, landscape: story }"
    :width="story ? 160 : portrait ? 20 : 16" :height="story ? 56 : portrait ? 20 : 16" aria-hidden="true" />
</template>
