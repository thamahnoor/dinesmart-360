// Demo data used only in DEMO MODE (no Supabase keys yet).
// The same items are inserted into Supabase by supabase/schema.sql.

window.SEED = {
  categories: [
    { id: 1, name: "Starters", sort: 1 },
    { id: 2, name: "Main Course", sort: 2 },
    { id: 3, name: "BBQ", sort: 3 },
    { id: 4, name: "Breads & Rice", sort: 4 },
    { id: 5, name: "Drinks", sort: 5 },
    { id: 6, name: "Desserts", sort: 6 }
  ],
  menu_items: [
    { id: 1, category_id: 1, name: "Chicken Corn Soup", description: "Classic thick soup with shredded chicken and sweet corn.", price: 450, prep_minutes: 8, icon: "🍲", image_url: "images/menu/chicken-corn-soup.jpg", is_available: true },
    { id: 2, category_id: 1, name: "Samosa Platter", description: "Four crispy potato samosas with mint and tamarind chutney.", price: 380, prep_minutes: 10, icon: "🥟", image_url: "images/menu/samosa.jpg", is_available: true },
    { id: 3, category_id: 1, name: "Fries", description: "Golden fries with house masala seasoning.", price: 300, prep_minutes: 7, icon: "🍟", image_url: "images/menu/fries.jpg", is_available: true },
    { id: 4, category_id: 2, name: "Chicken Karahi (Half)", description: "Tomato and green chilli karahi cooked fresh in the wok.", price: 1450, prep_minutes: 25, icon: "🍛", image_url: "images/menu/chicken-karahi.jpg", is_available: true },
    { id: 5, category_id: 2, name: "Mutton Karahi (Half)", description: "Tender mutton in a rich, ginger-forward karahi gravy.", price: 2400, prep_minutes: 30, icon: "🍖", image_url: "images/menu/mutton-karahi.jpg", is_available: true },
    { id: 6, category_id: 2, name: "Daal Mash", description: "Butter tarka white lentils, slow cooked.", price: 650, prep_minutes: 12, icon: "🥣", image_url: "images/menu/daal-mash.jpg", is_available: true },
    { id: 7, category_id: 2, name: "Chicken Handi", description: "Creamy boneless chicken handi with fresh coriander.", price: 1350, prep_minutes: 20, icon: "🍲", image_url: "images/menu/chicken-handi.jpg", is_available: true },
    { id: 8, category_id: 3, name: "Seekh Kebab (4 pcs)", description: "Charcoal grilled minced beef kebabs.", price: 900, prep_minutes: 18, icon: "🍢", image_url: "images/menu/seekh-kebab.jpg", is_available: true },
    { id: 9, category_id: 3, name: "Chicken Tikka", description: "Leg piece marinated overnight, grilled on coals.", price: 650, prep_minutes: 20, icon: "🍗", image_url: "images/menu/chicken-tikka.jpg", is_available: true },
    { id: 10, category_id: 3, name: "Malai Boti", description: "Soft, creamy boneless chicken cubes.", price: 950, prep_minutes: 18, icon: "🍢", image_url: "images/menu/malai-boti.jpg", is_available: true },
    { id: 11, category_id: 4, name: "Chicken Biryani", description: "Fragrant basmati rice layered with spiced chicken.", price: 750, prep_minutes: 10, icon: "🍚", image_url: "images/menu/chicken-biryani.jpg", is_available: true },
    { id: 12, category_id: 4, name: "Garlic Naan", description: "Tandoor naan brushed with garlic butter.", price: 120, prep_minutes: 5, icon: "🫓", image_url: "images/menu/garlic-naan.jpg", is_available: true },
    { id: 13, category_id: 4, name: "Roghni Naan", description: "Soft naan topped with sesame seeds.", price: 100, prep_minutes: 5, icon: "🫓", image_url: "images/menu/roghni-naan.jpg", is_available: true },
    { id: 14, category_id: 5, name: "Mint Margarita", description: "Fresh mint, lemon and crushed ice.", price: 350, prep_minutes: 4, icon: "🍹", image_url: "images/menu/mint-margarita.jpg", is_available: true },
    { id: 15, category_id: 5, name: "Sweet Lassi", description: "Chilled yoghurt drink, lightly sweet.", price: 280, prep_minutes: 3, icon: "🥛", image_url: "images/menu/sweet-lassi.jpg", is_available: true },
    { id: 16, category_id: 5, name: "Doodh Patti Chai", description: "Strong milk tea brewed the desi way.", price: 150, prep_minutes: 5, icon: "☕", image_url: "images/menu/chai.jpg", is_available: true },
    { id: 17, category_id: 5, name: "Mineral Water", description: "500 ml bottle.", price: 90, prep_minutes: 1, icon: "💧", image_url: "images/menu/mineral-water.jpg", is_available: true },
    { id: 18, category_id: 6, name: "Gulab Jamun (2 pcs)", description: "Warm milk dumplings in rose syrup.", price: 250, prep_minutes: 4, icon: "🍮", image_url: "images/menu/gulab-jamun.jpg", is_available: true },
    { id: 19, category_id: 6, name: "Kheer", description: "Slow cooked rice pudding with pistachio.", price: 300, prep_minutes: 3, icon: "🍨", image_url: "images/menu/kheer.jpg", is_available: true }
  ],
  restaurant_tables: [
    { id: 1, table_no: 1, seats: 2 },
    { id: 2, table_no: 2, seats: 4 },
    { id: 3, table_no: 3, seats: 4 },
    { id: 4, table_no: 4, seats: 6 },
    { id: 5, table_no: 5, seats: 6 },
    { id: 6, table_no: 6, seats: 8 }
  ]
};
