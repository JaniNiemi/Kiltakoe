<script setup>
import PixelArt from './PixelArt.vue';
import { computed, onMounted, ref } from 'vue';
import { paintValley } from '../render/title-scene.js';
import { WORLD, PERIL, getQuestline, perilConsequenceFor } from '../game/config.js';

const props = defineProps({
  state: { type: Object, required: true },
  phase: { type: String, default: 'result' },
});

const emit = defineEmits(['continue', 'newRun']);
const backdrop = ref(null);
onMounted(() => paintValley(backdrop.value.getContext('2d')));

const reward = computed(() => props.state.lastReward || {});
const rewardDetails = computed(() => reward.value.details || reward.value);
const leaderDowned = computed(() => Boolean(reward.value.leaderDowned));
const questline = computed(() => getQuestline(props.state));
const isDefeat = computed(() => props.phase === 'defeat');
const isVictory = computed(() => props.phase === 'victory');
const isKingdomFalls = computed(() => isDefeat.value && (
  props.state.defeatReason === 'kingdom-falls' || reward.value.ending === 'kingdom-falls'
));
const partySnapshot = computed(() => reward.value.partySnapshot || []);
const partySummary = computed(() => partySnapshot.value.map((member) => (
  `${member.name}${member.down ? ' (downed)' : ''}`
)).join(' · '));
const epilogue = computed(() => reward.value.epilogue || questline.value.epilogue);
const nextConsequence = computed(() => perilConsequenceFor(reward.value.perilAfter ?? props.state.peril ?? 0));
const contractKindLabel = computed(() => ({
  main: 'Main quest',
  side: 'Side contract',
  boss: 'Final boss',
}[reward.value.contractKind] || 'Contract'));
const title = computed(() => {
  if (isKingdomFalls.value) return 'The kingdom falls';
  if (isDefeat.value) return 'The oath is broken';
  if (isVictory.value) return `Hero · ${reward.value.heroTitle || questline.value.heroTitle}`;
  return reward.value.contractKind === 'main' ? 'Main quest complete' : reward.value.contractKind === 'side' ? 'Side contract complete' : 'Contract complete';
});
const subtitle = computed(() => {
  if (isKingdomFalls.value) return `${questline.value.antagonist} completed their plan after your side contract. The run is over.`;
  if (isDefeat.value) return 'Your party fell. A new run starts with a fresh party.';
  if (isVictory.value && leaderDowned.value) return 'Your companions won. You rise again to receive the title with them.';
  if (isVictory.value) return 'Your party defeated the final antagonist and fulfilled the chosen questline.';
  if (leaderDowned.value) return 'Companions completed the objective after the leader fell. The leader will revive on return to the guild.';
  if (reward.value.contractKind === 'side') return 'Full rewards earned. The selected villain gains 1 Peril.';
  if (reward.value.contractKind === 'main') return 'The chosen questline advances. Peril is unchanged.';
  return 'Return to restore the party and reset reroll costs.';
});
const resultIcon = computed(() => {
  if (isDefeat.value) return 'boss';
  if (isVictory.value) return 'roster';
  return reward.value.contractKind === 'main' ? 'quests' : 'merchant';
});
const continueLabel = computed(() => (
  props.phase === 'result' && leaderDowned.value
    ? 'Return to guild and revive leader'
    : 'Continue to guild'
));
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

function signed(value) {
  const numeric = Number(value) || 0;
  return `${numeric >= 0 ? '+' : ''}${numeric}`;
}
</script>

