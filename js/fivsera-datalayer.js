/*
 * FIVSERA — GA4 Ecommerce DataLayer
 * Version: 1.0
 *
 * Works on a custom HTML/JavaScript ecommerce site (including GitHub Pages).
 * It does NOT require Shopify Liquid.
 *
 * 1) Load GTM first, then load this file:
 *    <script src="/js/fivsera-datalayer.js" defer></script>
 *
 * 2) Add the documented data attributes to product markup.
 *
 * 3) For the most reliable add_to_cart tracking, call:
 *    window.FivseraDataLayer.addToCart(productElement, quantity);
 *    only AFTER your cart code has successfully added the item.
 *
 * GA4 events included: view_item, add_to_cart
 */

(function (window, document) {
  "use strict";

  window.dataLayer = window.dataLayer || [];

  var CONFIG = {
    currency: document.documentElement.getAttribute("data-currency") || "USD",
    productPageSelector: '[data-fivsera-page="product"]',
    productSelector: "[data-product-id]",
    addToCartButtonSelector: "[data-fivsera-add-to-cart]"
  };

  function cleanText(value) {
    return value == null ? "" : String(value).trim();
  }

  function numberFrom(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    var parsed = Number(String(value == null ? "" : value).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function getAttribute(element, name, fallback) {
    if (!element) return fallback == null ? "" : fallback;
    var value = element.getAttribute(name);
    return value == null || value === "" ? (fallback == null ? "" : fallback) : value;
  }

  function getText(root, selectors) {
    if (!root) return "";
    for (var i = 0; i < selectors.length; i++) {
      var node = root.querySelector(selectors[i]);
      if (node && cleanText(node.textContent)) return cleanText(node.textContent);
    }
    return "";
  }

  function findProductElement(element) {
    if (!element) return null;
    if (element.matches && element.matches(CONFIG.productSelector)) return element;
    return element.closest ? element.closest(CONFIG.productSelector) : null;
  }

  function readProduct(root) {
    if (!root) return null;

    var id = getAttribute(root, "data-product-id");
    if (!id) return null;

    var priceValue = getAttribute(root, "data-product-price");
    if (priceValue === "") {
      priceValue = getText(root, ["[data-product-price]", ".product-price", ".price"]);
    }

    var quantityInput = root.querySelector(
      'input[name="quantity"], input[data-product-quantity], .quantity-input'
    );

    var product = {
      item_id: id,
      item_name: getAttribute(root, "data-product-name") ||
        getText(root, [".product-name", ".product-title", "h1", "h2", "[data-product-name]"]),
      item_brand: getAttribute(root, "data-product-brand"),
      item_category: getAttribute(root, "data-product-category"),
      item_variant: getAttribute(root, "data-product-variant"),
      price: numberFrom(priceValue),
      quantity: quantityInput ? Math.max(1, numberFrom(quantityInput.value) || 1) : 1
    };

    var sku = getAttribute(root, "data-product-sku");
    if (sku) product.item_variant = product.item_variant || sku;

    return product;
  }

  function pushEvent(eventName, ecommerce) {
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: eventName,
      ecommerce: ecommerce
    });
  }

  function pushViewItem() {
    var root = document.querySelector(CONFIG.productPageSelector);
    if (!root) return;

    var product = readProduct(root);
    if (!product || !product.item_name) {
      console.warn("[Fivsera DataLayer] view_item skipped: product markup is incomplete.");
      return;
    }

    pushEvent("view_item", {
      currency: CONFIG.currency,
      value: Number((product.price * product.quantity).toFixed(2)),
      items: [product]
    });
  }

  function addToCart(productElement, quantity) {
    var root = findProductElement(productElement) || productElement;
    var product = readProduct(root);

    if (!product || !product.item_name) {
      console.warn("[Fivsera DataLayer] add_to_cart skipped: product information is missing.");
      return false;
    }

    var requestedQuantity = numberFrom(quantity);
    product.quantity = Math.max(1, requestedQuantity || product.quantity || 1);

    pushEvent("add_to_cart", {
      currency: CONFIG.currency,
      value: Number((product.price * product.quantity).toFixed(2)),
      items: [product]
    });

    return true;
  }

  /*
   * Optional convenience listener:
   * Add data-fivsera-add-to-cart to a button only if its click handler
   * adds the item successfully immediately. For asynchronous cart logic,
   * call FivseraDataLayer.addToCart() after success instead.
   */
  document.addEventListener("click", function (event) {
    var button = event.target.closest(CONFIG.addToCartButtonSelector);
    if (!button) return;

    var productRoot = findProductElement(button);
    if (!productRoot) {
      console.warn("[Fivsera DataLayer] Add-to-cart button has no [data-product-id] ancestor.");
      return;
    }

    var quantityInput = productRoot.querySelector(
      'input[name="quantity"], input[data-product-quantity], .quantity-input'
    );
    var quantity = quantityInput ? quantityInput.value : 1;

    if (button.getAttribute("data-track-after-success") !== "true") {
      addToCart(productRoot, quantity);
    }
  });

  /*
   * Recommended for asynchronous cart implementations:
   * After a successful cart update, dispatch:
   * document.dispatchEvent(new CustomEvent("fivsera:cart:add", {
   *   detail: { productElement: productRoot, quantity: 1 }
   * }));
   */
  document.addEventListener("fivsera:cart:add", function (event) {
    var detail = event.detail || {};
    if (detail.productElement) addToCart(detail.productElement, detail.quantity);
  });

  window.FivseraDataLayer = {
    addToCart: addToCart,
    readProduct: readProduct,
    pushViewItem: pushViewItem
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pushViewItem);
  } else {
    pushViewItem();
  }

})(window, document);
