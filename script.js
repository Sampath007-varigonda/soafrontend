const AUTO_UPDATE_SECONDS = 15;

const restaurants = [
  {
    name: "Paradise Biryani",
    category: "Biryani",
    food: "Chicken Biryani",
    price: 250,
    image:
      "https://images.unsplash.com/photo-1563379091339-03246963d96c?w=500&q=65",
  },
  {
    name: "Pizza Palace",
    category: "Pizza",
    food: "Cheese Pizza",
    price: 299,
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=65",
  },
  {
    name: "Burger House",
    category: "Burger",
    food: "Classic Burger",
    price: 149,
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=65",
  },
  {
    name: "Sweet Treats",
    category: "Dessert",
    food: "Chocolate Cake",
    price: 120,
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=65",
  },
  {
    name: "Royal Biryani",
    category: "Biryani",
    food: "Mutton Biryani",
    price: 320,
    image:
      "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=500&q=65",
  },
  {
    name: "Italian Pizza",
    category: "Pizza",
    food: "Margherita Pizza",
    price: 199,
    image:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=65",
  },
  {
    name: "Morning Cafe",
    category: "Breakfast",
    food: "Idli",
    price: 40,
    image:
      "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=65",
  },
  {
    name: "Dosa Corner",
    category: "Breakfast",
    food: "Masala Dosa",
    price: 80,
    image:
      "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=500&q=65",
  },
  {
    name: "Breakfast Hub",
    category: "Breakfast",
    food: "Poori",
    price: 60,
    image:
      "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=65",
  },
];

const orderStages = [
  "Order Placed",
  "Order Packed",
  "Handed to Delivery Partner",
  "On the Way",
  "Order Received",
];

const stageMessages = [
  "Your order has been placed successfully.",
  "Your food is packed and ready.",
  "Your order has been handed to the delivery partner.",
  "Your order is on the way.",
  "Your order has been delivered successfully.",
];

let cart = [];
let orders = [];
let latestOrderId = null;
const orderTimers = new Map();

const $ = (id) => document.getElementById(id);

function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

function openModal(id) {
  $(id).style.display = "flex";
}

function closeModal(id) {
  $(id).style.display = "none";
}

/* RESTAURANTS */

function displayRestaurants(items = restaurants) {
  const container = $("restaurant-list");

  if (!items.length) {
    container.innerHTML = "<p>No food items found.</p>";
    return;
  }

  container.innerHTML = items
    .map((item) => {
      const index = restaurants.indexOf(item);

      return `
        <article class="food-card">
          <img src="${escapeHTML(item.image)}"
               alt="${escapeHTML(item.food)}"
               loading="lazy"
               decoding="async"
               onerror="this.onerror=null;this.src='https://placehold.co/500x300?text=QuickBite'">

          <h3>${escapeHTML(item.food)}</h3>
          <p>${escapeHTML(item.name)}</p>
          <p><strong>₹${item.price}</strong></p>

          <button onclick="addToCart(${index})">
            Add to Cart
          </button>
        </article>
      `;
    })
    .join("");
}

/* CART */

function addToCart(index) {
  const item = restaurants[index];

  if (!item) return;

  cart.push({
    name: item.food,
    restaurant: item.name,
    price: Number(item.price),
  });

  updateCart();
}

function cartTotal() {
  return cart.reduce((sum, item) => sum + item.price, 0);
}

function updateCart() {
  $("cart-count").textContent = cart.length;
  $("cart-total").textContent = cartTotal();

  $("cart-items").innerHTML = cart.length
    ? cart
        .map(
          (item, index) => `
        <div class="cart-item">
          <span>${escapeHTML(item.name)} — ₹${item.price}</span>
          <button onclick="removeItem(${index})">Remove</button>
        </div>
      `,
        )
        .join("")
    : "<p>Your cart is empty.</p>";
}

function showCart() {
  updateCart();
  openModal("cart-modal");
}

function closeCart() {
  closeModal("cart-modal");
}

