const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");

/**
 * Extrait le texte d'un PDF.
 * - PDF natif  → pdf-parse (rapide, pas de GPU)
 * - PDF scanné → pdf2pic + Tesseract.js OCR (CPU)
 */
async function extractText(filePath) {
  const buffer = fs.readFileSync(filePath);

  // ── Tentative 1 : extraction native ──────────────────────────────────────
  try {
    const data = await pdfParse(buffer);
    const text = data.text ? data.text.trim() : "";

    if (text.length > 100) {
      console.log(
        `[Extractor] PDF natif — ${text.length} caractères extraits.`
      );
      return { text, method: "native", pages: data.numpages };
    }

    console.log(
      "[Extractor] Texte natif insuffisant, passage en mode OCR…"
    );
  } catch (err) {
    console.warn("[Extractor] pdf-parse a échoué :", err.message);
  }

  // ── Tentative 2 : OCR via pdf2pic + Tesseract ────────────────────────────
  return await extractWithOCR(filePath);
}

async function extractWithOCR(filePath) {
  // Import dynamique pour éviter les erreurs si pdf2pic n'est pas installé
  const { fromPath } = await import("pdf2pic");
  const Tesseract = await import("tesseract.js");

  const outputDir = path.join(path.dirname(filePath), "_ocr_pages");
  fs.mkdirSync(outputDir, { recursive: true });

  const convert = fromPath(filePath, {
    density: 200,          // DPI — bon équilibre qualité/vitesse
    saveFilename: "page",
    savePath: outputDir,
    format: "png",
    width: 2480,
    height: 3508,
  });

  // Convertir toutes les pages (-1 = toutes)
  console.log("[Extractor] Conversion PDF → images PNG…");
  let results;
  try {
    results = await convert.bulk(-1, { responseType: "image" });
  } catch (err) {
    if (err.message.includes("Could not execute GraphicsMagick/ImageMagick") || err.message.includes("ENOENT")) {
      throw new Error(
        "L'extraction OCR a échoué car les dépendances système requises (GraphicsMagick ou Ghostscript) ne sont pas installées sur ce serveur. Veuillez installer GraphicsMagick et Ghostscript pour lire les PDF numérisés (scannés), ou utilisez un PDF natif avec du texte sélectionnable."
      );
    }
    throw err;
  }

  let fullText = "";
  const worker = await Tesseract.createWorker("fra+eng"); // Français + Anglais

  for (let i = 0; i < results.length; i++) {
    const imgPath = results[i].path;
    if (!imgPath || !fs.existsSync(imgPath)) continue;

    console.log(`[Extractor] OCR page ${i + 1}/${results.length}…`);
    const { data } = await worker.recognize(imgPath);
    fullText += `\n--- Page ${i + 1} ---\n${data.text}`;

    // Nettoyage immédiat pour économiser le disque
    fs.unlinkSync(imgPath);
  }

  await worker.terminate();

  // Supprimer le dossier temporaire
  try { fs.rmdirSync(outputDir); } catch (_) {}

  console.log(
    `[Extractor] OCR terminé — ${fullText.length} caractères extraits.`
  );
  return {
    text: fullText.trim(),
    method: "ocr",
    pages: results.length,
  };
}

module.exports = { extractText };
