// ========================================
// API CONFIGURATION
// ========================================

const API = "https://restaurant-management-system-v4si.onrender.com/api";

const TOKEN_KEY = "comida-access-token";

const $ = id => document.getElementById(id);

let currentUser = null;

let dishes = [];
let categories = [];
let orders = [];

let noticeTimer;
let busy = false;


// ========================================
// EXISTING RESTAURANT IMAGES
// ========================================

const MENU_IMAGES = {
  1: "images/Feijoada.jpeg",
  2: "images/Moqueca Baiana .jpeg",
  3: "images/Picanha na Chapa .jpeg",
  4: "images/Pão de Queijo (8) .jpeg",
  5: "images/Coxinha (6) .avif",
  6: "images/Pastel de Feira (4).jpg",
  7: "images/Brigadeiro Box (6).webp",
  8: "images/Açaí Bowl.webp",
  9: "images/Pudim de Leite.webp",
  10: "images/Caipirinha.jpeg",
  11: "images/Guaraná Antarctica.jpg",
  12: "images/Água de Coco.jpeg"
};


// ========================================
// ALLOWED ORDER STATUS TRANSITIONS
// ========================================

const TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready"],
  ready: ["completed"],
  completed: [],
  cancelled: []
};

const STATUS_LABELS = {
  confirmed: "Confirm order",
  preparing: "Start preparing",
  ready: "Mark as ready",
  completed: "Complete order",
  cancelled: "Cancel order"
};


// ========================================
// HELPER FUNCTIONS
// ========================================

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}

function isAdmin() {
  return currentUser?.role === "admin";
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function safeImage(value) {
  if (!value) return "";

  try {
    const url = new URL(value, window.location.href);

    if (["http:", "https:"].includes(url.protocol)) {
      return url.href;
    }

    return "";
  } catch {
    return "";
  }
}


// ========================================
// NOTIFICATIONS
// ========================================

function notify(message, error = false) {
  const notice = $("notice");

  notice.textContent = message;

  notice.classList.toggle("error", error);

  notice.hidden = false;

  clearTimeout(noticeTimer);

  noticeTimer = setTimeout(() => {
    notice.hidden = true;
  }, 5000);
}


// ========================================
// ACCESS CONTROL
// ========================================

function denyAccess(message) {
  currentUser = null;

  $("adminApp").hidden = true;
  $("accessScreen").hidden = false;

  $("accessMessage").textContent = message;

  document.querySelectorAll("dialog[open]")
    .forEach(dialog => dialog.close());

  dishes = [];
  categories = [];
  orders = [];

  $("dishTable").innerHTML = "";
  $("categoryTable").innerHTML = "";
  $("orderList").innerHTML = "";
  $("recentOrders").innerHTML = "";
}


// ========================================
// API REQUESTS
// ========================================

async function apiRequest(
  endpoint,
  method = "GET",
  body = null
) {
  const token = getToken();

  if (!token) {
    denyAccess("Please log in first.");

    throw new Error("Login required.");
  }

  const options = {
    method,
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  if (body !== null) {
    options.headers["Content-Type"] =
      "application/json";

    options.body = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(
      `${API}${endpoint}`,
      options
    );
  } catch {
    throw new Error(
      "Cannot connect to the backend. Make sure Flask is running."
    );
  }

  const data = await response.json()
    .catch(() => ({}));

  if (response.status === 401 ||
      response.status === 422) {

    localStorage.removeItem(TOKEN_KEY);

    denyAccess(
      "Your session has expired. Please log in again."
    );

    throw new Error("Session expired.");
  }

  if (response.status === 403) {
    denyAccess(
      "You do not have permission to perform this action."
    );

    throw new Error("Access denied.");
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      data.msg ||
      `Request failed (${response.status})`
    );
  }

  return data;
}


// ========================================
// VERIFY USER ROLE
// ========================================

async function checkAccess() {
  if (!getToken()) {
    denyAccess(
      "Please log in with an admin or staff account."
    );

    return false;
  }

  try {
    const data = await apiRequest("/auth/me");

    currentUser = data.user || data;

    if (!["admin", "staff"].includes(
      currentUser.role
    )) {
      denyAccess(
        "Access denied. This dashboard is only available to administrators and staff."
      );

      return false;
    }

    $("adminName").textContent =
      currentUser.name || "User";

    $("adminRole").textContent =
      currentUser.role;

    $("avatar").textContent =
      (currentUser.name || "A")
        .charAt(0)
        .toUpperCase();

    $("welcomeTitle").textContent =
      `Welcome back, ${currentUser.name || "User"}!`;

    document.querySelectorAll(".admin-only")
      .forEach(element => {
        element.hidden = !isAdmin();
      });

    $("accessScreen").hidden = true;
    $("adminApp").hidden = false;

    return true;

  } catch (error) {
    denyAccess(error.message);

    return false;
  }
}


// ========================================
// NAVIGATION
// ========================================

const PAGE_TITLES = {
  dashboard: "Dashboard",
  dishes: "Dishes",
  categories: "Categories",
  orders: "Orders"
};

async function showPage(page) {
  if (!currentUser) return;

  if (!Object.hasOwn(PAGE_TITLES, page)) {
    return;
  }

  if (
    ["dishes", "categories"].includes(page) &&
    !isAdmin()
  ) {
    notify("Administrator access required.", true);

    return;
  }

  document.querySelectorAll(".page")
    .forEach(section => {
      section.hidden = section.id !== page;
    });

  document.querySelectorAll(".nav-btn")
    .forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.page === page
      );
    });

  $("pageTitle").textContent =
    PAGE_TITLES[page];

  try {
    if (page === "dashboard") {
      await loadDashboard();
    }

    if (page === "dishes") {
      await loadCategories();
      await loadDishes();
    }

    if (page === "categories") {
      await loadCategories();
    }

    if (page === "orders") {
      await loadOrders();
    }

  } catch (error) {
    notify(error.message, true);
  }
}

