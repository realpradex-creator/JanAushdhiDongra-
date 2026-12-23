# प्रधानमंत्री भारतीय जनऔषधि केंद्र — डोंगरा (Jan Aushadhi Kendra Dongra)

**100% फ्री लाइफटाइम वेबसाइट** (GitHub Pages द्वारा होस्टेड — कोई सर्वर या डोमेन रिन्यूअल चार्ज नहीं!)

## मुख्य विशेषताएँ (Features)
- **DI (Drug Inspector) & License Compliance Register**: फॉर्म 20/21 ड्रग लाइसेंस नंबर, वैधता, पंजीकृत फार्मासिस्ट नंबर, प्रोपराइटर, GSTIN, FSSAI, उद्यम, कोल्ड-चेन स्थिति, और प्रिंट/PDF करने योग्य शीट।
- **सभी संपर्क ऑनलाइन**: कॉल नंबर, WhatsApp बटन, Gmail ID (कॉपी बटन सहित), पता, समय और Google Maps लिंक।
- **द्विभाषी (हिंदी / English Toggle)**: ग्राहकों और ड्रग इंस्पेक्टर दोनों के लिए आसान।
- **सर्च व फ़िल्टर कैटलॉग**: दवाई के नाम, सॉल्ट (Composition), या कोड से तुरंत खोजें।
- **ऑटोमेटेड प्रोडक्ट अपडेट (3 आसान तरीके!)**

## मुफ़्त लाइव वेबसाइट चालू करने का तरीका (1 बार का सेटअप)
1. GitHub पर इस रिपॉजिटरी के **Settings → General → Danger Zone → Change visibility → Public** करें *(व्यक्तिगत अकाउंट पर GitHub Pages केवल Public repo पर लाइफटाइम मुफ़्त होता है)*।
2. **Settings → Pages → Build and deployment → Source** में **GitHub Actions** चुनें।
3. **Settings → Actions → General → Workflow permissions** में **Read and write permissions** ऑन करें (ताकि CSV और Issue ऑटोमेशन काम करे)।
4. बस! 1 मिनट में आपकी लाइव वेबसाइट यहाँ खुलेगी:
   `https://realpradex-creator.github.io/JanAushdhiDongra-/`

## असली जानकारी और नए प्रोडक्ट जोड़ने के 3 आसान तरीके
1. **Owner Admin Panel (`admin.html`)**: वेबसाइट के नीचे `Owner Admin / उत्पाद जोड़ें` लिंक पर जाएँ। वहाँ से सभी DI लाइसेंस, फोन, Gmail और नए प्रोडक्ट जोड़कर सीधे GitHub पर 1 क्लिक में पब्लिश करें (Fine-Grained PAT के साथ)।
2. **मोबाइल से Issue Form**: GitHub पर **Issues → New issue → "➕ Add New Product"** फॉर्म भरकर Submit करें — GitHub Action अपने आप `data/products.json` में जोड़कर लाइव कर देगा!
3. **Excel / CSV अपलोड**: `data/products.csv` को Excel में अपडेट करके GitHub पर अपलोड करें — GitHub Action अपने आप वेबसाइट अपडेट कर देगा!

## आधिकारिक दस्तावेज़ (PDF) अपलोड करना
अपने स्कैन किए हुए लाइसेंस PDF (केवल सार्वजनिक कॉपी — आधार/पैन नहीं!) को `docs/` फ़ोल्डर में अपलोड करें और `data/config.json` (या `admin.html`) में उसका टिक ऑन कर दें।
