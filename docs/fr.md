# Eau de Paris

Suivez depuis Gladys le compteur d'eau de votre logement à Paris.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Eau de Paris** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre [espace client Eau de Paris](https://agence.eaudeparis.fr/). Vous pouvez changer l'intervalle de rafraîchissement (4 heures par défaut). Enregistrez, puis utilisez **Tester la connexion** : l'intégration indique combien de contrats elle a trouvés. Le service n'existe qu'en France, et uniquement via le cloud : vos identifiants ne sont envoyés qu'à Eau de Paris.

## Utilisation

Chaque contrat devient un compteur d'eau dans l'onglet **Découverte** de Gladys. Ajoutez-le pour obtenir deux capteurs, en litres : l'**index du compteur** et la **consommation depuis le relevé précédent**. Les relevés viennent de l'opérateur : ils changent quand Eau de Paris en publie un nouveau (souvent chaque jour ou moins), pas en temps réel.

## Scènes et tableaux de bord

- **Déclencheur — Nouveau relevé du compteur** : se déclenche quand un nouvel index est publié. Filtre par compteur ; variables : index, consommation, date du relevé, contrat.
- **Action — Actualiser le relevé du compteur** : interroge le portail maintenant (un compteur, ou tous si aucun n'est choisi). Sorties : index, consommation, nouveau relevé ou non.
- **Widget — Compteur d'eau** : index, dernière consommation, date du relevé et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-eau-de-paris/issues).
