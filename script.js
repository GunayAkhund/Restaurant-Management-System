const API_BASE_URL = "https://restaurant-management-system-v4si.onrender.com";
const API = `${API_BASE_URL}/api`;
const WHATSAPP_NUMBER = "994500000000";

let MENU = [];
let CATS = ["All"];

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
// BACKEND MENU AND DYNAMIC CATEGORIES
// ==========================================

async function loadMenu() {
  try {
    const [dishesResponse, categoriesResponse] =
      await Promise.all([
        fetch(`${API}/menu/dishes`, {
          cache: "no-store"
        }),

        fetch(`${API}/menu/categories`, {
          cache: "no-store"
        })
      ]);

    if (!dishesResponse.ok || !categoriesResponse.ok) {
      throw new Error("Could not load menu");
    }

    const dishes = await dishesResponse.json();
    const categories = await categoriesResponse.json();

    const categoryNames = categories.map(category =>
      category.name === "Desserts"
        ? "Sweets"
        : category.name
    );

    const preferredOrder = [
      "Mains",
      "Snacks",
      "Sweets",
      "Drinks"
    ];

    CATS = [
      "All",

      ...preferredOrder.filter(name =>
        categoryNames.includes(name)
      ),

      ...categoryNames.filter(name =>
        !preferredOrder.includes(name) &&
        name !== "All"
      )
    ];

    CATS = [...new Set(CATS)];

    MENU = dishes.map(dish => ({
      id: dish.id,
      n: dish.name,
      d: dish.description,
      p: Number(dish.price),

      c: dish.category.name === "Desserts"
        ? "Sweets"
        : dish.category.name,
      img: dish.image_url
        ? new URL(dish.image_url, API_BASE_URL + "/").href
        : MENU_IMAGES[dish.id] || ""
    }));

    if (!CATS.includes(cat)) {
      cat = "All";
    }

    tabs();
    grid();
    render();

  } catch (error) {
    console.error("Menu API error:", error);
    toast(t("menuError"));
  }
}

// ==========================================
// TRANSLATIONS
// ==========================================

