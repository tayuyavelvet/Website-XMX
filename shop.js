/*
 * XMX Shop frontend
 * - Product grid with individual purchases
 * - Separate "Compose your own bundle" quantity builder
 * - No persistent cart / no sensitive payment data in the browser
 * - Prices and coupon decisions are revalidated by the Cloudflare Worker
 */
(function () {
  "use strict";

  // Shared with the order confirmation page; change shop-config.js only.
  const API_BASE = (window.XMX_SHOP_CONFIG && window.XMX_SHOP_CONFIG.apiBase) || "https://YOUR-XMX-SHOP-WORKER.workers.dev";
  const CURRENCY = "EUR";

  const DEMO_PRODUCTS = [
    { id: "x", name: "ZhiTaiYi ? DongDong (Pre-Order)", description: "Physical CD copy of my EP 'ZhiTaiYi？ DongDong - 植太醫？懂懂' from my project 'キーハートから離れて'. DIY/Homemade product, made to order.", amount: 1500, currency: "eur", image: "", purchasable: false },
    { id: "y", name: "The Peculiar Perichromatic Lamb Club (Pre-Order)", description: "Physical CD copy of my Album 'The Peculiar Perichromatic Lamb Club' from my project 'Anhedonia Schizophrenica Nevrosa'. DIY/Homemade product, made to order.", amount: 1500, currency: "eur", image: "", purchasable: false },
    { id: "z", name: "mINIMAPHOBIA (Pre-Order)", description: "Physical CDcopy of my EP 'mINIMAPHOBIA' from my project 'キーハートから離れて'. DIY/Homemade product, made to order.", amount: 1500, currency: "eur", image: "", purchasable: false }
  ];

  const TEXT = {
    EN: {
      header: "SHOP", intro: "Available items", individual: "BUY INDIVIDUALLY", compose: "COMPOSE YOUR OWN BUNDLE",
      composeIntro: "Choose any combination of items. You can select multiple copies of the same item.",
      item: "item", items: "items", subtotal: "Subtotal", automatic: "Automatic bundle discount", coupon: "Coupon discount",
      total: "Merchandise total", discountCode: "Discount code", couponPlaceholder: "Enter a coupon code", apply: "APPLY CODE",
      checkout: "CHECKOUT", empty: "Choose at least one item to build your bundle.", loading: "Loading products…",
      apiError: "The shop catalogue could not be loaded. Check the Cloudflare Worker URL and deployment.",
      notConfigured: "Checkout is not configured yet", noImage: "IMAGE", noProducts: "No products are currently listed.",
      checking: "Checking…", validCode: "Code accepted. We will apply the better of this code and the automatic bundle discount.",
      invalidCode: "This code is invalid, expired or not eligible for this order.",
      codeNeeded: "Enter a code first.", noDiscount: "No discount for this quantity.",
      quoteTax: "Merchandise only. Shipping and any applicable tax are calculated in Checkout.",
      shippingCountry: "Shipping destination", shippingCountryHelp: "Choose the country where the order will be delivered. Stripe will collect your full shipping address.", countryRequired: "Choose a shipping destination before checkout.",
      opening: "Opening secure checkout…", checkoutError: "Could not start checkout. Please try again.",
      autoWins: "The automatic bundle discount is better.", couponWins: "Your coupon gives the better discount.",
      noPrice: "Price unavailable", unavailable: "Not available for purchase yet",
      bundleTier: "Bundle discount tier", quantity: "Quantity", remove: "Remove one",
      oneItem: "1 item", manyItems: "items", singleCheckout: "Continue to secure checkout",
      serverNotReady: "Demo catalogue only — checkout becomes active after the Stripe products are configured.",
      codeApplied: "Coupon code saved for the next checkout."
    },
    FR: {
      header: "BOUTIQUE", intro: "Articles disponibles", individual: "ACHETER SÉPARÉMENT", compose: "COMPOSEZ VOTRE LOT",
      composeIntro: "Choisissez une combinaison d’articles. Vous pouvez sélectionner plusieurs exemplaires du même article.",
      item: "article", items: "articles", subtotal: "Sous-total", automatic: "Remise automatique sur le lot", coupon: "Remise du code",
      total: "Total des articles", discountCode: "Code de réduction", couponPlaceholder: "Saisir un code promo", apply: "APPLIQUER",
      checkout: "PAYER", empty: "Choisissez au moins un article pour composer votre lot.", loading: "Chargement des articles…",
      apiError: "Impossible de charger le catalogue. Vérifiez l’URL et le déploiement du Worker Cloudflare.",
      notConfigured: "Le paiement n’est pas encore configuré", noImage: "IMAGE", noProducts: "Aucun article disponible pour le moment.",
      checking: "Vérification…", validCode: "Code accepté. La meilleure remise entre le code et la remise automatique sera appliquée.",
      invalidCode: "Ce code est invalide, expiré ou non applicable à cette commande.",
      codeNeeded: "Saisissez d’abord un code.", noDiscount: "Aucune remise pour cette quantité.",
      quoteTax: "Articles uniquement. Les frais de livraison et taxes éventuelles sont calculés au paiement.",
      shippingCountry: "Pays de livraison", shippingCountryHelp: "Choisissez le pays de livraison. Stripe vous demandera ensuite votre adresse complète.", countryRequired: "Choisissez un pays de livraison avant de payer.",
      opening: "Ouverture du paiement sécurisé…", checkoutError: "Impossible de démarrer le paiement. Réessayez.",
      autoWins: "La remise automatique sur le lot est plus avantageuse.", couponWins: "Votre code promo offre la meilleure remise.",
      noPrice: "Prix indisponible", unavailable: "Bientôt disponible à l’achat",
      bundleTier: "Palier de remise", quantity: "Quantité", remove: "Retirer un exemplaire",
      oneItem: "1 article", manyItems: "articles", singleCheckout: "Continuer vers le paiement sécurisé",
      serverNotReady: "Catalogue de démonstration — le paiement sera activé après configuration des produits Stripe.",
      codeApplied: "Code enregistré pour le prochain paiement."
    },
    DE: {
      header: "SHOP", intro: "Verfügbare Artikel", individual: "EINZELN KAUFEN", compose: "STELLE DEIN BUNDLE ZUSAMMEN",
      composeIntro: "Wähle beliebige Artikel und Mengen. Mehrere Exemplare desselben Artikels sind möglich.",
      item: "Artikel", items: "Artikel", subtotal: "Zwischensumme", automatic: "Automatischer Bundle-Rabatt", coupon: "Gutscheincode-Rabatt",
      total: "Warenwert", discountCode: "Rabattcode", couponPlaceholder: "Rabattcode eingeben", apply: "CODE ANWENDEN",
      checkout: "ZUR KASSE", empty: "Wähle mindestens einen Artikel für dein Bundle.", loading: "Produkte werden geladen…",
      apiError: "Der Katalog konnte nicht geladen werden. Prüfe die Cloudflare-Worker-URL und Bereitstellung.",
      notConfigured: "Der Checkout ist noch nicht eingerichtet", noImage: "BILD", noProducts: "Derzeit sind keine Artikel verfügbar.",
      checking: "Wird geprüft…", validCode: "Code akzeptiert. Der bessere Rabatt wird angewendet.",
      invalidCode: "Der Code ist ungültig, abgelaufen oder für diese Bestellung nicht gültig.",
      codeNeeded: "Gib zuerst einen Code ein.", noDiscount: "Kein Rabatt für diese Menge.",
      quoteTax: "Nur Warenwert. Versand und gegebenenfalls Steuern werden beim Checkout berechnet.",
      shippingCountry: "Lieferland", shippingCountryHelp: "Wählen Sie das Lieferland. Stripe fragt anschließend Ihre vollständige Lieferadresse ab.", countryRequired: "Wählen Sie vor dem Bezahlen ein Lieferland aus.",
      opening: "Sicherer Checkout wird geöffnet…", checkoutError: "Checkout konnte nicht gestartet werden. Bitte erneut versuchen.",
      autoWins: "Der automatische Bundle-Rabatt ist besser.", couponWins: "Dein Gutscheincode bietet den besseren Rabatt.",
      noPrice: "Preis nicht verfügbar", unavailable: "Noch nicht käuflich verfügbar",
      bundleTier: "Bundle-Rabattstufe", quantity: "Menge", remove: "Ein Exemplar entfernen",
      oneItem: "1 Artikel", manyItems: "Artikel", singleCheckout: "Weiter zum sicheren Checkout",
      serverNotReady: "Demo-Katalog — der Checkout wird nach der Stripe-Produktkonfiguration aktiviert.",
      codeApplied: "Gutscheincode für den nächsten Checkout gespeichert."
    },
    ZH: {
      header: "商店", intro: "可購買商品", individual: "單獨購買", compose: "自選組合商品",
      composeIntro: "自由選擇商品組合，也可以選擇同一商品的多件數量。",
      item: "件商品", items: "件商品", subtotal: "小計", automatic: "組合折扣", coupon: "優惠碼折扣",
      total: "商品總額", discountCode: "優惠碼", couponPlaceholder: "輸入優惠碼", apply: "套用優惠碼",
      checkout: "前往結帳", empty: "請至少選擇一件商品。", loading: "正在載入商品…",
      apiError: "無法載入商品目錄，請檢查 Cloudflare Worker 網址與部署。",
      notConfigured: "付款尚未設定", noImage: "圖片", noProducts: "目前沒有可購買的商品。",
      checking: "驗證中…", validCode: "優惠碼有效，系統將套用優惠碼與組合折扣中較優惠的一項。",
      invalidCode: "優惠碼無效、已過期或不適用於此訂單。", codeNeeded: "請先輸入優惠碼。",
      noDiscount: "此數量沒有折扣。", quoteTax: "僅計算商品金額；運費及適用稅額將於結帳時計算。",
      shippingCountry: "配送國家", shippingCountryHelp: "請選擇收貨國家。Stripe 接著會要求您填寫完整收貨地址。", countryRequired: "付款前請先選擇配送國家。",
      opening: "正在開啟安全結帳…", checkoutError: "無法開始結帳，請再試一次。",
      autoWins: "自動組合折扣較優惠。", couponWins: "優惠碼提供較高折扣。",
      noPrice: "無法取得價格", unavailable: "尚未開放購買",
      bundleTier: "組合折扣級距", quantity: "數量", remove: "減少一件",
      oneItem: "1 件商品", manyItems: "件商品", singleCheckout: "前往安全結帳",
      serverNotReady: "展示用商品目錄 — 設定 Stripe 商品後即可啟用付款。", codeApplied: "優惠碼已儲存，將用於下一次結帳。"
    },
    JA: {
      header: "ショップ", intro: "販売中の商品", individual: "単品で購入", compose: "自分だけのセットを作る",
      composeIntro: "好きな商品を組み合わせられます。同じ商品の複数個も選択できます。",
      item: "点", items: "点", subtotal: "小計", automatic: "セット自動割引", coupon: "クーポン割引",
      total: "商品合計", discountCode: "クーポンコード", couponPlaceholder: "コードを入力", apply: "コードを適用",
      checkout: "決済へ進む", empty: "セットにする商品を1点以上選択してください。", loading: "商品を読み込み中…",
      apiError: "商品一覧を読み込めません。Cloudflare Worker のURLとデプロイを確認してください。",
      notConfigured: "決済はまだ設定されていません", noImage: "画像", noProducts: "現在販売中の商品はありません。",
      checking: "確認中…", validCode: "コードを確認しました。セット割引とクーポンのうち、お得な方を適用します。",
      invalidCode: "コードが無効、期限切れ、またはこの注文には適用できません。", codeNeeded: "先にコードを入力してください。",
      noDiscount: "この数量では割引はありません。", quoteTax: "商品代金のみ。送料と該当する税金は決済時に計算されます。",
      shippingCountry: "配送先の国", shippingCountryHelp: "配送先の国を選択してください。Stripeで完全な配送先住所を入力します。", countryRequired: "決済前に配送先の国を選択してください。",
      opening: "安全な決済画面を開いています…", checkoutError: "決済を開始できませんでした。もう一度お試しください。",
      autoWins: "セット自動割引の方がお得です。", couponWins: "クーポンコードの方がお得です。",
      noPrice: "価格を取得できません", unavailable: "購入準備中",
      bundleTier: "セット割引率", quantity: "数量", remove: "1点減らす",
      oneItem: "1点", manyItems: "点", singleCheckout: "安全な決済へ進む",
      serverNotReady: "デモ商品一覧 — Stripeの商品設定後に決済が有効になります。", codeApplied: "クーポンコードを次回の決済用に保存しました。"
    },
    TH: {
      header: "ร้านค้า", intro: "สินค้าที่มีจำหน่าย", individual: "ซื้อแยกชิ้น", compose: "จัดชุดสินค้าด้วยตัวเอง",
      composeIntro: "เลือกสินค้าผสมกันได้ตามต้องการ และเลือกสินค้าชนิดเดิมได้หลายชิ้น",
      item: "ชิ้น", items: "ชิ้น", subtotal: "ยอดรวม", automatic: "ส่วนลดชุดสินค้าอัตโนมัติ", coupon: "ส่วนลดคูปอง",
      total: "ยอดรวมสินค้า", discountCode: "รหัสส่วนลด", couponPlaceholder: "กรอกรหัสส่วนลด", apply: "ใช้รหัส",
      checkout: "ชำระเงิน", empty: "เลือกสินค้าอย่างน้อยหนึ่งชิ้นเพื่อจัดชุด", loading: "กำลังโหลดสินค้า…",
      apiError: "โหลดรายการสินค้าไม่ได้ โปรดตรวจสอบ URL และการเผยแพร่ Cloudflare Worker",
      notConfigured: "ยังไม่ได้ตั้งค่าการชำระเงิน", noImage: "รูปภาพ", noProducts: "ไม่มีสินค้าในขณะนี้",
      checking: "กำลังตรวจสอบ…", validCode: "รหัสใช้ได้ ระบบจะเลือกส่วนลดที่คุ้มค่ากว่าระหว่างคูปองกับส่วนลดชุดสินค้า",
      invalidCode: "รหัสไม่ถูกต้อง หมดอายุ หรือใช้กับคำสั่งซื้อนี้ไม่ได้", codeNeeded: "กรอกรหัสก่อน",
      noDiscount: "จำนวนนี้ไม่มีส่วนลด", quoteTax: "เฉพาะยอดสินค้า ค่าจัดส่งและภาษีที่เกี่ยวข้องจะคำนวณตอนชำระเงิน",
      shippingCountry: "ประเทศปลายทาง", shippingCountryHelp: "เลือกประเทศที่จะจัดส่ง จากนั้น Stripe จะขอที่อยู่จัดส่งแบบเต็มของคุณ。", countryRequired: "โปรดเลือกประเทศปลายทางก่อนชำระเงิน",
      opening: "กำลังเปิดหน้าชำระเงินที่ปลอดภัย…", checkoutError: "เริ่มชำระเงินไม่ได้ โปรดลองอีกครั้ง",
      autoWins: "ส่วนลดชุดสินค้าอัตโนมัติคุ้มกว่า", couponWins: "คูปองของคุณให้ส่วนลดมากกว่า",
      noPrice: "ไม่มีราคา", unavailable: "ยังไม่พร้อมจำหน่าย",
      bundleTier: "ระดับส่วนลดชุดสินค้า", quantity: "จำนวน", remove: "ลดหนึ่งชิ้น",
      oneItem: "1 ชิ้น", manyItems: "ชิ้น", singleCheckout: "ไปยังหน้าชำระเงินที่ปลอดภัย",
      serverNotReady: "รายการสาธิต — เปิดใช้การชำระเงินหลังตั้งค่าสินค้า Stripe", codeApplied: "บันทึกรหัสคูปองสำหรับการชำระเงินครั้งถัดไปแล้ว"
    }
  };


  const SHIPPING_COUNTRY_CODES = ["AC", "AD", "AE", "AF", "AG", "AI", "AL", "AM", "AO", "AQ", "AR", "AT", "AU", "AW", "AX", "AZ", "BA", "BB", "BD", "BE", "BF", "BG", "BH", "BI", "BJ", "BL", "BM", "BN", "BO", "BQ", "BR", "BS", "BT", "BV", "BW", "BY", "BZ", "CA", "CD", "CF", "CG", "CH", "CI", "CK", "CL", "CM", "CN", "CO", "CR", "CV", "CW", "CY", "CZ", "DE", "DJ", "DK", "DM", "DO", "DZ", "EC", "EE", "EG", "EH", "ER", "ES", "ET", "FI", "FJ", "FK", "FO", "FR", "GA", "GB", "GD", "GE", "GF", "GG", "GH", "GI", "GL", "GM", "GN", "GP", "GQ", "GR", "GS", "GT", "GU", "GW", "GY", "HK", "HN", "HR", "HT", "HU", "ID", "IE", "IL", "IM", "IN", "IO", "IQ", "IS", "IT", "JE", "JM", "JO", "JP", "KE", "KG", "KH", "KI", "KM", "KN", "KR", "KW", "KY", "KZ", "LA", "LB", "LC", "LI", "LK", "LR", "LS", "LT", "LU", "LV", "LY", "MA", "MC", "MD", "ME", "MF", "MG", "MK", "ML", "MM", "MN", "MO", "MQ", "MR", "MS", "MT", "MU", "MV", "MW", "MX", "MY", "MZ", "NA", "NC", "NE", "NG", "NI", "NL", "NO", "NP", "NR", "NU", "NZ", "OM", "PA", "PE", "PF", "PG", "PH", "PK", "PL", "PM", "PN", "PR", "PS", "PT", "PY", "QA", "RE", "RO", "RS", "RU", "RW", "SA", "SB", "SC", "SD", "SE", "SG", "SH", "SI", "SJ", "SK", "SL", "SM", "SN", "SO", "SR", "SS", "ST", "SV", "SX", "SZ", "TA", "TC", "TD", "TF", "TG", "TH", "TJ", "TK", "TL", "TM", "TN", "TO", "TR", "TT", "TV", "TW", "TZ", "UA", "UG", "US", "UY", "UZ", "VA", "VC", "VE", "VG", "VN", "VU", "WF", "WS", "XK", "YE", "YT", "ZA", "ZM", "ZW", "ZZ"];
  const COUNTRY_LOCALES = { EN: "en", FR: "fr", DE: "de", ZH: "zh", JA: "ja", TH: "th" };

  function shippingCountryOptions(lang) {
    let displayNames = null;
    try {
      if (typeof Intl.DisplayNames === "function") {
        displayNames = new Intl.DisplayNames([COUNTRY_LOCALES[lang] || "en"], { type: "region" });
      }
    } catch (_) { /* Fall back to country codes in older browsers. */ }
    const names = SHIPPING_COUNTRY_CODES.map((code) => ({
      code, name: displayNames ? displayNames.of(code) : code
    })).sort((a, b) => a.name.localeCompare(b.name));
    names.sort((a, b) => a.code === "FR" ? -1 : (b.code === "FR" ? 1 : a.name.localeCompare(b.name)));
    return names.map((item) => `<option value="${item.code}" ${item.code === "FR" ? "selected" : ""}>${escapeHtml(item.name)} (${item.code})</option>`).join("");
  }

  const state = {
    products: DEMO_PRODUCTS.slice(),
    quantities: Object.create(null),
    lang: "EN",
    appliedCoupon: "",
    quote: null,
    busy: false,
    message: ""
  };

  function t(key) {
    const lang = TEXT[state.lang] || TEXT.EN;
    return lang[key] || TEXT.EN[key] || key;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function money(cents, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency", currency: (currency || CURRENCY).toUpperCase()
    }).format((Number(cents) || 0) / 100);
  }

  function selectedItems() {
    return state.products
      .map((product) => ({ id: product.id, quantity: Number(state.quantities[product.id]) || 0 }))
      .filter((item) => item.quantity > 0);
  }

  function selectedUnitCount() {
    return selectedItems().reduce((sum, item) => sum + item.quantity, 0);
  }

  function currentProduct(id) {
    return state.products.find((product) => product.id === id);
  }

  async function api(path, payload) {
    const base = API_BASE.replace(/\/$/, "");
    const response = await fetch(base + path, payload ? {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    } : { method: "GET" });
    let data;
    try { data = await response.json(); } catch (_) { data = {}; }
    if (!response.ok) throw new Error(data.error || data.message || "Request failed");
    return data;
  }

  function tierPercent(count) {
    if (count >= 10) return 10;
    if (count >= 6) return 7;
    if (count >= 3) return 5;
    return 0;
  }

  function renderProducts(container) {
    const grid = container.querySelector("#xmx-product-grid");
    if (!grid) return;
    if (!state.products.length) {
      grid.innerHTML = `<p class="xmx-shop-empty">${t("noProducts")}</p>`;
      return;
    }
    grid.innerHTML = state.products.map((product) => {
      const image = product.image
        ? `<img class="xmx-product-image" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">`
        : `<div class="xmx-product-placeholder" aria-hidden="true"><span>${escapeHtml(product.name.slice(0, 1).toUpperCase())}</span></div>`;
      const price = product.amount == null ? t("noPrice") : money(product.amount, product.currency || "eur");
      const disabled = !product.purchasable || state.busy;
      return `
        <article class="xmx-product-card">
          <div class="xmx-product-art">${image}</div>
          <div class="xmx-product-content">
            <h3>${escapeHtml(product.name)}</h3>
            <p>${escapeHtml(product.description || "")}</p>
            <div class="xmx-product-bottom">
              <strong>${price}</strong>
              <button type="button" class="music-link xmx-buy-button" data-buy-id="${escapeHtml(product.id)}" ${disabled ? "disabled" : ""}>
                ${product.purchasable ? t("individual") : t("unavailable")}
              </button>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  function renderBundleRows(container) {
    const rows = container.querySelector("#xmx-bundle-rows");
    if (!rows) return;
    rows.innerHTML = state.products.map((product) => {
      const quantity = Number(state.quantities[product.id]) || 0;
      const lineTotal = product.amount == null ? "—" : money(product.amount * quantity, product.currency || "eur");
      return `
        <div class="xmx-bundle-row">
          <div class="xmx-bundle-product">
            <strong>${escapeHtml(product.name)}</strong>
            <span>${product.amount == null ? t("noPrice") : money(product.amount, product.currency || "eur")}</span>
          </div>
          <div class="xmx-quantity-control" aria-label="${t("quantity")}: ${escapeHtml(product.name)}">
            <button type="button" data-qty-id="${escapeHtml(product.id)}" data-qty-delta="-1" aria-label="${t("remove")}" ${quantity < 1 ? "disabled" : ""}>−</button>
            <output>${quantity}</output>
            <button type="button" data-qty-id="${escapeHtml(product.id)}" data-qty-delta="1" aria-label="Add one ${escapeHtml(product.name)}" ${quantity >= 20 || !product.purchasable ? "disabled" : ""}>+</button>
          </div>
          <strong class="xmx-line-total">${lineTotal}</strong>
        </div>`;
    }).join("");
  }

  function renderQuote(container, quote) {
    const summary = container.querySelector("#xmx-bundle-summary");
    const count = selectedUnitCount();
    const percent = tierPercent(count);
    if (!summary) return;

    if (!count) {
      summary.innerHTML = `<p class="xmx-shop-empty">${t("empty")}</p><p class="xmx-shop-note">${t("quoteTax")}</p>`;
      return;
    }

    if (!quote) {
      const subtotal = selectedItems().reduce((sum, item) => {
        const product = currentProduct(item.id);
        return sum + (Number(product && product.amount) || 0) * item.quantity;
      }, 0);
      summary.innerHTML = `
        <div class="xmx-summary-line"><span>${t("subtotal")}</span><strong>${money(subtotal)}</strong></div>
        <div class="xmx-summary-line"><span>${t("bundleTier")} (${count} ${count === 1 ? t("item") : t("items")})</span><strong>${percent}%</strong></div>
        <p class="xmx-shop-note">${t("quoteTax")}</p>`;
      return;
    }

    const discountLabel = quote.discountType === "coupon"
      ? t("coupon")
      : (quote.discountType === "automatic" ? t("automatic") : t("noDiscount"));
    summary.innerHTML = `
      <div class="xmx-summary-line"><span>${t("subtotal")}</span><strong>${money(quote.subtotal, quote.currency || "eur")}</strong></div>
      <div class="xmx-summary-line"><span>${escapeHtml(discountLabel)}${quote.discountPercent ? ` (${quote.discountPercent}%)` : ""}</span><strong class="xmx-discount-value">−${money(quote.discountAmount, quote.currency || "eur")}</strong></div>
      <div class="xmx-summary-line xmx-summary-total"><span>${t("total")}</span><strong>${money(quote.total, quote.currency || "eur")}</strong></div>
      <p class="xmx-shop-note">${t("quoteTax")}</p>`;
  }

  function setMessage(container, message, kind) {
    const node = container.querySelector("#xmx-shop-message");
    if (!node) return;
    node.textContent = message || "";
    node.className = "xmx-shop-message" + (kind ? " is-" + kind : "");
    node.hidden = !message;
  }

  async function refreshQuote(container, couponCode) {
    const items = selectedItems();
    if (!items.length) {
      state.quote = null;
      renderQuote(container, null);
      return null;
    }
    const code = couponCode == null ? state.appliedCoupon : couponCode;
    try {
      const quote = await api("/api/quote", { items, couponCode: code });
      state.quote = quote;
      renderQuote(container, items.length ? quote : null);
      if (code && quote.couponValid) {
        setMessage(container, quote.discountType === "coupon" ? t("couponWins") : t("autoWins"), "success");
      }
      return quote;
    } catch (error) {
      state.quote = null;
      renderQuote(container, null);
      if (code) {
        state.appliedCoupon = "";
        const input = container.querySelector("#xmx-coupon-code");
        if (input) input.value = "";
        setMessage(container, error.message || t("invalidCode"), "error");
      }
      return null;
    }
  }

  async function applyCoupon(container) {
    const input = container.querySelector("#xmx-coupon-code");
    const code = (input && input.value || "").trim();
    if (!code) {
      state.appliedCoupon = "";
      await refreshQuote(container, "");
      setMessage(container, t("codeNeeded"), "info");
      return;
    }
    if (!selectedItems().length) {
      state.appliedCoupon = "";
      if (input) input.value = "";
      setMessage(container, t("empty"), "info");
      return;
    }
    const button = container.querySelector("#xmx-apply-coupon");
    if (button) { button.disabled = true; button.textContent = t("checking"); }
    const quote = await refreshQuote(container, code);
    if (quote && quote.couponValid) {
      state.appliedCoupon = code;
      setMessage(container, t("validCode"), "success");
    } else {
      state.appliedCoupon = "";
      if (input) input.value = "";
      setMessage(container, t("invalidCode"), "error");
    }
    if (button) { button.disabled = false; button.textContent = t("apply"); }
  }

  async function startCheckout(items, container, orderKind) {
    if (state.busy) return;

    const countrySelect = container.querySelector("#xmx-shipping-country");
    const shippingCountry = countrySelect ? String(countrySelect.value || "").toUpperCase() : "";
    if (!/^[A-Z]{2}$/.test(shippingCountry)) {
      setMessage(container, t("countryRequired"), "error");
      if (countrySelect) countrySelect.focus();
      return;
    }

    state.busy = true;
    renderProducts(container);

    const checkoutButton = container.querySelector("#xmx-bundle-checkout");
    if (checkoutButton) {
      checkoutButton.disabled = true;
      checkoutButton.textContent = t("opening");
    }

    setMessage(container, t("opening"), "info");

    try {
      const result = await api("/api/checkout", {
        items,
        couponCode: state.appliedCoupon || "",
        orderKind,
        shippingCountry
      });

      if (!result.url) {
        throw new Error("Stripe did not return a hosted Checkout URL.");
      }

      let checkoutUrl;
      try {
        checkoutUrl = new URL(result.url);
      } catch (_) {
        throw new Error("Stripe returned an invalid Checkout URL.");
      }
      if (checkoutUrl.protocol !== "https:") {
        throw new Error("Stripe returned an insecure Checkout URL.");
      }

      window.location.assign(checkoutUrl.href);
    } catch (error) {
      state.busy = false;
      renderProducts(container);
      if (checkoutButton) {
        checkoutButton.disabled = selectedUnitCount() === 0 || !state.products.some((item) => item.purchasable);
        checkoutButton.textContent = t("checkout");
      }
      setMessage(container, error.message || t("checkoutError"), "error");
    }
  }

  function bindEvents(container) {
    // The existing site reuses #app-root while navigating between pages. Attach
    // delegated listeners once so revisiting Shop does not double-handle clicks.
    if (container.dataset.xmxShopEventsBound === "true") return;
    container.dataset.xmxShopEventsBound = "true";

    container.addEventListener("click", async (event) => {
      const qtyButton = event.target.closest("[data-qty-id]");
      if (qtyButton) {
        const id = qtyButton.getAttribute("data-qty-id");
        const delta = Number(qtyButton.getAttribute("data-qty-delta")) || 0;
        const product = currentProduct(id);
        if (!product || !product.purchasable) return;
        state.quantities[id] = Math.max(0, Math.min(20, (Number(state.quantities[id]) || 0) + delta));
        renderBundleRows(container);
        state.quote = null;
        renderQuote(container, null);
        const bundleCheckout = container.querySelector("#xmx-bundle-checkout");
        if (bundleCheckout) bundleCheckout.disabled = selectedUnitCount() === 0 || !state.products.some((item) => item.purchasable);
        setMessage(container, "", "");
        if (selectedUnitCount()) await refreshQuote(container);
        return;
      }

      const buyButton = event.target.closest("[data-buy-id]");
      if (buyButton) {
        const product = currentProduct(buyButton.getAttribute("data-buy-id"));
        if (!product || !product.purchasable) return;
        await startCheckout([{ id: product.id, quantity: 1 }], container, "individual");
        return;
      }

      if (event.target.closest("#xmx-apply-coupon")) {
        await applyCoupon(container);
        return;
      }

      if (event.target.closest("#xmx-bundle-checkout")) {
        const items = selectedItems();
        if (!items.length) {
          setMessage(container, t("empty"), "error");
          return;
        }
        await startCheckout(items, container, "bundle");
      }
    });

    container.addEventListener("keydown", (event) => {
      if (event.target && event.target.id === "xmx-coupon-code" && event.key === "Enter") {
        event.preventDefault();
        applyCoupon(container);
      }
    });
  }

  function renderShopPage(container, lang) {
    state.lang = TEXT[lang] ? lang : "EN";
    state.quantities = Object.create(null);
    state.appliedCoupon = "";
    state.quote = null;
    state.busy = false;

    container.innerHTML = `
      <section class="brutal-panel xmx-shop-panel">
        <div class="panel-header">${t("header")}</div>
        <div class="panel-body">
          <div class="xmx-shop-coupon-block">
            <label for="xmx-coupon-code">${t("discountCode")}</label>
            <div class="xmx-coupon-controls">
              <input id="xmx-coupon-code" type="text" maxlength="64" autocomplete="off" placeholder="${t("couponPlaceholder")}">
              <button id="xmx-apply-coupon" class="music-link" type="button">${t("apply")}</button>
            </div>
            <p id="xmx-shop-message" class="xmx-shop-message" role="status" aria-live="polite" hidden></p>
          </div>
          <div class="xmx-shipping-country-block">
            <label for="xmx-shipping-country">${t("shippingCountry")}</label>
            <select id="xmx-shipping-country" name="shippingCountry" required>${shippingCountryOptions(state.lang)}</select>
            <p class="xmx-shop-note">${t("shippingCountryHelp")}</p>
          </div>
          <h2 class="xmx-shop-section-title">${t("intro")}</h2>
          <div id="xmx-product-grid" class="xmx-product-grid"><p class="xmx-shop-empty">${t("loading")}</p></div>
          <p class="xmx-shop-note">${t("serverNotReady")}</p>
        </div>
      </section>

      <section class="brutal-panel xmx-bundle-panel">
        <div class="panel-header">${t("compose")}</div>
        <div class="panel-body">
          <p class="xmx-bundle-intro">${t("composeIntro")}</p>
          <div id="xmx-bundle-rows" class="xmx-bundle-rows"></div>
          <div id="xmx-bundle-summary" class="xmx-bundle-summary">
            <p class="xmx-shop-empty">${t("empty")}</p>
            <p class="xmx-shop-note">${t("quoteTax")}</p>
          </div>
          <button id="xmx-bundle-checkout" type="button" class="music-link xmx-bundle-checkout" disabled>${t("checkout")}</button>
        </div>
      </section>
`;

    bindEvents(container);
    renderBundleRows(container);
    renderQuote(container, null);

    api("/api/catalog").then((result) => {
      state.products = Array.isArray(result.products) ? result.products : [];
      renderProducts(container);
      renderBundleRows(container);
      const note = container.querySelector(".xmx-shop-panel .xmx-shop-note");
      if (note && state.products.some((product) => product.purchasable)) note.hidden = true;
      const checkout = container.querySelector("#xmx-bundle-checkout");
      if (checkout) checkout.disabled = true;
      renderQuote(container, null);
    }).catch(() => {
      state.products = DEMO_PRODUCTS.slice();
      renderProducts(container);
      renderBundleRows(container);
      renderQuote(container, null);
      setMessage(container, t("apiError"), "error");
    });
  }

  window.XMXShop = { renderShopPage };
})();
