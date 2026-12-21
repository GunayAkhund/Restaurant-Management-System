const API = "https://restaurant-management-system-v4si.onrender.com/api";
const TOKEN_KEY = "comida-access-token";
const LANG_KEY = "comida-lang";

const $ = id => document.getElementById(id);

let currentUser = null;
let orders = [];
let currentFilter = "all";
let selectedOrderId = null;
let loading = false;
let cancelling = false;
let refreshTimer = null;
let noticeTimer = null;
let accessState = "checking";
let ordersLoaded = false;

let lang = localStorage.getItem(LANG_KEY) || "en";

// ==========================================
// SVG ICONS
// ==========================================

const FOOD_ICON = `
  <svg
    width="28"
    height="28"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true">

    <path d="M3 2v7a4 4 0 0 0 8 0V2"/>
    <path d="M7 2v20"/>
    <path d="M21 2c-4 0-6 4-6 8v3h6"/>
    <path d="M21 2v20"/>

  </svg>
`;

const CHECK_ICON = `
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true">

    <path d="M5 12l4 4L19 6"/>

  </svg>
`;

// ==========================================
// FOOD IMAGES
// ==========================================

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

// ==========================================
// ORDER STATUSES
// ==========================================

const STATUS_STEPS = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed"
];

const ACTIVE_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready"
];

// ==========================================
// TRANSLATIONS
// ==========================================