document.querySelectorAll("[data-page]")
  .forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

document.querySelectorAll("[data-go]")
  .forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.go);
    });
  });


// ========================================
// DASHBOARD
// ========================================

async function loadDashboard() {
  await loadOrders();

  if (isAdmin()) {
    await loadDishes();
  }

  renderDashboard();
}

function renderDashboard() {
  $("dishCount").textContent =
    dishes.length;

  $("availableCount").textContent =
    dishes.filter(dish => dish.is_available)
      .length;

  $("orderCount").textContent =
    orders.length;

  $("pendingCount").textContent =
    orders.filter(order =>
      order.status === "pending"
    ).length;

  const recent = orders.slice(0, 5);

  if (!recent.length) {
    $("recentOrders").innerHTML = `
      <p class="empty-state">
        No orders yet.
      </p>
    `;

    return;
  }

  $("recentOrders").innerHTML = recent.map(order => `
    <div class="recent-order">

      <div>
        <strong>Order #${Number(order.id)}</strong>

        <p>
          ${escapeHTML(order.customer?.name || "Customer")}
        </p>
      </div>

      <span class="status ${escapeHTML(order.status)}">
        ${escapeHTML(order.status)}
      </span>

      <strong>
        ${formatMoney(order.total_price)}
      </strong>

    </div>
  `).join("");
}


// ========================================
// LOAD CATEGORIES
// ========================================

async function loadCategories() {
  const data = await apiRequest(
    "/menu/categories"
  );

  categories = Array.isArray(data)
    ? data
    : data.categories || [];

  renderCategories();
  updateCategoryOptions();
}

function updateCategoryOptions() {
  const filter = $("dishCategoryFilter");

  const previousValue = filter.value;

  const options = categories.map(category => `
    <option value="${Number(category.id)}">
      ${escapeHTML(category.name)}
    </option>
  `).join("");

  $("dishCategory").innerHTML = `
    <option value="">Select category</option>
    ${options}
  `;

  filter.innerHTML = `
    <option value="">All categories</option>
    ${options}
  `;

  filter.value = previousValue;

  if (filter.selectedIndex === -1) {
    filter.value = "";
  }
}


// ========================================
// LOAD DISHES
// ========================================

async function loadDishes() {
  if (!isAdmin()) return;

  const data = await apiRequest(
    "/admin/dishes"
  );

  dishes = Array.isArray(data)
    ? data
    : data.dishes || [];

  renderDishes();
  renderDashboard();
}


