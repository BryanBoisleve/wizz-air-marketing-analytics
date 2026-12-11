# Agents du projet : modèles, préambule et prompts

Modèles : Sonnet 5.5 pour le code vérifiable par exécution ; Opus 5.5 pour les choix statistiques, la couche IA, l'argumentation et la relecture (pas de Fable : pas de crédit). Haiku 5.5 ou LLM local pour l'étiquetage de masse, toujours validé sur un échantillon codé à la main.

## Préambule commun (à coller en tête de chaque prompt)
```
Projet : Marketing Analytics, cas Wizz Air. Lis d'abord docs/BRIEF.md et docs/DATA_CONTRACT.md.
Échéance du projet : 22 décembre 2026, 13h. Livrables : notebook reproductible + HTML,
dashboard, CSV crawlé + codebook, deck (vidéo reportée).
Règles : R en priorité ; set.seed(42) ; aucun chemin absolu ; tout résultat se régénère depuis
un script ; n'écris que dans ton dossier de sortie ; ne re-crawle jamais ; pas de dépôt Moodle,
pas de création de compte, pas de déploiement. Si une consigne est ambiguë, écris l'hypothèse
dans docs/ASSUMPTIONS.md au lieu de deviner en silence.
Rapport final (max 25 lignes) : ce qui est fait, fichiers produits, chiffres clés, ce qui n'a
pas pu être vérifié, questions ouvertes.
```

## Agents
- **A, Crawl (Sonnet 5.5)** : écrire `R/01_crawl.R`. Boucle sur config/airlines.csv, extrait titre, texte, note globale, cabine, avion, route, 7 sous-notes et date/type de voyageur/recommandation si présents. Pause entre requêtes, reprise après interruption, un CSV brut par compagnie dans data/raw/. **Première mission : sonde sur 2 pages, vérifier que Wizz Air et chaque concurrent existent sur la page A-Z, lister les noms exacts des 7 sous-notes et l'échelle, estimer le nombre d'avis par compagnie. Pas de crawl complet sans validation humaine.**
- **B, Nettoyage (Sonnet 5.5)** : `R/02_clean.R` produit data/clean/reviews.csv selon le contrat ; doublons, préfixe Trip Verified, notes numériques, routes normalisées, colonne period. Deux traitements justifiés des sous-notes manquantes (un appliqué, un en option). Tableau avis par compagnie et période, CODEBOOK.md.
- **C, Positionnement (Sonnet 5.5)** : descriptifs, parts de satisfaits et insatisfaits (seuils d'après la distribution), heatmap, ACP relative (prcomp, TP 5) et carte sur moyennes simples, lecture de 3 phrases par figure, option pré/post-Covid.
- **D, Topic model et moteurs (Opus 5.5)** : prétraitement, STM avec note et groupe en covariables, K par searchK, contrôle LDA/ldatuning, étiquetage, régression note sur topics, comparaison aux moteurs des sous-notes, application à Wizz Air, outputs/topics/importance_performance.csv.
- **E, Couche IA (Opus 5.5)** : protocole d'abord (200 avis stratifiés codés), puis sentiment RoBERTa (Colab), aspects par LLM en zero/few-shot, BERTopic en contrôle ; chaque méthode comparée au codage manuel (précision, kappa).
- **F, Dashboard (Sonnet 5.5)** : app Shiny avec les 5 onglets du brief, lit uniquement data/clean et outputs, jeu de test tests/fake_reviews.csv, curseur de simulation, refresh en relançant les scripts.
- **G, Rapport et deck (Opus 5.5 pour le fond)** : plan du deck (structure S6), trame du notebook, réponses aux 5 questions guides. Chaque chiffre renvoie à un fichier de outputs/.
- **H, Relecteur (Opus 5.5, instance neuve)** : note le projet selon la grille du prof, liste 10 risques, vérifie chaque chiffre du deck et la rejouabilité du notebook.

## Points de contrôle humains
1. Avant le crawl complet. 2. Avant la fusion des branches et les choix méthodologiques (K, seuils, sous-notes). 3. Avant le déploiement (compte à créer par l'équipe). 4. Avant le dépôt Moodle.
