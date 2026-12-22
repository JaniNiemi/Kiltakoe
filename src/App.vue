<script setup>
import PixelArt from './components/PixelArt.vue';
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { act } from './game/engine.js';
import PartyRoom from './components/PartyRoom.vue';
import MainMenu from './components/MainMenu.vue';
import {
  fameTierFor,
  partyCapForLevel,
  playerLevelForXp,
  rerollCost,
  mainQuestsRequired,
} from './game/config.js';
import GuildHeader from './components/GuildHeader.vue';
import QuestBoard from './components/QuestBoard.vue';
import RosterPanel from './components/RosterPanel.vue';
import MerchantPanel from './components/MerchantPanel.vue';
import DojoPanel from './components/DojoPanel.vue';
import ActionScreen from './components/ActionScreen.vue';
import RunResult from './components/RunResult.vue';
import DebugMenu from './components/DebugMenu.vue';
import AudioControls from './components/AudioControls.vue';
import { LUTE_THEME } from './audio/audio-config.js';
import { gameAudio } from './audio/game-audio.js';
import { createAudioSnapshot, deriveAudioEvents } from './audio/audio-events.js';

if (new URLSearchParams(location.search).get('music') === 'lute') gameAudio.guildTrack = LUTE_THEME;

const debugEnabled = import.meta.env.DEV;
const state = reactive({ phase: 'menu' });
const activeTab = ref('quests');
const roomVisible = ref(true);
const menuView = ref('title');
const tavern = computed(() => state.phase === 'guild' && roomVisible.value);
const noticeTone = ref('');
let previousAudioSnapshot = null;

watch(
  () => [state.phase, state.combat?.sceneId, state.combat?.time, state.revision],
  () => {
    const snapshot = createAudioSnapshot(state);
    const events = deriveAudioEvents(previousAudioSnapshot, snapshot);
    previousAudioSnapshot = snapshot;
    gameAudio.syncScene(snapshot.phase, snapshot.sceneId, snapshot.boss);
    for (const sound of events) gameAudio.playSfx(sound);
  },
  { immediate: true },
);

onBeforeUnmount(() => gameAudio.destroy());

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
const requiredMain = computed(() => mainQuestsRequired(state));
const selectedQuest = computed(() => (
  (state.questBoard || []).find((quest) => quest.id === state.selectedQuestId) || null
));
const statusMessage = computed(() => noticeTone.value ? state.message : '');

function dispatch(action, payload = {}) {
  const purchase = action === 'buy' ? state.shop.find(item => item.id === payload.itemId) : null;
  const result = act(state, action, payload);
  gameAudio.handleAction(action, result, purchase);
  noticeTone.value = result.ok ? 'success' : 'error';
  if (result.ok && (action === 'selectQuest' || action === 'newRun')) noticeTone.value = '';
  if (result.ok && (action === 'continue' || action === 'newRun')) activeTab.value = 'quests';
  return result;
}

function requestNewGame(payload) {
  const result = dispatch('newRun', payload);
  if (result.ok) menuView.value = 'title';
  return result;
}

function returnToQuestlineSelection() {
  menuView.value = 'questlines';
  return dispatch('questlineSelection');
}

function startSelectedQuest() {
  if (!selectedQuest.value) return;
  dispatch('startQuest', { questId: selectedQuest.value.id });
}
</script>

<template>
  <main class="game-shell" :class="['phase-' + state.phase, { tavern, 'dense-hub': activeTab === 'roster' || activeTab === 'merchant' }]">
    <PartyRoom v-if="tavern" full class="tavern-scene" :party="state.party" :tier="fameTierFor(state.fame)" />
    <GuildHeader v-if="state.phase === 'guild' || state.phase === 'action'" :state="state"
      :tavern="tavern" :room-visible="roomVisible" @toggle-room="roomVisible = !roomVisible" />

    <div
      v-if="state.phase === 'guild'"
      class="status-notice"
      :class="noticeTone"
      role="status"
      aria-live="polite"
    >
      <span v-if="statusMessage" class="notice-icon" aria-hidden="true" />
      <span>{{ statusMessage }}</span>
    </div>

    <Transition name="arrival">
      <MainMenu v-if="state.phase === 'menu'" :initial-view="menuView" @new-game="requestNewGame" />
    </Transition>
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
            <PixelArt :icon="tab.id" />{{ tab.label }}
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
            {{ selectedQuest ? 'Ready' : 'Select a quest first' }}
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
            <PixelArt :icon="tab.id" />{{ tab.label }}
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
            :main-story="state.story || ''"
            :main-progress="state.mainProgress || 0"
            :required-main="requiredMain"
            :peril="state.peril || 0"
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
      @new-run="returnToQuestlineSelection"
    />
    <section v-else-if="state.phase !== 'menu'" class="result-shell pixel-panel">
      <h2>Guild phase unavailable</h2>
      <p class="result-subtitle">The run is in an unrecognized phase. Start a new run to continue.</p>
      <button class="pixel-button primary" type="button" @click="returnToQuestlineSelection">Choose questline</button>
    </section>

    <DebugMenu
      v-if="debugEnabled"
      :state="state"
      @action="dispatch('debug', $event)"
    />
    <AudioControls />
  </main>
</template>
