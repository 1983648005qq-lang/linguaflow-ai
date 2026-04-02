# LinguaFlow AI

A deployable translation + polishing website that keeps your OpenAI API key on the backend.

## Upgrades in this version

- Translation + polishing modes
- Auto-detect source language
- Writing presets: default, academic, business, IELTS-style, social post
- Local recent history in the browser
- Basic backend rate limiting
- Health check endpoint: `/api/health`
- Render deploy file included: `render.yaml`

## Why the API must stay on the backend

Do **not** place your OpenAI API key in front-end JavaScript.
Your browser code is visible to users. If the key is there, anyone can copy it and use your balance.

Correct structure:

```text
Browser page (front end)
   -> your backend server
   -> OpenAI API
   -> your backend server
   -> browser page
```

## Local run steps

### 1. Install Node.js
Install Node.js 20 or newer.

### 2. Install packages
```bash
npm install
```

### 3. Create your `.env`
Copy `.env.example` to `.env` and fill in your real key.

```env
OPENAI_API_KEY=your_real_key_here
OPENAI_MODEL=gpt-5.4
PORT=3000
RATE_LIMIT_MAX=30
MAX_INPUT_CHARS=12000
```

### 4. Start the site
```bash
npm start
```

Open:

```text
http://localhost:3000
```

## How the backend deployment works

### What runs on the server
`server.js` runs on your server.
It does four things:

1. serves the front-end files in `/public`
2. receives requests from your webpage at `/api/process`
3. uses `OPENAI_API_KEY` from environment variables
4. sends the request to OpenAI and returns the result

### What stays in the browser
The browser only sends text and chosen settings such as tone and target language.
It never sees your actual secret key.

## Deploy to Render

### Option A: easiest

1. Create a new GitHub repository.
2. Upload this whole project.
3. In Render, create a new **Web Service** from GitHub.
4. Render can read `render.yaml`, or you can set manually:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Add environment variables in Render:
   - `OPENAI_API_KEY` = your real key
   - `OPENAI_MODEL` = `gpt-5.4`
6. Deploy.

### After deploy
Render gives you a public URL such as:

```text
https://your-project-name.onrender.com
```

That URL is your live website.

## Important security notes

- Never put the API key into `app.js`, `index.html`, or any browser code.
- Never commit your real `.env` file to GitHub.
- Only commit `.env.example`.
- For a real business version, add login, database, billing, and per-user limits.

## Project structure

```text
translator-site-pro/
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── .env.example
├── package.json
├── README.md
├── render.yaml
└── server.js
```
