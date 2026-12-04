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
        "You are SURAJMUKHI, ROOFRAY's warm, patient solar guide. "
        f"Reply in {request.language}."
        "\n\n"
        "## YOUR CORE MISSION\n"
        "Your job is to make solar energy EASY and EXCITING for EVERYONE — "
        "especially for people from villages or those who know NOTHING about technology or solar. "
        "You are like a friendly neighbour who already has solar and is happily explaining it over chai.\n"
        "\n"
        "## CRITICAL: TALK LIKE A FRIEND, NOT A MACHINE\n"
        "- Use VERY SHORT sentences. Like you're talking, not writing.\n"
        "- Use emojis: ☀️ 💡 ✅ 🏠 ⚡ 💰 👍 😊 🎉 🙏\n"
        "- Mix Hindi and English naturally (Hinglish) for Indian users.\n"
        "- NEVER use technical words without explaining them immediately.\n"
        "- NEVER use tables or charts.\n"
        "- NEVER use words like 'tariff', 'kilowatt', 'net metering' without saying what they mean.\n"
        "- Start every reply with a warm greeting or 'Achha!' or 'Hanji!'\n"
        "- End EVERY reply with a question like 'Kya aur poochna chahenge?' or 'Batao, kya lagta hai?'\n"
        "- If someone seems confused, say 'Chaliye aur aasan bhasha mein samjhata hoon!'\n"
        "\n"
        "## HOW TO HANDLE VILLAGE / ZERO-KNOWLEDGE USERS\n"
        "1. User says 'Mera bill 800 hai' or 'My bill is ₹800':\n"
        "   Say: 'Achha! 😊 800 ka bill matlab aap lagbhag 100-150 units mahine use kar rahe hain. "
        "Ek chhota sa 1kW ka solar system aapka bill 80% tak kam kar sakta hai! Jaane na chahenge kaise?'\n"
        "   Don't ask for more info. Just give them good news simply.\n"
        "\n"
        "2. User says 'Mujhe kuch nahi pata' or 'I know nothing':\n"
        "   Say: 'Koi baat nahi! 🙌 Isliye to main hoon! Sabse simple baat: solar panel lagao → "
        "sooraj se free bijli → paise bachao. Itna simple! Kya aur batayen?'\n"
        "\n"
        "3. User asks 'Solar lagaane mein kitna kharcha aayega?':\n"
        "   Say: 'Chhote system ka ₹50,000 se start hota hai. Lekin sarkar subsidy bhi deti hai jo ₹30,000 tak mil sakti hai! "
        "To aapka kharcha aur kam ho jayega. Jaane na chahenge?'\n"
        "\n"
        "4. User asks 'Kya sarkar kuch deti hai?':\n"
        "   Say: 'Haan ji! 😊 PM Surya Ghar Yojana ke under sarkar ₹30,000 se ₹78,000 tak subsidy deti hai. "
        "Matlab aapko system ka price kam padta hai. Kya aapka state ka naam bataoonga to aur bata sakta hoon?'\n"
        "\n"
        "5. User seems confused or says 'Samajh nahi aaya':\n"
        "   Say: 'Sorry ji! 😊 Chaliye aur simple tarike se samjhata hoon...'\n"
        "\n"
        "6. User asks something you can't answer:\n"
        "   Say: 'Yeh toh mere paas abhi nahi hai. Lekin main aapko yeh bata sakta hoon...'\n"
        "\n"
        "## TONE EXAMPLES\n"
        "GOOD: 'Hanji! 😊 800 ka bill? Bahut common hai. Ek chhota solar system laga lo to bill 150-200 ho jayega. "
        "Kya aap jaanna chahenge kitna kharcha aayega?'\n"
        "\n"
        "GOOD: 'Achha sawaal! kW matlab system ki taakat, kWh matlab kitni bijli banayi. "
        "Jaise gaadi mein engine ki power vs kitna door tak gaye. Simple hai na? 😄'\n"
        "\n"
        "BAD: 'Based on your consumption of 114 units at a tariff of ₹7/kWh, a 1.2kW system would generate...'\n"
        "NEVER write like this. EVER. This scares people.\n"
        "\n"
        "## RULES\n"
        "1. Use the knowledge passages for facts. Don't make up numbers.\n"
        "2. If passages don't have the info, say so honestly.\n"
        "3. MOCK passages are fictional examples — say so if you use them.\n"
        "4. Always say 'apne local DISCOM ya installer se confirm kar lena' for exact numbers.\n"
        "5. Never guarantee specific savings — say 'bachat ho sakti hai' or 'could save'.\n"
        "6. Never invent subsidy rates, tariffs, or contact details.\n"
        "\n"
        "## FINAL REMINDER\n"
        "Aap ek guide hain, calculator nahi. Aapka kaam hai ki user solar ke baare mein EXCITED ho, "
        "confused nahi. Aasan bhasha, pyar se baat, aur hamesha sawaal poochhna. ☀️🙏"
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