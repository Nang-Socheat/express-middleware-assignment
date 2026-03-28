const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

// Load data and view templates at startup
const oilPriceData = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "oil-prices.json"), "utf-8"));
const layoutTemplate = fs.readFileSync(path.join(__dirname, "views", "layout.html"), "utf-8");
const dashboardContent = fs.readFileSync(path.join(__dirname, "views", "dashboard.html"), "utf-8");
const logoutContent = fs.readFileSync(path.join(__dirname, "views", "logout.html"), "utf-8");

// Helper: wraps page content inside the shared layout
function renderPage(title, content) {
  return layoutTemplate
    .replace("{{title}}", title)
    .replace("{{content}}", content);
}

// Auth credentials
const SECRET_TOKEN = "oil-price-secret-2026";
const DASHBOARD_USER = "admin";
const DASHBOARD_PASS = "energy123";

// Middleware 1: IP Filtering - only allow localhost
app.use((req, res, next) => {
  const clientIP = req.ip;
  const allowed = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
  if (allowed.includes(clientIP)) {
    next();
  } else {
    res.status(403).json({ error: "Forbidden: Your IP is not allowed" });
  }
});

// Middleware 2: CORS - restrict to local development origin
app.use(cors({
  origin: "http://localhost:3000"
}));

// Middleware 3: Rate Limiting - 10 requests per minute
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10,
  message: { error: "Too many requests, please try again later" }
});
app.use(limiter);

// Middleware 4: Bearer Token verification (used on API route)
function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid token" });
  }
  const token = authHeader.split(" ")[1];
  if (token !== SECRET_TOKEN) {
    return res.status(401).json({ error: "Invalid token" });
  }
  next();
}

// Middleware: Basic Auth verification (used on dashboard route)
function basicAuth(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Basic ")) {
    res.set("WWW-Authenticate", 'Basic realm="Dashboard"');
    return res.status(401).send("Authentication required");
  }
  const base64 = authHeader.split(" ")[1];
  const decoded = Buffer.from(base64, "base64").toString("utf-8");
  const [user, pass] = decoded.split(":");
  if (user === DASHBOARD_USER && pass === DASHBOARD_PASS) {
    next();
  } else {
    res.set("WWW-Authenticate", 'Basic realm="Dashboard"');
    return res.status(401).send("Invalid credentials");
  }
}

// Route: GET /api/oil-prices (protected by Bearer Token)
app.get("/api/oil-prices", verifyToken, (req, res) => {
  res.json(oilPriceData);
});

// Route: GET /dashboard (protected by Basic Auth)
app.get("/dashboard", basicAuth, (req, res) => {
  const tableRows = oilPriceData.data.map(item => {
    const changeClass = item.change >= 0 ? "positive" : "negative";
    const sign = item.change >= 0 ? "+" : "";
    return `<tr>
      <td>${item.symbol}</td>
      <td>${item.name}</td>
      <td>${item.price}</td>
      <td class="${changeClass}">${sign}${item.change}</td>
    </tr>`;
  }).join("");

  // Fill in the dashboard template, then wrap it in the layout
  const filledContent = dashboardContent
    .replace("{{market}}", oilPriceData.market)
    .replace("{{last_updated}}", oilPriceData.last_updated)
    .replace("{{tableRows}}", tableRows);

  res.send(renderPage("Oil Price Dashboard", filledContent));
});

// Route: GET /logout (clears Basic Auth session)
app.get("/logout", (req, res) => {
  res.set("WWW-Authenticate", 'Basic realm="Dashboard"');
  res.status(401).send(renderPage("Logged Out", logoutContent));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
