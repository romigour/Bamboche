# Bamboche — Loup-Garou (design)

Date : 2026-12-21. Complète le spec général `2026-11-15-bamboche-design.md` (charte, architecture, contraintes), qui reste la référence pour tout ce qui n'est pas précisé ici. S'appuie sur le spec de l'Undercover (`2026-11-15-undercover-design.md`) pour la distribution secrète et le vote à voix haute.

## 1. Intention

Ajouter le Loup-Garou à Bamboche pour jouer en soirée sans cartes, avec le téléphone qui sert déjà aux autres jeux. **Il n'y a pas de meneur** : tout le monde joue. Le téléphone est posé au milieu de la table et l'app mène la partie **à voix haute**, avec des **phrases enregistrées** intégrées à l'app. Elle appelle chaque rôle la nuit ; le joueur appelé se penche et touche l'écran. Le jour, elle annonce les morts, et le village débat puis vote à voix haute.

L'app ne remplace pas la discussion. Elle distribue les rôles en secret, mène la nuit, retient les actions de chacun, annonce les morts, applique les pouvoirs, détecte la fin et révèle les rôles.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Partie complète : préparation et composition, distribution secrète des rôles, nuits menées à voix haute, jours (annonce des morts, vote, révélation), pouvoirs, fin de partie.
- Rôles : Loups-garous, Villageois, Voyante, Sorcière, Chasseur, Cupidon, Petite fille.
- Voix enregistrée, intégrée à l'app, disponible hors ligne dès l'installation.
- Reprise après fermeture de l'app, sans jamais réafficher une information secrète hors du rôle concerné.
- Écran de distribution « Passe le téléphone à… / voir mon rôle » commun à l'Undercover et au Loup-Garou.

**Non-objectifs**
- Mode avec un meneur humain qui tient le téléphone.
- Points, série de parties, tableau des scores (on joue une partie, puis « Rejouer »).
- Autres rôles (Salvateur, Capitaine, Ancien, Idiot du village, etc.) : plus tard.
- Vote secret sur le téléphone : le vote se fait à voix haute, comme dans l'Undercover.
- Voix de synthèse du téléphone (écartée par le partenaire).
- Chrono du débat.
- Variante où le rôle d'un mort reste caché.
- Modifier les phrases dans l'app (on peut remplacer les fichiers dans le dépôt, voir §8).
- Plusieurs téléphones.

**Anti-objectifs (échec même si « ça marche »)**
- Qu'un joueur apprenne une information secrète : rôle affiché sans geste, écran resté sur une information secrète quand le joueur se rendort, reprise qui réaffiche un rôle, la vision de la Voyante ou la victime montrée à la Sorcière sans que la voix ait d'abord réveillé ce rôle.
- Que l'app trahisse qui a tué qui : l'annonce du matin ne dit jamais si un mort vient des loups ou de la Sorcière.
- Une nuit muette sans que ce soit signalé (son bloqué, fichier manquant).
- Un écran de nuit lumineux qui éclaire la pièce et attire les regards.
- Perdre la partie parce que l'app s'est fermée.
- Petits textes ou petits boutons en plein jeu.

## 3. Contraintes

Celles du spec général : PWA hors ligne, GitHub Pages, smartphone portrait une main, iOS sans vibration, écran allumé (Wake Lock), charte « touche de jeu », un seul bouton jaune par écran.

- **Son sur iOS** : la lecture ne peut démarrer qu'après un geste. Chaque nuit commence par un tap (« Lancer la nuit »), qui débloque le son ; ensuite les phrases s'enchaînent sans geste. Comme les Cris d'animaux, on utilise **un seul élément `<audio>`** pour tout le jeu, qu'iOS garde débloqué après le premier tap (`src/games/animaux/audio.ts`).
- **Nom** : « Loup-Garou » est un terme générique (contrairement à « Les Loups-garous de Thiercelieux »). Il respecte la règle du spec général sur les noms de marque.
- **Taille** : les phrases enregistrées doivent rester sous **1,5 Mo** au total, pour être mises dans le précache sans alourdir l'installation.

## 4. Approches considérées

**Qui tient le téléphone la nuit**

