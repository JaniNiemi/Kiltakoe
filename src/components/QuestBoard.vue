<script setup>
import { computed } from 'vue';
import { DIFFICULTY_NAMES, QUEST_TYPE_DEFS, STORY_DEFS } from '../game/config.js';

const props = defineProps({
  quests: { type: Array, default: () => [] },
  selectedQuestId: { type: String, default: '' },
  rerollPrice: { type: Number, default: 10 },
  gold: { type: Number, default: 0 },
  questIndex: { type: Number, default: 0 },
  totalQuests: { type: Number, default: 0 },
  storyLabel: { type: String, default: 'Story unwritten' },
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
  if (quest.objective) return quest.objective;
  if (quest.type === 'survive') return `${definition?.description || 'Survive'} ${quest.duration || definition?.duration || 25} seconds.`;
  if (quest.target || definition?.target) return `${definition?.description || 'Complete the objective'} Target: ${quest.target || definition?.target}.`;
  return definition?.description || quest.description || 'Complete the guild contract.';
}
</script>

<template>
  <section class="hub-section pixel-panel quest-board" aria-labelledby="quest-board-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Guild contract board</p>
        <h2 id="quest-board-title">Choose the next chapter</h2>
        <p>Select one contract, then use the framed Start Quest button in the center of the navigation bar.</p>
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
          <span v-if="!finalBossPending" class="reroll-price">{{ gold < rerollPrice ? `Need ${rerollPrice - gold} more gold` : `Cost: ${rerollPrice} gold` }}</span>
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
        <div class="quest-card-header">
          <span class="tag gold">{{ QUEST_TYPE_DEFS[quest.type]?.name || quest.type }}</span>
          <span class="tag" :class="{ danger: quest.difficulty === 3 }">
            {{ DIFFICULTY_NAMES[quest.difficulty] || `Tier ${quest.difficulty}` }}
          </span>
        </div>
        <h3>{{ quest.title || quest.name || 'Guild contract' }}</h3>
        <div class="card-title-line">
          <span class="tag" :class="quest.finalBoss ? 'danger' : 'magic'">
            {{ STORY_DEFS[quest.story]?.name || quest.story || 'Unwritten' }}
          </span>
          <span v-if="quest.finalBoss" class="tag danger">Final boss</span>
          <span v-else-if="selectedQuestId === quest.id" class="tag gold">Selected</span>
        </div>
        <p class="quest-objective">{{ quest.description || objectiveFor(quest) }}</p>
        <dl class="quest-details">
          <div>
            <dt>Difficulty</dt>
            <dd>{{ quest.difficulty }} / 3</dd>
          </div>
          <div>
            <dt>Objective</dt>
            <dd>{{ QUEST_TYPE_DEFS[quest.type]?.name || quest.type }}</dd>
          </div>
        </dl>
        <div class="reward-range">
          <span>Reward</span>
          <strong>Gold {{ quest.reward?.gold ?? '?' }}</strong>
          <strong>Fame {{ quest.reward?.fame ?? '?' }}</strong>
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
      <span>{{ totalQuests > 0 && questIndex >= totalQuests ? 'Final boss' : `Contract ${questIndex + 1} of ${totalQuests}` }} | {{ storyLabel }}</span>
      <span>Board and shop rerolls share one escalating hub price.</span>
    </div>
  </section>
</template>