const I = {
  en: {
    nm: "Menu",
    nc: "Contact",
    ns: "Our story",
    cart: "Cart",

    h1: "Sabor do Brasil, at your table.",

    hp: "Slow-cooked feijoada, fresh moqueca and warm pão de queijo. Order for pickup or delivery.",

    order: "Order now",

    s1: "Free delivery over R$ 120",
    s2: "Cooked fresh daily",
    s3: "Open 11:00 – 23:00",

    mt: "Today's menu",

    ms: "Classic dishes from across Brazil. Add to your cart and check out in a minute.",

    cat_All: "All",
    cat_Mains: "Mains",
    cat_Snacks: "Snacks",
    cat_Sweets: "Sweets",
    cat_Drinks: "Drinks",

    add: "Add to cart",

    empty: "Your cart is empty. Pick something from the menu.",

    added: "{n} added to cart",

    placed: "Order placed. Obrigado!",

    invalid: "Add your name, a valid email and a message",

    sent: "Message sent. We'll reply within one business day.",

    contactUnavailable: "Online messaging is not connected yet. Please contact us by email.",

    cart_h: "Your cart",
    total: "Total",
    checkout: "Place order",

    ch: "Contact Comida",

    cc: "Call center",
    cc_s: "Orders and questions, daily 09:00–23:00",

    em: "Email",
    em_s: "We reply within one business day",

    rs: "Restaurant",
    rs_s: "Open daily 11:00–23:00",

    mh: "Send us a message",

    ph_n: "Your name",
    ph_e: "Your email",
    ph_m: "How can we help?",

    send: "Send message",

    gm: "Open in Google Maps",

    st_h: "Food made the way<br>Brazilian families cook it.",

    st_p1: "Comida started as a Sunday table: black beans simmering since morning, cousins arguing over the last coxinha.",

    st_p2: "We cook in small batches with ingredients from Brazilian growers and local farms, and we pack everything to arrive hot.",

    cap1: "The main dining hall",
    cap2: "Under the chandeliers",
    cap3: "The red room",

    tc: "Contact – Comida",
    th: "Comida – Brazilian kitchen",

    al_cart: "Open cart",
    al_close: "Close cart",
    al_lang: "Language",

    loginRequired: "Please log in first.",

    menuError: "Could not load the menu.",

    orderError: "Could not place your order."
  },

  pt: {
    nm: "Cardápio",
    nc: "Contato",
    ns: "Nossa história",
    cart: "Carrinho",

    h1: "Sabor do Brasil, na sua mesa.",

    hp: "Feijoada de cozimento lento, moqueca fresca e pão de queijo quentinho. Peça para retirar ou receber em casa.",

    order: "Peça agora",

    s1: "Entrega grátis acima de R$ 120",
    s2: "Feito na hora, todos os dias",
    s3: "Aberto das 11:00 às 23:00",

    mt: "Cardápio de hoje",

    ms: "Pratos clássicos de todo o Brasil. Adicione ao carrinho e finalize em um minuto.",

    cat_All: "Todos",
    cat_Mains: "Pratos principais",
    cat_Snacks: "Petiscos",
    cat_Sweets: "Doces",
    cat_Drinks: "Bebidas",

    add: "Adicionar",

    empty: "Seu carrinho está vazio. Escolha algo no cardápio.",

    added: "{n} adicionado ao carrinho",

    placed: "Pedido feito. Obrigado!",

    invalid: "Informe seu nome, um e-mail válido e uma mensagem",

    sent: "Mensagem enviada. Respondemos em até um dia útil.",

    contactUnavailable: "O envio de mensagens ainda não está conectado. Entre em contato por e-mail.",

    cart_h: "Seu carrinho",
    total: "Total",
    checkout: "Finalizar pedido",

    ch: "Fale com a Comida",

    cc: "Central de atendimento",
    cc_s: "Pedidos e dúvidas, todos os dias das 09:00 às 23:00",

    em: "E-mail",
    em_s: "Respondemos em até um dia útil",

    rs: "Restaurante",
    rs_s: "Aberto todos os dias das 11:00 às 23:00",

    mh: "Envie uma mensagem",

    ph_n: "Seu nome",
    ph_e: "Seu e-mail",
    ph_m: "Como podemos ajudar?",

    send: "Enviar mensagem",

    gm: "Abrir no Google Maps",

    st_h: "Comida feita como as famílias<br>brasileiras cozinham.",

    st_p1: "A Comida nasceu numa mesa de domingo: feijão preto no fogo desde cedo, primos disputando a última coxinha.",

    st_p2: "Cozinhamos em pequenos lotes com ingredientes de produtores brasileiros e fazendas locais, e embalamos tudo para chegar quente.",

    cap1: "O salão principal",
    cap2: "Sob os lustres",
    cap3: "A sala vermelha",

    tc: "Contato – Comida",
    th: "Comida – Cozinha brasileira",

    al_cart: "Abrir carrinho",
    al_close: "Fechar carrinho",
    al_lang: "Idioma",

    loginRequired: "Faça login primeiro.",

    menuError: "Não foi possível carregar o cardápio.",

    orderError: "Não foi possível realizar o pedido.",

    d1: "Feijão preto cozido lentamente com carne de porco, servido com arroz, couve e laranja.",

    d2: "Ensopado de peixe com leite de coco, azeite de dendê, pimentões e coentro.",

    d3: "Picanha grelhada com farofa, vinagrete e batata frita.",

    d4: "Pão de queijo quentinho, crocante por fora e macio por dentro.",

    d5: "Frango desfiado em massa dourada frita com catupiry.",

    d6: "Pastéis crocantes recheados com queijo ou carne.",

    d7: "Trufas de chocolate passadas no granulado.",

    d8: "Açaí com banana, granola e mel.",

    d9: "Pudim cremoso de leite condensado com calda de caramelo.",

    d10: "Cachaça, limão e açúcar com gelo.",

    d11: "O refrigerante favorito do Brasil, bem gelado.",

    d12: "Água de coco fresca, servida no próprio coco."
  },

  fr: {
    nm: "Menu",
    nc: "Contact",
    ns: "Notre histoire",
    cart: "Panier",

    h1: "Sabor do Brasil, à votre table.",

    hp: "Feijoada mijotée lentement, moqueca fraîche et pão de queijo tout chaud. Commandez à emporter ou en livraison.",

    order: "Commander",

    s1: "Livraison offerte dès R$ 120",
    s2: "Cuisiné frais chaque jour",
    s3: "Ouvert de 11h00 à 23h00",

    mt: "Le menu du jour",

    ms: "Des plats classiques de tout le Brésil. Ajoutez au panier et commandez en une minute.",

    cat_All: "Tout",
    cat_Mains: "Plats",
    cat_Snacks: "En-cas",
    cat_Sweets: "Desserts",
    cat_Drinks: "Boissons",

    add: "Ajouter",

    empty: "Votre panier est vide. Choisissez un plat dans le menu.",

    added: "{n} ajouté au panier",

    placed: "Commande passée. Obrigado !",

    invalid: "Indiquez votre nom, un e-mail valide et un message",

    sent: "Message envoyé. Nous répondons sous un jour ouvré.",

    contactUnavailable: "La messagerie en ligne n'est pas encore connectée. Contactez-nous par e-mail.",

    cart_h: "Votre panier",
    total: "Total",
    checkout: "Passer la commande",

    ch: "Contactez Comida",

    cc: "Service client",
    cc_s: "Commandes et questions, tous les jours de 09h00 à 23h00",

    em: "E-mail",
    em_s: "Réponse sous un jour ouvré",

    rs: "Restaurant",
    rs_s: "Ouvert tous les jours de 11h00 à 23h00",

    mh: "Envoyez-nous un message",

    ph_n: "Votre nom",
    ph_e: "Votre e-mail",
    ph_m: "Comment pouvons-nous vous aider ?",

    send: "Envoyer le message",

    gm: "Ouvrir dans Google Maps",

    st_h: "Une cuisine comme la font<br>les familles brésiliennes.",

    st_p1: "Comida est née d'une table de dimanche : haricots noirs qui mijotent depuis le matin, des cousins qui se disputent la dernière coxinha.",

    st_p2: "Nous cuisinons en petites quantités avec des produits de producteurs brésiliens et de fermes locales, et tout est emballé pour arriver chaud.",

    cap1: "La salle principale",
    cap2: "Sous les lustres",
    cap3: "La salle rouge",

    tc: "Contact – Comida",
    th: "Comida – Cuisine brésilienne",

    al_cart: "Ouvrir le panier",
    al_close: "Fermer le panier",
    al_lang: "Langue",

    loginRequired: "Connectez-vous d'abord.",

    menuError: "Impossible de charger le menu.",

    orderError: "Impossible de passer la commande.",

    d1: "Haricots noirs mijotés avec du porc, servis avec riz, chou vert et orange.",

    d2: "Ragoût de poisson au lait de coco, huile de palme, poivrons et coriandre.",

    d3: "Picanha grillée avec farofa, vinaigrette et frites.",

    d4: "Petits pains au fromage tout chauds, croustillants dehors et moelleux dedans.",

    d5: "Poulet effiloché en pâte dorée frite, au catupiry.",

    d6: "Chaussons croustillants garnis de fromage ou de bœuf.",

    d7: "Truffes au chocolat roulées dans des vermicelles.",

    d8: "Açaí avec banane, granola et miel.",

    d9: "Flan soyeux au lait concentré et caramel.",

    d10: "Cachaça, citron vert et sucre sur glace.",

    d11: "Le soda préféré des Brésiliens, bien frais.",

    d12: "Eau de coco fraîche, servie dans la noix de coco."
  }
};

