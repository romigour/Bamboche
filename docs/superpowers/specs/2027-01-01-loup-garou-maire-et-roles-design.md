# Bamboche — Loup-Garou : Maire et six rôles (design)

Date : 2027-01-01. Complète `2026-12-21-loup-garou-design.md`, qui reste la référence pour tout ce qui n'est pas précisé ici.

## 1. Intention

Le partenaire veut plus de rôles, et choisir à chaque partie ceux qu'il active, dans la limite du nombre de joueurs (il joue tantôt à peu, tantôt à beaucoup). Il a retenu : **Salvateur, Idiot du village, Corbeau, Ancien, Chien-loup, Loup blanc** et l'**option Maire**.

**Non-objectifs** : les autres rôles évoqués (Renard, Sœurs, Frères, Juge bègue, Servante dévouée, Grand méchant loup, Infect Père des loups, Enfant sauvage, Ange, Joueur de flûte, Montreur d'ours, Chevalier) ; compter les voix dans l'app (le vote reste à voix haute) ; ranger les joueurs dans l'ordre de la table.

**Anti-objectifs** : ceux du premier design. En particulier, l'annonce du matin ne dit jamais la cause d'une mort, et la voix ne dit rien qui dépende de l'état de la partie.

## 2. Approches

| Approche | Pour | Contre |
|---|---|---|
| **Étendre le déroulé actuel : une étape de nuit, une fonction pure et une phrase par rôle (retenue)** | Même forme que les rôles existants ; testable ; la reprise marche sans rien changer | Chaque rôle touche plusieurs fichiers |
| Moteur de rôles générique (chaque rôle déclare ses effets) | Ajouter un rôle toucherait un seul fichier | Réécriture d'un jeu qui marche, pour six rôles dont les effets ne se ressemblent pas |

## 3. Règles

Les pouvoirs viennent de la proposition acceptée par le partenaire. Les précisions marquées † sont des choix du rédacteur.

### 3.1 Rôles

| Rôle | Camp | Pouvoir |
|---|---|---|
| Salvateur | Village | Chaque nuit, avant les loups, protège un joueur (lui compris †), jamais le même deux nuits de suite. La protection vaut contre les loups et le Loup blanc, pas contre la Sorcière †. |
| Ancien | Village | Survit à la première attaque des loups qui aurait dû le tuer (ni protégé, ni sauvé †). S'il est éliminé **par le vote**, les villageois perdent leurs pouvoirs †. |
| Idiot du village | Village | Éliminé par le vote : démasqué, il reste en vie, ne vote plus et n'est plus proposé au vote †. Il meurt normalement dans tous les autres cas. |
| Corbeau | Village | Chaque nuit, après la Sorcière, peut désigner un joueur (pas lui †) qui commence le vote suivant avec 2 voix contre lui. Public le jour. |
| Chien-loup | Au choix | La première nuit, avant la Voyante, choisit en secret village ou loups. S'il choisit les loups, il se réveille avec eux. |
| Loup blanc | Seul | Se réveille avec les loups. Les nuits paires †, peut ensuite dévorer un autre loup. Gagne seul. |

- **Victime montrée à la Sorcière** : toujours celle que les loups ont choisie, même si elle est protégée ou si c'est l'Ancien †. La Sorcière ne sait donc rien de plus, et peut gâcher sa potion. La victime du Loup blanc ne lui est pas montrée †.
- **Ancien et pouvoirs perdus** : Voyante, Salvateur, Sorcière et Corbeau ne sont plus appelés ; le Chasseur n'emporte plus personne ; l'Idiot n'est plus épargné ; la Petite fille n'espionne plus. Les loups, le Loup blanc et le Chien-loup ne changent pas. La règle classique vaut aussi quand la Sorcière ou le Chasseur tue l'Ancien ; l'annoncer trahirait la cause d'une mort de la nuit, d'où la limite au vote.
- **Chien-loup** : la Voyante voit « Chien-loup », pas son choix †. Son camp n'est révélé qu'à la fin de la partie †. Il le relit dans « Revoir mon rôle ».
- **Loup blanc** : toujours appelé les nuits paires tant qu'il est en vie, même s'il est le dernier loup, pour ne rien trahir †.

Ordre des appels : Cupidon, Amoureux, Chien-loup (nuit 1) ; Voyante, Salvateur, Loups, Loup blanc (nuits paires), Sorcière, Corbeau.

### 3.2 Maire (option)

- C'est un titre, pas un rôle : il ne prend pas de place. Désactivé par défaut, choix mémorisé.
- **Élection** à voix haute le premier jour, après l'annonce des morts et leurs conséquences, avant le débat. N'importe quel vivant peut être élu. Obligatoire quand l'option est active †.
- Sa voix compte double et il tranche les égalités. L'app le rappelle pendant le débat et le vote ; le groupe compte les voix.
- **Succession** : quand il meurt, il désigne son successeur, après les autres conséquences (chagrin, tir du Chasseur) et seulement si la partie continue †. Un Idiot du village démasqué, qui ne vote plus, transmet aussi son titre †.

### 3.3 Composition

- Le Loup blanc et le Chien-loup s'ajoutent aux loups choisis. Les deux comptent comme loups pour la règle « loups moins nombreux que les autres joueurs » †.
- Nouveaux rôles désactivés par défaut ; les choix déjà mémorisés sont gardés.
- L'écran de préparation range les rôles par camp et dit combien de places il reste.

### 3.4 Fin de partie

Dans cet ordre :
1. Plus personne en vie → personne ne gagne.
2. Couple de deux camps différents, seuls survivants → les amoureux gagnent. Le Loup blanc forme toujours un tel couple †.
3. Plus aucun loup en vie (Loup blanc et Chien-loup loup compris) → le village gagne.
4. Loup blanc en vie → lui seul peut gagner parmi les loups : il gagne quand il ne reste au plus qu'un autre joueur †. S'il ne reste que des loups avec lui, la partie continue et les loups n'ont personne à dévorer.
5. Loups (hors couple de camps différents) au moins aussi nombreux que les autres → les loups gagnent.

**Avec un Maire** †, aux points 4 et 5, la voix double compte : si le Maire n'est pas du côté qui allait gagner, il faut une personne de plus, puisque le vote peut encore tourner.

## 4. Écrans et voix

- **Nuit** : mêmes écrans sombres. Le Loup blanc et le Corbeau ont un bouton « Personne ».
- **Jour** : écran « Élisez le Maire » ; conséquence « Tom était Maire » ; rappels (Maire, Corbeau, Idiot, pouvoirs perdus) au-dessus des noms pendant le débat et le vote.
- **Voix** : neuf phrases de plus (réveil et sommeil du Salvateur, du Chien-loup, du Loup blanc et du Corbeau ; victoire du Loup blanc), avec la même voix (Pierre). Le total reste sous 1,5 Mo.
- **Reprise** : une partie commencée avant cette version se reprend ; les nouvelles informations prennent leur valeur de départ.
