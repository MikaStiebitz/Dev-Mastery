import { SEASONAL_EVENTS } from "~/lib/seasonalEvents";
import type { ShopItem } from "~/lib/shop";

/**
 * The limited themes: one per seasonal event, sold only while that event runs and owned for good once
 * bought. They are kept apart from `SHOP_ITEMS` on purpose. The regular stock is what the learner
 * saves up for across the whole course (a test pins that its price stays above the most the course
 * can pay at the standard rate), and a limited theme is an extra on top that nobody has to chase.
 *
 * Priced so that it takes about a third of the course, or a quarter of it in an event, where coins
 * pay double. Pure data, so `lib/shop.ts` can import it without a cycle at run time.
 */
export const LIMITED_PRICE = 120;

export const LIMITED_ITEMS: readonly ShopItem[] = SEASONAL_EVENTS.map(event => ({
    id: event.themeId,
    price: LIMITED_PRICE,
    kind: "theme",
    rarity: "epic",
}));
