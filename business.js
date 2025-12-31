// business.js - business application form + list editors

// Field configs
const contact_fields = {
  name: { label: "Name" },
  position: { label: "Position" },
  email: { label: "Email", type: "email", autocomplete: "email" },
  invoiceEmail: { label: "Invoice email (Optional)", type: "email", optional: true, autocomplete: "email" },
  telephone: {
    label: "Telephone",
    type: "tel",
    autocomplete: "tel",
    pattern: "^(0|\+?44)7\d{9}$|^(0|\+?44)1\d{8,9}$"
  }
};

const address = { label: "Address", type: "text" };
const name = { label: "Name" };

const businessType = {
  limitedCompany: {
    name: "Limited Company",
    fields: {
      name,
      number: { label: "Number", placeholder: "01234567" },
      address
    }
  },
  soleTrader: {
    name: "Sole Trader",
    fields: { name, address }
  },
  partnership: {
    name: "Partnership",
    fields: {
      name,
      address,
      partners: { label: "Partner names" }
    }
  }
};

// ---------- Helpers ----------

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showToast(type, message, title) {
  dispatchEvent(
    new CustomEvent(type, {
      detail: { title, message }
    })
  );
}

function isValidOds(ods) {
  return /^[a-zA-Z]{2,3}\d{2,3}$/.test(ods);
}

function isValidGphc(num) {
  return /^\d{7}$/.test(num);
}

// ---------- Components ----------

customElements.define(
  "ods-input",
  class ODSInput extends HTMLElement {
    connectedCallback() {
      this.addEventListener("input", this);
      const ods = this.getAttribute("ods") ?? "";
      const ph = this.getAttribute("placeholder") ?? "ODS code (e.g. AB123)";
      this.innerHTML = `<input class="form-control" name="ods" value="${escapeHtml(ods)}" size="6" maxlength="6" placeholder="${escapeHtml(ph)}" autocomplete="off">`;
      this.validate();
    }

    handleEvent() {
      this.validate();
    }

    validate() {
      const input = this.querySelector("input");
      const ods = input.value.trim();
      input.setCustomValidity("");
      if (!ods) return; // allow empty while typing
      if (!isValidOds(ods)) {
        input.setCustomValidity("Please correct the format: AB123");
        return;
      }
      this.dispatchEvent(new CustomEvent("ods", { detail: ods.toUpperCase(), bubbles: true }));
    }

    get value() {
      return this.querySelector("input")?.value?.trim() ?? "";
    }
  }
);

customElements.define(
  "pharmacy-ods-row",
  class PharmacyOdsRow extends HTMLElement {
    connectedCallback() {
      const ods = this.getAttribute("ods") ?? "";
      this.classList.add("list-editor-row");
      this.innerHTML = `
        <div class="input-group">
          <span class="input-group-text"><i class="bi bi-shop"></i></span>
          <ods-input ods="${escapeHtml(ods)}"></ods-input>
        </div>
        <button type="button" class="btn btn-outline-secondary" name="remove" aria-label="Remove pharmacy">
          <i class="bi bi-dash"></i>
        </button>
      `;
    }

    get value() {
      return this.querySelector("ods-input")?.value ?? "";
    }
  }
);

customElements.define(
  "pharmacy-list-editor",
  class PharmacyListEditor extends HTMLElement {
    connectedCallback() {
      this.addEventListener("click", this);
      this.addEventListener("input", this);
      this.innerHTML = `
        <fieldset data-id="list" class="mb-2"></fieldset>
        <div class="input-group mb-2">
          <span class="input-group-text"><i class="bi bi-shop"></i></span>
          <input class="form-control" id="ods" placeholder="ODS code (e.g. AB123)" maxlength="6" autocomplete="off">
          <button type="button" class="btn btn-primary" name="add" disabled>Add pharmacy</button>
        </div>
        <div class="help-text">Add one or more pharmacies by ODS code.</div>
      `;
      this.updateAddButton();
    }

    handleEvent(e) {
      if (e.type === "input") {
        this.updateAddButton();
        return;
      }
      if (e.type !== "click") return;

      if (e.target.closest("button")?.name === "remove") {
        e.target.closest("pharmacy-ods-row")?.remove();
        this.dispatchEvent(new CustomEvent("change", { bubbles: true }));
        return;
      }

      if (e.target.closest("button")?.name === "add") {
        const input = this.querySelector("#ods");
        const ods = input.value.trim();
        if (!isValidOds(ods)) {
          input.setCustomValidity("Please correct the format: AB123");
          input.reportValidity();
          return;
        }
        input.setCustomValidity("");
        this.addOds(ods.toUpperCase());
        input.value = "";
        this.updateAddButton();
        input.focus();
      }
    }

    updateAddButton() {
      const input = this.querySelector("#ods");
      const btn = this.querySelector("button[name=add]");
      const ods = (input.value ?? "").trim();
      btn.disabled = !isValidOds(ods);
      input.setCustomValidity("");
    }

    addOds(ods) {
      const list = this.querySelector("[data-id=list]");
      // prevent duplicates
      const existing = this.values;
      if (existing.includes(ods)) {
        showToast("toast-info", `ODS ${ods} is already added.`);
        return;
      }
      list.insertAdjacentHTML("beforeend", `<pharmacy-ods-row ods="${escapeHtml(ods)}"></pharmacy-ods-row>`);
      this.dispatchEvent(new CustomEvent("change", { bubbles: true }));
    }

    set values(list) {
      this.querySelector("[data-id=list]").innerHTML = "";
      for (const ods of list ?? []) this.addOds(String(ods).trim().toUpperCase());
    }

    get values() {
      return [...this.querySelectorAll("pharmacy-ods-row")]
        .map((r) => r.value)
        .map((v) => v.trim().toUpperCase())
        .filter(Boolean);
    }
  }
);

