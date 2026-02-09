(() => {
  // Prevent double-inject on SPA navigations.
  if (document.getElementById("resc_btn")) return;

  const STORAGE_KEY = "resc_settings_v1";

  const defaultSettings = {
    price: 750000,
    downPaymentType: "percent",
    downPaymentValue: 20,
    annualRatePct: 6.5,
    termYears: 30,
    propertyTaxType: "percent",
    propertyTaxValue: 1.1,
    annualInsurance: 1800,
    hoaMonthly: 0,
    otherDebtMonthly: 0,
    pmiMonthly: 0,
    housingRatio: 0.28,
    dtiRatio: 0.36
  };

  // --- Helpers
  function parseMoneyOrNumber(x) {
    if (x == null) return null;
    const s = String(x).replace(/[^0-9.]/g, "");
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function detectPrice() {
    // 1) Common meta tags
    const metaSelectors = [
      'meta[property="og:price:amount"]',
      'meta[property="product:price:amount"]',
      'meta[name="twitter:data1"]',
      'meta[name="twitter:label1"]'
    ];
    for (const sel of metaSelectors) {
      const el = document.querySelector(sel);
      const num = parseMoneyOrNumber(el?.getAttribute("content"));
      if (num && num > 5000) return num;
    }

    // 2) JSON-LD offers price
    const ldScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    for (const s of ldScripts) {
      try {
        const j = JSON.parse(s.textContent || "");
        const list = Array.isArray(j) ? j : [j];
        for (const item of list) {
          const price = item?.offers?.price || item?.offers?.[0]?.price;
          const num = parseMoneyOrNumber(price);
          if (num && num > 5000) return num;
        }
      } catch {}
    }

    // 3) Heuristic: first large currency-like number in visible text
    const text = document.body?.innerText || "";
    const m = text.match(/\$\s?([0-9]{1,3}(?:,[0-9]{3})+)(?!\d)/);
    const num = parseMoneyOrNumber(m?.[0]);
    if (num && num > 5000) return num;

    return null;
  }

  function getById(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    const el = getById(id);
    if (el) el.textContent = text;
  }

  function toNumber(val, fallback) {
    const n = Number(String(val).trim());
    return Number.isFinite(n) ? n : fallback;
  }

  function readForm() {
    return {
      price: toNumber(getById("resc_price").value, 0),
      downPaymentType: getById("resc_dp_type").value,
      downPaymentValue: toNumber(getById("resc_dp_value").value, 0),
      annualRatePct: toNumber(getById("resc_rate").value, 0),
      termYears: toNumber(getById("resc_term").value, 30),
      propertyTaxType: getById("resc_tax_type").value,
      propertyTaxValue: toNumber(getById("resc_tax_value").value, 0),
      annualInsurance: toNumber(getById("resc_ins").value, 0),
      hoaMonthly: toNumber(getById("resc_hoa").value, 0),
      otherDebtMonthly: toNumber(getById("resc_debt").value, 0),
      pmiMonthly: toNumber(getById("resc_pmi").value, 0),
      housingRatio: toNumber(getById("resc_hratio").value, 0.28),
      dtiRatio: toNumber(getById("resc_dti").value, 0.36)
    };
  }

  function writeForm(settings) {
    getById("resc_price").value = Math.round(settings.price || 0);
    getById("resc_dp_type").value = settings.downPaymentType;
    getById("resc_dp_value").value = settings.downPaymentValue;
    getById("resc_rate").value = settings.annualRatePct;
    getById("resc_term").value = settings.termYears;
    getById("resc_tax_type").value = settings.propertyTaxType;
    getById("resc_tax_value").value = settings.propertyTaxValue;
    getById("resc_ins").value = settings.annualInsurance;
    getById("resc_hoa").value = settings.hoaMonthly;
    getById("resc_debt").value = settings.otherDebtMonthly;
    getById("resc_pmi").value = settings.pmiMonthly;
    getById("resc_hratio").value = settings.housingRatio;
    getById("resc_dti").value = settings.dtiRatio;
  }

  function computeAndRender() {
    const s = readForm();
    const out = resc_compute(s);

    setText("resc_out_payment", resc_formatMoney(out.housingMonthly));
    setText("resc_out_pi", resc_formatMoney(out.pi));
    setText("resc_out_tax", resc_formatMoney(out.taxMonthly));
    setText("resc_out_ins", resc_formatMoney(out.insMonthly));
    setText("resc_out_hoa", resc_formatMoney(out.hoaMonthly));
    setText("resc_out_pmi", resc_formatMoney(out.pmiMonthly));

    setText("resc_out_salary_h", resc_formatMoney(out.reqSalaryHousing));
    setText("resc_out_salary_d", resc_formatMoney(out.reqSalaryDTI));
    setText("resc_out_salary_rec", resc_formatMoney(out.recommendedSalary));

    // Persist settings (non-blocking)
    chrome.storage.local.set({ [STORAGE_KEY]: s });
  }

  function attachRecalcListeners() {
    const ids = [
      "resc_price","resc_dp_type","resc_dp_value","resc_rate","resc_term",
      "resc_tax_type","resc_tax_value","resc_ins","resc_hoa","resc_pmi","resc_debt",
      "resc_hratio","resc_dti"
    ];
    for (const id of ids) {
      const el = getById(id);
      if (!el) continue;
      el.addEventListener("input", computeAndRender);
      el.addEventListener("change", computeAndRender);
    }
  }

  // --- UI injection
  const btn = document.createElement("div");
  btn.id = "resc_btn";
  btn.textContent = "Salary Calc";

  const panel = document.createElement("div");
  panel.id = "resc_panel";
  panel.style.display = "none";

  panel.innerHTML = `
    <header>
      <div class="title">Salary Calculator</div>
      <div>
        <span class="pill" id="resc_site"></span>
        <button type="button" id="resc_close" title="Close">✕</button>
      </div>
    </header>
    <div class="body">
      <label>Home price
        <input id="resc_price" inputmode="numeric" placeholder="e.g., 750000" />
        <div class="hint" id="resc_price_hint"></div>
      </label>

      <div class="row2">
        <label>Down payment type
          <select id="resc_dp_type">
            <option value="percent">Percent (%)</option>
            <option value="dollars">Dollars ($)</option>
          </select>
        </label>
        <label>Down payment value
          <input id="resc_dp_value" inputmode="decimal" />
        </label>
      </div>

      <div class="row2">
        <label>Interest rate (APR %)
          <input id="resc_rate" inputmode="decimal" />
        </label>
        <label>Term (years)
          <select id="resc_term">
            <option value="15">15</option>
            <option value="20">20</option>
            <option value="30">30</option>
          </select>
        </label>
      </div>

      <div class="row2">
        <label>Property tax type
          <select id="resc_tax_type">
            <option value="percent">Percent of price (%/yr)</option>
            <option value="dollars">Dollars ($/yr)</option>
          </select>
        </label>
        <label>Property tax value
          <input id="resc_tax_value" inputmode="decimal" />
        </label>
      </div>

      <div class="row2">
        <label>Home insurance ($/yr)
          <input id="resc_ins" inputmode="decimal" />
        </label>
        <label>HOA ($/mo)
          <input id="resc_hoa" inputmode="decimal" />
        </label>
      </div>

      <div class="row2">
        <label>PMI ($/mo)
          <input id="resc_pmi" inputmode="decimal" />
        </label>
        <label>Other debts ($/mo)
          <input id="resc_debt" inputmode="decimal" />
        </label>
      </div>

      <div class="row2">
        <label>Housing rule (e.g. 0.28)
          <input id="resc_hratio" inputmode="decimal" />
        </label>
        <label>DTI rule (e.g. 0.36)
          <input id="resc_dti" inputmode="decimal" />
        </label>
      </div>

      <div class="out">
        <div><span class="muted">Est. monthly payment</span> <span class="big" id="resc_out_payment">$0</span></div>
        <div class="muted">Breakdown: PI <span id="resc_out_pi">$0</span> • Tax <span id="resc_out_tax">$0</span> • Ins <span id="resc_out_ins">$0</span> • HOA <span id="resc_out_hoa">$0</span> • PMI <span id="resc_out_pmi">$0</span></div>
        <hr style="border:none;border-top:1px solid rgba(0,0,0,.08);margin:6px 0;" />
        <div><span class="muted">Min salary (housing rule)</span> <span class="big" id="resc_out_salary_h">$0</span></div>
        <div><span class="muted">Min salary (DTI rule)</span> <span class="big" id="resc_out_salary_d">$0</span></div>
        <div><span class="muted">Recommended</span> <span class="big" id="resc_out_salary_rec">$0</span></div>
        <div class="muted">Updates live as you type.</div>
      </div>

      <div class="muted">
        Rule of thumb only — not financial advice.
      </div>
    </div>
  `;

  document.documentElement.appendChild(btn);
  document.documentElement.appendChild(panel);

  setText("resc_site", location.hostname.replace(/^www\./, ""));

  // Open/close
  function openPanel() {
    // On open, try to refresh price if page is dynamic.
    const p = detectPrice();
    if (p) {
      const priceEl = getById("resc_price");
      const current = toNumber(priceEl.value, 0);
      // Only overwrite if user hasn't typed a different price.
      if (!current || Math.abs(current - p) / p < 0.02) {
        priceEl.value = Math.round(p);
        setText("resc_price_hint", "Auto-detected from page");
      } else {
        setText("resc_price_hint", "Detected price differs; keeping your input");
      }
    } else {
      setText("resc_price_hint", "Couldn’t auto-detect price — enter manually");
    }

    panel.style.display = "block";
    computeAndRender();
  }

  function closePanel() {
    panel.style.display = "none";
  }

  btn.addEventListener("click", () => {
    if (panel.style.display === "none") openPanel();
    else closePanel();
  });

  panel.querySelector("#resc_close").addEventListener("click", closePanel);

  // ESC to close
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.style.display !== "none") closePanel();
  });

  // Initialize: load saved settings, then write form, then compute
  chrome.storage.local.get([STORAGE_KEY], (data) => {
    const saved = data?.[STORAGE_KEY];
    const merged = { ...defaultSettings, ...(saved || {}) };

    // If we can detect price right now, use it as a default.
    const p = detectPrice();
    if (p) merged.price = p;

    writeForm(merged);
    attachRecalcListeners();

    // Do an initial compute (panel closed by default, but keeps values ready).
    computeAndRender();
  });
})();
