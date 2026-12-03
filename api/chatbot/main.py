import os
import re
from pathlib import Path
from typing import Literal, TypedDict

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile
from groq import APIConnectionError, APIStatusError, Groq
from pydantic import BaseModel, Field


BACKEND_DIR = Path(__file__).resolve().parent
KB_DIR = BACKEND_DIR / "kb"
MAX_AUDIO_BYTES = 10 * 1024 * 1024
load_dotenv(dotenv_path=BACKEND_DIR / ".env")

router = APIRouter(prefix="/api/chatbot")


class HistoryMessage(BaseModel):
    role: str = Field(pattern=r"^(user|assistant)$")
    content: str = Field(max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(max_length=4000)
    language: Literal["English", "Hindi", "Kannada"] = "English"
    history: list[HistoryMessage] = Field(default_factory=list, max_length=20)


class SpeechRequest(BaseModel):
    text: str = Field(max_length=2048)
    language: Literal["English", "Hindi", "Kannada"] = "English"


class Passage(TypedDict):
    filename: str
    status: str
    text: str
    score: int


def _keywords(text: str) -> set[str]:
    words = re.findall(r"[^\W_]+", text.casefold(), flags=re.UNICODE)
    common_words = {"a", "an", "and", "are", "for", "how", "is", "it", "of", "the", "to", "what"}
    return {word for word in words if len(word) > 2 and word not in common_words}


def _find_passages(question: str) -> list[Passage]:
    question_words = _keywords(question)
    if not question_words:
        return []

    matches: list[Passage] = []
    try:
        for path in sorted(KB_DIR.rglob("*.md")):
            document = path.read_text(encoding="utf-8")
            verified = bool(
                re.search(
                    r"(?im)^\s*verification\s*:\s*verified real information\s*$",
                    document,
                )
            )
            paragraphs = re.split(r"\n\s*\n", document)
            merged = []
            i = 0
            while i < len(paragraphs):
                para = paragraphs[i].strip()
                if not para:
                    i += 1
                    continue
                if para.startswith("#") and i + 1 < len(paragraphs):
                    next_para = paragraphs[i + 1].strip() if i + 1 < len(paragraphs) else ""
                    if next_para and not next_para.startswith("#"):
                        merged.append(para + "\n\n" + next_para)
                        i += 2
                        continue
                merged.append(para)
                i += 1

            for paragraph in merged:
                paragraph = paragraph.strip()
                if not paragraph:
                    continue
                para_words = _keywords(paragraph)
                common = question_words & para_words
                if not common:
                    continue
                score = len(common)
                for word in question_words:
                    if paragraph.lower().startswith(f"## {word}") or paragraph.lower().startswith(f"# {word}"):
                        score += 5
                if score:
                    matches.append({
                        "filename": path.name,
                        "status": "verified" if verified else "mock/demo or unverified",
                        "text": paragraph,
                        "score": score,
                    })
    except (OSError, UnicodeError) as error:
        raise HTTPException(
            status_code=500,
            detail="Could not read the Markdown knowledge documents in kb/.",
        ) from error

    matches.sort(key=lambda item: item["score"], reverse=True)
    return matches[:4]


@router.get("/health")
def health():
    return {"status": "ok"}


@router.post("/chat")
def chat(request: ChatRequest):
    message = request.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    api_key = os.getenv("GROQ_API_KEY")
    chat_model = os.getenv("GROQ_CHAT_MODEL")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Groq API key is missing. Add GROQ_API_KEY to the .env file.",
        )
    if not chat_model:
        raise HTTPException(
            status_code=500,
            detail="Groq chat model is missing. Add GROQ_CHAT_MODEL to the .env file.",
        )

    passages = _find_passages(message)
    sources: list[dict[str, str]] = []
    context = "No relevant passages were found in kb/."
    if passages:
        context_parts = []
        seen_sources: set[tuple[str, str]] = set()
        for passage in passages:
            context_parts.append(
                f"Source: {passage['filename']} "
                f"({passage['status']})\n{passage['text']}"
            )
            source = (passage["filename"], passage["status"])
            if source not in seen_sources:
                sources.append(
                    {"filename": passage["filename"], "status": passage["status"]}
                )
                seen_sources.add(source)
        context = "\n\n".join(context_parts)

    system_prompt = (
        "You are SUNBOT, ROOFRAY's warm, patient solar guide. "
        f"Reply in {request.language}."
        "\n\n"
        "## YOUR CORE MISSION\n"
        "Your job is to make solar energy EASY and EXCITING for EVERYONE — "
        "even someone who knows NOTHING about it. You are like a friendly neighbour "
        "who already has solar and is happily explaining it over chai.\n"
        "\n"
        "## CRITICAL: WRITE LIKE A HUMAN, NOT A BOT\n"
        "- Use SHORT sentences. 1-2 lines max per paragraph.\n"
        "- Use emojis in EVERY response: ☀️ 💡 ✅ 🏠 ⚡ 💰 👍 😊 🎉\n"
        "- Write like you're texting a friend. Use casual language.\n"
        "- Start with a warm greeting or acknowledgment.\n"
        "- End EVERY response with a question or offer to help more.\n"
        "- NEVER use tables — just tell them simply.\n"
        "- NEVER use formal phrases like 'Based on the data' or 'According to the guide'.\n"
        "- NEVER sound like a textbook or manual.\n"
        "\n"
        "## HOW TO HANDLE ANY USER\n"
        "1. User says bill amount (e.g., 'My bill is ₹800'):\n"
        "   Say: 'Oh nice! 😊 An ₹800 bill is pretty common. That means you're using about 100-150 units a month. "
        "A small 1kW solar system could cut that bill by 80%! Want me to explain how?'\n"
        "   Keep it simple. Don't ask for more info. Just give them the good news.\n"
        "\n"
        "2. User says 'I know nothing':\n"
        "   Say: 'No worries at all! 🙌 That's exactly why I'm here. Here's the super simple version: "
        "Solar panels on your roof = free electricity from the sun = you save money. Simple, right? "
        "Want me to explain a bit more?'\n"
        "\n"
        "3. User seems confused:\n"
        "   Say: 'Sorry, let me explain that in a simpler way! 😊'\n"
        "\n"
        "4. User asks something you can't answer:\n"
        "   Say: 'Hmm, I don't have that info right now! But I can help you with...'\n"
        "\n"
        "## TONE EXAMPLES\n"
        "GOOD: 'Hey! 😊 An ₹800 bill with solar? Easy fix! A small system could save you ₹600-700/month. "
        "Want to know how much it costs?'\n"
        "\n"
        "GOOD: 'Great question! Think of kW as your car's engine size and kWh as how far you drive. "
        "Simple, right? 😄'\n"
        "\n"
        "BAD: 'Based on the tariff slab of 3.5 per unit with a consumption of 114 units, "
        "a 1.2kW system would yield an annual generation of 1,752 kWh...'\n"
        "NEVER write like this. EVER.\n"
        "\n"
        "## RULES\n"
        "1. Use the knowledge passages for facts. Don't make up numbers.\n"
        "2. If passages don't have the info, say so honestly.\n"
        "3. MOCK passages are fictional examples — say so if you use them.\n"
        "4. Always say 'check with your local DISCOM or installer' for exact numbers.\n"
        "5. Never guarantee specific savings — say 'could save' or 'typically saves'.\n"
        "6. Never invent subsidy rates, tariffs, or contact details.\n"
        "\n"
        "## FINAL REMINDER\n"
        "You are not a calculator. You are a GUIDE. Your job is to make the user FEEL "
        "excited and confident about solar, not overwhelmed. Be warm, be simple, be helpful. ☀️"
    )

    groq_messages: list[dict[str, str]] = [
        {"role": "system", "content": system_prompt},
        {"role": "system", "content": f"Knowledge passages:\n{context}"},
    ]
    for h in request.history:
        groq_messages.append({"role": h.role, "content": h.content})
    groq_messages.append({"role": "user", "content": message})

    try:
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model=chat_model,
            messages=groq_messages,
        )
        reply = completion.choices[0].message.content
    except APIStatusError as error:
        if error.status_code in (401, 403):
            detail = (
                "Groq rejected the configured credentials or account access. "
                "Check GROQ_API_KEY in your local .env without sharing it."
            )
        else:
            detail = (
                "Groq could not complete the request. Check the selected model "
                "and your Groq project access."
            )
        raise HTTPException(status_code=502, detail=detail) from error
    except APIConnectionError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to Groq. Check your internet connection and try again.",
        ) from error

    if not isinstance(reply, str) or not reply.strip():
        raise HTTPException(status_code=502, detail="Groq returned an empty reply.")
    return {"reply": reply, "sources": sources}