<template>
  <canvas ref="backdrop" :width="WORLD.WIDTH" :height="WORLD.HEIGHT" class="ending-landscape" aria-hidden="true" />
  <section class="result-shell pixel-panel" :class="[phase, { 'kingdom-falls': isKingdomFalls, hero: isVictory }]" :aria-labelledby="`${phase}-title`">
    <PixelArt :icon="resultIcon" class="result-icon" />
    <h2 :id="`${phase}-title`">{{ title }}</h2>
    <p class="result-subtitle">{{ subtitle }}</p>

    <template v-if="phase === 'result' || isKingdomFalls">
      <div class="reward-breakdown" aria-label="Quest rewards">
        <div class="reward-cell"><small>Gold</small><strong><PixelArt icon="gold" />+{{ reward.gold ?? 0 }}</strong></div>
        <div class="reward-cell"><small>Fame</small><strong><PixelArt icon="fame" />+{{ reward.fame ?? 0 }}</strong></div>
        <div class="reward-cell"><small>Party XP</small><strong><PixelArt icon="quests" />+{{ reward.xp ?? reward.playerXp ?? 0 }}</strong></div>
      </div>
      <div class="result-details">
        <div>{{ contractKindLabel }} · Main {{ reward.mainProgressAfter ?? state.mainProgress ?? 0 }} / {{ reward.requiredMain ?? questline.requiredQuests }}</div>
        <div v-if="reward.milestone">Milestone {{ reward.milestone.position }}: {{ reward.milestone.title }}</div>
        <div>Peril {{ reward.perilBefore ?? 0 }} → {{ reward.perilAfter ?? state.peril ?? 0 }} / {{ reward.perilMax ?? PERIL.MAX }}<template v-if="!isKingdomFalls"> · Next: {{ nextConsequence }}</template></div>
        <div>Each hero XP +{{ reward.characterXp ?? 0 }}</div>
        <details>
          <summary>Reward details</summary>
          Gold {{ rewardDetails.baseGold }} {{ signed(rewardDetails.goldVariance) }} · Fame {{ rewardDetails.baseFame }} {{ signed(rewardDetails.fameVariance) }}
        </details>
        <template v-if="playerLevelChange"> Party level {{ playerLevelChange.from }} to {{ playerLevelChange.to }}!</template>
        <template v-if="partyCapChange"> Party cap {{ partyCapChange.from }} to {{ partyCapChange.to }}.</template>
        <div v-if="characterLevelUps.length" class="level-gains">
          <span v-for="change in characterLevelUps" :key="change.actorId">{{ change.name }} Lv {{ change.from }} → {{ change.to }} </span>
        </div>
      </div>
    </template>

    <div v-if="phase === 'result'" class="result-actions">
      <button class="pixel-button primary" type="button" @click="emit('continue', {})">{{ continueLabel }}</button>
    </div>

    <template v-if="phase !== 'result'">
      <p v-if="isVictory" class="hero-epilogue">{{ epilogue }}</p>
      <p v-if="isVictory && partySummary" class="result-details">Company: {{ partySummary }}</p>
      <div v-if="!isKingdomFalls" class="reward-breakdown" :aria-label="isVictory ? 'Final boss rewards' : 'Final run summary'">
        <template v-if="isVictory">
          <div class="reward-cell"><small>Gold</small><strong><PixelArt icon="gold" />+{{ reward.gold ?? 0 }}</strong></div>
          <div class="reward-cell"><small>Fame</small><strong><PixelArt icon="fame" />+{{ reward.fame ?? 0 }}</strong></div>
          <div class="reward-cell"><small>Party XP</small><strong><PixelArt icon="quests" />+{{ reward.xp ?? reward.playerXp ?? 0 }}</strong></div>
        </template>
        <template v-else>
          <div class="reward-cell"><small>Party level</small><strong>{{ state.playerLevel ?? 1 }}</strong></div>
          <div class="reward-cell"><small>Fame</small><strong>{{ state.fame ?? 0 }}</strong></div>
          <div class="reward-cell"><small>Contracts</small><strong>{{ state.questIndex ?? 0 }}</strong></div>
        </template>
      </div>
      <p v-if="!isKingdomFalls" class="result-details"><template v-if="isVictory">Party level {{ state.playerLevel ?? 1 }} · Contracts {{ state.questIndex ?? 0 }} · Each hero XP +{{ reward.characterXp ?? 0 }}<br></template>Main {{ state.mainProgress ?? 0 }} / {{ questline.requiredQuests }} · Peril {{ state.peril ?? 0 }} / {{ PERIL.MAX }}<br>New runs reset all progress and resources.</p>
      <p v-else class="result-details">Main {{ state.mainProgress ?? 0 }} / {{ questline.requiredQuests }} · Peril {{ state.peril ?? 0 }} / {{ PERIL.MAX }} · New runs reset all progress and resources.</p>
      <div class="result-actions">
        <button class="pixel-button primary" type="button" @click="emit('newRun', {})">Choose questline</button>
      </div>
    </template>
  </section>
</template>
