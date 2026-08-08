const STORAGE_KEY = "vkusvill_cart";
const ALL_PRODUCTS = CATEGORIES.flatMap((c) => c.items);
const TABS = [{ key: "all", label: "Все", items: ALL_PRODUCTS }, ...CATEGORIES];

let cart = loadFromLocalStorage();
let searchTerm = "";
let currentCategoryKey = TABS[0].key;

const productGrid = document.getElementById("productGrid");
const categoryTitle = document.getElementById("categoryTitle");
const tabsEl = document.getElementById("tabs");
const cartItemsEl = document.getElementById("cartItems");
const cartEmptyEl = document.getElementById("cartEmpty");
const cartTotalEl = document.getElementById("cartTotal");
const cartCountEl = document.getElementById("cartCount");
const searchInput = document.getElementById("searchInput");
const cartEl = document.getElementById("cart");
const cartToggle = document.getElementById("cartToggle");
const cartClose = document.getElementById("cartClose");
const cartOverlay = document.getElementById("cartOverlay");
const openAllOverlay = document.getElementById("openAllOverlay");
const openAllModal = document.getElementById("openAllModal");
const openAllModalClose = document.getElementById("openAllModalClose");
const openAllLinksEl = document.getElementById("openAllLinks");

function findProduct(id) {
  return ALL_PRODUCTS.find((p) => p.id === id);
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function addToCart(productId) {
  const key = String(productId);
  if (cart[key]) {
    cart[key].quantity += 1;
  } else {
    cart[key] = { id: productId, quantity: 1 };
  }
  saveToLocalStorage();
  renderCart();
}

function removeFromCart(productId) {
  delete cart[String(productId)];
  saveToLocalStorage();
  renderCart();
}

function updateQuantity(productId, newQuantity) {
  const key = String(productId);
  if (newQuantity <= 0) {
    removeFromCart(productId);
    return;
  }
  if (cart[key]) {
    cart[key].quantity = newQuantity;
    saveToLocalStorage();
    renderCart();
  }
}

function calculateTotal() {
  return Object.values(cart).reduce((sum, entry) => {
    const product = findProduct(entry.id);
    return sum + (product ? product.price * entry.quantity : 0);
  }, 0);
}

function openAllInVkusVill() {
  const entries = Object.values(cart);
  if (entries.length === 0) return;
  openAllLinksEl.innerHTML = "";

  entries.forEach((entry) => {
    const product = findProduct(entry.id);
    if (!product) return;
    const link = document.createElement("a");
    link.className = "modal-link";
    link.href = product.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.innerHTML = `<span>${product.name} ×${entry.quantity}</span><span class="modal-link-arrow">Открыть →</span>`;
    openAllLinksEl.appendChild(link);
  });

  openAllOverlay.classList.add("open");
  openAllModal.classList.add("open");
}

function closeOpenAllModal() {
  openAllOverlay.classList.remove("open");
  openAllModal.classList.remove("open");
}

function copyCartToText() {
  const lines = Object.values(cart).map((entry) => {
    const product = findProduct(entry.id);
    if (!product) return "";
    return `${product.name} ×${entry.quantity} — ${product.price * entry.quantity} ₽`;
  });
  const total = calculateTotal();
  const text = `${lines.join("\n")}\n\nИтого: ${total} ₽`;
  navigator.clipboard.writeText(text);
}

function formatPrice(price) {
  return price ? `${price} ₽` : "скоро";
}

function renderTabs() {
  tabsEl.innerHTML = "";
  TABS.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "tab" + (cat.key === currentCategoryKey ? " active" : "");
    btn.textContent = `${cat.label} (${cat.items.length})`;
    btn.addEventListener("click", () => {
      currentCategoryKey = cat.key;
      renderTabs();
      renderProducts();
    });
    tabsEl.appendChild(btn);
  });
}

function createProductCard(product) {
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `
    ${
      product.image
        ? `<img class="card-image" src="${product.image}" alt="${product.name}" onerror="this.replaceWith(Object.assign(document.createElement('div'), {className: 'card-image-placeholder', textContent: '🍽️'}))">`
        : `<div class="card-image-placeholder">🍽️</div>`
    }
    <div class="card-body">
      <div class="card-name">${product.name}</div>
      ${product.note ? `<div class="card-note">${product.note}</div>` : ""}
      ${product.recommendation ? `<div class="card-recommendation">📌 ${product.recommendation}</div>` : ""}
      <div class="card-footer">
        <span class="card-price">${formatPrice(product.price)}</span>
        <button class="card-add" data-id="${product.id}">+ В корзину</button>
      </div>
    </div>
  `;

  card.addEventListener("click", () => window.open(product.url, "_blank"));

  const addBtn = card.querySelector(".card-add");
  addBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    addToCart(product.id);
    addBtn.classList.remove("added");
    void addBtn.offsetWidth;
    addBtn.classList.add("added");
  });

  return card;
}

