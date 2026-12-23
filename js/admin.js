/* ==========================================================================
   Jan Aushadhi Kendra Dongra — Owner Admin Logic
   Zero-server management: Edit config & products locally, import CSV,
   download JSON, OR publish directly to GitHub via Contents API.
   ========================================================================== */

(() => {
  const LS_TOKEN = 'ja_gh_token';
  const LS_OWNER = 'ja_gh_owner';
  const LS_REPO = 'ja_gh_repo';
  const LS_BRANCH = 'ja_gh_branch';

  const state = {
    config: null,
    products: [],
    gh: {
      owner: localStorage.getItem(LS_OWNER) || 'realpradex-creator',
      repo: localStorage.getItem(LS_REPO) || 'JanAushdhiDongra-',
      branch: localStorage.getItem(LS_BRANCH) || 'main',
      token: localStorage.getItem(LS_TOKEN) || '',
    },
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function alertMsg(msg, type = 'ok') {
    const box = document.getElementById('adminAlert');
    box.textContent = msg;
    box.className = `status-box status-box--${type === 'err' ? 'err' : 'ok'}`;
    box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function downloadFile(filename, content, mime = 'application/json') {
    const blob = new Blob([content], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function updateGhStatusUI() {
    document.getElementById('ghRepoLabel').textContent = `${state.gh.owner}/${state.gh.repo}`;
    const status = document.getElementById('ghConnStatus');
    if (state.gh.token) {
      status.textContent = '✅ कनेक्टेड (ऑटो-पब्लिश तैयार)';
      status.style.color = '#15803D';
    } else {
      status.textContent = 'ऑफ़लाइन / डाउनलोड मोड';
      status.style.color = '#B45309';
    }
    document.getElementById('ghOwner').value = state.gh.owner;
    document.getElementById('ghRepo').value = state.gh.repo;
    document.getElementById('ghBranch').value = state.gh.branch;
    document.getElementById('ghToken').value = state.gh.token;
  }

  function switchTab(tabName) {
    document.querySelectorAll('.admin-tabs .pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tabName);
    });
    document.querySelectorAll('.admin-panel').forEach((panel) => {
      panel.hidden = panel.id !== `tab-${tabName}`;
    });
  }

  function renderProductsTable() {
    document.getElementById('adminProdCount').textContent = state.products.length;
    const tbody = document.getElementById('adminProductsTbody');
    tbody.innerHTML = state.products
      .map(
        (p, idx) => `
        <tr>
          <td><strong>${esc(p.drugCode)}</strong></td>
          <td>
            <strong>${esc(p.name)}</strong><br />
            <span style="color:var(--ink-muted);font-size:0.78rem;">${esc(p.composition)} • ${esc(p.packSize)}</span>
          </td>
          <td>${esc(p.category)}</td>
          <td><strong>₹${Number(p.price).toFixed(2)}</strong> <span style="color:var(--ink-light);text-decoration:line-through;font-size:0.78rem;">₹${Number(p.mrp).toFixed(2)}</span></td>
          <td>
            <button type="button" class="pill ${p.inStock ? 'is-active' : ''}" data-toggle-stock="${idx}">
              ${p.inStock ? 'In Stock' : 'Out'}
            </button>
          </td>
          <td style="white-space:nowrap;">
            <button type="button" class="btn btn--secondary btn--sm" data-edit="${idx}">Edit</button>
            <button type="button" class="btn btn--secondary btn--sm" data-del="${idx}" style="color:#B91C1C;">Delete</button>
          </td>
        </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-toggle-stock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-toggle-stock'));
        state.products[i].inStock = !state.products[i].inStock;
        renderProductsTable();
        alertMsg('स्टॉक अपडेट हो गया! बदलाव लाइव करने के लिए "GitHub पर सेव और पब्लिश करें" दबाएँ या JSON डाउनलोड करें।');
      });
    });

    tbody.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-edit'));
        const p = state.products[i];
        document.getElementById('editIndex').value = String(i);
        document.getElementById('prodFormHeading').textContent = `प्रोडक्ट संपादित करें: ${p.drugCode}`;
        document.getElementById('saveProdBtn').textContent = 'अपडेट सेव करें';
        document.getElementById('pCode').value = p.drugCode || '';
        document.getElementById('pName').value = p.name || '';
        document.getElementById('pNameHi').value = p.nameHi || '';
        document.getElementById('pSalt').value = p.composition || '';
        document.getElementById('pCategory').value = p.category || 'Other';
        document.getElementById('pPack').value = p.packSize || '';
        document.getElementById('pSchedule').value = p.schedule || 'OTC';
        document.getElementById('pMrp').value = p.mrp ?? '';
        document.getElementById('pPrice').value = p.price ?? '';
        document.getElementById('pMfr').value = p.manufacturer || 'PMBI Generic';
        document.getElementById('pStorage').value = p.storage || '';
        document.getElementById('pDesc').value = p.description || '';
        document.getElementById('pRx').checked = Boolean(p.prescriptionRequired);
        document.getElementById('pStock').checked = Boolean(p.inStock);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    tbody.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-del'));
        const name = state.products[i].name;
        if (confirm(`क्या आप वाकई "${name}" को हटाना चाहते हैं?`)) {
          state.products.splice(i, 1);
          renderProductsTable();
          alertMsg(`"${name}" लिस्ट से हटाया गया। बदलाव लाइव करने के लिए Publish दबाएँ।`);
        }
      });
    });
  }

  function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('editIndex').value = '-1';
    document.getElementById('prodFormHeading').textContent = 'नया प्रोडक्ट / दवाई जोड़ें';
    document.getElementById('saveProdBtn').textContent = '+ लिस्ट में जोड़ें';
    document.getElementById('pMfr').value = 'PMBI Generic';
    document.getElementById('pStorage').value = 'Store below 30°C in a dry place';
    document.getElementById('pStock').checked = true;
    document.getElementById('pCode').value = `JA-${String(state.products.length + 1).padStart(3, '0')}`;
  }

  function populateConfigForm() {
    const cfg = state.config;
    if (!cfg) return;
    document.getElementById('cKendraCode').value = cfg.store.kendraCode || '';
    document.getElementById('cProprietor').value = cfg.compliance.proprietorName || '';
    document.getElementById('cPhone').value = cfg.contact.phone || '';
    document.getElementById('cWhatsapp').value = cfg.contact.whatsapp || '';
    document.getElementById('cEmail').value = cfg.contact.email || '';
    document.getElementById('cEmergency').value = cfg.contact.emergencyPhone || '';
    document.getElementById('cDl20').value = cfg.compliance.drugLicenseForm20 || '';
    document.getElementById('cDl21').value = cfg.compliance.drugLicenseForm21 || '';
    document.getElementById('cDlWholesale').value = cfg.compliance.drugLicenseWholesale || '';
    document.getElementById('cDlAuthority').value = cfg.compliance.issuingAuthority || '';
    document.getElementById('cDlIssue').value = cfg.compliance.drugLicenseIssueDate || '';
    document.getElementById('cDlValid').value = cfg.compliance.drugLicenseValidUpto || '';
    document.getElementById('cPharmName').value = cfg.compliance.pharmacistName || '';
    document.getElementById('cPharmQual').value = cfg.compliance.pharmacistQualification || '';
    document.getElementById('cPharmReg').value = cfg.compliance.pharmacistRegNo || '';
    document.getElementById('cPharmValid').value = cfg.compliance.pharmacistRegValidUpto || '';
    document.getElementById('cGstin').value = cfg.compliance.gstin || '';
    document.getElementById('cFssai').value = cfg.compliance.fssaiNo || '';
    document.getElementById('cUdyam').value = cfg.compliance.udyamNo || '';
    document.getElementById('cShopAct').value = cfg.compliance.shopActNo || '';
    document.getElementById('cDiOffice').value = cfg.compliance.diOfficeContact || '';
    document.getElementById('cColdChain').value = cfg.compliance.coldChainAvailable || '';
    document.getElementById('cAddressEn').value = cfg.contact.addressEn || '';
    document.getElementById('cAddressHi').value = cfg.contact.addressHi || '';
    document.getElementById('cTimingsEn').value = cfg.contact.timingsEn || '';
    document.getElementById('cTimingsHi').value = cfg.contact.timingsHi || '';
    document.getElementById('cMapsUrl').value = cfg.contact.mapsUrl || '';
    document.getElementById('cConfigured').checked = Boolean(cfg.isConfigured);

    const docToggles = document.getElementById('docToggles');
    docToggles.innerHTML = (cfg.documents || [])
      .map(
        (d, idx) => `
        <label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid var(--border);border-radius:8px;cursor:pointer;font-size:0.86rem;">
          <input type="checkbox" data-doc-idx="${idx}" ${d.available ? 'checked' : ''} />
          <span><strong>${esc(d.titleHi)}</strong><br /><code style="font-size:0.74rem;">${esc(d.fileUrl)}</code></span>
        </label>`
      )
      .join('');
  }

  function readConfigFromForm() {
    const cfg = structuredClone(state.config);
    cfg.lastUpdated = new Date().toISOString().slice(0, 10);
    cfg.isConfigured = document.getElementById('cConfigured').checked;
    cfg.store.kendraCode = document.getElementById('cKendraCode').value.trim();
    cfg.compliance.proprietorName = document.getElementById('cProprietor').value.trim();
    cfg.contact.phone = document.getElementById('cPhone').value.trim();
    cfg.contact.whatsapp = document.getElementById('cWhatsapp').value.trim().replace(/[^\d]/g, '');
    cfg.contact.email = document.getElementById('cEmail').value.trim();
    cfg.contact.emergencyPhone = document.getElementById('cEmergency').value.trim();
    cfg.compliance.drugLicenseForm20 = document.getElementById('cDl20').value.trim();
    cfg.compliance.drugLicenseForm21 = document.getElementById('cDl21').value.trim();
    cfg.compliance.drugLicenseWholesale = document.getElementById('cDlWholesale').value.trim();
    cfg.compliance.issuingAuthority = document.getElementById('cDlAuthority').value.trim();
    cfg.compliance.drugLicenseIssueDate = document.getElementById('cDlIssue').value.trim();
    cfg.compliance.drugLicenseValidUpto = document.getElementById('cDlValid').value.trim();
    cfg.compliance.pharmacistName = document.getElementById('cPharmName').value.trim();
    cfg.compliance.pharmacistQualification = document.getElementById('cPharmQual').value.trim();
    cfg.compliance.pharmacistRegNo = document.getElementById('cPharmReg').value.trim();
    cfg.compliance.pharmacistRegValidUpto = document.getElementById('cPharmValid').value.trim();
    cfg.compliance.gstin = document.getElementById('cGstin').value.trim();
    cfg.compliance.fssaiNo = document.getElementById('cFssai').value.trim();
    cfg.compliance.udyamNo = document.getElementById('cUdyam').value.trim();
    cfg.compliance.shopActNo = document.getElementById('cShopAct').value.trim();
    cfg.compliance.diOfficeContact = document.getElementById('cDiOffice').value.trim();
    cfg.compliance.coldChainAvailable = document.getElementById('cColdChain').value.trim();
    cfg.contact.addressEn = document.getElementById('cAddressEn').value.trim();
    cfg.contact.addressHi = document.getElementById('cAddressHi').value.trim();
    cfg.contact.timingsEn = document.getElementById('cTimingsEn').value.trim();
    cfg.contact.timingsHi = document.getElementById('cTimingsHi').value.trim();
    cfg.contact.mapsUrl = document.getElementById('cMapsUrl').value.trim();

    document.querySelectorAll('[data-doc-idx]').forEach((cb) => {
      const idx = Number(cb.getAttribute('data-doc-idx'));
      if (cfg.documents[idx]) cfg.documents[idx].available = cb.checked;
    });

    state.config = cfg;
    return cfg;
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let val = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (ch === '"' && inQuotes && next === '"') {
        val += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        row.push(val.trim());
        val = '';
      } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
        if (ch === '\r' && next === '\n') i++;
        row.push(val.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        val = '';
      } else {
        val += ch;
      }
    }
    row.push(val.trim());
    if (row.some((c) => c !== '')) rows.push(row);
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((r) => {
      const obj = {};
      headers.forEach((h, idx) => (obj[h] = r[idx] ?? ''));
      return obj;
    });
  }

  async function githubPutFile(path, contentStr, message) {
    const { owner, repo, branch, token } = state.gh;
    const apiBase = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    let sha = undefined;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      throw new Error(`GitHub read failed (${getRes.status}) for ${path}`);
    }

    const body = {
      message,
      content: utf8ToBase64(contentStr),
      branch,
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiBase, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });
    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(`GitHub save failed (${putRes.status}): ${errText}`);
    }
    return putRes.json();
  }

  async function publishToGitHub() {
    readConfigFromForm();
    if (!state.gh.token) {
      switchTab('sync');
      alertMsg('ऑटो-पब्लिश के लिए पहले GitHub टोकन जोड़ें, या डाउनलोड बटन से JSON फ़ाइलें डाउनलोड करके GitHub पर अपलोड करें।', 'err');
      return;
    }
    try {
      const btn = document.getElementById('publishAllBtn');
      btn.disabled = true;
      btn.textContent = 'सेव हो रहा है...';
      await githubPutFile(
        'data/config.json',
        JSON.stringify(state.config, null, 2) + '\n',
        'Update store config & DI compliance info via Admin Panel'
      );
      await githubPutFile(
        'data/products.json',
        JSON.stringify(state.products, null, 2) + '\n',
        'Update medicine product catalog via Admin Panel'
      );
      alertMsg('✅ सफलतापूर्वक GitHub पर सेव हो गया! GitHub Actions लगभग 30–45 सेकंड में आपकी लाइव वेबसाइट अपडेट कर देगा।');
    } catch (err) {
      console.error(err);
      alertMsg(`❌ पब्लिश नहीं हो पाया: ${err.message}`, 'err');
    } finally {
      const btn = document.getElementById('publishAllBtn');
      btn.disabled = false;
      btn.textContent = '🚀 GitHub पर सेव और पब्लिश करें';
    }
  }

  function wireEvents() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    document.getElementById('productForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const idx = Number(document.getElementById('editIndex').value);
      const code = document.getElementById('pCode').value.trim().toUpperCase();
      const item = {
        id: idx >= 0 ? state.products[idx].id : `pmbi-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
        drugCode: code,
        name: document.getElementById('pName').value.trim(),
        nameHi: document.getElementById('pNameHi').value.trim() || document.getElementById('pName').value.trim(),
        composition: document.getElementById('pSalt').value.trim(),
        category: document.getElementById('pCategory').value,
        packSize: document.getElementById('pPack').value.trim(),
        mrp: Number(document.getElementById('pMrp').value) || 0,
        price: Number(document.getElementById('pPrice').value) || 0,
        prescriptionRequired: document.getElementById('pRx').checked,
        schedule: document.getElementById('pSchedule').value,
        inStock: document.getElementById('pStock').checked,
        manufacturer: document.getElementById('pMfr').value.trim() || 'PMBI Generic',
        storage: document.getElementById('pStorage').value.trim() || 'Store below 30°C',
        description: document.getElementById('pDesc').value.trim(),
      };
      if (idx >= 0) {
        state.products[idx] = item;
        alertMsg(`✅ "${item.name}" अपडेट हो गया! वेबसाइट पर लाइव करने के लिए "GitHub पर सेव और पब्लिश करें" दबाएँ।`);
      } else {
        state.products.unshift(item);
        alertMsg(`✅ "${item.name}" लिस्ट में जुड़ गया! वेबसाइट पर लाइव करने के लिए "GitHub पर सेव और पब्लिश करें" दबाएँ।`);
      }
      renderProductsTable();
      resetProductForm();
    });

    document.getElementById('resetProdBtn').addEventListener('click', resetProductForm);

    document.getElementById('configForm').addEventListener('submit', (e) => {
      e.preventDefault();
      readConfigFromForm();
      alertMsg('✅ DI लाइसेंस व संपर्क जानकारी तैयार है! लाइव करने के लिए "GitHub पर सेव और पब्लिश करें" दबाएँ या config.json डाउनलोड करें।');
    });

    document.getElementById('dlProductsBtn').addEventListener('click', () => {
      downloadFile('products.json', JSON.stringify(state.products, null, 2) + '\n');
    });
    document.getElementById('dlProductsBtn2').addEventListener('click', () => {
      downloadFile('products.json', JSON.stringify(state.products, null, 2) + '\n');
    });
    document.getElementById('dlConfigBtn').addEventListener('click', () => {
      readConfigFromForm();
      downloadFile('config.json', JSON.stringify(state.config, null, 2) + '\n');
    });
    document.getElementById('dlConfigBtn2').addEventListener('click', () => {
      readConfigFromForm();
      downloadFile('config.json', JSON.stringify(state.config, null, 2) + '\n');
    });
    document.getElementById('dlCsvTemplateBtn').addEventListener('click', () => {
      const csv = 'drugCode,name,nameHi,composition,category,packSize,mrp,price,prescriptionRequired,schedule,inStock,manufacturer,storage,description\nJA-017,Ibuprofen 400mg,इबुप्रोफेन 400mg,Ibuprofen IP 400mg,Fever & Pain,10 Tablets / Strip,28.00,7.00,false,OTC,true,PMBI Generic,Store below 30C,Pain and inflammation relief\n';
      downloadFile('products-template.csv', csv, 'text/csv');
    });

    document.getElementById('csvFileInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const rows = parseCsv(text);
      let added = 0;
      let updated = 0;
      for (const r of rows) {
        if (!r.name) continue;
        const code = (r.drugCode || `JA-${state.products.length + added + 1}`).toUpperCase();
        const existingIdx = state.products.findIndex((p) => String(p.drugCode).toUpperCase() === code);
        const item = {
          id: existingIdx >= 0 ? state.products[existingIdx].id : `pmbi-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          drugCode: code,
          name: r.name,
          nameHi: r.nameHi || r.name,
          composition: r.composition || '',
          category: r.category || 'Other',
          packSize: r.packSize || '1 Unit',
          mrp: Number(String(r.mrp || 0).replace(/[^\d.]/g, '')) || 0,
          price: Number(String(r.price || 0).replace(/[^\d.]/g, '')) || 0,
          prescriptionRequired: String(r.prescriptionRequired).toLowerCase() === 'true' || String(r.prescriptionRequired).toLowerCase() === 'yes',
          schedule: r.schedule || 'OTC',
          inStock: String(r.inStock).toLowerCase() !== 'false' && String(r.inStock).toLowerCase() !== 'no',
          manufacturer: r.manufacturer || 'PMBI Generic',
          storage: r.storage || 'Store in a cool, dry place',
          description: r.description || '',
        };
        if (existingIdx >= 0) {
          state.products[existingIdx] = item;
          updated++;
        } else {
          state.products.push(item);
          added++;
        }
      }
      renderProductsTable();
      alertMsg(`✅ CSV इम्पोर्ट पूरा! जोड़े गए: ${added}, अपडेट किए गए: ${updated}। अब "GitHub पर सेव और पब्लिश करें" दबाएँ।`);
      e.target.value = '';
    });

    document.getElementById('ghForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      state.gh.owner = document.getElementById('ghOwner').value.trim();
      state.gh.repo = document.getElementById('ghRepo').value.trim();
      state.gh.branch = document.getElementById('ghBranch').value.trim() || 'main';
      state.gh.token = document.getElementById('ghToken').value.trim();
      localStorage.setItem(LS_OWNER, state.gh.owner);
      localStorage.setItem(LS_REPO, state.gh.repo);
      localStorage.setItem(LS_BRANCH, state.gh.branch);
      localStorage.setItem(LS_TOKEN, state.gh.token);
      updateGhStatusUI();
      if (!state.gh.token) return;
      try {
        const res = await fetch(`https://api.github.com/repos/${state.gh.owner}/${state.gh.repo}`, {
          headers: { Authorization: `Bearer ${state.gh.token}`, Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} — टोकन या रिपॉजिटरी नाम जांचें।`);
        alertMsg('✅ GitHub रिपॉजिटरी सफलतापूर्वक कनेक्ट हो गई! अब आप 1 क्लिक में वेबसाइट अपडेट कर सकते हैं।');
      } catch (err) {
        alertMsg(`❌ कनेक्शन विफल: ${err.message}`, 'err');
      }
    });

    document.getElementById('clearTokenBtn').addEventListener('click', () => {
      localStorage.removeItem(LS_TOKEN);
      state.gh.token = '';
      updateGhStatusUI();
      alertMsg('GitHub टोकन इस ब्राउज़र से हटा दिया गया।');
    });

    document.getElementById('publishAllBtn').addEventListener('click', publishToGitHub);
  }

  async function init() {
    wireEvents();
    updateGhStatusUI();
    try {
      const [cfgRes, prodRes] = await Promise.all([
        fetch('data/config.json', { cache: 'no-store' }),
        fetch('data/products.json', { cache: 'no-store' }),
      ]);
      state.config = await cfgRes.json();
      state.products = await prodRes.json();
      populateConfigForm();
      renderProductsTable();
      document.getElementById('pCode').value = `JA-${String(state.products.length + 1).padStart(3, '0')}`;
    } catch (err) {
      alertMsg('डेटा लोड करने में समस्या: कृपया सुनिश्चित करें कि साइट GitHub Pages या लोकल सर्वर से खुली है।', 'err');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
