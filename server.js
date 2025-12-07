const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = 8081;

app.use(cors());

app.use((req, res, next) => {
  res.set("expo-protocol-version", "1");
  res.set("expo-sfv-version", "0");
  next();
});

app.get("/status", (req, res) => {
  res.send("packager-status:running");
});

app.use(express.static("static-build"));

app.get("/ios/manifest.json", (req, res) => {
  res.set("Content-Type", "application/json");
  res.sendFile(path.join(__dirname, "static-build", "ios", "manifest.json"));
});

app.get("/android/manifest.json", (req, res) => {
  res.set("Content-Type", "application/json");
  res.sendFile(path.join(__dirname, "static-build", "android", "manifest.json"));
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "static-build", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Static Expo server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} to see the QR code`);
});
