/* ===================== DONNÉES DU JEU ===================== */
const PACKS = {
  coiffure: {
    id: 'coiffure', nom: 'Salon de coiffure', court: 'Coiffure', simple: false, couleur: '#d6336c',
    lieu: 'salon', clients: 'clientes', metierSal: 'coiffeur·se',
    prestations: [
      { k: 'cf', nom: 'Coupe femme', min: 45, mat: 3, ref: 32, base: 36 },
      { k: 'co', nom: 'Couleur', min: 90, mat: 14, ref: 60, base: 16 },
      { k: 'ch', nom: 'Coupe homme', min: 25, mat: 1.5, ref: 20, base: 28 }
    ],
    salaire: 12.5, fixes: 550, nbSal: 2, tresor: 2000,
    fixesDetail: 'loyer, énergie, assurance, matériel'
  },
  esthetique: {
    id: 'esthetique', nom: "Institut d'esthétique", court: 'Esthétique', simple: false, couleur: '#7048e8',
    lieu: 'institut', clients: 'clientes', metierSal: 'esthéticien·ne',
    prestations: [
      { k: 'sv', nom: 'Soin du visage', min: 60, mat: 9, ref: 55, base: 25 },
      { k: 'ep', nom: 'Épilation jambes', min: 40, mat: 4, ref: 30, base: 30 },
      { k: 'ma', nom: 'Manucure', min: 40, mat: 5, ref: 28, base: 23 }
    ],
    salaire: 12.5, fixes: 600, nbSal: 2, tresor: 2000,
    fixesDetail: 'loyer, énergie, assurance, cabines'
  },
  prothese: {
    id: 'prothese', nom: 'Laboratoire de prothèse dentaire', court: 'Prothèse', simple: true, couleur: '#1c7ed6',
    lieu: 'laboratoire', clients: 'commandes', metierSal: 'prothésiste',
    prestations: [{ k: 'cr', nom: 'Couronne céramique', min: 150, mat: 40, ref: 160, base: 25 }],
    salaire: 14, fixes: 700, nbSal: 2, tresor: 2500,
    fixesDetail: 'loyer, four, matériel, énergie'
  },
  assp: {
    id: 'assp', nom: "Service d'aide à domicile", court: 'ASSP', simple: true, couleur: '#2b8a3e',
    lieu: 'service', clients: 'heures demandées', metierSal: 'aide à domicile',
    prestations: [{ k: 'ad', nom: "Heure d'aide à domicile", min: 75, mat: 1.5, ref: 28, base: 75, note: '1 h facturée = 1 h 15 de travail avec le trajet' }],
    salaire: 12.2, fixes: 120, nbSal: 3, tresor: 1500,
    fixesDetail: 'bureau, téléphone, assurance'
  },
  aepa: {
    id: 'aepa', nom: 'Micro-crèche', court: 'AEPA', simple: true, couleur: '#e8590c',
    lieu: 'micro-crèche', clients: 'journées-enfant', metierSal: 'auxiliaire',
    prestations: [{ k: 'je', nom: "Journée d'accueil d'un enfant", min: 120, mat: 5, ref: 55, base: 46, note: '1 adulte pour 5 enfants sur 10 h' }],
    salaire: 12.2, fixes: 400, nbSal: 3, tresor: 2000,
    fixesDetail: 'loyer, repas, jeux, assurance'
  }
};

const PRENOMS = ['Inès','Sarah','Léa','Yasmine','Camille','Manon','Nora','Chloé','Amina','Jade','Lina','Emma','Kenza','Clara','Maëlys','Anaïs','Fatou','Océane','Julie','Sofia','Lucas','Mehdi','Hugo','Rayan','Thomas','Karim','Enzo','Noah','Adam','Bilal','Mathis','Samir','Rose','Aya','Zoé','Lou','Nadia','Ilyes','Théo','Salomé'];
const NOMS = ['Martin','Benali','Diallo','Petit','Moreau','Haddad','Leroy','Traoré','Garcia','Rousseau','Mercier','Lopez','Fontaine','Chevalier','Nguyen','Robin','Gauthier','Perrin','Ndiaye','Morel'];
const SOUHAITS = {
  salaire: 'être mieux payé·e', formation: 'se former et progresser',
  reconnaissance: 'être reconnu·e pour son travail', horaires: 'avoir des horaires plus calmes'
};