// ========================================
// RENDER DISH TABLE
// ========================================

function renderDishes() {
  const search = $("dishSearch")
    .value.trim().toLowerCase();

  const categoryFilter =
    $("dishCategoryFilter").value;

  const availabilityFilter =
    $("dishAvailabilityFilter").value;

  const filtered = dishes.filter(dish => {
    const matchesSearch =
      dish.name.toLowerCase().includes(search);

    const matchesCategory =
      !categoryFilter ||
      String(dish.category?.id) === categoryFilter;

    const matchesAvailability =
      !availabilityFilter ||
      String(dish.is_available) === availabilityFilter;

    return matchesSearch &&
      matchesCategory &&
      matchesAvailability;
  });

  if (!filtered.length) {
    $("dishTable").innerHTML = `
      <tr>
        <td colspan="5" class="empty-state">
          No dishes found.
        </td>
      </tr>
    `;

    return;
  }

  $("dishTable").innerHTML = filtered.map(dish => {
    const image = safeImage(
      dish.image_url || MENU_IMAGES[dish.id]
    );

    const imageHTML = image
      ? `<img src="${escapeHTML(image)}"
              alt="${escapeHTML(dish.name)}"
              loading="lazy">`
      : `<div class="dish-placeholder">No image</div>`;

    return `
      <tr>

        <td>
          <div class="dish-info">

            ${imageHTML}

            <div>
              <strong>
                ${escapeHTML(dish.name)}
              </strong>

              <p>
                ${escapeHTML(dish.description || "")}
              </p>
            </div>

          </div>
        </td>

        <td>
          ${escapeHTML(dish.category?.name || "—")}
        </td>

        <td>
          ${formatMoney(dish.price)}
        </td>

        <td>
          <span class="status ${
            dish.is_available
              ? "available"
              : "unavailable"
          }">
            ${
              dish.is_available
                ? "Available"
                : "Unavailable"
            }
          </span>
        </td>

        <td>
          <div class="actions">

            <button class="btn secondary small"
                    data-action="edit"
                    data-id="${Number(dish.id)}">
              Edit
            </button>

            <button class="btn secondary small"
                    data-action="toggle"
                    data-id="${Number(dish.id)}">
              ${
                dish.is_available
                  ? "Disable"
                  : "Enable"
              }
            </button>

            <button class="btn danger small"
                    data-action="delete"
                    data-id="${Number(dish.id)}">
              Delete
            </button>

          </div>
        </td>

      </tr>
    `;
  }).join("");

  $("dishTable").querySelectorAll("img")
    .forEach(img => {
      img.addEventListener("error", () => {
        const placeholder =
          document.createElement("div");

        placeholder.className = "dish-placeholder";
        placeholder.textContent = "No image";

        img.replaceWith(placeholder);
      });
    });
}


// ========================================
// OPEN DISH MODAL
// ========================================

function openDishModal(id = null) {
  if (!isAdmin() || busy) return;

  $("dishForm").reset();
  $("dishError").textContent = "";
  $("dishId").value = "";

  $("dishAvailable").checked = true;

  $("dishModalTitle").textContent =
    id === null ? "Add dish" : "Edit dish";

  if (id !== null) {
    const dish = dishes.find(
      item => item.id === id
    );

    if (!dish) return;

    $("dishId").value = dish.id;
    $("dishName").value = dish.name;
    $("dishDescription").value =
      dish.description || "";

    $("dishPrice").value = dish.price;

    $("dishCategory").value =
      dish.category?.id || "";

    $("dishImage").value =
      dish.image_url || MENU_IMAGES[dish.id] || "";

    $("dishAvailable").checked =
      dish.is_available;
  }

  $("dishModal").showModal();
}


// ========================================
// CREATE OR UPDATE DISH
// ========================================

