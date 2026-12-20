<script setup>
import { computed } from 'vue';
import {
  PLAYER_LEVEL_THRESHOLDS,
  RUN,
  STORY_DEFS,
  fameTierFor,
  partyCapForLevel,
} from '../game/config.js';

const props = defineProps({
  state: { type: Object, required: true },
});

const playerLevel = computed(() => props.state.playerLevel || 1);
const playerXp = computed(() => props.state.playerXp || 0);
const partyCap = computed(() => props.state.partyCap || partyCapForLevel(playerLevel.value));
const partyCount = computed(() => props.state.party?.length || 0);
const inventoryCount = computed(() => props.state.inventory?.length || 0);
const storyLabel = computed(() => {
  if (props.state.story && STORY_DEFS[props.state.story]) return STORY_DEFS[props.state.story].name;
  const weights = props.state.storyWeights || {};
  const leading = Object.entries(weights).sort((a, b) => b[1] - a[1])[0];
  return leading && leading[1] > 0 ? `${STORY_DEFS[leading[0]]?.name || leading[0]} - forming` : 'The oath awaits its first chapter';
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
    <div class="brand-block">
      <div class="brand-sigil" aria-hidden="true"><span>K</span></div>
      <div>
        <p class="eyebrow">The Ember Oath</p>
        <h1>Kiltakoe <span>Guild</span></h1>
      </div>
    </div>

    <div class="header-resources" aria-label="Guild resources">
      <div class="resource gold-resource">
        <span class="resource-icon gold-icon" aria-hidden="true" />
        <span><small>Gold</small><strong>{{ state.gold ?? 0 }}</strong></span>
      </div>
      <div class="resource fame-resource">
        <span class="resource-icon fame-icon" aria-hidden="true" />
        <span><small>Fame - Tier {{ fameTierFor(state.fame || 0) }}</small><strong>{{ state.fame ?? 0 }}</strong></span>
      </div>
      <div class="resource">
        <span class="resource-icon party-icon" aria-hidden="true" />
        <span><small>Party</small><strong>{{ partyCount }} / {{ partyCap }}</strong></span>
      </div>
      <div class="resource">
        <span class="resource-icon inventory-icon" aria-hidden="true" />
        <span><small>Inventory</small><strong>{{ inventoryCount }} / {{ RUN.INVENTORY_LIMIT }}</strong></span>
      </div>
    </div>

    <div class="header-progress">
      <div class="level-line">
        <span>Guild level <strong>{{ playerLevel }}</strong></span>
        <span>{{ playerXp }} XP <template v-if="xpCeiling > xpFloor">/ {{ xpCeiling }}</template></span>
      </div>
      <div class="pixel-meter xp-meter" role="progressbar" aria-label="Guild experience" :aria-valuenow="playerXp" aria-valuemin="0" :aria-valuemax="xpCeiling">
        <span :style="{ width: `${xpPercent}%` }" />
      </div>
      <div class="story-line">
        <span class="story-rune" aria-hidden="true" />
        <span>{{ storyLabel }}</span>
        <span class="quest-count">{{ isFinalBoss ? 'Final boss' : `Quest ${questNumber} / ${totalQuests}` }}</span>
      </div>
    </div>
  </header>
</template>
