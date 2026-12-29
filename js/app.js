/**
 * Application principale — George SOMOU (RANTA)
 * Gère la boutique, le panier (localStorage), le checkout WhatsApp,
 * le formulaire de contact, les CV d'amis et l'espace Admin Supabase.
 */

// Initialisation du client Supabase (si configuré)
const isSupabaseConfigured =
  typeof CONFIG !== "undefined" &&
  CONFIG.SUPABASE_URL &&
  CONFIG.SUPABASE_URL !== "VOTRE_SUPABASE_URL" &&
  CONFIG.SUPABASE_ANON_KEY !== "VOTRE_SUPABASE_ANON_KEY";

const supabaseClient = isSupabaseConfigured
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY)
  : null;

// État global
let allProducts = [];
let allPromotions = [];
let allFriends = [];
let cart = JSON.parse(localStorage.getItem("george_cart")) || [];
let currentFilter = "Tous";
let currentPromoFilter = "Tous";

// ============================================================================
// UTILITAIRES
// ============================================================================
function formatGNF(amount) {
  return new Intl.NumberFormat("fr-FR").format(amount) + " GNF";
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

function isSafeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

// ============================================================================
// INITIALISATION AU CHARGEMENT
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  initNavigation();
  initSocialLinks();
  initCart();
  initCheckout();
  initContactForm();
  initAdmin();

  loadProducts();
  loadPromotions();
  loadFriends();
});

// ============================================================================
// NAVIGATION MOBILE & LIENS
// ============================================================================
function initNavigation() {
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("active");
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => navLinks.classList.remove("active"));
    });
  }

  // Pré-remplir le formulaire de contact pour une demande de promo
  const promoBtn = document.getElementById("requestPromoBtn");
  if (promoBtn) {
    promoBtn.addEventListener("click", () => {
      const msgField = document.getElementById("contactMessage");
      if (msgField && !msgField.value) {
        msgField.value =
          "Bonjour George, je représente une entreprise et je souhaite promouvoir nos produits/services sur votre plateforme.";
      }
    });
  }
}

function initSocialLinks() {
  if (typeof CONFIG === "undefined" || !CONFIG.SOCIAL_LINKS) return;
  const setLink = (id, url) => {
    const el = document.getElementById(id);
    if (el && url && isSafeHttpUrl(url)) {
      el.href = url;
    }
  };
  setLink("linkYoutube", CONFIG.SOCIAL_LINKS.youtube);
  setLink("linkFacebook", CONFIG.SOCIAL_LINKS.facebook);
  setLink("linkWhatsapp", CONFIG.SOCIAL_LINKS.whatsapp);
  setLink("linkGithub", CONFIG.SOCIAL_LINKS.github);
  setLink("linkLinkedin", CONFIG.SOCIAL_LINKS.linkedin);
}

// ============================================================================
// BOUTIQUE : CHARGEMENT & AFFICHAGE
// ============================================================================
async function loadProducts() {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      allProducts = data;
    } else {
      console.warn("Erreur Supabase products, bascule fallback :", error);
      allProducts = [...(FALLBACK_DATA.products || [])];
    }
  } else {
    allProducts = [...(FALLBACK_DATA.products || [])];
  }

  renderProducts();
  initShopFilters();
}

function initShopFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.category;
      renderProducts();
    });
  });
}

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  const filtered =
    currentFilter === "Tous"
      ? allProducts
      : allProducts.filter((p) => p.category === currentFilter);

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="loading-state">Aucun article dans cette catégorie pour le moment.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((p) => {
      const safeImg = p.image_url && (isSafeHttpUrl(p.image_url) || p.image_url.startsWith("assets/"));
      const mediaHTML = safeImg
        ? `<img src="${escapeHTML(p.image_url)}" alt="${escapeHTML(p.title)}" loading="lazy">`
        : `<div class="product-placeholder">
             <span>${escapeHTML(p.category)}</span>
             <small>George SOMOU • RANTA</small>
           </div>`;

      return `
        <article class="product-card">
          <div class="product-media">
            ${mediaHTML}
            <button class="add-cart-icon" onclick="addToCart('${escapeHTML(String(p.id))}')" title="Ajouter au panier" aria-label="Ajouter au panier">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
            </button>
          </div>
          <div class="product-body">
            <span class="product-badge">${escapeHTML(p.category)}</span>
            <h3 class="product-title">${escapeHTML(p.title)}</h3>
            <p class="product-desc">${escapeHTML(p.description)}</p>
            <div class="product-footer">
              <span class="product-price">${formatGNF(p.price)}</span>
              <button class="btn btn-green" onclick="addToCart('${escapeHTML(String(p.id))}')">Acheter</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// ============================================================================
// PANIER (LOCALSTORAGE)
// ============================================================================
function initCart() {
  const drawer = document.getElementById("cartDrawer");
  const overlay = document.getElementById("cartOverlay");

  const openDrawer = () => {
    if (drawer) drawer.classList.add("active");
    if (overlay) overlay.classList.add("active");
  };
  const closeDrawer = () => {
    if (drawer) drawer.classList.remove("active");
    if (overlay) overlay.classList.remove("active");
  };

  const openBtn = document.getElementById("openCartBtn");
  const closeBtn = document.getElementById("closeCartBtn");
  if (openBtn) openBtn.addEventListener("click", openDrawer);
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  if (overlay) overlay.addEventListener("click", closeDrawer);

  const checkoutBtn = document.getElementById("checkoutBtn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      closeDrawer();
      document.getElementById("orderSuccessBox")?.classList.add("hidden");
      document.getElementById("checkoutForm")?.classList.remove("hidden");
      document.getElementById("checkoutModal")?.classList.add("active");
    });
  }

  renderCart();
}

window.addToCart = function (productId) {
  const product = allProducts.find((p) => String(p.id) === String(productId));
  if (!product) return;

  const existing = cart.find((item) => String(item.id) === String(productId));
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: Number(product.price) || 0,
      qty: 1
    });
  }

  saveCart();
  renderCart();
  document.getElementById("cartDrawer")?.classList.add("active");
  document.getElementById("cartOverlay")?.classList.add("active");
};

window.updateCartQty = function (productId, delta) {
  const item = cart.find((i) => String(i.id) === String(productId));
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((i) => String(i.id) !== String(productId));
  }
  saveCart();
  renderCart();
};

function saveCart() {
  localStorage.setItem("george_cart", JSON.stringify(cart));
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const countEl = document.getElementById("cartCount");
  const totalEl = document.getElementById("cartTotal");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  if (countEl) countEl.textContent = totalQty;
  if (totalEl) totalEl.textContent = formatGNF(totalAmount);
  if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;

  if (!container) return;
  if (cart.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:#64748B;margin-top:40px;">Votre panier est vide.</p>`;
    return;
  }

  container.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${escapeHTML(item.title)}</h4>
          <span>${formatGNF(item.price)}</span>
        </div>
        <div class="cart-qty">
          <button onclick="updateCartQty('${escapeHTML(String(item.id))}', -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="updateCartQty('${escapeHTML(String(item.id))}', 1)">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

// ============================================================================
// CHECKOUT & WHATSAPP
// ============================================================================
function initCheckout() {
  const modal = document.getElementById("checkoutModal");
  const closeBtn = document.getElementById("closeCheckoutBtn");
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => modal.classList.remove("active"));
  }

  const form = document.getElementById("checkoutForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const customerName = document.getElementById("orderName").value.trim();
    const customerPhone = document.getElementById("orderPhone").value.trim();
    const paymentMethod = document.getElementById("paymentMethod").value;
    const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

    if (supabaseClient) {
      const { error } = await supabaseClient.from("orders").insert([
        {
          customer_name: customerName,
          customer_phone: customerPhone,
          payment_method: paymentMethod,
          items: cart,
          total_amount: totalAmount
        }
      ]);
      if (error) {
        console.warn("Erreur enregistrement commande Supabase :", error);
      }
    }

    const instructionsMap = {
      "ChapChap Pay": "Effectuez le paiement via ChapChap Pay puis envoyez la capture sur WhatsApp.",
      "Orange Money (Compte Marchand)": "Composez *144# pour payer sur notre Compte Marchand Orange Money, puis confirmez sur WhatsApp.",
      "MTN Mobile Money (Compte Marchand)": "Utilisez MTN MoMo Compte Marchand pour régler votre commande, puis confirmez sur WhatsApp.",
      "Carte Bancaire": "Un lien de paiement sécurisé par carte vous sera transmis immédiatement sur WhatsApp.",
      "Paiement à la livraison": "Vous réglerez en espèces ou par mobile money à la réception de votre commande à Conakry."
    };

    const instrEl = document.getElementById("paymentInstructions");
    if (instrEl) {
      instrEl.textContent = instructionsMap[paymentMethod] || "Merci pour votre commande !";
    }

    const itemsText = cart
      .map((i) => `- ${i.title} x${i.qty} (${formatGNF(i.price * i.qty)})`)
      .join("\n");

    const waText = encodeURIComponent(
      `Bonjour George SOMOU (RANTA),\nNouvelle commande :\n${itemsText}\n\nTotal : ${formatGNF(totalAmount)}\nClient : ${customerName}\nTél : ${customerPhone}\nPaiement : ${paymentMethod}`
    );

    const waLink = document.getElementById("whatsappOrderLink");
    if (waLink) {
      waLink.href = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${waText}`;
    }

    form.classList.add("hidden");
    document.getElementById("orderSuccessBox")?.classList.remove("hidden");

    cart = [];
    saveCart();
    renderCart();
  });
}

// ============================================================================
// PROMOTIONS & PARTENAIRES : CHARGEMENT & AFFICHAGE
// ============================================================================
async function loadPromotions() {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("promotions")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      allPromotions = data;
    } else {
      if (error) console.warn("Erreur Supabase promotions, bascule fallback :", error);
      allPromotions = [...(FALLBACK_DATA.promotions || [])];
    }
  } else {
    allPromotions = [...(FALLBACK_DATA.promotions || [])];
  }

  renderPromotions();
  initPromoFilters();
}

function initPromoFilters() {
  const buttons = document.querySelectorAll("[data-promo-category]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentPromoFilter = btn.dataset.promoCategory;
      renderPromotions();
    });
  });
}

function renderPromotions() {
  const grid = document.getElementById("promotionsGrid");
  if (!grid) return;

  const nowMs = Date.now();
  const activePromotions = allPromotions.filter(
    (p) => !p.expires_at || new Date(p.expires_at).getTime() > nowMs
  );

  const filtered =
    currentPromoFilter === "Tous"
      ? activePromotions
      : activePromotions.filter((p) => p.category === currentPromoFilter);

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="loading-state">Aucune promotion dans cette catégorie pour le moment.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((p) => {
      const safeImg = p.image_url && (isSafeHttpUrl(p.image_url) || p.image_url.startsWith("assets/"));
      const mediaHTML = safeImg
        ? `<img src="${escapeHTML(p.image_url)}" alt="${escapeHTML(p.title)}" loading="lazy">`
        : `<div class="product-placeholder">
             <span>${escapeHTML(p.category)}</span>
             <small>Partenaire • RANTA</small>
           </div>`;

      let expiryBadgeHTML = "";
      if (p.expires_at) {
        const diffMs = new Date(p.expires_at).getTime() - nowMs;
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        const label =
          diffDays <= 7
            ? `J-${Math.max(1, diffDays)}`
            : `Expire le ${new Date(p.expires_at).toLocaleDateString("fr-FR")}`;
        expiryBadgeHTML = `<span class="promo-expiry-badge">${escapeHTML(label)}</span>`;
      }

      const links = Array.isArray(p.links) ? p.links : [];
      const linksHTML = links
        .filter((l) => l && l.label && l.url && isSafeHttpUrl(l.url))
        .map(
          (l) =>
            `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-green">${escapeHTML(l.label)}</a>`
        )
        .join("");

      return `
        <article class="product-card">
          <div class="product-media">
            ${mediaHTML}
          </div>
          <div class="product-body">
            <div>
              <span class="product-badge">${escapeHTML(p.category)}</span>${expiryBadgeHTML}
            </div>
            <h3 class="product-title">${escapeHTML(p.title)}</h3>
            <p class="product-desc">${escapeHTML(p.description)}</p>
            ${linksHTML ? `<div class="promo-links">${linksHTML}</div>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
}