const SCENARIOS = [
  { id: 'croissance', nom: 'Quartier en plein essor', courbe: [1, 1.04, 1.09, 1.14, 1.18, 1.22, 1.25, 1.28, 1.3, 1.32], sens: 2.2 },
  { id: 'fetes', nom: 'Approche des fêtes', courbe: [0.95, 1, 1.06, 1.12, 1.2, 1.32, 1.4, 1.1, 1.05, 1.1], sens: 2.0 },
  { id: 'prix', nom: 'Clientèle attentive aux prix', courbe: [1, 1.05, 1.08, 1.12, 1.16, 1.2, 1.2, 1.24, 1.26, 1.28], sens: 3.0 },
  { id: 'yoyo', nom: 'Marché irrégulier', courbe: [1, 1.12, 1.0, 1.18, 1.08, 1.25, 1.12, 1.3, 1.15, 1.3], sens: 2.4 },
  { id: 'rentree', nom: 'Rentrée calme puis rush', courbe: [0.9, 0.95, 1.05, 1.18, 1.26, 1.3, 1.3, 1.28, 1.25, 1.25], sens: 2.2 }
];

const EVENEMENTS = {
  fete: { nom: 'Fête des mères / fêtes de fin d\'année', annonce: 'Les fêtes approchent : la demande va bondir cette semaine.', demande: 1.35, duree: 1 },
  fournisseur: { nom: 'Hausse des prix fournisseurs', annonce: 'Les fournisseurs augmentent leurs tarifs de 15 % (produits et matériaux).', cout: 1.15 },
  maladie: { nom: 'Épidémie de grippe', annonce: 'Une épidémie de grippe touche le quartier : un salarié par entreprise est absent cette semaine.', malade: true },
  lowcost: { nom: 'Arrivée d\'un concurrent low-cost', annonce: 'Une enseigne low-cost ouvre dans le quartier avec des prix 20 % plus bas.', lowcost: true },
  smic: { nom: 'Revalorisation du SMIC', annonce: 'Le SMIC augmente de 2 % : les salaires les plus bas sont relevés automatiquement.', smic: 1.02 },
  greve: { nom: 'Grève des transports', annonce: 'Grève des transports : moins de clients se déplacent cette semaine.', demande: 0.8, duree: 1 },
  presse: { nom: 'Reportage dans le journal local', annonce: 'Le journal local fait un reportage sur les entreprises du quartier : plus de curieux cette semaine.', demande: 1.15, duree: 1 }
};

/* ---------- Avis clients selon la cause ---------- */
const AVIS = {
  prix: ['« Un peu cher pour ce que c\'est. »', '« J\'ai trouvé moins cher pas loin. »', '« Les tarifs ont augmenté, non ? »', '« Correct, mais le prix pique un peu. »'],
  attente: ['« Impossible d\'avoir un créneau cette semaine ! »', '« Trois jours d\'attente pour un rendez-vous… »', '« J\'ai dû aller ailleurs, c\'était complet. »', '« On m\'a dit de rappeler la semaine prochaine. »'],
  qualite: ['« Résultat moyen, je m\'attendais à mieux. »', '« Les produits ne m\'ont pas convaincue. »', '« Travail un peu bâclé. »'],
  accueil: ['« L\'accueil était un peu froid. »', '« Le personnel n\'avait pas l\'air dans son assiette. »', '« Ambiance bizarre, personne ne souriait. »', '« On sentait que l\'équipe était fatiguée. »'],
  rush: ['« Ça allait très vite, presque trop. »', '« Tout le monde courait partout. »'],
  bien: ['« Super accueil, je reviendrai ! »', '« Très satisfaite, rien à dire. »', '« Bon rapport qualité-prix. »', '« Équipe souriante et efficace. »', '« Je recommande à mes amies. »'],
  pasCher: ['« Vraiment pas cher, top ! »', '« À ce prix-là, je reviens toutes les semaines. »']
};

/* Signaux faibles sur l'équipe (jamais la jauge directement) */
const SIGNAUX = {
  demotive: ['{n} est arrivé·e en retard deux fois cette semaine.', '{n} a soupiré quand vous avez demandé de l\'aide.', '{n} regarde des offres d\'emploi sur son téléphone.', '{n} part pile à l\'heure tous les soirs.', '{n} a demandé « quand est-ce qu\'on parle salaire ? »'],
  fatigue: ['{n} a l\'air épuisé·e.', '{n} a sauté sa pause déjeuner.', '{n} dit qu\'elle/il « n\'en peut plus de courir ».'],
  motive: ['{n} a proposé une idée pour améliorer l\'organisation.', '{n} est resté·e aider une collègue.'],
  nouveau: ['{n} découvre encore l\'organisation et travaille plus lentement.']
};