function buildGrid(items) {
  const grid = document.createElement("div");
  grid.className = "grid";
  items.forEach((product) => grid.appendChild(createProductCard(product)));
  return grid;
}

function renderProducts() {
  const activeTab = TABS.find((c) => c.key === currentCategoryKey);
  categoryTitle.textContent = activeTab.label;

  const term = searchTerm.trim().toLowerCase();
  productGrid.innerHTML = "";

  if (currentCategoryKey === "all") {
    let anyResults = false;
    CATEGORIES.forEach((cat) => {
      const filtered = cat.items.filter((p) => p.name.toLowerCase().includes(term));
      if (filtered.length === 0) return;
      anyResults = true;

      const section = document.createElement("div");
      section.className = "category-section";

      const heading = document.createElement("h3");
      heading.className = "category-section-title";
      heading.textContent = `${cat.label} (${filtered.length})`;
      section.appendChild(heading);

      section.appendChild(buildGrid(filtered));
      productGrid.appendChild(section);
    });

    if (!anyResults) {
      productGrid.innerHTML = `<div class="no-results">Ничего не найдено</div>`;
    }
    return;
  }

  const filtered = activeTab.items.filter((p) => p.name.toLowerCase().includes(term));
  if (filtered.length === 0) {
    productGrid.innerHTML = `<div class="no-results">Ничего не найдено</div>`;
    return;
  }
  productGrid.appendChild(buildGrid(filtered));
}

function renderCart() {
  const entries = Object.values(cart);
  cartItemsEl.innerHTML = "";
  cartEmptyEl.style.display = entries.length === 0 ? "block" : "none";

  entries.forEach((entry) => {
    const product = findProduct(entry.id);
    if (!product) return;

    const item = document.createElement("div");
    item.className = "cart-item";
    item.innerHTML = `
      <div class="cart-item-name">${product.name} <span>×${entry.quantity}</span></div>
      <div class="cart-item-row">
        <div class="qty-controls">
          <button class="qty-btn" data-action="dec">-</button>
          <span class="qty-value">${entry.quantity}</span>
          <button class="qty-btn" data-action="inc">+</button>
        </div>
        <div>
          <span class="cart-item-price">${product.price * entry.quantity} ₽</span>
          <button class="cart-item-remove" data-action="remove">✕</button>
        </div>
      </div>
    `;

    item.querySelector('[data-action="dec"]').addEventListener("click", () =>
      updateQuantity(product.id, entry.quantity - 1)
    );
    item.querySelector('[data-action="inc"]').addEventListener("click", () =>
      updateQuantity(product.id, entry.quantity + 1)
    );
    item.querySelector('[data-action="remove"]').addEventListener("click", () =>
      removeFromCart(product.id)
    );

    cartItemsEl.appendChild(item);
  });

  const total = calculateTotal();
  cartTotalEl.textContent = total;
  const count = entries.reduce((sum, e) => sum + e.quantity, 0);
  cartCountEl.textContent = count;
}

searchInput.addEventListener("input", (e) => {
  searchTerm = e.target.value;
  renderProducts();
});

document.getElementById("clearCartBtn").addEventListener("click", () => {
  cart = {};
  saveToLocalStorage();
  renderCart();
});

document.getElementById("openAllBtn").addEventListener("click", openAllInVkusVill);
document.getElementById("copyCartBtn").addEventListener("click", copyCartToText);

function openCartPanel() {
  cartEl.classList.add("open");
  document.body.classList.add("cart-open");
}
function closeCartPanel() {
  cartEl.classList.remove("open");
  document.body.classList.remove("cart-open");
}

cartToggle.addEventListener("click", openCartPanel);
cartClose.addEventListener("click", closeCartPanel);
cartOverlay.addEventListener("click", closeCartPanel);

openAllModalClose.addEventListener("click", closeOpenAllModal);
openAllOverlay.addEventListener("click", closeOpenAllModal);

renderTabs();
renderProducts();
renderCart();