// ============================================================================
// AMIS / RÉSEAU
// ============================================================================
async function loadFriends() {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("friends_cv")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      allFriends = data;
    } else {
      allFriends = [...(FALLBACK_DATA.friends_cv || [])];
    }
  } else {
    allFriends = [...(FALLBACK_DATA.friends_cv || [])];
  }

  renderFriends();
}

function renderFriends() {
  const grid = document.getElementById("friendsGrid");
  if (!grid) return;

  if (allFriends.length === 0) {
    grid.innerHTML = `<div class="loading-state">Aucun profil disponible pour le moment.</div>`;
    return;
  }

  grid.innerHTML = allFriends
    .map((f) => {
      const initials = (f.name || "")
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase();

      const safePhoto = f.photo_url && (isSafeHttpUrl(f.photo_url) || f.photo_url.startsWith("assets/"));
      const avatarHTML = safePhoto
        ? `<img src="${escapeHTML(f.photo_url)}" alt="${escapeHTML(f.name)}" class="friend-avatar">`
        : `<div class="friend-avatar">${escapeHTML(initials)}</div>`;

      const safeCv = f.cv_url && (isSafeHttpUrl(f.cv_url) || f.cv_url.startsWith("assets/"));
      const cvButtonHTML = safeCv
        ? `<a href="${escapeHTML(f.cv_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-green">Voir le CV</a>`
        : `<span class="btn btn-green" style="opacity:0.5;pointer-events:none;">CV indisponible</span>`;

      return `
        <article class="friend-card">
          ${avatarHTML}
          <h3>${escapeHTML(f.name)}</h3>
          <p class="friend-role">${escapeHTML(f.role)}</p>
          ${cvButtonHTML}
        </article>
      `;
    })
    .join("");
}

