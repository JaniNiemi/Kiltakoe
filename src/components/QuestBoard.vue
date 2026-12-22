<script setup>
import PixelArt from './PixelArt.vue';
import { computed } from 'vue';
import {
  DIFFICULTY_NAMES,
  PERIL,
  QUEST_TYPE_DEFS,
  STORY_DEFS,
  activePerilModifierNames,
  isMainQuest,
  perilConsequenceFor,
} from '../game/config.js';

const props = defineProps({
  quests: { type: Array, default: () => [] },
  selectedQuestId: { type: String, default: '' },
  rerollPrice: { type: Number, default: 10 },
  gold: { type: Number, default: 0 },
  mainStory: { type: String, default: '' },
  mainProgress: { type: Number, default: 0 },
  requiredMain: { type: Number, default: 10 },
  peril: { type: Number, default: 0 },
});

const emit = defineEmits(['selectQuest', 'rerollBoard']);
const finalBossPending = computed(() => (
  props.quests.some((quest) => quest.finalBoss)
  || (props.requiredMain > 0 && props.mainProgress >= props.requiredMain)
));
const questState = computed(() => ({ story: props.mainStory }));
const nextConsequence = computed(() => perilConsequenceFor(props.peril));
const activeModifiers = computed(() => activePerilModifierNames(props.peril));
const milestonePositions = new Set([3, 6, 9, 10]);

function selectQuest(quest) {
  emit('selectQuest', { questId: quest.id });
}

function mainContract(quest) {
  return !quest.finalBoss && isMainQuest(questState.value, quest);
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
        <p>Choose a main quest or a full-reward side contract, then press Start Quest.</p>
      </div>
      <div class="section-actions">
        <button
          class="pixel-button"
          type="button"
          :disabled="gold < rerollPrice || finalBossPending"
          :title="finalBossPending ? 'The final boss contract cannot be rerolled.' : gold < rerollPrice ? `Need ${rerollPrice - gold} more gold.` : `Reroll board for ${rerollPrice} gold. A main offer is always included.`"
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
        :class="{ selected: selectedQuestId === quest.id, 'main-contract': mainContract(quest), 'side-contract': !quest.finalBoss && !mainContract(quest) }"
        :title="quest.description"
      >
        <PixelArt :story="quest.story" :objective="quest.type" />
        <div class="quest-card-header">
          <span v-if="quest.finalBoss">Final boss</span>
          <span v-else>{{ mainContract(quest) ? 'Main quest' : 'Side contract' }} · {{ STORY_DEFS[quest.story]?.name }}</span>
          <span class="tier" :class="'tier-' + quest.difficulty">
            <i v-for="pip in 3" :key="pip" :class="{ lit: pip <= quest.difficulty }" aria-hidden="true" />
            {{ DIFFICULTY_NAMES[quest.difficulty] }}
          </span>
        </div>
        <h3><PixelArt :icon="quest.type === 'clear' ? 'weapon' : quest.type" />{{ objectiveFor(quest) }}</h3>
        <p v-if="quest.milestone" class="quest-milestone">
          Milestone {{ quest.milestone.position }}: {{ quest.milestone.title }}
        </p>
        <p v-if="!quest.finalBoss && !mainContract(quest)" class="peril-warning">
          +1 Peril · Next: {{ nextConsequence }}
        </p>
        <p v-if="quest.finalBoss && activeModifiers.length" class="peril-warning">
          Active Peril modifiers: {{ activeModifiers.join(', ') }}
        </p>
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
      <div class="quest-path" aria-label="Main quest progress">
        <i
          v-for="n in requiredMain"
          :key="n"
          :class="{ done: n <= mainProgress, current: n === mainProgress + 1, milestone: milestonePositions.has(n) }"
        />
        <PixelArt icon="boss" /> Final boss
      </div>
      <span>{{ mainProgress }} / {{ requiredMain }} main · Peril {{ peril }} / {{ PERIL.MAX }} · Next: {{ nextConsequence }}</span>
    </div>
  </section>
</template>