// ==========================================
// ACCOUNT TRANSLATIONS
// ==========================================

const AUTH = {
  en: {
    login: "Log in",
    account: "My account",
    welcome: "Welcome back",
    email: "Email",
    password: "Password",
    name: "Full name",
    create: "Create an account",
    register: "Create account",
    showRegister: "Don't have an account? Register",
    showLogin: "Already have an account? Log in",
    registered: "Account created! Please log in.",
    success: "Successfully logged in!",
    logout: "Log out",
    loggedOut: "Successfully logged out!",
    orders: "My orders",
    noOrders: "You have no orders yet.",
    loading: "Loading...",
    error: "Could not load your account.",
    order: "Order",
    status: "Status"
  },

  pt: {
    login: "Entrar",
    account: "Minha conta",
    welcome: "Bem-vindo de volta",
    email: "E-mail",
    password: "Senha",
    name: "Nome completo",
    create: "Criar uma conta",
    register: "Criar conta",
    showRegister: "Não tem conta? Cadastre-se",
    showLogin: "Já tem conta? Entre",
    registered: "Conta criada! Faça login.",
    success: "Login realizado com sucesso!",
    logout: "Sair",
    loggedOut: "Sessão encerrada!",
    orders: "Meus pedidos",
    noOrders: "Você ainda não tem pedidos.",
    loading: "Carregando...",
    error: "Não foi possível carregar sua conta.",
    order: "Pedido",
    status: "Estado"
  },

  fr: {
    login: "Connexion",
    account: "Mon compte",
    welcome: "Bon retour",
    email: "E-mail",
    password: "Mot de passe",
    name: "Nom complet",
    create: "Créer un compte",
    register: "Créer un compte",
    showRegister: "Pas de compte ? Inscrivez-vous",
    showLogin: "Déjà un compte ? Connectez-vous",
    registered: "Compte créé ! Connectez-vous.",
    success: "Connexion réussie !",
    logout: "Déconnexion",
    loggedOut: "Déconnexion réussie !",
    orders: "Mes commandes",
    noOrders: "Vous n'avez aucune commande.",
    loading: "Chargement...",
    error: "Impossible de charger votre compte.",
    order: "Commande",
    status: "Statut"
  }
};

