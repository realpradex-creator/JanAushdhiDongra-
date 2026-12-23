/* ==========================================================================
   Dedicated DI & Drug License Compliance Page (compliance.html)
   ========================================================================== */
(() => {
  let lang = localStorage.getItem('ja_lang') || 'hi';
  let cfg = null;

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  function render() {
    if (!cfg) return;
    const isHi = lang === 'hi';
    document.documentElement.lang = lang;
    document.getElementById('langHiBtn').classList.toggle('is-active', isHi);
    document.getElementById('langEnBtn').classList.toggle('is-active', !isHi);

    const storeTitle = isHi
      ? `${cfg.store.nameHi} — ${cfg.store.branchHi}`
      : `${cfg.store.nameEn} — ${cfg.store.branchEn}`;

    document.getElementById('compHeaderTitle').textContent = isHi
      ? `जनऔषधि केंद्र ${cfg.store.branchHi}`
      : `Jan Aushadhi ${cfg.store.branchEn}`;
    document.getElementById('compKicker').textContent = isHi ? 'पारदर्शिता एवं निरीक्षण' : 'Transparency & Inspection';
    document.getElementById('compTitle').textContent = isHi
      ? 'ड्रग लाइसेंस और DI (Drug Inspector) विवरण'
      : 'Drug License & DI Compliance Register';
    document.getElementById('compDesc').textContent = isHi
      ? 'ड्रग इंस्पेक्टर (DI) एवं आधिकारिक सत्यापन हेतु केंद्र के सभी पंजीकरण नंबर, फार्मासिस्ट विवरण और लाइसेंस जानकारी एक ही प्रिंट-रेडी पेज पर।'
      : 'All registration numbers, pharmacist credentials, and license records organized cleanly on one print-ready official sheet for Drug Inspector verification.';
    document.getElementById('sheetStoreName').textContent = storeTitle;
    document.getElementById('sheetUpdated').textContent = `${isHi ? 'अंतिम अपडेट' : 'Last updated'}: ${cfg.lastUpdated || '—'}`;
    document.getElementById('sheetBadge').textContent = isHi ? 'ऑनलाइन रिकॉर्ड' : 'Online Record';
    document.getElementById('docsCardTitle').textContent = isHi ? 'अपलोड किए गए प्रमाण पत्र (PDF)' : 'Compliance Documents (PDF)';
    document.getElementById('policyTitle').textContent = isHi
      ? 'वैधानिक सूचना (Schedule H / H1 / X Policy)'
      : 'Statutory Notice (Schedule H / H1 / X Policy)';
    document.getElementById('policyText').textContent = isHi ? cfg.compliance.schedulePolicyHi : cfg.compliance.schedulePolicyEn;

    const c = cfg.compliance;
    const rows = [
      [isHi ? 'केंद्र का नाम (Kendra Name)' : 'Kendra Name', `${cfg.store.nameEn} — ${cfg.store.branchEn}`],
      [isHi ? 'PMBJK केंद्र कोड (Kendra Code)' : 'PMBJK Kendra Code', cfg.store.kendraCode],
      [isHi ? 'प्रोपराइटर / लाइसेंसधारी' : 'Proprietor / Licensee', c.proprietorName],
      [isHi ? 'रिटेल ड्रग लाइसेंस — Form 20' : 'Retail Drug License — Form 20', c.drugLicenseForm20],
      [isHi ? 'रिटेल ड्रग लाइसेंस — Form 21' : 'Retail Drug License — Form 21', c.drugLicenseForm21],
      [isHi ? 'होलसेल ड्रग लाइसेंस (यदि लागू)' : 'Wholesale Drug License', c.drugLicenseWholesale || 'N/A'],
      [isHi ? 'जारी दिनांक / वैधता (Validity)' : 'Issue Date / Valid Upto', `${c.drugLicenseIssueDate} → ${c.drugLicenseValidUpto}`],
      [isHi ? 'जारीकर्ता प्राधिकरण' : 'Licensing Authority', c.issuingAuthority],
      [isHi ? 'पंजीकृत फार्मासिस्ट' : 'Registered Pharmacist', `${c.pharmacistName} (${c.pharmacistQualification})`],
      [isHi ? 'फार्मासिस्ट रजिस्ट्रेशन नंबर' : 'Pharmacist Reg. No. & Validity', `${c.pharmacistRegNo} (Valid: ${c.pharmacistRegValidUpto})`],
      ['GSTIN', c.gstin],
      ['FSSAI (Optional)', c.fssaiNo],
      [isHi ? 'उद्यम / शॉप एक्ट' : 'Udyam / Shop Act', `${c.udyamNo}${c.shopActNo ? ' | ' + c.shopActNo : ''}`],
      [isHi ? 'कोल्ड चेन / फ्रिज सुविधा' : 'Cold Chain / Refrigerator', c.coldChainAvailable],
      [isHi ? 'पंजीकृत मोबाइल / इमरजेंसी नंबर' : 'Registered Phone / Emergency', cfg.contact.phone],
      ['Official Gmail ID', cfg.contact.email],
      [isHi ? 'पूरा पता (Address)' : 'Registered Store Address', isHi ? cfg.contact.addressHi : cfg.contact.addressEn],
    ];

    document.getElementById('complianceTableBody').innerHTML = rows
      .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v || '—')}</td></tr>`)
      .join('');

    document.getElementById('docList').innerHTML = (cfg.documents || [])
      .map((doc) => {
        const title = isHi ? doc.titleHi : doc.titleEn;
        const badge = doc.available && doc.fileUrl
          ? `<a class="btn btn--secondary btn--sm" href="${esc(doc.fileUrl)}" target="_blank" rel="noopener">${isHi ? 'देखें' : 'View'}</a>`
          : `<span class="badge badge--stock-out">${isHi ? 'अपलोड बाकी' : 'Pending'}</span>`;
        return `<li class="doc-item"><div><div class="doc-item__name">${esc(title)}</div><div class="doc-item__desc">${esc(doc.descriptionEn || '')}</div></div>${badge}</li>`;
      })
      .join('');

    document.getElementById('quickContactText').textContent = `${cfg.contact.phone} • ${cfg.contact.email}`;
    document.getElementById('compCallBtn').href = `tel:${cfg.contact.phone}`;
    document.getElementById('compEmailBtn').href = `mailto:${cfg.contact.email}`;
    document.getElementById('footerCopy').textContent = `© ${new Date().getFullYear()} ${cfg.store.nameEn}, ${cfg.store.branchEn} (${cfg.store.kendraCode})`;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('langHiBtn').addEventListener('click', () => { lang = 'hi'; localStorage.setItem('ja_lang', 'hi'); render(); });
    document.getElementById('langEnBtn').addEventListener('click', () => { lang = 'en'; localStorage.setItem('ja_lang', 'en'); render(); });
    document.getElementById('printComplianceBtn').addEventListener('click', () => window.print());
    document.getElementById('printComplianceBtn2').addEventListener('click', () => window.print());

    const res = await fetch('data/config.json', { cache: 'no-store' });
    cfg = await res.json();
    render();
  });
})();
