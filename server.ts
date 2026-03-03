import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("unimart.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    pass TEXT,
    role TEXT,
    phone TEXT,
    dept TEXT,
    avatar TEXT,
    joined TEXT
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nameEn TEXT,
    nameTa TEXT,
    price INTEGER,
    mrp INTEGER,
    cat TEXT,
    icon TEXT,
    desc TEXT,
    img TEXT
  );

  CREATE TABLE IF NOT EXISTS rentals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customerId INTEGER,
    customerName TEXT,
    customerEmail TEXT,
    productId INTEGER,
    productName TEXT,
    productIcon TEXT,
    startDate TEXT,
    startTime TEXT,
    endDate TEXT,
    endTime TEXT,
    totalDays INTEGER,
    totalPrice INTEGER,
    idType TEXT,
    idNumber TEXT,
    idProof TEXT,
    livePhoto TEXT,
    note TEXT,
    status TEXT,
    submittedAt TEXT,
    autoVerification TEXT,
    reviewNote TEXT,
    reviewedBy TEXT,
    reviewedAt TEXT
  );
`);

// Seed initial data if empty
const userCount = db.prepare("SELECT count(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const insertUser = db.prepare("INSERT INTO users (name, email, pass, role, phone, dept, avatar, joined) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  insertUser.run("Admin User", "admin@unimart.in", "admin123", "admin", "9876543210", "Management", "https://picsum.photos/seed/admin/100/100", "2024-01-01");
  insertUser.run("Priya Sharma", "priya@unimart.in", "emp123", "employee", "9876543211", "Electronics", "https://picsum.photos/seed/priya/100/100", "2024-02-15");
  insertUser.run("Meera Iyer", "meera@gmail.com", "cust123", "customer", "9876543212", null, "https://picsum.photos/seed/meera/100/100", "2024-03-10");
}

const prodCount = db.prepare("SELECT count(*) as count FROM products").get() as { count: number };
if (prodCount.count === 0) {
  const insertProd = db.prepare("INSERT INTO products (nameEn, nameTa, price, mrp, cat, icon, desc, img) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  insertProd.run("MacBook Pro M3", "மேக்புக் ப்ரோ", 1500, 2500, "rent", "💻", "High performance laptop for rent", "https://picsum.photos/seed/mac/400/300");
  insertProd.run("Sony A7 IV Camera", "சோனி கேமரா", 800, 1200, "rent", "📷", "Professional mirrorless camera", "https://picsum.photos/seed/cam/400/300");
  insertProd.run("iPhone 15 Pro", "ஐபோன் 15", 1200, 2000, "rent", "📱", "Latest flagship smartphone", "https://picsum.photos/seed/iphone/400/300");
  insertProd.run("Electric Drill", "மின்சார துரப்பணம்", 200, 400, "rent", "🛠️", "Power tool for home repairs", "https://picsum.photos/seed/drill/400/300");
  insertProd.run("Gaming Console", "கேமிங் கன்சோல்", 500, 900, "rent", "🎮", "Next-gen gaming experience", "https://picsum.photos/seed/game/400/300");
  insertProd.run("Bluetooth Speaker", "ஸ்பீக்கர்", 1500, 2500, "buy", "🔊", "Premium sound quality", "https://picsum.photos/seed/speaker/400/300");
  insertProd.run("Smart Watch", "ஸ்மார்ட் வாட்ச்", 2000, 3500, "buy", "⌚", "Track your health and fitness", "https://picsum.photos/seed/watch/400/300");
  insertProd.run("Screen Repair", "திரை பழுது", 1200, 2000, "repair", "🔧", "Fast screen replacement service", "https://picsum.photos/seed/fix/400/300");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API Routes
  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT * FROM products").all();
    res.json(products);
  });

  app.post("/api/products", (req, res) => {
    const { nameEn, nameTa, price, mrp, cat, icon, desc, img } = req.body;
    const info = db.prepare("INSERT INTO products (nameEn, nameTa, price, mrp, cat, icon, desc, img) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(nameEn, nameTa, price, mrp, cat, icon, desc, img);
    res.json({ id: info.lastInsertRowid });
  });

  app.put("/api/products/:id", (req, res) => {
    const { nameEn, nameTa, price, mrp, cat, icon, desc, img } = req.body;
    db.prepare("UPDATE products SET nameEn=?, nameTa=?, price=?, mrp=?, cat=?, icon=?, desc=?, img=? WHERE id=?")
      .run(nameEn, nameTa, price, mrp, cat, icon, desc, img, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/products/:id", (req, res) => {
    db.prepare("DELETE FROM products WHERE id=?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/rentals", (req, res) => {
    const rentals = db.prepare("SELECT * FROM rentals ORDER BY id DESC").all();
    res.json(rentals.map(r => ({ ...r, autoVerification: r.autoVerification ? JSON.parse(r.autoVerification) : null })));
  });

  app.post("/api/rentals", (req, res) => {
    const r = req.body;
    const info = db.prepare(`
      INSERT INTO rentals (
        customerId, customerName, customerEmail, productId, productName, productIcon,
        startDate, startTime, endDate, endTime, totalDays, totalPrice,
        idType, idNumber, idProof, livePhoto, note, status, submittedAt, autoVerification
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      r.customerId, r.customerName, r.customerEmail, r.productId, r.productName, r.productIcon,
      r.startDate, r.startTime, r.endDate, r.endTime, r.totalDays, r.totalPrice,
      r.idType, r.idNumber, r.idProof, r.livePhoto, r.note, r.status, r.submittedAt,
      r.autoVerification ? JSON.stringify(r.autoVerification) : null
    );
    res.json({ id: info.lastInsertRowid });
  });

  app.put("/api/rentals/:id", (req, res) => {
    const { status, reviewNote, reviewedBy, reviewedAt } = req.body;
    db.prepare("UPDATE rentals SET status=?, reviewNote=?, reviewedBy=?, reviewedAt=? WHERE id=?")
      .run(status, reviewNote, reviewedBy, reviewedAt, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/employees", (req, res) => {
    const emps = db.prepare("SELECT * FROM users WHERE role='employee'").all();
    res.json(emps);
  });

  app.post("/api/employees", (req, res) => {
    const { name, email, pass, phone, dept, avatar, joined } = req.body;
    const info = db.prepare("INSERT INTO users (name, email, pass, role, phone, dept, avatar, joined) VALUES (?, ?, ?, 'employee', ?, ?, ?, ?)")
      .run(name, email, pass, phone, dept, avatar, joined);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/employees/:id", (req, res) => {
    db.prepare("DELETE FROM users WHERE id=? AND role='employee'").run(req.params.id);
    res.json({ success: true });
  });

  app.post("/api/login", (req, res) => {
    const { email, pass } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email=? AND pass=?").get(email, pass);
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
