/* NAHJĀ — les hadiths authentiques (#hadith) : un cours sur la chaîne de transmission (isnad et matn, les transmetteurs,
   les conditions d'un hadith ṣaḥīḥ, pourquoi les deux Ṣaḥīḥ), puis quelques hadiths d'al-Bukhārī et de Muslim.
   Chargé seulement à la demande (chargeHAD dans index.html), puis gardé. Utilise les outils d'index.html : L, esc, app, retour, nv.
   Le CSS est dans index.html, section « hadiths ».
   Numéros : al-Bukhārī selon Fatḥ al-Bārī, Muslim selon M. F. ʿAbd al-Bāqī (la numérotation de sunnah.com). */
(()=>{
const A=(t,cl="")=>`<span class="ar${cl?" "+cl:""}" lang="ar" dir="rtl">${t}</span>`;

const LIV_BUKHARI=[ // n° du livre, arabe (kitāb …), français, anglais (hadith-api), premier et dernier n° du livre
 [1,"بَدْءُ ٱلْوَحْي","Le début de la Révélation","Revelation",1,7],
 [2,"ٱلْإِيمَان","La foi","Belief",8,58],
 [3,"ٱلْعِلْم","La science","Knowledge",59,134],
 [4,"ٱلْوُضُوء","Les ablutions","Ablutions (Wudu')",135,247],
 [5,"ٱلْغُسْل","Le grand lavage (ghusl)","Bathing (Ghusl)",248,293],
 [6,"ٱلْحَيْض","Les menstrues","Menstrual Periods",294,333],
 [7,"ٱلتَّيَمُّم","La purification sèche (tayammum)","Rubbing hands and feet with dust (Tayammum)",334,348],
 [8,"ٱلصَّلَاة","La prière","Prayers (Salat)",349,520],
 [9,"مَوَاقِيتُ ٱلصَّلَاة","Les horaires des prières","Times of the Prayers",522,602],
 [10,"ٱلْأَذَان","L’appel à la prière","Call to Prayers (Adhaan)",603,875],
 [11,"ٱلْجُمُعَة","La prière du vendredi","Friday Prayer",876,941],
 [12,"صَلَاةُ ٱلْخَوْف","La prière en temps de peur","Fear Prayer",942,947],
 [13,"ٱلْعِيدَيْن","Les deux fêtes","The Two Festivals (Eids)",948,989],
 [14,"ٱلْوِتْر","Le witr","Witr Prayer",990,1004],
 [15,"ٱلِٱسْتِسْقَاء","La prière pour la pluie","Invoking Allah for Rain (Istisqaa)",1005,1039],
 [16,"ٱلْكُسُوف","Les éclipses","Eclipses",1040,1066],
 [17,"سُجُودُ ٱلْقُرْآن","La prosternation de lecture","Prostration During Recital of Qur'an",1067,1079],
 [18,"تَقْصِيرُ ٱلصَّلَاة","Raccourcir la prière en voyage","Shortening the Prayers (At-Taqseer)",1080,1119],
 [19,"ٱلتَّهَجُّد","La prière de la nuit","Prayer at Night (Tahajjud)",1120,1187],
 [20,"فَضْلُ ٱلصَّلَاةِ فِي مَسْجِدِ مَكَّةَ وَٱلْمَدِينَة","La prière dans les mosquées de La Mecque et de Médine","Virtues of Prayer at Masjid Makkah and Madinah",1188,1197],
 [21,"ٱلْعَمَلُ فِي ٱلصَّلَاة","Les gestes pendant la prière","Actions while Praying",1198,1223],
 [22,"ٱلسَّهْو","L’oubli dans la prière","Forgetfulness in Prayer",1224,1236],
 [23,"ٱلْجَنَائِز","Les funérailles","Funerals (Al-Janaa'iz)",1237,1394],
 [24,"ٱلزَّكَاة","La zakat","Obligatory Charity Tax (Zakat)",1395,1512],
 [25,"ٱلْحَجّ","Le pèlerinage (hajj)","Hajj (Pilgrimage)",1513,1772],
 [26,"ٱلْعُمْرَة","La ʿumra","`Umrah (Minor pilgrimage)",1773,1805],
 [27,"ٱلْمُحْصَر","Le pèlerin empêché","Pilgrims Prevented from Completing the Pilgrimage",1806,1820],
 [28,"جَزَاءُ ٱلصَّيْد","La chasse en état de sacralisation","Penalty of Hunting while on Pilgrimage",1821,1866],
 [29,"فَضَائِلُ ٱلْمَدِينَة","Les mérites de Médine","Virtues of Madinah",1867,1890],
 [30,"ٱلصَّوْم","Le jeûne","Fasting",1891,2007],
 [31,"صَلَاةُ ٱلتَّرَاوِيح","Les tarāwīḥ","Praying at Night in Ramadaan (Taraweeh)",2008,2013],
 [32,"فَضْلُ لَيْلَةِ ٱلْقَدْر","La nuit du Destin","Virtues of the Night of Qadr",2014,2024],
 [33,"ٱلِٱعْتِكَاف","La retraite à la mosquée","Retiring to a Mosque for Remembrance of Allah (I'tikaf)",2025,2046],
 [34,"ٱلْبُيُوع","Les ventes","Sales and Trade",2047,2238],
 [35,"ٱلسَّلَم","La vente à livraison différée (salam)","Sales in which a Price is paid for Goods to be Delivered Later (As-Salam)",2239,2256],
 [36,"ٱلشُّفْعَة","La préemption","Shuf'a",2257,2259],
 [37,"ٱلْإِجَارَة","La location et le travail salarié","Hiring",2260,2286],
 [38,"ٱلْحَوَالَات","Le transfert de dette","Transferance of a Debt from One Person to Another (Al-Hawaala)",2287,2289],
 [39,"ٱلْكَفَالَة","La caution","Kafalah",2290,2298],
 [40,"ٱلْوَكَالَة","La procuration","Representation, Authorization, Business by Proxy",2299,2319],
 [41,"ٱلْمُزَارَعَة","L’agriculture","Agriculture",2320,2350],
 [42,"ٱلْمُسَاقَاة","L’eau et l’irrigation","Distribution of Water",2351,2383],
 [43,"ٱلِٱسْتِقْرَاض","Les emprunts et les dettes","Loans, Payment of Loans, Freezing of Property, Bankruptcy",2385,2409],
 [44,"ٱلْخُصُومَات","Les litiges","Khusoomaat",2410,2425],
 [45,"ٱللُّقَطَة","Les objets trouvés","Lost Things Picked up by Someone (Luqatah)",2426,2439],
 [46,"ٱلْمَظَالِم","Les injustices","Oppressions",2440,2482],
 [47,"ٱلشَّرِكَة","L’association","Partnership",2483,2507],
 [48,"ٱلرَّهْن","Le gage","Mortgaging",2508,2515],
 [49,"ٱلْعِتْق","L’affranchissement","Manumission of Slaves",2517,2559],
 [50,"ٱلْمُكَاتَب","L’affranchissement par contrat","Makaatib",2560,2565],
 [51,"ٱلْهِبَة","Les dons","Gifts",2566,2636],
 [52,"ٱلشَّهَادَات","Les témoignages","Witnesses",2637,2689],
 [53,"ٱلصُّلْح","La réconciliation","Peacemaking",2690,2710],
 [54,"ٱلشُّرُوط","Les conditions","Conditions",2712,2737],
 [55,"ٱلْوَصَايَا","Les testaments","Wills and Testaments (Wasaayaa)",2738,2781],
 [56,"ٱلْجِهَادُ وَٱلسِّيَر","Le combat dans le sentier d’Allah","Fighting for the Cause of Allah (Jihaad)",2782,3090],
 [57,"فَرْضُ ٱلْخُمُس","Le cinquième du butin","One-fifth of Booty to the Cause of Allah (Khumus)",3091,3155],
 [58,"ٱلْجِزْيَةُ وَٱلْمُوَادَعَة","La jizya et les trêves","Jizyah and Mawaada'ah",3157,3189],
 [59,"بَدْءُ ٱلْخَلْق","Le début de la création","Beginning of Creation",3190,3325],
 [60,"أَحَادِيثُ ٱلْأَنْبِيَاء","Les prophètes","Prophets",3326,3488],
 [61,"ٱلْمَنَاقِب","Les mérites du Prophète ﷺ","Virtues and Merits of the Prophet (pbuh) and his Companions",3489,3648],
 [62,"فَضَائِلُ أَصْحَابِ ٱلنَّبِيِّ ﷺ","Les mérites des Compagnons","Companions of the Prophet",3649,3775],
 [63,"مَنَاقِبُ ٱلْأَنْصَار","Les mérites des Anṣār","Merits of the Helpers in Madinah (Ansaar)",3776,3948],
 [64,"ٱلْمَغَازِي","Les expéditions du Prophète ﷺ","Military Expeditions led by the Prophet (pbuh) (Al-Maghaazi)",3949,4473],
 [65,"ٱلتَّفْسِير","L’explication du Coran","Prophetic Commentary on the Qur'an (Tafseer of the Prophet (pbuh))",4474,4977],
 [66,"فَضَائِلُ ٱلْقُرْآن","Les mérites du Coran","Virtues of the Qur'an",4979,5062],
 [67,"ٱلنِّكَاح","Le mariage","Wedlock, Marriage (Nikaah)",5063,5250],
 [68,"ٱلطَّلَاق","Le divorce","Divorce",5251,5350],
 [69,"ٱلنَّفَقَات","Les dépenses pour la famille","Supporting the Family",5351,5372],
 [70,"ٱلْأَطْعِمَة","La nourriture","Food, Meals",5373,5466],
 [71,"ٱلْعَقِيقَة","Le sacrifice de la naissance (ʿaqīqa)","Sacrifice on Occasion of Birth (`Aqiqa)",5467,5474],
 [72,"ٱلذَّبَائِحُ وَٱلصَّيْد","L’abattage et la chasse","Hunting, Slaughtering",5475,5544],
 [73,"ٱلْأَضَاحِي","Les sacrifices de l’Aïd","Al-Adha Festival Sacrifice (Adaahi)",5545,5574],
 [74,"ٱلْأَشْرِبَة","Les boissons","Drinks",5575,5639],
 [75,"ٱلْمَرْضَى","Les malades","Patients",5640,5677],
 [76,"ٱلطِّبّ","La médecine","Medicine",5678,5782],
 [77,"ٱللِّبَاس","Les vêtements","Dress",5783,5969],
 [78,"ٱلْأَدَب","Le bon comportement","Good Manners and Form (Al-Adab)",5970,6226],
 [79,"ٱلِٱسْتِئْذَان","Demander la permission","Asking Permission",6227,6303],
 [80,"ٱلدَّعَوَات","Les invocations","Invocations",6304,6411],
 [81,"ٱلرِّقَاق","Ce qui attendrit le cœur","To make the Heart Tender (Ar-Riqaq)",6412,6593],
 [82,"ٱلْقَدَر","Le Destin","Divine Will (Al-Qadar)",6594,6620],
 [83,"ٱلْأَيْمَانُ وَٱلنُّذُور","Les serments et les vœux","Oaths and Vows",6621,6707],
 [84,"كَفَّارَاتُ ٱلْأَيْمَان","L’expiation des serments","Expiation for Unfulfilled Oaths",6708,6722],
 [85,"ٱلْفَرَائِض","L’héritage","Laws of Inheritance (Al-Faraa'id)",6723,6771],
 [86,"ٱلْحُدُود","Les peines légales","Limits and Punishments set by Allah (Hudood)",6772,6860],
 [87,"ٱلدِّيَات","Le prix du sang","Blood Money (Ad-Diyat)",6861,6917],
 [88,"ٱسْتِتَابَةُ ٱلْمُرْتَدِّين","Les apostats","Apostates",6918,6939],
 [89,"ٱلْإِكْرَاه","La contrainte","(Statements made under) Coercion",6940,6952],
 [90,"ٱلْحِيَل","Les ruses","Tricks",6953,6981],
 [91,"ٱلتَّعْبِير","L’interprétation des rêves","Interpretation of Dreams",6982,7047],
 [92,"ٱلْفِتَن","Les épreuves de la fin des temps","Afflictions and the End of the World",7048,7136],
 [93,"ٱلْأَحْكَام","Les jugements","Judgments (Ahkaam)",7137,7225],
 [94,"ٱلتَّمَنِّي","Les souhaits","Wishes",7226,7245],
 [95,"أَخْبَارُ ٱلْآحَاد","Les nouvelles d’un seul témoin sûr","Accepting Information Given by a Truthful Person",7246,7267],
 [96,"ٱلِٱعْتِصَامُ بِٱلْكِتَابِ وَٱلسُّنَّة","S’attacher au Coran et à la Sunna","Holding Fast to the Qur'an and Sunnah",7268,7370],
 [97,"ٱلتَّوْحِيد","L’unicité d’Allah","Oneness, Uniqueness of Allah (Tawheed)",7371,7563]];
const LIV_MUSLIM=[ // n° du livre, arabe (kitāb …), français, anglais (hadith-api), premier et dernier n° du livre
 [0,"ٱلْمُقَدِّمَة","Introduction","Introduction",1,7],
 [1,"ٱلْإِيمَان","La foi","The Book of Faith",8,222],
 [2,"ٱلطَّهَارَة","La purification","The Book of Purification",223,292],
 [3,"ٱلْحَيْض","Les menstrues","The Book of Menstruation",293,376],
 [4,"ٱلصَّلَاة","La prière","The Book of Prayers",377,519],
 [5,"ٱلْمَسَاجِدُ وَمَوَاضِعُ ٱلصَّلَاة","Les mosquées et les lieux de prière","The Book of Mosques and Places of Prayer",520,684],
 [6,"صَلَاةُ ٱلْمُسَافِرِينَ وَقَصْرُهَا","La prière du voyageur","The Book of Prayer - Travellers",685,843],
 [7,"ٱلْجُمُعَة","Le vendredi","The Book of Prayer - Friday",844,883],
 [8,"صَلَاةُ ٱلْعِيدَيْن","Les deux fêtes","The Book of Prayer - Two Eids",884,893],
 [9,"صَلَاةُ ٱلِٱسْتِسْقَاء","La prière pour la pluie","The Book of Prayer - Rain",894,900],
 [10,"ٱلْكُسُوف","Les éclipses","The Book of Prayer - Eclipses",901,915],
 [11,"ٱلْجَنَائِز","Les funérailles","The Book of Prayer - Funerals",916,978],
 [12,"ٱلزَّكَاة","La zakat","The Book of Zakat",979,1078],
 [13,"ٱلصِّيَام","Le jeûne","The Book of Fasting",1079,1170],
 [14,"ٱلِٱعْتِكَاف","La retraite à la mosquée","The Book of I'tikaf",1171,1176],
 [15,"ٱلْحَجّ","Le pèlerinage (hajj)","The Book of Pilgrimage",1177,1399],
 [16,"ٱلنِّكَاح","Le mariage","The Book of Marriage",1400,1443],
 [17,"ٱلرَّضَاع","L’allaitement","The Book of Suckling",1444,1470],
 [18,"ٱلطَّلَاق","Le divorce","The Book of Divorce",1471,1491],
 [19,"ٱللِّعَان","Le serment d’accusation mutuelle (liʿān)","The Book of Invoking Curses",1492,1500],
 [20,"ٱلْعِتْق","L’affranchissement","The Book of Emancipating Slaves",1501,1510],
 [21,"ٱلْبُيُوع","Les ventes","The Book of Transactions",1511,1550],
 [22,"ٱلْمُسَاقَاة","L’irrigation et le métayage","The Book of Musaqah",1551,1613],
 [23,"ٱلْفَرَائِض","L’héritage","The Book of the Rules of Inheritance",1614,1619],
 [24,"ٱلْهِبَات","Les dons","The Book of Gifts",1620,1626],
 [25,"ٱلْوَصِيَّة","Le testament","The Book of Wills",1627,1637],
 [26,"ٱلنَّذْر","Les vœux","The Book of Vows",1638,1645],
 [27,"ٱلْأَيْمَان","Les serments","The Book of Oaths",1646,1668],
 [28,"ٱلْقَسَامَةُ وَٱلْمُحَارِبِينَ وَٱلْقِصَاصُ وَٱلدِّيَات","Le talion et le prix du sang","The Book of Oaths, Muharibin, Qasas (Retaliation), and Diyat (Blood Money)",1669,1683],
 [29,"ٱلْحُدُود","Les peines légales","The Book of Legal Punishments",1684,1710],
 [30,"ٱلْأَقْضِيَة","Les jugements","The Book of Judicial Decisions",1711,1721],
 [31,"ٱللُّقَطَة","Les objets trouvés","The Book of Lost Property",1722,1729],
 [32,"ٱلْجِهَادُ وَٱلسِّيَر","Le combat et les expéditions","The Book of Jihad and Expeditions",1730,1817],
 [33,"ٱلْإِمَارَة","Le gouvernement","The Book on Government",1818,1928],
 [34,"ٱلصَّيْدُ وَٱلذَّبَائِح","La chasse, l’abattage et ce qui se mange","The Book of Hunting, Slaughter, and what may be Eaten",1929,1959],
 [35,"ٱلْأَضَاحِي","Les sacrifices de l’Aïd","The Book of Sacrifices",1960,1978],
 [36,"ٱلْأَشْرِبَة","Les boissons","The Book of Drinks",1979,2064],
 [37,"ٱللِّبَاسُ وَٱلزِّينَة","Les vêtements et la parure","The Book of Clothes and Adornment",2065,2130],
 [38,"ٱلْآدَاب","Les bonnes manières","The Book of Manners and Etiquette",2131,2159],
 [39,"ٱلسَّلَام","Les salutations","The Book of Greetings",2160,2245],
 [40,"ٱلْأَلْفَاظُ مِنَ ٱلْأَدَب","Les mots justes","The Book Concerning the Use of Correct Words",2246,2254],
 [41,"ٱلشِّعْر","La poésie","The Book of Poetry",2255,2260],
 [42,"ٱلرُّؤْيَا","Les rêves","The Book of Dreams",2261,2275],
 [43,"ٱلْفَضَائِل","Les mérites du Prophète ﷺ","The Book of Virtues",2276,2380],
 [44,"فَضَائِلُ ٱلصَّحَابَة","Les mérites des Compagnons","The Book of the Merits of the Companions",2381,2547],
 [45,"ٱلْبِرُّ وَٱلصِّلَةُ وَٱلْآدَاب","La bonté, les liens de parenté, les bonnes manières","The Book of Virtue, Enjoining Good Manners, and Joining of the Ties of Kinship",2548,2642],
 [46,"ٱلْقَدَر","Le Destin","The Book of Destiny",2643,2664],
 [47,"ٱلْعِلْم","La science","The Book of Knowledge",2665,2674],
 [48,"ٱلذِّكْرُ وَٱلدُّعَاءُ وَٱلتَّوْبَةُ وَٱلِٱسْتِغْفَار","Le rappel d’Allah, l’invocation, le repentir","The Book Pertaining to the Remembrance of Allah, Supplication, Repentance and Seeking Forgiveness",2675,2735],
 [49,"ٱلرِّقَاق","Ce qui attendrit le cœur","The Book of Heart-Melting Traditions",2736,2743],
 [50,"ٱلتَّوْبَة","Le repentir","The Book of Repentance",2744,2771],
 [51,"صِفَاتُ ٱلْمُنَافِقِين","Les hypocrites","Characteristics of The Hypocrites And Rulings Concerning Them",2772,2784],
 [52,"صِفَةُ ٱلْقِيَامَةِ وَٱلْجَنَّةِ وَٱلنَّار","Le Jour dernier, le Paradis et l’Enfer","Characteristics of the Day of Judgment, Paradise, and Hell",2785,2821],
 [53,"ٱلْجَنَّة","Le Paradis et ses habitants","The Book of Paradise, its Description, its Bounties and its Inhabitants",2822,2879],
 [54,"ٱلْفِتَنُ وَأَشْرَاطُ ٱلسَّاعَة","Les épreuves et les signes de l’Heure","The Book of Tribulations and Portents of the Last Hour",2880,2955],
 [55,"ٱلزُّهْدُ وَٱلرَّقَائِق","Le détachement","The Book of Zuhd and Softening of Hearts",2956,3014],
 [56,"ٱلتَّفْسِير","L’explication du Coran","The Book of Commentary on the Qur'an",3015,3033]];

/* ===================== les deux recueils en entier : hadith-api (fawazahmed0, domaine public), sur jsDelivr =====================
   Un livre = deux fichiers (le texte arabe, la traduction) : editions/ara-bukhari/sections/3.min.json, fra-bukhari/… (eng- en anglais).
   Numéros : al-Bukhārī = hadithnumber ; Muslim = arabicnumber (ʿAbd al-Bāqī), « 8.01 » → 8a (la 1re chaîne du hadith 8). */
const API="https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/";
const REC={
  bukhari:{ar:"صَحِيحُ ٱلْبُخَارِيّ",nom:"Ṣaḥīḥ al-Bukhārī",court:"al-Bukhārī",liv:LIV_BUKHARI,
    fr:"Muḥammad b. Ismāʿīl al-Bukhārī (194–256 H) l’a composé en 97 livres, du début de la Révélation à l’unicité d’Allah.",en:"Muḥammad b. Ismāʿīl al-Bukhārī (194–256 AH) composed it in 97 books, from the beginning of Revelation to the oneness of Allah."},
  muslim:{ar:"صَحِيحُ مُسْلِم",nom:"Ṣaḥīḥ Muslim",court:"Muslim",liv:LIV_MUSLIM,
    fr:"Muslim b. al-Ḥajjāj (mort en 261 H) l’a composé en 56 livres, après une introduction ; il réunit toutes les chaînes d’un même hadith.",en:"Muslim b. al-Ḥajjāj (d. 261 AH) composed it in 56 books, after an introduction; he gathers all the chains of one hadith."}};
// le livre qui contient le n° n (les quelques numéros entre deux livres vont au livre d'avant)
const livreDe=(k,n)=>{let r=REC[k].liv[0];for(const l of REC[k].liv)if(l[4]<=n)r=l;return r};
const lienH=(k,n)=>`#hadith/${k}/${livreDe(k,n)[0]}/${n}`;
const numH=(k,h)=>{if(k==="bukhari")return String(h.hadithnumber);const a=String(h.arabicnumber),m=/^(\d+)\.(\d+)$/.exec(a);return m?m[1]+("abcdefghijklmnopqrstuvwxyz"[+m[2]-1]||"."+m[2]):a};
const plat=s=>(s||"").normalize("NFD").replace(/[̀-ًͯ-ٰٟ]/g,"").replace(/[ʿʾ’'\-]/g,"").replace(/[أإآٱ]/g,"ا").toLowerCase();
const dia=n=>`<span class="dia"><span>${n}</span></span>`;
const CACHE=new Map();
const charge=u=>CACHE.get(u)||(CACHE.set(u,fetch(API+u).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{CACHE.delete(u);throw e})),CACHE.get(u));

// un recueil : ses livres, chercher un livre, aller à un numéro
function recueil(k){
  const R=REC[k],max=R.liv[R.liv.length-1][5];
  app.innerHTML=`<div class="wrap prat had">${retour("hadith",L("Hadiths authentiques","Authentic hadiths"))}<h1 class="qtit ptit"><span>${R.nom}</span><i aria-hidden="true"></i>${A(R.ar)}</h1>
  <p class="intro hrin">${esc(L(R.fr,R.en))}</p>
  <form class="hva" id="hva"><label for="hvn">${L("Aller au hadith n°","Go to hadith no.")}</label><input id="hvn" type="number" min="1" max="${max}" inputmode="numeric" placeholder="1 – ${max}"><button class="ecgo" type="submit">${L("Ouvrir","Open")}</button></form>
  <div class="cadre lstf"><input id="q" type="search" placeholder="${L("Chercher un livre…","Search a book…")}" autocomplete="off" aria-label="${L("Chercher un livre","Search a book")}"><div class="grid" id="hg">${R.liv.map(l=>`<a class="card" href="#hadith/${k}/${l[0]}" data-q="${esc(plat(l[1]+" "+l[2]+" "+l[3]))}">${dia(l[0])}<span class="nm"><b>${esc(L(l[2],l[3]))}</b><small>n° ${l[4]}${l[5]>l[4]?" – "+l[5]:""}</small></span><span class="rt">${A(l[1])}</span></a>`).join("")}</div></div>
  ${credit()}</div>`;
  $("q").oninput=e=>{const q=plat(e.target.value.trim());app.querySelectorAll("#hg .card").forEach(c=>c.hidden=!!q&&!c.dataset.q.includes(q))};
  $("hva").onsubmit=e=>{e.preventDefault();const n=Math.floor(+$("hvn").value);if(n>=1&&n<=max)location.hash=lienH(k,n)};
}
const credit=()=>`<p class="mu note">${L("Texte arabe et traduction : hadith-api (fawazahmed0, domaine public). La traduction donne le sens à titre indicatif. Numéros : al-Bukhārī comme sunnah.com ; Muslim selon ʿAbd al-Bāqī, la lettre (8a, 8b…) distingue les chaînes d’un même hadith.","Arabic text and translation: hadith-api (fawazahmed0, public domain). The translation gives an indicative meaning. Numbers: al-Bukhārī as on sunnah.com; Muslim per ʿAbd al-Bāqī, the letter (8a, 8b…) tells apart the chains of one hadith.")}</p>`;

// un livre : ses hadiths (arabe, traduction), par paquets de 40 ; n : le hadith à montrer
async function livre(k,li,n){
  const R=REC[k],i=R.liv.findIndex(l=>l[0]===li),l=R.liv[i];if(!l){recueil(k);return}
  const pr=R.liv[i-1],nx=R.liv[i+1],v="hadith/"+k+"/"+li,tr=(ST.lang==="fr"?"fra-":"eng-")+k;
  const nav=`<nav class="ecnav hnav">${pr?`<a class="card" href="#hadith/${k}/${pr[0]}">${dia(pr[0])}<span class="nm"><small>← ${L("Livre précédent","Previous book")}</small><b>${esc(L(pr[2],pr[3]))}</b></span></a>`:"<span></span>"}${nx?`<a class="card nx" href="#hadith/${k}/${nx[0]}"><span class="nm"><small>${L("Livre suivant","Next book")} →</small><b>${esc(L(nx[2],nx[3]))}</b></span>${dia(nx[0])}</a>`:"<span></span>"}</nav>`;
  app.innerHTML=`<div class="read prat had" data-v="${v}">${retour("hadith/"+k,R.nom)}<h1 class="qtit ptit hlt"><span><small>${R.court} · ${L("livre","book")} ${l[0]}</small>${esc(L(l[2],l[3]))}</span><i aria-hidden="true"></i>${A(l[1])}</h1>
  <div class="hlst" id="hl"><p class="mu hchg">${L("Chargement des hadiths…","Loading the hadiths…")}</p></div>${nav}${credit()}</div>`;
  let a,t;try{[a,t]=await Promise.all([charge(`ara-${k}/sections/${li}.min.json`),charge(`${tr}/sections/${li}.min.json`)])}
  catch(e){if(app.querySelector(`[data-v="${v}"]`))$("hl").innerHTML=`<p class="mu hchg">${L("Les hadiths se chargent depuis Internet : vérifiez la connexion, puis rechargez la page.","The hadiths load from the Internet: check your connection, then reload the page.")}</p>`;return}
  const box=app.querySelector(`[data-v="${v}"] #hl`);if(!box)return;   // (on a changé de page entre-temps)
  const tx=new Map(t.hadiths.map(h=>[h.hadithnumber,h.text])),hs=a.hadiths.filter(h=>(h.text||"").trim()||tx.get(h.hadithnumber));
  if(!hs.length){box.innerHTML=`<p class="mu hchg">${L("Ce livre n’a pas de hadith à lui.","This book has no hadith of its own.")}</p>`;return}
  const un=h=>{const no=numH(k,h);return `<article class="cadre hdt hdl" id="h${no}"><p class="hno"><span>${R.court} ${no}</span></p>${h.text?A(esc(h.text),"hmt hla"):""}${tx.get(h.hadithnumber)?`<p class="htr">${esc(tx.get(h.hadithnumber))}</p>`:""}</article>`};
  let fait=0;const PAQ=40;
  const suite=jusqu=>{const fin=Math.min(hs.length,Math.max(fait+PAQ,jusqu||0));box.querySelector(".hplus")?.remove();
    box.insertAdjacentHTML("beforeend",hs.slice(fait,fin).map(un).join(""));fait=fin;
    if(fait<hs.length){box.insertAdjacentHTML("beforeend",`<p class="hplus"><button class="ecgo" type="button">${L("Voir la suite","Show more")} (${hs.length-fait})</button></p>`);box.querySelector(".hplus button").onclick=()=>suite()}};
  box.innerHTML=`<p class="mu hcpt">${hs.length} ${L("hadiths dans ce livre","hadiths in this book")}</p>`;
  // le hadith demandé : le premier dont le numéro (sans la lettre) est n
  const j=n?hs.findIndex(h=>Math.floor(+(k==="bukhari"?h.hadithnumber:h.arabicnumber))>=n):-1;
  suite(j>=0?j+1:0);
  if(j>=0){const el=$("h"+numH(k,hs[j]));if(el){el.classList.add("hvis");el.scrollIntoView({block:"start",behavior:"instant"})}}
}

/* ----- la chaîne d'« Les actes ne valent que par les intentions » (al-Bukhārī 1), du Prophète ﷺ jusqu'au livre ----- */
const CHAINE=()=>[ // arabe, nom, qui il est (fr, en)
  ["رَسُولُ ٱللَّٰهِ ﷺ","Le Prophète ﷺ","The Prophet ﷺ",L("Il dit la parole.","He says the words.")],
  ["عُمَرُ بْنُ ٱلْخَطَّاب","ʿUmar b. al-Khaṭṭāb","ʿUmar b. al-Khaṭṭāb",L("Compagnon (ṣaḥābī) : il l’a entendue du Prophète ﷺ et la rapporte du haut du minbar.","Companion (ṣaḥābī): he heard it from the Prophet ﷺ and reports it from the minbar.")],
  ["عَلْقَمَةُ بْنُ وَقَّاص","ʿAlqama b. Waqqāṣ al-Laythī","ʿAlqama b. Waqqāṣ al-Laythī",L("Successeur (tābiʿī) : il l’a entendue de ʿUmar.","Successor (tābiʿī): he heard it from ʿUmar.")],
  ["مُحَمَّدُ بْنُ إِبْرَاهِيمَ ٱلتَّيْمِيّ","Muḥammad b. Ibrāhīm at-Taymī","Muḥammad b. Ibrāhīm at-Taymī",L("Successeur, de Médine.","Successor, from Medina.")],
  ["يَحْيَى بْنُ سَعِيدٍ ٱلْأَنْصَارِيّ","Yaḥyā b. Saʿīd al-Anṣārī","Yaḥyā b. Saʿīd al-Anṣārī",L("Successeur, juge de Médine. À partir de lui, des centaines de gens l’ont rapportée.","Successor, judge of Medina. From him on, hundreds of people reported it.")],
  ["سُفْيَانُ بْنُ عُيَيْنَة","Sufyān b. ʿUyayna","Sufyān b. ʿUyayna",L("Grand savant de La Mecque, de la génération suivante.","Great scholar of Mecca, of the next generation.")],
  ["ٱلْحُمَيْدِيّ","al-Ḥumaydī ʿAbd Allāh b. az-Zubayr","al-Ḥumaydī ʿAbd Allāh b. az-Zubayr",L("Le maître d’al-Bukhārī, élève de Sufyān.","Al-Bukhārī’s teacher, a student of Sufyān.")],
  ["ٱلْبُخَارِيّ","al-Bukhārī","al-Bukhārī",L("L’imam : il l’écrit en tête de son Ṣaḥīḥ, hadith n° 1.","The imam: he writes it at the head of his Ṣaḥīḥ, hadith no. 1.")]
];
const chaine=()=>`<ol class="hchn">${CHAINE().map((c,i)=>`<li${i===0?' class="hpr"':""}>${A(c[0])}<b>${esc(L(c[1],c[2]))}</b><small>${esc(c[3])}</small></li>`).join("")}</ol>`;

/* ----- les conditions d'un hadith ṣaḥīḥ (les cinq, comme les donne Ibn aṣ-Ṣalāḥ) ----- */
const CONDS=()=>[
  ["ٱتِّصَالُ ٱلسَّنَد",L("Une chaîne continue","An unbroken chain"),L("Chaque transmetteur l’a reçu directement de celui d’avant, sans maillon manquant.","Each narrator received it directly from the one before, with no missing link.")],
  ["ٱلْعَدَالَة",L("Des transmetteurs intègres","Upright narrators"),L("Des musulmans droits et pieux, connus pour ne pas mentir.","Upright, pious Muslims, known not to lie.")],
  ["ٱلضَّبْط",L("Des transmetteurs précis","Precise narrators"),L("Une mémoire sûre, ou des écrits bien tenus : ils rapportent le texte sans le changer.","A sure memory, or well-kept writings: they report the text without changing it.")],
  ["عَدَمُ ٱلشُّذُوذ",L("Sans anomalie","No anomaly (shādhdh)"),L("Le texte ne contredit pas ce que rapportent des gens plus sûrs ou plus nombreux.","The text does not contradict what more reliable or more numerous narrators report.")],
  ["عَدَمُ ٱلْعِلَّة",L("Sans défaut caché","No hidden flaw (ʿilla)"),L("Aucune faiblesse cachée, que seuls les grands spécialistes repèrent en comparant toutes les chaînes.","No hidden weakness, which only the great specialists detect by comparing all the chains.")]
];

/* ----- les hadiths : arabe, traduction (fr, en), rapporteur (fr, en), références [livre, numéro] ----- */
const B="al-Bukhārī",M="Muslim";
const HADS=()=>[
  ["إِنَّمَا ٱلْأَعْمَالُ بِٱلنِّيَّاتِ، وَإِنَّمَا لِكُلِّ ٱمْرِئٍ مَا نَوَىٰ",
   "Les actes ne valent que par les intentions, et chacun n’aura que ce qu’il a eu l’intention de faire.","Actions are only by intentions, and each person will have only what he intended.",
   "ʿUmar b. al-Khaṭṭāb","ʿUmar b. al-Khaṭṭāb",[[B,1],[M,1907]]],
  ["لَا يُؤْمِنُ أَحَدُكُمْ حَتَّىٰ يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ",
   "Aucun de vous ne croit vraiment tant qu’il n’aime pas pour son frère ce qu’il aime pour lui-même.","None of you truly believes until he loves for his brother what he loves for himself.",
   "Anas b. Mālik","Anas b. Mālik",[[B,13],[M,45]]],
  ["ٱلْمُسْلِمُ مَنْ سَلِمَ ٱلْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ",
   "Le musulman est celui dont les musulmans sont à l’abri de la langue et de la main.","The Muslim is the one from whose tongue and hand the Muslims are safe.",
   "ʿAbd Allāh b. ʿAmr","ʿAbd Allāh b. ʿAmr",[[B,10],[M,40]]],
  ["مَنْ كَانَ يُؤْمِنُ بِٱللَّٰهِ وَٱلْيَوْمِ ٱلْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ",
   "Que celui qui croit en Allah et au Jour dernier dise du bien, ou qu’il se taise.","Whoever believes in Allah and the Last Day, let him speak good or keep silent.",
   "Abū Hurayra","Abū Hurayra",[[B,6018],[M,47]]],
  ["لَيْسَ ٱلشَّدِيدُ بِٱلصُّرَعَةِ، إِنَّمَا ٱلشَّدِيدُ ٱلَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ ٱلْغَضَبِ",
   "Le fort n’est pas celui qui terrasse les autres ; le fort est celui qui se maîtrise quand il est en colère.","The strong one is not the one who overcomes others in wrestling; the strong one is the one who controls himself when angry.",
   "Abū Hurayra","Abū Hurayra",[[B,6114],[M,2609]]],
  ["يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا",
   "Facilitez, ne rendez pas les choses difficiles ; annoncez la bonne nouvelle, ne faites pas fuir.","Make things easy, do not make them hard; give good news, do not drive people away.",
   "Anas b. Mālik","Anas b. Mālik",[[B,69],[M,1734]]],
  ["كَلِمَتَانِ خَفِيفَتَانِ عَلَى ٱللِّسَانِ، ثَقِيلَتَانِ فِي ٱلْمِيزَانِ، حَبِيبَتَانِ إِلَى ٱلرَّحْمَٰنِ: سُبْحَانَ ٱللَّٰهِ وَبِحَمْدِهِ، سُبْحَانَ ٱللَّٰهِ ٱلْعَظِيمِ",
   "Deux paroles légères sur la langue, lourdes dans la balance, aimées du Tout Miséricordieux : « Gloire à Allah et à Sa louange, gloire à Allah l’Immense. »","Two words light on the tongue, heavy on the scale, beloved to the Most Merciful: “Glory be to Allah and praise be to Him, glory be to Allah the Magnificent.”",
   "Abū Hurayra","Abū Hurayra",[[B,6406],[M,2694]]],
  ["خَيْرُكُمْ مَنْ تَعَلَّمَ ٱلْقُرْآنَ وَعَلَّمَهُ",
   "Le meilleur d’entre vous est celui qui apprend le Coran et l’enseigne.","The best of you is the one who learns the Quran and teaches it.",
   "ʿUthmān b. ʿAffān","ʿUthmān b. ʿAffān",[[B,5027]]],
  ["ٱلطُّهُورُ شَطْرُ ٱلْإِيمَانِ",
   "La purification est la moitié de la foi.","Purification is half of faith.",
   "Abū Mālik al-Ashʿarī","Abū Mālik al-Ashʿarī",[[M,223]]],
  ["مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ ٱللَّٰهُ لَهُ بِهِ طَرِيقًا إِلَى ٱلْجَنَّةِ",
   "Celui qui prend un chemin pour y chercher une science, Allah lui facilite par là un chemin vers le Paradis.","Whoever takes a path seeking knowledge, Allah makes easy for him by it a path to Paradise.",
   "Abū Hurayra","Abū Hurayra",[[M,2699]]]
];
const ref=r=>r.map(x=>`<a href="${lienH(x[0]===B?"bukhari":"muslim",x[1])}">${x[0]} ${x[1]}</a>`).join("");   // (chaque référence ouvre le hadith dans son recueil)
const accord=r=>r.length>1?`<em>${L("Rapporté par les deux (muttafaq ʿalayh)","Reported by both (muttafaq ʿalayh)")}</em>`:"";
const hadith=(h,i)=>`<article class="cadre hdt"><b class="pnum">${i+1}</b>${A(h[0],"hmt")}<p class="htr">« ${esc(L(h[1],h[2]))} »</p>
  <p class="hrf"><small>${L("D’après","Narrated by")} ${esc(L(h[3],h[4]))}</small>${ref(h[5])}${accord(h[5])}</p></article>`;

function hadiths(){
  app.innerHTML=`<div class="read prat had">${retour("",nv(0))}<h1 class="qtit ptit"><span>${L("Hadiths authentiques","Authentic hadiths")}</span><i aria-hidden="true"></i>${A("ٱلْحَدِيث")}</h1>
  <p class="intro">${L("Un hadith est ce qui est rapporté du Prophète ﷺ : une parole, un acte, ou une chose qu’il a approuvée. Les savants ont vérifié chaque hadith, maillon par maillon, avant de dire s’il est authentique.","A hadith is what is reported from the Prophet ﷺ: a saying, an action, or something he approved. Scholars checked every hadith, link by link, before saying whether it is authentic.")}</p>

  <section class="cadre hcours">
  <h2>${L("La chaîne de transmission","The chain of transmission")}</h2>
  <p>${L("Chaque hadith a deux parties :","Every hadith has two parts:")}</p>
  <ul class="pcond">
    <li><b>${L("L’isnad","The isnad")}</b> ${A("ٱلْإِسْنَاد")} : ${L("la chaîne des gens qui l’ont transmis, l’un après l’autre (« Untel nous a rapporté, d’après Untel… »).","the chain of people who passed it on, one after the other (“So-and-so told us, from so-and-so…”).")}</li>
    <li><b>${L("Le matn","The matn")}</b> ${A("ٱلْمَتْن")} : ${L("le texte lui-même, ce que le Prophète ﷺ a dit ou fait.","the text itself, what the Prophet ﷺ said or did.")}</li>
  </ul>
  <p>${L("Voici le tout premier hadith du Ṣaḥīḥ d’al-Bukhārī, tel qu’il l’écrit : ","Here is the very first hadith of al-Bukhārī’s Ṣaḥīḥ, as he wrote it: ")}<span class="hleg"><i class="hli"></i>${L("l’isnad","the isnad")}</span> <span class="hleg"><i class="hlm"></i>${L("le matn","the matn")}</span></p>
  <p class="hexe" lang="ar" dir="rtl"><span class="hisn">حَدَّثَنَا ٱلْحُمَيْدِيُّ عَبْدُ ٱللَّٰهِ بْنُ ٱلزُّبَيْرِ قَالَ: حَدَّثَنَا سُفْيَانُ قَالَ: حَدَّثَنَا يَحْيَى بْنُ سَعِيدٍ ٱلْأَنْصَارِيُّ قَالَ: أَخْبَرَنِي مُحَمَّدُ بْنُ إِبْرَاهِيمَ ٱلتَّيْمِيُّ أَنَّهُ سَمِعَ عَلْقَمَةَ بْنَ وَقَّاصٍ ٱللَّيْثِيَّ يَقُولُ: سَمِعْتُ عُمَرَ بْنَ ٱلْخَطَّابِ رَضِيَ ٱللَّٰهُ عَنْهُ عَلَى ٱلْمِنْبَرِ قَالَ: سَمِعْتُ رَسُولَ ٱللَّٰهِ ﷺ يَقُولُ:</span> <span class="hmat">إِنَّمَا ٱلْأَعْمَالُ بِٱلنِّيَّاتِ، وَإِنَّمَا لِكُلِّ ٱمْرِئٍ مَا نَوَىٰ…</span></p>

  <h3>${L("Les transmetteurs, maillon par maillon","The narrators, link by link")}</h3>
  <p>${L("On lit la chaîne à l’envers : la parole part du Prophète ﷺ et descend, de génération en génération, jusqu’à l’imam qui l’écrit dans son livre. D’abord un Compagnon (ṣaḥābī, qui a vu le Prophète ﷺ), puis un Successeur (tābiʿī, qui a connu les Compagnons), puis leurs élèves…","Read the chain backwards: the words start from the Prophet ﷺ and come down, generation after generation, to the imam who writes them in his book. First a Companion (ṣaḥābī, who saw the Prophet ﷺ), then a Successor (tābiʿī, who knew the Companions), then their students…")}</p>
  ${chaine()}
  <p class="mu">${L("Les premiers maillons de cette chaîne sont seuls : seul ʿUmar le rapporte, puis seul ʿAlqama, puis seul Muḥammad at-Taymī, puis seul Yaḥyā. Le hadith est pourtant authentique : ce qui compte, c’est la sûreté de chaque maillon, pas seulement leur nombre.","The first links of this chain stand alone: only ʿUmar reports it, then only ʿAlqama, then only Muḥammad at-Taymī, then only Yaḥyā. Yet the hadith is authentic: what counts is the reliability of each link, not only their number.")}</p>

  <h3>${L("Les conditions d’un hadith ṣaḥīḥ (authentique)","The conditions of a ṣaḥīḥ (authentic) hadith")}</h3>
  <ol class="hcnd">${CONDS().map(c=>`<li>${A(c[0])}<b>${esc(c[1])}</b><small>${esc(c[2])}</small></li>`).join("")}</ol>
  <p class="mu">${L("Si une condition manque, le hadith n’est pas ṣaḥīḥ : il peut être bon (ḥasan), faible (ḍaʿīf), ou même inventé (mawḍūʿ). Pour juger, les savants ont écrit la vie de milliers de transmetteurs : qui a rencontré qui, qui avait bonne mémoire, qui se trompait.","If one condition is missing, the hadith is not ṣaḥīḥ: it may be good (ḥasan), weak (ḍaʿīf), or even fabricated (mawḍūʿ). To judge, scholars wrote the lives of thousands of narrators: who met whom, who had a good memory, who made mistakes.")}</p>

  <h3>${L("Pourquoi les deux Ṣaḥīḥ ?","Why the two Ṣaḥīḥ?")}</h3>
  <div class="hdeux">
    <div>${A("صَحِيحُ ٱلْبُخَارِيّ")}<b>al-Bukhārī</b><small>${L("Muḥammad b. Ismāʿīl al-Bukhārī (194–256 H). Il n’a gardé que des hadiths dont il était sûr, et a exigé que chaque transmetteur ait rencontré celui dont il rapporte.","Muḥammad b. Ismāʿīl al-Bukhārī (194–256 AH). He kept only hadiths he was sure of, and required that each narrator had met the one he reports from.")}</small></div>
    <div>${A("صَحِيحُ مُسْلِم")}<b>Muslim</b><small>${L("Muslim b. al-Ḥajjāj (mort en 261 H), élève d’al-Bukhārī. Il range ensemble toutes les chaînes d’un même hadith, ce qui rend son livre très clair.","Muslim b. al-Ḥajjāj (d. 261 AH), a student of al-Bukhārī. He puts all the chains of one hadith together, which makes his book very clear.")}</small></div>
  </div>
  <p>${L("Les savants de l’islam sont d’accord : après le Coran, ces deux livres sont les plus sûrs. Ils ne contiennent que des hadiths ṣaḥīḥ, choisis avec les conditions les plus strictes, puis relus et vérifiés par les savants de chaque siècle. Un hadith que les deux rapportent est dit « muttafaq ʿalayh » (sur lequel ils s’accordent) : c’est le plus haut degré.","Muslim scholars agree: after the Quran, these two books are the most reliable. They contain only ṣaḥīḥ hadiths, chosen with the strictest conditions, then reread and checked by scholars in every century. A hadith both report is called “muttafaq ʿalayh” (agreed upon): the highest degree.")}</p>
  </section>

  <h2 class="cot hcot">${A("ٱلصَّحِيحَان")}${L("Les deux recueils, en entier","The two collections, in full")}</h2>
  <div class="doors deux hrec">${["bukhari","muslim"].map(k=>{const R=REC[k],n=R.liv.length-(k==="muslim"?1:0);return `<a class="door cadre grand" href="#hadith/${k}">${A(R.ar)}<b>${R.nom}</b><small>${n} ${L("livres","books")} · ${L("arabe et traduction","Arabic and translation")}</small></a>`}).join("")}</div>
  <h2 class="cot hcot">${A("أَحَادِيثُ صَحِيحَة")}${L("Pour commencer : dix hadiths","To begin: ten hadiths")}</h2>
  <div class="hlst">${HADS().map(hadith).join("")}</div>
  <p class="mu note">${L("Numéros : al-Bukhārī selon Fatḥ al-Bārī, Muslim selon M. F. ʿAbd al-Bāqī (ceux de sunnah.com). Les traductions sont des sens approchés ; pour aller plus loin, apprenez auprès d’une personne de science.","Numbers: al-Bukhārī per Fatḥ al-Bārī, Muslim per M. F. ʿAbd al-Bāqī (those of sunnah.com). Translations give an approximate meaning; to go further, learn from a person of knowledge.")}</p></div>`;
}
// #hadith, #hadith/bukhari, #hadith/bukhari/3, #hadith/bukhari/3/75
window.HADITH=(p=[])=>{const[k,li,n]=p;if(!REC[k]){hadiths();return}if(!li&&li!==0||li===""){recueil(k);return}livre(k,+li,+n||0)};
})();
