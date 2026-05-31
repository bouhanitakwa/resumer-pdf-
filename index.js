require("dotenv").config();

const express = require("express");
const multer  = require("multer");
const path    = require("path");
const fs      = require("fs");

const { extractText } = require("./extractor");
const { summarize }   = require("./summarizer");

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Upload temporaire ─────────────────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 Mo max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") return cb(null, true);
    cb(new Error("Seuls les fichiers PDF sont acceptés."));
  },
});

// ── Fichiers statiques ────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ── Route principale ──────────────────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Route POST /upload ────────────────────────────────────────────────────────
app.post("/upload", upload.single("pdf"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier reçu." });
  }

  const filePath = req.file.path;
  const language = req.body.language || "français";

  try {
    // Étape 1 : Extraction du texte
    const { text, method, pages } = await extractText(filePath);

    if (!text || text.length < 20) {
      return res.status(422).json({
        error: "Impossible d'extraire du texte de ce PDF (fichier corrompu ou vide).",
      });
    }

    // Étape 2 : Résumé via Grok
    const summary = await summarize(text, language);

    res.json({
      success:  true,
      summary,
      meta: {
        filename:  req.file.originalname,
        pages,
        method,              // "native" ou "ocr"
        charCount: text.length,
      },
    });
  } catch (err) {
    console.error("[Server] Erreur :", err.message);
    res.status(500).json({ error: err.message });
  } finally {
    // Suppression du fichier temporaire
    fs.unlink(filePath, () => {});
  }
});

// ── Gestion des erreurs Multer ────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error("[Server] Erreur middleware :", err.message);
  res.status(400).json({ error: err.message });
});

// ── Démarrage ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n✅  PDF Summarizer démarré sur http://localhost:${PORT}\n`);
});
