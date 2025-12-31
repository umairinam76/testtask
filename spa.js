// spa.js - shared UI helpers & web components (no external deps added)

/**
 * Generate Bootstrap 5 floating inputs.
 * fields: { key: {label, type, class, placeholder, pattern, autocomplete, optional} }
 * values: plain object or Map
 */
function bootstrap_inputs(fields, values) {
  return Object.entries(fields).reduce((html, [k, v]) => {
    const val = values ? (values instanceof Map ? values.get(k) : values[k]) : undefined;
    const type = v.type ?? "text";
    const cls = v.class ?? "";
    const placeholder = v.placeholder ?? " ";
    const patternAttr = v.pattern ? `pattern="${v.pattern}"` : "";
    const autocompleteAttr = v.autocomplete ? `autocomplete="${v.autocomplete}"` : "";
    const requiredAttr = v.optional ? "" : "required";
    const valueAttr = val !== undefined && val !== null ? `value="${String(val).replaceAll('"', '&quot;')}"` : "";
    return (
      html +
      `<div class="form-floating mb-3">
        <input type="${type}" class="form-control ${cls}" id="${k}" name="${k}"
          ${valueAttr}
          placeholder="${placeholder}"
          ${patternAttr}
          ${autocompleteAttr}
          ${requiredAttr}>
        <label for="${k}" class="form-label">${v.label ?? k}</label>
      </div>`
    );
  }, "");
}

customElements.define(
  "toast-container",
  class ToastWebcomponent extends HTMLElement {
    connectedCallback() {
      this.classList.add("toast-container", "position-fixed", "p-3", "z-3", "top-0", "end-0");
      addEventListener("error", (e) =>
        this.showToast({ title: "Page error", message: e.message, style: "text-bg-warning" })
      );
      addEventListener("toast-error", (e) => this.showToast({ ...e.detail, style: "text-bg-warning" }));
      addEventListener("toast-success", (e) => this.showToast({ ...e.detail, style: "text-bg-success" }));
      addEventListener("toast-info", (e) => this.showToast({ ...e.detail, style: "text-bg-info" }));
    }

    showToast({ title, message, id, style = "text-bg-info", autohide = true, dismissable = true, delay = 4000 }) {
      if (id) {
        const existing = this.querySelector(`[data-id="${id}"]`);
        if (existing) {
          const x = bootstrap.Toast.getInstance(existing);
          if (x) x.hide();
        }
      }

      const el = document.createElement("div");
      el.classList.add("toast", "hide");
      el.dataset.id = id ?? "";
      el.innerHTML = `
        ${!title && autohide || !dismissable ? "" : `
          <div class="toast-header">
            ${title ? `<strong class="me-auto toast-title">${title}</strong>` : ""}
            ${autohide || !dismissable ? "" : `<button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>`}
          </div>
        `}
        ${message ? `<div class="toast-body">${message}</div>` : ""}`.trim();

      if (style) el.classList.add(style);
      el.addEventListener("hidden.bs.toast", () => el.remove());
      this.appendChild(el);

      const t = new bootstrap.Toast(el, { autohide, delay });
      t.show();
    }
  }
);

customElements.define(
  "submit-button",
  class SubmitButton extends HTMLElement {
    connectedCallback() {
      const label = this.innerHTML || "Submit";
      this.innerHTML = `
        <button type="submit" class="btn btn-primary">
          <span class="spinner-border spinner-border-sm d-none" aria-hidden="true"></span>
          <span class="ms-1">${label}</span>
        </button>
        <span class="alert alert-warning d-none p-3 mt-2"></span>
      `;
      this.button = this.querySelector("button");
      if (this.button.form) this.button.form.addEventListener("submit", this);
    }

    handleEvent(e) {
      if (e.type === "submit") this.busy();
    }

    busy() {
      this.button.disabled = true;
      this.button.querySelector(".spinner-border").classList.remove("d-none");
    }

    available() {
      this.button.querySelector(".spinner-border").classList.add("d-none");
      this.button.disabled = false;
    }

    message(m, type = "alert-warning") {
      const a = this.querySelector(".alert");
      a.innerHTML = m;
      a.classList.remove("d-none");
      a.classList.remove("alert-warning", "alert-danger", "alert-success", "alert-info");
      a.classList.add(type);
    }
  }
);

const ListGroup = (base) =>
  class extends base {
    connectedCallback() {
      super.connectedCallback?.();
      this.classList.add("list-group");
      this.addEventListener("addItem", (e) => this.addItem(e.detail));
      this.addEventListener("addItems", (e) => this.addItems(e.detail));
      this.addEventListener("clearItems", () => this.clearItems());
      this.addEventListener("setItems", (e) => this.setItems(e.detail));
    }

    itemHTML(item) {
      return `<div class="list-group-item">${item}</div>`;
    }

    addItem(item) {
      this.insertAdjacentHTML("beforeend", this.itemHTML(item));
    }

    addItems(items) {
      this.insertAdjacentHTML("beforeend", items.map((i) => this.itemHTML(i)).join(""));
    }

    setItems(items) {
      this.innerHTML = items.map((i) => this.itemHTML(i)).join("");
    }

    clearItems() {
      this.replaceChildren();
    }
  };

customElements.define("list-group", ListGroup(HTMLElement));