/* ---------- Indices (diagnostic -> 3 niveaux, plusieurs variantes) ---------- */
const INDICES = {
  motivation: [
    ['Tes chiffres ne racontent pas toute l\'histoire. Regarde ce qui se passe derrière le comptoir.', 'Ce qui freine ton entreprise ne se voit pas dans le tableau des ventes.', 'Les machines ne travaillent pas seules. Qui fait tourner ton entreprise ?'],
    ['Le problème vient de ton équipe, pas de tes clients.', 'Tes salariés travaillent moins bien qu\'avant. Demande-toi pourquoi.', 'Ce n\'est pas une question de prix : observe tes salariés.'],
    ['Avoir plus de monde ne sert à rien si ceux qui sont là ne donnent pas leur maximum.', 'Depuis combien de temps tes salariés n\'ont-ils rien vu évoluer sur leur fiche de paie ?', 'Un salarié qui ne se sent pas reconnu ralentit… et finit par partir.']
  ],
  capacite: [
    ['Tes clients sont là. Mais sont-ils tous servis ?', 'Regarde ce que tu perds, pas seulement ce que tu gagnes.', 'Le succès peut aussi devenir un problème.'],
    ['Ton entreprise est victime de son succès : elle ne peut pas suivre la demande.', 'Ton équipe est au maximum de ce qu\'elle peut faire.', 'Des clients repartent sans être servis chaque semaine.'],
    ['Ton équipe est motivée, mais elle n\'est pas assez nombreuse. Et une solution met du temps à produire son effet.', 'Agrandir l\'équipe prend du temps : plus tu attends, plus tu perds de clients.', 'Les heures supplémentaires dépannent, mais ne remplacent pas une personne de plus.']
  ],
  surcharge: [
    ['Ce qui marche à court terme peut coûter cher à long terme.', 'Un coup d\'accélérateur ne se tient pas indéfiniment.', 'Ton équipe tient… pour l\'instant.'],
    ['Ton équipe travaille trop, trop longtemps.', 'La fatigue de tes salariés se voit chez les clients.', 'Le rythme imposé à ton équipe n\'est pas tenable.'],
    ['Les heures supplémentaires usent la motivation semaine après semaine.', 'Les heures supplémentaires font tenir l\'équipe, mais elles l\'épuisent : il faut une solution durable.']
  ],
  prixHaut: [
    ['Mets-toi à la place d\'un client qui compare.', 'Tes clients ont le choix. Pourquoi viendraient-ils chez toi ?', 'Regarde autour de toi avant de regarder tes chiffres.'],
    ['Le problème se situe dans ton offre commerciale.', 'Tes clients trouvent mieux ailleurs.', 'Ton planning a de la place libre : pourquoi les clients ne viennent-ils pas ?'],
    ['Un prix au-dessus du marché fait fuir les clients, sauf si la qualité le justifie.', 'Compare tes prix à ceux du marché : tes clients le font déjà.']
  ],
  prixBas: [
    ['Vendre beaucoup ne veut pas dire gagner beaucoup.', 'Chaque client te rapporte-t-il vraiment quelque chose ?', 'Le succès commercial n\'est pas toujours rentable.'],
    ['Le problème est dans le calcul : ce que tu factures et ce que ça te coûte.', 'Ton prix ne couvre pas tous tes coûts.', 'Plus tu travailles, moins tu gagnes : quelque chose cloche.'],
    ['Un prix doit couvrir les produits, le temps de travail ET une part des frais fixes.', 'Calcule ce que te coûte vraiment une prestation, main-d\'œuvre comprise.']
  ],
  sousEffectif: [
    ['Tu paies pour quelque chose que tu n\'utilises pas.', 'Une partie de tes dépenses ne rapporte rien.', 'Ton planning raconte une histoire. Lis-la.'],
    ['Ton équipe n\'a pas assez de travail pour être rentable.', 'Ton entreprise a plus de capacité que de clients.', 'Des heures payées restent vides.'],
    ['Soit tu attires plus de clients, soit ton équipe est trop grande pour ton activité.', 'Une équipe sous-occupée coûte cher et se démotive aussi.']
  ],
  qualite: [
    ['Ce que les clients racontent compte autant que ce qu\'ils paient.', 'Ta réputation se construit lentement… et se perd vite.', 'Écoute ce que disent tes clients.'],
    ['Tes clients ne sont pas satisfaits de ce qu\'ils reçoivent.', 'La qualité perçue de ton offre baisse.', 'Ton image en ligne te coûte des clients.'],
    ['Économiser sur la qualité ou sur la formation se paie plus tard en clients perdus.', 'Des produits bas de gamme ou une équipe peu formée abîment ta réputation.']
  ],
  stock: [
    ['Des clients repartent… et ce n\'est pas la faute de ton équipe.', 'Il te manque quelque chose pour travailler.', 'Regarde ce qu\'il y a dans tes réserves.'],
    ['Tu tombes en rupture : sans produits, pas de prestation.', 'Ton stock ne suit pas ta demande.'],
    ['Commande à l\'avance : ce que tu commandes cette semaine n\'arrive que la semaine prochaine.', 'Anticipe ta consommation et vérifie ce qui a vraiment été livré.']
  ],
  surstock: [
    ['De l\'argent dort dans ta réserve.', 'Trop, ce n\'est pas forcément mieux.'],
    ['Ton stock est trop gros : il coûte, se périme et bloque ta trésorerie.', 'Tu achètes plus que ce que tu consommes.'],
    ['Commande environ ce que tu vas consommer en une semaine, pas plus.', 'Un stock trop important = pertes + frais de stockage + trésorerie bloquée.']
  ],
  tresorerie: [
    ['Regarde ton compte en banque avant tout.', 'L\'argent qui sort plus vite qu\'il n\'entre…', 'Une entreprise peut être active et pourtant en danger.'],
    ['Ta trésorerie est dans le rouge : chaque semaine te coûte des frais bancaires.', 'Tes dépenses dépassent tes recettes.'],
    ['Réduis les dépenses qui ne rapportent rien, et vérifie que chaque prix couvre ses coûts.', 'Une trésorerie négative se règle en agissant à la fois sur les recettes et sur les charges.']
  ],
  ok: [
    ['Rien d\'alarmant pour l\'instant. Mais qu\'est-ce qui pourrait casser dans deux semaines ?', 'Ton entreprise va bien. Anticipe.', 'Tout va bien… en apparence.'],
    ['Ton point faible n\'est pas encore visible. Pense à ton équipe et à ta capacité pour les semaines qui viennent.', 'La demande va évoluer : seras-tu prêt·e ?'],
    ['Les problèmes de motivation et de capacité arrivent toujours avec du retard : agis avant qu\'ils se voient.', 'Prépare l\'avenir : une décision RH met plusieurs semaines à produire son effet.']
  ]
};

