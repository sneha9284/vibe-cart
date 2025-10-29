const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// 🗄️ Database setup (SQLite)
const db = new sqlite3.Database("./vibeCart.db", (err) => {
  if (err) console.error("Database error:", err);
  else console.log("✅ Connected to SQLite database");
});

// Create products table
db.run(
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    price REAL
  )`,
  (err) => {
    if (err) {
      console.error("Table creation error:", err);
    } else {
      // Check if products exist
      db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
        if (err) {
          console.error("Count check error:", err);
          return;
        }
        if (row.count === 0) {
          const stmt = db.prepare(
            "INSERT INTO products (name, price) VALUES (?, ?)"
          );
          const products = [
            ["Wireless Mouse", 499],
            ["Keyboard", 799],
            ["Headphones", 1299],
            ["Laptop Stand", 999],
            ["USB Cable", 199],
          ];
          for (const [name, price] of products) stmt.run(name, price);
          stmt.finalize();
          console.log("🛒 Added mock products");
        }
      });
    }
  }
);

// API: Get all products
app.get("/api/products", (req, res) => {
  db.all("SELECT * FROM products", (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

// Temporary in-memory cart
let cart = [];

// API: Get cart
app.get("/api/cart", (req, res) => {
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  res.json({ cart, total });
});

// API: Add to cart
app.post("/api/cart", (req, res) => {
  const { productId, qty } = req.body;
  db.get("SELECT * FROM products WHERE id = ?", [productId], (err, product) => {
    if (err || !product)
      return res.status(404).json({ error: "Product not found" });
    cart.push({ ...product, qty });
    res.json({ message: "Added to cart", cart });
  });
});

// API: Remove from cart
app.delete("/api/cart/:id", (req, res) => {
  const id = parseInt(req.params.id);
  cart = cart.filter((item) => item.id !== id);
  res.json({ message: "Removed from cart", cart });
});

// API: Checkout (mock)
app.post("/api/checkout", (req, res) => {
  const { cartItems } = req.body;
  const total = cartItems.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  const receipt = {
    total,
    timestamp: new Date().toLocaleString(),
  };
  cart = [];
  res.json({ message: "Checkout successful", receipt });
});

// Start server
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