// ==========================================
// GLOBAL VARIABLES
// ==========================================

let lang = null;
let cat = "All";
let cart = {};
let ordering = false;

let currentUser = null;
let authBusy = false;

const $ = id => document.getElementById(id);

const t = k =>
  (I[lang] && I[lang][k]) || I.en[k] || "";

const at = k =>
  (AUTH[lang] || AUTH.en)[k];

const fmt = v =>
  "R$ " + Number(v).toFixed(2).replace(".", ",");

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ==========================================
// LANGUAGE SYSTEM
// ==========================================

function setTitle() {
  document.title = t(
    document.body.classList.contains("pg-contact")
      ? "tc"
      : "th"
  );
}

function applyLang() {
  document.documentElement.lang = {
    en: "en",
    pt: "pt-BR",
    fr: "fr"
  }[lang];

  document.querySelectorAll("[data-i18n]").forEach(e => {
    e.innerHTML = t(e.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-ph]").forEach(e => {
    e.placeholder = t(e.dataset.i18nPh);
  });

  document.querySelectorAll("[data-i18n-al]").forEach(e => {
    e.setAttribute(
      "aria-label",
      t(e.dataset.i18nAl)
    );
  });

  tabs();
  grid();
  render();
  setTitle();
  syncLangUI();
  updateAuthUI();
}

function syncLangUI() {
  const cur = document.querySelector(
    '#langlist li[data-l="' + lang + '"]'
  );

  if (!cur) return;

  $("langflag").innerHTML =
    cur.querySelector(".fl").innerHTML;

  $("langcode").textContent =
    lang.toUpperCase();

  document.querySelectorAll("#langlist li").forEach(li => {
    li.setAttribute(
      "aria-selected",
      li.dataset.l === lang
    );
  });
}

// ==========================================
// DYNAMIC MENU CATEGORIES
// ==========================================

function tabs() {
  $("tabs").innerHTML = CATS.map(c => `
    <button
      class="tab"
      aria-pressed="${c === cat}"
      data-c="${escapeHTML(c)}">
      ${escapeHTML(t("cat_" + c) || c)}
    </button>
  `).join("");
}

// ==========================================
// MENU CARDS
// ==========================================

function grid() {
  $("grid").innerHTML = MENU
    .filter(m => cat === "All" || m.c === cat)
    .map(m => `
      <article class="card">

        <div class="thumb">
          <img
            src="${escapeHTML(m.img)}"
            alt="${escapeHTML(m.n)}"
            loading="lazy">
        </div>

        <div class="body">

          <h3>${escapeHTML(m.n)}</h3>

          <p>
            ${escapeHTML(I[lang]["d" + m.id] || m.d)}
          </p>

          <div class="row">

            <span class="price">
              ${fmt(m.p)}
            </span>

            <button
              class="add"
              data-id="${m.id}">
              ${t("add")}
            </button>

          </div>

        </div>

      </article>
    `).join("");
}

// ==========================================
// SHOPPING CART
// ==========================================

