require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const path = require("path");
const Stripe = require("stripe");

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  console.error("Erreur : la variable STRIPE_SECRET_KEY est manquante.");
  process.exit(1);
}

const stripe = new Stripe(stripeSecretKey);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'", "https://api.stripe.com"],
      frameSrc: ["https://js.stripe.com", "https://hooks.stripe.com"],
    },
  },
}));
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Catalogue de démonstration. Les prix sont définis côté serveur,
// jamais acceptés depuis le navigateur.
const PRODUCTS = [
  {
    id: "sac-urbain",
    name: "Sac urbain",
    description: "Un sac pratique pour tous les jours.",
    price: 3990,
    emoji: "🎒",
    color: "lavender"
  },
  {
    id: "gourde-design",
    name: "Gourde design",
    description: "Une gourde réutilisable de 500 ml.",
    price: 1890,
    emoji: "🧴",
    color: "mint"
  },
  {
    id: "casque-audio",
    name: "Casque audio",
    description: "Un casque confortable pour écouter ta musique.",
    price: 5990,
    emoji: "🎧",
    color: "peach"
  }
];

app.get("/api/products", (req, res) => {
  res.json(PRODUCTS);
});

app.post("/api/create-checkout-session", async (req, res) => {
  try {
    const cart = req.body?.cart;

    if (!Array.isArray(cart) || cart.length === 0 || cart.length > 30) {
      return res.status(400).json({ error: "Ton panier est vide ou invalide." });
    }

    const quantities = new Map();

    for (const item of cart) {
      const id = String(item?.id || "");
      const quantity = Number(item?.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return res.status(400).json({ error: "Quantité invalide (1 à 10 par produit)." });
      }

      quantities.set(id, (quantities.get(id) || 0) + quantity);
    }

    const line_items = [];

    for (const [id, quantity] of quantities.entries()) {
      const product = PRODUCTS.find((p) => p.id === id);
      if (!product || quantity > 10) {
        return res.status(400).json({ error: "Un produit de ton panier est invalide." });
      }

      line_items.push({
        quantity,
        price_data: {
          currency: "eur",
          unit_amount: product.price,
          product_data: {
            name: product.name,
            description: product.description
          }
        }
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items,
      billing_address_collection: "required",
      success_url: `${BASE_URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${BASE_URL}/index.html?payment=cancelled`
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Erreur Stripe :", error.message);
    res.status(500).json({ error: "Impossible de préparer le paiement. Réessaie plus tard." });
  }
});

// Vérifie la session auprès de Stripe avant d'afficher la confirmation.
app.get("/api/session-status", async (req, res) => {
  try {
    const sessionId = String(req.query.session_id || "");
    if (!sessionId.startsWith("cs_")) {
      return res.status(400).json({ error: "Identifiant de paiement invalide." });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    res.json({
      status: session.status,
      payment_status: session.payment_status,
      customer_email: session.customer_details?.email || null,
      amount_total: session.amount_total,
      currency: session.currency
    });
  } catch (error) {
    console.error("Vérification session :", error.message);
    res.status(400).json({ error: "Impossible de vérifier ce paiement." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Boutique disponible sur ${BASE_URL}`);
});