const I = {

  en: {
    back: "Back to menu",
    logout: "Log out",
    account: "YOUR ACCOUNT",
    title: "My Orders",
    subtitle: "Track your current orders and view your order history.",
    refresh: "Refresh orders",
    totalOrders: "Total orders",
    activeOrders: "Active orders",
    completedOrders: "Completed orders",
    cancelledOrders: "Cancelled orders",
    all: "All orders",
    active: "Active",
    completed: "Completed",
    cancelled: "Cancelled",
    pending: "Pending",
    confirmed: "Confirmed",
    preparing: "Preparing",
    ready: "Ready",
    search: "Search order number...",
    loading: "Loading your orders...",
    noOrders: "No orders found",
    emptyDescription: "Your orders will appear here.",
    browse: "Browse menu",
    cancelTitle: "Cancel order?",
    cancelDescription: "Are you sure you want to cancel this order? This action cannot be undone.",
    keepOrder: "Keep order",
    confirmCancel: "Cancel order",
    footer: "Brazilian kitchen · Made with love",
    order: "Order",
    quantity: "Quantity",
    total: "Total",
    tracking: "Order tracking",
    pickup: "Pickup",
    delivery: "Delivery",
    cancelledMessage: "This order has been cancelled.",
    cancelSuccess: "Your order has been cancelled successfully.",
    refreshed: "Orders updated successfully.",
    checking: "Checking your account...",
    wait: "Please wait.",
    loginRequired: "Login required",
    loginMessage: "Please log in on the main website to view your orders.",
    accessDenied: "Access denied",
    forbidden: "You do not have permission to access this page.",
    sessionExpired: "Your session has expired. Please log in again.",
    connectionError: "Could not connect to the server. Make sure the backend is running.",
    loadError: "Could not load your orders.",
    cancelError: "Could not cancel this order.",
    unknown: "Unknown",
    hello: "Hello",
    noMatchingOrders: "No orders match your search or filter.",
    onlyPending: "Only pending orders can be cancelled.",
    accountError: "Could not verify your account.",
    language: "Language"
  },

  pt: {
    back: "Voltar ao cardápio",
    logout: "Sair",
    account: "SUA CONTA",
    title: "Meus pedidos",
    subtitle: "Acompanhe seus pedidos atuais e consulte seu histórico.",
    refresh: "Atualizar pedidos",
    totalOrders: "Total de pedidos",
    activeOrders: "Pedidos ativos",
    completedOrders: "Pedidos concluídos",
    cancelledOrders: "Pedidos cancelados",
    all: "Todos os pedidos",
    active: "Ativos",
    completed: "Concluído",
    cancelled: "Cancelado",
    pending: "Pendente",
    confirmed: "Confirmado",
    preparing: "Em preparação",
    ready: "Pronto",
    search: "Buscar número do pedido...",
    loading: "Carregando seus pedidos...",
    noOrders: "Nenhum pedido encontrado",
    emptyDescription: "Seus pedidos aparecerão aqui.",
    browse: "Ver cardápio",
    cancelTitle: "Cancelar pedido?",
    cancelDescription: "Tem certeza de que deseja cancelar este pedido? Esta ação não pode ser desfeita.",
    keepOrder: "Manter pedido",
    confirmCancel: "Cancelar pedido",
    footer: "Cozinha brasileira · Feito com amor",
    order: "Pedido",
    quantity: "Quantidade",
    total: "Total",
    tracking: "Acompanhar pedido",
    pickup: "Retirada",
    delivery: "Entrega",
    cancelledMessage: "Este pedido foi cancelado.",
    cancelSuccess: "Seu pedido foi cancelado com sucesso.",
    refreshed: "Pedidos atualizados com sucesso.",
    checking: "Verificando sua conta...",
    wait: "Por favor, aguarde.",
    loginRequired: "Login necessário",
    loginMessage: "Faça login no site principal para visualizar seus pedidos.",
    accessDenied: "Acesso negado",
    forbidden: "Você não tem permissão para acessar esta página.",
    sessionExpired: "Sua sessão expirou. Faça login novamente.",
    connectionError: "Não foi possível conectar ao servidor. Verifique se o backend está funcionando.",
    loadError: "Não foi possível carregar seus pedidos.",
    cancelError: "Não foi possível cancelar este pedido.",
    unknown: "Desconhecido",
    hello: "Olá",
    noMatchingOrders: "Nenhum pedido corresponde à sua busca ou filtro.",
    onlyPending: "Somente pedidos pendentes podem ser cancelados.",
    accountError: "Não foi possível verificar sua conta.",
    language: "Idioma"
  },

  fr: {
    back: "Retour au menu",
    logout: "Déconnexion",
    account: "VOTRE COMPTE",
    title: "Mes commandes",
    subtitle: "Suivez vos commandes actuelles et consultez votre historique.",
    refresh: "Actualiser les commandes",
    totalOrders: "Total des commandes",
    activeOrders: "Commandes actives",
    completedOrders: "Commandes terminées",
    cancelledOrders: "Commandes annulées",
    all: "Toutes les commandes",
    active: "Actives",
    completed: "Terminée",
    cancelled: "Annulée",
    pending: "En attente",
    confirmed: "Confirmée",
    preparing: "En préparation",
    ready: "Prête",
    search: "Rechercher un numéro...",
    loading: "Chargement de vos commandes...",
    noOrders: "Aucune commande trouvée",
    emptyDescription: "Vos commandes apparaîtront ici.",
    browse: "Voir le menu",
    cancelTitle: "Annuler la commande ?",
    cancelDescription: "Voulez-vous vraiment annuler cette commande ? Cette action est irréversible.",
    keepOrder: "Conserver",
    confirmCancel: "Annuler la commande",
    footer: "Cuisine brésilienne · Fait avec amour",
    order: "Commande",
    quantity: "Quantité",
    total: "Total",
    tracking: "Suivi de commande",
    pickup: "À emporter",
    delivery: "Livraison",
    cancelledMessage: "Cette commande a été annulée.",
    cancelSuccess: "Votre commande a été annulée avec succès.",
    refreshed: "Commandes actualisées avec succès.",
    checking: "Vérification de votre compte...",
    wait: "Veuillez patienter.",
    loginRequired: "Connexion requise",
    loginMessage: "Connectez-vous sur le site principal pour consulter vos commandes.",
    accessDenied: "Accès refusé",
    forbidden: "Vous n'avez pas la permission d'accéder à cette page.",
    sessionExpired: "Votre session a expiré. Reconnectez-vous.",
    connectionError: "Impossible de joindre le serveur. Vérifiez que le backend fonctionne.",
    loadError: "Impossible de charger vos commandes.",
    cancelError: "Impossible d'annuler cette commande.",
    unknown: "Inconnu",
    hello: "Bonjour",
    noMatchingOrders: "Aucune commande ne correspond à votre recherche.",
    onlyPending: "Seules les commandes en attente peuvent être annulées.",
    accountError: "Impossible de vérifier votre compte.",
    language: "Langue"
  }
};

