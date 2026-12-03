const API_BASE_URL = "http://127.0.0.1:5000";
const API = `${API_BASE_URL}/api`;

let MENU = [];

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

// BACKEND MENU

async function loadMenu() {
  try {
    const response = await fetch(`${API}/menu/dishes`);

    if (!response.ok) {
      throw new Error("Could not load menu");
    }

    const dishes = await response.json();

    MENU = dishes.map(dish => ({
      id: dish.id,
      n: dish.name,
      d: dish.description,
      p: Number(dish.price),
      c: dish.category.name === "Desserts"
        ? "Sweets"
        : dish.category.name,
      img: MENU_IMAGES[dish.id] || dish.image_url
    }));

    tabs();
    grid();
    render();

  } catch (error) {
    console.error("Menu API error:", error);
    toast(t("menuError"));
  }
}

const I = {
  "en": {
    "nm": "Menu", "nc": "Contact", "ns": "Our story", "cart": "Cart",
    "h1": "Sabor do Brasil, at your table.",
    "hp": "Slow-cooked feijoada, fresh moqueca and warm pão de queijo. Order for pickup or delivery.",
    "order": "Order now", "s1": "Free delivery over R$ 120", "s2": "Cooked fresh daily", "s3": "Open 11:00 – 23:00",
    "mt": "Today’s menu", "ms": "Classic dishes from across Brazil. Add to your cart and check out in a minute.",
    "cat_All": "All", "cat_Mains": "Mains", "cat_Snacks": "Snacks", "cat_Sweets": "Sweets", "cat_Drinks": "Drinks",
    "add": "Add to cart", "empty": "Your cart is empty. Pick something from the menu.",
    "added": "{n} added to cart", "placed": "Order placed. Obrigado!",
    "invalid": "Add your name, a valid email and a message",
    "sent": "Message sent. We’ll reply within one business day.",
    "cart_h": "Your cart", "total": "Total", "checkout": "Place order",
    "ch": "Contact Comida", "cc": "Call center", "cc_s": "Orders and questions, daily 09:00–23:00",
    "em": "Email", "em_s": "We reply within one business day",
    "rs": "Restaurant", "rs_s": "Open daily 11:00–23:00",
    "mh": "Send us a message", "ph_n": "Your name", "ph_e": "Your email",
    "ph_m": "How can we help?", "send": "Send message", "gm": "Open in Google Maps",
    "st_h": "Food made the way<br>Brazilian families cook it.",
    "st_p1": "Comida started as a Sunday table: black beans simmering since morning, cousins arguing over the last coxinha.",
    "st_p2": "We cook in small batches with ingredients from Brazilian growers and local farms, and we pack everything to arrive hot.",
    "cap1": "The main dining hall", "cap2": "Under the chandeliers", "cap3": "The red room",
    "tc": "Contact – Comida", "th": "Comida – Brazilian kitchen",
    "al_cart": "Open cart", "al_close": "Close cart", "al_lang": "Language", "menuError": "Could not load the menu."
  },
  "pt": {
    "nm": "Cardápio", "nc": "Contato", "ns": "Nossa história", "cart": "Carrinho",
    "h1": "Sabor do Brasil, na sua mesa.",
    "hp": "Feijoada de cozimento lento, moqueca fresca e pão de queijo quentinho. Peça para retirar ou receber em casa.",
    "order": "Peça agora", "s1": "Entrega grátis acima de R$ 120", "s2": "Feito na hora, todos os dias", "s3": "Aberto das 11:00 às 23:00",
    "mt": "Cardápio de hoje", "ms": "Pratos clássicos de todo o Brasil. Adicione ao carrinho e finalize em um minuto.",
    "cat_All": "Todos", "cat_Mains": "Pratos principais", "cat_Snacks": "Petiscos", "cat_Sweets": "Doces", "cat_Drinks": "Bebidas",
    "add": "Adicionar", "empty": "Seu carrinho está vazio. Escolha algo no cardápio.",
    "added": "{n} adicionado ao carrinho", "placed": "Pedido feito. Obrigado!",
    "invalid": "Informe seu nome, um e-mail válido e uma mensagem",
    "sent": "Mensagem enviada. Respondemos em até um dia útil.",
    "cart_h": "Seu carrinho", "total": "Total", "checkout": "Finalizar pedido",
    "ch": "Fale com a Comida", "cc": "Central de atendimento",
    "cc_s": "Pedidos e dúvidas, todos os dias das 09:00 às 23:00",
    "em": "E-mail", "em_s": "Respondemos em até um dia útil",
    "rs": "Restaurante", "rs_s": "Aberto todos os dias das 11:00 às 23:00",
    "mh": "Envie uma mensagem", "ph_n": "Seu nome", "ph_e": "Seu e-mail",
    "ph_m": "Como podemos ajudar?", "send": "Enviar mensagem",
    "gm": "Abrir no Google Maps",
    "st_h": "Comida feita como as famílias<br>brasileiras cozinham.",
    "st_p1": "A Comida nasceu numa mesa de domingo: feijão preto no fogo desde cedo, primos disputando a última coxinha.",
    "st_p2": "Cozinhamos em pequenos lotes com ingredientes de produtores brasileiros e fazendas locais, e embalamos tudo para chegar quente.",
    "cap1": "O salão principal", "cap2": "Sob os lustres", "cap3": "A sala vermelha",
    "tc": "Contato – Comida", "th": "Comida – Cozinha brasileira",
    "al_cart": "Abrir carrinho", "al_close": "Fechar carrinho", "al_lang": "Idioma", "menuError": "Não foi possível carregar o cardápio.",
    "d1": "Feijão preto cozido lentamente com carne de porco, servido com arroz, couve e laranja.",
    "d2": "Ensopado de peixe com leite de coco, azeite de dendê, pimentões e coentro.",
    "d3": "Picanha grelhada com farofa, vinagrete e batata frita.",
    "d4": "Pão de queijo quentinho, crocante por fora e macio por dentro.",
    "d5": "Frango desfiado em massa dourada frita com catupiry.",
    "d6": "Pastéis crocantes recheados com queijo ou carne.",
    "d7": "Trufas de chocolate passadas no granulado.",
    "d8": "Açaí com banana, granola e mel.",
    "d9": "Pudim cremoso de leite condensado com calda de caramelo.",
    "d10": "Cachaça, limão e açúcar com gelo.",
    "d11": "O refrigerante favorito do Brasil, bem gelado.",
    "d12": "Água de coco fresca, servida no próprio coco."
  },
  "fr": {
    "nm": "Menu", "nc": "Contact", "ns": "Notre histoire", "cart": "Panier",
    "h1": "Sabor do Brasil, à votre table.",
    "hp": "Feijoada mijotée lentement, moqueca fraîche et pão de queijo tout chaud. Commandez à emporter ou en livraison.",
    "order": "Commander", "s1": "Livraison offerte dès R$ 120", "s2": "Cuisiné frais chaque jour", "s3": "Ouvert de 11h00 à 23h00",
    "mt": "Le menu du jour", "ms": "Des plats classiques de tout le Brésil. Ajoutez au panier et commandez en une minute.",
    "cat_All": "Tout", "cat_Mains": "Plats", "cat_Snacks": "En-cas", "cat_Sweets": "Desserts", "cat_Drinks": "Boissons",
    "add": "Ajouter", "empty": "Votre panier est vide. Choisissez un plat dans le menu.",
    "added": "{n} ajouté au panier", "placed": "Commande passée. Obrigado !",
    "invalid": "Indiquez votre nom, un e-mail valide et un message",
    "sent": "Message envoyé. Nous répondons sous un jour ouvré.",
    "cart_h": "Votre panier", "total": "Total", "checkout": "Passer la commande",
    "ch": "Contactez Comida", "cc": "Service client",
    "cc_s": "Commandes et questions, tous les jours de 09h00 à 23h00",
    "em": "E-mail", "em_s": "Réponse sous un jour ouvré",
    "rs": "Restaurant", "rs_s": "Ouvert tous les jours de 11h00 à 23h00",
    "mh": "Envoyez-nous un message", "ph_n": "Votre nom", "ph_e": "Votre e-mail",
    "ph_m": "Comment pouvons-nous vous aider ?", "send": "Envoyer le message",
    "gm": "Ouvrir dans Google Maps",
    "st_h": "Une cuisine comme la font<br>les familles brésiliennes.",
    "st_p1": "Comida est née d’une table de dimanche : haricots noirs qui mijotent depuis le matin, des cousins qui se disputent la dernière coxinha.",
    "st_p2": "Nous cuisinons en petites quantités avec des produits de producteurs brésiliens et de fermes locales, et tout est emballé pour arriver chaud.",
    "cap1": "La salle principale", "cap2": "Sous les lustres", "cap3": "La salle rouge",
    "tc": "Contact – Comida", "th": "Comida – Cuisine brésilienne",
    "al_cart": "Ouvrir le panier", "al_close": "Fermer le panier", "al_lang": "Langue", "menuError": "Impossible de charger le menu.",
    "d1": "Haricots noirs mijotés avec du porc, servis avec riz, chou vert et orange.",
    "d2": "Ragoût de poisson au lait de coco, huile de palme, poivrons et coriandre.",
    "d3": "Picanha grillée avec farofa, vinaigrette et frites.",
    "d4": "Petits pains au fromage tout chauds, croustillants dehors et moelleux dedans.",
    "d5": "Poulet effiloché en pâte dorée frite, au catupiry.",
    "d6": "Chaussons croustillants garnis de fromage ou de bœuf.",
    "d7": "Truffes au chocolat roulées dans des vermicelles.",
    "d8": "Açaí avec banane, granola et miel.",
    "d9": "Flan soyeux au lait concentré et caramel.",
    "d10": "Cachaça, citron vert et sucre sur glace.",
    "d11": "Le soda préféré des Brésiliens, bien frais.",
    "d12": "Eau de coco fraîche, servie dans la noix de coco."
  }
};