function removeItem(index) {
  cart.splice(index, 1);
  updateCart();
}

/* CHECKOUT */

function checkout() {
  if (!cart.length) {
    alert("Your cart is empty.");
    return;
  }

  closeCart();

  $("payment-total").textContent = cartTotal();

  document.querySelectorAll('input[name="payment"]').forEach((input) => {
    input.checked = false;
  });

  $("card-fields").hidden = true;

  $("card-name").value = "";
  $("card-number").value = "";
  $("card-expiry").value = "";
  $("card-cvv").value = "";

  document.querySelectorAll(".payment-option").forEach((option) => {
    option.classList.remove("selected");
  });

  closeModal("qr-modal");
  openModal("payment-modal");
}

/* PAYMENT METHOD */

function selectPaymentMethod(method) {
  $("card-fields").hidden = method !== "Card";

  if (method === "UPI") {
    closeModal("payment-modal");
    generateUpiQr();
  } else {
    closeModal("qr-modal");
  }
}

/* CARD INPUT FORMATTING */

$("card-number").addEventListener("input", function () {
  let value = this.value.replace(/\D/g, "").substring(0, 16);
  this.value = value.match(/.{1,4}/g)?.join(" ") || "";
});

$("card-expiry").addEventListener("input", function () {
  let value = this.value.replace(/\D/g, "").substring(0, 4);

  if (value.length >= 3) {
    value = value.substring(0, 2) + "/" + value.substring(2);
  }

  this.value = value;
});

$("card-cvv").addEventListener("input", function () {
  this.value = this.value.replace(/\D/g, "").substring(0, 4);
});

/* UPI QR */

function generateUpiQr() {
  if (!cart.length) {
    alert("Your cart is empty.");
    return;
  }

  $("upi-qr-image").src = "upi-qr.png";
  $("qr-amount").textContent = cartTotal();
  $("upi-payee").textContent = "Scan the QR code to pay.";

  openModal("qr-modal");
}

/* PROCESS PAYMENT */

function processPayment() {
  const selected = document.querySelector('input[name="payment"]:checked');

  if (!selected) {
    alert("Please select a payment method.");
    return;
  }

  if (selected.value === "UPI") {
    if ($("qr-modal").style.display !== "flex") {
      closeModal("payment-modal");
      generateUpiQr();
    }
    return;
  }

  if (selected.value === "Card") {
    const name = $("card-name").value.trim();
    const number = $("card-number").value.replace(/\D/g, "");
    const expiry = $("card-expiry").value.trim();
    const cvv = $("card-cvv").value.trim();

    if (!name) {
      alert("Enter the name on the card.");
      return;
    }

    if (!/^\d{16}$/.test(number)) {
      alert("Enter a valid 16-digit demo card number.");
      return;
    }

    const expiryMatch = expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);

    if (!expiryMatch) {
      alert("Enter a valid expiration date (MM/YY).");
      return;
    }

    const month = Number(expiryMatch[1]);
    const year = 2000 + Number(expiryMatch[2]);
    const now = new Date();

    if (
      year < now.getFullYear() ||
      (year === now.getFullYear() && month < now.getMonth() + 1)
    ) {
      alert("The demo card expiration date has passed.");
      return;
    }

    if (!/^\d{3,4}$/.test(cvv)) {
      alert("Enter a valid demo CVV.");
      return;
    }

    createOrder("Card", "Demo payment selected");
    return;
  }

  if (selected.value === "COD") {
    createOrder("COD", "Pay on Delivery");
  }
}

function confirmUpiDemo() {
  closeQrModal();
  createOrder("UPI", "Customer confirmed payment (demo)");
}

function closePayment() {
  closeModal("payment-modal");
}

function closeQrModal() {
  closeModal("qr-modal");
}

function closeSuccess() {
  closeModal("success-modal");
}

/* CREATE ORDER */

