import { Component } from '@theme/component';
import { StandardEvents } from '@shopify/events';

/**
 * Shows the selected option values (after the product subtitle) under the product title and
 * keeps it in sync when the shopper changes options. Mirrors product-sku.js.
 *
 * @typedef {object} VariantTitleRefs
 * @property {HTMLElement} title - The element holding the variant title text.
 * @property {HTMLElement} [separator] - Divider after the product subtitle, when one is rendered.
 *
 * @extends {Component<VariantTitleRefs>}
 */
class VariantTitleComponent extends Component {
  requiredRefs = ['title'];

  /** @type {AbortController | undefined} */
  #controller;

  connectedCallback() {
    super.connectedCallback();

    this.#controller?.abort();
    this.#controller = new AbortController();

    const target = this.closest('.shopify-section, dialog');
    target?.addEventListener(StandardEvents.productSelect, this.#handleProductSelect, {
      signal: this.#controller.signal,
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#controller?.abort();
  }

  /**
   * @param {Event & { promise?: Promise<{ detail?: { productId?: string, newProduct?: { id: string }, resource?: { title?: string, options?: string[] } | null } }> }} event
   */
  #handleProductSelect = (event) => {
    if (!(event.target instanceof Element) || event.target.closest('product-card')) return;

    event.promise
      ?.then(({ detail }) => {
        if (!detail) return;

        if (detail.newProduct) {
          this.dataset.productId = detail.newProduct.id;
        } else if (detail.productId && detail.productId !== this.dataset.productId) {
          return;
        }

        if (!detail.resource) return;

        const { separator } = this.refs;
        const isDefaultVariant = !detail.resource.title || detail.resource.title === 'Default Title';

        // Every selected option value in option order, e.g. "Gold | 7" (matches the Liquid render).
        const title = isDefaultVariant ? '' : (detail.resource.options ?? []).filter(Boolean).join(' | ');

        this.refs.title.textContent = title;
        // The subtitle stays visible; its separator only shows when option values follow it.
        if (separator) separator.hidden = !title;
        this.style.display = title || separator ? 'block' : 'none';
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') console.warn('[variant-title] Event promise rejected:', error);
      });
  };
}

if (!customElements.get('variant-title-component')) {
  customElements.define('variant-title-component', VariantTitleComponent);
}
