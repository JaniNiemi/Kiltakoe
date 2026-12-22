<script setup>
import PixelArt from './PixelArt.vue';
import { computed } from 'vue';

const props = defineProps({
  state: { type: Object, required: true },
  phase: { type: String, default: 'result' },
});

const emit = defineEmits(['continue', 'newRun']);
const reward = computed(() => props.state.lastReward || {});
const rewardDetails = computed(() => reward.value.details || reward.value);
const leaderDowned = computed(() => Boolean(reward.value.leaderDowned));
function numericChange(before, after) {
  if (!Number.isFinite(before) || !Number.isFinite(after) || before === after) return null;
  return { from: before, to: after };
}
const playerLevelChange = computed(() => numericChange(reward.value.playerLevelBefore, reward.value.playerLevel));
const partyCapChange = computed(() => numericChange(reward.value.partyCapBefore, reward.value.partyCap));
const characterLevelUps = computed(() => (reward.value.characterLevels || []).map((change) => ({
  ...change,
  name: props.state.party.find((actor) => actor.id === change.actorId)?.name || change.actorId,
})));
const isDefeat = computed(() => props.phase === 'defeat');
const isVictory = computed(() => props.phase === 'victory');
const title = computed(() => {
  if (isDefeat.value) return 'The oath is broken';
  if (isVictory.value) return 'Oath fulfilled';
  return 'Contract complete';
});
const subtitle = computed(() => {
  if (isDefeat.value) return 'Your party fell. A new run starts with a fresh guild.';
  if (isVictory.value) {
    if (leaderDowned.value) return 'Your companions won. The leader rises again as the guild’s tale ends.';
    return 'The final antagonist has fallen and the guild\'s story is complete. Begin a new run to shape a different legend.';
  }
  if (leaderDowned.value) return 'Companions completed the objective after the leader fell. The leader will revive on return to the guild.';
  return 'Return to restore the party and reset reroll costs.';
});
const continueLabel = computed(() => (
  props.phase === 'result' && leaderDowned.value
    ? 'Return to guild and revive leader'
    : 'Continue to guild'
));

function signed(value) {
  const numeric = Number(value) || 0;
  return `${numeric >= 0 ? '+' : ''}${numeric}`;
}
</script>

<template>
  <section class="result-shell pixel-panel" :class="phase" :aria-labelledby="`${phase}-title`">
    <PixelArt :icon="isDefeat ? 'boss' : isVictory ? 'roster' : 'merchant'" class="result-icon" />
    <h2 :id="`${phase}-title`">{{ title }}</h2>
    <p class="result-subtitle">{{ subtitle }}</p>

    <template v-if="phase === 'result'">
      <div class="reward-breakdown" aria-label="Quest rewards">
        <div class="reward-cell"><small>Gold</small><strong><PixelArt icon="gold" />+{{ reward.gold ?? 0 }}</strong></div>
        <div class="reward-cell"><small>Fame</small><strong><PixelArt icon="fame" />+{{ reward.fame ?? 0 }}</strong></div>
        <div class="reward-cell"><small>Guild XP</small><strong><PixelArt icon="quests" />+{{ reward.xp ?? reward.playerXp ?? 0 }}</strong></div>
      </div>
      <div class="result-details">
        Party XP +{{ reward.characterXp ?? 0 }}
        <details>
          <summary>Reward details</summary>
          Gold {{ rewardDetails.baseGold }} {{ signed(rewardDetails.goldVariance) }} · Fame {{ rewardDetails.baseFame }} {{ signed(rewardDetails.fameVariance) }}
        </details>
        <template v-if="playerLevelChange"> Guild level {{ playerLevelChange.from }} to {{ playerLevelChange.to }}!</template>
        <template v-if="partyCapChange"> Party cap {{ partyCapChange.from }} to {{ partyCapChange.to }}.</template>
        <div v-if="characterLevelUps.length">
          <span v-for="change in characterLevelUps" :key="change.actorId">{{ change.name }} Lv {{ change.from }} → {{ change.to }} </span>
        </div>
      </div>
      <div class="result-actions">
        <button class="pixel-button primary" type="button" @click="emit('continue', {})">{{ continueLabel }}</button>
      </div>
    </template>

    <template v-else>
      <div class="reward-breakdown" aria-label="Final run summary">
        <div class="reward-cell"><small>Guild level</small><strong>{{ state.playerLevel ?? 1 }}</strong></div>
        <div class="reward-cell"><small>Fame</small><strong>{{ state.fame ?? 0 }}</strong></div>
        <div class="reward-cell"><small>Contracts</small><strong>{{ state.questIndex ?? 0 }}</strong></div>
      </div>
      <p class="result-details">New runs reset all progress and resources.</p>
      <div class="result-actions">
        <button class="pixel-button primary" type="button" @click="emit('newRun', {})">Begin new run</button>
      </div>
    </template>
  </section>
</template>
