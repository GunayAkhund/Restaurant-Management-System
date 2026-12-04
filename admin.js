// ========================================
// API CONFIGURATION
// ========================================

const API = "http://127.0.0.1:5000/api";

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


