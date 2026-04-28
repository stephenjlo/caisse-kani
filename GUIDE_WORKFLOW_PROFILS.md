# Guide Opérationnel Par Profil

Ce document explique, étape par étape, le workflow métier optimal pour utiliser l'application `caisse` avec les 3 profils:
- Super Admin (`ROLE_ADMIN`)
- Trésorier (`ROLE_TREASURER`)
- Membre (`ROLE_MEMBER`)

## 1. Accès et comptes de test

URLs:
- Front (SPA): `http://localhost:9091`
- Admin Symfony/EasyAdmin: `http://localhost:8082/admin`
- API docs (JWT requis): `http://localhost:8082/api`

Comptes (mot de passe: `password`):
- `admin@caisse.local` (Super Admin)
- `treasurer@caisse.local` (Trésorier)
- `member1@caisse.local` (Membre)
- `member2@caisse.local` (Membre)
- `member3@caisse.local` (Membre)

## 2. Logique métier à garder en tête

1. Solde global = `Entrées - Sorties`.
2. `period_id` d'un mouvement vient de l'évènement/occurrence source, pas directement de `date_operation`.
3. Paiement ordinaire:
- Un paiement peut couvrir plusieurs occurrences impayées (FIFO).
- Les allocations doivent rester traçables.
4. Paiement exceptionnel:
- Un membre peut payer en plusieurs fois.
- Le surpaiement devient reliquat (crédit).
5. Décaissement exceptionnel:
- Peut être financé par plusieurs sources (`EXCEPTIONAL` + `ORDINARY`).
- La somme des lignes de breakdown doit être égale au total.

## 3. Profil 1: Super Admin (ROLE_ADMIN)

### Mission
- Mettre en place et contrôler le cadre de gestion.
- Autoriser/sécuriser les paramètres de base.
- Gérer les suppressions sensibles si nécessaire.

### Workflow détaillé

1. Ouvrir `http://localhost:8082/admin`.
2. Se connecter via popup HTTP Basic avec `admin@caisse.local`.
3. Vérifier les paramètres dans le menu `Paramétrage`.
4. `Catégories évènement`:
- Garder `ORDINARY` et `EXCEPTIONAL` actifs.
- Ajouter une catégorie seulement si besoin métier réel.
5. `Types de période`:
- Ex: `MONTH`, `QUARTER`.
- S'assurer qu'au moins un type est actif.
6. `Périodes`:
- Créer les périodes de travail (date début, date fin, statut).
- Clore les périodes terminées (`CLOSED`), laisser la période courante en `OPEN`.
7. `Séries ordinaires`:
- Définir la récurrence (ex: `WEEKLY`, intervalle `2`, `SUNDAY`).
- Définir le montant standard par occurrence.
8. `Occurrences`:
- Vérifier la génération/saisie des occurrences avec la bonne période.
- Mettre à jour le statut (`OPEN`, `CLOSED`, `CANCELLED`) selon la réalité.
9. `Évènements exceptionnels`:
- Définir nom, période, montant attendu par membre.
- Gérer le statut (`OPEN`/`CLOSED`) et le bénéficiaire en fin de cycle.
10. Contrôle final:
- Ouvrir le front `http://localhost:9091/admin/dashboard`.
- Vérifier cohérence des soldes et catégories.

### Contrôles hebdomadaires recommandés

1. Aucune période en doublon.
2. Aucun évènement exceptionnel actif sans objectif clair.
3. Les occurrences à venir sont bien en `OPEN`.
4. Les suppressions sont limitées aux erreurs de saisie avérées.

## 4. Profil 2: Trésorier (ROLE_TREASURER)

### Mission
- Exécuter les opérations quotidiennes.
- Enregistrer les paiements, décaissements et suivis.
- Produire une vision de trésorerie fiable.

### Workflow quotidien

1. Se connecter sur `http://localhost:9091` avec `treasurer@caisse.local`.
2. Aller sur `Administration > Dashboard admin`.
3. Lire:
- Solde global
- Soldes par catégorie (`ORDINARY`, `EXCEPTIONAL`, `LOAN`)
- Solde par membre

### Paiement ordinaire (FIFO)

1. Aller sur `Administration > Saisies`.
2. Onglet `Paiement ordinaire`.
3. Renseigner:
- Membre
- Occurrence
- Montant
- Date opération
- Option `Rattrapage FIFO activé`
4. Valider.
5. Vérifier le bloc `Résultat d'allocation` (traçabilité des occurrences couvertes).

### Paiement exceptionnel

1. Dans `Administration > Saisies`, onglet `Paiement exceptionnel`.
2. Renseigner:
- Évènement exceptionnel
- Membre
- Montant
- Date opération
3. Valider.
4. Vérifier le reliquat affiché (`Payé`, `Dû`, `Reliquat`).

### Décaissement exceptionnel

1. Aller sur `Administration > Décaissement`.
2. Renseigner:
- Évènement exceptionnel
- Bénéficiaire
- Montant total
- Date opération
- Option de clôture
3. Ajouter les lignes de source (`ORDINARY`/`EXCEPTIONAL`).
4. Vérifier la règle: `Somme des sources = Total`.
5. Valider.

### Gestion complémentaire

1. Aller sur `Administration > Gestion` pour accès rapide API/docs.
2. Vérifier les endpoints de reporting si besoin d'audit.

### Prêts (état actuel)

Les endpoints existent côté API (`/loans/...`), mais le front admin actuel ne propose pas encore un écran dédié d'approbation/décaissement.  
Le suivi est visible côté dashboard/soldes et côté pages membres pour l'historique.

## 5. Profil 3: Membre (ROLE_MEMBER)

### Mission
- Suivre sa situation.
- Vérifier ses statuts de cotisation.
- Faire sa demande de prêt.

### Workflow quotidien

1. Se connecter sur `http://localhost:9091` avec un compte membre.
2. `Dashboard`:
- Voir statut global (ordinaire, exceptionnel, reliquat).
3. `Mouvements`:
- Consulter son historique personnel.
4. `Occurrences`:
- Vérifier paiement/dû par occurrence.
5. `Exceptionnels`:
- Vérifier paiement/dû/crédit par évènement.
6. `Prêts`:
- Soumettre une demande.
- Suivre le statut (`REQUESTED`, `APPROVED`, `DISBURSED`, `CLOSED`).

## 6. Workflow de démarrage recommandé (équipe)

1. Super Admin:
- Vérifie catégories, types de période, périodes, séries, occurrences.
2. Trésorier:
- Enregistre les paiements ordinaires de la réunion.
- Enregistre les paiements exceptionnels.
- Exécute les décaissements validés.
3. Membres:
- Contrôlent leurs statuts après saisie.
- Signalent les écarts rapidement.
4. Fin de semaine:
- Trésorier vérifie que les soldes dashboard = opérations saisies.
5. Fin de période:
- Super Admin/Trésorier clôturent les éléments nécessaires.

## 7. Erreurs fréquentes à éviter

1. Clôturer un évènement exceptionnel avant le décaissement final.
2. Saisir un décaissement avec breakdown incomplet.
3. Utiliser une mauvaise occurrence/période pour une saisie.
4. Modifier des paramètres structurants en pleine période sans validation.

## 8. Résultat attendu d'une utilisation optimale

1. Chaque opération est traçable.
2. Les soldes global/catégories/membres restent cohérents.
3. Les membres comprennent clairement leur statut (`à jour`, `dû`, `reliquat`).
4. Les décisions de trésorerie reposent sur des données fiables et à jour.
