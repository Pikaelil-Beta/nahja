/* NAHJĀ — pratique et vocabulaire : la prière, les ablutions, les horaires des prières (calcul sur place, rappels), les noms d'Allah, les 50 mots les plus
   écrits du Coran. Chargé seulement à la demande (chargePRAT dans index.html), puis gardé. Utilise les outils d'index.html :
   L (français / anglais), esc, $, app, retour, nv. Le CSS est dans index.html, section « pratique ».
   Le contenu est une première introduction : il renvoie toujours vers une personne de science pour le détail des écoles. */
(()=>{
const A=(t,cl="")=>`<span class="ar${cl?" "+cl:""}" lang="ar" dir="rtl">${t}</span>`;
const tete=(ar,fr,en,retH,retT)=>`${retour(retH||PRAT_RET[0],retT||PRAT_RET[1]||nv(0))}<h1 class="qtit ptit"><span>${esc(L(fr,en))}</span><i aria-hidden="true"></i>${A(ar)}</h1>`;   // (retour : PRAT_RET, choisi par index.html)
const note=()=>`<p class="mu note">${L("Ces fiches sont une première introduction, selon l’avis le plus répandu. Les écoles (madhhab) diffèrent sur certains détails : pour aller plus loin, apprenez auprès d’une personne de science.","These notes are a first introduction, following the most common view. The schools (madhhab) differ on some details: to go further, learn from a person of knowledge.")}</p>`;
// une formule à dire : l'arabe, sa lecture en lettres latines, son sens
const dit=(ar,tr,fr,en)=>`<div class="pdit">${A(ar)}<i>${tr}</i><small>${esc(L(fr,en))}</small></div>`;
// une étape numérotée
const etape=(n,titre,txt,plus="")=>`<li class="pet"><b class="pnum">${n}</b><div><h3>${titre}</h3><p>${txt}</p>${plus}</div></li>`;
// « pourquoi » : une preuve tirée du Coran ou de la Sunna, en résumé
const pq=(fr,en,src)=>`<p class="ppq"><b>${L("Pourquoi ?","Why?")}</b> ${L(fr,en)}${src?` <small>(${src})</small>`:""}</p>`;

/* ===================== la prière ===================== */
const CINQ=()=>[ // nom arabe, nom, rakʿa, à voix haute, moment (fr, en)
  ["ٱلْفَجْر","Fajr",2,L("les 2","both"),L("de l’aube jusqu’au lever du soleil","from dawn until sunrise")],
  ["ٱلظُّهْر","Dhuhr",4,L("aucune (à voix basse)","none (silent)"),L("après le zénith, quand le soleil commence à décliner","after midday, when the sun starts to decline")],
  ["ٱلْعَصْر","ʿAsr",4,L("aucune (à voix basse)","none (silent)"),L("l’après-midi, jusqu’au coucher du soleil","in the afternoon, until sunset")],
  ["ٱلْمَغْرِب","Maghrib",3,L("les 2 premières","the first 2"),L("juste après le coucher du soleil","just after sunset")],
  ["ٱلْعِشَاء","ʿIshāʾ",4,L("les 2 premières","the first 2"),L("à la nuit tombée, quand la lueur rouge a disparu","at nightfall, when the red glow has gone")]];
const SUNNA=()=>[ // nom arabe, nom, combien et quand (fr, en), pourquoi (fr, en), source
  ["ٱلسُّنَنُ ٱلرَّوَاتِب",L("Les sunna liées aux prières (rawātib)","The regular sunna (rawātib)"),
   L("12 rakʿa par jour : 2 avant Fajr, 4 avant Dhuhr et 2 après, 2 après Maghrib, 2 après ʿIshāʾ. Les 2 avant Fajr sont les plus importantes : le Prophète ﷺ ne les laissait jamais, même en voyage.","12 rakʿa a day: 2 before Fajr, 4 before Dhuhr and 2 after, 2 after Maghrib, 2 after ʿIshāʾ. The 2 before Fajr matter most: the Prophet ﷺ never left them, even when travelling."),
   L("Celui qui les prie chaque jour, Allah lui bâtit une maison au Paradis. Elles complètent aussi ce qui manque aux prières obligatoires.","Whoever prays them every day, Allah builds for him a house in Paradise. They also make up for what is lacking in the obligatory prayers."),"Muslim 728"],
  ["ٱلْوِتْر",L("Le witr (prière impaire)","Witr (the odd prayer)"),
   L("Un nombre impair de rakʿa (1, 3, 5…), après ʿIshāʾ et avant l’aube ; c’est la dernière prière de la nuit. Très appuyée (obligatoire pour l’école hanafite).","An odd number of rakʿa (1, 3, 5…), after ʿIshāʾ and before dawn; it is the last prayer of the night. Strongly emphasised (obligatory in the Hanafi school)."),
   L("« Allah est impair (Un) et Il aime l’impair. » Le Prophète ﷺ ne la laissait ni chez lui ni en voyage.","“Allah is odd (One) and He loves what is odd.” The Prophet ﷺ never left it, at home or travelling."),"Bukhari 6410, Muslim 2677"],
  ["ٱلضُّحَىٰ",L("La prière du matin (ḍuḥā)","The forenoon prayer (ḍuḥā)"),
   L("De 2 à 8 rakʿa, quand le soleil est bien levé (environ un quart d’heure après le lever) et jusqu’un peu avant Dhuhr.","From 2 to 8 rakʿa, once the sun is well up (about a quarter of an hour after sunrise) until a little before Dhuhr."),
   L("Chaque articulation du corps doit une aumône chaque matin ; 2 rakʿa de ḍuḥā suffisent pour toutes.","Every joint of the body owes a charity each morning; 2 rakʿa of ḍuḥā are enough for all of them."),"Muslim 720"],
  ["قِيَامُ ٱللَّيْل",L("La prière de la nuit (tahajjud)","The night prayer (tahajjud)"),
   L("Par 2 rakʿa, après ʿIshāʾ et avant l’aube ; le meilleur moment est le dernier tiers de la nuit. On la termine par le witr.","In pairs of 2 rakʿa, after ʿIshāʾ and before dawn; the best time is the last third of the night. It ends with witr."),
   L("C’est la meilleure prière après les prières obligatoires. Au dernier tiers de la nuit, Allah dit : « Qui M’invoque, que Je lui réponde ? »","It is the best prayer after the obligatory ones. In the last third of the night, Allah says: “Who calls on Me, that I may answer him?”"),"Muslim 1163, Bukhari 1145"],
  ["ٱلتَّرَاوِيح",L("Les tarāwīḥ (nuits de Ramadan)","Tarāwīḥ (Ramadan nights)"),
   L("Pendant Ramadan, après ʿIshāʾ, par 2 rakʿa, souvent en groupe à la mosquée ; c’est la prière de la nuit de ce mois.","During Ramadan, after ʿIshāʾ, in pairs of 2 rakʿa, often in congregation at the mosque; it is the night prayer of that month."),
   L("« Celui qui prie les nuits de Ramadan avec foi et en espérant la récompense, ses péchés passés lui sont pardonnés. »","“Whoever prays the nights of Ramadan with faith and hoping for reward, his past sins are forgiven.”"),"Bukhari 37"],
  ["تَحِيَّةُ ٱلْمَسْجِد",L("La salutation de la mosquée","Greeting the mosque"),
   L("2 rakʿa en entrant dans une mosquée, avant de s’asseoir.","2 rakʿa when entering a mosque, before sitting down."),
   L("« Quand l’un de vous entre à la mosquée, qu’il prie 2 rakʿa avant de s’asseoir. »","“When one of you enters the mosque, let him pray 2 rakʿa before sitting.”"),"Bukhari 444"],
  ["ٱلِٱسْتِخَارَة",L("La prière de consultation (istikhāra)","The prayer of guidance (istikhāra)"),
   L("2 rakʿa en dehors des prières obligatoires, puis l’invocation de l’istikhāra, quand on hésite devant un choix permis (travail, mariage, voyage…).","2 rakʿa outside the obligatory prayers, then the istikhāra supplication, when hesitating over a permitted choice (work, marriage, travel…)."),
   L("Le Prophète ﷺ l’enseignait à ses compagnons pour toutes leurs affaires, comme il leur enseignait une sourate : on confie son choix à Allah.","The Prophet ﷺ taught it to his companions for all their affairs, as he taught them a surah: one entrusts the choice to Allah."),"Bukhari 1162"],
  ["صَلَاةُ ٱلْعِيدَيْن",L("La prière des deux fêtes (ʿĪd)","The two ʿĪd prayers"),
   L("2 rakʿa le matin de l’Aïd al-Fitr et de l’Aïd al-Adha, avec des takbīr en plus, puis un sermon.","2 rakʿa on the morning of ʿĪd al-Fiṭr and ʿĪd al-Aḍḥā, with extra takbīr, then a sermon."),
   L("Le Prophète ﷺ la priait chaque fête et y faisait venir tout le monde, même les femmes et les jeunes filles.","The Prophet ﷺ prayed it at every ʿĪd and had everyone come, even women and young girls."),"Bukhari 324, 956"],
  ["صَلَاةُ ٱلْكُسُوف",L("La prière de l’éclipse","The eclipse prayer"),
   L("2 rakʿa longues, avec 2 inclinaisons dans chaque rakʿa, pendant une éclipse de soleil ou de lune.","2 long rakʿa, with 2 bowings in each rakʿa, during a solar or lunar eclipse."),
   L("« Le soleil et la lune sont deux signes d’Allah ; ils ne s’éclipsent pour la mort ou la vie de personne. Quand vous voyez cela, priez. »","“The sun and the moon are two signs of Allah; they are not eclipsed for anyone’s death or life. When you see that, pray.”"),"Bukhari 1041"],
  ["ٱلِٱسْتِسْقَاء",L("La prière pour la pluie","The prayer for rain"),
   L("2 rakʿa dehors, en groupe, en temps de sécheresse, avec des invocations pour demander la pluie.","2 rakʿa outdoors, in congregation, in time of drought, with supplications asking for rain."),
   L("Le Prophète ﷺ sortit prier pour la pluie, tourné vers la qibla, en invoquant Allah.","The Prophet ﷺ went out to pray for rain, facing the qibla, calling upon Allah."),"Bukhari 1012"]];

function priere(){
  const h=`<div class="read prat">${tete("ٱلصَّلَاة","La prière","The prayer")}
  <p class="intro">${L("La prière (ṣalāt) est le deuxième pilier de l’islam, après l’attestation de foi. Cinq fois par jour, le croyant se tient devant son Seigneur : il Le glorifie, récite Sa parole et Lui demande ce dont il a besoin.","Prayer (ṣalāt) is the second pillar of Islam, after the testimony of faith. Five times a day, the believer stands before his Lord: he glorifies Him, recites His word and asks Him for what he needs.")}</p>
  ${pq("Allah dit : « Accomplis la prière pour te souvenir de Moi » (Coran 20:14), et « La prière préserve de la turpitude et du blâmable » (29:45). Le Prophète ﷺ a dit que c’est la première chose sur laquelle le serviteur sera jugé : si elle est bonne, le reste de ses œuvres le sera aussi.","Allah says: “Establish prayer for My remembrance” (Quran 20:14), and “Prayer restrains from indecency and wrongdoing” (29:45). The Prophet ﷺ said it is the first thing the servant will be judged on: if it is sound, the rest of his deeds will be too.","Tirmidhi 413")}
  <nav class="psom" aria-label="${L("Sommaire","Contents")}"><a href="#p-cinq">${L("Les 5 prières","The 5 prayers")}</a><a href="#p-cond">${L("Avant de prier","Before praying")}</a><a href="#p-pas">${L("Pas à pas","Step by step")}</a><a href="#p-sunna">${L("Les prières sunna","Sunna prayers")}</a></nav>

  <h2 id="p-cinq">${L("Les 5 prières obligatoires","The 5 obligatory prayers")}</h2>
  <div class="ptab" role="table">
    <div class="pl ph" role="row"><span role="columnheader">${L("Prière","Prayer")}</span><span role="columnheader">${L("Rakʿa","Rakʿa")}</span><span role="columnheader">${L("Récitée à voix haute","Recited aloud")}</span><span role="columnheader">${L("Quand","When")}</span></div>
    ${CINQ().map(p=>`<div class="pl" role="row"><span role="cell">${A(p[0])}<b>${p[1]}</b></span><span role="cell" class="pn">${p[2]}</span><span role="cell">${p[3]}</span><span role="cell">${p[4]}</span></div>`).join("")}
  </div>
  <p>${L("Une <b>rakʿa</b> est une « unité » de la prière : debout, inclinaison, deux prosternations. Les rakʿa « à voix haute » sont celles où l’imam récite la Fātiḥa et la sourate de façon audible. Le vendredi, la prière du <b>Jumuʿa</b> (2 rakʿa, après un sermon) remplace Dhuhr pour les hommes qui la prient à la mosquée.","A <b>rakʿa</b> is a “unit” of prayer: standing, bowing, two prostrations. The rakʿa “aloud” are those where the imam recites the Fātiḥa and the surah audibly. On Friday, the <b>Jumuʿa</b> prayer (2 rakʿa, after a sermon) replaces Dhuhr for men who pray it at the mosque.")}</p>
  <p class="mu">${L("Les horaires exacts changent chaque jour selon le soleil et le lieu.","Exact times change every day with the sun and the place.")} <a href="#horaires">${L("Horaires des prières","Prayer times")} ›</a></p>

  <h2 id="p-cond">${L("Avant de prier","Before praying")}</h2>
  <ul class="pcond">
    <li><b>${L("Être pur","Be pure")}</b> — ${L("avoir fait ses ablutions (et le grand lavage s’il le faut).","have made ablution (and the full bath if needed).")} <a href="#ablutions">${L("Les ablutions","Ablution")} ›</a></li>
    <li><b>${L("Un lieu et des vêtements propres","A clean place and clean clothes")}</b> — ${L("sans impureté (urine, etc.) ; un tapis de prière aide.","free of impurity (urine, etc.); a prayer mat helps.")}</li>
    <li><b>${L("Couvrir le corps","Cover the body")}</b> — ${L("pour l’homme, au moins du nombril aux genoux (et les épaules) ; pour la femme, tout le corps sauf le visage et les mains.","for men, at least from navel to knees (and the shoulders); for women, the whole body except face and hands.")}</li>
    <li><b>${L("Se tourner vers la qibla","Face the qibla")}</b> — ${L("la direction de la Kaʿba, à La Mecque.","the direction of the Kaʿba, in Mecca.")}</li>
    <li><b>${L("Que l’heure soit entrée","The time must have come in")}</b> — ${L("chaque prière a son temps.","each prayer has its time.")}</li>
    <li><b>${L("L’intention","The intention")}</b> — ${L("dans le cœur : savoir quelle prière on accomplit. Elle ne se prononce pas à voix haute.","in the heart: knowing which prayer you are performing. It is not said aloud.")}</li>
  </ul>
  ${pq("« Allah n’accepte pas la prière sans purification. »","“Allah does not accept prayer without purification.”","Muslim 224")}

  <h2 id="p-pas">${L("La prière pas à pas (2 rakʿa, comme Fajr)","Prayer step by step (2 rakʿa, like Fajr)")}</h2>
  <ol class="pets">
    ${etape(1,L("Debout, le takbīr","Standing, the takbīr"),L("Debout face à la qibla, on lève les mains à hauteur des épaules (ou des oreilles) et l’on dit :","Standing towards the qibla, raise the hands to shoulder (or ear) height and say:"),dit("ٱللَّٰهُ أَكْبَرُ","Allāhu akbar","Allah est le plus grand","Allah is the Greatest")+`<p class="mu">${L("C’est l’entrée dans la prière : on ne parle plus, on ne regarde plus ailleurs. On pose ensuite la main droite sur la gauche, sur la poitrine (les malikites laissent souvent les bras le long du corps).","This is the entry into prayer: no more talking or looking around. Then place the right hand over the left, on the chest (Malikis often leave the arms at the sides).")}</p>`)}
    ${etape(2,L("L’ouverture, puis la Fātiḥa","The opening, then the Fātiḥa"),L("On peut dire l’invocation d’ouverture, puis la demande de protection, puis on récite la sourate al-Fātiḥa : sans elle, la rakʿa n’est pas valable. On dit ensuite « Āmīn ».","You may say the opening supplication, then seek refuge, then recite surah al-Fātiḥa: without it, the rakʿa is not valid. Then say “Āmīn”."),
      dit("سُبْحَانَكَ ٱللَّٰهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ ٱسْمُكَ، وَتَعَالَىٰ جَدُّكَ، وَلَا إِلَٰهَ غَيْرُكَ","Subḥānaka llāhumma wa bi-ḥamdik, wa tabāraka smuk, wa taʿālā jadduk, wa lā ilāha ghayruk","Gloire à Toi, ô Allah, et louange à Toi ; béni soit Ton nom, élevée Ta majesté ; il n’y a de dieu que Toi","Glory be to You, O Allah, and praise; blessed is Your name, exalted Your majesty; there is no god but You")
      +dit("أَعُوذُ بِٱللَّٰهِ مِنَ ٱلشَّيْطَانِ ٱلرَّجِيمِ","Aʿūdhu bi-llāhi mina sh-shayṭāni r-rajīm","Je me protège auprès d’Allah contre Satan le maudit","I seek refuge in Allah from the accursed Satan")
      +`<p class="mu">${L("Pas encore la Fātiḥa par cœur ?","Don’t know the Fātiḥa by heart yet?")} <a href="#s1">${L("L’écouter et l’apprendre","Listen and learn it")} ›</a></p>`)}
    ${etape(3,L("Une autre sourate","Another surah"),L("Dans les 2 premières rakʿa, on récite après la Fātiḥa une sourate ou quelques versets, par exemple al-Ikhlāṣ (112) ou al-Kawthar (108).","In the first 2 rakʿa, after the Fātiḥa recite a surah or a few verses, for example al-Ikhlāṣ (112) or al-Kawthar (108)."),`<p class="mu"><a href="#s112">${L("Sourate al-Ikhlāṣ","Surah al-Ikhlāṣ")} ›</a></p>`)}
    ${etape(4,L("L’inclinaison (rukūʿ)","Bowing (rukūʿ)"),L("On dit « Allāhu akbar » et l’on s’incline, le dos droit, les mains sur les genoux. On dit 3 fois :","Say “Allāhu akbar” and bow, back straight, hands on the knees. Say 3 times:"),dit("سُبْحَانَ رَبِّيَ ٱلْعَظِيمِ","Subḥāna rabbiya l-ʿaẓīm","Gloire à mon Seigneur, l’Immense","Glory be to my Lord, the Magnificent"))}
    ${etape(5,L("Le redressement","Rising"),L("On se relève en disant, puis une fois debout :","Rise while saying, then once standing:"),dit("سَمِعَ ٱللَّٰهُ لِمَنْ حَمِدَهُ","Samiʿa llāhu li-man ḥamidah","Allah entend celui qui Le loue","Allah hears whoever praises Him")+dit("رَبَّنَا وَلَكَ ٱلْحَمْدُ","Rabbanā wa laka l-ḥamd","Notre Seigneur, à Toi la louange","Our Lord, to You is the praise"))}
    ${etape(6,L("La prosternation (sujūd)","Prostration (sujūd)"),L("On dit « Allāhu akbar » et l’on se prosterne sur 7 os : le front avec le nez, les deux mains, les deux genoux, le bout des pieds. On dit 3 fois :","Say “Allāhu akbar” and prostrate on 7 bones: forehead with nose, both hands, both knees, the toes. Say 3 times:"),dit("سُبْحَانَ رَبِّيَ ٱلْأَعْلَىٰ","Subḥāna rabbiya l-aʿlā","Gloire à mon Seigneur, le Très-Haut","Glory be to my Lord, the Most High")+`<p class="mu">${L("C’est le moment où le serviteur est le plus proche de son Seigneur : on peut y invoquer beaucoup (Muslim 482).","This is when the servant is closest to his Lord: supplicate much in it (Muslim 482).")}</p>`)}
    ${etape(7,L("Assis entre les deux prosternations","Sitting between the two prostrations"),L("On se relève assis en disant « Allāhu akbar » et l’on dit :","Sit up saying “Allāhu akbar” and say:"),dit("رَبِّ ٱغْفِرْ لِي","Rabbi ghfir lī","Seigneur, pardonne-moi","My Lord, forgive me"))}
    ${etape(8,L("La deuxième prosternation","The second prostration"),L("Comme la première. La première rakʿa est finie : on se relève en disant « Allāhu akbar » et l’on refait les étapes 2 à 8 pour la deuxième rakʿa.","Like the first. The first rakʿa is done: stand up saying “Allāhu akbar” and repeat steps 2 to 8 for the second rakʿa."))}
    ${etape(9,L("Assis : le tashahhud","Sitting: the tashahhud"),L("Après la deuxième rakʿa, on reste assis et l’on récite l’attestation, l’index droit levé :","After the second rakʿa, stay seated and recite the testimony, right index finger raised:"),dit("ٱلتَّحِيَّاتُ لِلَّٰهِ وَٱلصَّلَوَاتُ وَٱلطَّيِّبَاتُ، ٱلسَّلَامُ عَلَيْكَ أَيُّهَا ٱلنَّبِيُّ وَرَحْمَةُ ٱللَّٰهِ وَبَرَكَاتُهُ، ٱلسَّلَامُ عَلَيْنَا وَعَلَىٰ عِبَادِ ٱللَّٰهِ ٱلصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا ٱللَّٰهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ","At-taḥiyyātu lillāhi waṣ-ṣalawātu waṭ-ṭayyibāt, as-salāmu ʿalayka ayyuha n-nabiyyu wa raḥmatu llāhi wa barakātuh, as-salāmu ʿalaynā wa ʿalā ʿibādi llāhi ṣ-ṣāliḥīn, ash-hadu an lā ilāha illa llāh, wa ash-hadu anna Muḥammadan ʿabduhu wa rasūluh","Les salutations, les prières et les bonnes choses sont à Allah. Paix sur toi, ô Prophète, ainsi que la miséricorde d’Allah et Ses bénédictions. Paix sur nous et sur les pieux serviteurs d’Allah. J’atteste qu’il n’y a de dieu qu’Allah et que Muḥammad est Son serviteur et Son messager.","Greetings, prayers and good things are for Allah. Peace be upon you, O Prophet, and Allah’s mercy and blessings. Peace be upon us and upon Allah’s righteous servants. I bear witness that there is no god but Allah and that Muḥammad is His servant and messenger.")
      +`<p class="mu">${L("Dans une prière de 3 ou 4 rakʿa, on s’arrête ici après la 2e rakʿa, puis on se relève pour la suite ; dans les rakʿa 3 et 4, on récite seulement la Fātiḥa.","In a prayer of 3 or 4 rakʿa, stop here after the 2nd rakʿa, then stand for the rest; in rakʿa 3 and 4, recite only the Fātiḥa.")}</p>`)}
    ${etape(10,L("La prière sur le Prophète ﷺ","Blessings on the Prophet ﷺ"),L("Au dernier tashahhud, on ajoute la prière abrahamique, puis on peut faire une invocation :","In the last tashahhud, add the Abrahamic prayer, then you may make a supplication:"),dit("ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، ٱللَّٰهُمَّ بَارِكْ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ","Allāhumma ṣalli ʿalā Muḥammad wa ʿalā āli Muḥammad, kamā ṣallayta ʿalā Ibrāhīm wa ʿalā āli Ibrāhīm, innaka ḥamīdun majīd. Allāhumma bārik ʿalā Muḥammad wa ʿalā āli Muḥammad, kamā bārakta ʿalā Ibrāhīm wa ʿalā āli Ibrāhīm, innaka ḥamīdun majīd","Ô Allah, prie sur Muḥammad et sur la famille de Muḥammad, comme Tu as prié sur Abraham et sur sa famille ; Tu es digne de louange et de gloire. Ô Allah, bénis Muḥammad et sa famille, comme Tu as béni Abraham et sa famille ; Tu es digne de louange et de gloire.","O Allah, send prayers upon Muḥammad and his family, as You sent prayers upon Abraham and his family; You are Praiseworthy, Glorious. O Allah, bless Muḥammad and his family, as You blessed Abraham and his family; You are Praiseworthy, Glorious."))}
    ${etape(11,L("Le salut final (taslīm)","The final greeting (taslīm)"),L("On tourne la tête à droite, puis à gauche, en disant chaque fois :","Turn the head to the right, then to the left, saying each time:"),dit("ٱلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ ٱللَّٰهِ","As-salāmu ʿalaykum wa raḥmatu llāh","Que la paix et la miséricorde d’Allah soient sur vous","Peace and Allah’s mercy be upon you")+`<p class="mu">${L("La prière est finie. Il est recommandé de dire ensuite 3 fois « Astaghfirullāh », puis 33 fois « Subḥāna llāh », 33 fois « Al-ḥamdu lillāh » et 33 fois « Allāhu akbar » (Muslim 591, 597).","The prayer is complete. It is recommended to then say “Astaghfirullāh” 3 times, then “Subḥāna llāh” 33 times, “Al-ḥamdu lillāh” 33 times and “Allāhu akbar” 33 times (Muslim 591, 597).")}</p>`)}
  </ol>
  ${pq("Le Prophète ﷺ a dit : « Priez comme vous m’avez vu prier. » Chaque geste vient de lui : on prie comme lui, pas selon son idée.","The Prophet ﷺ said: “Pray as you have seen me pray.” Every movement comes from him: we pray as he did, not as we imagine.","Bukhari 631")}

  <h2 id="p-sunna">${L("Les prières sunna (surérogatoires)","Sunna (voluntary) prayers")}</h2>
  <p>${L("En plus des 5 prières, le Prophète ﷺ en priait d’autres. Elles ne sont pas obligatoires, mais elles rapprochent d’Allah et comblent les manques des prières obligatoires. Allah dit dans un hadith : « Mon serviteur ne cesse de se rapprocher de Moi par les œuvres surérogatoires jusqu’à ce que Je l’aime » (Bukhari 6502).","Besides the 5 prayers, the Prophet ﷺ prayed others. They are not obligatory, but they bring one closer to Allah and make up for gaps in the obligatory prayers. Allah says in a hadith: “My servant keeps drawing closer to Me with voluntary deeds until I love him” (Bukhari 6502).")}</p>
  <div class="psun">${SUNNA().map(s=>`<section class="cadre psc"><h3>${A(s[0])}<span>${esc(s[1])}</span></h3><p>${esc(s[2])}</p>${pq(s[3],s[3],s[4])}</section>`).join("")}</div>
  ${note()}</div>`;
  app.innerHTML=h;
  // (le sommaire fait défiler la page sans changer l'adresse : un #p-… serait pris pour une autre page)
  app.querySelectorAll(".psom a").forEach(a=>a.onclick=e=>{e.preventDefault();const c=document.getElementById(a.getAttribute("href").slice(1));if(c)c.scrollIntoView({behavior:"smooth",block:"start"})});
}

/* ===================== les ablutions ===================== */
function ablutions(){
  app.innerHTML=`<div class="read prat">${tete("ٱلْوُضُوء","Les ablutions","Ablution")}
  <p class="intro">${L("Les ablutions (wuḍūʾ) sont le lavage de certaines parties du corps qui rend pur pour la prière, pour toucher le Coran et pour tourner autour de la Kaʿba. Elles prennent quelques minutes, avec un peu d’eau propre.","Ablution (wuḍūʾ) is the washing of certain parts of the body that makes one pure for prayer, for touching the Quran and for circling the Kaʿba. It takes a few minutes, with a little clean water.")}</p>
  ${pq("Allah dit : « Ô vous qui croyez, quand vous vous levez pour la prière, lavez vos visages et vos mains jusqu’aux coudes, passez les mains mouillées sur vos têtes, et lavez-vous les pieds jusqu’aux chevilles » (Coran 5:6). Le Prophète ﷺ a dit que la purification est la clé de la prière, et que les péchés s’en vont avec l’eau des ablutions, jusqu’à la dernière goutte.","Allah says: “O you who believe, when you rise for prayer, wash your faces and your hands up to the elbows, wipe your heads, and wash your feet up to the ankles” (Quran 5:6). The Prophet ﷺ said purification is the key to prayer, and sins leave with the water of ablution, down to the last drop.","Tirmidhi 3, Muslim 244")}
  <h2>${L("Pas à pas","Step by step")}</h2>
  <ol class="pets">
    ${etape(1,L("L’intention, puis « Bismillāh »","Intention, then “Bismillāh”"),L("Dans le cœur, l’intention de se purifier pour la prière ; puis on dit :","In the heart, the intention to purify oneself for prayer; then say:"),dit("بِسْمِ ٱللَّٰهِ","Bismillāh","Au nom d’Allah","In the name of Allah"))}
    ${etape(2,L("Les mains","The hands"),L("Laver les deux mains jusqu’aux poignets, 3 fois, en passant l’eau entre les doigts.","Wash both hands up to the wrists, 3 times, running water between the fingers."))}
    ${etape(3,L("La bouche","The mouth"),L("Prendre de l’eau dans la main droite, la tourner dans la bouche et la rejeter, 3 fois.","Take water in the right hand, rinse it around the mouth and spit it out, 3 times."))}
    ${etape(4,L("Le nez","The nose"),L("Aspirer un peu d’eau par le nez (main droite) et la rejeter (main gauche), 3 fois.","Sniff a little water into the nose (right hand) and blow it out (left hand), 3 times."))}
    ${etape(5,L("Le visage","The face"),L("Laver tout le visage, du haut du front au menton et d’une oreille à l’autre, 3 fois.","Wash the whole face, from the top of the forehead to the chin and from ear to ear, 3 times."))}
    ${etape(6,L("Les bras","The arms"),L("Laver le bras droit, du bout des doigts jusqu’au coude compris, 3 fois ; puis le bras gauche, 3 fois.","Wash the right arm, from the fingertips up to and including the elbow, 3 times; then the left arm, 3 times."))}
    ${etape(7,L("La tête","The head"),L("Passer les mains mouillées sur la tête, du front jusqu’à la nuque puis retour, une seule fois.","Wipe the wet hands over the head, from the forehead to the nape and back, once."))}
    ${etape(8,L("Les oreilles","The ears"),L("Avec la même eau, passer l’index dans l’oreille et le pouce derrière, une fois.","With the same water, wipe the inside of the ears with the index fingers and behind with the thumbs, once."))}
    ${etape(9,L("Les pieds","The feet"),L("Laver le pied droit jusqu’aux chevilles comprises, 3 fois, en passant entre les orteils ; puis le pied gauche, 3 fois.","Wash the right foot up to and including the ankle, 3 times, between the toes; then the left foot, 3 times."))}
    ${etape(10,L("L’invocation après","The supplication after"),L("À la fin, on dit :","At the end, say:"),dit("أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ","Ash-hadu an lā ilāha illa llāhu waḥdahu lā sharīka lah, wa ash-hadu anna Muḥammadan ʿabduhu wa rasūluh","J’atteste qu’il n’y a de dieu qu’Allah, Seul, sans associé, et que Muḥammad est Son serviteur et Son messager","I bear witness that there is no god but Allah alone, without partner, and that Muḥammad is His servant and messenger")+`<p class="mu">${L("Pour celui qui la dit, les 8 portes du Paradis s’ouvrent (Muslim 234).","For whoever says it, the 8 gates of Paradise are opened (Muslim 234).")}</p>`)}
  </ol>
  <p class="mu">${L("Laver une seule fois chaque partie suffit ; 3 fois est la sunna. On garde l’ordre, sans longue pause entre les étapes, et sans gaspiller l’eau.","Washing each part once is enough; 3 times is the sunna. Keep the order, without long pauses between steps, and without wasting water.")}</p>
  <h2>${L("Ce qui annule les ablutions","What breaks ablution")}</h2>
  <ul class="pcond">
    <li>${L("Ce qui sort par les voies naturelles : urine, selles, gaz.","What comes out of the natural passages: urine, stool, wind.")}</li>
    <li>${L("Le sommeil profond (allongé, où l’on perd conscience de ce qui se passe).","Deep sleep (lying down, losing awareness of what happens).")}</li>
    <li>${L("La perte de connaissance (évanouissement, ivresse).","Loss of consciousness (fainting, intoxication).")}</li>
    <li>${L("D’autres cas font l’objet d’avis différents selon les écoles (toucher ses parties intimes, manger de la viande de chameau…).","Other cases are subject to differing views between schools (touching one’s private parts, eating camel meat…).")}</li>
  </ul>
  <h2>${L("Le grand lavage et la purification sèche","The full bath and dry purification")}</h2>
  <p>${L("Après les rapports intimes, les règles ou les lochies, les ablutions ne suffisent pas : il faut le <b>grand lavage</b> (ghusl), c’est-à-dire laver tout le corps avec l’intention de se purifier (souvent en faisant d’abord les ablutions).","After intercourse, menstruation or postnatal bleeding, ablution is not enough: the <b>full bath</b> (ghusl) is required, washing the whole body with the intention of purification (often making ablution first).")}</p>
  <p>${L("Sans eau, ou si l’eau rend malade, on fait le <b>tayammum</b> : frapper légèrement de la terre propre (ou une pierre, du sable) avec les mains, puis les passer sur le visage et sur les mains (Coran 5:6).","Without water, or if water would cause harm, perform <b>tayammum</b>: lightly strike clean earth (or stone, sand) with the hands, then wipe the face and the hands (Quran 5:6).")}</p>
  <p><a class="ecgo" href="#priere">${L("Ensuite : la prière","Next: the prayer")} ›</a></p>
  ${note()}</div>`;
}

/* ===================== les horaires des prières (v272) =====================
   Le calcul se fait ici, dans le navigateur, d'après la position du soleil (formules astronomiques usuelles) : rien n'est envoyé,
   et ça marche hors ligne. Le lieu : « Me localiser » (le navigateur demande la permission ; la position reste ici) ou une ville
   cherchée (Open-Meteo : seul le nom tapé part). Réglages dans localStorage « nahja-horaires » :
   {lieu:{n,lat,lng,tz}, m (méthode, HM), asr (1 : avis majoritaire, 2 : hanafite), rap (minutes avant la prière, -1 : pas de rappel)}.
   Hautes latitudes (été en Europe du Nord) : si l'aube ou la nuit n'arrivent pas à l'angle choisi, la part de la nuit selon l'angle. */
const HK="nahja-horaires";
const HM={mwl:["Ligue islamique mondiale (18° / 17°)","Muslim World League (18° / 17°)",18,17],
  uoif:["France, UOIF (12° / 12°)","France, UOIF (12° / 12°)",12,12],
  isna:["Amérique du Nord, ISNA (15° / 15°)","North America, ISNA (15° / 15°)",15,15],
  egypte:["Égypte (19,5° / 17,5°)","Egypt (19.5° / 17.5°)",19.5,17.5],
  makkah:["La Mecque, Umm al-Qurā (18,5° / 90 min)","Makkah, Umm al-Qura (18.5° / 90 min)",18.5,"90"],
  karachi:["Karachi (18° / 18°)","Karachi (18° / 18°)",18,18]};
// k : clé ; nom ; nom arabe ; une prière ? (le lever du soleil n'en est pas une : il marque la fin du temps de l'aube)
const HN=[["f","Fajr","Fajr","ٱلْفَجْر",1],["r","Lever du soleil","Sunrise","ٱلشُّرُوق",0],["z","Dhuhr","Dhuhr","ٱلظُّهْر",1],
  ["a","ʿAsr","ʿAsr","ٱلْعَصْر",1],["m","Maghrib","Maghrib","ٱلْمَغْرِب",1],["i","ʿIshāʾ","ʿIshaʾ","ٱلْعِشَاء",1]];
const hReg=()=>{let o={};try{o=JSON.parse(localStorage.getItem(HK)||"{}")||{}}catch(e){}return Object.assign({m:"mwl",asr:1,rap:-1},o)};
const hSave=o=>{try{localStorage.setItem(HK,JSON.stringify(o))}catch(e){}};
// --- le soleil ---
const hRad=d=>d*Math.PI/180,hDeg=r=>r*180/Math.PI,hFx=(a,b)=>a-b*Math.floor(a/b);
const hSin=d=>Math.sin(hRad(d)),hCos=d=>Math.cos(hRad(d)),hTan=d=>Math.tan(hRad(d));
const hJul=(y,m,d)=>{if(m<=2){y--;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5};
const hSol=jd=>{const D=jd-2451545,g=hFx(357.529+.98560028*D,360),q=hFx(280.459+.98564736*D,360),l=hFx(q+1.915*hSin(g)+.02*hSin(2*g),360),e=23.439-.00000036*D;
  const ra=hFx(hDeg(Math.atan2(hCos(e)*hSin(l),hCos(l)))/15,24);return{dec:hDeg(Math.asin(hSin(e)*hSin(l))),eqt:q/15-ra}};
// décalage horaire (en heures) d'un fuseau, ce jour-là ; sans fuseau : celui de l'ordinateur
const hTz=(tz,y,m,d)=>{const loc=-new Date(y,m-1,d,12).getTimezoneOffset()/60;if(!tz)return loc;
  try{const u=Date.UTC(y,m-1,d,12),p=new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(new Date(u)),
    g=k=>+p.find(x=>x.type===k).value;return(Date.UTC(g("year"),g("month")-1,g("day"),g("hour"),g("minute"))-u)/36e5}catch(e){return loc}};
// les horaires d'un jour (heures décimales, à l'heure du lieu)
function hCalc(y,m,d,lieu,reg){
  const lat=lieu.lat,lng=lieu.lng,M=HM[reg.m]||HM.mwl,jd=hJul(y,m,d)-lng/(15*24);
  const midi=t=>hFx(12-hSol(jd+t).eqt,24);
  const angle=(a,t,avant)=>{const s=hSol(jd+t),c=(-hSin(a)-hSin(s.dec)*hSin(lat))/(hCos(s.dec)*hCos(lat));if(c<-1||c>1)return NaN;const T=hDeg(Math.acos(c))/15;return midi(t)+(avant?-T:T)};
  const asr=(f,t)=>{const dec=hSol(jd+t).dec;return angle(-hDeg(Math.atan(1/(f+hTan(Math.abs(lat-dec))))),t)};
  const ish=typeof M[3]==="number";let t={f:5,r:6,z:12,a:13,m:18,i:18};
  for(let k=0;k<2;k++){const p=x=>x/24,ok=(v,av)=>isNaN(v)?av:v;
    t={f:ok(angle(M[2],p(t.f),1),t.f),r:ok(angle(.833,p(t.r),1),t.r),z:midi(p(t.z)),a:ok(asr(reg.asr===2?2:1,p(t.a)),t.a),m:ok(angle(.833,p(t.m)),t.m),i:ish?ok(angle(M[3],p(t.i)),t.i):0}}
  const brut={f:angle(M[2],t.f/24,1),i:ish?angle(M[3],t.i/24):NaN};
  // hautes latitudes : l'aube au plus tôt (angle/60) de la nuit avant le lever ; la nuit au plus tard (angle/60) de la nuit après le coucher
  const nuit=hFx(t.r-t.m,24),part=a=>a/60*nuit;
  if(isNaN(brut.f)||hFx(t.r-t.f,24)>part(M[2]))t.f=t.r-part(M[2]);
  if(ish){if(isNaN(brut.i)||hFx(t.i-t.m,24)>part(M[3]))t.i=t.m+part(M[3])}else t.i=t.m+(+M[3])/60;
  const dz=hTz(lieu.tz,y,m,d)-lng/15;for(const k in t)t[k]+=dz;return t}
const hHH=h=>{if(isNaN(h))return"--:--";let n=Math.round(hFx(h,24)*60);if(n>=1440)n-=1440;return String(n/60|0).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
// l'heure qu'il est au lieu choisi (une date « murale » : ses heures sont celles du lieu)
const hMaintenant=lieu=>{const d=new Date();if(!lieu.tz)return d;try{const p=new Intl.DateTimeFormat("en-US",{timeZone:lieu.tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"}).formatToParts(d),
  g=k=>+p.find(x=>x.type===k).value;return new Date(g("year"),g("month")-1,g("day"),g("hour"),g("minute"),g("second"))}catch(e){return d}};
const hJour=(base,n)=>{const d=new Date(base.getFullYear(),base.getMonth(),base.getDate()+n);return[d.getFullYear(),d.getMonth()+1,d.getDate(),d]};
// la prochaine prière (aujourd'hui, ou le fajr de demain) et le temps qui reste
function hProchaine(lieu,reg){const now=hMaintenant(lieu),h=now.getHours()+now.getMinutes()/60+now.getSeconds()/3600,[y,m,d]=hJour(now,0),t=hCalc(y,m,d,lieu,reg);
  for(const n of HN)if(n[4]&&t[n[0]]>h)return{n,h:t[n[0]],reste:t[n[0]]-h,t};
  const[y2,m2,d2]=hJour(now,1),t2=hCalc(y2,m2,d2,lieu,reg);return{n:HN[0],h:t2.f,reste:24-h+t2.f,t,demain:1}}
const hReste=r=>{const mn=Math.max(0,Math.round(r*60)),hh=mn/60|0,m=mn%60;return hh?`${hh} h ${String(m).padStart(2,"0")}`:`${m} min`};
// --- les rappels : une notification avant chaque prière, tant que le site (ou l'appli) est ouvert ---
let hTim=[];
function rappels(){hTim.forEach(clearTimeout);hTim=[];const r=hReg();
  if(r.rap<0||!r.lieu||!("Notification" in window)||Notification.permission!=="granted")return;
  const now=hMaintenant(r.lieu);
  for(let k=0;k<2;k++){const[y,m,d]=hJour(now,k),t=hCalc(y,m,d,r.lieu,r),tz=hTz(r.lieu.tz,y,m,d);
    for(const n of HN){if(!n[4])continue;const quand=Date.UTC(y,m-1,d)+(t[n[0]]-tz)*36e5,dt=quand-r.rap*6e4-Date.now();
      if(dt>0&&dt<36*36e5)hTim.push(setTimeout(()=>{try{const nom=L(n[1],n[2]);new Notification(`${nom} · ${hHH(t[n[0]])}`,{body:r.rap?L(`${nom} dans ${r.rap} min.`,`${nom} in ${r.rap} min.`):L(`C’est l’heure de ${nom}.`,`It is time for ${nom}.`),icon:"icon.svg",tag:"nahja-"+n[0]})}catch(e){}},dt))}}
  hTim.push(setTimeout(rappels,12*36e5))}   // et on replanifie deux fois par jour
// --- la page ---
let hTick=0;
function horaires(){
  const r=hReg();clearInterval(hTick);
  app.innerHTML=`<div class="read prat">${tete("مَوَاقِيتُ ٱلصَّلَاة","Horaires des prières","Prayer times")}
  <div class="hzl"><span class="mu">${L("Lieu","Place")}</span><b id="hzn">${r.lieu?esc(r.lieu.n):L("à choisir","not set")}</b>
    <button type="button" class="hzb" id="hzgeo">${L("Me localiser","Locate me")}</button>
    <span class="hzch"><input id="hzq" type="search" placeholder="${L("Chercher une ville…","Search a city…")}" autocomplete="off" aria-label="${L("Chercher une ville","Search a city")}"><span class="hzres" id="hzres" hidden></span></span></div>
  <div id="hzc"></div>
  <details class="hzr"><summary>${L("Réglages du calcul","Calculation settings")}</summary>
    <label>${L("Méthode","Method")} <select id="hzm">${Object.entries(HM).map(([k,v])=>`<option value="${k}"${k===r.m?" selected":""}>${esc(L(v[0],v[1]))}</option>`).join("")}</select></label>
    <label>ʿAsr <select id="hza"><option value="1"${r.asr!==2?" selected":""}>${L("Avis majoritaire (Shāfiʿī, Mālikī, Ḥanbalī)","Majority (Shafiʿi, Maliki, Hanbali)")}</option><option value="2"${r.asr===2?" selected":""}>${L("Ḥanafī","Hanafi")}</option></select></label>
    <p class="mu">${L("Les degrés disent à quelle profondeur sous l’horizon est le soleil à l’aube (Fajr) et à la nuit (ʿIshāʾ). Votre mosquée suit peut-être une autre méthode, ou ajoute quelques minutes de précaution : en cas de doute, suivez-la.","The degrees say how deep below the horizon the sun is at dawn (Fajr) and nightfall (ʿIshaʾ). Your mosque may follow another method, or add a few minutes of caution: when in doubt, follow it.")}</p></details>
  <p class="mu note">${L("Calcul fait dans votre navigateur : votre position n’est envoyée nulle part. Villes : Open-Meteo (données GeoNames, CC BY 4.0).","Computed in your browser: your location is sent nowhere. Cities: Open-Meteo (GeoNames data, CC BY 4.0).")}</p></div>`;
  const met=lieu=>{const o=hReg();o.lieu=lieu;hSave(o);$("hzn").textContent=lieu.n;corps();rappels()};
  $("hzgeo").onclick=()=>{const b=$("hzgeo");if(!navigator.geolocation){b.textContent=L("Indisponible ici","Not available here");return}
    b.disabled=true;b.textContent=L("Recherche…","Locating…");
    navigator.geolocation.getCurrentPosition(p=>{b.disabled=false;b.textContent=L("Me localiser","Locate me");
      met({n:L("Ma position","My location")+` (${p.coords.latitude.toFixed(2)}, ${p.coords.longitude.toFixed(2)})`,lat:p.coords.latitude,lng:p.coords.longitude,tz:Intl.DateTimeFormat().resolvedOptions().timeZone})},
      ()=>{b.disabled=false;b.textContent=L("Refusé : cherchez votre ville","Denied: search your city")},{timeout:15000,maximumAge:36e5})};
  // la recherche d'une ville : on attend que la frappe s'arrête
  let att=0,nq=0;const q=$("hzq"),res=$("hzres");
  q.oninput=()=>{clearTimeout(att);const v=q.value.trim();if(v.length<2){res.hidden=true;return}
    att=setTimeout(async()=>{const id=++nq;try{const j=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v)}&count=6&language=${ST.lang==="en"?"en":"fr"}&format=json`).then(x=>{if(!x.ok)throw 0;return x.json()});
      if(id!==nq||!res.isConnected)return;const R=j.results||[];
      res.innerHTML=R.length?R.map((c,i)=>`<button type="button" data-i="${i}">${esc(c.name)} <small>${esc([c.admin1,c.country].filter(Boolean).join(", "))}</small></button>`).join(""):`<span class="mu">${L("Aucune ville trouvée","No city found")}</span>`;
      res.hidden=false;res.onclick=e=>{const b=e.target.closest("button");if(!b)return;const c=R[+b.dataset.i];res.hidden=true;q.value="";
        met({n:c.name+(c.country?", "+c.country:""),lat:c.latitude,lng:c.longitude,tz:c.timezone})}}
      catch(e){if(id===nq&&res.isConnected){res.innerHTML=`<span class="mu">${L("Recherche impossible (hors ligne ?) : essayez « Me localiser ».","Search failed (offline?): try “Locate me”.")}</span>`;res.hidden=false}}},350)};
  q.onkeydown=e=>{if(e.key==="Escape"){res.hidden=true;q.blur()}else if(e.key==="Enter"){const b=res.querySelector("button");if(b){e.preventDefault();b.click()}}};
  $("hzm").onchange=e=>{const o=hReg();o.m=e.target.value;hSave(o);corps();rappels()};
  $("hza").onchange=e=>{const o=hReg();o.asr=+e.target.value;hSave(o);corps();rappels()};
  corps();
  hTick=setInterval(()=>{if(!$("hzc")){clearInterval(hTick);return}const r=hReg();if(r.lieu)prochaine(r)},2e4);
  function prochaine(r){const p=hProchaine(r.lieu,r),el=$("hzp");if(!el)return;
    el.innerHTML=`<small>${L("Prochaine prière","Next prayer")}</small><span class="ar" lang="ar">${p.n[3]}</span><b>${L(p.n[1],p.n[2])}</b><span class="hzh">${hHH(p.h)}</span><span class="hzd">${L("dans","in")} ${hReste(p.reste)}${p.demain?" · "+L("demain","tomorrow"):""}</span>`;
    document.querySelectorAll(".hzj .hzk").forEach(c=>c.classList.toggle("on",!p.demain&&c.dataset.k===p.n[0]))}
  function corps(){const r=hReg(),c=$("hzc");if(!c)return;
    if(!r.lieu){c.innerHTML=`<div class="hzp hzvide"><b>${L("Où êtes-vous ?","Where are you?")}</b><span class="mu">${L("Touchez « Me localiser », ou cherchez votre ville : les horaires s’affichent aussitôt.","Press “Locate me”, or search your city: the times show at once.")}</span></div>`;return}
    const now=hMaintenant(r.lieu),[y,m,d]=hJour(now,0),t=hCalc(y,m,d,r.lieu,r),loc=ST.lang==="en"?"en-GB":"fr-FR";
    const sem=[...Array(7)].map((_,k)=>{const[y2,m2,d2,dt]=hJour(now,k),t2=k?hCalc(y2,m2,d2,r.lieu,r):t;
      return`<tr${k?"":' class="auj"'}><td>${esc(dt.toLocaleDateString(loc,{weekday:"short",day:"numeric",month:"short"}))}</td>${HN.map(n=>`<td${n[4]?"":' class="sec"'}>${hHH(t2[n[0]])}</td>`).join("")}</tr>`}).join("");
    c.innerHTML=`<div class="hzp" id="hzp"></div>
      <div class="hzj">${HN.map(n=>`<div class="hzk${n[4]?"":" sec"}" data-k="${n[0]}"><span class="ar" lang="ar">${n[3]}</span><b>${L(n[1],n[2])}</b><span class="hzh">${hHH(t[n[0]])}</span></div>`).join("")}</div>
      <div class="hzrap"><label>${L("Me prévenir","Remind me")} <select id="hzrp">${[[-1,L("non","no")],[0,L("à l’heure","on time")],[5,L("5 min avant","5 min before")],[10,L("10 min avant","10 min before")],[15,L("15 min avant","15 min before")],[30,L("30 min avant","30 min before")]].map(([v,t])=>`<option value="${v}"${v===r.rap?" selected":""}>${t}</option>`).join("")}</select></label>
        <span class="mu" id="hzrm">${L("Le rappel arrive tant que NAHJĀ est ouvert (onglet ou appli).","The reminder comes while NAHJĀ is open (tab or app).")}</span></div>
      <h2>${L("Les 7 prochains jours","The next 7 days")}</h2>
      <table class="hzs"><thead><tr><th></th>${HN.map(n=>`<th${n[4]?"":' class="sec"'}>${L(n[1],n[2])}</th>`).join("")}</tr></thead><tbody>${sem}</tbody></table>`;
    $("hzrp").onchange=async e=>{const o=hReg();o.rap=+e.target.value;hSave(o);const msg=$("hzrm");
      if(o.rap>=0&&"Notification" in window&&Notification.permission==="default"){try{await Notification.requestPermission()}catch(x){}}
      if(o.rap>=0&&(!("Notification" in window)||Notification.permission!=="granted"))msg.textContent=L("Les notifications sont bloquées : autorisez-les pour ce site dans le navigateur.","Notifications are blocked: allow them for this site in the browser.");
      rappels()};
    prochaine(r)}
}

/* ===================== une liste à apprendre (noms d'Allah, mots du Coran) =====================
   Une recherche (sans tenir compte des accents ni des voyelles arabes), et le mode « Apprendre » : le sens est caché,
   on touche une carte pour le voir, et « Je le sais » la range parmi les acquis (localStorage, par liste).
   En bas de chaque carte (v314) : écouter le mot, le dire et être corrigé (microMot, index.html ; reciter.js, partie 10). */
const plat=s=>(s||"").normalize("NFD").replace(/[̀-ًͯ-ٰٟۖ-ۭ]/g,"").replace(/[ʿʾ’'\-·]/g,"").replace(/[أإآٱ]/g,"ا").toLowerCase();
/* (v314) écouter un mot : L ses sons, l'un après l'autre ; un son = [adresse, seconde où l'on coupe (0 : jusqu'au bout)]. Par wa, l'audio des mots d'index.html : le micro de « Réciter » se tait
   pendant qu'il joue, et quitter la page l'arrête. Un deuxième appui arrête. rate : le son n'est pas venu */
let JOUE=null;   // {b le bouton, t l'attente avant le son suivant, fini}
const tais=()=>{const j=JOUE;JOUE=null;if(!j)return;clearTimeout(j.t);j.b.dataset.e="";wa.pause()};
function ecoute(b,L,rate){const encore=JOUE&&JOUE.b===b;tais();if(encore)return;au.pause();for(const[u]of L.slice(1)){const a=new Audio;a.preload="auto";a.src=u}
  const j=JOUE={b,t:0,fini:null},suite=i=>{if(JOUE!==j)return;if(i>=L.length||!b.isConnected)return tais();const[u,fin]=L[i];j.t=0;j.fini=()=>{j.t=setTimeout(()=>suite(i+1),200)};wa.onloadedmetadata=null;wa.src=u;
    const voit=()=>{if(JOUE!==j||wa.paused)return;if(wa.currentTime<fin)return requestAnimationFrame(voit);wa.pause();j.fini()};
    wa.play().then(()=>{if(fin)voit()},e=>{if(JOUE===j&&e.name!=="AbortError"){tais();rate()}})};
  b.dataset.e="joue";suite(0)}
wa.addEventListener("ended",()=>{if(JOUE&&!JOUE.t&&JOUE.fini)JOUE.fini()});
wa.addEventListener("pause",()=>{if(JOUE&&!JOUE.t&&wa.paused&&!wa.ended)tais()});   // (arrêté d'ailleurs)
function liste(o){   // o : {cle, ar, fr, en, intro (html), items:[{n, ar, tr, sens, plus, sons (voir ecoute), dit (le mot pour le micro, voir REC.mot)}], ph}
  let su;try{su=new Set(JSON.parse(localStorage.getItem(o.cle)||"[]"))}catch(e){su=new Set}
  const garde=()=>{try{localStorage.setItem(o.cle,JSON.stringify([...su]))}catch(e){}};
  let app_=false,vus=new Set,mic=null;   // mic : la carte où l'on a parlé en dernier
  const RATE=L("Son introuvable. Vérifiez votre connexion.","Sound not found. Check your connection."),svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,bt=(c,t,d)=>`<button type="button" class="${c}" title="${t}" aria-label="${t}">${d}</button>`;
  const DIS=`<div class="dis">${bt("pso",L("Écouter","Listen"),svg('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>'))}<div class="dism" role="status" hidden></div>${bt("disb",L("Dire ce mot","Say this word"),"<i></i>"+svg('<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4"/>'))}<div class="disd" role="status" hidden></div></div>`;
  app.innerHTML=`<div class="wrap prat plst">${tete(o.ar,o.fr,o.en)}${o.intro}
    <div class="pout"><input id="q" type="search" placeholder="${esc(o.ph)}" autocomplete="off" aria-label="${esc(o.ph)}">
    <div class="pbar"><button class="ptg" id="papp" type="button" role="switch" aria-checked="false"><span class="sw" aria-hidden="true"></span>${L("Apprendre : cacher le sens","Learn: hide the meaning")}</button><span class="pcpt" id="pcpt"></span></div></div>
    <div class="cadre lstf"><div class="pgr" id="pgr"></div></div></div>`;
  const cpt=()=>{$("pcpt").textContent=L(`${su.size} / ${o.items.length} appris`,`${su.size} / ${o.items.length} learned`)};
  const draw=q=>{const f=plat(q.trim());tais();if(mic){finMicro();mic=null}
    const r=o.items.filter(x=>!f||[x.n,x.ar,x.tr,x.sens].some(v=>plat(String(v)).includes(f)));
    $("pgr").innerHTML=r.map(x=>`<div class="pcar${su.has(x.n)?" su":""}${vus.has(x.n)?" vu":""}" data-n="${x.n}"><b class="pnr">${x.n}</b>${A(x.ar,"par")}<i class="ptr">${esc(x.tr)}</i><span class="psn">${esc(x.sens)}</span>${x.plus||""}${DIS}<button class="psu" type="button" aria-pressed="${su.has(x.n)}" title="${L("Je le sais","I know it")}" aria-label="${L("Je le sais","I know it")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>`).join("")
      ||`<p class="qmsg">${L("Rien ne correspond.","Nothing matches.")}</p>`};
  $("q").oninput=e=>draw(e.target.value);
  $("papp").onclick=()=>{app_=!app_;vus.clear();$("papp").classList.toggle("on",app_);$("papp").setAttribute("aria-checked",app_);$("pgr").classList.toggle("cach",app_);draw($("q").value)};
  $("pgr").onclick=e=>{const c=e.target.closest(".pcar");if(!c)return;const n=isNaN(+c.dataset.n)?c.dataset.n:+c.dataset.n;
    if(e.target.closest(".psu")){su.has(n)?su.delete(n):su.add(n);garde();c.classList.toggle("su",su.has(n));e.target.closest(".psu").setAttribute("aria-pressed",su.has(n));cpt();return}
    const z=e.target.closest(".dis");if(z){const b=e.target.closest(".pso,.disb"),x=o.items.find(x=>x.n===n),d=z.querySelector(".disd");if(!b)return;if(d.textContent===RATE)d.hidden=!(d.textContent="");
      if(b.className==="disb"){tais();mic=z;microMot(z,{...x.dit,ou:c.querySelector(".par")})}
      else{if(mic&&mic!==z){finMicro();mic=null}ecoute(b,x.sons,()=>{d.textContent=RATE;d.hidden=false;d.dataset.t="non"})}return}
    if(app_){vus.has(n)?vus.delete(n):vus.add(n);c.classList.toggle("vu",vus.has(n))}};
  draw("");cpt();chargeREC().catch(()=>{});   // (le script du micro, léger ; ses oreilles, au premier appui)
}

/* ===================== les noms d'Allah ===================== */
// la liste la plus répandue (rapportée par at-Tirmidhî) : arabe | lecture | français | anglais
const NOMS=`ٱلرَّحْمَٰن|ar-Raḥmān|Le Tout Miséricordieux|The Most Merciful
ٱلرَّحِيم|ar-Raḥīm|Le Très Miséricordieux|The Especially Merciful
ٱلْمَلِك|al-Malik|Le Roi|The King
ٱلْقُدُّوس|al-Quddūs|Le Pur, le Saint|The Most Holy
ٱلسَّلَام|as-Salām|La Paix, Celui qui est exempt de tout défaut|The Source of Peace
ٱلْمُؤْمِن|al-Muʾmin|Celui qui rassure, qui accorde la sécurité|The Granter of Security
ٱلْمُهَيْمِن|al-Muhaymin|Celui qui veille sur tout|The Guardian
ٱلْعَزِيز|al-ʿAzīz|Le Tout-Puissant, l’Invincible|The Almighty
ٱلْجَبَّار|al-Jabbār|Le Contraignant, Celui qui répare|The Compeller
ٱلْمُتَكَبِّر|al-Mutakabbir|Le Suprême dans Sa grandeur|The Supreme
ٱلْخَالِق|al-Khāliq|Le Créateur|The Creator
ٱلْبَارِئ|al-Bāriʾ|Celui qui donne l’existence|The Maker
ٱلْمُصَوِّر|al-Muṣawwir|Celui qui donne forme|The Fashioner
ٱلْغَفَّار|al-Ghaffār|Celui qui pardonne sans cesse|The Ever-Forgiving
ٱلْقَهَّار|al-Qahhār|Le Dominateur suprême|The Subduer
ٱلْوَهَّاب|al-Wahhāb|Le Donateur généreux|The Bestower
ٱلرَّزَّاق|ar-Razzāq|Celui qui pourvoit à tout|The Provider
ٱلْفَتَّاح|al-Fattāḥ|Celui qui ouvre, le Juge|The Opener
ٱلْعَلِيم|al-ʿAlīm|L’Omniscient|The All-Knowing
ٱلْقَابِض|al-Qābiḍ|Celui qui restreint|The Withholder
ٱلْبَاسِط|al-Bāsiṭ|Celui qui étend Ses dons|The Extender
ٱلْخَافِض|al-Khāfiḍ|Celui qui abaisse|The Abaser
ٱلرَّافِع|ar-Rāfiʿ|Celui qui élève|The Exalter
ٱلْمُعِزّ|al-Muʿizz|Celui qui honore|The Giver of Honour
ٱلْمُذِلّ|al-Mudhill|Celui qui humilie|The Giver of Humiliation
ٱلسَّمِيع|as-Samīʿ|Celui qui entend tout|The All-Hearing
ٱلْبَصِير|al-Baṣīr|Celui qui voit tout|The All-Seeing
ٱلْحَكَم|al-Ḥakam|Le Juge|The Judge
ٱلْعَدْل|al-ʿAdl|Le Juste|The Just
ٱللَّطِيف|al-Laṭīf|Le Subtil, le Bienveillant|The Subtle, the Kind
ٱلْخَبِير|al-Khabīr|Celui qui est parfaitement informé|The All-Aware
ٱلْحَلِيم|al-Ḥalīm|Le Longanime, qui ne se hâte pas de punir|The Forbearing
ٱلْعَظِيم|al-ʿAẓīm|L’Immense|The Magnificent
ٱلْغَفُور|al-Ghafūr|Le Pardonneur|The All-Forgiving
ٱلشَّكُور|ash-Shakūr|Le Reconnaissant, qui récompense largement|The Appreciative
ٱلْعَلِيّ|al-ʿAliyy|Le Très-Haut|The Most High
ٱلْكَبِير|al-Kabīr|Le Très-Grand|The Most Great
ٱلْحَفِيظ|al-Ḥafīẓ|Le Gardien, qui préserve|The Preserver
ٱلْمُقِيت|al-Muqīt|Celui qui nourrit et maintient|The Sustainer
ٱلْحَسِيب|al-Ḥasīb|Celui qui suffit, qui tient les comptes|The Reckoner
ٱلْجَلِيل|al-Jalīl|Le Majestueux|The Majestic
ٱلْكَرِيم|al-Karīm|Le Généreux, le Noble|The Most Generous
ٱلرَّقِيب|ar-Raqīb|L’Observateur vigilant|The Watchful
ٱلْمُجِيب|al-Mujīb|Celui qui exauce|The Responsive
ٱلْوَاسِع|al-Wāsiʿ|Celui dont la grâce embrasse tout|The All-Encompassing
ٱلْحَكِيم|al-Ḥakīm|Le Sage|The Wise
ٱلْوَدُود|al-Wadūd|Le Bien-Aimant|The Most Loving
ٱلْمَجِيد|al-Majīd|Le Glorieux|The Glorious
ٱلْبَاعِث|al-Bāʿith|Celui qui ressuscite|The Resurrector
ٱلشَّهِيد|ash-Shahīd|Le Témoin de toute chose|The Witness
ٱلْحَقّ|al-Ḥaqq|La Vérité|The Truth
ٱلْوَكِيل|al-Wakīl|Le Garant, à qui l’on s’en remet|The Trustee
ٱلْقَوِيّ|al-Qawiyy|Le Fort|The Strong
ٱلْمَتِين|al-Matīn|L’Inébranlable|The Firm
ٱلْوَلِيّ|al-Waliyy|Le Protecteur, l’Allié|The Protecting Friend
ٱلْحَمِيد|al-Ḥamīd|Le Digne de louange|The Praiseworthy
ٱلْمُحْصِي|al-Muḥṣī|Celui qui dénombre toute chose|The All-Counting
ٱلْمُبْدِئ|al-Mubdiʾ|Celui qui crée une première fois|The Originator
ٱلْمُعِيد|al-Muʿīd|Celui qui ramène à la vie|The Restorer
ٱلْمُحْيِي|al-Muḥyī|Celui qui donne la vie|The Giver of Life
ٱلْمُمِيت|al-Mumīt|Celui qui donne la mort|The Taker of Life
ٱلْحَيّ|al-Ḥayy|Le Vivant|The Ever-Living
ٱلْقَيُّوم|al-Qayyūm|Celui qui subsiste par Lui-même et fait tout subsister|The Self-Subsisting
ٱلْوَاجِد|al-Wājid|Celui à qui rien ne manque|The Finder
ٱلْمَاجِد|al-Mājid|Le Noble, l’Illustre|The Illustrious
ٱلْوَاحِد|al-Wāḥid|L’Unique|The One
ٱلْأَحَد|al-Aḥad|L’Un, sans pareil|The Unique
ٱلصَّمَد|aṣ-Ṣamad|L’Absolu, dont tout dépend|The Eternal Refuge
ٱلْقَادِر|al-Qādir|Celui qui peut tout|The Able
ٱلْمُقْتَدِر|al-Muqtadir|Le Tout-Puissant|The All-Powerful
ٱلْمُقَدِّم|al-Muqaddim|Celui qui fait avancer|The Expediter
ٱلْمُؤَخِّر|al-Muʾakhkhir|Celui qui fait reculer|The Delayer
ٱلْأَوَّل|al-Awwal|Le Premier, sans commencement|The First
ٱلْآخِر|al-Ākhir|Le Dernier, sans fin|The Last
ٱلظَّاهِر|aẓ-Ẓāhir|L’Apparent, au-dessus de tout|The Manifest
ٱلْبَاطِن|al-Bāṭin|Le Caché, proche de tout|The Hidden
ٱلْوَالِي|al-Wālī|Le Maître de toute chose|The Governor
ٱلْمُتَعَال|al-Mutaʿāl|Le Très-Élevé|The Most Exalted
ٱلْبَرّ|al-Barr|Le Bienfaisant|The Source of Goodness
ٱلتَّوَّاب|at-Tawwāb|Celui qui accueille le repentir|The Accepter of Repentance
ٱلْمُنْتَقِم|al-Muntaqim|Celui qui châtie les injustes|The Avenger
ٱلْعَفُوّ|al-ʿAfuww|Celui qui efface les fautes|The Pardoner
ٱلرَّؤُوف|ar-Raʾūf|Le Plein de bonté|The Most Kind
مَالِكُ ٱلْمُلْك|Mālik al-Mulk|Le Possesseur de la royauté|Owner of All Sovereignty
ذُو ٱلْجَلَالِ وَٱلْإِكْرَام|Dhū l-Jalāli wa l-Ikrām|Le Détenteur de la majesté et de la générosité|Lord of Majesty and Generosity
ٱلْمُقْسِط|al-Muqsiṭ|L’Équitable|The Equitable
ٱلْجَامِع|al-Jāmiʿ|Celui qui rassemble|The Gatherer
ٱلْغَنِيّ|al-Ghaniyy|Celui qui se suffit à Lui-même|The Self-Sufficient
ٱلْمُغْنِي|al-Mughnī|Celui qui enrichit|The Enricher
ٱلْمَانِع|al-Māniʿ|Celui qui retient|The Preventer
ٱلضَّارّ|aḍ-Ḍārr|Celui qui éprouve par le mal|The Distresser
ٱلنَّافِع|an-Nāfiʿ|Celui qui accorde le bien|The Benefactor
ٱلنُّور|an-Nūr|La Lumière|The Light
ٱلْهَادِي|al-Hādī|Le Guide|The Guide
ٱلْبَدِيع|al-Badīʿ|Celui qui crée sans modèle|The Incomparable Originator
ٱلْبَاقِي|al-Bāqī|Celui qui demeure|The Everlasting
ٱلْوَارِث|al-Wārith|L’Héritier de toute chose|The Inheritor
ٱلرَّشِيد|ar-Rashīd|Celui qui guide vers la droiture|The Guide to the Right Path
ٱلصَّبُور|aṣ-Ṣabūr|Le Patient|The Most Patient`;
function noms(){
  liste({cle:"nahja-noms-su",ar:"أَسْمَاءُ ٱللَّٰهِ ٱلْحُسْنَىٰ",fr:"Les 99 noms d’Allah",en:"The 99 Names of Allah",ph:L("Un nom, son sens ou son numéro","A name, its meaning or its number"),
    intro:`<p class="intro">${L("Allah dit : « À Allah les plus beaux noms : invoquez-Le par eux » (Coran 7:180). Le Prophète ﷺ a dit : « Allah a 99 noms, cent moins un ; celui qui les dénombre entrera au Paradis. » Les dénombrer, c’est les apprendre, en comprendre le sens et vivre selon eux.","Allah says: “To Allah belong the most beautiful names, so call upon Him by them” (Quran 7:180). The Prophet ﷺ said: “Allah has 99 names, one hundred less one; whoever enumerates them will enter Paradise.” To enumerate them is to learn them, understand their meaning and live by them.")} <small class="mu">(Bukhari 2736, Muslim 2677)</small></p>
      <p class="mu">${L("La liste ci-dessous est la plus répandue (rapportée par at-Tirmidhî) ; d’autres noms se trouvent dans le Coran et la Sunna.","The list below is the most widespread (reported by at-Tirmidhī); other names are found in the Quran and the Sunna.")}</p>`,
    items:NOMS.split("\n").map((l,i)=>{const[ar,tr,fr,en]=l.split("|");return{n:i+1,ar,tr,sens:L(fr,en),sons:[[`audio/noms/${String(i+1).padStart(2,"0")}.mp3`,0]],dit:{t:ar}}})});
}

/* ===================== les 50 mots les plus écrits du Coran =====================
   Comptés dans le texte du Coran (Quran.com, écriture simple, 6 236 versets) : le mot tel qu'il est écrit, seul,
   sans « و » (et) ni « ف » (alors) collés devant. arabe | lecture | français | anglais | nombre | où l'entendre dans le Coran (sourate:verset:mot, une place par lecture ;
   choisies à l'oreille des deux modèles de « Réciter », la plus nette : outils/vocabulaire/LISEZMOI.md). « يَا » est toujours collé à un nom : on n'en joue que le début (0,61 s de « يَـٰقَوْمِ ») */
const MOTS=`مِنْ / مَنْ|min / man|de, parmi / qui, celui qui|from, of / who|2763|10:22:37 28:56:4
ٱللَّٰه|Allāh|Allah|Allah|2155|30:29:12
إِنَّ / أَنْ / إِنْ|inna / an / in|certes / que / si|indeed / that / if|1605|3:116:1 10:2:4 53:23:1
فِي|fī|dans|in|1185|3:154:70
مَا|mā|ce que / ne… pas|what / not|1010|3:67:1
لَا|lā|non, ne… pas|no, not|812|3:88:3
ٱلَّذِينَ|alladhīna|ceux qui|those who|810|3:22:2
إِلَّا|illā|sauf, si ce n’est|except, but|763|10:72:9
عَلَىٰ|ʿalā|sur|on, upon|670|58:6:12
قَالَ|qāla|il a dit|he said|416|7:156:12
إِلَىٰ|ilā|vers|to, towards|405|10:25:3
لَهُمْ|lahum|à eux, pour eux|for them|373|4:157:16
يَا|yā|ô (pour appeler)|O (calling)|350|2:54:5:.61
ثُمَّ|thumma|puis|then|340|32:11:8
لَكُمْ|lakum|à vous, pour vous|for you|337|33:49:14
كَانَ|kāna|il était|he was|333|4:6:21
بِهِ|bihi|par lui, en lui|with it, in it|327|14:18:8
قُلْ|qul|dis !|say!|294|49:16:1
ٱلْأَرْض|al-arḍ|la terre|the earth|287|5:33:24
ذَٰلِكَ|dhālika|cela|that|280|3:89:6
أَوْ|aw|ou|or|280|24:40:1
لَهُ|lahu|à lui, pour lui|for him|275|78:38:11
ٱلَّذِي|alladhī|celui qui|he who|268|40:77:9
هُوَ|huwa|il, lui|he|265|4:87:5
آمَنُوا|āmanū|ils ont cru|they believed|263|38:28:4
هُمْ|hum|ils, eux|they|261|2:86:12
قَالُوا|qālū|ils ont dit|they said|250|8:32:2
كُلّ|kull|tout, chaque|all, every|245|23:53:5
فِيهَا|fīhā|dedans, y|in it|241|3:136:12
كَانُوا|kānū|ils étaient|they were|229|5:79:1
عَنْ|ʿan|de, au sujet de|from, about|223|24:63:19
أَنَا / إِنَّا|anā / innā|moi / certes Nous|I / indeed We|222|12:108:9 32:14:7
إِذَا|idhā|quand, lorsque|when|221|4:77:17
رَبُّكَ|rabbuka|ton Seigneur|your Lord|220|6:158:9
يَوْم|yawm|jour|day|217|18:19:15
عَلَيْهِمْ|ʿalayhim|sur eux|upon them|214|15:74:5
هَٰذَا|hādhā|ceci|this|190|14:35:6
شَيْء|shayʾ|chose|thing|190|3:154:28
كَفَرُوا|kafarū|ils ont mécru|they disbelieved|189|8:36:3
كُنْتُمْ|kuntum|vous étiez|you were|188|49:17:18
ٱلنَّاس|an-nās|les gens|the people|182|114:2:2
ٱلسَّمَاوَات|as-samāwāt|les cieux|the heavens|182|2:116:10
لَمْ|lam|ne… pas (passé)|did not|178|23:69:2
إِنَّهُ|innahu|certes il|indeed he|170|28:53:7
إِذْ|idh|lorsque (autrefois)|when (in the past)|165|48:26:1
عَلَيْكُمْ|ʿalaykum|sur vous|upon you|164|2:187:21
ٱلْكِتَاب|al-kitāb|le Livre|the Book|163|13:43:15
مِنْهُمْ|minhum|d’entre eux|among them|153|15:79:2
عَذَاب|ʿadhāb|châtiment|punishment|150|38:8:15
أَيُّهَا|ayyuhā|ô (vous)|O (you)|150|56:51:3`;
function mots(){
  const M=MOTS.split("\n").map((l,i)=>{const[ar,tr,fr,en,n,ou]=l.split("|"),P=ou.split(" ").map(p=>p.split(":")),nu=/[ءأإؤئبةت-غف-ه]\u0651?$/.test(ar),   // nu : montré sans sa voyelle de fin
      lus=P.map(([s,a,p,fin])=>fin?{t:ar}:{s:+s,a:+a,p:+p,nu});return{n:i+1,ar,tr,sens:L(fr,en),f:+n,dit:lus[1]?{lus}:lus[0],sons:P.map(([s,a,p,fin])=>[WB+"wbw/"+[s,a,p].map(x=>x.padStart(3,"0")).join("_")+".mp3",+fin||0])}}),mx=M[0].f;
  M.forEach(x=>x.plus=`<span class="pfq" title="${L(`écrit ${x.f} fois`,`written ${x.f} times`)}"><i style="width:${(x.f/mx*100).toFixed(1)}%"></i><small>${x.f.toLocaleString(L("fr","en"))} ${L("fois","times")}</small></span>`);
  liste({cle:"nahja-mots-su",ar:"كَلِمَاتُ ٱلْقُرْآن",fr:"Les 50 mots les plus fréquents du Coran",en:"The 50 most frequent words of the Quran",ph:L("Un mot, son sens ou son rang","A word, its meaning or its rank"),
    intro:`<p class="intro">${L("Ces 50 mots sont ceux qu’on lit le plus souvent dans le Coran : à eux seuls, ils font plus d’un mot sur quatre du texte (21 673 sur 77 797). Les connaître, c’est déjà reconnaître une bonne partie de chaque page.","These 50 words are the ones read most often in the Quran: on their own they make up more than one word in four of the text (21,673 of 77,797). Knowing them means already recognising a good part of every page.")}</p>
      <p class="mu">${L("Comptés dans le texte du Coran (6 236 versets), tels qu’ils sont écrits, sans « و » (et) ni « ف » (alors) collés devant. Un même mot écrit peut se lire de plusieurs façons : elles sont données ensemble.","Counted in the Quran’s text (6,236 verses), as written, without “و” (and) or “ف” (so) attached in front. One written word can be read in several ways: they are given together.")}</p>`,
    items:M});
}

window.PRAT={priere,ablutions,horaires,noms,mots,rappels};
})();
