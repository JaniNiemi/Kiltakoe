<script setup>
import PixelArt from './PixelArt.vue';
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
  return `Requires ${requirements.join(' + ')}.`;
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
        <h2 id="merchant-title">The Gilded Anvil</h2>
        <p><span v-if="inventoryFull" class="merchant-warning">Bag full · </span>Equip in Roster or sell for {{ RUN.ITEM_SELL_RATE * 100 }}%</p>
      </div>
      <div class="section-actions">
        <button
          class="pixel-button"
          type="button"
          :disabled="gold < rerollPrice"
          :title="gold < rerollPrice ? `Need ${rerollPrice - gold} more gold.` : `Reroll shop for ${rerollPrice} gold.`"
          @click="emit('rerollShop', {})"
        >
          Reroll shop
          <span class="reroll-price">{{ gold < rerollPrice ? `Need ${rerollPrice - gold} more gold` : `${rerollPrice} gold` }}</span>
        </button>
      </div>
    </div>

    <div class="merchant-layout">
      <section class="shop-workspace" aria-labelledby="shop-wares-title">
        <h3 id="shop-wares-title" class="workspace-title">Wares <span>{{ offers.length }} offers</span></h3>
        <div v-if="offers.length" class="merchant-grid">
          <article
            v-for="item in offers"
            :key="item.id"
            class="item-card"
            :style="{ '--rarity-color': rarityColor(item) }"
          >
            <div class="item-card-header">
              <PixelArt :item="item" />
              <div>
                <small>{{ rarityName(item) }} · {{ itemSlotLabel(item.slot) }} · Guild {{ item.levelRequirement || 1 }}+</small>
                <h3>{{ item.name }}</h3>
              </div>
            </div>
            <ul class="affix-list">
              <li v-for="affix in affixEntries(item)" :key="affix.key">
                <span>{{ affix.label }}</span><strong>{{ affix.value }}</strong>
              </li>
              <li v-if="!affixEntries(item).length"><span>No bonus affixes</span></li>
            </ul>
            <p v-if="warningFor(item)" class="compat-warning">{{ warningFor(item) }}</p>
            <p v-else class="heal-text item-restriction" :title="`Compatible: ${compatibleNames(item)}`">✓ {{ compatibleSummary(item) }}</p>
            <div class="item-price-row">
              <span class="item-price"><PixelArt icon="gold" />{{ item.price }} gold<span v-if="gold < item.price" class="price-reason"> · Need {{ item.price - gold }}</span></span>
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
        <div v-if="inventory.length" class="shop-inventory-list">
          <div
            v-for="item in inventory"
            :key="item.id"
            class="inventory-item"
            :class="warningFor(item) ? 'inventory-wait' : 'inventory-ready'"
            :title="inventoryTitle(item)"
          >
            <div>
              <PixelArt :item="item" />
              <strong :style="{ color: rarityColor(item) }">{{ item.name }}</strong>
              <small :class="warningFor(item) ? 'danger-text' : 'heal-text'">
                {{ itemSlotLabel(item.slot) }} · {{ warningFor(item) ? 'Wait' : 'Ready' }}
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
        <div v-else class="empty-state"><PixelArt icon="merchant" />Your bag is empty.</div>
      </aside>
    </div>
  </section>
</template>