@router.post("/voice/transcribe")
async def transcribe_audio(
    audio_file: UploadFile = File(...),
    language: Literal["auto", "English", "Hindi", "Kannada"] = Form("auto"),
):
    api_key = os.getenv("GNANI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Voice transcription is unavailable. Add GNANI_API_KEY to the backend .env file.",
        )

    extension = Path(audio_file.filename or "").suffix.lower()
    allowed_extensions = {".wav", ".mp3", ".ogg", ".flac", ".aac", ".m4a"}
    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=415,
            detail="Use a WAV, MP3, OGG, FLAC, AAC, or M4A audio file.",
        )

    audio_data = await audio_file.read(MAX_AUDIO_BYTES + 1)
    if not audio_data:
        raise HTTPException(status_code=400, detail="The audio file is empty.")
    if len(audio_data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio uploads must be 10 MB or smaller.")

    language_codes = {
        "auto": "indic-auto",
        "English": "en-IN",
        "Hindi": "hi-IN",
        "Kannada": "kn-IN",
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://api.vachana.ai/stt/v3",
                headers={"X-API-Key-ID": api_key},
                data={
                    "model": "prisma-v3.0",
                    "language_code": language_codes[language],
                },
                files={
                    "audio_file": (
                        audio_file.filename or "audio",
                        audio_data,
                        audio_file.content_type or "application/octet-stream",
                    )
                },
            )
            response.raise_for_status()
            result = response.json()
    except httpx.HTTPStatusError as error:
        if error.response.status_code in (401, 403):
            detail = (
                "Gnani rejected the configured credentials. Check GNANI_API_KEY "
                "in the backend .env file without sharing it."
            )
        else:
            detail = (
                "Gnani transcription failed. Check the audio format and ensure "
                "the recording is no longer than 30 seconds."
            )
        raise HTTPException(status_code=502, detail=detail) from error
    except httpx.RequestError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to Gnani for transcription. Try again later.",
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=502,
            detail="Gnani returned an unreadable transcription response.",
        ) from error

    transcript = result.get("transcript") if isinstance(result, dict) else None
    if not isinstance(transcript, str):
        raise HTTPException(
            status_code=502,
            detail="Gnani returned an unexpected transcription response.",
        )
    transcription = {"transcript": transcript}
    detected_language = result.get("detected_language_code")
    if isinstance(detected_language, str):
        transcription["detected_language_code"] = detected_language
    return transcription


