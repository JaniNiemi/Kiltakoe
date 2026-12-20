<script setup>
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
  if (isDefeat.value) return 'The whole party has fallen. The run and its resources are lost. Begin a new run.';
  if (isVictory.value) {
    if (leaderDowned.value) return 'Companions won after the leader fell. The leader revives in the victory epilogue. Run complete; begin a new run.';
    return 'The final antagonist has fallen and the guild\'s story is complete. Begin a new run to shape a different legend.';
  }
  if (leaderDowned.value) return 'Companions completed the objective after the leader fell. The leader will revive on return to the guild.';
  return 'The party returns to the guild. Companions recover, hub rerolls reset, and your rewards are ready to invest.';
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
    <div class="result-emblem" aria-hidden="true"><span>{{ isDefeat ? 'X' : isVictory ? 'V' : 'R' }}</span></div>
    <p class="eyebrow">Kiltakoe | The Ember Oath</p>
    <h2 :id="`${phase}-title`">{{ title }}</h2>
    <p class="result-subtitle">{{ subtitle }}</p>

    <template v-if="phase === 'result'">
      <div class="reward-breakdown" aria-label="Quest rewards">
        <div class="reward-cell"><small>Gold earned</small><strong>{{ reward.gold ?? 0 }} gold</strong></div>
        <div class="reward-cell"><small>Fame earned</small><strong>{{ reward.fame ?? 0 }} fame</strong></div>
        <div class="reward-cell"><small>Guild XP</small><strong>{{ reward.xp ?? reward.playerXp ?? 0 }}</strong></div>
      </div>
      <div class="result-details">
        Gold: {{ rewardDetails.baseGold ?? 0 }} base {{ signed(rewardDetails.goldVariance) }} variation; total <strong>{{ reward.gold ?? 0 }}</strong><br>
        Fame: {{ rewardDetails.baseFame ?? 0 }} base {{ signed(rewardDetails.fameVariance) }} variation; total <strong>{{ reward.fame ?? 0 }}</strong><br>
        Party character XP award: {{ reward.characterXp ?? 0 }}.
        <template v-if="playerLevelChange"> Guild level {{ playerLevelChange.from }} to {{ playerLevelChange.to }}!</template>
        <template v-if="partyCapChange"> Party cap {{ partyCapChange.from }} to {{ partyCapChange.to }}.</template>
        <div v-if="characterLevelUps.length">
          Character levels: <span v-for="change in characterLevelUps" :key="change.actorId">{{ change.name }} {{ change.from }} to {{ change.to }}; </span>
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
      <p class="result-details">No persistent cross-run unlocks are applied. A new run starts with fresh resources, generated offers, and a new story.</p>
      <div class="result-actions">
        <button class="pixel-button primary" type="button" @click="emit('newRun', {})">Begin new run</button>
      </div>
    </template>
  </section>
</template>
