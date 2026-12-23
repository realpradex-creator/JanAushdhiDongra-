/* ==========================================================================
   Jan Aushadhi Kendra Dongra Ahir — Strict Owner-Only Admin Panel
   Verifies GitHub login === 'realpradex-creator' AND push permission
   before revealing or enabling ANY admin control.
   ========================================================================== */

(() => {
  const OWNER = 'realpradex-creator';
  const REPO = 'JanAushdhiDongra-';
  const BRANCH = 'main';
  const LS_TOKEN = 'ja_owner_pat';

  const state = {
    token: localStorage.getItem(LS_TOKEN) || '',
    config: null,
    products: [],
    verified: false,
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showGateError(msg) {
    const el = document.getElementById('gateAlert');
    el.textContent = msg;
    el.hidden = false;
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

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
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

  async function verifyOwnerToken(token) {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    };

    const userRes = await fetch('https://api.github.com/user', { headers });
    if (!userRes.ok) {
      throw new Error('टोकन अमान्य या एक्सपायर हो गया है। कृपया अपना सही GitHub टोकन डालें।');
    }
    const user = await userRes.json();
    if (String(user.login || '').toLowerCase() !== OWNER.toLowerCase()) {
      throw new Error(`पहुँच अस्वीकृत: केवल मालिक "${OWNER}" ही इस पैनल को खोल सकते हैं।`);
    }

    const repoRes = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers });
    if (!repoRes.ok) {
      throw new Error('इस टोकन को रिपॉजिटरी की अनुमति नहीं मिली है।');
    }
    const repo = await repoRes.json();
    if (!repo.permissions || !repo.permissions.push) {
      throw new Error('इस टोकन में "Contents: Read and write" की अनुमति नहीं है।');
    }

    return user.login;
  }

  async function unlockWorkspace(login) {
    state.verified = true;
    document.getElementById('ownerGate').hidden = true;
    document.getElementById('adminWorkspace').hidden = false;
    document.getElementById('logoutBtn').hidden = false;
    document.getElementById('verifiedUserLogin').textContent = login;

    const [cfgRes, prodRes] = await Promise.all([
      fetch('data/config.json', { cache: 'no-store' }),
      fetch('data/products.json', { cache: 'no-store' }),
    ]);
    state.config = await cfgRes.json();
    state.products = await prodRes.json();
    populateConfigForm();
    renderProductsTable();
    resetProductForm();
  }

  function lockWorkspace() {
    localStorage.removeItem(LS_TOKEN);
    state.token = '';
    state.verified = false;
    document.getElementById('adminWorkspace').hidden = true;
    document.getElementById('logoutBtn').hidden = true;
    document.getElementById('ownerGate').hidden = false;
    document.getElementById('gateToken').value = '';
    document.getElementById('gateAlert').hidden = true;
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
        alertMsg('स्टॉक अपडेट हो गया! बदलाव लाइव करने के लिए ऊपर "सभी बदलाव लाइव पब्लिश करें" दबाएँ।');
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
        document.getElementById('pImage').value = p.image || 'assets/prod-tablets.svg';
        document.getElementById('pDesc').value = p.description || '';
        document.getElementById('pRx').checked = Boolean(p.prescriptionRequired);
        document.getElementById('pStock').checked = Boolean(p.inStock);
        document.getElementById('pFeatured').checked = Boolean(p.featured);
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
          alertMsg(`"${name}" हटाया गया। बदलाव लाइव करने के लिए ऊपर Publish दबाएँ।`);
        }
      });
    });
  }

  function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('editIndex').value = '-1';
    document.getElementById('prodFormHeading').textContent = 'नया प्रोडक्ट / दवाई जोड़ें';
    document.getElementById('saveProdBtn').textContent = '+ लिस्ट में जोड़ें';
    document.getElementById('pStock').checked = true;
    document.getElementById('pCode').value = `JA-${String(101 + state.products.length)}`;
  }

  function populateConfigForm() {
    const cfg = state.config;
    document.getElementById('cKendraCode').value = cfg.store.kendraCode || '';
    document.getElementById('cProprietor').value = cfg.compliance.proprietorName || '';
    document.getElementById('cPhone').value = cfg.contact.phone || '';
    document.getElementById('cWhatsapp').value = cfg.contact.whatsapp || '';
    document.getElementById('cEmail').value = cfg.contact.email || '';
    document.getElementById('cEmergency').value = cfg.contact.emergencyPhone || '';
    document.getElementById('cDl20').value = cfg.compliance.drugLicenseForm20 || '';
    document.getElementById('cDl21').value = cfg.compliance.drugLicenseForm21 || '';
    document.getElementById('cDlIssue').value = cfg.compliance.drugLicenseIssueDate || '';
    document.getElementById('cDlValid').value = cfg.compliance.drugLicenseValidUpto || '';
    document.getElementById('cDlAuthority').value = cfg.compliance.issuingAuthority || '';
    document.getElementById('cPharmName').value = cfg.compliance.pharmacistName || '';
    document.getElementById('cPharmQual').value = cfg.compliance.pharmacistQualification || '';
    document.getElementById('cPharmReg').value = cfg.compliance.pharmacistRegNo || '';
    document.getElementById('cPharmValid').value = cfg.compliance.pharmacistRegValidUpto || '';
    document.getElementById('cGstin').value = cfg.compliance.gstin || '';
    document.getElementById('cFssai').value = cfg.compliance.fssaiNo || '';
    document.getElementById('cUdyam').value = cfg.compliance.udyamNo || '';
    document.getElementById('cAddressEn').value = cfg.contact.addressEn || '';
    document.getElementById('cAddressHi').value = cfg.contact.addressHi || '';
    document.getElementById('cTimingsEn').value = cfg.contact.timingsEn || '';
    document.getElementById('cTimingsHi').value = cfg.contact.timingsHi || '';
    document.getElementById('cMapsUrl').value = cfg.contact.mapsUrl || '';

    document.getElementById('docToggles').innerHTML = (cfg.documents || [])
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
    cfg.isConfigured = true;
    cfg.store.kendraCode = document.getElementById('cKendraCode').value.trim();
    cfg.compliance.proprietorName = document.getElementById('cProprietor').value.trim();
    cfg.contact.phone = document.getElementById('cPhone').value.trim();
    cfg.contact.whatsapp = document.getElementById('cWhatsapp').value.trim().replace(/[^\d]/g, '');
    cfg.contact.email = document.getElementById('cEmail').value.trim();
    cfg.contact.emergencyPhone = document.getElementById('cEmergency').value.trim();
    cfg.compliance.drugLicenseForm20 = document.getElementById('cDl20').value.trim();
    cfg.compliance.drugLicenseForm21 = document.getElementById('cDl21').value.trim();
    cfg.compliance.drugLicenseIssueDate = document.getElementById('cDlIssue').value.trim();
    cfg.compliance.drugLicenseValidUpto = document.getElementById('cDlValid').value.trim();
    cfg.compliance.issuingAuthority = document.getElementById('cDlAuthority').value.trim();
    cfg.compliance.pharmacistName = document.getElementById('cPharmName').value.trim();
    cfg.compliance.pharmacistQualification = document.getElementById('cPharmQual').value.trim();
    cfg.compliance.pharmacistRegNo = document.getElementById('cPharmReg').value.trim();
    cfg.compliance.pharmacistRegValidUpto = document.getElementById('cPharmValid').value.trim();
    cfg.compliance.gstin = document.getElementById('cGstin').value.trim();
    cfg.compliance.fssaiNo = document.getElementById('cFssai').value.trim();
    cfg.compliance.udyamNo = document.getElementById('cUdyam').value.trim();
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

  async function githubPutBase64(path, base64Content, message) {
    const apiBase = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`;
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${state.token}`,
      'Content-Type': 'application/json',
    };
    let sha;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(BRANCH)}`, { headers });
    if (getRes.ok) {
      sha = (await getRes.json()).sha;
    } else if (getRes.status !== 404) {
      throw new Error(`Read failed (${getRes.status})`);
    }
    const body = { message, content: base64Content, branch: BRANCH };
    if (sha) body.sha = sha;
    const putRes = await fetch(apiBase, { method: 'PUT', headers, body: JSON.stringify(body) });
    if (!putRes.ok) throw new Error(`Save failed (${putRes.status})`);
    return putRes.json();
  }

  async function publishAll() {
    if (!state.verified) return;
    readConfigFromForm();
    const btn = document.getElementById('publishAllBtn');
    btn.disabled = true;
    btn.textContent = 'पब्लिश हो रहा है...';
    try {
      await githubPutBase64(
        'data/config.json',
        utf8ToBase64(JSON.stringify(state.config, null, 2) + '\n'),
        'Update store config via owner admin'
      );
      await githubPutBase64(
        'data/products.json',
        utf8ToBase64(JSON.stringify(state.products, null, 2) + '\n'),
        'Update product catalog via owner admin'
      );
      alertMsg('✅ सफलतापूर्वक GitHub पर सेव हो गया! लाइव वेबसाइट ~30 सेकंड में अपडेट हो जाएगी।');
    } catch (err) {
      alertMsg(`❌ पब्लिश नहीं हो पाया: ${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '🚀 सभी बदलाव लाइव पब्लिश करें';
    }
  }

  function wireEvents() {
    document.getElementById('ownerLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = document.getElementById('gateToken').value.trim();
      const btn = document.getElementById('gateSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'जाँच हो रही है...';
      try {
        const login = await verifyOwnerToken(token);
        state.token = token;
        localStorage.setItem(LS_TOKEN, token);
        await unlockWorkspace(login);
      } catch (err) {
        showGateError(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'सत्यापित करें और अनलॉक करें';
      }
    });

    document.getElementById('logoutBtn').addEventListener('click', lockWorkspace);

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    document.getElementById('productForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.verified) return;
      const idx = Number(document.getElementById('editIndex').value);
      const code = document.getElementById('pCode').value.trim().toUpperCase();
      let imagePath = document.getElementById('pImage').value;

      const fileInput = document.getElementById('pUploadImg');
      const file = fileInput.files?.[0];
      if (file) {
        try {
          const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
          const safeName = `prod-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}.${ext}`;
          const uploadPath = `assets/${safeName}`;
          const buffer = await file.arrayBuffer();
          await githubPutBase64(uploadPath, arrayBufferToBase64(buffer), `Upload product image ${safeName}`);
          imagePath = uploadPath;
        } catch (err) {
          alertMsg(`❌ फोटो अपलोड विफल: ${err.message}`, 'err');
          return;
        }
      }

      const item = {
        id: idx >= 0 ? state.products[idx].id : `pmbi-${Date.now().toString(36)}`,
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
        featured: document.getElementById('pFeatured').checked,
        image: imagePath,
        manufacturer: 'PMBI Generic',
        storage: 'Store below 30°C in a dry place',
        description: document.getElementById('pDesc').value.trim(),
      };
      if (idx >= 0) {
        state.products[idx] = item;
        alertMsg(`✅ "${item.name}" अपडेट हो गया! अब ऊपर Publish दबाएँ।`);
      } else {
        state.products.unshift(item);
        alertMsg(`✅ "${item.name}" जुड़ गया! अब ऊपर Publish दबाएँ।`);
      }
      renderProductsTable();
      resetProductForm();
    });

    document.getElementById('resetProdBtn').addEventListener('click', resetProductForm);

    document.getElementById('configForm').addEventListener('submit', (e) => {
      e.preventDefault();
      readConfigFromForm();
      alertMsg('✅ जानकारी तैयार है! लाइव करने के लिए ऊपर Publish दबाएँ।');
    });

    document.getElementById('publishAllBtn').addEventListener('click', publishAll);
    document.getElementById('dlProductsBtn').addEventListener('click', () => {
      downloadFile('products.json', JSON.stringify(state.products, null, 2) + '\n');
    });
    document.getElementById('dlConfigBtn').addEventListener('click', () => {
      readConfigFromForm();
      downloadFile('config.json', JSON.stringify(state.config, null, 2) + '\n');
    });
  }

  async function init() {
    wireEvents();
    if (state.token) {
      try {
        const login = await verifyOwnerToken(state.token);
        await unlockWorkspace(login);
      } catch {
        lockWorkspace();
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
