<script setup>
import { computed } from 'vue';
import { CLASS_DEFS, RUN, itemSellPrice } from '../game/config.js';
import { affixEntries, itemSlotLabel, rarityColor, rarityName, restrictionText } from './itemView.js';

const props = defineProps({
  offers: { type: Array, default: () => [] },
  inventory: { type: Array, default: () => [] },
  party: { type: Array, default: () => [] },
  gold: { type: Number, default: 0 },
  playerLevel: { type: Number, default: 1 },
  rerollPrice: { type: Number, default: 10 },
});

const emit = defineEmits(['buy', 'sell', 'rerollShop']);
const inventoryFull = computed(() => props.inventory.length >= RUN.INVENTORY_LIMIT);

const SLOT_MARKS = Object.freeze({
  weapon: 'W',
  boots: 'B',
  chest: 'C',
  gauntlets: 'G',
  helmet: 'H',
  necklace: 'N',
  ring: 'R',
});

function classMatches(actor, item) {
  return !item.classRestriction || item.classRestriction === 'any' || item.classRestriction === actor.classId;
}

function compatibleActors(item) {
  return props.party.filter((actor) => (
    classMatches(actor, item) && props.playerLevel >= (item.levelRequirement || 1)
  ));
}

function warningFor(item) {
  if (compatibleActors(item).length) return '';
  const requirements = [];
  const hasClassMatch = props.party.some((actor) => classMatches(actor, item));
  if (!hasClassMatch && item.classRestriction && item.classRestriction !== 'any') {
    requirements.push(CLASS_DEFS[item.classRestriction]?.name || item.classRestriction);
  }
  if (props.playerLevel < (item.levelRequirement || 1)) {
    requirements.push(`guild level ${item.levelRequirement}`);
  }
  if (!props.party.length) requirements.push('a party member');
  return `Requires ${requirements.join(' + ')}. Buy for a future hero.`;
}

function compatibleNames(item) {
  const names = compatibleActors(item).map((actor) => actor.name);
  if (names.length <= 2) return names.join(', ');
  return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
}

function compatibleSummary(item) {
  const names = compatibleActors(item).map((actor) => actor.name);
  if (!names.length) return '';
  return `${names[0]}${names.length > 1 ? ` +${names.length - 1} more` : ''}`;
}

function buyReason(item) {
  if (inventoryFull.value) return 'Inventory full. Sell or equip gear first.';
  if (props.gold < item.price) return `Need ${item.price - props.gold} more gold.`;
  return `Buy ${item.name} for ${item.price} gold.`;
}

function inventoryTitle(item) {
  const affixes = affixEntries(item).map((affix) => `${affix.label} ${affix.value}`).join(' | ');
  const warning = warningFor(item);
  return `${rarityName(item)} | ${warning ? `${warning} | ` : ''}${restrictionText(item)}${affixes ? ` | ${affixes}` : ''}`;
}
</script>

<template>
  <section class="hub-section pixel-panel merchant-panel" aria-labelledby="merchant-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">The Gilded Anvil</p>
        <h2 id="merchant-title">Merchant & shared inventory</h2>
        <p>Buy generated wares, sell unwanted bagged gear, and review the shared bag without leaving this screen. Equip purchases from the Roster tab.</p>
      </div>
      <div class="section-actions">
        <span class="tag gold">Bag {{ inventory.length }} / {{ RUN.INVENTORY_LIMIT }}</span>
        <button
          class="pixel-button"
          type="button"
          :disabled="gold < rerollPrice"
          :title="gold < rerollPrice ? `Need ${rerollPrice - gold} more gold.` : `Reroll shop for ${rerollPrice} gold.`"
          @click="emit('rerollShop', {})"
        >
          Reroll shop
          <span class="reroll-price">{{ gold < rerollPrice ? `Need ${rerollPrice - gold} more gold` : `Cost: ${rerollPrice} gold` }}</span>
        </button>
      </div>
    </div>

    <div class="merchant-layout">
      <section class="shop-workspace" aria-labelledby="shop-wares-title">
        <h3 id="shop-wares-title" class="workspace-title">Wares <span>{{ offers.length }} offers</span></h3>
        <p v-if="inventoryFull" class="party-warning merchant-warning">Inventory full. Sell or equip gear before buying.</p>
        <div v-if="offers.length" class="merchant-grid">
          <article
            v-for="item in offers"
            :key="item.id"
            class="item-card"
            :style="{ '--rarity-color': rarityColor(item) }"
          >
            <div class="item-card-header">
              <span class="item-icon" aria-hidden="true">{{ SLOT_MARKS[item.slot] || 'I' }}</span>
              <span class="tag" :style="{ color: rarityColor(item), borderColor: rarityColor(item) }">{{ rarityName(item) }}</span>
            </div>
            <h3>{{ item.name }}</h3>
            <div class="item-meta">{{ itemSlotLabel(item.slot) }} | Level {{ item.levelRequirement || 1 }}+</div>
            <ul class="affix-list">
              <li v-for="affix in affixEntries(item)" :key="affix.key">
                <span>{{ affix.label }}</span><strong>{{ affix.value }}</strong>
              </li>
              <li v-if="!affixEntries(item).length"><span>No bonus affixes</span></li>
            </ul>
            <p v-if="warningFor(item)" class="compat-warning">{{ warningFor(item) }}</p>
            <p v-else class="heal-text item-restriction" :title="`Compatible: ${compatibleNames(item)}`">Compatible: {{ compatibleSummary(item) }}</p>
            <div class="item-price-row">
              <span class="item-price">{{ item.price }} gold<span v-if="gold < item.price" class="price-reason"> | Need {{ item.price - gold }} more</span></span>
              <button
                class="pixel-button small primary"
                type="button"
                :title="buyReason(item)"
                :aria-label="buyReason(item)"
                :disabled="gold < item.price || inventoryFull"
                @click="emit('buy', { itemId: item.id })"
              >
                Buy
              </button>
            </div>
          </article>
        </div>
        <div v-else class="empty-state">The merchant has no wares posted. Reroll the shop for fresh stock.</div>
      </section>

      <aside class="merchant-inventory" aria-labelledby="merchant-inventory-title">
        <h3 id="merchant-inventory-title" class="workspace-title">Shared inventory <span>{{ inventory.length }} / {{ RUN.INVENTORY_LIMIT }}</span></h3>
        <p class="merchant-inventory-help">Sell bagged gear for {{ RUN.ITEM_SELL_RATE * 100 }}%; equip in Roster.</p>
        <div v-if="inventory.length" class="shop-inventory-list">
          <div
            v-for="item in inventory"
            :key="item.id"
            class="inventory-item"
            :class="warningFor(item) ? 'inventory-wait' : 'inventory-ready'"
            :title="inventoryTitle(item)"
          >
            <div>
              <strong :style="{ color: rarityColor(item) }">{{ item.name }}</strong>
              <small :class="warningFor(item) ? 'danger-text' : 'heal-text'">
                {{ itemSlotLabel(item.slot) }} | {{ warningFor(item) ? 'Wait' : 'Ready' }}
              </small>
            </div>
            <button
              class="pixel-button small inventory-sell-button"
              type="button"
              :aria-label="`Sell ${item.name} for ${itemSellPrice(item)} gold.`"
              @click="emit('sell', { itemId: item.id })"
            >
              Sell {{ itemSellPrice(item) }}g
            </button>
          </div>
        </div>
        <div v-else class="empty-state">The shared inventory is empty. Purchased and replaced equipment will appear here.</div>
      </aside>
    </div>
  </section>
</template>
