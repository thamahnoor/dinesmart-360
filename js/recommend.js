// Smart food recommendations for the cart.
// Two signals are combined into one score per dish:
//   1. "People also ordered": how often a dish appeared in the same past
//      order as something already in the cart (learned from order history).
//   2. Meal rules: a main dish needs bread, every meal needs a drink,
//      and a dessert finishes it off.

const Recommend = {
  // which role a dish plays in a meal, based on its category name
  role(item, categories) {
    const cat = categories.find((c) => c.id === item.category_id);
    const name = (cat ? cat.name : "").toLowerCase();
    if (name.includes("drink")) return "drink";
    if (name.includes("dessert")) return "dessert";
    if (name.includes("starter")) return "starter";
    if (name.includes("bread") && /naan|roti|paratha/i.test(item.name)) return "bread";
    return "main"; // main course, BBQ, rice dishes
  },

  // pairCounts[a][b] = number of past orders that contained both a and b
  learn(orders) {
    const pairs = {};
    orders.forEach((o) => {
      const ids = [...new Set((o.order_items || []).map((i) => String(i.menu_item_id)))];
      ids.forEach((a) => ids.forEach((b) => {
        if (a === b) return;
        pairs[a] = pairs[a] || {};
        pairs[a][b] = (pairs[a][b] || 0) + 1;
      }));
    });
    return pairs;
  },

  // returns up to `limit` suggestions: [{ item, reason }]
  forCart(cartLines, menu, categories, pairs, limit = 3) {
    if (!cartLines.length) return [];
    const inCart = new Set(cartLines.map((l) => String(l.id)));
    const roles = new Set(cartLines.map((l) => this.role(l, categories)));
    // rice dishes (biryani, pulao) are eaten without naan
    const needsBread = cartLines.some((l) => this.role(l, categories) === "main" && !/biryani|rice|pulao/i.test(l.name));

    const ruleReason = {};
    if (needsBread && !roles.has("bread")) ruleReason.bread = "Goes well with your main dish";
    if (!roles.has("drink")) ruleReason.drink = "Something to drink?";
    if (roles.has("main") && !roles.has("dessert")) ruleReason.dessert = "Finish with something sweet";

    return menu
      .filter((m) => m.is_available && !inCart.has(String(m.id)))
      .map((m) => {
        const together = cartLines.reduce((s, l) => s + ((pairs[String(l.id)] || {})[String(m.id)] || 0), 0);
        const rule = ruleReason[this.role(m, categories)];
        // co-orders weigh most; rules help when there is little history yet
        const score = together * 2 + (rule ? 3 : 0);
        const reason = together >= 2 ? "Often ordered together" : rule;
        return { item: m, score, reason, together };
      })
      .filter((s) => s.score > 0)
      // ties: the more popular pairing first, then the cheaper dish
      .sort((a, b) => b.score - a.score || b.together - a.together || a.item.price - b.item.price)
      // at most one suggestion per role so the list stays varied
      .filter(function (s) {
        const r = Recommend.role(s.item, categories);
        if (this[r]) return false;
        this[r] = true;
        return true;
      }, {})
      .slice(0, limit);
  }
};