customElements.define(
  "pharmacist-row",
  class PharmacistRow extends HTMLElement {
    connectedCallback() {
      const gphc = this.getAttribute("gphc") ?? "";
      const fullName = this.getAttribute("fullName") ?? "";
      this.classList.add("list-editor-row");
      this.innerHTML = `
        <div class="input-group">
          <span class="input-group-text"><i class="bi bi-person-badge"></i></span>
          <input class="form-control" name="gphc" inputmode="numeric" pattern="\d{7}" maxlength="7" placeholder="GPhC (7 digits)" value="${escapeHtml(gphc)}">
          <input class="form-control" name="fullName" placeholder="Full name" value="${escapeHtml(fullName)}">
        </div>
        <button type="button" class="btn btn-outline-secondary" name="remove" aria-label="Remove pharmacist">
          <i class="bi bi-dash"></i>
        </button>
      `;
    }

    validate() {
      const gphcInput = this.querySelector("input[name=gphc]");
      const gphc = gphcInput.value.trim();
      gphcInput.setCustomValidity("");
      if (gphc && !isValidGphc(gphc)) {
        gphcInput.setCustomValidity("GPhC number must be exactly 7 digits.");
      }
    }

    get value() {
      const gphc = this.querySelector("input[name=gphc]").value.trim();
      const fullName = this.querySelector("input[name=fullName]").value.trim();
      return { gphc, fullName };
    }
  }
);

customElements.define(
  "pharmacist-list-editor",
  class PharmacistListEditor extends HTMLElement {
    connectedCallback() {
      this.addEventListener("click", this);
      this.addEventListener("input", this);
      this.innerHTML = `
        <fieldset data-id="list" class="mb-2"></fieldset>
        <div class="input-group mb-2">
          <span class="input-group-text"><i class="bi bi-person-badge"></i></span>
          <input class="form-control" id="gphc" inputmode="numeric" maxlength="7" placeholder="GPhC (7 digits)">
          <input class="form-control" id="fullName" placeholder="Full name">
          <button type="button" class="btn btn-primary" name="add" disabled>Add pharmacist</button>
        </div>
        <div class="help-text">Each pharmacist must have a 7-digit GPhC number and full name.</div>
      `;
      this.updateAddButton();
    }

    handleEvent(e) {
      if (e.type === "input") {
        // validate existing rows + toggle add button
        this.querySelectorAll("pharmacist-row").forEach((r) => r.validate());
        this.updateAddButton();
        return;
      }
      if (e.type !== "click") return;

      if (e.target.closest("button")?.name === "remove") {
        e.target.closest("pharmacist-row")?.remove();
        this.dispatchEvent(new CustomEvent("change", { bubbles: true }));
        return;
      }

      if (e.target.closest("button")?.name === "add") {
        const gphcEl = this.querySelector("#gphc");
        const nameEl = this.querySelector("#fullName");
        const gphc = gphcEl.value.trim();
        const fullName = nameEl.value.trim();

        gphcEl.setCustomValidity("");
        nameEl.setCustomValidity("");

        if (!isValidGphc(gphc)) {
          gphcEl.setCustomValidity("GPhC number must be exactly 7 digits.");
          gphcEl.reportValidity();
          return;
        }
        if (!fullName) {
          nameEl.setCustomValidity("Please enter a full name.");
          nameEl.reportValidity();
          return;
        }

        this.addPharmacist({ gphc, fullName });
        gphcEl.value = "";
        nameEl.value = "";
        this.updateAddButton();
        gphcEl.focus();
      }
    }

    updateAddButton() {
      const gphc = (this.querySelector("#gphc").value ?? "").trim();
      const fullName = (this.querySelector("#fullName").value ?? "").trim();
      const btn = this.querySelector("button[name=add]");
      btn.disabled = !(isValidGphc(gphc) && fullName.length > 0);
    }

    addPharmacist({ gphc, fullName }) {
      const list = this.querySelector("[data-id=list]");
      const existing = this.values;
      if (existing.some((p) => p.gphc === gphc)) {
        showToast("toast-info", `GPhC ${gphc} is already added.`);
        return;
      }
      list.insertAdjacentHTML(
        "beforeend",
        `<pharmacist-row gphc="${escapeHtml(gphc)}" fullName="${escapeHtml(fullName)}"></pharmacist-row>`
      );
      this.dispatchEvent(new CustomEvent("change", { bubbles: true }));
    }

    set values(list) {
      this.querySelector("[data-id=list]").innerHTML = "";
      for (const item of list ?? []) {
        this.addPharmacist({ gphc: String(item.gphc ?? "").trim(), fullName: String(item.fullName ?? "").trim() });
      }
    }

    get values() {
      return [...this.querySelectorAll("pharmacist-row")]
        .map((r) => r.value)
        .map((p) => ({ gphc: p.gphc.trim(), fullName: p.fullName.trim() }))
        .filter((p) => p.gphc && p.fullName);
    }
  }
);