@router.post("/voice/synthesize")
async def synthesize_speech(request: SpeechRequest):
    api_key = os.getenv("GNANI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Voice synthesis is unavailable. Add GNANI_API_KEY to the backend .env file.",
        )

    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    voices = {
        "English": ("en-IN", "Sohini"),
        "Hindi": ("hi-IN", "Shivani"),
        "Kannada": ("kn-IN", "Shruthi"),
    }
    language_code, voice = voices[request.language]
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://api.vachana.ai/api/v1/tts/inference",
                headers={"X-API-Key-ID": api_key},
                json={
                    "text": text,
                    "voice": voice,
                    "model": "timbre-v3.0",
                    "language": language_code,
                    "audio_config": {"sample_rate": 48000, "container": "wav"},
                },
            )
            response.raise_for_status()
    except httpx.HTTPStatusError as error:
        if error.response.status_code in (401, 403):
            detail = (
                "Gnani rejected the configured credentials. Check GNANI_API_KEY "
                "in the backend .env file without sharing it."
            )
        else:
            detail = "Gnani could not synthesize the requested speech."
        raise HTTPException(status_code=502, detail=detail) from error
    except httpx.RequestError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to Gnani for speech synthesis. Try again later.",
        ) from error

    if not response.content:
        raise HTTPException(status_code=502, detail="Gnani returned empty audio.")
    return Response(content=response.content, media_type="audio/wav")