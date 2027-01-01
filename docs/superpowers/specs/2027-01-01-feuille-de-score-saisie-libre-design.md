# Feuille de score : saisie dans le désordre — document de conception

Date : 2027-01-01 · Statut : validé le 2027-01-01 · Complète `2026-11-16-feuille-de-score-design.md` (section 6.4)

## Intention

Noter les scores de la manche en cours dans l'ordre où les gens les annoncent, sans attendre que le premier de la liste ait fini de compter.

Aujourd'hui, seules les cases déjà remplies se touchent : les cases vides sont inertes et « Suivant » descend la liste depuis le haut. De plus, un nombre tapé est perdu si l'on touche une autre case sans faire « Suivant ».

## Objectifs

```
         M1  M2 │ Total
Léa      12  [ ]│  12    ← vide, touchable
Tom       5  [8_]│  5    ← en cours
Inès     20  [ ]│  20    ← vide, touchable
```

- **Cases libres** : toutes les cases vides de la manche en cours sont des boutons. En toucher une la rend « en cours ».
- **« Suivant »** : enregistre, puis passe à la prochaine case vide en descendant, et remonte en haut de la liste si besoin. Après Tom : Inès, puis Léa.
- **Nombre tapé** : toucher une autre case l'enregistre dans la case que l'on quitte. Si rien n'a été tapé (case vide, valeur à corriger ou proposition de la Belote laissée telle quelle), rien n'est noté.
- **Fin de manche** : la manche est validée quand toutes ses cases sont remplies ; la suivante repart en haut de la liste.
- **Belote** : le complément à 162 est proposé dans les deux sens, même si l'on commence par la deuxième équipe.

## Non-objectifs

- Changer l'ordre des joueurs, pendant ou avant la partie.
- Sauter un joueur et valider une manche incomplète.
- Modifier le pavé, l'historique ou les bilans.

## Anti-objectifs

- Ralentir la saisie dans l'ordre : elle garde exactement les mêmes gestes.
- Inscrire un 0 à quelqu'un parce qu'on a seulement touché sa case.

## Contraintes

- Le pavé intégré reste le seul moyen de saisie, jamais le clavier du téléphone.
- Une feuille en cours enregistrée par la version actuelle doit s'ouvrir normalement après la mise à jour.
- Les protections contre le double tap sur « Suivant » restent en place.
- « Suivant » sur une case vide vaut toujours 0.

## Approches considérées

| Approche | Pour | Contre |
|---|---|---|
| **A. Rendre touchables les cases vides de la manche en cours (retenue)** | Un seul geste de plus, seulement quand on sort de l'ordre ; rien ne change sinon | « Suivant » doit retenir d'où il repart |
| B. Réordonner les joueurs | Ordre de table fidèle | L'ordre des annonces change à chaque manche |
| C. Un vrai champ de saisie par case | Familier | Ouvre le clavier du téléphone à la place du gros pavé |

Choix de l'utilisateur : **A**.

## Cas particuliers *(mes choix)*

- **Corriger une case déjà remplie** : après « Suivant », on revient à la case vide où l'on en était, pas à la première de la liste.
- **Le nombre enregistré en touchant une autre case complète la manche** : elle est validée comme avec « Suivant », et le message de fin s'affiche si la fin est atteinte. La case touchée reste sélectionnée derrière.
- **Un signe « - » seul, sans chiffre,** ne compte pas comme un nombre tapé.
- **Effacer un score mis chez la mauvaise personne** : toucher sa case, ⌫, puis toucher une autre case la revide. Seulement dans la manche en cours ; dans une manche déjà validée, l'ancienne valeur reste *(ajouté après relecture)*.
- **« Supprimer la dernière manche »** ramène en haut de la liste.

## Laissé au constructeur

- L'aspect exact d'une case vide touchable, dans le style des cases remplies, sans changer la hauteur des lignes.
- Le nom lu par les lecteurs d'écran pour une case vide (elle n'a pas de texte), par exemple « Noter Tom ».