// ============================================================================
// FORMULAIRE DE CONTACT
// ============================================================================
function initContactForm() {
  const form = document.getElementById("contactForm");
  const feedback = document.getElementById("contactFeedback");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("contactMessage").value.trim();

    if (supabaseClient) {
      const { error } = await supabaseClient
        .from("messages")
        .insert([{ name, email, message }]);

      if (error) {
        if (feedback) {
          feedback.textContent = "Erreur lors de l'envoi : " + error.message;
          feedback.classList.add("error");
        }
        return;
      }

      fetch("https://formsubmit.co/ajax/georgesomou@gmail.com", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          name,
          email,
          message,
          _subject: "Nouveau message depuis le portfolio George SOMOU"
        })
      }).catch((err) => {
        console.warn("Notification email FormSubmit non envoyée :", err);
      });
    }

    if (feedback) {
      feedback.classList.remove("error");
      feedback.textContent = "Message envoyé avec succès ! George vous répondra rapidement.";
    }
    form.reset();
  });
}

// ============================================================================
// ESPACE ADMINISTRATION (SUPABASE AUTH + STORAGE + CRUD)
// ============================================================================
function initAdmin() {
  const modal = document.getElementById("adminModal");
  const openBtns = [
    document.getElementById("openAdminNavBtn"),
    document.getElementById("openAdminFooterBtn")
  ];

  openBtns.forEach((btn) => {
    if (btn && modal) {
      btn.addEventListener("click", () => {
        modal.classList.add("active");
        const dashboard = document.getElementById("adminDashboardView");
        if (dashboard && !dashboard.classList.contains("hidden")) {
          renderAdminMessages();
        }
      });
    }
  });

  document.getElementById("closeAdminBtn")?.addEventListener("click", () => {
    modal?.classList.remove("active");
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab)?.classList.add("active");

      if (btn.dataset.tab === "tabMessages") {
        renderAdminMessages();
      } else if (btn.dataset.tab === "tabPromotions") {
        renderAdminPromotions();
      }
    });
  });

  const loginForm = document.getElementById("adminLoginForm");
  const loginError = document.getElementById("adminLoginError");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (loginError) loginError.textContent = "";

    if (!supabaseClient) {
      if (loginError) loginError.textContent = "Supabase n'est pas encore configuré dans js/config.js.";
      return;
    }

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      if (loginError) loginError.textContent = "Identifiants invalides : " + error.message;
      return;
    }

    showAdminDashboard(data.user);
  });

  document.getElementById("adminLogoutBtn")?.addEventListener("click", async () => {
    if (supabaseClient) await supabaseClient.auth.signOut();
    document.getElementById("adminDashboardView")?.classList.add("hidden");
    document.getElementById("adminLoginView")?.classList.remove("hidden");
  });

  if (supabaseClient) {
    supabaseClient.auth.getSession().then(({ data }) => {
      if (data.session && data.session.user) {
        showAdminDashboard(data.session.user);
      }
    });
  }

  // Ajout d'un produit + Upload image
  document.getElementById("addProductForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("prodFeedback");
    if (feedback) {
      feedback.textContent = "Publication en cours...";
      feedback.classList.remove("error");
    }

    const title = document.getElementById("prodTitle").value.trim();
    const category = document.getElementById("prodCategory").value;
    const price = parseInt(document.getElementById("prodPrice").value, 10);
    const description = document.getElementById("prodDesc").value.trim();
    const fileInput = document.getElementById("prodImage");

    let imageUrl = "";
    try {
      if (fileInput && fileInput.files.length > 0) {
        imageUrl = await uploadFileToStorage(fileInput.files[0], "products");
      }

      const { error } = await supabaseClient.from("products").insert([
        { title, category, price, description, image_url: imageUrl }
      ]);

      if (error) throw error;

      if (feedback) feedback.textContent = "Article publié avec succès !";
      e.target.reset();
      await loadProducts();
      renderAdminProducts();
    } catch (err) {
      if (feedback) {
        feedback.textContent = "Erreur : " + (err.message || err);
        feedback.classList.add("error");
      }
    }
  });

  // Ajout d'un CV d'ami + Upload fichier
  document.getElementById("addFriendForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("friendFeedback");
    if (feedback) {
      feedback.textContent = "Enregistrement en cours...";
      feedback.classList.remove("error");
    }

    const name = document.getElementById("friendName").value.trim();
    const role = document.getElementById("friendRole").value.trim();
    const photoFile = document.getElementById("friendPhoto")?.files[0];
    const cvFile = document.getElementById("friendCv")?.files[0];

    try {
      let photoUrl = "";
      if (photoFile) {
        photoUrl = await uploadFileToStorage(photoFile, "friends");
      }

      let cvUrl = "";
      if (cvFile) {
        cvUrl = await uploadFileToStorage(cvFile, "friends-cv");
      }

      const { error } = await supabaseClient.from("friends_cv").insert([
        { name, role, photo_url: photoUrl, cv_url: cvUrl }
      ]);

      if (error) throw error;

      if (feedback) feedback.textContent = "CV ajouté avec succès !";
      e.target.reset();
      await loadFriends();
      renderAdminFriends();
    } catch (err) {
      if (feedback) {
        feedback.textContent = "Erreur : " + (err.message || err);
        feedback.classList.add("error");
      }
    }
  });

  // Constructeur multi-liens pour Promotions
  const linksContainer = document.getElementById("promoLinksContainer");
  const addLinkBtn = document.getElementById("addPromoLinkBtn");

  function addPromoLinkRow(labelVal = "", urlVal = "") {
    if (!linksContainer) return;
    const row = document.createElement("div");
    row.className = "promo-link-row";
    row.innerHTML = `
      <input type="text" class="promo-link-label" placeholder="Libellé (ex: App Client)" value="${escapeHTML(labelVal)}">
      <input type="url" class="promo-link-url" placeholder="https://..." value="${escapeHTML(urlVal)}">
      <button type="button" class="btn-danger-sm remove-link-btn" title="Retirer">&times;</button>
    `;
    row.querySelector(".remove-link-btn").addEventListener("click", () => row.remove());
    linksContainer.appendChild(row);
  }

  if (addLinkBtn && linksContainer) {
    addPromoLinkRow();
    addLinkBtn.addEventListener("click", () => addPromoLinkRow());
  }

  // Raccourcis de date d'expiration pour Promotions
  const expiresInput = document.getElementById("promoExpiresAt");
  document.querySelectorAll(".promo-expiry-shortcuts [data-days]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const days = parseInt(btn.dataset.days, 10);
      if (!expiresInput) return;
      if (days === 0) {
        expiresInput.value = "";
        return;
      }
      const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      const localIso = new Date(target.getTime() - target.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      expiresInput.value = localIso;
    });
  });

  // Ajout d'une promotion / partenaire
  const addPromoForm = document.getElementById("addPromotionForm");
  if (addPromoForm) {
    addPromoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const feedback = document.getElementById("promoFeedback");
      if (feedback) {
        feedback.textContent = "Publication en cours...";
        feedback.classList.remove("error");
      }

      const title = document.getElementById("promoTitle").value.trim();
      const category = document.getElementById("promoCategory").value;
      const description = document.getElementById("promoDesc").value.trim();
      const fileInput = document.getElementById("promoImage");
      const expiresVal = expiresInput ? expiresInput.value : "";
      const expiresAt = expiresVal ? new Date(expiresVal).toISOString() : null;

      const links = [];
      linksContainer?.querySelectorAll(".promo-link-row").forEach((row) => {
        const label = row.querySelector(".promo-link-label").value.trim();
        const url = row.querySelector(".promo-link-url").value.trim();
        if (label && url && isSafeHttpUrl(url)) {
          links.push({ label, url });
        }
      });

      try {
        let imageUrl = "";
        if (fileInput && fileInput.files.length > 0) {
          imageUrl = await uploadFileToStorage(fileInput.files[0], "promotions");
        }

        const { error } = await supabaseClient.from("promotions").insert([
          { title, category, description, image_url: imageUrl, links, expires_at: expiresAt }
        ]);

        if (error) throw error;

        if (feedback) feedback.textContent = "Promotion publiée avec succès !";
        e.target.reset();
        if (linksContainer) {
          linksContainer.innerHTML = "";
          addPromoLinkRow();
        }
        await loadPromotions();
        renderAdminPromotions();
      } catch (err) {
        if (feedback) {
          feedback.textContent = "Erreur : " + (err.message || err);
          feedback.classList.add("error");
        }
      }
    });
  }
}

