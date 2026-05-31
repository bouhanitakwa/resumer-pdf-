# PDF Summarizer — Cohere AI

Résumé automatique de PDFs via **Cohere (command-r-plus)**.  
Pipeline local CPU-only : extraction native → OCR Tesseract si scanné → résumé IA.

## Stack

| Rôle | Lib |
|---|---|
| Serveur | Express |
| Upload | Multer |
| PDF texte natif | pdf-parse |
| PDF scanné → images | pdf2pic |
| OCR CPU | Tesseract.js (fra + eng) |
| Résumé IA | Cohere SDK (command-r-plus) |

## Installation

```bash
# 1. Cloner / copier le projet
cd pdf-summarizer

# 2. Installer les dépendances
npm install

# 3. Configurer la clé API
cp .env.example .env
# → Éditez .env et remplacez la valeur de COHERE_API_KEY

# 4. Démarrer
npm start
# → http://localhost:3000
```

## Obtenir une clé Cohere (gratuite)

1. Créez un compte sur [https://dashboard.cohere.com](https://dashboard.cohere.com)
2. Allez dans **API Keys** → **Create API Key**
3. Copiez la clé dans `.env`

## Structure

```
pdf-summarizer/
├── index.js        ← Serveur Express (routes)
├── extractor.js    ← Extraction texte (natif + OCR)
├── summarizer.js   ← Appel Grok-3-mini
├── .env            ← XAI_API_KEY (à créer)
├── .gitignore
└── public/
    └── index.html  ← Interface web
```

## Limites

- Fichiers PDF jusqu'à **50 Mo**
- Texte tronqué à **80 000 caractères** avant envoi à Grok
- OCR en français + anglais (modifiable dans `extractor.js`)