| Approche | Pour | Contre |
|---|---|---|
| A. Un meneur humain qui ne joue pas ; l'app est son aide-mémoire | Le plus simple, fidèle au jeu de cartes | Une personne ne joue pas |
| **B. Téléphone posé au milieu, l'app mène à voix haute (retenue)** | Tout le monde joue ; l'app apporte ce que les cartes ne font pas | Il faut du son ; on entend quelqu'un se pencher (comme avec un meneur) |
| C. Le téléphone passe de main en main chaque nuit | Secret parfait | Un passage par joueur et par nuit, les loups ne peuvent pas se concerter ; défaut déjà écarté pour l'Undercover |

**La voix**

| Approche | Pour | Contre |
|---|---|---|
| **Phrases enregistrées, intégrées à l'app (retenue)** | Même voix partout, ambiance soignée, hors ligne, aucun risque de téléphone sans voix française | Un nouveau rôle demande d'enregistrer ses phrases |
| Voix de synthèse du téléphone | Rien à préparer, peut dire les prénoms | Qualité variable, souvent robotique ; certains Android sans voix française → nuit muette |
| Mélange (enregistré la nuit, synthèse pour les prénoms) | — | Deux voix différentes pour un gain faible : la nuit, aucun prénom n'est dit, et le jour les noms s'affichent |

Les phrases enregistrées suffisent parce que **la nuit, l'app ne dit jamais un prénom** : les noms ne s'affichent que pour le joueur qui agit. Le jour, tout le monde a les yeux ouverts, donc les morts s'affichent en grand.

**Organisation du code**

| Approche | Pour | Contre |
|---|---|---|
| **Module calqué sur les autres jeux, avec l'écran de distribution de l'Undercover rendu commun (retenue)** | Cohérent, testable ; le spec de l'Undercover prévoyait d'extraire cet écran dès qu'un deuxième jeu en aurait besoin | Petite retouche de l'Undercover |
| Copier l'écran de distribution dans le Loup-Garou | Ne touche pas l'Undercover | Deux copies du même écran sensible à maintenir |

Le partenaire a choisi B (téléphone au milieu) et les phrases enregistrées. L'organisation du code est un choix du rédacteur.

## 5. Règles

La liste des rôles vient du partenaire. Les règles détaillées sont les règles classiques, proposées par le rédacteur et présentées au partenaire sans objection ; elles sont marquées *(choix du rédacteur)* quand elles s'écartent d'une évidence.

### 5.1 Rôles

| Rôle | Camp | Pouvoir |
|---|---|---|
| Loup-garou | Loups | Chaque nuit, les loups désignent ensemble une victime. |
| Villageois | Village | Aucun. |
| Voyante | Village | Chaque nuit, voit le rôle exact d'un joueur. |
| Sorcière | Village | Une potion de vie (sauve la victime des loups) et une potion de mort (tue un joueur), chacune utilisable une fois dans la partie. Peut utiliser les deux la même nuit. |
| Chasseur | Village | Quand il meurt, quelle que soit la cause, il emporte un joueur de son choix. |
| Cupidon | Village | La première nuit, désigne deux amoureux (il peut se choisir lui-même). |
| Petite fille | Village | Peut entrouvrir les yeux pendant le tour des loups. L'app n'a rien à faire pour elle. |

### 5.2 Composition

- Joueurs : **tous les joueurs de la liste de la soirée** (`lib/players`), comme l'Undercover. Liste figée au lancement de la partie.
- **5 à 20 joueurs** *(choix du rédacteur)*.
- Nombre de loups proposé selon le nombre de joueurs, modifiable : 5–7 → 1, 8–11 → 2, 12–17 → 3, 18–20 → 4 *(choix du rédacteur, proche des recommandations courantes)*.
- Chaque rôle spécial (Voyante, Sorcière, Chasseur, Cupidon, Petite fille) s'active ou se retire. Choix mémorisés dans le stockage local ; par défaut, tous actifs. À 5 joueurs, cette composition par défaut (1 loup + 5 rôles) ne tient pas : le message invite à retirer un rôle *(choix du rédacteur : pas de retrait automatique, qui surprendrait)*.
- Le reste des joueurs est Villageois.
- Validation (bouton Lancer désactivé avec message) : au moins 1 loup ; loups **strictement moins nombreux** que les autres joueurs (sinon la partie serait finie avant de commencer) ; loups + rôles spéciaux ≤ nombre de joueurs.
- La composition est **publique** : elle s'affiche sur l'écran de préparation, que tout le monde peut voir.