async function uploadFileToStorage(file, folder) {
  const MAX_BYTES = 5 * 1024 * 1024; // 5 Mo
  const allowedByFolder = {
    products: ["image/jpeg", "image/png", "image/webp"],
    promotions: ["image/jpeg", "image/png", "image/webp"],
    friends: ["image/jpeg", "image/png", "image/webp"],
    "friends-cv": ["application/pdf"]
  };
  const allowedTypes = allowedByFolder[folder] || ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Format de fichier non autorisé (JPG/PNG/WebP ou PDF pour les CV).");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Fichier trop volumineux (maximum 5 Mo).");
  }

  const extMap = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf"
  };
  const ext = extMap[file.type] || "bin";
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabaseClient.storage
    .from(CONFIG.STORAGE_BUCKET)
    .upload(fileName, file, { contentType: file.type, upsert: false });

  if (error) {
    console.error("Erreur upload Storage :", error);
    throw error;
  }

  const { data } = supabaseClient.storage
    .from(CONFIG.STORAGE_BUCKET)
    .getPublicUrl(fileName);

  return data.publicUrl;
}

async function showAdminDashboard(user) {
  document.getElementById("adminLoginView")?.classList.add("hidden");
  document.getElementById("adminDashboardView")?.classList.remove("hidden");
  const emailEl = document.getElementById("adminUserEmail");
  if (emailEl) emailEl.textContent = user.email;

  renderAdminProducts();
  renderAdminPromotions();
  renderAdminOrders();
  renderAdminMessages();
  renderAdminFriends();
}