customElements.define(
  "business-application",
  class BusinessApplication extends HTMLElement {
    connectedCallback() {
      this.addEventListener("submit", this);
      this.addEventListener("change", this);
      this.viewChanged();
    }

    handleEvent(e) {
      if (e.type === "change" && e.target?.name === "businessType") {
        this.renderBusinessFields(e.target.value);
        return;
      }

      if (e.type === "submit") {
        e.preventDefault();
        const form = e.target;
        if (!form.reportValidity()) return;

        const selectedType = form.querySelector("[name=businessType]:checked")?.value;
        if (!selectedType) {
          showToast("toast-error", "Please select a business type.");
          form.querySelector("[name=businessType]")?.focus();
          return;
        }

        const pharmacies = form.querySelector("pharmacy-list-editor")?.values ?? [];
        if (pharmacies.length === 0) {
          showToast("toast-error", "Please add at least one pharmacy ODS code.");
          form.querySelector("pharmacy-list-editor #ods")?.focus();
          return;
        }

        const pharmacists = form.querySelector("pharmacist-list-editor")?.values ?? [];

        // Build a clean payload (fixes original FormData misuse)
        const data = {
          businessType: selectedType,
          business: Object.fromEntries(new FormData(form.querySelector("#business-fields"))),
          contact: Object.fromEntries(new FormData(form.querySelector("#contact-fields"))),
          pharmacies,
          pharmacists
        };

        const id = this.getAttribute("k");
        if (id) data.id = id;

        this.dispatchEvent(
          new CustomEvent("journal-post", {
            bubbles: true,
            detail: { type: id ? "business-accept" : "business-application", data }
          })
        );

        showToast("toast-success", "Application prepared (demo).", "Ready");
      }
    }

    renderBusinessFields(type, values) {
      const fields = businessType[type]?.fields;
      const holder = this.querySelector("#business");
      holder.innerHTML = fields ? bootstrap_inputs(fields, values) : "";
    }

    viewChanged(values = {}) {
      this.innerHTML = `
        <form class="p-2">
          <div class="btn-group w-100 mb-3" role="group" aria-label="Business type">
            ${Object.entries(businessType)
              .map(
                ([k, v]) => `
                  <input type="radio" class="btn-check" name="businessType" id="${k}" value="${k}" required ${values?.businessType === k ? "checked" : ""}>
                  <label class="btn btn-outline-primary btn-lg flex-fill" for="${k}">${v.name}</label>
                `
              )
              .join("")}
          </div>

          <fieldset id="business-fields" class="mb-3">
            <legend>Business</legend>
            <div id="business"></div>
          </fieldset>

          <fieldset id="contact-fields" class="mb-3">
            <legend>Contact</legend>
            ${bootstrap_inputs(contact_fields, values?.contact)}
          </fieldset>

          <fieldset class="mb-3">
            <legend>Pharmacies</legend>
            <pharmacy-list-editor></pharmacy-list-editor>
          </fieldset>

          <fieldset class="mb-3">
            <legend>Pharmacists</legend>
            <pharmacist-list-editor></pharmacist-list-editor>
          </fieldset>

          <submit-button>${values?.id ? "Accept" : "Apply"}</submit-button>
        </form>
      `;

      const selected = values?.businessType;
      if (selected) this.renderBusinessFields(selected, values?.business);

      if (values?.pharmacies) this.querySelector("pharmacy-list-editor").values = values.pharmacies;
      if (values?.pharmacists) this.querySelector("pharmacist-list-editor").values = values.pharmacists;
    }

    // kept for future integration with backend, now fixed for robustness
    result({ reply, error, target }) {
      if (!reply?.length || error) {
        showToast("toast-error", "Error", "Request failed");
        return;
      }
      this.innerHTML = `<div class="alert alert-success m-5" role="alert">Your application has been posted. Our team will contact you with the next steps</div>`;
      showToast("toast-success", "Sent");
      target?.remove?.();
    }
  }
);