### 5.3 Distribution

Les rôles sont tirés au sort. Chaque joueur, dans l'ordre de la liste, découvre son rôle en secret : nom du rôle, camp, pouvoir en une ou deux phrases. Les loups ne voient pas la liste des autres loups : ils se découvrent la première nuit, en se réveillant ensemble, comme dans le jeu de cartes.

### 5.4 Nuit

Ordre des appels, chacun seulement si le rôle fait partie de la composition **et est encore en vie** :

1. *(Première nuit seulement)* **Cupidon** : choisit deux noms parmi tous les joueurs (lui compris), confirme. La voix lui demande d'aller toucher l'épaule des deux amoureux, puis de revenir toucher l'écran (« C'est fait »). Les amoureux, qui ont les yeux fermés, ne savent pas qui les a touchés. *(Choix du rédacteur : sans meneur, c'est la seule façon de prévenir les amoureux sans passer le téléphone.)*
2. *(Première nuit seulement, si Cupidon a joué)* **Amoureux** : la voix les réveille pour qu'ils se reconnaissent, attend environ 8 secondes, puis les rendort. Pas de geste sur le téléphone. Comme dans le jeu de cartes, chaque amoureux voit **qui** est l'autre mais pas son rôle ; dans un couple mixte, le loup le devine (son amoureux ne se réveille pas avec les loups), le villageois peut l'apprendre de lui pendant la partie *(choix du rédacteur : règle classique, pas de passage de téléphone en plus)*.
3. **Voyante** : choisit un joueur en vie (sauf elle-même), confirme, voit son rôle exact en grand, touche « J'ai vu ».
4. **Loups-garous** : se réveillent ensemble, se mettent d'accord en silence, l'un d'eux touche la victime et confirme. Choix parmi les joueurs en vie qui ne sont pas loups. Une victime est obligatoire *(choix du rédacteur)*. La première nuit, la phrase leur dit aussi de se reconnaître.
5. **Sorcière** (appelée tant qu'elle est en vie, même sans potion, pour ne pas révéler qu'elle n'en a plus *(choix du rédacteur)*) :
   - elle voit la victime des loups (« Les loups ont choisi Tom ») ;
   - si elle a encore la potion de vie : « Sauver Tom ? » Oui / Non (elle peut se sauver elle-même) ;
   - si elle a encore la potion de mort : « Tuer quelqu'un ? » parmi les joueurs en vie (sauf elle-même), ou « Personne » ;
   - sans aucune potion : « Tu n'as plus de potion », bouton OK.

Chaque appel suit le même schéma : phrase « X, réveille-toi… » → écran d'action → geste du joueur → **écran noir immédiat** → phrase « X, rendors-toi » → courte pause (2 à 3 secondes) → appel suivant.

Un rôle mort ou absent de la composition **n'est pas appelé**. Cela ne trahit rien : la composition est publique et le rôle de chaque mort est révélé. *(Choix du rédacteur. Le partenaire avait entendu « l'app appelle quand même un rôle mort ou absent » au début de la discussion ; c'est inutile ici, puisque ces informations sont déjà connues de tous.)*

### 5.5 Jour

1. « Le village se réveille. » L'écran repasse en couleurs.
2. **Annonce** : « Cette nuit, Tom est mort » (ou « Personne n'est mort cette nuit », ou deux morts). Chaque mort voit son rôle révélé. Quand il y a deux morts, ils sont affichés dans un ordre qui ne dépend pas de la cause (par ex. l'ordre de la liste des joueurs), **jamais avec la cause**.
3. **Conséquences**, enchaînées jusqu'à ce qu'il n'y en ait plus (voir 5.6) : amoureux qui meurt de chagrin, tir du Chasseur.
4. Vérification de la fin de partie (5.7).
5. **Débat** puis **vote à voix haute** : comme l'Undercover, le groupe règle les égalités de vive voix. On touche le nom de l'éliminé, on confirme (« Éliminer Tom ? »), son rôle est révélé. Un bouton secondaire « Personne aujourd'hui » permet de ne pas éliminer *(choix du rédacteur)*.
6. Conséquences de l'élimination, vérification de la fin.
7. « Lancer la nuit » (tap qui débloque aussi le son) → nuit suivante.

### 5.6 Morts en chaîne

- **Amoureux** : quand l'un meurt, l'autre meurt aussitôt de chagrin ; son rôle est révélé.
- **Chasseur** : quand il meurt (loups, Sorcière, vote, chagrin ou tir d'un autre chasseur — il n'y en a qu'un), il choisit un joueur en vie, publiquement, sur le téléphone. Tir obligatoire *(choix du rédacteur)*. S'il meurt la nuit, il tire au matin, après l'annonce.
- Les conséquences s'enchaînent dans l'ordre où elles apparaissent, jusqu'à épuisement ; la fin de partie se vérifie ensuite.

### 5.7 Fin de partie

Si Cupidon lie un loup et un non-loup, c'est un **couple mixte** : les deux amoureux quittent leur camp et ne gagnent qu'ensemble, s'ils sont les deux derniers en vie. Le loup amoureux continue de se réveiller avec les loups. Un couple de deux villageois ou de deux loups reste dans son camp.

Vérification après chaque série de morts, dans cet ordre :
1. **Plus personne en vie** → personne ne gagne.
2. **Couple mixte vivant et seuls survivants** → les amoureux gagnent.
3. **Plus aucun loup-garou en vie** (loup d'un couple mixte compris) → le village gagne.
4. **Loups en vie hors couple mixte ≥ tous les autres joueurs en vie** → les loups gagnent.
5. Sinon, la partie continue.

*(Choix du rédacteur pour les cas du couple mixte ; le partenaire a validé le principe « un loup et un villageois amoureux gagnent ensemble s'ils sont les deux derniers en vie ».)*

## 6. Parcours et écrans

Routes : `#/loupgarou` (préparation) et `#/loupgarou/partie` (partie et fin).

1. **Préparation « Qui joue ? »** : liste des joueurs de la soirée, bouton « Configurer les joueurs » (→ `/joueurs` puis retour, comme l'Undercover), nombre de loups (`Stepper`), une ligne `Switch` par rôle spécial, résumé de la composition (« 2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille · 1 villageois »), bouton **Lancer** désactivé avec message si la composition n'est pas valide.
2. **Distribution** : écran commun avec l'Undercover (« Passe le téléphone à Léa » → « C'est moi, voir mon rôle » → carte du rôle → « J'ai retenu »). Même garde-fou contre le double tap, rôle jamais rendu avant le geste, disparition immédiate.
3. **Avant la première nuit** : « Posez le téléphone au milieu et montez le son », bouton secondaire « Tester le son » (joue une phrase courte), bouton jaune **« Lancer la nuit »**.
4. **Nuit** : écrans **sombres** (fond quasi noir, texte atténué, aucun aplat de couleur vive, aucun bouton jaune), noms en grosses touches sombres. Pendant que la voix parle et entre deux appels, l'écran est noir. Chaque choix demande une confirmation (« Tom ? » Valider / Changer). Un petit bouton pause discret reste accessible.
5. **Réveil et annonce** : couleurs du jeu, morts en grand avec leur rôle, puis écrans de conséquences (« Léa meurt de chagrin », « Le Chasseur emporte quelqu'un » → choix).
6. **Débat et vote** : liste des joueurs en vie, bouton « Passer au vote », puis une grosse touche par joueur, confirmation, révélation du rôle.
7. **Fin de partie** : camp gagnant en grand (avec une phrase de victoire), rôle de chaque joueur (amoureux signalés), boutons **« Rejouer »** (mêmes joueurs, même composition, nouveau tirage) et « Accueil ».
8. **Menu pause** : reprendre ; **revoir son rôle** seulement le jour (choisir son nom parmi les joueurs en vie → « Passe le téléphone à… » → rôle → retour) ; quitter la partie (avec confirmation). La nuit : reprendre ou quitter seulement.
   - « Revoir son rôle » montre la carte du rôle et, pour un amoureux, une ligne de plus : « Tu es amoureux de Léa. Si l'un meurt, l'autre aussi. Si vous êtes les deux derniers en vie, vous gagnez ensemble. » (vrai pour tous les couples), sans le rôle de l'amoureux. Rien d'autre (ni autres loups, ni visions passées, ni potions : l'écran de nuit de la Sorcière ne propose que les potions restantes) *(choix du rédacteur)*.

Pas de maquettes sur le canvas avant le code *(choix du rédacteur, comme pour l'Undercover)* : les écrans suivent la charte et cette description ; le style des écrans de nuit, nouveau dans l'app, est vérifié dans l'app par le partenaire en fin de construction.

## 7. Voix et son

- **Une phrase = un fichier** court, en mono, dans `public/loupgarou/voix/<id>.mp3`, avec un léger fond sonore de nuit mixé dans le fichier (pas de second élément audio en boucle : un seul `<audio>`, plus fiable sur iOS).
- **Liste indicative** (à finaliser par le constructeur) : test du son ; la nuit tombe ; Cupidon réveil / toucher les épaules / rendors-toi ; amoureux réveil / rendormez-vous ; Voyante réveil / rendors-toi ; loups réveil (première nuit, avec « reconnaissez-vous ») / loups réveil / rendormez-vous ; Sorcière réveil / rendors-toi ; le village se réveille ; victoire du village, des loups, des amoureux, de personne. Les phrases ne changent jamais selon l'état de la partie (par ex. la phrase de la Sorcière est la même avec ou sans potion), pour ne rien laisser deviner à ceux qui écoutent.
- **Fabrication** : un script du dépôt (comme `import-animals`) génère tous les fichiers à partir d'un fichier source `{ id, texte }` avec une **voix de synthèse sous licence libre autorisant la redistribution**, et les met au format avec ffmpeg (`ffmpeg-static`, déjà en dépendance). La voix est créditée dans le jeu si sa licence le demande. Le constructeur fait écouter la voix choisie au partenaire sur deux ou trois phrases avant de tout générer *(choix du rédacteur)*.
  - Le script ne sert qu'au développeur : il peut s'appuyer sur un moteur de synthèse hors npm (par ex. Piper, binaire et modèle de voix téléchargés sur la machine du développeur), à condition que l'installation soit décrite dans le README. Les fichiers générés sont versionnés : l'app et la CI n'ont pas besoin du moteur.
  - Si la voix ne plaît pas au partenaire : le constructeur propose d'autres voix libres ; à défaut, le partenaire enregistre lui-même les phrases (mécanisme de remplacement ci-dessous), et le script se limite à nettoyer, normaliser le volume et mixer le fond sonore. Le plafond de 1,5 Mo vaut dans tous les cas.
  - La voix est produite tôt dans la construction : une nuit complète ne peut pas se tester sans elle.
- **Remplacement** : les noms de fichiers sont fixes ; on peut remplacer un fichier par un enregistrement maison du même nom (documenté dans le README).
- **Hors ligne** : les fichiers sont dans le **précache** du service worker (contrairement aux Cris d'animaux) : il faut ajouter leur motif à `globPatterns` dans `vite.config.ts`.
- **Lecture** : même approche que le lecteur des Cris d'animaux (un seul élément, détection d'erreur et de non-démarrage, refus de lecture remonté). Le lecteur peut être rendu commun ou adapté, au choix du constructeur. Les phrases s'enchaînent sur la fin de lecture.
- **Son bloqué ou fichier manquant** : l'écran sort du noir et affiche « Le son ne marche pas » avec **Réessayer**. Quelqu'un ouvre les yeux pour le toucher ; c'est assumé. Le bouton « Tester le son » sert à vérifier avant la première nuit.
- Le réglage global « Sons et vibrations » coupe les petits sons de l'app mais **pas la voix**, sans laquelle le jeu ne se joue pas *(choix du rédacteur)*.

## 8. Sauvegarde et reprise

- État sauvegardé à chaque action (`session.ts`, clé `loupgarou:game`), `setActiveGame('loupgarou')` pendant la partie, retiré à la fin ou à l'abandon.
- L'état contient : joueurs figés, composition, rôles, amoureux, vivants et morts (avec la cause, jamais affichée en cours de partie), potions restantes, numéro de nuit, phase et étape en cours, actions de la nuit en cours (victime des loups, choix de la Sorcière), conséquences en attente (chagrin, tir du Chasseur), vainqueur.
- **Reprise sans fuite** :
  - pendant la distribution → « Passe le téléphone à <joueur dont c'est le tour> », jamais sur la carte du rôle ;
  - pendant la nuit → écran « La nuit reprend. Fermez tous les yeux » avec un bouton « Reprendre la nuit » (nécessaire aussi pour débloquer le son), puis l'étape en cours **recommence par sa phrase de réveil**. Le résultat d'une étape n'est enregistré qu'à sa validation ; une étape interrompue se rejoue en entier. Si la Voyante avait confirmé son choix sans toucher « J'ai vu », la vision se réaffiche après sa phrase de réveil ;
  - le jour → les écrans publics (annonce, conséquences, vote, révélation) peuvent se réafficher tels quels.
- Carte de reprise sur l'accueil (`ResumeSheet` dans `App.svelte`) : par ex. « Loup-Garou · Nuit 2 » / « 7 joueurs en vie ».
- État illisible ou d'une autre version → ignoré, comme les autres jeux.
- Lancer le Loup-Garou alors qu'une partie d'un autre jeu est sauvegardée la remplace, comme les autres jeux.

## 9. Intégration dans l'app

- `src/games/loupgarou/module.ts` : id `loupgarou`, nom « Loup-Garou », joueurs 5 à 20, `settings: []` (la composition se règle sur l'écran de préparation, comme Mr White dans l'Undercover), route `/loupgarou`.
- **Couleur** : nouvelle couleur de jeu `loupgarou`, bleu lune `#6C9CFF` / ombre `#3B64C9`, texte nuit dessus *(choix du rédacteur)*. À ajouter à `GameColor`, à `tokens.css` et au §6 du spec général.
- **Icône** : nouvelle icône `moon` (croissant de lune, trait arrondi comme les autres) dans `lib/ui/icons.ts`.
- Ordre sur l'accueil : après l'Undercover *(choix du rédacteur)*.
- Routes branchées dans `App.svelte`, reprise ajoutée à la carte de reprise.
- **Écran de distribution commun** : l'écran `Deal` de l'Undercover devient un composant de `lib/ui/` paramétré (couleur, libellés, contenu révélé). L'Undercover garde exactement le même comportement et ses tests.
- README : Loup-Garou dans les jeux disponibles ; section « Voix du Loup-Garou » (régénérer les phrases, remplacer un fichier par sa propre voix).

## 10. Ce qui est réutilisé

`lib/players`, `lib/storage`, `lib/activeGame`, `lib/random` (tirages testables avec `test-rng`), `lib/feedback`, `lib/wakelock`, l'approche du lecteur audio des Cris d'animaux, et l'UI : `Screen`, `BigButton`, `IconButton`, `Stepper`, `Switch`, `TransitionScreen`, et l'écran de distribution rendu commun.

## 11. Laissé au constructeur

- Textes exacts des phrases et des écrans (dans le ton des autres jeux, tutoiement), choix de la voix de synthèse libre (sous réserve de l'écoute par le partenaire, §7).
- Découpage des fichiers et des écrans, forme de l'état, animations.
- Durées exactes des pauses entre les appels et de l'étape des amoureux.
- Tests : logique couverte par Vitest (composition proposée et validation, tirage des rôles, liste des appels de chaque nuit, résolution de la nuit avec potions, morts en chaîne, fins de partie dont le couple mixte, points de reprise) ; tests d'écran sur les points sensibles (rôle affiché seulement après le geste, écran noir après chaque action de nuit, reprise de nuit qui ne réaffiche rien avant la phrase de réveil, préparation bloquée si la composition n'est pas valide, annonce du matin sans la cause).