function createOrder(method, paymentStatus) {
  if (!cart.length) return;

  const order = {
    id: Date.now(),
    items: [...cart],
    total: cartTotal(),
    paymentMethod: method,
    paymentStatus: paymentStatus,
    statusIndex: 0,
    status: orderStages[0],
  };

  orders.push(order);
  latestOrderId = order.id;

  cart = [];
  updateCart();

  closeModal("payment-modal");
  closeModal("qr-modal");

  openModal("success-modal");

  displayOrders();
  displayTracking();

  scheduleNextStage(order);
}

/* AUTOMATIC ORDER TRACKING */

function scheduleNextStage(order) {
  clearTimeout(orderTimers.get(order.id));

  if (order.statusIndex < 0 || order.statusIndex >= orderStages.length - 1) {
    orderTimers.delete(order.id);
    return;
  }

  const timer = setTimeout(() => {
    const current = orders.find((item) => item.id === order.id);

    if (
      current &&
      current.statusIndex >= 0 &&
      current.statusIndex < orderStages.length - 1
    ) {
      advanceOrder(order.id);
    }
  }, AUTO_UPDATE_SECONDS * 1000);

  orderTimers.set(order.id, timer);
}

function advanceOrder(orderId) {
  const order = orders.find((item) => item.id === orderId);

  if (
    !order ||
    order.statusIndex < 0 ||
    order.statusIndex >= orderStages.length - 1
  ) {
    return;
  }

  order.statusIndex++;
  order.status = orderStages[order.statusIndex];

  displayOrders();

  if (order.id === latestOrderId) {
    displayTracking();
  }

  scheduleNextStage(order);
}

/* RESTAURANT REJECT ORDER */

function rejectOrder(orderId) {
  const order = orders.find((item) => item.id === orderId);

  if (!order || order.statusIndex !== 0) return;

  clearTimeout(orderTimers.get(orderId));
  orderTimers.delete(orderId);

  order.statusIndex = -1;
  order.status = "Order Rejected";

  displayOrders();

  if (order.id === latestOrderId) {
    displayTracking();
  }
}

/* CUSTOMER CANCEL ORDER - NEW FEATURE */

function cancelOrder(orderId) {
  const order = orders.find((item) => item.id === orderId);

  if (!order) {
    alert("Order not found.");
    return;
  }

  if (
    order.status === "Order Received" ||
    order.status === "Order Cancelled" ||
    order.status === "Order Rejected"
  ) {
    alert("This order cannot be cancelled.");
    return;
  }

  const confirmation = confirm("Are you sure you want to cancel this order?");

  if (!confirmation) return;

  clearTimeout(orderTimers.get(orderId));
  orderTimers.delete(orderId);

  order.statusIndex = -2;
  order.status = "Order Cancelled";

  displayOrders();

  if (order.id === latestOrderId) {
    displayTracking();
  }

  alert("Your order has been cancelled successfully.");
}

/* RESTAURANT DASHBOARD */

function displayOrders() {
  const container = $("incoming-orders");

  if (!orders.length) {
    container.innerHTML = "<p>No incoming orders yet.</p>";
    return;
  }

  const labels = [
    "Mark as Packed",
    "Hand to Delivery Partner",
    "Mark as On the Way",
    "Mark as Order Received",
  ];

  container.innerHTML = orders
    .map((order) => {
      const items = order.items.map((item) => escapeHTML(item.name)).join(", ");

      const action =
        order.statusIndex >= 0 && order.statusIndex < 4
          ? `<button onclick="advanceOrder(${order.id})">
               ${labels[order.statusIndex]}
             </button>`
          : "";

      const reject =
        order.statusIndex === 0
          ? `<button class="reject" onclick="rejectOrder(${order.id})">
               Reject Order
             </button>`
          : "";

      const cancel =
        order.statusIndex >= 0 && order.statusIndex < 4
          ? `<button class="cancel-order-btn"
               onclick="cancelOrder(${order.id})">
               Cancel My Order
             </button>`
          : "";

      return `
        <article class="order-card">
          <h3>Order #${order.id}</h3>
          <p>Items: ${items}</p>
          <p>Total: ₹${order.total}</p>
          <p>Payment: ${escapeHTML(order.paymentMethod)}</p>
          <p>Payment status: ${escapeHTML(order.paymentStatus)}</p>
          <p><strong>Status: ${escapeHTML(order.status)}</strong></p>
          ${action}
          ${reject}
          ${cancel}
        </article>
      `;
    })
    .join("");
}