function validLanguage(value) {
  return ["en", "pt", "fr"].includes(value);
}

if (!validLanguage(lang)) {
  lang = "en";
}

const t = key => I[lang][key] || I.en[key] || key;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function escapeHTML(value) {

  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function formatMoney(value) {

  if (
    value == null ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(Number(value));
}

function formatDate(value) {

  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const locale = {
    en: "en-GB",
    pt: "pt-BR",
    fr: "fr-FR"
  }[lang];

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function statusLabel(status) {

  const validStatuses = [
    ...STATUS_STEPS,
    "cancelled"
  ];

  return validStatuses.includes(status)
    ? t(status)
    : t("unknown");
}

function statusClass(status) {

  const validStatuses = [
    ...STATUS_STEPS,
    "cancelled"
  ];

  return validStatuses.includes(status)
    ? status
    : "unknown";
}

// ==========================================
// LANGUAGE SYSTEM
// ==========================================

function applyLanguage() {

  document.documentElement.lang = {
    en: "en",
    pt: "pt-BR",
    fr: "fr"
  }[lang];

  document.title = `${t("title")} | Comida`;

  $("languageSelect").value = lang;

  syncLangUI();

  document.querySelectorAll("[data-i18n]")
    .forEach(element => {

      element.textContent =
        t(element.dataset.i18n);

    });

  $("orderSearch").placeholder = t("search");

  $("orderSearch").setAttribute(
    "aria-label",
    t("search")
  );

  if (currentUser) {

    $("customerName").textContent =
      `${t("hello")}, ${currentUser.name || ""}!`;

    renderOrders();

  } else {

    renderAccessState();
  }
}

$("languageSelect").addEventListener(
  "change",
  event => {

    lang = validLanguage(event.target.value)
      ? event.target.value
      : "en";

    localStorage.setItem(LANG_KEY, lang);

    applyLanguage();
  }
);

// ==========================================
// CUSTOM SVG LANGUAGE DROPDOWN
// ==========================================

function syncLangUI() {

  const current = document.querySelector(
    `#langlist li[data-l="${lang}"]`
  );

  if (!current) return;

  $("langflag").innerHTML =
    current.querySelector(".fl").innerHTML;

  $("langcode").textContent =
    lang.toUpperCase();

  $("langbtn").setAttribute(
    "aria-label",
    t("language")
  );

  $("langlist").setAttribute(
    "aria-label",
    t("language")
  );

  document.querySelectorAll("#langlist li")
    .forEach(li => {

      li.setAttribute(
        "aria-selected",
        String(li.dataset.l === lang)
      );

    });
}

function openLanguageDropdown() {

  $("langsw").classList.add("open");

  $("langbtn").setAttribute(
    "aria-expanded",
    "true"
  );
}

function closeLanguageDropdown() {

  $("langsw").classList.remove("open");

  $("langbtn").setAttribute(
    "aria-expanded",
    "false"
  );
}

$("langbtn").addEventListener(
  "click",
  event => {

    event.stopPropagation();

    if ($("langsw").classList.contains("open")) {

      closeLanguageDropdown();

    } else {

      openLanguageDropdown();
    }
  }
);

function selectLanguage(li) {

  if (!li || !validLanguage(li.dataset.l)) {
    return;
  }

  $("languageSelect").value = li.dataset.l;

  $("languageSelect").dispatchEvent(
    new Event("change")
  );

  closeLanguageDropdown();

  $("langbtn").focus();
}

$("langlist").addEventListener(
  "click",
  event => {

    const li = event.target.closest("li");

    selectLanguage(li);
  }
);

// ==========================================
// LANGUAGE KEYBOARD NAVIGATION
// ==========================================

$("langbtn").addEventListener(
  "keydown",
  event => {

    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp"
    ) {

      event.preventDefault();

      openLanguageDropdown();

      const options = Array.from(
        document.querySelectorAll("#langlist li")
      );

      const selected = options.find(
        li => li.dataset.l === lang
      );

      (selected || options[0])?.focus();
    }
  }
);

$("langlist").addEventListener(
  "keydown",
  event => {

    const options = Array.from(
      document.querySelectorAll("#langlist li")
    );

    const currentIndex = options.indexOf(
      event.target.closest("li")
    );

    if (
      event.key === "Enter" ||
      event.key === " "
    ) {

      event.preventDefault();

      selectLanguage(
        event.target.closest("li")
      );

    } else if (event.key === "ArrowDown") {

      event.preventDefault();

      const nextIndex =
        (currentIndex + 1) % options.length;

      options[nextIndex]?.focus();

    } else if (event.key === "ArrowUp") {

      event.preventDefault();

      const previousIndex =
        (currentIndex - 1 + options.length) %
        options.length;

      options[previousIndex]?.focus();

    } else if (event.key === "Home") {

      event.preventDefault();

      options[0]?.focus();

    } else if (event.key === "End") {

      event.preventDefault();

      options[options.length - 1]?.focus();
    }
  }
);

document.addEventListener(
  "click",
  event => {

    if (!$("langsw").contains(event.target)) {

      closeLanguageDropdown();
    }
  }
);

document.addEventListener(
  "focusin",
  event => {

    if (!$("langsw").contains(event.target)) {

      closeLanguageDropdown();
    }
  }
);

document.addEventListener(
  "keydown",
  event => {

    if (
      event.key === "Escape" &&
      $("langsw").classList.contains("open")
    ) {

      closeLanguageDropdown();

      $("langbtn").focus();
    }
  }
);

// ==========================================
// NOTIFICATIONS
// ==========================================

function notify(message, error = false) {

  const notice = $("notice");

  clearTimeout(noticeTimer);

  notice.textContent = message;

  notice.classList.toggle("error", error);

  notice.hidden = false;

  noticeTimer = setTimeout(() => {

    notice.hidden = true;

  }, 5000);
}

// ==========================================
// ACCESS CONTROL
// ==========================================

function renderAccessState() {

  const messages = {
    checking: ["checking", "wait"],
    login: ["loginRequired", "loginMessage"],
    expired: ["loginRequired", "sessionExpired"],
    forbidden: ["accessDenied", "forbidden"],
    connection: ["accessDenied", "connectionError"],
    error: ["accessDenied", "accountError"]
  };

  const keys = messages[accessState] ||
    messages.error;

  $("accessTitle").textContent = t(keys[0]);

  $("accessMessage").textContent = t(keys[1]);

  $("loginLink").hidden =
    accessState === "checking";
}

function denyAccess(state) {

  currentUser = null;

  orders = [];

  ordersLoaded = false;

  selectedOrderId = null;

  accessState = state;

  clearInterval(refreshTimer);

  clearTimeout(noticeTimer);

  refreshTimer = null;

  $("ordersPage").hidden = true;

  $("logoutBtn").hidden = true;

  $("accessScreen").hidden = false;

  $("orderList").innerHTML = "";

  $("customerName").textContent = "";

  $("notice").hidden = true;

  $("loadingState").hidden = true;

  $("emptyState").hidden = true;

  updateStatistics();

  if ($("cancelModal").open) {

    $("cancelModal").close();
  }

  renderAccessState();
}

// ==========================================
// BACKEND API REQUESTS
// ==========================================

async function apiRequest(
  endpoint,
  method = "GET"
) {

  const token = getToken();

  if (!token) {

    denyAccess("login");

    throw new Error(t("loginRequired"));
  }

  let response;

  try {

    response = await fetch(
      `${API}${endpoint}`,
      {
        method,

        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json"
        },

        cache: "no-store"
      }
    );

  } catch (error) {

    const connectionError =
      new Error(t("connectionError"));

    connectionError.connection = true;

    throw connectionError;
  }

  // Ignore responses from an old session.

  if (getToken() !== token) {

    denyAccess("login");

    throw new Error(t("loginRequired"));
  }

  // Invalid or expired authentication token.

  if (
    response.status === 401 ||
    response.status === 422
  ) {

    localStorage.removeItem(TOKEN_KEY);

    denyAccess("expired");

    throw new Error(t("sessionExpired"));
  }

  // Permission denied.

  if (response.status === 403) {

    denyAccess("forbidden");

    throw new Error(t("forbidden"));
  }

  const data = await response.json().catch(
    () => null
  );

  if (getToken() !== token) {

    denyAccess("login");

    throw new Error(t("loginRequired"));
  }

  if (!response.ok) {

    throw new Error(
      data?.error ||
      data?.message ||
      data?.msg ||
      t("loadError")
    );
  }

  if (!data) {

    throw new Error(t("loadError"));
  }

  return data;
}

// ==========================================
// CHECK CURRENT USER
// ==========================================

async function checkAccess() {

  if (!getToken()) {

    denyAccess("login");

    return false;
  }

  try {

    const data = await apiRequest("/auth/me");

    currentUser = data.user || data;

    if (!currentUser?.id) {

      denyAccess("error");

      return false;
    }

    $("accessScreen").hidden = true;

    $("ordersPage").hidden = false;

    $("logoutBtn").hidden = false;

    $("customerName").textContent =
      `${t("hello")}, ${currentUser.name || ""}!`;

    return true;

  } catch (error) {

    console.error(
      "Authentication error:",
      error
    );

    if (
      accessState !== "expired" &&
      accessState !== "forbidden" &&
      accessState !== "login"
    ) {

      denyAccess(
        error.connection
          ? "connection"
          : "error"
      );
    }

    return false;
  }
}

// ==========================================
// LOAD ORDERS FROM BACKEND
// ==========================================

async function loadOrders(
  showNotification = false
) {

  if (
    !currentUser ||
    loading ||
    cancelling ||
    $("cancelModal").open
  ) {
    return;
  }

  loading = true;

  $("refreshBtn").disabled = true;

  if (!ordersLoaded) {

    $("loadingState").hidden = false;

    $("emptyState").hidden = true;
  }

  try {

    const data = await apiRequest("/orders/");

    if (!currentUser) return;

    if (Array.isArray(data)) {

      orders = data;

    } else if (Array.isArray(data.orders)) {

      orders = data.orders;

    } else {

      throw new Error(t("loadError"));
    }

    orders.sort((a, b) => {

      const dateA =
        new Date(a.created_at).getTime() || 0;

      const dateB =
        new Date(b.created_at).getTime() || 0;

      return dateB - dateA ||
        Number(b.id) - Number(a.id);
    });

    ordersLoaded = true;

    updateStatistics();

    if (showNotification) {

      notify(t("refreshed"));
    }

  } catch (error) {

    console.error(
      "Order loading error:",
      error
    );

    if (currentUser) {

      notify(
        error.message || t("loadError"),
        true
      );
    }

  } finally {

    loading = false;

    $("loadingState").hidden = true;

    $("refreshBtn").disabled = false;

    if (currentUser) {

      renderOrders();
    }
  }
}

// ==========================================
// ORDER STATISTICS
// ==========================================

function updateStatistics() {

  $("totalOrders").textContent =
    orders.length;

  $("activeOrders").textContent =
    orders.filter(order =>
      ACTIVE_STATUSES.includes(order.status)
    ).length;

  $("completedOrders").textContent =
    orders.filter(order =>
      order.status === "completed"
    ).length;

  $("cancelledOrders").textContent =
    orders.filter(order =>
      order.status === "cancelled"
    ).length;
}

// ==========================================
// ORDER FILTERING AND SEARCH
// ==========================================

function getFilteredOrders() {

  const search = $("orderSearch")
    .value
    .trim()
    .toLowerCase()
    .replace(/^#/, "");

  return orders.filter(order => {

    let matchesFilter = true;

    if (currentFilter === "active") {

      matchesFilter =
        ACTIVE_STATUSES.includes(order.status);

    } else if (currentFilter !== "all") {

      matchesFilter =
        order.status === currentFilter;
    }

    const items = Array.isArray(order.items)
      ? order.items
      : [];

    const matchesSearch =
      !search ||
      String(order.id).includes(search) ||
      items.some(item =>

        String(
          item.dish_name ||
          item.dish?.name ||
          item.name ||
          ""
        ).toLowerCase().includes(search)

      );

    return matchesFilter && matchesSearch;
  });
}

document.querySelectorAll(".filter")
  .forEach(button => {

    button.addEventListener("click", () => {

      currentFilter = button.dataset.filter;

      document.querySelectorAll(".filter")
        .forEach(item => {

          const active =
            item.dataset.filter === currentFilter;

          item.classList.toggle(
            "active",
            active
          );

          item.setAttribute(
            "aria-pressed",
            String(active)
          );
        });

      renderOrders();
    });
  });

$("orderSearch").addEventListener(
  "input",
  renderOrders
);

// ==========================================
// RENDER ORDER ITEMS
// ==========================================

function renderOrderItems(items) {

  if (!Array.isArray(items)) {

    return "";
  }

  return items.map(item => {

    const dishName =
      item.dish_name ||
      item.dish?.name ||
      item.name ||
      t("unknown");

    const dishId =
      item.dish_id || item.dish?.id;

    const image = MENU_IMAGES[dishId];

    const subtotal =
      item.subtotal ??
      (
        Number(item.unit_price) *
        Number(item.quantity)
      );

    return `
      <div class="order-item">

        ${
          image
            ? `
              <img
                class="item-image"
                src="${escapeHTML(image)}"
                alt="${escapeHTML(dishName)}"
                loading="lazy">
            `
            : `
              <div class="item-image item-placeholder">
                ${FOOD_ICON}
              </div>
            `
        }

        <div class="item-info">

          <h3>
            ${escapeHTML(dishName)}
          </h3>

          <p>
            ${t("quantity")}:
            ${escapeHTML(item.quantity)}
          </p>

          <p>
            ${formatMoney(item.unit_price)}
          </p>

        </div>

        <strong class="item-price">

          ${formatMoney(subtotal)}

        </strong>

      </div>
    `;

  }).join("");
}

// ==========================================
// ORDER TRACKING
// ==========================================

function renderTracking(status) {

  if (status === "cancelled") {

    return `
      <div class="tracking">

        <div class="cancelled-message">

          ${t("cancelledMessage")}

        </div>

      </div>
    `;
  }

  const currentIndex =
    STATUS_STEPS.indexOf(status);

  if (currentIndex === -1) {

    return "";
  }

  return `
    <div class="tracking">

      <h3>${t("tracking")}</h3>

      <div class="tracking-steps">

        ${STATUS_STEPS.map((step, index) => {

          let state = "";

          if (
            index < currentIndex ||
            status === "completed"
          ) {

            state = "done";

          } else if (index === currentIndex) {

            state = "current";
          }

          return `
            <div
              class="tracking-step ${state}"
              ${
                index === currentIndex
                  ? 'aria-current="step"'
                  : ""
              }>

              <div class="step-circle">

                ${
                  state === "done"
                    ? CHECK_ICON
                    : index + 1
                }

              </div>

              <span class="step-label">

                ${t(step)}

              </span>

            </div>
          `;

        }).join("")}

      </div>

    </div>
  `;
}

// ==========================================
// RENDER INDIVIDUAL ORDER CARD
// ==========================================

function renderOrderCard(order) {

  const orderType =
    order.order_type === "delivery"
      ? t("delivery")
      : order.order_type === "pickup"
        ? t("pickup")
        : t("unknown");

  return `
    <article class="order-card">

      <div class="order-header">

        <div>

          <h2>
            ${t("order")} #${escapeHTML(order.id)}
          </h2>

          <div class="order-meta">

            <span>
              ${escapeHTML(formatDate(order.created_at))}
            </span>

            <span aria-hidden="true">·</span>

            <span>
              ${escapeHTML(orderType)}
            </span>

          </div>

        </div>

        <span
          class="status-badge status-${statusClass(order.status)}">

          ${statusLabel(order.status)}

        </span>

      </div>

      <div class="order-items">

        ${renderOrderItems(order.items)}

      </div>

      ${renderTracking(order.status)}

      <div class="order-footer">

        <div class="order-total">

          <span>${t("total")}</span>

          <strong>
            ${formatMoney(order.total_price)}
          </strong>

        </div>

        ${
          order.status === "pending"
            ? `
              <button
                type="button"
                class="cancel-order-btn"
                data-cancel-id="${escapeHTML(order.id)}"
                ${loading || cancelling ? "disabled" : ""}>

                ${t("confirmCancel")}

              </button>
            `
            : ""
        }

      </div>

    </article>
  `;
}

// ==========================================
// RENDER ALL ORDERS
// ==========================================

function renderOrders() {

  if (!currentUser) return;

  const filteredOrders = getFilteredOrders();

  const list = $("orderList");

  $("emptyState").hidden =
    !ordersLoaded ||
    filteredOrders.length > 0 ||
    loading;

  const emptyDescription =
    $("emptyState").querySelector(
      '[data-i18n="emptyDescription"]'
    );

  emptyDescription.textContent =
    orders.length
      ? t("noMatchingOrders")
      : t("emptyDescription");

  list.innerHTML = filteredOrders
    .map(renderOrderCard)
    .join("");

  // Replace missing food images with SVG icons.

  list.querySelectorAll("img.item-image")
    .forEach(image => {

      function replaceMissingImage() {

        const placeholder =
          document.createElement("div");

        placeholder.className =
          "item-image item-placeholder";

        placeholder.innerHTML = FOOD_ICON;

        image.replaceWith(placeholder);
      }

      image.addEventListener(
        "error",
        replaceMissingImage,
        { once: true }
      );

      if (
        image.complete &&
        image.naturalWidth === 0
      ) {

        replaceMissingImage();
      }

    });
}

// ==========================================
// OPEN CANCEL CONFIRMATION
// ==========================================

$("orderList").addEventListener(
  "click",
  event => {

    const button = event.target.closest(
      "[data-cancel-id]"
    );

    if (
      !button ||
      cancelling ||
      loading ||
      !currentUser
    ) {
      return;
    }

    const id = Number(
      button.dataset.cancelId
    );

    const order = orders.find(
      item => Number(item.id) === id
    );

    if (
      !order ||
      order.status !== "pending"
    ) {

      notify(t("onlyPending"), true);

      return;
    }

    selectedOrderId = id;

    $("cancelError").hidden = true;

    $("cancelError").textContent = "";

    $("cancelModal").showModal();
  }
);

// ==========================================
// KEEP ORDER
// ==========================================

$("keepOrderBtn").addEventListener(
  "click",
  () => {

    if (cancelling) return;

    selectedOrderId = null;

    $("cancelModal").close();
  }
);

$("cancelModal").addEventListener(
  "cancel",
  event => {

    if (cancelling) {

      event.preventDefault();

    } else {

      selectedOrderId = null;
    }
  }
);

// ==========================================
// CANCEL ORDER THROUGH BACKEND
// ==========================================

$("confirmCancelBtn").addEventListener(
  "click",
  async () => {

    if (
      !selectedOrderId ||
      cancelling ||
      loading ||
      !currentUser
    ) {
      return;
    }

    const orderId = selectedOrderId;

    const selectedOrder = orders.find(
      item => Number(item.id) === orderId
    );

    if (
      !selectedOrder ||
      selectedOrder.status !== "pending"
    ) {

      $("cancelError").textContent =
        t("onlyPending");

      $("cancelError").hidden = false;

      return;
    }

    cancelling = true;

    let shouldRefresh = false;

    $("confirmCancelBtn").disabled = true;

    $("keepOrderBtn").disabled = true;

    $("refreshBtn").disabled = true;

    $("cancelError").hidden = true;

    try {

      const data = await apiRequest(
        `/orders/${orderId}/cancel`,
        "PATCH"
      );

      if (!currentUser) return;

      const order = orders.find(
        item => Number(item.id) === orderId
      );

      if (order) {

        order.status =
          data.order?.status || "cancelled";
      }

      $("cancelModal").close();

      selectedOrderId = null;

      updateStatistics();

      notify(t("cancelSuccess"));

      shouldRefresh = true;

    } catch (error) {

      console.error(
        "Cancellation error:",
        error
      );

      if (currentUser) {

        $("cancelError").textContent =
          error.message || t("cancelError");

        $("cancelError").hidden = false;
      }

    } finally {

      cancelling = false;

      $("confirmCancelBtn").disabled = false;

      $("keepOrderBtn").disabled = false;

      $("refreshBtn").disabled = false;

      if (currentUser) {

        renderOrders();
      }
    }

    if (
      shouldRefresh &&
      currentUser
    ) {

      await loadOrders();
    }
  }
);

// ==========================================
// MANUAL REFRESH
// ==========================================

$("refreshBtn").addEventListener(
  "click",
  () => loadOrders(true)
);

// ==========================================
// AUTOMATIC ORDER STATUS REFRESH
// ==========================================

function startAutoRefresh() {

  clearInterval(refreshTimer);

  refreshTimer = setInterval(() => {

    if (
      currentUser &&
      !document.hidden &&
      !loading &&
      !cancelling &&
      !$("cancelModal").open
    ) {

      loadOrders();
    }

  }, 30000);
}

document.addEventListener(
  "visibilitychange",
  () => {

    if (
      !document.hidden &&
      currentUser &&
      !$("cancelModal").open
    ) {

      loadOrders();
    }
  }
);

// ==========================================
// LOGOUT
// ==========================================

$("logoutBtn").addEventListener(
  "click",
  () => {

    localStorage.removeItem(TOKEN_KEY);

    denyAccess("login");

    window.location.href = "index.html";
  }
);

// ==========================================
// SESSION CHANGES IN OTHER TABS
// ==========================================

window.addEventListener(
  "storage",
  event => {

    if (
      event.key === TOKEN_KEY ||
      event.key === null
    ) {

      denyAccess("login");

      if (getToken()) {

        window.location.reload();
      }
    }

    if (event.key === LANG_KEY) {

      lang = validLanguage(event.newValue)
        ? event.newValue
        : "en";

      applyLanguage();
    }
  }
);

// ==========================================
// INITIALIZE MY ORDERS PAGE
// ==========================================

async function initialize() {

  applyLanguage();

  const allowed = await checkAccess();

  if (!allowed) return;

  await loadOrders();

  if (currentUser) {

    startAutoRefresh();
  }
}

initialize();