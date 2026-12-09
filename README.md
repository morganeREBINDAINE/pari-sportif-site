# Site web BetOut

Site vitrine statique : HTML, CSS et JavaScript sans framework, sans étape de build et sans dépendance npm.

## Pages

| Fichier                    | Contenu                                                                                                                                                                                                                                                          |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`               | Page d'accueil : héros, téléphone interactif (5 écrans), chaîne qui se brise, appui prolongé de 2 s avec confettis, programme (fil qui se déroule au défilement jusqu’à la montagne), fonctionnalités, simulateur, paliers, confidentialité, aide immédiate, FAQ |
| `mentions-legales.html`    | Éditeur, publication, hébergement, propriété intellectuelle, cookies                                                                                                                                                                                             |
| `confidentialite.html`     | Politique de confidentialité de la version **actuelle** (sans compte, Sentry seul)                                                                                                                                                                               |
| `conditions.html`          | CGU, essai gratuit et abonnement, règles de la communauté                                                                                                                                                                                                        |
| `suppression-donnees.html` | Suppression des données (URL à déclarer dans la Play Console)                                                                                                                                                                                                    |

## Design system

- `assets/css/tokens.css` : copie web des tokens de `src/design-system/tokens/` et `theme/light.ts` (source de vérité : `docs/DESIGN.md`). **Toute modification d'un token de l'app doit être reportée ici.** Les valeurs propres au web sont regroupées sous « Web uniquement ».
- `assets/css/site.css` : composants (bouton, carte, badge, puce, barre d'onglets, `HoldToConfirm`, `Slider`…) écrits uniquement avec ces tokens.
- Icônes et illustrations : tracés repris de `src/design-system/icons/icons.tsx` et des `illustrations.tsx` des features, en symboles SVG avec les couleurs du thème (`var(--…)`). `assets/img/favicon.svg` reprend le logo en couleurs fixes.
- Polices : Big Shoulders Display (800, 900) et Host Grotesk (500 à 800), copiées depuis `@expo-google-fonts`, sous licence OFL (`assets/fonts/OFL.txt`).

## Animations

Principes de `docs/DESIGN.md` › « Mouvement » : mêmes courbes et durées, pas de mécanique de casino, pas de hasard (les étoiles sont placées par un tracé calculé). Avec « Réduire les animations » (`prefers-reduced-motion`), plus de déplacement ni de mise à l'échelle : la chaîne s'affiche brisée et les compteurs affichent directement leur valeur.

## Confidentialité du site

Aucun cookie, aucune mesure d'audience, aucune ressource externe (pas de Google Fonts ni de CDN), aucun formulaire. Donc pas de bandeau de consentement. Ne rien ajouter de ce genre sans revoir les mentions légales et la politique de confidentialité.

## À compléter avant publication

Les champs manquants sont surlignés dans les pages (`<mark class="todo">`). Pour les retrouver :

```powershell
Select-String -Path site\*.html -Pattern 'class="todo"'
```

- Éditeur : nom ou société, forme juridique, adresse, SIRET, TVA, directeur de la publication.
- Hébergeur du site et durée de ses journaux techniques.
- Développeur affiché sur Google Play.
- Sentry : région d'hébergement, garanties de transfert, durée de conservation.
- Durée d'archivage des e-mails, délai de suppression d'un compte (prochainement).
- Droit de rétractation et médiateur de la consommation.
- Boîte `contact@betout.com` à créer (l'app utilise encore l'adresse provisoire de `src/features/settings/settingsContact.ts`).

Les textes légaux sont des **modèles** : ils doivent être relus par un juriste (PLAN 5.4) et mis à jour à chaque release qui collecte ou envoie une nouvelle donnée (PLAN 8.4).

## Déploiement

Le dossier `site/` se publie tel quel sur n'importe quel hébergement statique : Cloudflare Pages, Netlify, GitHub Pages, ou un serveur web. Pour le consulter en local :

```powershell
python -m http.server 8080 --directory site
```

(ou ouvrir `site/index.html` directement dans un navigateur).
