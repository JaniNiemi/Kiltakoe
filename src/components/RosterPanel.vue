<script setup>
import PixelArt from './PixelArt.vue';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import {
  CLASS_DEFS,
  EQUIPMENT_SLOTS,
  RUN,
  partyCapForLevel,
  PLAYER_LEVEL_THRESHOLDS,
  STAT_DEFS,
  STAT_KEYS,
  deriveCombatStats,
  effectiveStats,
} from '../game/config.js';
import {
  affixEntries,
  equipmentItem,
  fitsEquipmentSlot,
  rarityColor,
  rarityName,
  restrictionText,
} from './itemView.js';

const props = defineProps({
  party: { type: Array, default: () => [] },
  hireOffers: { type: Array, default: () => [] },
  inventory: { type: Array, default: () => [] },
  gold: { type: Number, default: 0 },
  partyCap: { type: Number, default: RUN.START_PARTY },
  playerLevel: { type: Number, default: 1 },
});

const emit = defineEmits(['hire', 'dismiss', 'equip', 'unequip']);
const selectedActorId = ref(null);
const selectedSlotId = ref('weapon');
const selectedItemId = ref(null);
const statGuideOpen = ref(false);
const statGuideButton = ref(null);
const statGuideCloseButton = ref(null);

const selectedActor = computed(() => props.party.find((actor) => actor.id === selectedActorId.value) || props.party[0] || null);
const selectedSlot = computed(() => EQUIPMENT_SLOTS.find((slot) => slot.id === selectedSlotId.value) || EQUIPMENT_SLOTS[0]);
const equipped = computed(() => equipmentItem(selectedActor.value, selectedSlotId.value));
const partyFull = computed(() => props.party.length >= props.partyCap);
const nextSlotLevel = computed(() => PLAYER_LEVEL_THRESHOLDS.findIndex(
  (_, index) => partyCapForLevel(index + 1) > props.partyCap,
) + 1);
const slotCounts = computed(() => Object.fromEntries(EQUIPMENT_SLOTS.map((slot) => [
  slot.id, props.inventory.filter((item) => fitsEquipmentSlot(item, slot.id)).length,
])));
const slotInventory = computed(() => props.inventory.filter((item) => fitsEquipmentSlot(item, selectedSlotId.value)));
const selectedItem = computed(() => (
  slotInventory.value.find((item) => item.id === selectedItemId.value) || slotInventory.value[0] || null
));

watch(() => props.party.map((actor) => actor.id), (ids) => {
  if (!ids.includes(selectedActorId.value)) selectedActorId.value = ids[0] || null;
}, { immediate: true });

function handleStatGuideKeydown(event) {
  if (!statGuideOpen.value) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeStatGuide();
  } else if (event.key === 'Tab') {
    event.preventDefault();
    event.stopPropagation();
    statGuideCloseButton.value?.focus();
  }
}

async function openStatGuide() {
  if (statGuideOpen.value) return;
  statGuideOpen.value = true;
  window.addEventListener('keydown', handleStatGuideKeydown);
  await nextTick();
  statGuideCloseButton.value?.focus();
}

async function closeStatGuide() {
  if (!statGuideOpen.value) return;
  statGuideOpen.value = false;
  window.removeEventListener('keydown', handleStatGuideKeydown);
  await nextTick();
  statGuideButton.value?.focus();
}

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleStatGuideKeydown);
});

function classDef(actor) {
  return CLASS_DEFS[actor?.classId] || CLASS_DEFS.leader;
}

function affixText(item) {
  return affixEntries(item).map(({ label, value }) => label + ' ' + value).join(' · ');
}

function statsFor(actor) {
  return effectiveStats(actor);
}

function combatFor(actor) {
  return deriveCombatStats(actor);
}

function selectActor(actor) {
  selectedActorId.value = actor.id;
}

function selectSlot(slotId) {
  selectedSlotId.value = slotId;
}

function compatibility(item, actor) {
  if (!actor) return 'Select an adventurer first.';
  if (!fitsEquipmentSlot(item, selectedSlotId.value)) return `This item does not fit ${selectedSlot.value.label}.`;
  if (item.classRestriction && item.classRestriction !== 'any' && item.classRestriction !== actor.classId) {
    return `Requires ${classDef({ classId: item.classRestriction }).name}.`;
  }
  if ((item.levelRequirement || 1) > props.playerLevel) return `Requires party level ${item.levelRequirement}.`;
  return '';
}

function equip(item) {
  const actor = selectedActor.value;
  if (!actor || compatibility(item, actor)) return;
  emit('equip', { actorId: actor.id, itemId: item.id, slotId: selectedSlotId.value });
}

function unequip() {
  const actor = selectedActor.value;
  if (!actor || !equipmentItem(actor, selectedSlotId.value)) return;
  emit('unequip', { actorId: actor.id, slotId: selectedSlotId.value });
}

function isLeader(actor) {
  return actor.classId === 'leader' || classDef(actor).role === 'leader';
}

function companionRole(actor) {
  return isLeader(actor) ? 'Leader' : classDef(actor).name;
}
</script>

