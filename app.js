const TAX_RATE = 0.05; // 5% GST
const SERVICE_CHARGE_RATE = 0.05; // 5% Service Charge
const STORAGE_KEY = "navmi_hotel_prototype_v1";
const FALLBACK_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#e8f3ec"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#1b6b40" font-family="sans-serif" font-size="20" font-weight="bold">Navmi Pure Veg</text></svg>'
  );

const defaultState = {
  activeRole: "customer",
  activeTable: "Table 02 (Main Hall)",
  activeCategory: "All",
  nextOrderSeq: 203,
  sessions: {
    "Table 02 (Main Hall)": { amountPaid: 0 },
    "Table 06 (Family Zone)": { amountPaid: 0 },
    "Room 104 (In-Room Dining)": { amountPaid: 0 }
  },
  cart: [],
  menu: [
    {
      id: 1, category: "Breakfast & Tea", name: "Masala Chai",
      desc: "Freshly brewed spiced tea with ginger & cardamom", price: 45, available: true,
      img: "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 2, category: "Breakfast & Tea", name: "Misal Pav",
      desc: "Spicy sprouted lentil curry, farsan & soft pav", price: 130, available: true,
      img: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 3, category: "Starters", name: "Paneer Angara",
      desc: "Smoky cottage cheese cubes with house spices", price: 290, available: true,
      img: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 4, category: "Starters", name: "Hara Bhara Kebab",
      desc: "Spinach, peas & potato patties with mint dip", price: 220, available: true,
      img: "https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 5, category: "Pure Veg Mains", name: "Navmi Special Thali",
      desc: "2 sabzis, dal, rice, rotis, sweet & papad", price: 260, available: true,
      img: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 6, category: "Pure Veg Mains", name: "Paneer Butter Masala",
      desc: "Velvety tomato-cashew gravy with butter naan", price: 310, available: true,
      img: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 7, category: "Breads & Rice", name: "Jeera Rice & Dal Tadka",
      desc: "Aromatic cumin rice with tempered yellow lentils", price: 210, available: true,
      img: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 8, category: "Desserts", name: "Gulab Jamun (2 pcs)",
      desc: "Warm milk-solid dumplings in rose syrup", price: 95, available: true,
      img: "https://images.unsplash.com/photo-1666190092159-e4711b648832?auto=format&fit=crop&w=600&q=80"
    }
  ],
  orders: [
    {
      orderNo: "ORD-201", table: "Table 02 (Main Hall)", status: "Confirmed",
      eta: null, reason: "", createdAt: "14:25",
      items: [
        { menuId: 1, name: "Masala Chai", qty: 2, price: 45, status: "Active" },
        { menuId: 2, name: "Misal Pav", qty: 1, price: 130, status: "Active" }
      ]
    },
    {
      orderNo: "ORD-202", table: "Table 02 (Main Hall)", status: "Pending Manager Confirmation",
      eta: null, reason: "", createdAt: "14:40",
      items: [{ menuId: 5, name: "Navmi Special Thali", qty: 1, price: 260, status: "Active" }]
    }
  ]
};

