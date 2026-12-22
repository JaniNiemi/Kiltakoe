<script setup>
import PixelArt from './PixelArt.vue';
import { computed } from 'vue';
import { DIFFICULTY_NAMES, QUEST_TYPE_DEFS, STORY_DEFS } from '../game/config.js';

const props = defineProps({
  quests: { type: Array, default: () => [] },
  selectedQuestId: { type: String, default: '' },
  rerollPrice: { type: Number, default: 10 },
  gold: { type: Number, default: 0 },
  questIndex: { type: Number, default: 0 },
  totalQuests: { type: Number, default: 0 },
});

const emit = defineEmits(['selectQuest', 'rerollBoard']);
const finalBossPending = computed(() => (
  props.quests.some((quest) => quest.finalBoss)
  || (props.totalQuests > 0 && props.questIndex >= props.totalQuests)
));

function selectQuest(quest) {
  emit('selectQuest', { questId: quest.id });
}

function objectiveFor(quest) {
  const definition = QUEST_TYPE_DEFS[quest.type];
  if (quest.finalBoss) return 'Defeat ' + STORY_DEFS[quest.story].antagonist;
  if (quest.type === 'survive') return 'Survive ' + (quest.duration ?? definition.duration) + ' seconds';
  const count = quest.target ?? definition.target;
  return quest.type === 'collect' ? 'Recover ' + count + ' relics' : 'Defeat ' + count + ' enemies';
}
</script>

<template>
  <section class="hub-section pixel-panel quest-board" :class="{ trio: quests.length === 3 }" aria-labelledby="quest-board-title">
    <div class="section-heading">
      <div>
        <h2 id="quest-board-title">Quest board</h2>
        <p>Choose a contract, then press Start Quest.</p>
      </div>
      <div class="section-actions">
        <button
          class="pixel-button"
          type="button"
          :disabled="gold < rerollPrice || finalBossPending"
          :title="finalBossPending ? 'The final boss contract cannot be rerolled.' : gold < rerollPrice ? `Need ${rerollPrice - gold} more gold.` : `Reroll board for ${rerollPrice} gold.`"
          @click="emit('rerollBoard', {})"
        >
          {{ finalBossPending ? 'Final boss locked' : 'Reroll board' }}
          <span v-if="!finalBossPending" class="reroll-price">{{ gold < rerollPrice ? `Need ${rerollPrice - gold} more gold` : `${rerollPrice} gold` }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="quests.length"
      class="quest-grid"
      :class="{ solo: quests.length === 1 }"
      :style="{ '--quest-count': quests.length }"
    >
      <article
        v-for="quest in quests"
        :key="quest.id"
        class="quest-card"
        :class="{ selected: selectedQuestId === quest.id }"
      >
        <PixelArt :story="quest.story" :objective="quest.type" />
        <div class="quest-card-header">
          <span>{{ quest.finalBoss ? 'Final boss' : STORY_DEFS[quest.story]?.name }}</span>
          <span class="tier" :class="'tier-' + quest.difficulty">
            <i v-for="pip in 3" :key="pip" :class="{ lit: pip <= quest.difficulty }" aria-hidden="true" />
            {{ DIFFICULTY_NAMES[quest.difficulty] }}
          </span>
        </div>
        <h3><PixelArt :icon="quest.type === 'clear' ? 'weapon' : quest.type" />{{ objectiveFor(quest) }}</h3>
        <div class="reward-range">
          <strong><PixelArt icon="gold" />{{ quest.reward.gold }} gold</strong>
          <strong><PixelArt icon="fame" />{{ quest.reward.fame }} fame</strong>
        </div>
        <button
          class="pixel-button small quest-select-button"
          :class="{ primary: selectedQuestId === quest.id }"
          type="button"
          :aria-pressed="selectedQuestId === quest.id"
          @click="selectQuest(quest)"
        >
          {{ selectedQuestId === quest.id ? 'Selected' : 'Select Quest' }}
        </button>
      </article>
    </div>
    <div v-else class="empty-state">
      {{ finalBossPending ? 'The final antagonist awaits.' : 'The board is empty. Reroll for fresh contracts.' }}
    </div>

    <div class="board-footer">
      <div class="quest-path" aria-label="Contract progress">
        <i v-for="n in totalQuests" :key="n" :class="{ done: n <= questIndex, current: n === questIndex + 1 }" />
        <PixelArt icon="boss" /> Final boss
      </div>
      <span>Board and shop share the rising reroll cost.</span>
    </div>
  </section>
</template>