const DIAG_LIB = {
  motivation: 'Salariés démotivés (salaire / reconnaissance)',
  capacite: 'Manque de personnel (demande > capacité)',
  surcharge: 'Équipe épuisée (heures sup, surcharge)',
  prixHaut: 'Prix trop élevés',
  prixBas: 'Prix sous le coût de revient',
  sousEffectif: 'Équipe sous-occupée (trop de personnel ou pas assez de clients)',
  qualite: 'Qualité / réputation en baisse',
  stock: 'Ruptures de stock (commandes insuffisantes)',
  surstock: 'Surstock (produits perdus, trésorerie bloquée)',
  tresorerie: 'Trésorerie négative',
  ok: 'Pas de problème majeur'
};

/* ---------- Banque de QCM (bonne réponse en premier, mélangée à l'affichage) ---------- */
const QCM = [
  // Recrutement
  ['Quelle est la première étape d\'un recrutement ?', 'Définir le besoin et le profil du poste', 'Signer le contrat de travail', 'Faire passer l\'entretien', 'Choisir le salaire du candidat', 'Publier une photo du salon'],
  ['Une fiche de poste décrit…', 'les missions, les compétences et les conditions du poste', 'la vie privée du candidat', 'le chiffre d\'affaires de l\'entreprise', 'le règlement intérieur uniquement', 'les congés des autres salariés'],
  ['Lors d\'un entretien d\'embauche, l\'employeur n\'a PAS le droit de demander…', 'si la candidate a un projet de grossesse', 'ses diplômes', 'ses expériences professionnelles', 'ses disponibilités', 'ses motivations pour le poste'],
  ['La période d\'essai permet…', 'à l\'employeur et au salarié de vérifier que le poste convient', 'de ne pas payer le salarié', 'de travailler sans contrat', 'd\'éviter de déclarer le salarié', 'de doubler les heures de travail'],
  ['Le contrat de travail le plus courant en France est…', 'le CDI', 'le CDD', 'le contrat d\'intérim', 'le stage', 'le contrat de prestation'],
  ['Un CDD peut être conclu pour…', 'remplacer un salarié absent ou faire face à un surcroît d\'activité', 'pourvoir n\'importe quel emploi durablement', 'éviter de payer les cotisations', 'remplacer un salarié gréviste', 'tester un salarié pendant 5 ans'],
  ['Recruter un salarié prend du temps car…', 'il faut publier l\'offre, trier, recevoir et intégrer le candidat', 'la loi impose 6 mois d\'attente', 'il faut l\'accord de tous les clients', 'les banques doivent valider', 'le salarié doit d\'abord être formé 1 an'],
  ['Quel est le coût caché d\'un nouveau salarié ?', 'Le temps d\'intégration pendant lequel il est moins productif', 'Le prix du parking', 'La TVA sur son salaire', 'Le coût des clients', 'Il n\'y a aucun coût caché'],
  ['Discriminer un candidat en raison de son origine est…', 'interdit et puni par la loi', 'autorisé dans les petites entreprises', 'autorisé si le client le demande', 'conseillé pour gagner du temps', 'autorisé pendant la période d\'essai'],
  ['L\'intégration d\'un nouveau salarié sert à…', 'l\'aider à devenir efficace et à rester dans l\'entreprise', 'lui faire faire les tâches que personne ne veut', 'retarder son premier salaire', 'remplacer la formation obligatoire', 'tester sa résistance au stress'],
  ['Quand faut-il envisager de recruter ?', 'Quand la demande dépasse durablement la capacité de l\'équipe', 'Dès qu\'un client se plaint du prix', 'Quand la trésorerie est négative', 'À chaque baisse du chiffre d\'affaires', 'Jamais, il faut faire des heures sup'],
  // Motivation
  ['Selon Maslow, le besoin le plus fondamental est…', 'le besoin physiologique (manger, dormir)', 'le besoin d\'estime', 'le besoin d\'accomplissement', 'le besoin d\'appartenance', 'le besoin de reconnaissance'],
  ['Dans la pyramide de Maslow, le besoin le plus élevé est…', 'l\'accomplissement de soi', 'la sécurité', 'les besoins physiologiques', 'l\'appartenance', 'le salaire'],
  ['Selon Herzberg, le salaire est surtout un facteur…', 'd\'hygiène : son absence crée de l\'insatisfaction', 'de motivation pure et durable', 'sans aucun effet', 'de reconnaissance sociale uniquement', 'de fidélisation des clients'],
  ['Lequel de ces éléments est un facteur de motivation (Herzberg) ?', 'La reconnaissance du travail accompli', 'Le chauffage du local', 'La propreté des toilettes', 'Le règlement intérieur', 'La place de parking'],
  ['Une prime ponctuelle a généralement un effet…', 'immédiat mais temporaire sur la motivation', 'définitif sur la motivation', 'négatif sur la productivité', 'nul sur les salariés', 'uniquement sur les clients'],
  ['Une augmentation de salaire a un effet…', 'durable, mais qui met du temps à se faire sentir', 'immédiat et qui disparaît en une semaine', 'uniquement sur le chiffre d\'affaires', 'nul si le salarié est motivé', 'négatif sur l\'ambiance'],
  ['Un salarié démotivé…', 'travaille plus lentement, s\'absente plus et peut démissionner', 'travaille plus vite pour être remarqué', 'n\'a aucun effet sur les clients', 'coûte moins cher à l\'entreprise', 'fait automatiquement des heures sup'],
  ['Le turnover désigne…', 'le taux de rotation du personnel (départs et remplacements)', 'le chiffre d\'affaires annuel', 'la rotation des stocks', 'le temps de pause des salariés', 'le nombre de clients fidèles'],
  ['Un turnover élevé coûte cher car…', 'il faut recruter et former sans cesse de nouveaux salariés', 'les salariés partants sont payés double', 'les clients paient moins cher', 'la TVA augmente', 'il est interdit par la loi'],
  ['Les heures supplémentaires répétées entraînent souvent…', 'de la fatigue et une baisse de motivation', 'une hausse durable de la motivation', 'une baisse des salaires', 'une baisse du chiffre d\'affaires automatique', 'une hausse de la TVA'],
  ['L\'entretien professionnel permet notamment…', 'de faire le point avec le salarié sur ses attentes et son évolution', 'de licencier le salarié', 'de fixer les prix de vente', 'de calculer la TVA', 'de recruter un client'],
  ['La formation des salariés permet…', 'd\'améliorer leurs compétences et leur motivation', 'de réduire leur salaire', 'de supprimer la période d\'essai', 'de ne plus payer de charges', 'de diminuer la qualité'],
  ['Quand un nouveau salarié est mieux payé que les anciens pour le même poste…', 'les anciens peuvent se sentir injustement traités', 'tout le monde est plus motivé', 'la loi l\'interdit totalement', 'le chiffre d\'affaires double', 'cela n\'a aucun effet'],
  // Coûts
  ['Le loyer du local est une charge…', 'fixe', 'variable', 'exceptionnelle', 'nulle', 'proportionnelle aux ventes'],
  ['Les produits utilisés pour chaque prestation sont des charges…', 'variables', 'fixes', 'exceptionnelles', 'financières', 'nulles'],
  ['Une charge variable…', 'évolue avec le volume d\'activité', 'reste identique quel que soit le nombre de clients', 'n\'existe que le premier mois', 'est toujours payée en espèces', 'ne concerne que les salaires'],
  ['Le coût de revient d\'une prestation comprend…', 'les produits, la main-d\'œuvre et une part des frais fixes', 'uniquement le prix des produits', 'uniquement le salaire', 'le bénéfice souhaité', 'la TVA et la marge'],
  ['Les cotisations patronales s\'ajoutent…', 'au salaire brut pour donner le coût total employeur', 'au chiffre d\'affaires', 'au prix de vente TTC', 'au salaire net du salarié', 'aux achats de produits'],
  ['Le salaire net est…', 'le salaire brut moins les cotisations salariales', 'le salaire brut plus les primes', 'le coût total pour l\'employeur', 'le salaire avant impôts et cotisations', 'le SMIC horaire'],
  ['Le coût d\'un salarié pour l\'employeur est…', 'supérieur à son salaire brut', 'égal à son salaire net', 'inférieur à son salaire net', 'égal au SMIC', 'payé par l\'État'],
  ['Une charge fixe par client diminue quand…', 'le nombre de clients augmente', 'le prix augmente', 'le nombre de clients diminue', 'le loyer augmente', 'les salariés partent en congés'],
  ['Les frais de déplacement non facturés d\'une aide à domicile sont…', 'un coût que le prix doit couvrir', 'gratuits pour l\'entreprise', 'payés par les clients en plus', 'interdits', 'une recette'],
  // Prix
  ['Pour fixer un prix, l\'entreprise doit tenir compte…', 'de ses coûts, des prix des concurrents et de ce que les clients acceptent', 'uniquement de ses envies', 'uniquement des prix des concurrents', 'uniquement du coût des produits', 'uniquement de la TVA'],
  ['Si le prix de vente est inférieur au coût de revient…', 'l\'entreprise perd de l\'argent sur chaque vente', 'l\'entreprise gagne plus de clients et plus d\'argent', 'le bénéfice augmente forcément', 'cela n\'a aucune conséquence', 'la TVA est remboursée'],
  ['Le prix psychologique est…', 'le prix que la majorité des clients est prête à payer', 'le prix le plus bas possible', 'le prix fixé par l\'État', 'le prix d\'achat des produits', 'le prix sans TVA'],
  ['Augmenter son prix fortement au-dessus du marché risque de…', 'faire fuir une partie des clients', 'attirer forcément plus de clients', 'réduire les charges fixes', 'augmenter la motivation des salariés', 'supprimer la concurrence'],
  ['Un prix très bas peut être dangereux car…', 'il peut ne pas couvrir les coûts et attirer plus de clients qu\'on ne peut servir', 'il est interdit', 'il fait baisser le loyer', 'il fait partir tous les clients', 'il augmente la TVA'],
  ['La marge brute est égale à…', 'prix de vente − coût d\'achat', 'prix de vente + coût d\'achat', 'chiffre d\'affaires × TVA', 'coût d\'achat − prix de vente', 'salaire − charges'],
  ['Un prix HT signifie…', 'hors taxes', 'haute tension', 'heures travaillées', 'hors tarif', 'hors trésorerie'],
  ['Prix TTC =', 'Prix HT + TVA', 'Prix HT − TVA', 'Prix HT × 2', 'Coût de revient + TVA', 'Marge + TVA'],
  ['Une étude des prix des concurrents permet…', 'de positionner son prix par rapport au marché', 'de calculer ses charges fixes', 'de motiver ses salariés', 'de recruter plus vite', 'de supprimer la TVA'],
  ['Une stratégie de prix élevé (premium) suppose…', 'une qualité ou une image supérieure', 'des produits bas de gamme', 'aucun client', 'une équipe démotivée', 'un loyer très bas'],
  // Rentabilité
  ['Le chiffre d\'affaires correspond…', 'au total des ventes sur une période', 'au bénéfice', 'à l\'argent sur le compte', 'au total des charges', 'au salaire du gérant'],
  ['Le résultat (bénéfice ou perte) est égal à…', 'produits − charges', 'chiffre d\'affaires + charges', 'trésorerie − loyer', 'prix × TVA', 'salaires − achats'],
  ['Une entreprise rentable est une entreprise qui…', 'dégage un bénéfice par rapport à ses ventes et à ses moyens', 'a beaucoup de clients', 'a beaucoup de salariés', 'a un grand local', 'pratique les prix les plus bas'],
  ['Le seuil de rentabilité est…', 'le chiffre d\'affaires à partir duquel l\'entreprise ne perd plus d\'argent', 'le chiffre d\'affaires maximum', 'le prix le plus bas autorisé', 'le montant du loyer', 'le nombre de salariés minimum'],
  ['La trésorerie représente…', 'l\'argent disponible sur les comptes de l\'entreprise', 'le bénéfice de l\'année', 'le chiffre d\'affaires', 'le montant des salaires', 'la valeur du local'],
  ['Une entreprise peut avoir un chiffre d\'affaires élevé et perdre de l\'argent si…', 'ses charges sont supérieures à ses ventes', 'elle a trop de clients satisfaits', 'ses salariés sont motivés', 'ses prix couvrent ses coûts', 'cela est impossible'],
  ['Le taux de marge nette (rentabilité) se calcule par…', 'résultat ÷ chiffre d\'affaires × 100', 'chiffre d\'affaires ÷ résultat', 'charges ÷ salaires', 'résultat × TVA', 'prix − coût'],
  ['Un client non servi faute de place représente…', 'un manque à gagner', 'une charge fixe', 'une économie', 'un bénéfice', 'une recette'],
  ['Pour améliorer la rentabilité, on peut…', 'augmenter les recettes ou réduire les charges inutiles', 'baisser tous les prix sans calcul', 'licencier tout le personnel', 'supprimer la qualité', 'ne plus payer le loyer'],
  ['La capacité de production d\'une équipe dépend…', 'du nombre de salariés, de leurs heures et de leur efficacité', 'uniquement du prix', 'uniquement du loyer', 'du nombre de concurrents', 'de la TVA'],
  ['Le taux d\'occupation d\'un planning à 60 % signifie…', 'que 40 % du temps payé n\'est pas utilisé', 'que le salon est complet', 'que 60 % des clients sont mécontents', 'que les prix sont 60 % trop hauts', 'que la TVA est de 60 %'],
  ['La publicité a souvent un effet…', 'décalé dans le temps', 'immédiat et définitif', 'nul', 'négatif sur les ventes', 'uniquement sur les salariés'],
  ['La réputation d\'une entreprise se construit…', 'lentement, grâce à la satisfaction des clients', 'en une seule journée', 'uniquement avec la publicité', 'grâce aux prix les plus élevés', 'grâce aux heures supplémentaires']
];
const QCM_FILIERE = {
  coiffure: [
    ['Le shampooing utilisé pour une coupe est une charge…', 'variable', 'fixe', 'exceptionnelle', 'nulle', 'financière'],
    ['Une couleur prend 1 h 30 et rapporte 60 €. Une coupe homme prend 25 min et rapporte 20 €. Laquelle rapporte le plus par heure ?', 'La coupe homme (48 €/h)', 'La couleur (60 €/h)', 'Elles rapportent pareil', 'On ne peut pas savoir', 'Aucune des deux']
  ],
  esthetique: [
    ['La cire d\'épilation est une charge…', 'variable', 'fixe', 'exceptionnelle', 'nulle', 'financière'],
    ['Le loyer des cabines est une charge…', 'fixe', 'variable', 'exceptionnelle', 'proportionnelle aux soins', 'nulle']
  ],
  prothese: [
    ['Les clients d\'un laboratoire de prothèse dentaire sont principalement…', 'les cabinets dentaires', 'les patients directement', 'les pharmacies', 'les hôpitaux uniquement', 'les mutuelles'],
    ['La céramique utilisée pour une couronne est une charge…', 'variable', 'fixe', 'exceptionnelle', 'nulle', 'financière']
  ],
  assp: [
    ['Le temps de trajet entre deux domiciles…', 'est payé au salarié mais souvent non facturé au client', 'n\'est jamais payé', 'est facturé double', 'est payé par la mairie', 'n\'existe pas'],
    ['Si une aide à domicile ne se sent pas reconnue…', 'elle risque de partir, ce qui désorganise le service', 'elle travaille plus vite', 'les clients ne voient rien', 'cela réduit les charges', 'cela n\'a aucun effet']
  ],
  aepa: [
    ['Dans une micro-crèche, le nombre d\'enfants accueillis dépend…', 'du nombre d\'adultes présents (taux d\'encadrement)', 'du prix uniquement', 'du loyer', 'de la météo', 'du nombre de jouets'],
    ['Les repas des enfants sont une charge…', 'variable', 'fixe', 'exceptionnelle', 'nulle', 'financière']
  ]
};

