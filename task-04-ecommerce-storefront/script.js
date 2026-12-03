const STORE_API = 'https://fakestoreapi.com/products';
const FX_INR = 84;
const TAX_GST = 0.18;
const FLAT_SHIPPING = 99;

const KEY_CART = 'novacart_store_cart_v1';
const KEY_WISH = 'novacart_store_wish_v1';

const store = {
  catalog: [],
  cart: JSON.parse(localStorage.getItem(KEY_CART) || '[]'),
  wishlist: JSON.parse(localStorage.getItem(KEY_WISH) || '[]'),
  activeCategory: 'all',
  searchTerm: '',
  sortOrder: 'featured',
  wishlistFilter: false,
};

const ui = {
  headerBar: document.getElementById('headerBar'),
  searchBox: document.getElementById('searchBox'),
  clearInputBtn: document.getElementById('clearInputBtn'),
  categoryNavBar: document.getElementById('categoryNavBar'),
  navDrawerToggle: document.getElementById('navDrawerToggle'),
  wishlistViewBtn: document.getElementById('wishlistViewBtn'),
  wishBadge: document.getElementById('wishBadge'),
  cartCountPill: document.getElementById('cartCountPill'),
  cartOpenBtn: document.getElementById('cartOpenBtn'),
  cartCloseBtn: document.getElementById('cartCloseBtn'),
  drawerShade: document.getElementById('drawerShade'),
  cartPanel: document.getElementById('cartPanel'),
  panelCountBadge: document.getElementById('panelCountBadge'),
  emptyCartBox: document.getElementById('emptyCartBox'),
  emptyShopBtn: document.getElementById('emptyShopBtn'),
  cartList: document.getElementById('cartList'),
  orderSummaryBox: document.getElementById('orderSummaryBox'),
  valSubtotal: document.getElementById('valSubtotal'),
  valGst: document.getElementById('valGst'),
  valShipping: document.getElementById('valShipping'),
  valGrandTotal: document.getElementById('valGrandTotal'),
  checkoutTriggerBtn: document.getElementById('checkoutTriggerBtn'),
  checkoutOverlay: document.getElementById('checkoutOverlay'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  checkoutStepForm: document.getElementById('checkoutStepForm'),
  checkoutStepSuccess: document.getElementById('checkoutStepSuccess'),
  orderSubmitForm: document.getElementById('orderSubmitForm'),
  modalFinalTotal: document.getElementById('modalFinalTotal'),
  deliveryWindowText: document.getElementById('deliveryWindowText'),
  postOrderContinueBtn: document.getElementById('postOrderContinueBtn'),
  sectionHeading: document.getElementById('sectionHeading'),
  itemTotalLabel: document.getElementById('itemTotalLabel'),
  sortDropdown: document.getElementById('sortDropdown'),
  skeletonContainer: document.getElementById('skeletonContainer'),
  productsContainer: document.getElementById('productsContainer'),
  errorView: document.getElementById('errorView'),
  errorDetail: document.getElementById('errorDetail'),
  retryApiBtn: document.getElementById('retryApiBtn'),
  emptyFilterView: document.getElementById('emptyFilterView'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  toastDock: document.getElementById('toastDock'),
};

function formatCurrency(num) {
  return '₹' + num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function pushToast(text) {
  const note = document.createElement('div');
  note.className = 'toast-item';
  note.textContent = text;
  ui.toastDock.appendChild(note);
  setTimeout(() => note.remove(), 2600);
}

function animatePill(el) {
  el.classList.remove('pulse');
  void el.offsetWidth;
  el.classList.add('pulse');
  setTimeout(() => el.classList.remove('pulse'), 240);
}

function saveLocal() {
  localStorage.setItem(KEY_CART, JSON.stringify(store.cart));
  localStorage.setItem(KEY_WISH, JSON.stringify(store.wishlist));
}

async function initStore() {
  ui.skeletonContainer.classList.remove('hidden');
  ui.productsContainer.classList.add('hidden');
  ui.errorView.classList.add('hidden');
  ui.emptyFilterView.classList.add('hidden');

  try {
    const res = await fetch(STORE_API);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = await res.json();

    store.catalog = list.map((p) => {
      const priceInr = Number((p.price * FX_INR).toFixed(2));
      const discount = p.id % 3 === 0 ? 20 : p.id % 2 === 0 ? 15 : 0;
      const oldPrice = discount ? Number((priceInr / (1 - discount / 100)).toFixed(2)) : null;
      return { ...p, priceInr, discount, oldPrice };
    });

    ui.skeletonContainer.classList.add('hidden');
    refreshCatalog();
  } catch (err) {
    ui.skeletonContainer.classList.add('hidden');
    ui.errorDetail.textContent = `Unable to reach FakeStoreAPI (${err.message}).`;
    ui.errorView.classList.remove('hidden');
    ui.itemTotalLabel.textContent = 'Offline';
  }
}

function buildStars(rate) {
  const full = Math.round(rate || 4);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

function refreshCatalog() {
  let view = [...store.catalog];

  if (store.wishlistFilter) {
    view = view.filter((p) => store.wishlist.includes(p.id));
  } else if (store.activeCategory !== 'all') {
    view = view.filter((p) => p.category.toLowerCase() === store.activeCategory.toLowerCase());
  }

  if (store.searchTerm.trim()) {
    const q = store.searchTerm.trim().toLowerCase();
    view = view.filter(
      (p) => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }

  if (store.sortOrder === 'price-asc') view.sort((a, b) => a.priceInr - b.priceInr);
  if (store.sortOrder === 'price-desc') view.sort((a, b) => b.priceInr - a.priceInr);
  if (store.sortOrder === 'rating-desc') view.sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));
  if (store.sortOrder === 'newest') view.sort((a, b) => b.id - a.id);

  ui.itemTotalLabel.textContent = `${view.length} ${view.length === 1 ? 'item' : 'items'}`;

  if (!view.length) {
    ui.productsContainer.classList.add('hidden');
    ui.emptyFilterView.classList.remove('hidden');
    return;
  }

  ui.emptyFilterView.classList.add('hidden');
  ui.productsContainer.classList.remove('hidden');

  ui.productsContainer.innerHTML = view
    .map((item) => {
      const liked = store.wishlist.includes(item.id);
      const rate = item.rating?.rate ?? 4.5;
      const reviews = item.rating?.count ?? 110;
      const titleSafe = item.title.replace(/"/g, '&quot;');

      return `
      <article class="prod-card">
        <div class="card-overlay-top">
          ${item.discount ? `<span class="off-pill">-${item.discount}% OFF</span>` : ''}
          <button type="button" class="wish-icon-btn ${liked ? 'liked' : ''}" data-wish-id="${item.id}" aria-label="Toggle Wishlist">
            ${liked ? '♥' : '♡'}
          </button>
        </div>
        <div class="img-stage">
          <img src="${item.image}" alt="${titleSafe}" loading="lazy" />
        </div>
        <div>
          <span class="prod-cat">${item.category}</span>
          <h3 class="prod-title" title="${titleSafe}">${item.title}</h3>
          <div class="prod-stars">${buildStars(rate)} ${rate.toFixed(1)} <span>(${reviews} reviews)</span></div>
        </div>
        <div class="prod-bottom">
          <div>
            <span class="price-main">${formatCurrency(item.priceInr)}</span>
            ${item.oldPrice ? `<span class="price-strike">${formatCurrency(item.oldPrice)}</span>` : ''}
          </div>
          <button type="button" class="btn-gradient cart-add-btn ripple-target" data-add-id="${item.id}">Add to Cart</button>
        </div>
      </article>`;
    })
    .join('');
}

function addProductToCart(id) {
  const found = store.catalog.find((p) => p.id === id);
  if (!found) return;

  const existing = store.cart.find((c) => c.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    store.cart.push({ id: found.id, title: found.title, priceInr: found.priceInr, image: found.image, qty: 1 });
  }

  saveLocal();
  renderCart(true);
  pushToast('Added to your NovaCart bag');
}

function adjustCartQty(id, step) {
  const idx = store.cart.findIndex((c) => c.id === id);
  if (idx === -1) return;
  store.cart[idx].qty += step;
  if (store.cart[idx].qty <= 0) store.cart.splice(idx, 1);
  saveLocal();
  renderCart(false);
}

function removeFromCart(id) {
  store.cart = store.cart.filter((c) => c.id !== id);
  saveLocal();
  renderCart(false);
  pushToast('Removed item from cart');
}

function getOrderBreakdown() {
  const subtotal = store.cart.reduce((acc, item) => acc + item.priceInr * item.qty, 0);
  const gst = subtotal * TAX_GST;
  const shipping = subtotal > 0 ? FLAT_SHIPPING : 0;
  const grandTotal = subtotal + gst + shipping;
  return { subtotal, gst, shipping, grandTotal };
}

function renderCart(animate) {
  const units = store.cart.reduce((acc, item) => acc + item.qty, 0);
  ui.cartCountPill.textContent = units;
  ui.panelCountBadge.textContent = units;
  ui.wishBadge.textContent = store.wishlist.length;
  if (animate) animatePill(ui.cartCountPill);

  if (!store.cart.length) {
    ui.emptyCartBox.classList.remove('hidden');
    ui.cartList.classList.add('hidden');
    ui.orderSummaryBox.classList.add('hidden');
    return;
  }

  ui.emptyCartBox.classList.add('hidden');
  ui.cartList.classList.remove('hidden');
  ui.orderSummaryBox.classList.remove('hidden');

  ui.cartList.innerHTML = store.cart
    .map(
      (item) => `
      <div class="bag-item">
        <div class="bag-thumb"><img src="${item.image}" alt="${item.title.replace(/"/g, '&quot;')}" /></div>
        <div class="bag-details">
          <div class="bag-top">
            <span class="bag-name">${item.title}</span>
            <button type="button" class="rm-btn" data-remove-id="${item.id}">Remove</button>
          </div>
          <div class="bag-bottom">
            <span class="bag-price">${formatCurrency(item.priceInr * item.qty)}</span>
            <div class="qty-box">
              <button type="button" data-qty-id="${item.id}" data-step="-1">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty-id="${item.id}" data-step="1">+</button>
            </div>
          </div>
        </div>
      </div>`
    )
    .join('');

  const { subtotal, gst, shipping, grandTotal } = getOrderBreakdown();
  ui.valSubtotal.textContent = formatCurrency(subtotal);
  ui.valGst.textContent = formatCurrency(gst);
  ui.valShipping.textContent = formatCurrency(shipping);
  ui.valGrandTotal.textContent = formatCurrency(grandTotal);
  ui.modalFinalTotal.textContent = formatCurrency(grandTotal);
}

function toggleSavedItem(id) {
  const i = store.wishlist.indexOf(id);
  if (i === -1) {
    store.wishlist.push(id);
    pushToast('Added to Wishlist');
  } else {
    store.wishlist.splice(i, 1);
    pushToast('Removed from Wishlist');
  }
  saveLocal();
  ui.wishBadge.textContent = store.wishlist.length;
  animatePill(ui.wishBadge);
  refreshCatalog();
}

function toggleCartDrawer(show) {
  ui.drawerShade.classList.toggle('hidden', !show);
  ui.cartPanel.classList.toggle('open', show);
  ui.cartPanel.setAttribute('aria-hidden', String(!show));
}

function computeDeliveryRange() {
  const from = new Date();
  from.setDate(from.getDate() + 3);
  const to = new Date();
  to.setDate(to.getDate() + 5);
  const opt = { month: 'short', day: 'numeric' };
  return `${from.toLocaleDateString('en-IN', opt)} – ${to.toLocaleDateString('en-IN', opt)}`;
}

window.addEventListener('scroll', () => {
  ui.headerBar.classList.toggle('stuck', window.scrollY > 18);
});

ui.searchBox.addEventListener('input', (e) => {
  store.searchTerm = e.target.value;
  ui.clearInputBtn.classList.toggle('hidden', !store.searchTerm);
  refreshCatalog();
});

ui.clearInputBtn.addEventListener('click', () => {
  store.searchTerm = '';
  ui.searchBox.value = '';
  ui.clearInputBtn.classList.add('hidden');
  refreshCatalog();
});

ui.categoryNavBar.addEventListener('click', (e) => {
  const pill = e.target.closest('.cat-pill');
  if (!pill) return;
  store.wishlistFilter = false;
  ui.wishlistViewBtn.classList.remove('active');
  store.activeCategory = pill.dataset.category;
  ui.categoryNavBar.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('active'));
  pill.classList.add('active');
  ui.sectionHeading.textContent = pill.textContent;
  ui.categoryNavBar.classList.remove('open');
  refreshCatalog();
});

ui.navDrawerToggle.addEventListener('click', () => {
  const open = ui.categoryNavBar.classList.toggle('open');
  ui.navDrawerToggle.setAttribute('aria-expanded', String(open));
});

ui.wishlistViewBtn.addEventListener('click', () => {
  store.wishlistFilter = !store.wishlistFilter;
  ui.wishlistViewBtn.classList.toggle('active', store.wishlistFilter);
  ui.sectionHeading.textContent = store.wishlistFilter ? 'Saved Wishlist' : 'All Products';
  refreshCatalog();
});

ui.sortDropdown.addEventListener('change', (e) => {
  store.sortOrder = e.target.value;
  refreshCatalog();
});

ui.productsContainer.addEventListener('click', (e) => {
  const addBtn = e.target.closest('[data-add-id]');
  if (addBtn) return addProductToCart(Number(addBtn.dataset.addId));
  const wishBtn = e.target.closest('[data-wish-id]');
  if (wishBtn) toggleSavedItem(Number(wishBtn.dataset.wishId));
});

ui.cartList.addEventListener('click', (e) => {
  const qtyBtn = e.target.closest('[data-qty-id]');
  if (qtyBtn) return adjustCartQty(Number(qtyBtn.dataset.qtyId), Number(qtyBtn.dataset.step));
  const rmBtn = e.target.closest('[data-remove-id]');
  if (rmBtn) removeFromCart(Number(rmBtn.dataset.removeId));
});

ui.cartOpenBtn.addEventListener('click', () => toggleCartDrawer(true));
ui.cartCloseBtn.addEventListener('click', () => toggleCartDrawer(false));
ui.drawerShade.addEventListener('click', () => toggleCartDrawer(false));
ui.emptyShopBtn.addEventListener('click', () => toggleCartDrawer(false));

ui.checkoutTriggerBtn.addEventListener('click', () => {
  ui.modalFinalTotal.textContent = formatCurrency(getOrderBreakdown().grandTotal);
  ui.checkoutStepForm.classList.remove('hidden');
  ui.checkoutStepSuccess.classList.add('hidden');
  toggleCartDrawer(false);
  ui.checkoutOverlay.classList.remove('hidden');
});

ui.modalCloseBtn.addEventListener('click', () => ui.checkoutOverlay.classList.add('hidden'));

ui.orderSubmitForm.addEventListener('submit', (e) => {
  e.preventDefault();
  ui.deliveryWindowText.textContent = computeDeliveryRange();
  ui.checkoutStepForm.classList.add('hidden');
  ui.checkoutStepSuccess.classList.remove('hidden');
  store.cart = [];
  saveLocal();
  renderCart(false);
  ui.orderSubmitForm.reset();
});

ui.postOrderContinueBtn.addEventListener('click', () => ui.checkoutOverlay.classList.add('hidden'));
ui.retryApiBtn.addEventListener('click', initStore);

ui.clearFiltersBtn.addEventListener('click', () => {
  store.activeCategory = 'all';
  store.searchTerm = '';
  store.wishlistFilter = false;
  ui.searchBox.value = '';
  ui.clearInputBtn.classList.add('hidden');
  ui.wishlistViewBtn.classList.remove('active');
  ui.categoryNavBar.querySelectorAll('.cat-pill').forEach((p, idx) => p.classList.toggle('active', idx === 0));
  ui.sectionHeading.textContent = 'All Products';
  refreshCatalog();
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.ripple-target');
  if (!btn) return;
  const dot = document.createElement('span');
  const d = Math.max(btn.clientWidth, btn.clientHeight);
  const r = btn.getBoundingClientRect();
  dot.style.width = dot.style.height = `${d}px`;
  dot.style.left = `${e.clientX - r.left - d / 2}px`;
  dot.style.top = `${e.clientY - r.top - d / 2}px`;
  dot.className = 'ripple-dot';
  btn.querySelector('.ripple-dot')?.remove();
  btn.appendChild(dot);
});

renderCart(false);
initStore();