function renderAdminProducts() {
  const list = document.getElementById("adminProductsList");
  if (!list) return;
  list.innerHTML = allProducts
    .map(
      (p) => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(p.title)}</strong> (${escapeHTML(p.category)}) — ${formatGNF(p.price)}
        </div>
        <button class="btn-danger-sm" onclick="deleteProduct('${escapeHTML(String(p.id))}')">Supprimer</button>
      </div>
    `
    )
    .join("");
}

window.deleteProduct = async function (id) {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.from("products").delete().eq("id", id);
  if (error) {
    console.error("Erreur suppression produit :", error);
    return;
  }
  await loadProducts();
  renderAdminProducts();
};

async function renderAdminOrders() {
  const list = document.getElementById("adminOrdersList");
  if (!list || !supabaseClient) return;

  const { data, error } = await supabaseClient
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    list.innerHTML = `<p class="form-feedback error">Erreur commandes : ${escapeHTML(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = `<p>Aucune commande pour le moment.</p>`;
    return;
  }

  list.innerHTML = data
    .map(
      (o) => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(o.customer_name)}</strong> (${escapeHTML(o.customer_phone)})<br>
          <small>${escapeHTML(o.payment_method)} • Total : ${formatGNF(o.total_amount)}</small>
        </div>
      </div>
    `
    )
    .join("");
}

async function renderAdminMessages() {
  const list = document.getElementById("adminMessagesList");
  if (!list) return;

  if (!supabaseClient) {
    list.innerHTML = `<p class="form-feedback error">Supabase n'est pas configuré.</p>`;
    return;
  }

  list.innerHTML = `<p>Chargement des messages...</p>`;

  const { data, error } = await supabaseClient
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur lors du chargement des messages Supabase :", error);
    list.innerHTML = `<p class="form-feedback error">Erreur lors du chargement des messages : ${escapeHTML(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = `<p>Aucun message pour le moment.</p>`;
    return;
  }

  list.innerHTML = data
    .map((m) => {
      const dateStr = m.created_at
        ? new Date(m.created_at).toLocaleString("fr-FR")
        : "";
      return `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(m.name)}</strong> (${escapeHTML(m.email)})
          ${dateStr ? `<small style="color:#64748B;"> • ${escapeHTML(dateStr)}</small>` : ""}<br>
          <small>${escapeHTML(m.message)}</small>
        </div>
      </div>
    `;
    })
    .join("");
}

function renderAdminFriends() {
  const list = document.getElementById("adminFriendsList");
  if (!list) return;
  list.innerHTML = allFriends
    .map(
      (f) => `
      <div class="admin-item">
        <div>
          <strong>${escapeHTML(f.name)}</strong> — ${escapeHTML(f.role)}
        </div>
        <button class="btn-danger-sm" onclick="deleteFriend('${escapeHTML(String(f.id))}')">Supprimer</button>
      </div>
    `
    )
    .join("");
}

window.deleteFriend = async function (id) {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.from("friends_cv").delete().eq("id", id);
  if (error) {
    console.error("Erreur suppression ami :", error);
    return;
  }
  await loadFriends();
  renderAdminFriends();
};

function renderAdminPromotions() {
  const list = document.getElementById("adminPromotionsList");
  if (!list) return;

  if (allPromotions.length === 0) {
    list.innerHTML = `<p>Aucune promotion pour le moment.</p>`;
    return;
  }

  const nowMs = Date.now();
  const fortyEightHoursMs = 48 * 60 * 60 * 1000;

  list.innerHTML = allPromotions
    .map((p) => {
      let statusLabel = "Active";
      let statusClass = "status-active";

      if (p.expires_at) {
        const expMs = new Date(p.expires_at).getTime();
        if (expMs <= nowMs) {
          statusLabel = "Expirée";
          statusClass = "status-expired";
        } else if (expMs - nowMs <= fortyEightHoursMs) {
          statusLabel = "Expire bientôt";
          statusClass = "status-soon";
        }
      }

      return `
        <div class="admin-item">
          <div>
            <strong>${escapeHTML(p.title)}</strong> (${escapeHTML(p.category)}) —
            <span class="${statusClass}">${escapeHTML(statusLabel)}</span>
          </div>
          <button class="btn-danger-sm" onclick="deletePromotion('${escapeHTML(String(p.id))}')">Supprimer</button>
        </div>
      `;
    })
    .join("");
}

window.deletePromotion = async function (id) {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.from("promotions").delete().eq("id", id);
  if (error) {
    console.error("Erreur suppression promotion :", error);
    return;
  }
  await loadPromotions();
  renderAdminPromotions();
};
