<script setup>
import { computed, reactive, ref } from 'vue';
import { act, createRun } from './game/engine.js';
import { makeSeed } from './game/rng.js';
import {
  STORY_DEFS,
  partyCapForLevel,
  playerLevelForXp,
  rerollCost,
} from './game/config.js';
import GuildHeader from './components/GuildHeader.vue';
import QuestBoard from './components/QuestBoard.vue';
import RosterPanel from './components/RosterPanel.vue';
import MerchantPanel from './components/MerchantPanel.vue';
import DojoPanel from './components/DojoPanel.vue';
import ActionScreen from './components/ActionScreen.vue';
import RunResult from './components/RunResult.vue';
import DebugMenu from './components/DebugMenu.vue';

const debugEnabled = import.meta.env.DEV;
const state = reactive(createRun({ seed: makeSeed() }));
const activeTab = ref('quests');
const noticeTone = ref('');

const tabs = Object.freeze([
  { id: 'quests', label: 'Quests' },
  { id: 'roster', label: 'Roster' },
  { id: 'merchant', label: 'Merchant' },
  { id: 'dojo', label: 'Dojo' },
]);
const leftTabs = tabs.slice(0, 2);
const rightTabs = tabs.slice(2);

const playerLevel = computed(() => state.playerLevel || playerLevelForXp(state.playerXp || 0));
const partyCap = computed(() => state.partyCap || partyCapForLevel(playerLevel.value));
const currentRerollCost = computed(() => rerollCost(state.rerolls || 0));
const selectedQuest = computed(() => (
  (state.questBoard || []).find((quest) => quest.id === state.selectedQuestId) || null
));
const statusMessage = computed(() => state.message || 'Welcome to Kiltakoe. Choose a contract, prepare your company, and swear the Ember Oath.');
const statusTone = computed(() => {
  if (state.phase === 'defeat') return 'error';
  if (state.phase === 'result' || state.phase === 'victory') return 'success';
  return noticeTone.value;
});
const storyLabel = computed(() => {
  if (state.story && STORY_DEFS[state.story]) return STORY_DEFS[state.story].name;
  const weights = state.storyWeights || {};
  const leading = Object.entries(weights).sort((a, b) => b[1] - a[1])[0];
  return leading && leading[1] > 0 ? `${STORY_DEFS[leading[0]]?.name || leading[0]} - forming` : 'Story unwritten';
});

function dispatch(action, payload = {}) {
  const result = act(state, action, payload);
  noticeTone.value = result.ok ? 'success' : 'error';
  if (result.ok && (action === 'continue' || action === 'newRun')) activeTab.value = 'quests';
  return result;
}

function startSelectedQuest() {
  if (!selectedQuest.value) return;
  dispatch('startQuest', { questId: selectedQuest.value.id });
}
</script>

<template>
  <main class="game-shell" :class="`phase-${state.phase}`">
    <GuildHeader v-if="state.phase === 'guild' || state.phase === 'action'" :state="state" />

    <div
      v-if="statusMessage && state.phase !== 'action'"
      class="status-notice"
      :class="statusTone"
      role="status"
      aria-live="polite"
    >
      <span class="notice-icon" aria-hidden="true" />
      <span>{{ statusMessage }}</span>
    </div>

    <template v-if="state.phase === 'guild'">
      <nav class="hub-tabs" aria-label="Guild hub">
        <div class="hub-tab-group hub-tab-group-left" role="tablist" aria-label="Quest and party sections">
          <button
            v-for="tab in leftTabs"
            :id="`${tab.id}-tab`"
            :key="tab.id"
            class="hub-tab"
            :class="{ active: activeTab === tab.id }"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            :aria-controls="`${tab.id}-panel`"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="start-quest-frame" :class="{ ready: selectedQuest }">
          <button
            id="start-quest-button"
            class="start-quest-button"
            type="button"
            :disabled="!selectedQuest"
            aria-describedby="start-quest-status"
            @click="startSelectedQuest"
          >
            Start Quest
          </button>
          <span
            id="start-quest-status"
            class="start-quest-status"
            :class="{ warning: !selectedQuest }"
            role="status"
          >
            {{ selectedQuest ? 'Quest selected - ready.' : 'No quest selected.' }}
          </span>
        </div>

        <div class="hub-tab-group hub-tab-group-right" role="tablist" aria-label="Guild services">
          <button
            v-for="tab in rightTabs"
            :id="`${tab.id}-tab`"
            :key="tab.id"
            class="hub-tab"
            :class="{ active: activeTab === tab.id }"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            :aria-controls="`${tab.id}-panel`"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
      </nav>

      <div class="hub-content">
        <div
          v-show="activeTab === 'quests'"
          id="quests-panel"
          class="hub-panel"
          role="tabpanel"
          aria-labelledby="quests-tab"
        >
          <QuestBoard
            :quests="state.questBoard || []"
            :selected-quest-id="state.selectedQuestId || ''"
            :reroll-price="currentRerollCost"
            :gold="state.gold"
            :quest-index="state.questIndex || 0"
            :total-quests="state.questsBeforeBoss"
            :story-label="storyLabel"
            @select-quest="dispatch('selectQuest', $event)"
            @reroll-board="dispatch('rerollBoard', $event)"
          />
        </div>

        <div
          v-show="activeTab === 'roster'"
          id="roster-panel"
          class="hub-panel"
          role="tabpanel"
          aria-labelledby="roster-tab"
        >
          <RosterPanel
            :party="state.party || []"
            :hire-offers="state.hireOffers || []"
            :inventory="state.inventory || []"
            :gold="state.gold"
            :party-cap="partyCap"
            :player-level="playerLevel"
            @hire="dispatch('hire', $event)"
            @dismiss="dispatch('dismiss', $event)"
            @equip="dispatch('equip', $event)"
            @unequip="dispatch('unequip', $event)"
          />
        </div>

        <div
          v-show="activeTab === 'merchant'"
          id="merchant-panel"
          class="hub-panel"
          role="tabpanel"
          aria-labelledby="merchant-tab"
        >
          <MerchantPanel
            :offers="state.shop || []"
            :inventory="state.inventory || []"
            :party="state.party || []"
            :gold="state.gold"
            :player-level="playerLevel"
            :reroll-price="currentRerollCost"
            @buy="dispatch('buy', $event)"
            @sell="dispatch('sell', $event)"
            @reroll-shop="dispatch('rerollShop', $event)"
          />
        </div>

        <div
          v-show="activeTab === 'dojo'"
          id="dojo-panel"
          class="hub-panel"
          role="tabpanel"
          aria-labelledby="dojo-tab"
        >
          <DojoPanel
            :party="state.party || []"
            :gold="state.gold"
            @train="dispatch('train', $event)"
          />
        </div>
      </div>
    </template>

    <ActionScreen v-else-if="state.phase === 'action'" :state="state" />
    <RunResult
      v-else-if="['result', 'defeat', 'victory'].includes(state.phase)"
      :state="state"
      :phase="state.phase"
      @continue="dispatch('continue', $event)"
      @new-run="dispatch('newRun', $event)"
    />
    <section v-else class="result-shell pixel-panel">
      <h2>Guild phase unavailable</h2>
      <p class="result-subtitle">The run is in an unrecognized phase. Start a new run to continue.</p>
      <button class="pixel-button primary" type="button" @click="dispatch('newRun', {})">Begin new run</button>
    </section>

    <DebugMenu
      v-if="debugEnabled"
      :state="state"
      @action="dispatch('debug', $event)"
    />
  </main>
</template>
