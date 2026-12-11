# Couche IA : méthode (généré par python/05_ai_layer.py)

## Modèle de sentiment
- Modèle : `cardiffnlp/twitter-roberta-base-sentiment-latest` (Hugging Face), 3 classes (négatif, neutre, positif), exécuté sur `mps`.
- Texte analysé : titre + corps de l'avis. Avis de plus de 510 tokens : on garde les 255 premiers et les 255 derniers
  tokens (le début pose le contexte, la fin contient souvent le verdict). Avis concernés : 95.
- Périmètre : cabine Economy ; tous les avis post-Covid (1849) et un échantillon de 2000 avis pré-Covid
  tiré au hasard (seed 42) avec stratification compagnie x classe de note (allocation proportionnelle).
- Durée cumulée d'inférence : 5.2 minutes. Cache : outputs/ai/cache/ (relancer le script reprend où il s'est arrêté).
- Colonnes de sentiment_transformer.csv : `label` = classe la plus probable, `score` = sa probabilité,
  `p_neg`, `p_neu`, `p_pos` = probabilités. Score continu utilisé dans les figures : p_pos moins p_neg.

## Validation : contre un PROXY, pas contre un codage manuel
- La référence est la note globale découpée en classes (1-4 négatif, 5-6 neutre, 7-10 positif), seuils de docs/ASSUMPTIONS.md.
  Aucun avis n'a été codé à la main. Un désaccord peut donc venir du modèle OU de l'écart réel entre ce que dit
  le texte et la note donnée (c'est justement l'objet de divergences.csv).
- Méthodes comparées (même échantillon, n = 3849) :
  - `transformer_roberta` : le modèle ci-dessus, sans aucun entraînement sur nos données (zéro-shot pour ce domaine).
  - `lexicon_vader` : lexique VADER (bibliothèque vaderSentiment), score composé, seuils +0.05 / -0.05.
  - `tfidf_logreg_cv5` : TF-IDF (unigrammes et bigrammes, mots vides anglais) + régression logistique pondérée,
    prédictions hors pli en validation croisée stratifiée 5 plis. ATTENTION : elle est entraînée sur la référence
    elle-même, c'est donc un plafond supervisé, pas une comparaison à armes égales.
- Indicateurs : accuracy, F1 macro, kappa de Cohen (non pondéré), corrélation de Spearman entre le score continu et la note 1-10.
- validation_by_group.csv : mêmes indicateurs par groupe (focal = Wizz Air, low_cost, network) et période.

## Aspects (aspect_keywords.csv)
- Pas de modèle : un DICTIONNAIRE de termes anglais (expressions régulières, insensibles à la casse) par aspect, listé dans la
  colonne `terms` et dans le script. Un avis « mentionne » un aspect si au moins un terme apparaît dans le titre ou le texte.
- Périmètre : tous les avis Economy post-Covid (1849). Niveaux : groupe (Wizz Air, low_cost, network) et compagnie.
- Une mention ne dit pas si l'aspect est loué ou critiqué ; la note moyenne quand l'aspect est mentionné et la part de notes <= 4 donnent
  le sens. « Ponctualité » ne compte que les mentions explicites de vols à l'heure ; les retards sont dans « annulations et retards ».

## Limites
- Domaine : le modèle a été entraîné sur des tweets (courts, informels) ; nos avis sont longs (médiane d'environ 110 mots) et narratifs.
  Un avis qui raconte un incident puis conclut positivement peut être classé négatif, et inversement.
- Troncature : pour les avis les plus longs, le milieu n'est pas lu.
- Ironie et sarcasme (« great, another 5 hours delay ») restent mal captés par les trois méthodes.
- Corrélation de Spearman plus faible chez Wizz Air post-Covid : ce n'est pas un échec du modèle mais une restriction
  de l'étendue (près de 9 avis sur 10 ont une note <= 4, donc peu de variance à expliquer) ; l'accuracy y est la plus haute.
- Classe neutre : la note 5-6 est rare et floue ; c'est la classe la moins bien reconnue par toutes les méthodes.
- Les dictionnaires d'aspects ont un rappel et une précision imparfaits (ex. « charged » pour un téléphone, « gate » dans un nom propre).
- Effectifs post-Covid faibles pour certaines compagnies (Jet2 22, Norwegian 23) : ne pas surinterpréter leurs moyennes.
