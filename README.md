# Moonshine Project — site (page d'accueil)

Bannière animée + voyage au défilement. Cahier des charges : [`../../Brief-site.md`](../../Brief-site.md).
Projet local : rien n'est publié ni déployé.

## Lancer

```sh
npm install
npm run dev       # développement, http://localhost:5173
npm run build     # vérifie les types puis construit dans dist/
npm run preview   # sert dist/
```

L'intro se joue à chaque chargement de la page. Quatre animations existent, à choisir par l'adresse :

| Adresse | Animation |
|---|---|
| `/` ou `/?intro=phases` | **Phases** : de la nouvelle lune à la pleine lune en huit secondes. Les LED s’allument en néon au passage de la lumière, de gauche à droite. |
| `/?intro=waves` | **Waves** : effluves irisés qui construisent la Lune du centre vers le bord, puis le nom s'allume en néon. |
| `/?intro=rotation` | **Rotation** : Lune en volume qui montre sa face cachée, sombre, puis tourne vers sa face éclairée ; le nom arrive de biais par le bord droit et s'allume en néon. |
| `/?intro=meteor` | **Météore** : Lune déjà éclairée mais lisse, pluie d'étoiles filantes qui creuse les cratères et allume les LED une à une. |
| `/?intro=short` | Version courte (développement). |

L'animation par défaut se change dans `chosenIntro()` de `src/main.ts`.

## Structure

| Fichier | Rôle |
|---|---|
| `src/theme.ts` | **Seule source des couleurs et des polices.** |
| `vite.config.ts` | Injecte `theme.ts` dans le HTML : variables CSS `--…`, `theme-color`, favicon. |
| `index.html` | Tout le contenu (textes placeholders), affiché avant le chargement de la scène. |
| `src/styles.css` | Mise en page ; n'utilise que les variables CSS issues de `theme.ts`. |
| `src/main.ts` | Démarrage : son, choix intro complète/courte, bascule en version statique. |
| `src/audio.ts` | Musique de fond (bouton son en haut à droite + bouton « Écouter »). |
| `src/logo/font.ts` | Logo LED : police matricielle 5×7, grille, disposition sur la Lune et logo réduit. |
| `src/logo/svg.ts` | Logo en SVG pour la version statique. |
| `src/gl/stage.ts` | Scène WebGL unique (Three.js) : objets, boucle de rendu, redimensionnement. |
| `src/gl/shaders.ts` | Shaders : fumée, Lune, CD, couronne d'éclipse, particules, LED. |
| `src/gl/intro.ts` | Chronologie de l'intro (GSAP) : durées et enchaînements. |
| `src/gl/journey.ts` | Voyage au défilement (ScrollTrigger) : phases et positions de la Lune par section. |

## Changer les couleurs

Uniquement dans `src/theme.ts` (`colors`, `iridescent`). Le CSS, les shaders et les particules suivent.
Ne pas écrire de couleur en dur ailleurs.

## Remplacer l'audio

Déposer le fichier dans `public/audio/` et modifier `AUDIO_SRC` dans `src/audio.ts`.
`fond-placeholder.mp3` est une nappe synthétique de 8 s générée avec ffmpeg, à jeter.

## Remplacer les placeholders

Dans `index.html`, tout ce qui porte l'attribut `data-placeholder` est provisoire : bio, prénoms, titres,
vidéos, dates, e-mail, réseaux, mentions légales. Les liens provisoires pointent vers `#contact` ou `#live`.
Typographie (proposition) : `fonts` dans `src/theme.ts` et les deux `@import` en tête de `src/styles.css`.

## Version statique

Sans WebGL 2, sans JavaScript ou avec « réduire les animations » : logo en SVG, Lune et fond en CSS,
la scène WebGL n'est pas téléchargée.

## Assets

Deux portraits sont embarqués (`public/img/stan.jpg`, `public/img/coline.jpg`), recadrés depuis les photos de Massat n° 24 (Stan) et n° 13 (Coline) de `../../Assets/Photos/2026-11-14_Massat/`, en 1024 px, pour que les deux têtes aient la même taille et la même hauteur ; celui de Stan est retourné pour qu'il regarde vers la droite. Les originaux de `../../Assets/` ne doivent jamais être copiés ici : exporter
d'abord une version web (WebP/AVIF, taille réduite) dans `public/`.
