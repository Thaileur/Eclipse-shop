const money = (cents) => new Intl.NumberFormat("fr-FR", {
  style: "currency", currency: "EUR"
}).format(cents / 100);

let products = [];
let cart = JSON.parse(localStorage.getItem("atelier-cart") || "[]");

const grid = document.getElementById("product-grid");
const drawer = document.getElementById("cart-drawer");
const overlay = document.getElementById("cart-overlay");
const cartItems = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const checkoutButton = document.getElementById("checkout-button");
const cartMessage = document.getElementById("cart-message");

document.getElementById("year").textContent = new Date().getFullYear();

function saveCart() {
  localStorage.setItem("atelier-cart", JSON.stringify(cart));
  renderCart();
}

function openCart() {
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
}
function closeCart() {
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
}

document.getElementById("open-cart").addEventListener("click", openCart);
document.getElementById("close-cart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);

function renderProducts() {
  grid.innerHTML = products.map(product => `
    <article class="product-card">
      <div class="product-art ${product.color}" aria-hidden="true">${product.emoji}</div>
      <div class="product-info">
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.description)}</p>
        <div class="product-actions">
          <span class="product-price">${money(product.price)}</span>
          <button class="add-button" data-add="${escapeHtml(product.id)}">Ajouter au panier +</button>
        </div>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll("[data-add]").forEach(button => {
    button.addEventListener("click", () => addToCart(button.dataset.add));
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const item = cart.find(row => row.id === id);
  if (item) {
    if (item.quantity >= 10) return;
    item.quantity += 1;
  } else {
    cart.push({ id, quantity: 1 });
  }
  saveCart();
  openCart();
}

function changeQuantity(id, amount) {
  const item = cart.find(row => row.id === id);
  if (!item) return;
  item.quantity += amount;
  if (item.quantity <= 0) cart = cart.filter(row => row.id !== id);
  if (item.quantity > 10) item.quantity = 10;
  saveCart();
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = count;
  const detailed = cart.map(item => ({
    ...item, product: products.find(p => p.id === item.id)
  })).filter(item => item.product);

  const total = detailed.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  cartTotal.textContent = money(total);
  checkoutButton.disabled = detailed.length === 0;

  if (!detailed.length) {
    cartItems.innerHTML = '<p class="secure-note">Ton panier est encore vide.</p>';
    return;
  }

  cartItems.innerHTML = detailed.map(item => `
    <div class="cart-row">
      <div class="cart-emoji">${item.product.emoji}</div>
      <div>
        <h3>${escapeHtml(item.product.name)}</h3>
        <small>${money(item.product.price)}</small>
        <div class="quantity">
          <button data-minus="${item.id}" aria-label="Retirer un article">−</button>
          <span>${item.quantity}</span>
          <button data-plus="${item.id}" aria-label="Ajouter un article">+</button>
        </div>
      </div>
      <button class="remove-button" data-remove="${item.id}">Supprimer</button>
    </div>
  `).join("");

  cartItems.querySelectorAll("[data-minus]").forEach(b =>
    b.addEventListener("click", () => changeQuantity(b.dataset.minus, -1)));
  cartItems.querySelectorAll("[data-plus]").forEach(b =>
    b.addEventListener("click", () => changeQuantity(b.dataset.plus, 1)));
  cartItems.querySelectorAll("[data-remove]").forEach(b =>
    b.addEventListener("click", () => {
      cart = cart.filter(item => item.id !== b.dataset.remove);
      saveCart();
    }));
}

checkoutButton.addEventListener("click", async () => {
  cartMessage.textContent = "";
  checkoutButton.disabled = true;
  checkoutButton.textContent = "Préparation du paiement…";

  try {
    const response = await fetch("/api/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cart })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Erreur de paiement.");
    if (!data.url) throw new Error("Lien de paiement manquant.");
    window.location.href = data.url;
  } catch (error) {
    cartMessage.textContent = error.message;
    checkoutButton.disabled = false;
    checkoutButton.innerHTML = 'Passer au paiement <span>→</span>';
  }
});

async function init() {
  try {
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Impossible de charger les produits.");
    products = await response.json();
    renderProducts();
    // Nettoie les anciennes entrées de panier qui ne sont plus au catalogue.
    cart = cart.filter(item => products.some(p => p.id === item.id));
    saveCart();
  } catch (error) {
    grid.textContent = error.message;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("payment") === "cancelled") {
    openCart();
    cartMessage.textContent = "Paiement annulé : tes articles sont toujours dans le panier.";
    window.history.replaceState({}, "", "/");
  }
}

init();
