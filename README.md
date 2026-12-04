# Réunion Claire - téléphone

[Ouvrir l’application sur téléphone](https://gaybg13.github.io/reunion-claire-mobile/)

Application web installable (PWA) en français, conçue pour Android et iPhone. Ce dépôt ne contient aucune réunion réelle, aucune clé API et aucun compte.

- Enregistre le micro à la demande ou importe un audio, une vidéo compatible ou une transcription.
- Transcription locale avec Whisper, texte modifiable.
- Synthèse locale extractive avec MiniLM multilingue : **En bref**, synthèse par thème et décisions explicites, **Actions à mettre en place**, puis **Points à clarifier** (sujets débattus et non tranchés).
- Export **Word** et transcription séparée. Une échéance n’apparaît que si elle est donnée. Pas de responsable obligatoire.
- Si le modèle de synthèse n’aboutit pas, le brouillon par extraction est clairement signalé. Relis le rapport avant diffusion.

## Développement

Node.js 22 récent ou 24. Aucune base de données.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Le build statique est dans `dist/`. Le micro fonctionne sur une page **HTTPS** ou sur `localhost`, avec autorisation. Sur iPhone ouvre la page HTTPS dans Safari, puis **Partager > Sur l’écran d’accueil**. Sur Android ouvre la page dans Chrome et cherche **Installer** ou **Ajouter à l’écran d’accueil**. Le dépôt GitHub seul n’est pas une adresse d’application : il faut une page de déploiement.

`deploy/pages.yml` est un exemple de publication **à activer volontairement** en le copiant dans `.github/workflows/`, après avoir choisi GitHub Actions comme source dans **Settings > Pages** si le compte et le dépôt le permettent. Cette opération peut rendre l’URL publique même si le code est privé, selon la configuration et le forfait. Ne pas l’activer pour un accès restreint sans vérifier la visibilité.

## Données et limites

Seuls les modèles IA et les ressources de l’application sont téléchargés. Le contenu des réunions reste dans le navigateur. Les exports sont effectués sur action de l’utilisateur. Sauvegarde l’audio ou le Word avant de quitter ; l’application ne conserve pas d’historique.
 
Au premier essai, prévois du Wi-Fi, de l’espace et de la mémoire disponibles. Les deux modèles sont téléchargés pour fonctionner localement. Un petit téléphone peut interrompre ce calcul ; le brouillon reste disponible. La qualité dépend du micro, du bruit et de la transcription. La PWA ne rejoint pas une visio et ne peut pas garantir l’enregistrement en arrière-plan. Pour Teams, importe un enregistrement autorisé. Informe les participants avant toute capture.
 
Modèles publics : [Whisper tiny](https://huggingface.co/Xenova/whisper-tiny), [MiniLM multilingue](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2). Traitement dans un worker avec [Transformers.js](https://huggingface.co/docs/transformers.js/en/index).