/* CUSTOMER TRACKING */

function displayTracking() {
  const container = $("tracking-details");
  const order = orders.find((item) => item.id === latestOrderId);

  if (!order) {
    container.innerHTML = "<p>No order placed yet.</p>";
    return;
  }

  if (order.statusIndex === -2) {
    container.innerHTML = `
      <h3>Order #${order.id}</h3>
      <h2 style="color:red;">Order Cancelled</h2>
      <p>Your order has been cancelled successfully.</p>
    `;
    return;
  }

  if (order.statusIndex === -1) {
    container.innerHTML = `
      <h3>Order #${order.id}</h3>
      <h2 style="color:red;">Order Rejected</h2>
      <p>Your order was rejected by the restaurant.</p>
    `;
    return;
  }

  const timeline = orderStages
    .map(
      (stage, index) => `
        <div class="tracking-step ${index <= order.statusIndex ? "active" : ""}">
          <span>${index <= order.statusIndex ? "✓" : index + 1}</span>
          <p>${stage}</p>
        </div>
      `,
    )
    .join("");

  const cancelButton =
    order.statusIndex < 4
      ? `<button class="cancel-order-btn"
           onclick="cancelOrder(${order.id})">
           Cancel My Order
         </button>`
      : "";

  container.innerHTML = `
    <h3>Order #${order.id}</h3>
    <p><strong>Current Status:</strong> ${escapeHTML(order.status)}</p>
    <p>${stageMessages[order.statusIndex]}</p>

    <div class="tracking-timeline">
      ${timeline}
    </div>

    ${cancelButton}

    <p class="muted">
      ${
        order.statusIndex < 4
          ? `Demo status advances automatically every ${AUTO_UPDATE_SECONDS} seconds.`
          : "Your order has been completed. Thank you!"
      }
    </p>
  `;
}

/* SEARCH */

function searchFood() {
  const query = $("search-input").value.toLowerCase().trim();

  const filtered = restaurants.filter(
    (item) =>
      item.food.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query),
  );

  displayRestaurants(filtered);
}

/* CATEGORY FILTER */

function filterCategory(category, button) {
  document.querySelectorAll(".category-button").forEach((item) => {
    item.classList.remove("active");
  });

  if (button) button.classList.add("active");

  $("search-input").value = "";

  const filtered =
    category === "All"
      ? restaurants
      : restaurants.filter((item) => item.category === category);

  displayRestaurants(filtered);
}

/* ADD FOOD */

function addFood(event) {
  event.preventDefault();

  const foodName = $("food-name").value.trim();
  const restaurantName = $("restaurant-name").value.trim();
  const price = Number($("food-price").value);
  const category = $("food-category").value;

  if (
    !foodName ||
    !restaurantName ||
    !category ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    alert("Please fill all food details correctly.");
    return;
  }

  restaurants.push({
    name: restaurantName,
    category: category,
    food: foodName,
    price: price,
    image:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=65",
  });

  $("add-food-form").reset();
  displayRestaurants();

  alert("Food item added successfully.");
}

/* INITIAL RENDERING */

displayRestaurants();
updateCart();
displayOrders();
displayTracking();

/* CLOSE MODALS ON OUTSIDE CLICK */

document.querySelectorAll(".modal").forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal(modal.id);
    }
  });
});

/* ESCAPE KEY */

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document.querySelectorAll(".modal").forEach((modal) => {
      closeModal(modal.id);
    });
  }
});