function render() {
  const ids = Object.keys(cart).filter(id =>
    MENU.some(m => m.id == id)
  );

  let n = 0;
  let total = 0;

  $("items").innerHTML = ids.length

    ? ids.map(id => {

        const m = MENU.find(x => x.id == id);
        const q = cart[id];

        n += q;
        total += q * m.p;

        return `
          <div class="it">

            <img
              class="e"
              src="${escapeHTML(m.img)}"
              alt="${escapeHTML(m.n)}">

            <div class="n">
              ${escapeHTML(m.n)}
              <small>${fmt(m.p)}</small>
            </div>

            <div class="q">

              <button
                data-m="${id}"
                aria-label="Remove one">
                −
              </button>

              <span>${q}</span>

              <button
                data-p="${id}"
                aria-label="Add one">
                +
              </button>

            </div>

          </div>
        `;

      }).join("")

    : `<p class="empty">${t("empty")}</p>`;

  $("count").textContent = n;

  $("total").textContent = fmt(total);

  $("checkout").disabled = !n || ordering;
}

// ==========================================
// NOTIFICATIONS
// ==========================================

let tt;

function toast(s) {
  const e = $("toast");

  e.textContent = s;

  e.classList.add("on");

  clearTimeout(tt);

  tt = setTimeout(() => {
    e.classList.remove("on");
  }, 1800);
}

// ==========================================
// CART EVENTS
// ==========================================

const open = v =>
  document.body.classList.toggle("open", v);

$("tabs").onclick = e => {
  const c = e.target.dataset.c;

  if (c && CATS.includes(c)) {
    cat = c;

    tabs();
    grid();
  }
};

$("grid").onclick = e => {

  if (ordering) return;

  const id = e.target.dataset.id;

  if (id) {
    const dish = MENU.find(m => m.id == id);

    if (!dish) return;

    cart[id] = (cart[id] || 0) + 1;

    render();

    toast(t("added").replace("{n}", dish.n));
  }
};

$("items").onclick = e => {

  if (ordering) return;

  const p = e.target.dataset.p;
  const m = e.target.dataset.m;

  if (p && cart[p]) {
    cart[p]++;
  }

  if (m && cart[m]) {
    cart[m]--;

    if (!cart[m]) {
      delete cart[m];
    }
  }

  render();
};

$("open").onclick = () => open(true);

$("close").onclick = () => open(false);

$("scrim").onclick = () => open(false);

document.onkeydown = e => {
  if (e.key === "Escape") {
    open(false);
  }
};

// ==========================================
// BACKEND REGISTRATION
// ==========================================