$("dishForm").addEventListener(
  "submit",
  async event => {
    event.preventDefault();

    if (!isAdmin() || busy) return;

    const id = $("dishId").value;

    const body = {
      name: $("dishName").value.trim(),

      description:
        $("dishDescription").value.trim(),

      price: Number($("dishPrice").value),

      category_id:
        Number($("dishCategory").value),

      image_url:
        $("dishImage").value.trim() || null,

      is_available:
        $("dishAvailable").checked
    };

    if (!body.name ||
        !Number.isFinite(body.price) ||
        body.price <= 0 ||
        !Number.isInteger(body.category_id) ||
        body.category_id <= 0) {

      $("dishError").textContent =
        "Enter a valid name, price and category.";

      return;
    }

    if (body.image_url &&
        !safeImage(body.image_url)) {

      $("dishError").textContent =
        "Enter a valid HTTP image URL or local path.";

      return;
    }

    busy = true;

    const submitButton =
      event.currentTarget.querySelector(
        'button[type="submit"]'
      );

    submitButton.disabled = true;

    $("dishError").textContent = "";

    try {
      await apiRequest(
        id ? `/admin/dishes/${id}` : "/admin/dishes",
        id ? "PUT" : "POST",
        body
      );

      $("dishModal").close();

      notify(
        id
          ? "Dish updated successfully."
          : "Dish created successfully."
      );

      await loadDishes();

    } catch (error) {
      if ($("dishModal").open) {
        $("dishError").textContent =
          error.message;
      } else {
        notify(error.message, true);
      }

    } finally {
      busy = false;
      submitButton.disabled = false;
    }
  }
);


// ========================================
// DELETE DISH
// ========================================

async function deleteDish(id) {
  if (!isAdmin() || busy) return;

  const dish = dishes.find(
    item => item.id === id
  );

  if (!dish) return;

  const confirmed = window.confirm(
    `Delete "${dish.name}" permanently?`
  );

  if (!confirmed) return;

  busy = true;

  try {
    await apiRequest(
      `/admin/dishes/${id}`,
      "DELETE"
    );

    notify("Dish deleted successfully.");

    await loadDishes();

  } catch (error) {
    notify(error.message, true);

  } finally {
    busy = false;
  }
}


// ========================================
// TOGGLE DISH AVAILABILITY
// ========================================

async function toggleDish(id) {
  if (!isAdmin() || busy) return;

  const dish = dishes.find(
    item => item.id === id
  );

  if (!dish) return;

  busy = true;

  try {
    await apiRequest(
      `/admin/dishes/${id}/availability`,
      "PATCH",
      {
        is_available: !dish.is_available
      }
    );

    notify("Dish availability updated.");

    await loadDishes();

  } catch (error) {
    notify(error.message, true);

  } finally {
    busy = false;
  }
}


// ========================================
// DISH EVENTS
// ========================================

$("addDishBtn").onclick = () => {
  openDishModal();
};

$("dishTable").addEventListener(
  "click",
  event => {
    const button = event.target.closest(
      "button[data-action]"
    );

    if (!button || busy || !isAdmin()) {
      return;
    }

    const id = Number(button.dataset.id);

    switch (button.dataset.action) {
      case "edit":
        openDishModal(id);
        break;

      case "toggle":
        toggleDish(id);
        break;

      case "delete":
        deleteDish(id);
        break;
    }
  }
);

$("dishSearch").oninput = renderDishes;

$("dishCategoryFilter").onchange =
  renderDishes;

$("dishAvailabilityFilter").onchange =
  renderDishes;

$("refreshDishes").onclick = async () => {
  if (busy || !isAdmin()) return;

  try {
    await loadCategories();
    await loadDishes();

    notify("Menu refreshed.");

  } catch (error) {
    notify(error.message, true);
  }
};


// ========================================
// RENDER CATEGORIES
// ========================================