function cloneDefaultState() {
  if (typeof structuredClone === "function") {
    return structuredClone(defaultState);
  }
  return JSON.parse(JSON.stringify(defaultState));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultState();
    const parsed = JSON.parse(raw);
    const base = cloneDefaultState();
    return {
      ...base,
      ...parsed,
      sessions: { ...base.sessions, ...(parsed.sessions || {}) },
      menu: Array.isArray(parsed.menu) && parsed.menu.length ? parsed.menu : base.menu,
      orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
      cart: Array.isArray(parsed.cart) ? parsed.cart : []
    };
  } catch {
    return cloneDefaultState();
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

const formatINR = (val) => `₹${Number(val || 0).toFixed(2)}`;

const getOrderSubtotal = (order) =>
  order.status === "Rejected" || order.status === "Cancelled"
    ? 0
    : order.items.reduce((sum, i) => (i.status === "Cancelled" ? sum : sum + i.qty * i.price), 0);

const getSessionBill = (table) => {
  const sessionOrders = state.orders.filter((o) => o.table === table);
  const subtotal = sessionOrders.reduce((s, o) => s + getOrderSubtotal(o), 0);
  const tax = subtotal * TAX_RATE;
  const service = subtotal * SERVICE_CHARGE_RATE;
  const total = subtotal + tax + service;
  const paid = state.sessions[table]?.amountPaid || 0;
  const balance = Math.max(0, total - paid);
  return { subtotal, tax, service, total, paid, balance };
};

const badgeClass = (status) => {
  if (status === "Pending Manager Confirmation") return "badge-pending";
  if (status === "Confirmed") return "badge-confirmed";
  if (status === "Accepted") return "badge-accepted";
  if (status === "In Progress") return "badge-progress";
  if (status === "Ready for Serving") return "badge-ready";
  if (status === "Served / Delivered") return "badge-served";
  return "badge-rejected";
};

function notify(message) {
  const area = document.getElementById("toastArea");
  if (!area) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span>${message}</span><button class="btn btn-sm btn-outline" style="color:#fff;border-color:#4b5563" onclick="this.parentElement.remove()">✕</button>`;
  area.prepend(el);
  setTimeout(() => el.remove(), 4500);
}

function setPageMode(mode, shouldScroll = true) {
  const isLanding = mode === "landing";
  const landingEl = document.getElementById("landingSection");
  const appEl = document.getElementById("appSection");
  const landingBtn = document.getElementById("showLandingBtn");
  const appBtn = document.getElementById("showAppBtn");

  if (landingEl) landingEl.style.display = isLanding ? "block" : "none";
  if (appEl) appEl.style.display = isLanding ? "none" : "block";
  if (landingBtn) landingBtn.classList.toggle("active", isLanding);
  if (appBtn) appBtn.classList.toggle("active", !isLanding);

  if (shouldScroll) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function setRole(role) {
  const valid = ["customer", "manager", "kitchen", "waiter"];
  if (!valid.includes(role)) role = "customer";
  state.activeRole = role;
  saveState();
  document.querySelectorAll(".role-btn").forEach((b) => b.classList.toggle("active", b.dataset.role === role));
  document.querySelectorAll(".role-view").forEach((v) => v.classList.toggle("active", v.id === `view-${role}`));
  renderAll();
}

window.jumpToMenu = (category) => {
  state.activeCategory = category || "All";
  saveState();
  setPageMode("app");
  setRole("customer");
};

window.jumpToRole = (role) => {
  setPageMode("app");
  setRole(role);
};

function init() {
  const tableSelect = document.getElementById("tableSelect");
  if (tableSelect) {
    tableSelect.innerHTML = "";
    Object.keys(state.sessions).forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      tableSelect.appendChild(opt);
    });
    tableSelect.value = state.activeTable;
    tableSelect.addEventListener("change", (e) => {
      state.activeTable = e.target.value;
      saveState();
      renderAll();
    });
  }

  document.querySelectorAll(".role-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setPageMode("app");
      setRole(btn.dataset.role);
    });
  });

  document.getElementById("showLandingBtn")?.addEventListener("click", () => setPageMode("landing"));
  document.getElementById("showAppBtn")?.addEventListener("click", () => setPageMode("app"));
  document.getElementById("brandHomeBtn")?.addEventListener("click", () => setPageMode("landing"));
  document.getElementById("heroOrderBtn")?.addEventListener("click", () => jumpToMenu("All"));

  document.getElementById("clearCartBtn")?.addEventListener("click", () => {
    state.cart = [];
    saveState();
    renderCart();
  });
  document.getElementById("placeOrderBtn")?.addEventListener("click", submitOrder);
  document.getElementById("payPartialBtn")?.addEventListener("click", () => makePayment(500));
  document.getElementById("payFullBtn")?.addEventListener("click", () => {
    const { balance } = getSessionBill(state.activeTable);
    if (balance > 0) makePayment(balance);
  });

  const params = new URLSearchParams(window.location.search);
  const initialRole = params.get("role") || state.activeRole || "customer";
  const initialMode = params.get("mode") === "app" || params.has("role") ? "app" : "landing";

  setRole(initialRole);
  setPageMode(initialMode, false);
}

function renderAll() {
  renderCategoryPills();
  renderMenu();
  renderCart();
  renderCustomerOrders();
  renderSessionBill();
  renderManager();
  renderKitchen();
  renderWaiter();
}

function renderCategoryPills() {
  const wrap = document.getElementById("categoryPills");
  if (!wrap) return;
  const cats = ["All", ...new Set(state.menu.map((m) => m.category))];
  wrap.innerHTML = cats
    .map((c) => `<button class="cat-btn ${state.activeCategory === c ? "active" : ""}" onclick="setCategory('${c}')">${c}</button>`)
    .join("");
}

window.setCategory = (cat) => {
  state.activeCategory = cat;
  saveState();
  renderAll();
};

function renderMenu() {
  const grid = document.getElementById("menuGrid");
  if (!grid) return;
  const filtered = state.activeCategory === "All" ? state.menu : state.menu.filter((m) => m.category === state.activeCategory);
  grid.innerHTML = filtered
    .map(
      (item) => `
      <div class="menu-item ${item.available ? "" : "unavailable"}">
        <img class="menu-img" src="${item.img}" alt="${item.name}" onerror="this.src='${FALLBACK_IMG}'" />
        <div class="menu-body">
          <div>
            <h4><span class="veg-dot" title="Pure Veg"></span>${item.name}</h4>
            <p>${item.desc}</p>
          </div>
          <div class="menu-footer">
            <span class="price">${formatINR(item.price)}</span>
            <button class="btn btn-primary btn-sm" ${item.available ? "" : "disabled"} onclick="addToCart(${item.id})">
              ${item.available ? "+ Add" : "Sold Out"}
            </button>
          </div>
        </div>
      </div>`
    )
    .join("");
}

window.addToCart = (id) => {
  const item = state.menu.find((m) => m.id === id);
  if (!item || !item.available) return;
  const existing = state.cart.find((c) => c.id === id);
  if (existing) existing.qty += 1;
  else state.cart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
  saveState();
  renderCart();
};

window.changeCartQty = (id, delta) => {
  const idx = state.cart.findIndex((c) => c.id === id);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  saveState();
  renderCart();
};

function renderCart() {
  const wrap = document.getElementById("cartItems");
  const btn = document.getElementById("placeOrderBtn");
  const subEl = document.getElementById("cartSubtotal");
  if (!wrap || !btn || !subEl) return;

  if (!state.cart.length) {
    wrap.innerHTML = `<p class="muted">Tap "+ Add" on any pure-veg dish to start a round.</p>`;
    subEl.textContent = formatINR(0);
    btn.disabled = true;
    return;
  }
  let sub = 0;
  wrap.innerHTML = state.cart
    .map((c) => {
      sub += c.price * c.qty;
      return `
      <div class="cart-row">
        <div><strong>${c.name}</strong><div class="muted">${formatINR(c.price)} each</div></div>
        <div class="qty-ctrl">
          <button class="qty-btn" onclick="changeCartQty(${c.id}, -1)">-</button>
          <span>${c.qty}</span>
          <button class="qty-btn" onclick="changeCartQty(${c.id}, 1)">+</button>
        </div>
      </div>`;
    })
    .join("");
  subEl.textContent = formatINR(sub);
  btn.disabled = false;
}

function submitOrder() {
  if (!state.cart.length) return;
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const order = {
    orderNo: `ORD-${state.nextOrderSeq++}`,
    table: state.activeTable,
    status: "Pending Manager Confirmation",
    eta: null,
    reason: "",
    createdAt: timeStr,
    items: state.cart.map((c) => ({ menuId: c.id, name: c.name, qty: c.qty, price: c.price, status: "Active" }))
  };
  state.orders.unshift(order);
  state.cart = [];
  saveState();
  notify(`Order ${order.orderNo} submitted for ${order.table}. Waiting for Manager approval.`);
  renderAll();
}

function renderCustomerOrders() {
  const wrap = document.getElementById("customerOrders");
  if (!wrap) return;
  const orders = state.orders.filter((o) => o.table === state.activeTable);
  if (!orders.length) {
    wrap.innerHTML = `<p class="muted">No orders in this session yet.</p>`;
    return;
  }
  wrap.innerHTML = orders
    .map(
      (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo}</strong><span class="badge ${badgeClass(o.status)}">${o.status}</span></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}${i.status === "Cancelled" ? " (Cancelled)" : ""}`).join(", ")}</div>
        ${o.eta ? `<div class="muted">Estimated prep: <strong>${o.eta} mins</strong></div>` : ""}
        ${o.reason ? `<div class="muted" style="color:#b91c1c">Note: ${o.reason}</div>` : ""}
      </div>`
    )
    .join("");
}

function renderSessionBill() {
  const wrap = document.getElementById("sessionBillSummary");
  if (!wrap) return;
  const b = getSessionBill(state.activeTable);
  wrap.innerHTML = `
    <div class="row"><span>Food Subtotal</span><span>${formatINR(b.subtotal)}</span></div>
    <div class="row"><span>GST (5%)</span><span>${formatINR(b.tax)}</span></div>
    <div class="row"><span>Service Charge (5%)</span><span>${formatINR(b.service)}</span></div>
    <div class="row total"><span>Total Bill</span><span>${formatINR(b.total)}</span></div>
    <div class="row"><span>Paid</span><span style="color:#059669">${formatINR(b.paid)}</span></div>
    <div class="row total"><span>Balance Due</span><span style="color:${b.balance > 0 ? "#b91c1c" : "#059669"}">${formatINR(b.balance)}</span></div>
  `;
  const payPartialBtn = document.getElementById("payPartialBtn");
  const payFullBtn = document.getElementById("payFullBtn");
  if (payPartialBtn) payPartialBtn.disabled = b.balance <= 0;
  if (payFullBtn) payFullBtn.disabled = b.balance <= 0;
}

function makePayment(amount) {
  const b = getSessionBill(state.activeTable);
  const actual = Math.min(amount, b.balance);
  if (actual <= 0) return;
  state.sessions[state.activeTable].amountPaid += actual;
  saveState();
  notify(`Recorded ${formatINR(actual)} payment for ${state.activeTable}.`);
  renderAll();
}

function renderManager() {
  const statsEl = document.getElementById("managerStats");
  const pendingEl = document.getElementById("managerPendingList");
  const menuEl = document.getElementById("managerMenuList");
  const ordersEl = document.getElementById("managerAllOrders");
  if (!statsEl || !pendingEl || !menuEl || !ordersEl) return;

  const pending = state.orders.filter((o) => o.status === "Pending Manager Confirmation");
  const activeCount = state.orders.filter((o) =>
    ["Confirmed", "Accepted", "In Progress", "Ready for Serving"].includes(o.status)
  ).length;
  const totalSales = Object.keys(state.sessions).reduce((s, t) => s + getSessionBill(t).total, 0);

  statsEl.innerHTML = `
    <div class="stat-card"><span>Pending Approval</span><strong>${pending.length}</strong></div>
    <div class="stat-card"><span>In Kitchen / Ready</span><strong>${activeCount}</strong></div>
    <div class="stat-card"><span>Total Orders</span><strong>${state.orders.length}</strong></div>
    <div class="stat-card"><span>Session Billing</span><strong>${formatINR(totalSales)}</strong></div>
  `;

  pendingEl.innerHTML = pending.length
    ? pending
        .map(
          (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo} • ${o.table}</strong><span class="muted">${o.createdAt}</span></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
        <div class="order-actions">
          <button class="btn btn-success btn-sm" onclick="managerAction('${o.orderNo}', 'approve')">Approve</button>
          <button class="btn btn-danger btn-sm" onclick="managerAction('${o.orderNo}', 'reject')">Reject</button>
        </div>
      </div>`
        )
        .join("")
    : `<p class="muted">No pending orders.</p>`;

  menuEl.innerHTML = state.menu
    .map(
      (m) => `
    <div class="menu-toggle-row">
      <div><strong>${m.name}</strong> <span class="muted">(${formatINR(m.price)})</span></div>
      <button class="btn btn-sm ${m.available ? "btn-outline" : "btn-success"}" onclick="toggleMenu(${m.id})">
        ${m.available ? "Mark Sold Out" : "Mark Available"}
      </button>
    </div>`
    )
    .join("");

  ordersEl.innerHTML = `
    <table>
      <thead><tr><th>Order</th><th>Dining Spot</th><th>Items</th><th>Status</th><th>Subtotal</th></tr></thead>
      <tbody>
        ${state.orders
          .map(
            (o) => `
          <tr>
            <td><strong>${o.orderNo}</strong></td>
            <td>${o.table}</td>
            <td>${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td>
            <td><span class="badge ${badgeClass(o.status)}">${o.status}</span></td>
            <td>${formatINR(getOrderSubtotal(o))}</td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

window.managerAction = (orderNo, action) => {
  const o = state.orders.find((x) => x.orderNo === orderNo);
  if (!o) return;
  if (action === "approve") {
    o.status = "Confirmed";
    notify(`${o.orderNo} approved for Kitchen.`);
  } else {
    const reason = prompt("Reason for rejection:", "Please verify with staff");
    if (reason === null) return;
    o.status = "Rejected";
    o.reason = reason || "Rejected by Manager";
    notify(`${o.orderNo} rejected.`);
  }
  saveState();
  renderAll();
};

window.toggleMenu = (id) => {
  const item = state.menu.find((m) => m.id === id);
  if (!item) return;
  item.available = !item.available;
  saveState();
  notify(`${item.name} is now ${item.available ? "Available" : "Sold Out"}.`);
  renderAll();
};

function renderKitchen() {
  const confirmedEl = document.getElementById("kitchenConfirmed");
  const activeEl = document.getElementById("kitchenActive");
  const readyEl = document.getElementById("kitchenReady");
  if (!confirmedEl || !activeEl || !readyEl) return;

  const confirmed = state.orders.filter((o) => o.status === "Confirmed");
  const active = state.orders.filter((o) => ["Accepted", "In Progress"].includes(o.status));
  const ready = state.orders.filter((o) => o.status === "Ready for Serving");

  confirmedEl.innerHTML = confirmed.length
    ? confirmed
        .map(
          (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo} • ${o.table}</strong></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
        <div class="order-actions">
          <input type="number" min="5" max="90" value="15" id="eta-${o.orderNo}" class="eta-input" />
          <button class="btn btn-info btn-sm" onclick="kitchenAccept('${o.orderNo}')">Accept & ETA</button>
          <button class="btn btn-danger btn-sm" onclick="kitchenCancel('${o.orderNo}')">Cancel</button>
        </div>
      </div>`
        )
        .join("")
    : `<p class="muted">No confirmed orders waiting.</p>`;

  activeEl.innerHTML = active.length
    ? active
        .map(
          (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo} • ${o.table}</strong><span class="badge ${badgeClass(o.status)}">${o.status}</span></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
        <div class="muted">ETA: ${o.eta || 15} mins</div>
        <div class="order-actions">
          ${o.status === "Accepted" ? `<button class="btn btn-primary btn-sm" onclick="kitchenStatus('${o.orderNo}', 'In Progress')">Start Prep</button>` : ""}
          <button class="btn btn-success btn-sm" onclick="kitchenStatus('${o.orderNo}', 'Ready for Serving')">Mark Ready</button>
        </div>
      </div>`
        )
        .join("")
    : `<p class="muted">Nothing in preparation.</p>`;

  readyEl.innerHTML = ready.length
    ? ready
        .map(
          (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo} • ${o.table}</strong><span class="badge badge-ready">Ready</span></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
        <div class="muted">Ready for waiter pickup</div>
      </div>`
        )
        .join("")
    : `<p class="muted">No orders ready right now.</p>`;
}

window.kitchenAccept = (orderNo) => {
  const o = state.orders.find((x) => x.orderNo === orderNo);
  if (!o) return;
  const etaInput = document.getElementById(`eta-${orderNo}`);
  const etaVal = parseInt(etaInput?.value, 10) || 15;
  o.status = "Accepted";
  o.eta = etaVal;
  saveState();
  notify(`${o.orderNo} accepted (ETA: ${etaVal} mins).`);
  renderAll();
};

window.kitchenStatus = (orderNo, status) => {
  const o = state.orders.find((x) => x.orderNo === orderNo);
  if (!o) return;
  o.status = status;
  saveState();
  notify(`${o.orderNo} → ${status}.`);
  renderAll();
};

window.kitchenCancel = (orderNo) => {
  const o = state.orders.find((x) => x.orderNo === orderNo);
  if (!o) return;
  const reason = prompt("Cancellation reason:", "Ingredient sold out");
  if (reason === null) return;
  o.status = "Cancelled";
  o.reason = reason || "Cancelled by Kitchen";
  saveState();
  notify(`${o.orderNo} cancelled; bill recalculated.`);
  renderAll();
};

function renderWaiter() {
  const readyEl = document.getElementById("waiterReadyList");
  const deliveredEl = document.getElementById("waiterDeliveredList");
  if (!readyEl || !deliveredEl) return;

  const ready = state.orders.filter((o) => o.status === "Ready for Serving");
  const delivered = state.orders.filter((o) => o.status === "Served / Delivered");

  readyEl.innerHTML = ready.length
    ? ready
        .map(
          (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo} • ${o.table}</strong><span class="badge badge-ready">Ready</span></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
        <div class="order-actions"><button class="btn btn-success btn-sm" onclick="markDelivered('${o.orderNo}')">Mark Served</button></div>
      </div>`
        )
        .join("")
    : `<p class="muted">No orders waiting for delivery.</p>`;

  deliveredEl.innerHTML = delivered.length
    ? delivered
        .map(
          (o) => `
      <div class="order-card">
        <div class="order-card-head"><strong>${o.orderNo} • ${o.table}</strong><span class="badge badge-served">Served</span></div>
        <div class="order-items-mini">${o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
      </div>`
        )
        .join("")
    : `<p class="muted">No delivered orders yet.</p>`;
}

window.markDelivered = (orderNo) => {
  const o = state.orders.find((x) => x.orderNo === orderNo);
  if (!o) return;
  o.status = "Served / Delivered";
  saveState();
  notify(`${o.orderNo} served to ${o.table}.`);
  renderAll();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}