async function registerUser(name, email, password) {

  const response = await fetch(`${API}/auth/register`, {

    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify({
      name,
      email,
      password
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      "Registration failed"
    );
  }

  return data;
}

// ==========================================
// BACKEND LOGIN
// ==========================================

async function loginUser(email, password) {

  const response = await fetch(`${API}/auth/login`, {

    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify({
      email,
      password
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      "Login failed"
    );
  }

  if (!data.access_token) {
    throw new Error("Authentication token is missing");
  }

  localStorage.setItem(
    "comida-access-token",
    data.access_token
  );

  return data;
}

// ==========================================
// LOGOUT
// ==========================================

function logoutUser() {

  localStorage.removeItem("comida-access-token");

  currentUser = null;

  updateAuthUI();
}

// ==========================================
// GET CURRENT USER
// ==========================================

async function getCurrentUser() {

  const token = localStorage.getItem(
    "comida-access-token"
  );

  if (!token) return null;

  const response = await fetch(`${API}/auth/me`, {

    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (
    localStorage.getItem("comida-access-token") !== token
  ) {
    return null;
  }

  if (
    response.status === 401 ||
    response.status === 422
  ) {
    logoutUser();
    return null;
  }

  if (!response.ok) {
    throw new Error("Could not load current user");
  }

  const data = await response.json();

  if (
    localStorage.getItem("comida-access-token") !== token
  ) {
    return null;
  }

  return data.user || data;
}

// ==========================================
// BACKEND ORDER
// ==========================================

async function placeOrder(cart, orderType) {

  const token = localStorage.getItem(
    "comida-access-token"
  );

  if (!token) {
    throw new Error(t("loginRequired"));
  }

  const items = Object.entries(cart).map(
    ([id, quantity]) => ({
      dish_id: Number(id),
      quantity: Number(quantity)
    })
  );

  const response = await fetch(`${API}/orders/`, {

    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },

    body: JSON.stringify({
      order_type: orderType,
      items
    })
  });

  const data = await response.json();

  if (
    response.status === 401 ||
    response.status === 422
  ) {

    if (
      localStorage.getItem("comida-access-token") === token
    ) {
      logoutUser();
    }

    throw new Error(t("loginRequired"));
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      t("orderError")
    );
  }

  return data;
}

// ==========================================
// WHATSAPP AND BACKEND CHECKOUT
// ==========================================

$("checkout").onclick = async () => {

  const ids = Object.keys(cart).filter(id =>
    MENU.some(m => m.id == id)
  );

  if (!ids.length || ordering) return;

  const token = localStorage.getItem(
    "comida-access-token"
  );

  if (!token || !currentUser) {

    open(false);

    showAuth("login");

    $("authMessage").textContent =
      t("loginRequired");

    return;
  }

  const orderCart = Object.fromEntries(
    ids.map(id => [id, cart[id]])
  );

  let total = 0;

  const lines = ids.map(id => {

    const m = MENU.find(x => x.id == id);

    total += orderCart[id] * m.p;

    return "- " + m.n
      + " x" + orderCart[id]
      + " — " + fmt(orderCart[id] * m.p);
  });

  ordering = true;

  render();

  try {

    // Save order in backend database

    const result = await placeOrder(
      orderCart,
      "pickup"
    );

    console.log("Order saved:", result);

    const orderId =
      result.order?.id || result.id;

    const backendTotal =
      result.order?.total_price ??
      result.total_price ??
      total;

    // Prepare WhatsApp message

    const text =
      "Olá, Comida! Quero fazer um pedido:\n" +
      (orderId ? "Pedido #" + orderId + "\n" : "") +
      lines.join("\n") +
      "\nTotal: " + fmt(backendTotal);

    const url =
      "https://api.whatsapp.com/send/?phone=" +
      WHATSAPP_NUMBER +
      "&text=" + encodeURIComponent(text);

    // Clear cart after successful backend order

    cart = {};

    render();

    open(false);

    toast(t("placed"));

    // Open WhatsApp

    window.location.href = url;

  } catch (error) {

    toast(error.message || t("orderError"));

    console.error("Order error:", error);

    if (!localStorage.getItem("comida-access-token")) {

      open(false);

      showAuth("login");

      $("authMessage").textContent =
        t("loginRequired");
    }

  } finally {

    ordering = false;

    render();
  }
};

// ==========================================
// CONTACT FORM
// ==========================================

$("send").onclick = () => {

  if (
    !$("mn").value.trim() ||
    !$("me").value.includes("@") ||
    !$("mm").value.trim()
  ) {

    toast(t("invalid"));

    return;
  }

  // Contact form is not connected to a backend yet.

  toast(t("contactUnavailable"));
};

// ==========================================
// NAVIGATION
// ==========================================

function route() {

  const h = location.hash.slice(1);

  const c = h === "contact";

  document.body.classList.toggle(
    "pg-contact",
    c
  );

  setTitle();

  const target =
    !c && h && document.getElementById(h);

  if (target) {

    target.scrollIntoView();

  } else {

    window.scrollTo(0, 0);
  }
}

addEventListener("hashchange", route);

// ==========================================
// IMAGE CAROUSEL
// ==========================================

(function () {

  const sl = [...document.querySelectorAll(".sl")];

  const dots = $("dots");

  if (!sl.length || !dots) return;

  let i = 0;

  let timer;

  dots.innerHTML = sl.map((_, n) => `
    <button
      aria-label="Photo ${n + 1}"
      data-n="${n}">
    </button>
  `).join("");

  function go(n) {

    i = (n + sl.length) % sl.length;

    sl.forEach((e, k) => {
      e.classList.toggle("on", k === i);
    });

    [...dots.children].forEach((b, k) => {
      b.setAttribute("aria-current", k === i);
    });
  }

  function play() {

    clearInterval(timer);

    if (
      !matchMedia(
        "(prefers-reduced-motion:reduce)"
      ).matches
    ) {

      timer = setInterval(() => {
        go(i + 1);
      }, 4500);
    }
  }

  $("nx").onclick = () => {
    go(i + 1);
    play();
  };

  $("pv").onclick = () => {
    go(i - 1);
    play();
  };

  dots.onclick = e => {

    if (e.target.dataset.n !== undefined) {

      go(+e.target.dataset.n);

      play();
    }
  };

  const sh = $("show");

  sh.onmouseenter = () => clearInterval(timer);

  sh.onmouseleave = play;

  let x0 = null;

  sh.ontouchstart = e => {
    x0 = e.touches[0].clientX;
  };

  sh.ontouchend = e => {

    if (x0 === null) return;

    const d = e.changedTouches[0].clientX - x0;

    if (Math.abs(d) > 40) {

      go(i + (d < 0 ? 1 : -1));

      play();
    }

    x0 = null;
  };

  go(0);

  play();

})();

// ==========================================
// SAVED LANGUAGE
// ==========================================

try {

  lang = localStorage.getItem("comida-lang");

} catch (e) {}

if (!I[lang]) {

  const n = (navigator.language || "en").slice(0, 2);

  lang = I[n] ? n : "en";
}

$("lang").value = lang;

$("lang").onchange = () => {

  lang = $("lang").value;

  try {

    localStorage.setItem("comida-lang", lang);

  } catch (e) {}

  applyLang();
};

// ==========================================
// LANGUAGE DROPDOWN
// ==========================================

$("langbtn").onclick = e => {

  e.stopPropagation();

  const o = $("langsw").classList.toggle("open");

  $("langbtn").setAttribute("aria-expanded", o);
};

$("langlist").onclick = e => {

  const li = e.target.closest("li");

  if (!li) return;

  $("lang").value = li.dataset.l;

  $("lang").onchange();

  $("langsw").classList.remove("open");

  $("langbtn").setAttribute(
    "aria-expanded",
    "false"
  );
};

document.addEventListener("click", () => {

  $("langsw").classList.remove("open");

  $("langbtn").setAttribute(
    "aria-expanded",
    "false"
  );
});

// ==========================================
// LOGIN, REGISTRATION AND ACCOUNT SYSTEM
// ==========================================

const authModal = $("authModal");

const loginForm = $("loginForm");

const registerForm = $("registerForm");

// ==========================================
// CREATE MY ACCOUNT SECTION
// ==========================================

const accountPanel = document.createElement("section");

accountPanel.id = "accountPanel";

accountPanel.hidden = true;

accountPanel.innerHTML = `
  <h2 id="accountTitle">My account</h2>

  <div style="
    background:var(--bg);
    border:1px solid var(--line);
    border-radius:14px;
    padding:18px;
    margin-bottom:24px;
  ">

    <p
      id="accountName"
      style="
        font-weight:700;
        margin:0 0 8px;
        font-size:1.15rem;
      ">
    </p>

    <p
      id="accountEmail"
      style="
        color:var(--muted);
        margin:0;
        overflow-wrap:anywhere;
      ">
    </p>

  </div>

  <button
    type="button"
    class="auth-submit"
    id="accountLogout"
    style="width:100%;">
    Log out
  </button>
`;

registerForm.after(accountPanel);

// ==========================================
// UPDATE ACCOUNT INTERFACE
// ==========================================

function updateAuthUI() {

  // MY ORDERS BUTTON

  const ordersButton = $("ordersOpen");

  if (ordersButton) {

    ordersButton.hidden = !currentUser;

    ordersButton.textContent = {
      en: "My Orders",
      pt: "Meus pedidos",
      fr: "Mes commandes"
    }[lang] || "My Orders";
  }

  // ADMIN BUTTON

  const adminButton = $("adminOpen");

  if (adminButton) {

    adminButton.hidden = !(
      currentUser &&
      ["admin", "staff"].includes(currentUser.role)
    );

    adminButton.textContent = {
      en: "Admin",
      pt: "Administração",
      fr: "Administration"
    }[lang] || "Admin";
  }

  // ACCOUNT BUTTON AND TRANSLATIONS

  $("authOpen").textContent =
    currentUser ? at("account") : at("login");

  $("loginTitle").textContent =
    at("welcome");

  $("loginEmailLabel").textContent =
    at("email");

  $("loginPasswordLabel").textContent =
    at("password");

  $("loginSubmit").textContent =
    at("login");

  $("registerTitle").textContent =
    at("create");

  $("registerNameLabel").textContent =
    at("name");

  $("registerEmailLabel").textContent =
    at("email");

  $("registerPasswordLabel").textContent =
    at("password");

  $("registerSubmit").textContent =
    at("register");

  $("showRegister").textContent =
    at("showRegister");

  $("showLogin").textContent =
    at("showLogin");

  $("accountTitle").textContent =
    at("account");

  $("accountLogout").textContent =
    at("logout");

  $("accountName").textContent =
    currentUser?.name || "";

  $("accountEmail").textContent =
    currentUser?.email || "";
}

// ==========================================
// SWITCH BETWEEN LOGIN, REGISTER AND ACCOUNT
// ==========================================

function showAuth(view) {

  loginForm.hidden = view !== "login";

  registerForm.hidden = view !== "register";

  accountPanel.hidden = view !== "account";

  $("authMessage").textContent = "";

  updateAuthUI();

  if (!authModal.open) {

    authModal.showModal();
  }
}

// ==========================================
// HEADER LOGIN / MY ACCOUNT BUTTON
// ==========================================

$("authOpen").onclick = async () => {

  if (authBusy) return;

  const token = localStorage.getItem(
    "comida-access-token"
  );

  if (currentUser && token) {

    showAuth("account");

  } else {

    currentUser = null;

    showAuth("login");
  }
};

// ==========================================
// CLOSE ACCOUNT POPUP
// ==========================================

$("authClose").onclick = () => {

  authModal.close();
};

// ==========================================
// SWITCH TO REGISTRATION
// ==========================================

$("showRegister").onclick = () => {

  if (!authBusy) {

    showAuth("register");
  }
};

// ==========================================
// SWITCH TO LOGIN
// ==========================================

$("showLogin").onclick = () => {

  if (!authBusy) {

    showAuth("login");
  }
};

// ==========================================
// REGISTRATION FORM
// ==========================================

registerForm.onsubmit = async event => {

  event.preventDefault();

  if (authBusy) return;

  const name = $("registerName").value.trim();

  const email = $("registerEmail").value.trim();

  const password = $("registerPassword").value;

  authBusy = true;

  $("registerSubmit").disabled = true;

  $("authMessage").textContent = "";

  try {

    await registerUser(
      name,
      email,
      password
    );

    registerForm.reset();

    if (authModal.open) {

      showAuth("login");

      $("loginEmail").value = email;

      $("authMessage").textContent =
        at("registered");

      $("authMessage").style.color =
        "var(--text)";

    } else {

      toast(at("registered"));
    }

  } catch (error) {

    $("authMessage").textContent =
      error.message;

    $("authMessage").style.color =
      "var(--green)";

    console.error("Registration error:", error);

  } finally {

    authBusy = false;

    $("registerSubmit").disabled = false;
  }
};

// ==========================================
// LOGIN FORM
// ==========================================

loginForm.onsubmit = async event => {

  event.preventDefault();

  if (authBusy) return;

  const email = $("loginEmail").value.trim();

  const password = $("loginPassword").value;

  authBusy = true;

  $("loginSubmit").disabled = true;

  $("authMessage").textContent = "";

  try {

    const data = await loginUser(
      email,
      password
    );

    currentUser = data.user || null;

    if (!currentUser) {

      currentUser = await getCurrentUser();
    }

    if (!currentUser) {

      logoutUser();

      throw new Error(at("error"));
    }

    loginForm.reset();

    updateAuthUI();

    // Close login popup after successful login

    if (authModal.open) {

      authModal.close();
    }

    toast(at("success"));

  } catch (error) {

    if (!currentUser) {

      logoutUser();
    }

    $("authMessage").textContent =
      error.message;

    $("authMessage").style.color =
      "var(--green)";

    console.error("Login error:", error);

  } finally {

    authBusy = false;

    $("loginSubmit").disabled = false;
  }
};

// ==========================================
// LOGOUT BUTTON
// ==========================================

$("accountLogout").onclick = () => {

  logoutUser();

  loginForm.reset();

  registerForm.reset();

  authModal.close();

  toast(at("loggedOut"));
};

// ==========================================
// RESTORE LOGIN AFTER REFRESH
// ==========================================

async function restoreSession() {

  const token = localStorage.getItem(
    "comida-access-token"
  );

  if (!token) {

    updateAuthUI();

    return;
  }

  authBusy = true;

  try {

    currentUser = await getCurrentUser();

  } catch (error) {

    currentUser = null;

    console.error("Session error:", error);

    toast(at("error"));

  } finally {

    authBusy = false;

    updateAuthUI();
  }
}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

applyLang();

route();

loadMenu();

restoreSession();