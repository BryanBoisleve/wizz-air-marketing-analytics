# Brief officiel (résumé fidèle de project_brief_wizz_air.pdf, 3 pages)

Titre : Wizz Air, Rebuilding the Brand After Covid. Projet de groupe : contenu généré par les utilisateurs, positionnement, topic modelling et dashboard de marché.
Source : site d'avis réplique http://www.appliedmarketinganalytics.com/UGC/ (avis collectés en mars 2023). Outils : R ou Python, combinables si le workflow est reproductible.

## Attendus du CEO et du CMO
1. Une carte du marché : perception de Wizz Air face aux low-cost et aux compagnies réseau.
2. Les moteurs de satisfaction du marché : ce que les passagers des concurrents louent ou critiquent, et quels sujets font bouger la note globale.
3. Un dashboard utilisable par des managers sans compétences de code, avec de futures données d'avis.

## Compagnies (classe Economy uniquement)
Voir config/airlines.csv. Vérifier d'abord que Wizz Air est dans le réplique (page A-Z .../UGC/review-pages/a-z-airline-reviews/). Si elle manque : prévenir l'enseignant. Si un concurrent manque : le remplacer par une compagnie du même groupe et documenter.

## Tâches
1. Crawl et préparation : fonction qui boucle sur compagnies et pages ; collecter titre, texte, note globale, cabine, avion, route, les 7 sous-notes, plus date, type de voyageur, recommandation si présents. Pauses entre requêtes, sauvegarde disque, pas de re-crawl à chaque exécution. Focus post-Covid (vols de mi-2021 et après), avant = référence pré-Covid. Nettoyer : doublons, préfixe "Trip Verified", notes numériques, routes standardisées, sous-notes manquantes (les low-cost n'ont pas toujours divertissement ou wifi). Rapporter le nombre d'avis utilisables par compagnie et période.
2. Carte de positionnement : distribution des notes, parts de satisfaits et d'insatisfaits, heatmap des sous-notes ; ACP relative du cours comparée à une carte sur moyennes simples ; où est Wizz Air, quels concurrents directs, quelles positions libres. Option : cartes pré et post-Covid.
3. Moteurs de satisfaction des concurrents : topic model (LDA ou STM) sur les avis Economy des concurrents ; justifier méthode, prétraitement (mots vides dont noms de compagnies, stemming, bigrammes) et nombre de topics. Étiqueter ; top termes et avis typiques ; parts par compagnie et groupe ; parts pour satisfaits contre insatisfaits. Relier topics et note globale (régression sur proportions de topics, ou prévalence STM en fonction de la note), comparer à une analyse des moteurs sur les sous-notes, repérer les sujets importants non couverts par une sous-note. Appliquer le modèle aux avis Wizz Air. Vue importance-performance.
4. Dashboard (Shiny, flexdashboard, Streamlit, Dash...) : vue marché (volumes, distributions, parts de satisfaits, filtres compagnie, groupe, période) ; positionnement (carte et heatmap, choix des compagnies et de la période) ; topics et moteurs (parts par compagnie, importance, importance-performance pour Wizz Air, avis d'exemple par topic) ; face-à-face Wizz Air contre un concurrent ; notes pour les utilisateurs. Rafraîchissable avec de nouveaux avis ; préparation des données séparée de l'app et documentée.
5. Recommandation de positionnement : cibles, cadre de référence, points de différence, points de parité, raisons de croire, énoncé court ; problèmes opérationnels à corriger avant que la promesse soit crédible ; forces à communiquer ; faiblesses de concurrents à attaquer et sur quelles routes ; limites des données et validation.

## Livrables
- Notebook reproductible (R Markdown ou Quarto, ou Jupyter) avec crawler, nettoyage, analyses, HTML rendu, liste des packages et versions.
- Dashboard exécutable avec instructions, ou lien déployé (shinyapps.io, Posit Connect Cloud, Streamlit Community Cloud).
- CSV crawlé avec court codebook.
- (Slides S6) Présentation : synthèse, plan, données 4-6, méthodes 2-5, résultats 3-6, recommandations 3-5, annexe 15 max. Vidéo de 3 minutes max : reportée par l'équipe. Évaluation par les pairs. Noms et sections des membres.

## Questions guides
- Un ultra-low-cost peut-il être plus que "cheap" ? Que peut-il promettre de crédible après Covid ?
- Quels moteurs de satisfaction Wizz Air contrôle-t-elle, lesquels sont communs à l'industrie (congestion aéroports, grèves du contrôle aérien) ?
- Les passagers jugent-ils les low-cost sur d'autres critères que les compagnies réseau ?
- Où les résultats texte et notes concordent-ils ou divergent-ils, et pourquoi ?
- Quels 3 chiffres le CMO doit-il regarder chaque mois dans le dashboard ?

## Échéance et notation
Rendu le 22 décembre 2026 à 13h sur Moodle. Grille : rigueur, complexité, transparence et documentation, innovation, utilité managériale. Le prof encourage un usage maximal de l'IA.
Cas pédagogique : Wizz Air n'est pas impliquée ; noms d'auteurs pseudonymisés dans la réplique.
