# Atelier — boutique e-commerce avec Stripe

Projet de démonstration : catalogue, panier conservé dans le navigateur et paiement par Stripe Checkout.

## Ce qu'il faut savoir

- GitHub sert à stocker le code.
- **GitHub Pages ne peut pas exécuter le serveur Node.js.** Le paiement nécessite un serveur privé qui garde la clé secrète Stripe.
- Ce projet sert le site et l'API depuis le même serveur Node.js. Tu peux mettre tout le dépôt sur GitHub puis le déployer sur Render (ou un autre hébergeur Node.js).
- Le catalogue et les prix sont vérifiés côté serveur. Les numéros de carte ne passent jamais par ton site : Stripe héberge la page de paiement.

## 1. Pré-requis

Installe Node.js 20 ou plus récent et crée un compte Stripe. Commence en mode test Stripe.

## 2. Installation en local

```bash
npm install
```

Copie `.env.example` vers `.env`, puis renseigne ta clé secrète de test Stripe :

```env
STRIPE_SECRET_KEY=sk_test_...
BASE_URL=http://localhost:3000
PORT=3000
```

Ne partage jamais le fichier `.env` et ne téléverse jamais une clé secrète sur GitHub.

Démarre le site :

```bash
npm start
```

Ouvre http://localhost:3000

## 3. Tester le paiement

Utilise le mode test Stripe et les numéros de carte de test publiés dans la documentation officielle Stripe. N'utilise pas de vraie carte pour les tests.

## 4. Publier sur GitHub

1. Crée un nouveau dépôt GitHub.
2. Envoie tous les fichiers du projet, sauf `.env` et `node_modules`.
3. Vérifie que `.gitignore` exclut bien `.env`.

## 5. Déployer le serveur

Sur Render, crée un nouveau **Web Service** relié à ton dépôt GitHub :

- Runtime : Node
- Build command : `npm install`
- Start command : `npm start`

Ajoute les variables d'environnement dans les paramètres du service :

- `STRIPE_SECRET_KEY` : ta clé secrète Stripe (mode test au début)
- `BASE_URL` : l'URL HTTPS fournie par Render, sans slash final

Après le déploiement, ouvre l'URL Render. Le site et l'API fonctionneront sur le même domaine.

## 6. Modifier les produits et les prix

Dans `server.js`, modifie le tableau `PRODUCTS`.

Les prix sont en centimes d'euro :
- `3990` = 39,90 €
- `1890` = 18,90 €
- `5990` = 59,90 €

Adapte aussi les textes et le nom de la boutique dans `public/index.html`.

## Avant une vraie mise en vente

Cette base est un prototype pédagogique, pas une boutique prête à traiter de vraies commandes à grande échelle. Avant d'accepter de vrais paiements, ajoute notamment :
- une base de données pour enregistrer les commandes ;
- un webhook Stripe vérifié avec la signature Stripe pour confirmer les paiements côté serveur et déclencher la livraison ;
- des pages légales adaptées (mentions légales, CGV, confidentialité, cookies si nécessaire) ;
- les informations réelles du vendeur, la livraison, les taxes et un processus de remboursement ;
- des tests de sécurité et de bout en bout.

La page de succès ne remplace jamais un webhook : un acheteur ne doit recevoir un produit qu'après confirmation serveur du paiement.
