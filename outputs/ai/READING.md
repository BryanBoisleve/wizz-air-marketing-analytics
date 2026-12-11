# Lecture factuelle de la couche IA (généré par python/05_ai_layer.py)

## Validation contre la note (proxy)
- transformer_roberta : accuracy 0.84, F1 macro 0.66, kappa 0.69, Spearman 0.73 (n = 3849).
- lexicon_vader : accuracy 0.78, F1 macro 0.55, kappa 0.58, Spearman 0.66 (n = 3849).
- tfidf_logreg_cv5 : accuracy 0.86, F1 macro 0.66, kappa 0.72, Spearman 0.79 (n = 3849).
- Post-Covid, transformer, par groupe : Wizz Air accuracy 0.96, F1 macro 0.71 ; Low-cost accuracy 0.89, F1 macro 0.65 ; Réseau accuracy 0.88, F1 macro 0.63.

## Sentiment post-Covid
- Wizz Air (n = 244) : sentiment moyen -0.69, 88 % de textes négatifs, 89 % de notes <= 4, note moyenne 1.92.
- Low-cost (n = 533) : sentiment moyen -0.37, 69 % de textes négatifs, 70 % de notes <= 4, note moyenne 3.54.
- Réseau (n = 1072) : sentiment moyen -0.55, 79 % de textes négatifs, 80 % de notes <= 4, note moyenne 2.82.
- Wizz Air pre_covid (n = 151) : sentiment moyen -0.30, textes négatifs 60 %.
- Wizz Air post_covid (n = 244) : sentiment moyen -0.69, textes négatifs 88 %.

## Où le texte et la note divergent
- Note <= 3 mais texte nettement positif (P(positif) >= 0,5) : 9 avis sur 2362 notes <= 3 (0.4 %).
- Note >= 8 mais texte nettement négatif (P(négatif) >= 0,5) : 38 avis sur 949 notes >= 8 (4.0 %).
- Au seuil strict de 0,80, il ne reste que 9 cas, tous du type note haute / texte négatif.
- Parmi les notes >= 8 au texte négatif, 7 sur 38 ne recommandent pas la compagnie : indice d'erreur de saisie de l'échelle (10 pris pour la pire note) plutôt que d'erreur du modèle.
- Taux de divergence forte par groupe : Wizz Air 0.0 % (n = 0 sur 395) ; Low-cost 1.5 % (n = 22 sur 1458) ; Réseau 1.3 % (n = 25 sur 1996).
- Désaccord de sens (note 1-4 et texte classé positif, ou note 7-10 et texte classé négatif) : 2.8 % des avis ; Wizz Air 0.3 % ; Low-cost 2.9 % ; Réseau 3.2 %.
- Le vrai point faible est la zone neutre : sur 239 notes 5-6, le texte est classé négatif dans 56 % des cas, neutre dans 23 %, positif dans 21 %. Un avis moyen se raconte surtout par ses incidents.

## Aspects (post-Covid, dictionnaires)
- annulations et retards : mentions Wizz Air 57 %, low-cost 37 %, réseau 44 % ; note moyenne quand mentionné : Wizz Air 1.4, low-cost 2.7, réseau 2.0.
- bagages et frais : mentions Wizz Air 34 %, low-cost 41 %, réseau 40 % ; note moyenne quand mentionné : Wizz Air 1.9, low-cost 2.9, réseau 2.2.
- confort et siège : mentions Wizz Air 20 %, low-cost 26 %, réseau 31 % ; note moyenne quand mentionné : Wizz Air 3.1, low-cost 4.7, réseau 3.5.
- embarquement et aéroport : mentions Wizz Air 59 %, low-cost 56 %, réseau 52 % ; note moyenne quand mentionné : Wizz Air 1.8, low-cost 3.3, réseau 2.8.
- personnel et service client : mentions Wizz Air 52 %, low-cost 62 %, réseau 68 % ; note moyenne quand mentionné : Wizz Air 2.4, low-cost 4.0, réseau 3.0.
- ponctualité : mentions Wizz Air 8 %, low-cost 13 %, réseau 8 % ; note moyenne quand mentionné : Wizz Air 5.5, low-cost 7.3, réseau 5.3.
- prix et rapport qualité-prix : mentions Wizz Air 27 %, low-cost 25 %, réseau 15 % ; note moyenne quand mentionné : Wizz Air 2.2, low-cost 4.9, réseau 2.9.
- remboursements et réclamations : mentions Wizz Air 42 %, low-cost 28 %, réseau 33 % ; note moyenne quand mentionné : Wizz Air 1.1, low-cost 2.4, réseau 1.6.

## Exemples commentés de divergence (extraits anonymisés)
1. Air France, pre_covid, note 10/10, P(pos) 0.01, P(nég) 0.87.
   Extrait : « Dubai to Paris. I was not given the option to reserve my seat, now I'm stuck in the middle seat with no room to breathe. I would definitely rate this flight zero stars. Never had this issue with Delta or Emirates. »
   Lecture : Le texte dit vouloir mettre « zéro étoile » et l'auteur ne recommande pas la compagnie, mais la note saisie est 10. Le modèle a raison et la note est fausse : erreur de sens de l'échelle. Ces cas (note haute, texte négatif, non recommandé) plaident pour croiser note et texte dans le dashboard.
2. easyJet, pre_covid, note 10/10, P(pos) 0.01, P(nég) 0.76.
   Extrait : « 21.55 flight from Paris to Luton. Flight delayed as staff unable to disembark two wheelchair assistance passengers from aircraft at CDG as no wheelchairs available. After 45 minutes one wheelchair was located and first w »
   Lecture : Le retard vient de l'aéroport (pas de fauteuil roulant disponible), et l'auteur le dit explicitement : il ne blâme pas la compagnie. Le texte est négatif car il décrit l'incident, la note juge la compagnie. C'est la frontière entre moteurs contrôlés par la compagnie et moteurs subis (aéroports).
3. easyJet, post_covid, note 10/10, P(pos) 0.08, P(nég) 0.68.
   Extrait : « Sadly I have recently had to cancel my and my husbands flights in September due to me having an ongoing serious illness. Although the T's & C's state a voucher would be offered, I explained that even though you have a ye »
   Lecture : Récit d'une annulation pour maladie, vocabulaire négatif (maladie, annulation, conditions), puis un geste commercial au-delà des conditions générales. Le texte « sonne » négatif, la note récompense la gestion de l'incident : c'est l'effet de la récupération de service, qui ne se voit pas mot à mot.
4. Lufthansa, post_covid, note 3/10, P(pos) 0.70, P(nég) 0.10.
   Extrait : « Flew back from Munich and everything was fine. Service better than the outbound leg to Frankfurt and on to Cairo, however, was very disappointed in the seat pitch and struggled to get in a relaxed and comfortable positio »
   Lecture : L'avis s'ouvre sur « tout s'est bien passé » et un service meilleur qu'à l'aller, puis reproche l'espace aux jambes et conclut qu'il ne volera plus avec la compagnie. Le modèle pèse les politesses du début ; la note retient le point bloquant (le siège).
5. Jet2, pre_covid, note 2/10, P(pos) 0.73, P(nég) 0.08.
   Extrait : « I will start by saying that Jet2 is a budget airline, I try to avoid them and I don't have high expectations. Flew from Manchester to Budapest. The staff on the service were very good, there were some issues on the fligh »
   Lecture : Éloge sincère du personnel, puis comparaison ironique (« Ryanair est le sous-sol du transport aérien, Jet2 n'est pas loin derrière »). Ironie et comparaisons entre compagnies échappent au modèle, entraîné sur des tweets courts.
