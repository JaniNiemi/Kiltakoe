<script setup>
import { CLASS_DEFS, RUN, dojoCost } from '../game/config.js';

const props = defineProps({
  party: { type: Array, default: () => [] },
  gold: { type: Number, default: 0 },
});

const emit = defineEmits(['train']);

function className(actor) {
  if (actor.classId === 'leader') return 'Leader';
  return CLASS_DEFS[actor.classId]?.name || actor.classId;
}

function costFor(actor) {
  return dojoCost(actor.level);
}

function atCap(actor) {
  return actor.level >= RUN.MAX_CHARACTER_LEVEL;
}

function trainingReason(actor) {
  if (atCap(actor)) return 'Maximum character level reached.';
  const cost = costFor(actor);
  if (props.gold < cost) return `Need ${cost - props.gold} more gold.`;
  return `Ready to train for ${cost} gold.`;
}
</script>

<template>
  <section class="hub-section pixel-panel" aria-labelledby="dojo-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">The Ember Dojo</p>
        <h2 id="dojo-title">Train the company</h2>
        <p>Spend gold for one direct character level. Training uses gold only and cannot raise a character above level {{ RUN.MAX_CHARACTER_LEVEL }}.</p>
      </div>
      <span class="tag gold">Available {{ gold }} gold</span>
    </div>

    <div class="dojo-banner">
      <span class="dojo-emblem" aria-hidden="true">D</span>
      <div>
        <h3>Direct instruction | level cap {{ RUN.MAX_CHARACTER_LEVEL }}</h3>
        <p>Training costs {{ RUN.DOJO_COST_MULTIPLIER }} gold times the companion's current level. Automatic skills unlock at character levels 1 and 3.</p>
      </div>
    </div>

    <div v-if="party.length" class="dojo-list">
      <article v-for="actor in party" :key="actor.id" class="dojo-card">
        <div>
          <h3>{{ actor.name }} <span class="muted">| {{ className(actor) }}</span></h3>
          <p>Current level {{ actor.level }} / {{ RUN.MAX_CHARACTER_LEVEL }}<template v-if="actor.xp !== undefined"> | {{ actor.xp }} character XP</template></p>
          <div class="level-pips" :aria-label="`Character level ${actor.level} of ${RUN.MAX_CHARACTER_LEVEL}`">
            <span v-for="level in RUN.MAX_CHARACTER_LEVEL" :key="level" :class="{ filled: level <= actor.level }" />
          </div>
        </div>
        <div class="dojo-cost">
          <small>{{ atCap(actor) ? 'Level cap' : 'Training cost' }}</small>
          {{ atCap(actor) ? 'MAX' : `${costFor(actor)} gold` }}
          <small :id="`dojo-reason-${actor.id}`" class="dojo-reason">{{ trainingReason(actor) }}</small>
        </div>
        <button
          class="pixel-button primary"
          type="button"
          :title="trainingReason(actor)"
          :aria-describedby="`dojo-reason-${actor.id}`"
          :disabled="atCap(actor) || gold < costFor(actor)"
          @click="emit('train', { actorId: actor.id })"
        >
          {{ atCap(actor) ? 'Cap reached' : `Train to ${actor.level + 1}` }}
        </button>
      </article>
    </div>
    <div v-else class="empty-state">No adventurers are available for training.</div>
  </section>
</template>
