<script setup>
import PartyRoom from './PartyRoom.vue';
import PixelArt from './PixelArt.vue';
import { computed } from 'vue';
import {
  PLAYER_LEVEL_THRESHOLDS,
  RUN,
  STORY_DEFS,
  fameTierFor,
  partyCapForLevel,
} from '../game/config.js';

const props = defineProps({
  roomVisible: Boolean,
  tavern: Boolean,
  state: { type: Object, required: true },
});

defineEmits(['toggleRoom']);
const playerLevel = computed(() => props.state.playerLevel || 1);
const playerXp = computed(() => props.state.playerXp || 0);
const partyCap = computed(() => props.state.partyCap || partyCapForLevel(playerLevel.value));
const partyCount = computed(() => props.state.party?.length || 0);
const inventoryCount = computed(() => props.state.inventory?.length || 0);
const storyLabel = computed(() => {
  if (props.state.story && STORY_DEFS[props.state.story]) return STORY_DEFS[props.state.story].name;
  const weights = props.state.storyWeights || {};
  const leading = Object.entries(weights).sort((a, b) => b[1] - a[1])[0];
  return leading && leading[1] > 0 ? `${STORY_DEFS[leading[0]]?.name || leading[0]} - forming` : 'Story unwritten';
});
const xpFloor = computed(() => PLAYER_LEVEL_THRESHOLDS[playerLevel.value - 1] || 0);
const xpCeiling = computed(() => PLAYER_LEVEL_THRESHOLDS[playerLevel.value] ?? xpFloor.value);
const xpPercent = computed(() => {
  if (xpCeiling.value === xpFloor.value) return 100;
  return Math.max(0, Math.min(100, ((playerXp.value - xpFloor.value) / (xpCeiling.value - xpFloor.value)) * 100));
});
const questIndex = computed(() => Math.max(0, Number(props.state.questIndex) || 0));
const totalQuests = computed(() => Math.max(0, Number(props.state.questsBeforeBoss) || 0));
const questNumber = computed(() => Math.min(questIndex.value + 1, totalQuests.value));
const isFinalBoss = computed(() => totalQuests.value > 0 && questIndex.value >= totalQuests.value);
</script>

<template>
  <header class="guild-header">
    <button v-if="state.phase === 'guild'" type="button" class="room-toggle"
      :aria-pressed="roomVisible" aria-label="Party room"
      :title="tavern ? 'Hide tavern' : roomVisible ? 'Hide party room' : 'Show party room'" @click="$emit('toggleRoom')">
      <PixelArt v-if="tavern" icon="weapon" color="#ffca70" class="brand-sigil" />
      <PartyRoom v-else-if="roomVisible" :party="state.party" :tier="fameTierFor(state.fame)" />
      <span v-else class="brand-block">
        <PixelArt icon="roster" color="#a63748" class="brand-sigil" />
        <span>Show room</span>
      </span>
    </button>
    <div class="brand-block" :class="{ 'room-brand': state.phase === 'guild' }">
      <PixelArt icon="roster" color="#a63748" class="brand-sigil" />
      <div>
        <h1>Kiltakoe</h1>
        <p class="eyebrow">The Ember Oath</p>
      </div>
    </div>

    <div class="header-resources" aria-label="Party resources">
      <div class="resource gold-resource">
        <PixelArt icon="gold" />
        <span><small>Gold</small><strong>{{ state.gold ?? 0 }}</strong></span>
      </div>
      <div class="resource fame-resource">
        <PixelArt icon="fame" />
        <span><small>Fame · Tier {{ fameTierFor(state.fame || 0) }}</small><strong>{{ state.fame ?? 0 }}</strong></span>
      </div>
      <div class="resource">
        <PixelArt icon="roster" />
        <span><small>Party</small><strong>{{ partyCount }} / {{ partyCap }}</strong></span>
      </div>
      <div class="resource">
        <PixelArt icon="merchant" />
        <span><small>Bag</small><strong>{{ inventoryCount }} / {{ RUN.INVENTORY_LIMIT }}</strong></span>
      </div>
    </div>

    <div class="header-progress">
      <div class="level-line">
        <span>Party level <strong>{{ playerLevel }}</strong></span>
        <span>{{ playerXp }} XP <template v-if="xpCeiling > xpFloor">/ {{ xpCeiling }}</template></span>
      </div>
      <div class="pixel-meter xp-meter" role="progressbar" aria-label="Party experience" :aria-valuenow="playerXp" aria-valuemin="0" :aria-valuemax="xpCeiling">
        <span :style="{ width: `${xpPercent}%` }" />
      </div>
      <div class="story-line">
        <span>{{ storyLabel }}</span>
        <span class="quest-count">{{ isFinalBoss ? 'Final boss' : `Quest ${questNumber} / ${totalQuests}` }}</span>
      </div>
    </div>
  </header>
</template>