let lang = null;

const t = k => (I[lang] && I[lang][k]) || I.en[k] || "";

function setTitle() {
  document.title = t(document.body.classList.contains("pg-contact") ? "tc" : "th");
}

function applyLang() {
  document.documentElement.lang = { en: "en", pt: "pt-BR", fr: "fr" }[lang];

  document.querySelectorAll("[data-i18n]").forEach(e => {
    e.innerHTML = t(e.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-ph]").forEach(e => {
    e.placeholder = t(e.dataset.i18nPh);
  });

  document.querySelectorAll("[data-i18n-al]").forEach(e => {
    e.setAttribute("aria-label", t(e.dataset.i18nAl));
  });

  tabs();
  grid();
  render();
  setTitle();
  syncLangUI();
}

function syncLangUI() {
  const cur = document.querySelector('#langlist li[data-l="' + lang + '"]');
  if (!cur) return;
  $("langflag").innerHTML = cur.querySelector(".fl").innerHTML;
  $("langcode").textContent = lang.toUpperCase();
  document.querySelectorAll("#langlist li").forEach(li =>
    li.setAttribute("aria-selected", li.dataset.l === lang));
}

const CATS = ["All", "Mains", "Snacks", "Sweets", "Drinks"];
const fmt = v => "R$ " + v.toFixed(2).replace(".", ",");

