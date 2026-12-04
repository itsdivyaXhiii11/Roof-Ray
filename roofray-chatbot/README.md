# ROOFRAY backend

A small FastAPI prototype for solar-help chat. It does not connect to the ROOFRAY
website or estimator.

## Setup

1. Open a terminal in this `roofray-backend` folder.
2. Create and activate a virtual environment if you do not already have one.
3. Install dependencies:

   ```text
   pip install -r requirements.txt
   ```

4. Create a local `.env` file from `.env.example` if needed. Fill in
   `GROQ_API_KEY` locally; never paste it into chat, source code, or a browser.
   Set `GROQ_CHAT_MODEL` to a chat model available to your Groq project.
   `openai/gpt-oss-20b` is only a suggestion if it is listed as available to
   your project. Otherwise choose an available chat model in the Groq Console
   and put its exact model ID in `GROQ_CHAT_MODEL`.
5. Start the server:

   ```text
   uvicorn app.main:app --reload --port 8001
   ```

## Check the API

Open `http://127.0.0.1:8001/docs`.

- **GET `/health`** should return `{"status":"ok"}`.
- **POST `/chat`** accepts a message and optional language:

  ```json
  {
    "message": "What is net metering?",
    "language": "English"
  }
  ```

  `language` can be `English`, `Hindi`, or `Kannada`; it defaults to English.
  A successful response contains `reply` and a `sources` list. Empty messages
  are rejected. Missing Groq settings and Groq request failures return safe,
  explanatory errors.

## Knowledge documents

Put Markdown (`.md`) files under `kb/`. The current retriever ranks paragraphs
by shared words with the question and supplies up to four matching passages to
Groq. This is a simple prototype search, not semantic search; matching works
best when the question and document use the same language.

Documents are marked `mock/demo or unverified` by default. Only documents with
this exact line on its own line are marked verified:

```text
Verification: verified real information
```

Only use that marker after checking the information. Chat answers must not
invent local tariffs, subsidies, DISCOM rules, contact information, or solar
estimates. The estimator calculates estimates; the chatbot can explain results
provided by a user, but does not calculate, invent, or guarantee them. Confirm
local details with the local DISCOM or a qualified installer. The chatbot may
still make mistakes, so treat this prototype as guidance rather than a source
of official advice.

## Voice

Voice routes use Gnani from the backend. Set `GNANI_API_KEY` in the local
`.env` file. The key is sent to Gnani by the backend and is never returned to
the browser. If it is missing, voice requests return an unavailable error;
text chat continues to work.

- **POST `/voice/transcribe`** accepts multipart form data with `audio_file`
  and optional `language` (`auto`, `English`, `Hindi`, or `Kannada`). It returns
  `transcript` and, when provided by Gnani, `detected_language_code`.
  Supported file extensions are WAV, MP3, OGG, FLAC, AAC, and M4A. The backend
  limits uploads to 10 MB. This prototype does not inspect recording duration;
  Gnani's documented maximum is 30 seconds and longer audio may be rejected.
- **POST `/voice/synthesize`** accepts JSON such as:

  ```json
  {
    "text": "Solar panels convert sunlight into electricity.",
    "language": "English"
  }
  ```

  `language` can be `English`, `Hindi`, or `Kannada`; the response is WAV audio.
  Text is limited to 2,048 characters. The backend selects the corresponding
  documented voice for each language.

Try both routes from `/docs`. The synthesized audio response can be saved and
played as a WAV file. Speech recognition and pronunciation can vary; do not
assume perfect results.
