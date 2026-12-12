// DineSmart 360 - data layer
// -----------------------------------------------------------
// Every page talks to the database only through window.DB.
// If Supabase keys are set in config.js we use Supabase,
// otherwise we fall back to a localStorage "demo database"
// so the site can be tried without any setup.

(function () {
  const cfg = window.APP_CONFIG || {};
  const useSupabase = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const ORDER_STATUSES = ["pending", "preparing", "ready", "served"];

  // ---------- Supabase implementation ----------
  function supabaseDB() {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

    async function run(query) {
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data;
    }

    return {
      mode: "supabase",
      client: sb,

      getCategories: () => run(sb.from("categories").select("*").order("sort")),
      getMenu: () => run(sb.from("menu_items").select("*").order("id")),
      getTables: () => run(sb.from("restaurant_tables").select("*").order("table_no")),

      // ----- admin: menu management (RLS: admins only) -----
      addMenuItem: (item) => run(sb.from("menu_items").insert(item)),
      updateMenuItem: (id, changes) => run(sb.from("menu_items").update(changes).eq("id", id)),
      deleteMenuItem: (id) => run(sb.from("menu_items").delete().eq("id", id)),

      // ----- admin: tables (RLS: admins only) -----
      addTable: (tableNo, seats) => run(sb.from("restaurant_tables").insert({ table_no: tableNo, seats })),
      // fails (foreign key) if the table already has orders, calls or bills
      deleteTable: (id) => run(sb.from("restaurant_tables").delete().eq("id", id)),

      // ----- admin: staff accounts (profiles table, admins can read all) -----
      listStaff: () => run(sb.from("profiles").select("*").order("role").order("full_name")),

      // Prices and total are calculated inside the database (place_order
      // function) so a customer cannot change the price from the browser.
      placeOrder: (tableNo, items, note) =>
        run(sb.rpc("place_order", {
          p_table_no: tableNo,
          p_items: items.map((i) => ({ menu_item_id: i.id, qty: i.qty })),
          p_note: note || null
        })),

      getOrder: (id) => run(sb.from("orders").select("*, order_items(*)").eq("id", id).single()),

      listOrders: (statuses) =>
        run(sb.from("orders").select("*, order_items(*)")
          .in("status", statuses || ORDER_STATUSES)
          .order("created_at", { ascending: true })),

      updateOrderStatus: (id, status) => run(sb.from("orders").update({ status }).eq("id", id)),

      // sales report: orders (not cancelled) placed between two ISO times
      ordersBetween: (fromISO, toISO) =>
        run(sb.from("orders").select("*, order_items(*)")
          .neq("status", "cancelled")
          .gte("created_at", fromISO).lt("created_at", toISO)
          .order("created_at")),

      callWaiter: (tableNo, reason) =>
        run(sb.from("waiter_requests").insert({ table_no: tableNo, reason })),

      listWaiterRequests: () =>
        run(sb.from("waiter_requests").select("*").eq("status", "open").order("created_at")),

      resolveWaiterRequest: (id) =>
        run(sb.from("waiter_requests").update({ status: "done" }).eq("id", id)),

      requestBill: (tableNo, orderIds, splitCount, total) =>
        run(sb.from("bills").insert({
          table_no: tableNo, order_ids: orderIds, split_count: splitCount, total
        })),

      // staff only (RLS): unpaid bills, oldest first
      listBills: () => run(sb.from("bills").select("*").eq("paid", false).order("created_at")),

      markBillPaid: (id) => run(sb.from("bills").update({ paid: true }).eq("id", id)),

      submitFeedback: (orderId, tableNo, rating, comment) =>
        run(sb.from("feedback").insert({ order_id: orderId, table_no: tableNo, rating, comment: comment || null })),

      // staff only (RLS): newest first
      listFeedback: () => run(sb.from("feedback").select("*").order("created_at", { ascending: false })),

      subscribe(table, callback) {
        const channel = sb.channel("rt-" + table + "-" + Math.random().toString(36).slice(2))
          .on("postgres_changes", { event: "*", schema: "public", table }, callback)
          .subscribe();
        return () => sb.removeChannel(channel);
      },

      // ----- staff authentication -----
      async signIn(email, password) {
        await run(sb.auth.signInWithPassword({ email, password }));
      },
      async signOut() { await sb.auth.signOut(); },
      async currentStaff() {
        const { data } = await sb.auth.getSession();
        if (!data.session) return null;
        const profile = await run(sb.from("profiles").select("*").eq("id", data.session.user.id).maybeSingle());
        return profile || { id: data.session.user.id, role: "unknown", full_name: data.session.user.email };
      }
    };
  }

  // ---------- Demo (localStorage) implementation ----------
  function demoDB() {
    const KEY = "ds360_demo_db";
    const STAFF_KEY = "ds360_demo_staff";
    const listeners = {};

    function load() {
      let db = null;
      try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
      if (!db) {
        db = {
          categories: window.SEED.categories,
          menu_items: window.SEED.menu_items,
          restaurant_tables: window.SEED.restaurant_tables,
          orders: [], order_items: [], waiter_requests: [], bills: [], feedback: [], nextId: 1
        };
        localStorage.setItem(KEY, JSON.stringify(db));
      }
      db.feedback = db.feedback || []; // demo data saved before ratings existed
      return db;
    }

    function save(db, changedTable) {
      localStorage.setItem(KEY, JSON.stringify(db));
      emit(changedTable);
    }

    function emit(table) {
      (listeners[table] || []).forEach((cb) => cb({ table }));
    }

    // other tabs (e.g. kitchen screen) get notified through the storage event
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) Object.keys(listeners).forEach(emit);
    });

    const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
      : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2));

    const withItems = (db, order) => ({
      ...order,
      order_items: db.order_items.filter((i) => i.order_id === order.id)
    });

    return {
      mode: "demo",

      getCategories: async () => load().categories.slice().sort((a, b) => a.sort - b.sort),
      getMenu: async () => load().menu_items,
      getTables: async () => load().restaurant_tables,

      // ----- admin: menu management -----
      // seed rows already use ids 1-19, so new ids continue after the highest one
      async addMenuItem(item) {
        const db = load();
        const id = Math.max(0, ...db.menu_items.map((m) => m.id)) + 1;
        db.menu_items.push({ id, is_available: true, ...item });
        save(db, "menu_items");
      },

      async updateMenuItem(id, changes) {
        const db = load();
        const m = db.menu_items.find((x) => x.id === id);
        if (!m) throw new Error("Dish not found");
        Object.assign(m, changes);
        save(db, "menu_items");
      },

      async deleteMenuItem(id) {
        const db = load();
        db.menu_items = db.menu_items.filter((x) => x.id !== id);
        save(db, "menu_items");
      },

      // ----- admin: tables -----
      async addTable(tableNo, seats) {
        const db = load();
        if (db.restaurant_tables.some((t) => t.table_no === tableNo)) throw new Error(`Table ${tableNo} already exists`);
        const id = Math.max(0, ...db.restaurant_tables.map((t) => t.id)) + 1;
        db.restaurant_tables.push({ id, table_no: tableNo, seats });
        db.restaurant_tables.sort((a, b) => a.table_no - b.table_no);
        save(db, "restaurant_tables");
      },

      // same rule as the foreign keys in Supabase
      async deleteTable(id) {
        const db = load();
        const t = db.restaurant_tables.find((x) => x.id === id);
        if (!t) return;
        const used = [db.orders, db.waiter_requests, db.bills].some((list) => list.some((r) => r.table_no === t.table_no));
        if (used) throw new Error(`Table ${t.table_no} has orders, so it cannot be deleted`);
        db.restaurant_tables = db.restaurant_tables.filter((x) => x.id !== id);
        save(db, "restaurant_tables");
      },

      async placeOrder(tableNo, items, note) {
        const db = load();
        const id = uuid();
        let total = 0;
        items.forEach((i) => {
          const m = db.menu_items.find((x) => x.id === i.id);
          if (!m) return;
          total += m.price * i.qty;
          db.order_items.push({ id: db.nextId++, order_id: id, menu_item_id: m.id, name: m.name, price: m.price, qty: i.qty });
        });
        db.orders.push({ id, table_no: tableNo, status: "pending", note: note || null, total, created_at: new Date().toISOString() });
        save(db, "orders");
        return id;
      },

      async getOrder(id) {
        const db = load();
        const o = db.orders.find((x) => x.id === id);
        if (!o) throw new Error("Order not found");
        return withItems(db, o);
      },

      async listOrders(statuses) {
        const db = load();
        const s = statuses || ORDER_STATUSES;
        return db.orders.filter((o) => s.includes(o.status)).map((o) => withItems(db, o));
      },

      async ordersBetween(fromISO, toISO) {
        const db = load();
        const from = new Date(fromISO).getTime();
        const to = new Date(toISO).getTime();
        return db.orders
          .filter((o) => o.status !== "cancelled")
          .filter((o) => { const t = new Date(o.created_at).getTime(); return t >= from && t < to; })
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
          .map((o) => withItems(db, o));
      },

      async updateOrderStatus(id, status) {
        const db = load();
        const o = db.orders.find((x) => x.id === id);
        if (o) { o.status = status; save(db, "orders"); }
      },

      async callWaiter(tableNo, reason) {
        const db = load();
        db.waiter_requests.push({ id: db.nextId++, table_no: tableNo, reason, status: "open", created_at: new Date().toISOString() });
        save(db, "waiter_requests");
      },

      listWaiterRequests: async () => load().waiter_requests.filter((r) => r.status === "open"),

      async resolveWaiterRequest(id) {
        const db = load();
        const r = db.waiter_requests.find((x) => x.id === id);
        if (r) { r.status = "done"; save(db, "waiter_requests"); }
      },

      async requestBill(tableNo, orderIds, splitCount, total) {
        const db = load();
        db.bills.push({ id: db.nextId++, table_no: tableNo, order_ids: orderIds, split_count: splitCount, total, paid: false, created_at: new Date().toISOString() });
        save(db, "bills");
      },

      listBills: async () => load().bills.filter((b) => !b.paid),

      async markBillPaid(id) {
        const db = load();
        const b = db.bills.find((x) => x.id === id);
        if (b) { b.paid = true; save(db, "bills"); }
      },

      async submitFeedback(orderId, tableNo, rating, comment) {
        const db = load();
        const o = db.orders.find((x) => x.id === orderId);
        if (!o || o.status !== "served") throw new Error("You can rate an order once it has been served");
        if (db.feedback.some((f) => f.order_id === orderId)) throw new Error("This order has already been rated");
        db.feedback.push({ id: db.nextId++, order_id: orderId, table_no: tableNo, rating, comment: comment || null, created_at: new Date().toISOString() });
        save(db, "feedback");
      },

      listFeedback: async () => load().feedback.slice().reverse(),

      subscribe(table, callback) {
        (listeners[table] = listeners[table] || []).push(callback);
        return () => { listeners[table] = listeners[table].filter((c) => c !== callback); };
      },

      // There is no profiles table in demo mode, so show the signed-in
      // demo user plus one example account for each role.
      async listStaff() {
        const me = await this.currentStaff();
        const list = [
          { full_name: "Demo Admin", role: "admin" },
          { full_name: "Demo Kitchen", role: "kitchen" },
          { full_name: "Demo Waiter", role: "waiter" }
        ];
        if (me) list.unshift({ ...me, you: true });
        return list;
      },

      // In demo mode any email/password is accepted; the role is picked on the login page.
      async signIn(email, password, role) {
        localStorage.setItem(STAFF_KEY, JSON.stringify({ full_name: email, role: role || "admin" }));
      },
      async signOut() { localStorage.removeItem(STAFF_KEY); },
      async currentStaff() {
        try { return JSON.parse(localStorage.getItem(STAFF_KEY)); } catch (e) { return null; }
      },

      resetDemo() { localStorage.removeItem(KEY); }
    };
  }

  window.DB = useSupabase ? supabaseDB() : demoDB();
  window.ORDER_STATUSES = ORDER_STATUSES;
})();
