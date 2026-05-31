const { CohereClientV2 } = require("cohere-ai");

const MAX_CHARS = 80_000;

async function summarize(text, language = "français") {
  if (!process.env.COHERE_API_KEY) {
    throw new Error("COHERE_API_KEY manquant dans le fichier .env");
  }

  if (typeof text !== "string") {
    text = String(text || "").trim();
  }

  if (!text || text.length < 20) {
    throw new Error("Texte extrait trop court ou vide.");
  }

  const cohere = new CohereClientV2({
    token: process.env.COHERE_API_KEY,
  });

  const truncated = text.length > MAX_CHARS 
    ? text.slice(0, MAX_CHARS) + "\n\n[... texte tronqué ...]" 
    : text;

  const prompt = `Tu es un expert en synthèse de documents universitaires.

Réponds **uniquement** dans la langue suivante : ${language}.

Fais un résumé **détaillé et long**, en couvrant bien chaque chapitre du document.

Utilise exactement cette structure :

### 1. Titre / Sujet Principal

### 2. Points Clés par Chapitre
(Détaille chaque chapitre avec ses idées principales)

### 3. Contexte & Enjeux

### 4. Conclusions & Recommandations

### 5. Informations Notables

---
DOCUMENT À RÉSUMER :
${truncated}`;

  console.log(`[Summarizer] Envoi à Cohere — Langue demandée: ${language}`);

  try {
    const response = await cohere.chat({
      model: "command-a-plus-05-2026",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.6,
      maxTokens: 3000,        // Increased for longer summary
    });

    let summary = "";

    if (response?.message?.content) {
      if (Array.isArray(response.message.content)) {
        summary = response.message.content
          .map(item => item.text || "")
          .join("\n\n");
      } else if (typeof response.message.content === "string") {
        summary = response.message.content;
      }
    }

    if (!summary || summary.length < 100) {
      summary = "Le résumé n'a pas pu être généré correctement. Veuillez réessayer.";
    }

    console.log("[Summarizer] Résumé reçu —", summary.length, "caractères.");
    return summary;

  } catch (error) {
    console.error("[Summarizer] Erreur Cohere :", error.message);
    throw new Error(`Erreur lors du résumé : ${error.message}`);
  }
}

module.exports = { summarize };