function renderCategories() {
  if (!categories.length) {
    $("categoryTable").innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          No categories found.
        </td>
      </tr>
    `;

    return;
  }

  $("categoryTable").innerHTML =
    categories.map(category => `
      <tr>

        <td>
          ${Number(category.id)}
        </td>

        <td>
          <strong>
            ${escapeHTML(category.name)}
          </strong>
        </td>

        <td>
          ${escapeHTML(category.description || "—")}
        </td>

        <td>
          <div class="actions">

            <button class="btn secondary small"
                    data-action="edit"
                    data-id="${Number(category.id)}">
              Edit
            </button>

            <button class="btn danger small"
                    data-action="delete"
                    data-id="${Number(category.id)}">
              Delete
            </button>

          </div>
        </td>

      </tr>
    `).join("");
}


// ========================================
// OPEN CATEGORY MODAL
// ========================================

function openCategoryModal(id = null) {
  if (!isAdmin() || busy) return;

  $("categoryForm").reset();

  $("categoryError").textContent = "";
  $("categoryId").value = "";

  $("categoryModalTitle").textContent =
    id === null
      ? "Add category"
      : "Edit category";

  if (id !== null) {
    const category = categories.find(
      item => item.id === id
    );

    if (!category) return;

    $("categoryId").value = category.id;

    $("categoryName").value =
      category.name;

    $("categoryDescription").value =
      category.description || "";
  }

  $("categoryModal").showModal();
}


// ========================================
// CREATE OR UPDATE CATEGORY
// ========================================

$("categoryForm").addEventListener(
  "submit",
  async event => {
    event.preventDefault();

    if (!isAdmin() || busy) return;

    const id = $("categoryId").value;

    const body = {
      name: $("categoryName").value.trim(),

      description:
        $("categoryDescription").value.trim()
    };

    if (!body.name) {
      $("categoryError").textContent =
        "Category name is required.";

      return;
    }

    busy = true;

    const submitButton =
      event.currentTarget.querySelector(
        'button[type="submit"]'
      );

    submitButton.disabled = true;

    $("categoryError").textContent = "";

    try {
      await apiRequest(
        id
          ? `/admin/categories/${id}`
          : "/admin/categories",

        id ? "PUT" : "POST",

        body
      );

      $("categoryModal").close();

      notify(
        id
          ? "Category updated successfully."
          : "Category created successfully."
      );

      await loadCategories();

    } catch (error) {
      if ($("categoryModal").open) {
        $("categoryError").textContent =
          error.message;
      } else {
        notify(error.message, true);
      }

    } finally {
      busy = false;
      submitButton.disabled = false;
    }
  }
);


// ========================================
// DELETE CATEGORY
// ========================================

async function deleteCategory(id) {
  if (!isAdmin() || busy) return;

  const category = categories.find(
    item => item.id === id
  );

  if (!category) return;

  const confirmed = window.confirm(
    `Delete category "${category.name}"?`
  );

  if (!confirmed) return;

  busy = true;

  try {
    await apiRequest(
      `/admin/categories/${id}`,
      "DELETE"
    );

    notify("Category deleted successfully.");

    await loadCategories();

  } catch (error) {
    notify(error.message, true);

  } finally {
    busy = false;
  }
}


// ========================================
// CATEGORY EVENTS
// ========================================

$("addCategoryBtn").onclick = () => {
  openCategoryModal();
};

$("categoryTable").addEventListener(
  "click",
  event => {
    const button = event.target.closest(
      "button[data-action]"
    );

    if (!button || busy || !isAdmin()) {
      return;
    }

    const id = Number(button.dataset.id);

    if (button.dataset.action === "edit") {
      openCategoryModal(id);
    }

    if (button.dataset.action === "delete") {
      deleteCategory(id);
    }
  }
);


// ========================================
// LOAD ALL ORDERS
// ========================================

async function loadOrders() {
  const data = await apiRequest(
    "/orders/all"
  );

  orders = Array.isArray(data)
    ? data
    : data.orders || [];

  renderOrders();
  renderDashboard();
}


// ========================================
// RENDER ORDERS
// ========================================

function renderOrders() {
  const search = $("orderSearch")
    .value.trim().toLowerCase();

  const statusFilter =
    $("orderStatusFilter").value;

  const filtered = orders.filter(order => {
    const searchableText = [
      order.id,
      order.customer?.name,
      order.customer?.email
    ].join(" ").toLowerCase();

    return searchableText.includes(search) &&
      (
        !statusFilter ||
        order.status === statusFilter
      );
  });

  if (!filtered.length) {
    $("orderList").innerHTML = `
      <p class="empty-state">
        No orders found.
      </p>
    `;

    return;
  }

  $("orderList").innerHTML =
    filtered.map(order => {

      const items = (order.items || [])
        .map(item => `
          <div class="order-item">

            <span>
              ${Number(item.quantity)} ×
              ${escapeHTML(item.dish_name || "Dish")}
            </span>

            <strong>
              ${formatMoney(
                item.subtotal ??
                item.quantity * item.unit_price
              )}
            </strong>

          </div>
        `).join("");

      const nextStatuses =
        TRANSITIONS[order.status] || [];

      const buttons = nextStatuses.map(status => `
        <button
          class="btn ${
            status === "cancelled"
              ? "danger"
              : "primary"
          }"
          data-order-id="${Number(order.id)}"
          data-status="${status}">

          ${STATUS_LABELS[status]}

        </button>
      `).join("");

      return `
        <article class="order-card">

          <div class="order-header">

            <div>
              <h3>
                Order #${Number(order.id)}
              </h3>

              <p>
                ${escapeHTML(formatDate(order.created_at))}
                ·
                ${escapeHTML(order.order_type || "")}
              </p>
            </div>

            <span class="status ${escapeHTML(order.status)}">
              ${escapeHTML(order.status)}
            </span>

          </div>

          <div class="customer-info">

            <strong>
              ${escapeHTML(
                order.customer?.name || "Customer"
              )}
            </strong>

            <span>
              ${escapeHTML(
                order.customer?.email || ""
              )}
            </span>

          </div>

          <div>
            ${items || "<p>No items</p>"}
          </div>

          <div class="order-total">

            <span>Total</span>

            <span>
              ${formatMoney(order.total_price)}
            </span>

          </div>

          <div class="order-actions">

            ${
              buttons ||
              '<span class="status">No further actions</span>'
            }

          </div>

        </article>
      `;
    }).join("");
}


// ========================================
// UPDATE ORDER STATUS
// ========================================

async function updateOrderStatus(id, status) {
  if (busy || !currentUser) return;

  if (!["admin", "staff"].includes(
    currentUser.role
  )) {
    return;
  }

  const order = orders.find(
    item => item.id === id
  );

  if (!order) return;

  const allowed =
    TRANSITIONS[order.status] || [];

  if (!allowed.includes(status)) {
    notify("Invalid status transition.", true);

    return;
  }

  if (status === "cancelled") {
    const confirmed = window.confirm(
      `Cancel order #${id}?`
    );

    if (!confirmed) return;
  }

  busy = true;

  $("orderList")
    .querySelectorAll("button")
    .forEach(button => {
      button.disabled = true;
    });

  try {
    await apiRequest(
      `/orders/${id}/status`,
      "PATCH",
      { status }
    );

    notify(`Order #${id} updated successfully.`);

    await loadOrders();

  } catch (error) {
    notify(error.message, true);

  } finally {
    busy = false;

    $("orderList")
      .querySelectorAll("button")
      .forEach(button => {
        button.disabled = false;
      });
  }
}