if (typeof module !== 'undefined') module.exports = { PACKS, PRENOMS, NOMS, SOUHAITS, SCENARIOS, EVENEMENTS, AVIS, SIGNAUX, INDICES, DIAG_LIB, QCM, QCM_FILIERE };

/* ---------- Dossier professionnel (briefing) ---------- */
const DOSSIER = {
  coiffure: {
    intro: "Tu reprends un salon de coiffure de quartier. Deux coiffeuses y travaillent déjà. L'ancienne gérante te laisse ses chiffres : à toi de fixer des prix qui couvrent tes coûts sans faire fuir la clientèle.",
    fixes: [['Loyer du local', 360], ['Électricité, eau, chauffage', 60], ['Assurance, logiciel de caisse, téléphone', 40], ['Amortissement du matériel (fauteuils, bacs, séchoirs)', 90]],
    produits: {
      cf: [['Shampooing', 'bidon de 1 L à 25 €', '20 ml', 0.5], ['Soin après-shampooing', 'flacon de 1 L à 40 €', '15 ml', 0.6], ['Produit coiffant et laque', '', '1 dose', 1.1], ['Serviette (lavage)', '', '1', 0.8]],
      co: [['Tube de coloration', 'tube de 60 ml à 9 €', '1 tube', 9], ['Oxydant', 'bidon de 1 L à 20 €', '60 ml', 1.2], ['Shampooing technique', 'bidon de 1 L à 30 €', '30 ml', 0.9], ['Soin post-couleur', 'flacon de 1 L à 48 €', '25 ml', 1.2], ['Gants, papier, serviette', '', '1 lot', 1.7]],
      ch: [['Shampooing', 'bidon de 1 L à 25 €', '20 ml', 0.5], ['Cire ou gel coiffant', 'pot de 100 ml à 10 €', '5 ml', 0.5], ['Serviette (lavage)', '', '1', 0.5]]
    },
    clientsSem: 80, coef: 'Dans la coiffure, le prix de vente HT se situe en général entre 1,3 et 1,5 fois le coût de revient.'
  },
  esthetique: {
    intro: "Tu reprends un institut de beauté avec deux esthéticiennes. Les cabines sont équipées, la clientèle existe. À toi de calculer ce que coûte vraiment chaque soin avant d'afficher tes tarifs.",
    fixes: [['Loyer (boutique et 2 cabines)', 380], ['Électricité, eau, chauffage', 70], ['Assurance, logiciel, téléphone', 45], ['Amortissement du matériel (tables, appareils, linge)', 105]],
    produits: {
      sv: [['Crème démaquillante et lotion', 'flacon de 500 ml à 30 €', '20 ml', 1.2], ['Gommage et masque', 'pot de 250 ml à 45 €', '30 ml', 5.4], ['Sérum et crème de soin', '', '1 dose', 1.6], ['Coton, linge jetable', '', '1 lot', 0.8]],
      ep: [['Cire tiède', 'pot de 800 ml à 24 €', '80 ml', 2.4], ['Bandes et spatules', '', '1 lot', 0.8], ['Lotion après-épilation', 'flacon de 500 ml à 16 €', '25 ml', 0.8]],
      ma: [['Vernis et base', 'flacon de 15 ml à 9 €', '5 ml', 3], ['Dissolvant, coton', '', '1 lot', 0.6], ['Limes, bâtonnets', '', '1 lot', 0.9], ['Crème mains', '', '1 dose', 0.5]]
    },
    clientsSem: 78, coef: "Dans l'esthétique, le prix de vente HT se situe en général entre 1,2 et 1,7 fois le coût de revient (les soins du visage rapportent plus que la manucure)."
  },
  prothese: {
    intro: "Tu reprends un laboratoire de prothèse dentaire. Tes clients sont les cabinets dentaires du secteur, qui te commandent des couronnes. Deux prothésistes travaillent avec toi.",
    fixes: [['Loyer du laboratoire', 380], ['Électricité (four, aspiration)', 110], ['Assurance, logiciel, livraisons', 70], ['Amortissement (four céramique, scanner, fraiseuse)', 140]],
    produits: { cr: [['Alliage métallique', 'lingot de 50 g à 90 €', '10 g', 18], ['Poudre céramique', 'flacon de 50 g à 75 €', '10 g', 15], ['Plâtre, cire, fraises usées', '', '1 lot', 7]] },
    clientsSem: 25, coef: 'Dans la prothèse dentaire, le prix de vente HT se situe en général entre 1,3 et 1,5 fois le coût de revient.'
  },
  assp: {
    intro: "Tu diriges un petit service d'aide à domicile : trois aides à domicile interviennent chez des personnes âgées. Attention, le temps de trajet entre deux domiciles est payé mais pas facturé.",
    fixes: [['Bureau et téléphone', 70], ['Assurance responsabilité civile', 30], ['Logiciel de planning', 20]],
    produits: { ad: [['Frais de déplacement (kilomètres)', '0,30 € par km', '4 km', 1.2], ['Gants, produits d\'hygiène', '', '1 lot', 0.3]] },
    clientsSem: 75, coef: "Dans l'aide à domicile, le prix de l'heure se situe en général entre 1,1 et 1,25 fois son coût de revient : les marges sont faibles."
  },
  aepa: {
    intro: "Tu diriges une micro-crèche. La loi impose au moins un adulte pour 5 enfants. Trois auxiliaires travaillent avec toi. Une journée d'accueil dure 10 heures.",
    fixes: [['Loyer du local', 260], ['Électricité, eau, chauffage', 60], ['Assurance, logiciel', 40], ['Jeux, mobilier (amortissement)', 40]],
    produits: { je: [['Repas et goûter', '', '1 jour', 3.5], ['Couches et produits d\'hygiène', '', '1 jour', 1.5]] },
    clientsSem: 46, coef: "Dans l'accueil de jeunes enfants, le prix de la journée se situe en général entre 1,1 et 1,25 fois son coût de revient."
  }
};
if (typeof module !== 'undefined') module.exports.DOSSIER = DOSSIER;
