// Budget-based meal suggestions.
// Given a budget (including service tax) and a number of people, build
// complete meals: main dishes to share, bread, a drink each, and then
// "upgrade" with dessert and a starter while the money allows.
// Depends on Recommend.role() from recommend.js.

const Budget = {
  plans(budget, people, menu, categories, taxRate, limit = 3) {
    const avail = menu.filter((m) => m.is_available);
    const byRole = (r) => avail.filter((m) => Recommend.role(m, categories) === r).sort((a, b) => a.price - b.price);
    const mains = byRole("main");
    const breads = byRole("bread");
    const drinks = byRole("drink");
    const desserts = byRole("dessert");
    const starters = byRole("starter");

    const withTax = (n) => n * (1 + taxRate);
    const cost = (lines) => withTax(lines.reduce((s, l) => s + l.item.price * l.qty, 0));
    const isRice = (m) => /biryani|rice|pulao/i.test(m.name);

    // one main dish is shared by two people
    const mainQty = Math.max(1, Math.ceil(people / 2));
    let cheapestMeal = Infinity;

    const plans = mains.map((main) => {
      const lines = [{ item: main, qty: mainQty }];
      // rice dishes don't need bread; curries and BBQ get one naan per person
      if (!isRice(main) && breads.length) lines.push({ item: breads[0], qty: people });
      if (drinks.length) lines.push({ item: drinks[0], qty: people });
      cheapestMeal = Math.min(cheapestMeal, cost(lines));
      if (cost(lines) > budget) return null;

      // upgrade the drink to the nicest one that still fits
      const drinkLine = lines.find((l) => drinks.includes(l.item));
      if (drinkLine) {
        for (const d of drinks.slice().reverse()) {
          const prev = drinkLine.item;
          drinkLine.item = d;
          if (cost(lines) <= budget) break;
          drinkLine.item = prev;
        }
      }
      // then add extras while they fit: dessert for everyone, one starter to share
      const tryAdd = (options, qty) => {
        for (const o of options.slice().reverse()) {
          lines.push({ item: o, qty });
          if (cost(lines) <= budget) return;
          lines.pop();
        }
      };
      tryAdd(desserts, people);
      tryAdd(starters, 1);

      return { lines, total: cost(lines) };
    }).filter(Boolean);

    // best use of the budget first, one plan per main dish
    plans.sort((a, b) => b.total - a.total);
    return { plans: plans.slice(0, limit), cheapestMeal: isFinite(cheapestMeal) ? cheapestMeal : 0 };
  }
};