let cat = "All";
let cart = {};

const $ = id => document.getElementById(id);

function tabs() {
  $("tabs").innerHTML = CATS.map(c =>
    `<button class="tab" aria-pressed="${c === cat}" data-c="${c}">${t("cat_" + c)}</button>`
  ).join("");
}

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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

            <button class="add" data-id="${m.id}">
              ${t("add")}
            </button>

          </div>
        </div>
      </article>
    `).join("");
}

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
  $("checkout").disabled = !n;
}

let tt;

function toast(s) {
  const e = $("toast");
  e.textContent = s;
  e.classList.add("on");

  clearTimeout(tt);

  tt = setTimeout(() => e.classList.remove("on"), 1800);
}

const open = v => document.body.classList.toggle("open", v);

$("tabs").onclick = e => {
  const c = e.target.dataset.c;

  if (c) {
    cat = c;
    tabs();
    grid();
  }
};

$("grid").onclick = e => {
  const id = e.target.dataset.id;

  if (id) {
    cart[id] = (cart[id] || 0) + 1;
    render();

    toast(t("added").replace("{n}", MENU.find(m => m.id == id).n));
  }
};

$("items").onclick = e => {
  const p = e.target.dataset.p;
  const m = e.target.dataset.m;

  if (p) cart[p]++;

  if (m) {
    cart[m]--;

    if (!cart[m]) delete cart[m];
  }

  render();
};

$("open").onclick = () => open(true);
$("close").onclick = () => open(false);
$("scrim").onclick = () => open(false);

document.onkeydown = e => {
  if (e.key === "Escape") open(false);
};

// Digits only, with country code. This must be the WhatsApp number of Comida.
const WHATSAPP_NUMBER = "994500000000";

$("checkout").onclick = () => {
  const ids = Object.keys(cart);
  if (!ids.length) return;
  let total = 0;
  const lines = ids.map(id => {
    const m = MENU.find(x => x.id == id);
    total += cart[id] * m.p;
    return "- " + m.n + " x" + cart[id] + " — " + fmt(cart[id] * m.p);
  });
  const text = "Olá, Comida! Quero fazer um pedido:\n" + lines.join("\n") + "\nTotal: " + fmt(total);
  const url = "https://api.whatsapp.com/send/?phone=" + WHATSAPP_NUMBER +
    "&text=" + encodeURIComponent(text).replace(/%20/g, "+") + "&type=phone_number&app_absent=0";
  window.open(url, "_blank", "noopener");
  cart = {};
  render();
  open(false);
  toast(t("placed"));
};

$("send").onclick = () => {
  if (!$("mn").value.trim() || !$("me").value.includes("@") || !$("mm").value.trim()) {
    toast(t("invalid"));
    return;
  }

  ["mn", "me", "mm"].forEach(i => $(i).value = "");

  toast(t("sent"));
};

function route() {
  const h = location.hash.slice(1);
  const c = h === "contact";

  document.body.classList.toggle("pg-contact", c);

  setTitle();

  const target = !c && h && document.getElementById(h);

  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

addEventListener("hashchange", route);

(function () {
  const sl = [...document.querySelectorAll(".sl")];
  const dots = $("dots");

  let i = 0;
  let timer;

  dots.innerHTML = sl.map((_, n) =>
    `<button aria-label="Photo ${n + 1}" data-n="${n}"></button>`
  ).join("");

  function go(n) {
    i = (n + sl.length) % sl.length;

    sl.forEach((e, k) => e.classList.toggle("on", k === i));

    [...dots.children].forEach((b, k) =>
      b.setAttribute("aria-current", k === i)
    );
  }

  function play() {
    clearInterval(timer);

    if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
      timer = setInterval(() => go(i + 1), 4500);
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
    if (e.target.dataset.n) {
      go(+e.target.dataset.n);
      play();
    }
  };

  const sh = $("show");

  sh.onmouseenter = () => clearInterval(timer);
  sh.onmouseleave = play;

  let x0 = null;

  sh.ontouchstart = e => x0 = e.touches[0].clientX;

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
  $("langbtn").setAttribute("aria-expanded", "false");
};

document.addEventListener("click", () => {
  $("langsw").classList.remove("open");
  $("langbtn").setAttribute("aria-expanded", "false");
});

applyLang();
route();
loadMenu();
