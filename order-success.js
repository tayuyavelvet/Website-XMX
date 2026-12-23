(function () {
  "use strict";

  const API_BASE = (window.XMX_SHOP_CONFIG && window.XMX_SHOP_CONFIG.apiBase) || "https://YOUR-XMX-SHOP-WORKER.workers.dev";
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("session_id") || "";
  const root = document.getElementById("xmx-order-status");
  const title = document.getElementById("xmx-order-title");
  const intro = document.getElementById("xmx-order-intro");
  const content = document.getElementById("xmx-order-content");
  const errorBox = document.getElementById("xmx-order-error");
  const refreshButton = document.getElementById("xmx-order-refresh");
  let attempts = 0;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function money(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency", currency: String(currency || "eur").toUpperCase()
    }).format((Number(amount) || 0) / 100);
  }

  function showError(message) {
    root.setAttribute("aria-busy", "false");
    title.textContent = "We couldn't retrieve this order";
    intro.textContent = "The checkout return page could not load the order details.";
    content.innerHTML = sessionId
      ? `<p class="xmx-order-reference"><span>ORDER REFERENCE</span><strong>${escapeHtml(sessionId)}</strong></p>`
      : "";
    errorBox.textContent = message || "Please check your Stripe receipt or contact XMX with the order reference above. This page does not determine payment status.";
    errorBox.hidden = false;
  }

  function renderOrder(order) {
    root.setAttribute("aria-busy", "false");
    errorBox.hidden = true;
    refreshButton.hidden = true;

    if (order.paymentStatus !== "paid") {
      title.textContent = order.checkoutStatus === "expired" ? "Checkout session expired" : "Your payment is processing";
      intro.textContent = order.checkoutStatus === "expired"
        ? "This checkout session expired before a confirmed payment was recorded."
        : "Stripe has not yet confirmed the payment. This can take a little longer for some payment methods.";
      content.innerHTML = `
        <p class="xmx-order-reference"><span>ORDER REFERENCE</span><strong>${escapeHtml(order.orderReference)}</strong></p>
        <p class="xmx-order-shipping-note">Do not place the order again while the payment is processing. You can check the status again below.</p>`;
      refreshButton.hidden = order.checkoutStatus === "expired";
      if (attempts < 5 && order.checkoutStatus !== "expired") {
        window.setTimeout(loadOrder, 3000);
      }
      return;
    }

    title.textContent = "Thank you for your order!";
    intro.textContent = "Your payment has been confirmed. Here is your order summary.";

    const currency = order.currency || "eur";
    const itemsHtml = (order.items || []).map((item) => `
      <div class="xmx-order-item">
        <div>
          <span class="xmx-order-item-name">${escapeHtml(item.name)}</span>
          <span class="xmx-order-item-meta">Quantity: ${Number(item.quantity) || 0}</span>
        </div>
        <strong class="xmx-order-item-total">${money(item.total, item.currency || currency)}</strong>
      </div>`).join("");
    const totals = order.totals || {};
    const discountRow = Number(totals.discount) > 0
      ? `<div class="xmx-order-total-line xmx-order-discount"><span>Discount${order.discountPercent ? ` (${Number(order.discountPercent)}%)` : ""}${order.couponCode ? ` — ${escapeHtml(order.couponCode)}` : ""}</span><strong>−${money(totals.discount, currency)}</strong></div>`
      : "";
    const shippingRow = Number(totals.shipping) > 0
      ? `<div class="xmx-order-total-line"><span>Shipping</span><strong>${money(totals.shipping, currency)}</strong></div>`
      : "";
    const taxRow = Number(totals.tax) > 0
      ? `<div class="xmx-order-total-line"><span>Tax</span><strong>${money(totals.tax, currency)}</strong></div>`
      : "";
    const emailRow = order.customerEmail
      ? `<p class="xmx-order-email">Receipt email: <strong>${escapeHtml(order.customerEmail)}</strong></p>`
      : "";
    const shippingNote = order.shippingAddressCollected
      ? `<p class="xmx-order-shipping-note">Your order details are retrieved directly from Stripe. XMX does not store a separate copy of your order information. Your payment and order records remain available through Stripe.</p>`
      : "";

    content.innerHTML = `
      <p class="xmx-order-reference"><span>ORDER REFERENCE</span><strong>${escapeHtml(order.orderReference)}</strong></p>
      ${order.createdAt ? `<p class="xmx-order-shipping-note">Order date: ${escapeHtml(new Date(order.createdAt * 1000).toLocaleString())}</p>` : ""}
      <div class="xmx-order-items">${itemsHtml || `<p>No line items were returned by Stripe.</p>`}</div>
      <div class="xmx-order-totals">
        <div class="xmx-order-total-line"><span>Subtotal</span><strong>${money(totals.subtotal, currency)}</strong></div>
        ${discountRow}
        ${shippingRow}
        ${taxRow}
        <div class="xmx-order-total-line xmx-order-grand-total"><span>Total paid</span><strong>${money(totals.total, currency)}</strong></div>
      </div>
      ${emailRow}
      ${shippingNote}`;
  }

  async function loadOrder() {
    if (!sessionId) {
      showError("The Stripe session reference is missing from this page URL.");
      return;
    }
    attempts += 1;
    refreshButton.disabled = true;
    try {
      const response = await fetch(`${API_BASE}/api/order?session_id=${encodeURIComponent(sessionId)}`, {
        method: "GET", cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Order lookup failed (${response.status}).`);
      renderOrder(data);
    } catch (error) {
      showError(error && error.message ? error.message : "Unable to contact the shop service.");
      refreshButton.hidden = false;
    } finally {
      refreshButton.disabled = false;
    }
  }

  if (refreshButton) refreshButton.addEventListener("click", () => {
    attempts = 0;
    root.setAttribute("aria-busy", "true");
    title.textContent = "Checking your payment…";
    intro.textContent = "We are retrieving the latest payment status from Stripe.";
    content.innerHTML = '<div class="xmx-order-loading" aria-label="Loading"></div>';
    errorBox.hidden = true;
    loadOrder();
  });

  loadOrder();
})();
document.addEventListener("DOMContentLoaded", () => {
    const printButton = document.getElementById("print-order");

    if (printButton) {
        printButton.addEventListener("click", () => {
            window.print();
        });
    }
});