<template>
  <section class="hub-section pixel-panel roster-panel" aria-labelledby="roster-title">
    <div class="section-heading">
      <div>
        <h2 id="roster-title">Roster & equipment</h2>
      </div>
      <span class="muted">Choose a hero → gear slot → item</span>
    </div>

    <div class="roster-layout">
      <aside class="companion-selector" aria-label="Choose a companion">
        <h3 class="workspace-title">Company <span>{{ party.length }} / {{ partyCap }}</span></h3>
        <div class="companion-list">
          <button
            v-for="actor in party"
            :key="actor.id"
            class="companion-card"
            :class="{ selected: selectedActor?.id === actor.id, 'leader-card': isLeader(actor) }"
            :style="{ '--class-color': classDef(actor).color }"
            type="button"
            :aria-pressed="selectedActor?.id === actor.id"
            :title="`${actor.name} | ${companionRole(actor)} | Level ${actor.level} | ${Math.round(combatFor(actor).maxHp)} HP | ${combatFor(actor).damage} damage`"
            @click="selectActor(actor)"
          >
            <PixelArt :portrait="actor.classId" />
            <span class="companion-card-copy">
              <strong>{{ actor.name }}</strong>
              <small>{{ companionRole(actor) }} · Lv {{ actor.level }}</small>
            </span>
          </button>
        </div>
        <div v-if="!party.length" class="empty-state">Your party is empty.</div>
      </aside>

      <section v-if="selectedActor" class="companion-workspace" aria-labelledby="selected-companion-title">
        <div class="selected-companion-header">
          <PixelArt :portrait="selectedActor.classId" />
          <div>
            <h3 id="selected-companion-title">{{ selectedActor.name }}</h3>
            <p>{{ Math.round(combatFor(selectedActor).maxHp) }} HP · {{ combatFor(selectedActor).damage }} DMG</p>
          </div>
          <div class="selected-companion-actions">
            <button
              ref="statGuideButton"
              class="pixel-button small stat-guide-button"
              type="button"
              aria-haspopup="dialog"
              aria-controls="stat-guide-dialog"
              :aria-expanded="statGuideOpen"
              @click="openStatGuide"
            >
              Stat guide
            </button>
            <button
              v-if="!isLeader(selectedActor)"
              class="pixel-button small danger"
              type="button"
              @click="emit('dismiss', { actorId: selectedActor.id })"
            >
              Dismiss
            </button>
          </div>
        </div>

        <div class="stat-grid selected-stat-grid" :aria-label="`${selectedActor.name} stats`">
          <div
            v-for="key in STAT_KEYS"
            :key="key"
            class="stat-cell"
            :title="STAT_DEFS[key].description"
          >
            <small>{{ STAT_DEFS[key].label }}</small>
            <strong>{{ statsFor(selectedActor)[key] }}</strong>
          </div>
        </div>

        <p class="skill-line">
          Auto:
          <template v-for="(skill, index) in classDef(selectedActor).skills" :key="skill.id">
            <span
              :title="skill.description"
              :class="{
                unlocked: selectedActor.level >= skill.unlockLevel,
                locked: selectedActor.level < skill.unlockLevel,
                capstone: skill.unlockLevel === RUN.MAX_CHARACTER_LEVEL,
              }"
            >
              {{ skill.name }} L{{ skill.unlockLevel }}
            </span><template v-if="index < classDef(selectedActor).skills.length - 1"> | </template>
          </template>
        </p>

        <div class="gear-workspace-heading">
          <h4>{{ selectedSlot.label }}</h4>
          <button
            class="pixel-button small"
            type="button"
            :disabled="!equipmentItem(selectedActor, selectedSlotId)"
            @click="unequip"
          >
            Unequip
          </button>
        </div>

        <div class="equipment-grid selected-equipment-grid" :aria-label="`${selectedActor.name} equipment`">
          <button
            v-for="slot in EQUIPMENT_SLOTS"
            :key="slot.id"
            class="equipment-slot"
            :class="{ empty: !equipmentItem(selectedActor, slot.id), active: selectedSlotId === slot.id }"
            type="button"
            :aria-pressed="selectedSlotId === slot.id"
            :title="equipmentItem(selectedActor, slot.id)?.name || `Empty ${slot.label} slot`"
            :aria-label="slot.label + ', ' + (equipmentItem(selectedActor, slot.id)?.name || 'Empty') + ', ' + slotCounts[slot.id] + ' in bag'"
            :style="{ '--gear': rarityColor(equipmentItem(selectedActor, slot.id)) }"
            @click="selectSlot(slot.id)"
          >
            <PixelArt :icon="slot.accepts" :item="equipmentItem(selectedActor, slot.id)" />
            <span v-if="slotCounts[slot.id]" class="slot-count">{{ slotCounts[slot.id] }}</span>
            <span class="slot-label">{{ slot.label }}</span>
          </button>
        </div>
        <div v-if="equipped" class="equipped-detail">
          <strong :style="{ color: rarityColor(equipped) }">{{ rarityName(equipped) }} · {{ equipped.name }}</strong>
          <span>{{ affixText(equipped) }}</span>
        </div>
        <div v-else class="equipped-detail muted">Empty {{ selectedSlot.label.toLowerCase() }} slot</div>
      </section>

      <aside class="inventory-workspace" aria-labelledby="inventory-title">
        <div class="inventory-workspace-header">
          <h3 id="inventory-title" class="workspace-title">Inventory <span>{{ slotInventory.length }} matching</span></h3>
          <p>{{ selectedSlot.label }} · {{ selectedActor?.name }}</p>
        </div>
        <template v-if="slotInventory.length">
          <div class="inventory-list roster-inventory-list" :aria-label="`${selectedSlot.label} inventory items`">
            <button
              v-for="item in slotInventory"
              :key="item.id"
              class="inventory-item roster-inventory-item"
              :class="{ selected: selectedItem?.id === item.id, incompatible: Boolean(compatibility(item, selectedActor)) }"
              :style="{ '--rarity-color': rarityColor(item) }"
              type="button"
              :aria-pressed="selectedItem?.id === item.id"
              :title="item.name + ' · ' + affixText(item)"
              :aria-label="item.name + ' · ' + rarityName(item) + ' · ' + affixText(item)"
              @click="selectedItemId = item.id"
            >
              <PixelArt :item="item" />
              <span v-if="compatibility(item, selectedActor)" aria-hidden="true">!</span>
            </button>
          </div>
          <div v-if="selectedItem" class="inventory-detail">
            <PixelArt :item="selectedItem" />
            <div class="inventory-detail-copy">
              <strong :style="{ color: rarityColor(selectedItem) }">{{ selectedItem.name }}</strong>
              <small>{{ rarityName(selectedItem) }} | {{ restrictionText(selectedItem) }}</small>
              <small>{{ affixText(selectedItem) }}</small>
              <small v-if="compatibility(selectedItem, selectedActor)" class="danger-text">{{ compatibility(selectedItem, selectedActor) }}</small>
            </div>
            <button
              class="pixel-button small primary inventory-equip-button"
              type="button"
              :disabled="Boolean(compatibility(selectedItem, selectedActor))"
              @click="equip(selectedItem)"
            >
              {{ equipmentItem(selectedActor, selectedSlotId) ? 'Replace' : 'Equip' }}
            </button>
          </div>
        </template>
        <div v-else class="empty-state">
          <PixelArt :icon="selectedSlot.accepts" />
          No matching gear. Try another slot or visit the merchant.
        </div>
        <p class="inventory-help">Unequip gear to move it between heroes.</p>
      </aside>
    </div>

    <section class="hire-workspace" aria-labelledby="hire-title">
      <div class="hire-workspace-heading">
        <h3 id="hire-title" class="workspace-title">Hire offers <span>{{ hireOffers.length }}</span></h3>
        <span v-if="partyFull" class="hire-warning">Party full. Dismiss a hero<template v-if="nextSlotLevel"> or reach party level {{ nextSlotLevel }}</template>.</span>
      </div>
      <div v-if="hireOffers.length" class="hire-list">
        <article v-for="offer in hireOffers" :key="offer.id" class="hire-card">
          <PixelArt :portrait="offer.classId" />
          <div>
            <h4>{{ offer.name }}</h4>
            <p>{{ classDef(offer).name }} · Lv {{ offer.level }}</p>
            <div class="hire-stats">
              <span v-for="key in STAT_KEYS" :key="key" :title="STAT_DEFS[key].label">{{ key.slice(0, 3) }} <b>{{ offer.stats[key] }}</b></span>
            </div>
          </div>
          <div class="hire-buy">
            <strong><PixelArt icon="gold" />{{ offer.price }}</strong>
            <button
              class="pixel-button small primary"
              type="button"
              :disabled="partyFull || gold < offer.price"
              @click="emit('hire', { offerId: offer.id })"
            >
              {{ !partyFull && gold < offer.price ? `Need ${offer.price - gold}g` : 'Hire' }}
            </button>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">No hire offers are posted in this hub.</div>
    </section>
  </section>

  <Teleport to="body">
    <div v-if="statGuideOpen" class="stat-guide-backdrop" @click.self="closeStatGuide">
      <section
        id="stat-guide-dialog"
        class="stat-guide-dialog pixel-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stat-guide-title"
        aria-describedby="stat-guide-note"
      >
        <div class="stat-guide-header">
          <h2 id="stat-guide-title">Stat guide</h2>
          <button
            ref="statGuideCloseButton"
            class="pixel-button small stat-guide-close"
            type="button"
            aria-label="Close stat guide"
            @click="closeStatGuide"
          >
            Close
          </button>
        </div>
        <p id="stat-guide-note" class="stat-guide-note">
          Bonuses below are per point above 1. Class bases, character level, and equipment affixes also affect final combat values.
        </p>
        <ul class="stat-guide-list">
          <li v-for="key in STAT_KEYS" :key="key" class="stat-guide-entry">
            <strong>{{ STAT_DEFS[key].label }}</strong>
            <p>{{ STAT_DEFS[key].description }}</p>
          </li>
        </ul>
      </section>
    </div>
  </Teleport>
</template>