// ========================================
// ORDER EVENTS
// ========================================

$("orderList").addEventListener(
  "click",
  event => {
    const button = event.target.closest(
      "button[data-order-id]"
    );

    if (!button || busy) return;

    updateOrderStatus(
      Number(button.dataset.orderId),
      button.dataset.status
    );
  }
);

$("orderSearch").oninput = renderOrders;

$("orderStatusFilter").onchange =
  renderOrders;

$("refreshOrders").onclick = async () => {
  if (busy) return;

  try {
    await loadOrders();

    notify("Orders refreshed.");

  } catch (error) {
    notify(error.message, true);
  }
};


// ========================================
// CLOSE MODALS
// ========================================

document.querySelectorAll("[data-close]")
  .forEach(button => {
    button.addEventListener("click", () => {
      if (!busy) {
        $(button.dataset.close).close();
      }
    });
  });

document.querySelectorAll("dialog")
  .forEach(dialog => {
    dialog.addEventListener("cancel", event => {
      if (busy) {
        event.preventDefault();
      }
    });
  });


// ========================================
// LOGOUT
// ========================================

$("logoutBtn").onclick = () => {
  localStorage.removeItem(TOKEN_KEY);

  currentUser = null;

  window.location.href = "index.html";
};

window.addEventListener("storage", event => {
  if (event.key === TOKEN_KEY) {
    denyAccess(
      "Your login session changed. Please reopen the dashboard."
    );
  }
});


// ========================================
// INITIALIZE ADMIN DASHBOARD
// ========================================

async function initialize() {
  const allowed = await checkAccess();

  if (!allowed) return;

  await showPage("dashboard");
}

initialize();