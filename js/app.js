/* ==========================================================================
   Jan Aushadhi Kendra Dongra — Storefront & DI Compliance Logic
   Loads data/config.json and data/products.json dynamically (Zero backend!)
   ========================================================================== */

(() => {
  const state = {
    lang: localStorage.getItem('ja_lang') || 'hi',
    config: null,
    products: [],
    selectedCategory: 'All',
    searchQuery: '',
    inStockOnly: false,
  };

  const I18N = {
    hi: {
      navProducts: 'दवाइयाँ',
      navCompliance: 'लाइसेंस व DI विवरण',
      navAbout: 'हमारे बारे में',
      navContact: 'संपर्क करें',
      navDiBtn: 'DI / लाइसेंस देखें',
      ctaProducts: 'दवाइयाँ और कीमत देखें',
      ctaCompliance: 'DI / लाइसेंस विवरण',
      labelKendraCode: 'केंद्र कोड (Kendra Code)',
      labelHours: 'दुकान का समय',
      labelCatalogCount: 'ऑनलाइन सूचीबद्ध दवाइयाँ',
      stripDlLabel: 'ड्रग लाइसेंस (20 / 21)',
      stripPharmLabel: 'पंजीकृत फार्मासिस्ट',
      stripPhoneLabel: 'कॉल / व्हाट्सएप',
      stripEmailLabel: 'ऑफिशियल Gmail',
      catalogKicker: 'दवाई सूची',
      catalogTitle: 'उपलब्ध जेनेरिक दवाइयाँ और उत्पाद',
      catalogDesc: 'दवाई के नाम, सॉल्ट (Composition) या ड्रग कोड से तुरंत खोजें। कीमतें व उपलब्धता नियमित रूप से अपडेट होती हैं।',
      btnAddProductAdmin: '+ नया प्रोडक्ट जोड़ें (Admin)',
      inStockOnlyLabel: 'केवल स्टॉक में उपलब्ध',
      searchPlaceholder: 'दवाई का नाम, सॉल्ट (जैसे Paracetamol) या कोड खोजें...',
      allCategory: 'सभी श्रेणियाँ',
      inStock: 'उपलब्ध',
      outOfStock: 'स्टॉक समाप्त',
      rxRequired: 'पर्चा आवश्यक (Schedule H)',
      otcLabel: 'OTC / सामान्य',
      saveLabel: 'बचत',
      inquireBtn: 'WhatsApp पर पूछें',
      detailsBtn: 'विवरण',
      diKicker: 'पारदर्शिता एवं निरीक्षण',
      diTitle: 'ड्रग लाइसेंस और DI (Drug Inspector) विवरण',
      diDesc: 'ड्रग इंस्पेक्टर (DI) एवं ग्राहकों के तत्काल ऑनलाइन सत्यापन हेतु केंद्र के सभी पंजीकरण नंबर और लाइसेंस जानकारी एक ही स्थान पर।',
      btnPrintSheet: '🖨️ प्रिंट / PDF सेव करें',
      badgeVerifiedRecord: 'ऑनलाइन रिकॉर्ड',
      docsCardTitle: 'अपलोड किए गए प्रमाण पत्र (Documents)',
      docView: 'देखें / खोलें',
      docPending: 'अपलोड बाकी',
      policyTitle: 'वैधानिक सूचना (Schedule H / H1 / X Policy)',
      aboutKicker: 'जनऔषधि के बारे में',
      aboutTitle: 'ब्रांडेड के बराबर गुणवत्ता, 50%–90% तक कम कीमत',
      aboutDesc: 'प्रधानमंत्री भारतीय जनऔषधि परियोजना (PMBJP) के अंतर्गत सभी दवाइयाँ प्रमाणित प्रयोगशालाओं में जांची हुई होती हैं और सीधे भरोसेमंद सप्लाई चेन से आती हैं।',
      feat1Title: 'प्रमाणित गुणवत्ता',
      feat1Desc: 'हर बैच गुणवत्ता जांच (Quality Tested) के बाद ही केंद्र पर उपलब्ध होता है।',
      feat2Title: 'बड़ी बचत',
      feat2Desc: 'शुगर, बीपी, गैस, बुखार व हृदय रोग की नियमित दवाइयों पर भारी बचत।',
      feat3Title: 'पंजीकृत फार्मासिस्ट',
      feat3Desc: 'फार्मासिस्ट की देखरेख में सही सलाह व वैध पर्चे के साथ सुरक्षित वितरण।',
      feat4Title: 'पूर्णतः पारदर्शी',
      feat4Desc: 'सभी लाइसेंस, GSTIN, कोल्ड-चेन स्थिति व संपर्क ऑनलाइन उपलब्ध।',
      contactKicker: 'संपर्क एवं पता',
      contactTitle: 'हमसे संपर्क करें या दवाई की उपलब्धता पूछें',
      contactDesc: 'किसी भी दवाई की जानकारी, स्टॉक या आधिकारिक संपर्क के लिए नीचे दिए नंबर या Gmail पर तुरंत जुड़ें।',
      btnCallNow: '📞 कॉल करें',
      btnWhatsapp: 'WhatsApp मैसेज',
      btnMaps: '📍 मैप लोकेशन',
      inquiryTitle: 'तुरंत दवाई / संपर्क अनुरोध भेजें',
      inquiryDesc: 'कोई भी चार्ज नहीं — आपका संदेश सीधे हमारे WhatsApp या Gmail पर खुल जाएगा।',
      lblYourName: 'आपका नाम',
      lblYourPhone: 'मोबाइल नंबर',
      lblYourMsg: 'दवाई का नाम / संदेश',
      btnSendWhatsapp: 'WhatsApp पर भेजें',
      btnSendEmail: 'Gmail पर भेजें',
      footerDisclaimer: 'सूचना: दवाइयों का सेवन चिकित्सक के परामर्श अनुसार ही करें।',
      copy: 'कॉपी करें',
      copied: 'कॉपी हो गया!',
      noResults: 'आपकी खोज से मेल खाने वाली कोई दवाई नहीं मिली। कृपया दूसरा नाम या सॉल्ट लिखकर खोजें।',
      setupBanner: '⚠️ अभी डेमो विवरण दिख रहे हैं। अपने असली लाइसेंस नंबर, फोन नंबर और Gmail भरने के लिए Admin Panel खोलें।',
      setupBannerLink: 'Admin Panel में अपडेट करें →',
      showingPrefix: 'कुल दिखाए गए उत्पाद:',
      lastUpdated: 'अंतिम अपडेट:',
    },
    en: {
      navProducts: 'Medicines',
      navCompliance: 'DI & Licenses',
      navAbout: 'About',
      navContact: 'Contact',
      navDiBtn: 'DI / License View',
      ctaProducts: 'Browse Medicines & Prices',
      ctaCompliance: 'DI / License Details',
      labelKendraCode: 'Kendra Code',
      labelHours: 'Store Timings',
      labelCatalogCount: 'Listed Products',
      stripDlLabel: 'Drug License (20 / 21)',
      stripPharmLabel: 'Registered Pharmacist',
      stripPhoneLabel: 'Call / WhatsApp',
      stripEmailLabel: 'Official Gmail',
      catalogKicker: 'Medicine Catalog',
      catalogTitle: 'Available Generic Medicines & Products',
      catalogDesc: 'Search instantly by medicine name, generic salt composition, or drug code. Prices and stock sync automatically.',
      btnAddProductAdmin: '+ Add Product (Admin)',
      inStockOnlyLabel: 'In Stock Only',
      searchPlaceholder: 'Search by medicine name, salt (e.g. Paracetamol), or code...',
      allCategory: 'All Categories',
      inStock: 'In Stock',
      outOfStock: 'Out of Stock',
      rxRequired: 'Rx Required (Sch. H)',
      otcLabel: 'OTC / General',
      saveLabel: 'Save',
      inquireBtn: 'Ask on WhatsApp',
      detailsBtn: 'Details',
      diKicker: 'Transparency & Inspection',
      diTitle: 'Drug License & DI Compliance Register',
      diDesc: 'All registration numbers, pharmacist details, GSTIN, and statutory records organized online for instant Drug Inspector (DI) verification.',
      btnPrintSheet: '🖨️ Print / Save PDF',
      badgeVerifiedRecord: 'Online Record',
      docsCardTitle: 'Compliance Documents',
      docView: 'View PDF',
      docPending: 'Pending Upload',
      policyTitle: 'Statutory Notice (Schedule H / H1 / X Policy)',
      aboutKicker: 'About Janaushadhi',
      aboutTitle: 'Branded-Equivalent Quality, 50%–90% Lower Prices',
      aboutDesc: 'Under PMBJP, all generic medicines are quality-tested through certified laboratories and sourced directly through the official supply chain.',
      feat1Title: 'Quality Assured',
      feat1Desc: 'Every batch is tested for safety and efficacy before reaching our counter.',
      feat2Title: 'Real Savings',
      feat2Desc: 'Major monthly savings on diabetes, BP, cardiac, gastric, and daily care medicines.',
      feat3Title: 'Registered Pharmacist',
      feat3Desc: 'Dispensed responsibly under qualified pharmacist supervision.',
      feat4Title: 'Fully Transparent',
      feat4Desc: 'All licenses, GSTIN, cold-chain status, and contacts accessible online.',
      contactKicker: 'Contact & Location',
      contactTitle: 'Reach Us or Check Medicine Availability',
      contactDesc: 'Call, WhatsApp, or email our official Gmail ID for stock inquiries or regulatory communication.',
      btnCallNow: '📞 Call Now',
      btnWhatsapp: 'WhatsApp Us',
      btnMaps: '📍 Google Maps',
      inquiryTitle: 'Quick Medicine / Contact Inquiry',
      inquiryDesc: 'Zero backend cost — sends directly via WhatsApp or your Gmail app.',
      lblYourName: 'Your Name',
      lblYourPhone: 'Mobile Number',
      lblYourMsg: 'Medicine Name / Message',
      btnSendWhatsapp: 'Send on WhatsApp',
      btnSendEmail: 'Send via Gmail',
      footerDisclaimer: 'Note: Always consume prescription medicines under qualified medical advice.',
      copy: 'Copy',
      copied: 'Copied!',
      noResults: 'No matching medicines found. Try searching by generic salt or drug code.',
      setupBanner: '⚠️ Demo placeholder details are currently shown. Open the Admin Panel to save your real license numbers, phone, and Gmail.',
      setupBannerLink: 'Update in Admin Panel →',
      showingPrefix: 'Showing products:',
      lastUpdated: 'Last updated:',
    },
  };

  const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanPhoneDigits(num) {
    return String(num || '').replace(/[^\d]/g, '');
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('is-visible'), 2400);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('copied'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(t('copied'));
    }
  }

  function calcSavingsPct(mrp, price) {
    const m = Number(mrp) || 0;
    const p = Number(price) || 0;
    if (m <= 0 || p <= 0 || p >= m) return 0;
    return Math.round(((m - p) / m) * 100);
  }

  function buildWhatsAppUrl(message) {
    const wa = cleanPhoneDigits(state.config?.contact?.whatsapp || state.config?.contact?.phone || '');
    const encoded = encodeURIComponent(message);
    return wa ? `https://wa.me/${wa}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.getElementById('langHiBtn').classList.toggle('is-active', state.lang === 'hi');
    document.getElementById('langEnBtn').classList.toggle('is-active', state.lang === 'en');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.placeholder = t('searchPlaceholder');

    document.getElementById('setupBannerText').textContent = t('setupBanner');
    document.getElementById('setupBannerLink').textContent = t('setupBannerLink');

    renderStoreInfo();
    renderComplianceTable();
    renderContactSection();
    renderCategoryPills();
    renderProducts();
  }

  function renderStoreInfo() {
    const cfg = state.config;
    if (!cfg) return;
    const isHi = state.lang === 'hi';

    const banner = document.getElementById('setupBanner');
    banner.hidden = Boolean(cfg.isConfigured);

    const storeTitle = isHi
      ? `${cfg.store.nameHi} — ${cfg.store.branchHi}`
      : `${cfg.store.nameEn} — ${cfg.store.branchEn}`;

    document.getElementById('headerTitle').textContent = isHi
      ? `जनऔषधि केंद्र ${cfg.store.branchHi}`
      : `Jan Aushadhi ${cfg.store.branchEn}`;
    document.getElementById('headerSubtitle').textContent = `PMBJK ${cfg.store.branchEn} • ${cfg.store.kendraCode}`;

    document.getElementById('heroKicker').textContent = isHi
      ? 'प्रधानमंत्री भारतीय जनऔषधि परियोजना'
      : 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana';
    document.getElementById('heroTitle').textContent = isHi
      ? `${cfg.store.branchHi} का विश्वसनीय जनऔषधि केंद्र — सस्ती व प्रमाणित दवाइयाँ`
      : `Trusted Jan Aushadhi Kendra in ${cfg.store.branchEn} — Quality Generic Medicines`;
    document.getElementById('heroLead').textContent = isHi
      ? 'गुणवत्तापूर्ण जेनेरिक दवाइयाँ बाजार से 50% से 90% तक कम दाम पर। सभी ड्रग लाइसेंस, फार्मासिस्ट रजिस्ट्रेशन, संपर्क नंबर व ईमेल ऑनलाइन पारदर्शी रूप से उपलब्ध हैं।'
      : 'Affordable quality generic medicines at 50%–90% lower prices. All Drug Licenses, Pharmacist Registration, contact numbers, and official Gmail are transparently available online.';

    document.getElementById('heroKendraCode').textContent = cfg.store.kendraCode || '—';
    document.getElementById('heroHours').textContent = isHi ? cfg.contact.timingsHi : cfg.contact.timingsEn;
    document.getElementById('heroProductCount').textContent = `${state.products.length}+`;

    document.getElementById('stripDlValue').textContent = cfg.compliance.drugLicenseForm20 || '—';
    document.getElementById('stripPharmValue').textContent = cfg.compliance.pharmacistRegNo || '—';

    const stripPhone = document.getElementById('stripPhoneValue');
    stripPhone.textContent = cfg.contact.phone || '—';
    stripPhone.href = `tel:${cfg.contact.phone || ''}`;

    const stripEmail = document.getElementById('stripEmailValue');
    stripEmail.textContent = cfg.contact.email || '—';
    stripEmail.href = `mailto:${cfg.contact.email || ''}`;

    document.getElementById('sheetStoreName').textContent = storeTitle;
    document.getElementById('sheetUpdated').textContent = `${t('lastUpdated')} ${cfg.lastUpdated || '—'}`;
    document.getElementById('policyText').textContent = isHi ? cfg.compliance.schedulePolicyHi : cfg.compliance.schedulePolicyEn;

    document.getElementById('footerStoreName').textContent = storeTitle;
    document.getElementById('footerScheme').textContent = cfg.store.schemeName;
    document.getElementById('footerCopy').textContent = `© ${new Date().getFullYear()} ${cfg.store.nameEn} (${cfg.store.branchEn}). Free lifetime hosting via GitHub Pages.`;
  }

  function renderComplianceTable() {
    const cfg = state.config;
    if (!cfg) return;
    const isHi = state.lang === 'hi';
    const c = cfg.compliance;

    const rows = [
      [isHi ? 'केंद्र का नाम (Kendra Name)' : 'Kendra Name', `${cfg.store.nameEn} — ${cfg.store.branchEn}`],
      [isHi ? 'PMBJK केंद्र कोड (Kendra Code)' : 'PMBJK Kendra Code', cfg.store.kendraCode],
      [isHi ? 'प्रोपराइटर / लाइसेंसधारी (Proprietor)' : 'Proprietor / Licensee', c.proprietorName],
      [isHi ? 'रिटेल ड्रग लाइसेंस — फॉर्म 20' : 'Retail Drug License — Form 20 (Non-Schedule)', c.drugLicenseForm20],
      [isHi ? 'रिटेल ड्रग लाइसेंस — फॉर्म 21' : 'Retail Drug License — Form 21 (Schedule)', c.drugLicenseForm21],
      [isHi ? 'होलसेल ड्रग लाइसेंस (यदि लागू हो)' : 'Wholesale Drug License (Optional)', c.drugLicenseWholesale || 'N/A'],
      [isHi ? 'लाइसेंस जारी दिनांक / वैधता (Validity)' : 'Issue Date / Valid Upto', `${c.drugLicenseIssueDate} → ${c.drugLicenseValidUpto}`],
      [isHi ? 'जारीकर्ता प्राधिकरण (Licensing Authority)' : 'Licensing Authority', c.issuingAuthority],
      [isHi ? 'पंजीकृत फार्मासिस्ट (Registered Pharmacist)' : 'Registered Pharmacist Name', `${c.pharmacistName} (${c.pharmacistQualification})`],
      [isHi ? 'फार्मासिस्ट रजिस्ट्रेशन नंबर' : 'Pharmacist Reg. No. & Validity', `${c.pharmacistRegNo} (Valid: ${c.pharmacistRegValidUpto})`],
      [isHi ? 'GSTIN नंबर' : 'GSTIN Number', c.gstin],
      [isHi ? 'FSSAI लाइसेंस (सप्लीमेंट हेतु)' : 'FSSAI License No. (Optional)', c.fssaiNo],
      [isHi ? 'उद्यम / शॉप एक्ट रजिस्ट्रेशन' : 'Udyam / Shop Act Reg. No.', `${c.udyamNo}${c.shopActNo ? ' | ' + c.shopActNo : ''}`],
      [isHi ? 'कोल्ड चेन / फ्रिज सुविधा' : 'Cold Chain / Refrigerator Storage', c.coldChainAvailable],
      [isHi ? 'एरिया DI कार्यालय संपर्क (वैकल्पिक)' : 'Area Drug Inspector Office (Optional)', c.diOfficeContact],
      [isHi ? 'पंजीकृत मोबाइल / इमरजेंसी नंबर' : 'Registered Contact / Emergency Phone', `${cfg.contact.phone}${cfg.contact.emergencyPhone && cfg.contact.emergencyPhone !== cfg.contact.phone ? ' | Emergency: ' + cfg.contact.emergencyPhone : ''}`],
      [isHi ? 'ऑफिशियल ईमेल (Gmail ID)' : 'Official Email (Gmail ID)', cfg.contact.email],
      [isHi ? 'केंद्र का पूरा पता (Store Address)' : 'Registered Store Address', isHi ? cfg.contact.addressHi : cfg.contact.addressEn],
    ];

    const tbody = document.getElementById('complianceTableBody');
    tbody.innerHTML = rows
      .map(
        ([label, value]) =>
          `<tr><th>${esc(label)}</th><td>${esc(value || '—')}</td></tr>`
      )
      .join('');

    const docList = document.getElementById('docList');
    const docs = Array.isArray(cfg.documents) ? cfg.documents : [];
    docList.innerHTML = docs
      .map((doc) => {
        const title = isHi ? doc.titleHi : doc.titleEn;
        const actionHtml = doc.available && doc.fileUrl
          ? `<a class="btn btn--secondary btn--sm" href="${esc(doc.fileUrl)}" target="_blank" rel="noopener">${esc(t('docView'))}</a>`
          : `<span class="badge badge--stock-out">${esc(t('docPending'))}</span>`;
        return `
          <li class="doc-item">
            <div>
              <div class="doc-item__name">${esc(title)}</div>
              <div class="doc-item__desc">${esc(doc.descriptionEn || '')}</div>
            </div>
            ${actionHtml}
          </li>`;
      })
      .join('');
  }

  function renderContactSection() {
    const cfg = state.config;
    if (!cfg) return;
    const isHi = state.lang === 'hi';
    const ct = cfg.contact;

    const rows = [
      { label: isHi ? 'कॉल नंबर (Primary Phone)' : 'Primary Phone', value: ct.phone, copyVal: ct.phone },
      ...(ct.altPhone ? [{ label: isHi ? 'अन्य संपर्क नंबर' : 'Alternate Phone', value: ct.altPhone, copyVal: ct.altPhone }] : []),
      {
        label: 'WhatsApp Number',
        value: ct.whatsapp
          ? /[a-zA-Z]/.test(ct.whatsapp)
            ? ct.whatsapp
            : `+${cleanPhoneDigits(ct.whatsapp)}`
          : ct.phone,
        copyVal: ct.whatsapp || ct.phone,
      },
      { label: 'Official Gmail ID', value: ct.email, copyVal: ct.email },
      { label: isHi ? 'खुलने का समय (Store Timings)' : 'Store Timings', value: `${isHi ? ct.timingsHi : ct.timingsEn} (${isHi ? ct.weeklyOffHi : ct.weeklyOffEn})`, copyVal: '' },
      { label: isHi ? 'पूरा पता (Address)' : 'Store Address', value: isHi ? ct.addressHi : ct.addressEn, copyVal: isHi ? ct.addressHi : ct.addressEn },
    ];

    const container = document.getElementById('contactRows');
    container.innerHTML = rows
      .map(
        (r) => `
          <div class="contact-row">
            <div>
              <span class="contact-row__label">${esc(r.label)}</span>
              <span class="contact-row__val">${esc(r.value || '—')}</span>
            </div>
            ${
              r.copyVal
                ? `<button type="button" class="btn btn--secondary btn--sm copy-btn" data-copy="${esc(r.copyVal)}">${esc(t('copy'))}</button>`
                : ''
            }
          </div>`
      )
      .join('');

    container.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy')));
    });

    document.getElementById('callNowBtn').href = `tel:${ct.phone || ''}`;
    document.getElementById('whatsappMainBtn').href = buildWhatsAppUrl(
      isHi
        ? `नमस्ते! मुझे ${cfg.store.nameHi} (${cfg.store.branchHi}) से दवाई के बारे में जानकारी चाहिए।`
        : `Hello! I would like to inquire about medicines at ${cfg.store.nameEn} (${cfg.store.branchEn}).`
    );
    document.getElementById('mapsBtn').href = ct.mapsUrl || '#';
  }

  function renderCategoryPills() {
    const categories = ['All', ...new Set(state.products.map((p) => p.category || 'Other'))];
    const container = document.getElementById('categoryPills');
    container.innerHTML = categories
      .map((cat) => {
        const label = cat === 'All' ? t('allCategory') : cat;
        const active = state.selectedCategory === cat ? 'is-active' : '';
        return `<button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" class="pill ${active}" data-cat="${esc(cat)}">${esc(label)}</button>`;
      })
      .join('');

    container.querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.getAttribute('data-cat');
        renderCategoryPills();
        renderProducts();
      });
    });
  }

  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.products.filter((p) => {
      if (state.selectedCategory !== 'All' && (p.category || 'Other') !== state.selectedCategory) {
        return false;
      }
      if (state.inStockOnly && !p.inStock) return false;
      if (!q) return true;
      const haystack = [p.name, p.nameHi, p.composition, p.drugCode, p.category, p.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderProducts() {
    const list = getFilteredProducts();
    const isHi = state.lang === 'hi';
    document.getElementById('catalogStatus').textContent = `${t('showingPrefix')} ${list.length} / ${state.products.length}`;

    const grid = document.getElementById('productGrid');
    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state">${esc(t('noResults'))}</div>`;
      return;
    }

    grid.innerHTML = list
      .map((p) => {
        const savePct = calcSavingsPct(p.mrp, p.price);
        const title = isHi && p.nameHi ? p.nameHi : p.name;
        const rxBadge = p.prescriptionRequired
          ? `<span class="badge badge--rx">Rx • ${esc(p.schedule || 'H')}</span>`
          : `<span class="badge badge--otc">${esc(p.schedule || 'OTC')}</span>`;
        const stockBadge = p.inStock
          ? ''
          : `<span class="badge badge--stock-out">${esc(t('outOfStock'))}</span>`;
        const waMsg = isHi
          ? `नमस्ते! क्या यह दवाई उपलब्ध है?\nनाम: ${p.name}\nकोड: ${p.drugCode || '-'}\nपैक: ${p.packSize}`
          : `Hello! Is this medicine available?\nName: ${p.name}\nCode: ${p.drugCode || '-'}\nPack: ${p.packSize}`;

        return `
          <article class="product-card">
            <div class="product-card__top">
              <span class="badge badge--code">${esc(p.drugCode || 'PMBI')}</span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
                ${rxBadge}
                ${stockBadge}
              </div>
            </div>
            <h3 class="product-card__name" data-open-id="${esc(p.id)}">${esc(title)}</h3>
            <p class="product-card__salt">${esc(p.composition || p.name)}</p>
            <div class="product-card__pack">${esc(p.category)} • ${esc(p.packSize)}</div>
            <div class="product-card__pricing">
              <div>
                <span class="price-now">₹${Number(p.price || 0).toFixed(2)}</span>
                ${Number(p.mrp) > Number(p.price) ? `<span class="price-mrp">₹${Number(p.mrp).toFixed(2)}</span>` : ''}
              </div>
              ${savePct > 0 ? `<span class="badge badge--save">${esc(t('saveLabel'))} ${savePct}%</span>` : ''}
            </div>
            <div class="product-card__actions">
              <a class="btn btn--whatsapp btn--sm" href="${esc(buildWhatsAppUrl(waMsg))}" target="_blank" rel="noopener">${esc(t('inquireBtn'))}</a>
              <button type="button" class="btn btn--secondary btn--sm" data-open-id="${esc(p.id)}">${esc(t('detailsBtn'))}</button>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-open-id');
        const product = state.products.find((x) => x.id === id);
        if (product) openModal(product);
      });
    });
  }

  function openModal(p) {
    const isHi = state.lang === 'hi';
    const savePct = calcSavingsPct(p.mrp, p.price);
    const waMsg = isHi
      ? `नमस्ते! मुझे यह दवाई चाहिए / जानकारी चाहिए:\n${p.name} (${p.drugCode})\nपैक: ${p.packSize}`
      : `Hello! I would like to inquire about:\n${p.name} (${p.drugCode})\nPack: ${p.packSize}`;

    const body = document.getElementById('modalBody');
    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge badge--code">${esc(p.drugCode || 'PMBI')}</span>
        <span class="badge ${p.prescriptionRequired ? 'badge--rx' : 'badge--otc'}">${esc(p.prescriptionRequired ? t('rxRequired') : t('otcLabel'))}</span>
        ${savePct > 0 ? `<span class="badge badge--save">${esc(t('saveLabel'))} ${savePct}%</span>` : ''}
      </div>
      <h2 id="modalTitle" style="margin:0 0 4px;font-size:1.3rem;font-weight:800;">${esc(isHi && p.nameHi ? p.nameHi : p.name)}</h2>
      <p style="margin:0 0 12px;color:var(--ink-muted);font-size:0.9rem;">${esc(p.name)} — ${esc(p.composition)}</p>
      <p style="margin:0 0 14px;font-size:0.94rem;">${esc(p.description || '')}</p>
      <div class="modal__meta-grid">
        <div class="modal__meta-box"><span>${isHi ? 'जनऔषधि कीमत' : 'Janaushadhi Price'}</span><strong>₹${Number(p.price).toFixed(2)}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'अनुमानित बाज़ार MRP' : 'Market MRP'}</span><strong>₹${Number(p.mrp).toFixed(2)}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'पैक साइज' : 'Pack Size'}</span><strong>${esc(p.packSize)}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'स्टॉक स्थिति' : 'Stock Status'}</span><strong>${esc(p.inStock ? t('inStock') : t('outOfStock'))}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'निर्माता / सप्लायर' : 'Manufacturer'}</span><strong>${esc(p.manufacturer || 'PMBI Generic')}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'स्टोरेज निर्देश' : 'Storage'}</span><strong>${esc(p.storage || 'Cool dry place')}</strong></div>
      </div>
      ${
        p.prescriptionRequired
          ? `<div class="policy-note" style="margin-bottom:14px;"><strong>Schedule ${esc(p.schedule || 'H')} Medicine</strong>${esc(isHi ? state.config.compliance.schedulePolicyHi : state.config.compliance.schedulePolicyEn)}</div>`
          : ''
      }
      <a href="${esc(buildWhatsAppUrl(waMsg))}" target="_blank" rel="noopener" class="btn btn--whatsapp btn--block">${esc(t('inquireBtn'))}</a>
    `;
    const modal = document.getElementById('productModal');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    const modal = document.getElementById('productModal');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function wireEvents() {
    document.getElementById('langHiBtn').addEventListener('click', () => {
      state.lang = 'hi';
      localStorage.setItem('ja_lang', 'hi');
      applyTranslations();
    });
    document.getElementById('langEnBtn').addEventListener('click', () => {
      state.lang = 'en';
      localStorage.setItem('ja_lang', 'en');
      applyTranslations();
    });

    const menuBtn = document.getElementById('mobileMenuBtn');
    const nav = document.getElementById('mainNav');
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.getElementById('searchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderProducts();
    });
    document.getElementById('inStockOnly').addEventListener('change', (e) => {
      state.inStockOnly = e.target.checked;
      renderProducts();
    });

    document.getElementById('printComplianceBtn').addEventListener('click', () => {
      window.print();
    });

    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('productModal').addEventListener('click', (e) => {
      if (e.target.id === 'productModal') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    const form = document.getElementById('inquiryForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('inqName').value.trim();
      const phone = document.getElementById('inqPhone').value.trim();
      const msg = document.getElementById('inqMsg').value.trim();
      const fullMsg = `नमस्ते Jan Aushadhi Kendra Dongra!\nनाम: ${name}\nमोबाइल: ${phone}\nसंदेश / दवाई: ${msg}`;
      window.open(buildWhatsAppUrl(fullMsg), '_blank', 'noopener');
    });

    document.getElementById('inqEmailBtn').addEventListener('click', () => {
      const name = document.getElementById('inqName').value.trim();
      const phone = document.getElementById('inqPhone').value.trim();
      const msg = document.getElementById('inqMsg').value.trim();
      const email = state.config?.contact?.email || '';
      const subject = encodeURIComponent(`Medicine / Contact Inquiry — ${name || 'Customer'}`);
      const body = encodeURIComponent(`Name: ${name}\nPhone: ${phone}\n\nMessage:\n${msg}`);
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    });
  }

  async function init() {
    wireEvents();
    try {
      const [cfgRes, prodRes] = await Promise.all([
        fetch('data/config.json', { cache: 'no-store' }),
        fetch('data/products.json', { cache: 'no-store' }),
      ]);
      if (!cfgRes.ok || !prodRes.ok) throw new Error('Failed to load site data');
      state.config = await cfgRes.json();
      state.products = await prodRes.json();
      applyTranslations();
    } catch (err) {
      console.error(err);
      document.getElementById('catalogStatus').textContent =
        'Unable to load data files. Make sure the site is served via HTTP/GitHub Pages.';
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
