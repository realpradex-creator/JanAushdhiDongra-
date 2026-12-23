/* ==========================================================================
   Jan Aushadhi Kendra Dongra Ahir — Storefront App
   Clean, read-only public catalog (Admin editing is locked separately)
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
      navOnOrder: 'ऑर्डर सुविधा',
      navFeatured: 'लोकप्रिय उत्पाद',
      navProducts: 'सभी दवाइयाँ',
      navAbout: 'हमारे बारे में',
      navContact: 'संपर्क करें',
      navCallBtn: '📞 कॉल करें',
      ctaProducts: 'सभी दवाइयाँ देखें',
      ctaWhatsappOrder: '📲 WhatsApp ऑर्डर',
      ctaOnOrder: 'On-Order / Pre-Order',
      ctaFeatured: 'लोकप्रिय उत्पाद देखें',
      heroBadgeOrder: '🚚 On-Order • 1 दिन में उपलब्ध',
      heroBadgeReal: 'असली केंद्र • डोंगरा अहीर (PMBJK 23694)',
      posterZoomHint: '🔍 पूरा पोस्टर बड़ा देखें',
      onorderKicker: 'विशेष सेवा • डोंगरा अहीर',
      onorderTitle: 'सारी दवाइयाँ मिलती हैं On Order — आज ऑर्डर, कल उपलब्ध!',
      onorderDesc: 'यदि कोई दवाई तुरंत काउंटर पर उपलब्ध न हो तो चिंता न करें। WhatsApp पर पर्चा या नाम भेजें — अगले दिन शुद्ध एवं असली दवाई केंद्र पर तैयार मिलेगी।',
      oo1Title: 'आज Order, कल दवाई (100%)',
      oo1Desc: 'आज ऑर्डर देने पर अगले दिन 100% उपलब्धता की सुविधा।',
      oo2Title: 'जनरल / फार्मा दवाइयाँ भी',
      oo2Desc: 'सभी जरूरी जनरल व ब्रांडेड/फार्मा दवाइयाँ शुद्ध मानक के साथ Within 1 Day।',
      oo3Title: 'महीने की दवाई (Pre-Order)',
      oo3Desc: 'शुगर, बीपी, थायरॉयड व हृदय की नियमित मासिक दवाइयाँ Pre-Order पर उपलब्ध।',
      oo4Title: 'कम रेट • सरकारी मानक',
      oo4Desc: '100% शुद्ध दवा, सरकारी गुणवत्ता मानक — आपका विश्वास हमारी पहचान।',
      ooBtnWa: '📲 WhatsApp पर Order / Pre-Order करें',
      ooBtnCall: '📞 अभी कॉल करें',
      aboutDeskCaption: '🖥️ डिजिटल बिलिंग एवं फार्मासिस्ट परामर्श काउंटर — डोंगरा अहीर',
      labelKendraCode: 'केंद्र कोड',
      labelHours: 'दुकान का समय',
      labelCatalogCount: 'उपलब्ध उत्पाद',
      stripDlLabel: 'ड्रग लाइसेंस (20 / 21)',
      stripPharmLabel: 'पंजीकृत फार्मासिस्ट',
      stripPhoneLabel: 'कॉल / व्हाट्सएप',
      stripEmailLabel: 'ऑफिशियल Gmail',
      featuredKicker: 'सबसे अधिक बिकने वाले',
      featuredTitle: 'लोकप्रिय जनऔषधि उत्पाद (Wellness & Daily Care)',
      featuredDesc: 'च्यवनप्राश, व्हे प्रोटीन, पोषण कोकोआ, शिलाजीत, विटामिन C / D3 सिरप, फेरिफोस, बीटाडाइन व सैलिसाइलिक एसिड — हर उत्पाद किफ़ायती दाम पर।',
      catalogKicker: 'संपूर्ण दवाई सूची',
      catalogTitle: 'उपलब्ध जेनेरिक दवाइयाँ और उत्पाद',
      catalogDesc: 'दवाई के नाम, सॉल्ट (जैसे Vildagliptin, Metformin, Folic Acid) या कोड से तुरंत खोजें।',
      inStockOnlyLabel: 'केवल स्टॉक में उपलब्ध',
      searchPlaceholder: 'दवाई का नाम, सॉल्ट (जैसे Vildagliptin, Vitamin C) या कोड खोजें...',
      allCategory: 'सभी श्रेणियाँ',
      inStock: 'उपलब्ध',
      outOfStock: 'स्टॉक समाप्त',
      rxRequired: 'पर्चा आवश्यक (Rx)',
      otcLabel: 'OTC / सामान्य',
      saveLabel: 'बचत',
      inquireBtn: 'WhatsApp पर पूछें',
      detailsBtn: 'विवरण',
      aboutKicker: 'जनऔषधि के बारे में',
      aboutTitle: 'ब्रांडेड के बराबर गुणवत्ता, 50%–90% तक कम कीमत',
      aboutDesc: 'प्रधानमंत्री भारतीय जनऔषधि परियोजना (PMBJP) के अंतर्गत सभी दवाइयाँ प्रमाणित प्रयोगशालाओं में जांची हुई होती हैं और सीधे भरोसेमंद सप्लाई चेन से आती हैं।',
      feat1Title: 'प्रमाणित गुणवत्ता',
      feat1Desc: 'हर बैच गुणवत्ता जांच (Quality Tested) के बाद ही केंद्र पर उपलब्ध होता है।',
      feat2Title: 'बड़ी बचत',
      feat2Desc: 'शुगर, बीपी, गैस, बुखार व हृदय रोग की नियमित दवाइयों पर भारी बचत।',
      feat3Title: 'पंजीकृत फार्मासिस्ट',
      feat3Desc: 'Sarla Yadav (D.Pharm) की देखरेख में सही सलाह व वैध पर्चे पर वितरण।',
      feat4Title: 'पूर्णतः लाइसेंस प्राप्त',
      feat4Desc: 'FDA Haryana द्वारा पंजीकृत Form 20 एवं Form 21 रिटेल मेडिकल स्टोर।',
      btnViewLicenseSheet: 'लाइसेंस व DI विवरण पेज खोलें →',
      footerLicenseLink: 'लाइसेंस व DI रिकॉर्ड',
      contactKicker: 'संपर्क एवं पता',
      contactTitle: 'हमसे संपर्क करें या दवाई की उपलब्धता पूछें',
      contactDesc: 'किसी भी दवाई की जानकारी, स्टॉक या संपर्क के लिए नीचे दिए नंबर या Gmail पर तुरंत जुड़ें।',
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
      showingPrefix: 'कुल दिखाए गए उत्पाद:',
    },
    en: {
      navOnOrder: 'On-Order',
      navFeatured: 'Popular',
      navProducts: 'All Medicines',
      navAbout: 'About',
      navContact: 'Contact',
      navCallBtn: '📞 Call Us',
      ctaProducts: 'Browse All Medicines',
      ctaWhatsappOrder: '📲 Order on WhatsApp',
      ctaOnOrder: 'On-Order / Pre-Order',
      ctaFeatured: 'See Popular Products',
      heroBadgeOrder: '🚚 On-Order • Next-Day Ready',
      heroBadgeReal: 'Real Store • Dongra Ahir (PMBJK 23694)',
      posterZoomHint: '🔍 View Full Poster',
      onorderKicker: 'Special Service • Dongra Ahir',
      onorderTitle: 'All Medicines Available On Order — Order Today, Get Tomorrow!',
      onorderDesc: 'If any medicine isn’t on the shelf right now, send your prescription or medicine name on WhatsApp — we arrange genuine stock within 1 day.',
      oo1Title: 'Order Today, Get Tomorrow',
      oo1Desc: '100% next-day arrangement for medicines ordered today.',
      oo2Title: 'General & Pharma Too',
      oo2Desc: 'Genuine general and pharma medicines arranged Within 1 Day.',
      oo3Title: 'Monthly Pre-Order',
      oo3Desc: 'Convenient monthly Pre-Order for regular diabetes, BP, thyroid & cardiac medicines.',
      oo4Title: 'Low Cost • Govt. Standards',
      oo4Desc: 'Quality-tested medicines at affordable rates — your trust is our identity.',
      ooBtnWa: '📲 Order / Pre-Order on WhatsApp',
      ooBtnCall: '📞 Call Now',
      aboutDeskCaption: '🖥️ Digital Billing & Pharmacist Consultation Desk — Dongra Ahir',
      labelKendraCode: 'Kendra Code',
      labelHours: 'Store Timings',
      labelCatalogCount: 'Products Listed',
      stripDlLabel: 'Drug License (20 / 21)',
      stripPharmLabel: 'Registered Pharmacist',
      stripPhoneLabel: 'Call / WhatsApp',
      stripEmailLabel: 'Official Gmail',
      featuredKicker: 'Best Sellers',
      featuredTitle: 'Popular Jan Aushadhi Products & Wellness',
      featuredDesc: 'Chyawanprash, Whey Protein, Poshan Cocoa, Shilajit, Vitamin C / D3 Syrup, Feriphos, Betadine & Salicylic Acid at affordable prices.',
      catalogKicker: 'Complete Catalog',
      catalogTitle: 'Available Generic Medicines & Products',
      catalogDesc: 'Search instantly by medicine name, salt (e.g., Vildagliptin, Metformin, Folic Acid), or drug code.',
      inStockOnlyLabel: 'In Stock Only',
      searchPlaceholder: 'Search medicine name, salt (e.g. Vildagliptin, Vitamin C), or code...',
      allCategory: 'All Categories',
      inStock: 'In Stock',
      outOfStock: 'Out of Stock',
      rxRequired: 'Rx Required',
      otcLabel: 'OTC / General',
      saveLabel: 'Save',
      inquireBtn: 'Ask on WhatsApp',
      detailsBtn: 'Details',
      aboutKicker: 'About Janaushadhi',
      aboutTitle: 'Branded-Equivalent Quality, 50%–90% Lower Prices',
      aboutDesc: 'Under PMBJP, all generic medicines are quality-tested through certified laboratories and sourced directly through the official supply chain.',
      feat1Title: 'Quality Assured',
      feat1Desc: 'Every batch is tested for safety and efficacy before reaching our counter.',
      feat2Title: 'Real Savings',
      feat2Desc: 'Major monthly savings on diabetes, BP, cardiac, gastric, and daily care medicines.',
      feat3Title: 'Registered Pharmacist',
      feat3Desc: 'Dispensed responsibly under Sarla Yadav (D.Pharm) supervision.',
      feat4Title: 'Fully Licensed',
      feat4Desc: 'FDA Haryana registered Form 20 & Form 21 retail medical store.',
      btnViewLicenseSheet: 'Open License & DI Verification Page →',
      footerLicenseLink: 'License & DI Record',
      contactKicker: 'Contact & Location',
      contactTitle: 'Reach Us or Check Medicine Availability',
      contactDesc: 'Call, WhatsApp, or email our official Gmail ID for stock inquiries or contact.',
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
      showingPrefix: 'Showing products:',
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
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(t('copied'));
  }

  function calcSavingsPct(mrp, price) {
    const m = Number(mrp) || 0;
    const p = Number(price) || 0;
    if (m <= 0 || p <= 0 || p >= m) return 0;
    return Math.round(((m - p) / m) * 100);
  }

  function buildWhatsAppUrl(message) {
    const wa = cleanPhoneDigits(state.config?.contact?.whatsapp || state.config?.contact?.phone || '');
    return wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`;
  }

  function getProductImage(p) {
    return p.image || 'assets/prod-tablets.svg';
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.getElementById('langHiBtn').classList.toggle('is-active', state.lang === 'hi');
    document.getElementById('langEnBtn').classList.toggle('is-active', state.lang === 'en');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.placeholder = t('searchPlaceholder');

    renderStoreInfo();
    renderFeatured();
    renderContactSection();
    renderCategoryPills();
    renderProducts();
  }

  function renderStoreInfo() {
    const cfg = state.config;
    if (!cfg) return;
    const isHi = state.lang === 'hi';

    const storeTitle = isHi
      ? `${cfg.store.nameHi} — ${cfg.store.branchHi}`
      : `${cfg.store.nameEn} — ${cfg.store.branchEn}`;

    document.getElementById('headerTitle').textContent = isHi
      ? `जनऔषधि केंद्र ${cfg.store.branchHi}`
      : `Jan Aushadhi ${cfg.store.branchEn}`;
    document.getElementById('headerSubtitle').textContent = `${cfg.store.kendraCode} • Generic Medicines`;
    document.getElementById('heroKicker').textContent = isHi
      ? 'प्रधानमंत्री भारतीय जनऔषधि परियोजना'
      : 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana';
    document.getElementById('heroTitle').textContent = isHi
      ? `${cfg.store.branchHi} का विश्वसनीय जनऔषधि केंद्र — सस्ती व प्रमाणित दवाइयाँ`
      : `Trusted Jan Aushadhi Kendra in ${cfg.store.branchEn} — Quality Generic Medicines`;
    document.getElementById('heroLead').textContent = isHi
      ? 'जेनेरिक दवाइयाँ, च्यवनप्राश, व्हे प्रोटीन, पोषण कोकोआ, शिलाजीत, विटामिन C / D3 सिरप, बीटाडाइन व स्किन केयर उत्पाद — बाजार से 50% से 90% तक कम दाम पर।'
      : 'Quality generic medicines, Chyawanprash, Whey Protein, Poshan Cocoa, Shilajit, Vitamin C / D3 Syrup, Povidone-Iodine & skin care at 50%–90% lower prices.';

    document.getElementById('heroKendraCode').textContent = cfg.store.kendraCode;
    document.getElementById('heroHours').textContent = isHi ? cfg.contact.timingsHi : cfg.contact.timingsEn;
    document.getElementById('heroProductCount').textContent = `${state.products.length}+`;

    document.getElementById('stripDlValue').textContent = cfg.compliance.drugLicenseForm20;
    document.getElementById('stripPharmValue').textContent = cfg.compliance.pharmacistRegNo;
    const stripPhone = document.getElementById('stripPhoneValue');
    stripPhone.textContent = cfg.contact.phone;
    stripPhone.href = `tel:${cfg.contact.phone}`;
    const stripEmail = document.getElementById('stripEmailValue');
    stripEmail.textContent = cfg.contact.email;
    stripEmail.href = `mailto:${cfg.contact.email}`;

    const heroWa = document.getElementById('heroWhatsappBtn');
    if (heroWa) {
      heroWa.href = buildWhatsAppUrl(
        isHi
          ? 'नमस्ते! मुझे दवाई की जानकारी / ऑर्डर करना है।'
          : 'Hello! I would like to check availability / order medicines.'
      );
    }
    const ooWa = document.getElementById('onOrderWaBtn');
    if (ooWa) {
      ooWa.href = buildWhatsAppUrl(
        isHi
          ? 'नमस्ते! मैं On-Order / मासिक Pre-Order पर दवाई मंगवाना चाहता/चाहती हूँ।'
          : 'Hello! I would like to place an On-Order / Monthly Pre-Order for medicines.'
      );
    }
    const ooCall = document.getElementById('onOrderCallBtn');
    if (ooCall) ooCall.href = `tel:${cfg.contact.phone}`;

    document.getElementById('footerStoreName').textContent = storeTitle;
    document.getElementById('footerScheme').textContent = cfg.store.schemeName;
    document.getElementById('footerCopy').textContent = `© ${new Date().getFullYear()} ${cfg.store.nameEn}, ${cfg.store.branchEn} (${cfg.store.kendraCode}).`;
  }

  function renderFeatured() {
    const isHi = state.lang === 'hi';
    const featured = state.products.filter((p) => p.featured);
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;

    grid.innerHTML = featured
      .map((p) => {
        const savePct = calcSavingsPct(p.mrp, p.price);
        return `
          <article class="featured-card" data-open-id="${esc(p.id)}">
            <img class="featured-card__img" src="${esc(getProductImage(p))}" alt="${esc(p.name)}" loading="lazy" />
            <div class="featured-card__body">
              <h3 class="featured-card__title">${esc(isHi && p.nameHi ? p.nameHi : p.name)}</h3>
              <span style="font-size:0.78rem;color:var(--ink-muted);">${esc(p.packSize)}</span>
              <div class="featured-card__meta">
                <div>
                  <strong style="font-size:1.1rem;color:var(--primary);">₹${Number(p.price).toFixed(0)}</strong>
                  ${Number(p.mrp) > Number(p.price) ? `<span class="price-mrp">₹${Number(p.mrp).toFixed(0)}</span>` : ''}
                </div>
                ${savePct > 0 ? `<span class="badge badge--save">${savePct}% OFF</span>` : ''}
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const prod = state.products.find((x) => x.id === el.getAttribute('data-open-id'));
        if (prod) openModal(prod);
      });
    });
  }

  function renderContactSection() {
    const cfg = state.config;
    if (!cfg) return;
    const isHi = state.lang === 'hi';
    const ct = cfg.contact;

    const rows = [
      { label: isHi ? 'कॉल नंबर (Primary Phone)' : 'Primary Phone', value: ct.phone, copyVal: ct.phone },
      { label: 'WhatsApp Number', value: `+${cleanPhoneDigits(ct.whatsapp || ct.phone)}`, copyVal: ct.whatsapp || ct.phone },
      { label: 'Official Gmail ID', value: ct.email, copyVal: ct.email },
      { label: isHi ? 'खुलने का समय (Timings)' : 'Store Timings', value: `${isHi ? ct.timingsHi : ct.timingsEn} (${isHi ? ct.weeklyOffHi : ct.weeklyOffEn})`, copyVal: '' },
      { label: isHi ? 'पूरा पता (Address)' : 'Store Address', value: isHi ? ct.addressHi : ct.addressEn, copyVal: isHi ? ct.addressHi : ct.addressEn },
    ];

    const container = document.getElementById('contactRows');
    container.innerHTML = rows
      .map(
        (r) => `
          <div class="contact-row">
            <div>
              <span class="contact-row__label">${esc(r.label)}</span>
              <span class="contact-row__val">${esc(r.value)}</span>
            </div>
            ${r.copyVal ? `<button type="button" class="btn btn--secondary btn--sm copy-btn" data-copy="${esc(r.copyVal)}">${esc(t('copy'))}</button>` : ''}
          </div>`
      )
      .join('');

    container.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy')));
    });

    document.getElementById('callNowBtn').href = `tel:${ct.phone}`;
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
      if (state.selectedCategory !== 'All' && (p.category || 'Other') !== state.selectedCategory) return false;
      if (state.inStockOnly && !p.inStock) return false;
      if (!q) return true;
      return [p.name, p.nameHi, p.composition, p.drugCode, p.category, p.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }

  function buildComparisonHtml(p, isHi) {
    const mrp = Number(p.mrp) || 0;
    const price = Number(p.price) || 0;
    const saveRs = mrp > price ? Math.round(mrp - price) : 0;
    const savePct = calcSavingsPct(mrp, price);
    const isRetail = /^(RETAIL-|DERMA-|CARE-)/i.test(String(p.drugCode || ''));
    if (!mrp || mrp <= price) {
      if (!price) return '';
      return `
        <div class="compare-box">
          <div class="compare-row compare-row--kendra">
            <span>${isRetail ? (isHi ? 'पैकेट MRP (Store Price)' : 'Pack MRP (Store Price)') : (isHi ? 'जनऔषधि MRP' : 'Jan Aushadhi MRP')}</span>
            <strong>₹${price.toFixed(price % 1 === 0 ? 0 : 2)}</strong>
          </div>
          ${p.compareBrand ? `<span class="compare-brand">${esc(p.compareBrand)}</span>` : ''}
        </div>
      `;
    }
    const kendraLabel = isRetail
      ? (isHi ? 'हमारे केंद्र पर (Store Price)' : 'At Our Store')
      : (isHi ? 'जनऔषधि (Same Formula)' : 'Jan Aushadhi (Same)');
    const brandNote = p.compareBrand
      ? `<span class="compare-brand">${isRetail ? (isHi ? 'तुलना' : 'MRP Ref') : (isHi ? 'समान उत्पाद तुलना' : 'Equivalent')}: ${esc(p.compareBrand)}</span>`
      : '';
    return `
      <div class="compare-box">
        <div class="compare-row compare-row--outside">
          <span>${isRetail ? (isHi ? 'बाहर MRP' : 'Market MRP') : (isHi ? 'बाहर (Branded)' : 'Outside (Branded)')}</span>
          <strong>₹${mrp.toFixed(mrp % 1 === 0 ? 0 : 2)}</strong>
        </div>
        <div class="compare-row compare-row--kendra">
          <span>${kendraLabel}</span>
          <strong>₹${price.toFixed(price % 1 === 0 ? 0 : 2)}</strong>
        </div>
        ${brandNote}
        ${saveRs > 0 ? `<span class="compare-save">${isHi ? `बचत ₹${saveRs} (${savePct}% OFF)` : `Save ₹${saveRs} (${savePct}% OFF)`}</span>` : ''}
      </div>
    `;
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
        const title = isHi && p.nameHi ? p.nameHi : p.name;
        const rxBadge = p.prescriptionRequired
          ? `<span class="badge badge--rx">Rx • ${esc(p.schedule || 'H')}</span>`
          : `<span class="badge badge--otc">${esc(p.schedule || 'OTC')}</span>`;
        const waMsg = isHi
          ? `नमस्ते! क्या यह दवाई उपलब्ध है?\nनाम: ${p.name}\nकोड: ${p.drugCode || '-'}\nपैक: ${p.packSize}`
          : `Hello! Is this medicine available?\nName: ${p.name}\nCode: ${p.drugCode || '-'}\nPack: ${p.packSize}`;

        return `
          <article class="product-card">
            <div class="product-card__img-wrap" data-open-id="${esc(p.id)}">
              <img src="${esc(getProductImage(p))}" alt="${esc(p.name)}" loading="lazy" />
            </div>
            <div class="product-card__top">
              <span class="badge badge--code">${esc(p.drugCode || 'PMBI')}</span>
              ${rxBadge}
            </div>
            <h3 class="product-card__name" data-open-id="${esc(p.id)}">${esc(title)}</h3>
            <p class="product-card__salt">${esc(p.composition || p.name)}</p>
            <div class="product-card__pack">${esc(p.category)} • ${esc(p.packSize)}</div>
            ${buildComparisonHtml(p, isHi)}
            <div class="product-card__actions" style="margin-top:auto;">
              <a class="btn btn--whatsapp btn--sm" href="${esc(buildWhatsAppUrl(waMsg))}" target="_blank" rel="noopener">${esc(t('inquireBtn'))}</a>
              <button type="button" class="btn btn--secondary btn--sm" data-open-id="${esc(p.id)}">${esc(t('detailsBtn'))}</button>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const product = state.products.find((x) => x.id === el.getAttribute('data-open-id'));
        if (product) openModal(product);
      });
    });
  }

  function openModal(p) {
    const isHi = state.lang === 'hi';
    const savePct = calcSavingsPct(p.mrp, p.price);
    const waMsg = isHi
      ? `नमस्ते! मुझे यह दवाई / उत्पाद चाहिए:\n${p.name} (${p.drugCode})\nपैक: ${p.packSize}`
      : `Hello! I would like to inquire about:\n${p.name} (${p.drugCode})\nPack: ${p.packSize}`;

    document.getElementById('modalBody').innerHTML = `
      <div style="border-radius:12px;overflow:hidden;border:1px solid var(--border);margin-bottom:14px;aspect-ratio:4/3;background:var(--surface-tint);">
        <img src="${esc(getProductImage(p))}" alt="${esc(p.name)}" style="width:100%;height:100%;object-fit:contain;" />
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge badge--code">${esc(p.drugCode || 'PMBI')}</span>
        <span class="badge ${p.prescriptionRequired ? 'badge--rx' : 'badge--otc'}">${esc(p.prescriptionRequired ? t('rxRequired') : t('otcLabel'))}</span>
        ${savePct > 0 ? `<span class="badge badge--save">${esc(t('saveLabel'))} ${savePct}%</span>` : ''}
      </div>
      <h2 id="modalTitle" style="margin:0 0 4px;font-size:1.25rem;font-weight:800;">${esc(isHi && p.nameHi ? p.nameHi : p.name)}</h2>
      <p style="margin:0 0 10px;color:var(--ink-muted);font-size:0.88rem;">${esc(p.name)} — ${esc(p.composition)}</p>
      <p style="margin:0 0 12px;font-size:0.92rem;">${esc(p.description || '')}</p>
      ${buildComparisonHtml(p, isHi)}
      <div class="modal__meta-grid">
        <div class="modal__meta-box"><span>${isHi ? 'पैक साइज' : 'Pack Size'}</span><strong>${esc(p.packSize)}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'उपलब्धता' : 'Stock Status'}</span><strong>${esc(p.inStock ? t('inStock') : t('outOfStock'))}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'निर्माता' : 'Manufacturer'}</span><strong>${esc(p.manufacturer || 'PMBI Generic')}</strong></div>
        <div class="modal__meta-box"><span>${isHi ? 'स्टोरेज' : 'Storage'}</span><strong>${esc(p.storage || 'Cool dry place')}</strong></div>
      </div>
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
      state.lang = 'hi'; localStorage.setItem('ja_lang', 'hi'); applyTranslations();
    });
    document.getElementById('langEnBtn').addEventListener('click', () => {
      state.lang = 'en'; localStorage.setItem('ja_lang', 'en'); applyTranslations();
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
      state.searchQuery = e.target.value; renderProducts();
    });
    document.getElementById('inStockOnly').addEventListener('change', (e) => {
      state.inStockOnly = e.target.checked; renderProducts();
    });
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('productModal').addEventListener('click', (e) => {
      if (e.target.id === 'productModal') closeModal();
    });
    const posterLightbox = document.getElementById('posterLightbox');
    const openPosterLightbox = () => {
      if (!posterLightbox) return;
      posterLightbox.classList.add('is-open');
      posterLightbox.setAttribute('aria-hidden', 'false');
    };
    const closePosterLightbox = () => {
      if (!posterLightbox) return;
      posterLightbox.classList.remove('is-open');
      posterLightbox.setAttribute('aria-hidden', 'true');
    };
    const posterZoomBtn = document.getElementById('posterZoomBtn');
    if (posterZoomBtn) posterZoomBtn.addEventListener('click', openPosterLightbox);
    const posterLightboxClose = document.getElementById('posterLightboxClose');
    if (posterLightboxClose) posterLightboxClose.addEventListener('click', closePosterLightbox);
    if (posterLightbox) {
      posterLightbox.addEventListener('click', (e) => {
        if (e.target === posterLightbox) closePosterLightbox();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        closePosterLightbox();
      }
    });

    document.getElementById('inquiryForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('inqName').value.trim();
      const phone = document.getElementById('inqPhone').value.trim();
      const msg = document.getElementById('inqMsg').value.trim();
      window.open(
        buildWhatsAppUrl(`नमस्ते Jan Aushadhi Kendra Dongra Ahir!\nनाम: ${name}\nमोबाइल: ${phone}\nसंदेश / दवाई: ${msg}`),
        '_blank',
        'noopener'
      );
    });

    document.getElementById('inqEmailBtn').addEventListener('click', () => {
      const name = document.getElementById('inqName').value.trim();
      const phone = document.getElementById('inqPhone').value.trim();
      const msg = document.getElementById('inqMsg').value.trim();
      const email = state.config?.contact?.email || '';
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Medicine Inquiry — ${name || 'Customer'}`)}&body=${encodeURIComponent(`Name: ${name}\nPhone: ${phone}\n\nMessage:\n${msg}`)}`;
    });
  }

  async function init() {
    wireEvents();
    const [cfgRes, prodRes] = await Promise.all([
      fetch('data/config.json', { cache: 'no-store' }),
      fetch('data/products.json', { cache: 'no-store' }),
    ]);
    state.config = await cfgRes.json();
    state.products = await prodRes.json();
    applyTranslations();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
