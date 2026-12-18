# Mon entreprise : simulation de gestion pour la classe

Jeu de simulation d'entreprise pour élèves de bac pro (coiffure, esthétique, prothèse dentaire, ASSP, AEPA).

- **Élèves** : ouvrir le lien du jeu, taper le code de la partie.
- **Enseignant** : ouvrir le lien suivi de `#prof` pour créer la partie, puis le bouton « Ouvrir l'écran de projection ».
- **Test seul sur un PC** : ajouter `?local` à l'adresse (ex. `.../?local#prof` dans un onglet, `.../?local` dans un autre).

Le PC de l'enseignant fait tourner la partie (gardez son onglet ouvert). Les élèves s'y connectent directement via le service de mise en relation PeerJS.

Les sources sont dans `src/`. `python3 build.py` régénère `dist/index.html` à copier en `index.html`.
