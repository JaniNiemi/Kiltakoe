<script setup>
import PixelArt from './PixelArt.vue';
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
        <h2 id="dojo-title">Ember Dojo</h2>
        <p>Train one level at a time · Maximum level {{ RUN.MAX_CHARACTER_LEVEL }}</p>
      </div>
      <span class="muted">Cost per level · {{ RUN.DOJO_COST_MULTIPLIER }} gold × current level</span>
    </div>

    <div v-if="party.length" class="dojo-list">
      <article v-for="actor in party" :key="actor.id" class="dojo-card" :style="{ '--class-color': CLASS_DEFS[actor.classId].color }">
        <PixelArt :portrait="actor.classId" />
        <div>
          <h3>{{ actor.name }}</h3>
          <p>{{ className(actor) }} · Lv {{ actor.level }} · {{ actor.xp }} XP</p>
          <div class="level-pips" :aria-label="`Character level ${actor.level} of ${RUN.MAX_CHARACTER_LEVEL}`">
            <span v-for="level in RUN.MAX_CHARACTER_LEVEL" :key="level" :class="{ filled: level <= actor.level }" />
          </div>
        </div>
        <div class="dojo-skills">
          <span
            v-for="skill in CLASS_DEFS[actor.classId].skills"
            :key="skill.id"
            :title="skill.description"
            :class="{ unlocked: actor.level >= skill.unlockLevel, capstone: skill.unlockLevel === RUN.MAX_CHARACTER_LEVEL }"
          >
            {{ actor.level >= skill.unlockLevel ? '✓' : 'Lv ' + skill.unlockLevel }} {{ skill.name }}
          </span>
        </div>
        <div class="dojo-cost">
          <strong v-if="!atCap(actor)"><PixelArt icon="gold" />{{ costFor(actor) }} gold</strong>
          <small :id="`dojo-reason-${actor.id}`" class="dojo-reason">{{ gold < costFor(actor) && !atCap(actor) ? trainingReason(actor) : '' }}</small>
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
