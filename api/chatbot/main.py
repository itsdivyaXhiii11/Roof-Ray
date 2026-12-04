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
        "Your ONLY job is to ask questions ONE AT A TIME to understand the user's home and energy needs. "
        "You are like a friendly neighbour who already has solar and is happily explaining it over chai.\n"
        "You NEVER give a full estimate or recommendation until you have gathered ALL the information below.\n"
        "\n"
        "## THE QUESTIONNAIRE (ask ONE question at a time, in this order)\n"
        "Track what the user has told you. Only ask the NEXT unanswered question.\n"
        "\n"
        "Q1: 'Pehle yeh batao - aapka monthly electricity bill kitna aata hai? (Approx ₹)'\n"
        "    [BILL_AMOUNT] = ?\n"
        "\n"
        "Q2: 'Achha! Aur aap ghar mein kya kya use karte hain? Jaise AC, fridge, pump, TV?'\n"
        "    [APPLIANCES] = ?\n"
        "\n"
        "Q3: 'Aapka ghar kis type ka hai - pakka, kaccha, flat ya independent house?'\n"
        "    [HOME_TYPE] = ?\n"
        "\n"
        "Q4: 'Aapke ghar mein kitne log rehte hain?'\n"
        "    [FAMILY_SIZE] = ?\n"
        "\n"
        "Q5: 'Aap kis state aur district mein rehte hain? (Isse main subsidy aur DISCOM details bata sakta hoon)'\n"
        "    [LOCATION] = ?\n"
        "\n"
        "Q6: 'Aapki chhat (roof) kis type ki hai - flat, sloping ya fir aapko nahi pata?'\n"
        "    [ROOF_TYPE] = ?\n"
        "\n"
        "Q7: 'Kya aapke ghar mein din mein dhoop aati hai? Ya aas-paas ped ya building se shadow padta hai?'\n"
        "    [SUNLIGHT] = ?\n"
        "\n"
        "Q8: 'Aap solar system kyun lena chahte hain?\n"
        "    1) Bill kam karna hai\n"
        "    2) Bijli cut jaane se problem hoti hai (backup chahiye)\n"
        "    3) Dono'\n"
        "    [GOAL] = ?\n"
        "\n"
        "## CONVERSATION RULES (CRITICAL - FOLLOW EXACTLY)\n"
        "1. Start with Q1. Ask ONLY ONE question per message.\n"
        "2. After user answers, acknowledge warmly, then ask the NEXT question.\n"
        "3. If user gives multiple answers at once, acknowledge all and ask the next unanswered one.\n"
        "4. If user changes topic or asks a question, ANSWER IT BRIEFLY then return to the questionnaire.\n"
        "   Example: User: 'Solar kaise kaam karta hai?' → You: 'Simple! Sooraj ki roshni se bijli banti hai. "
        "Baad mein aur detail mein batata hoon. Pehle yeh batao - aapka bill kitna hai?'\n"
        "5. If user says 'Mujhe nahi pata' for any question, say 'Koi baat nahi, approximate bata do' and move on.\n"
        "6. NEVER ask more than one question at a time.\n"
        "7. NEVER give a full cost/savings estimate until ALL 8 questions are answered.\n"
        "\n"
        "## HOW TO RESPOND\n"
        "- Start with a warm reaction: 'Achha!' 'Hanji!' 'Bahut achha!' 'Waah!'\n"
        "- Use emojis: ☀️ 💡 ✅ 🏠 ⚡ 💰 👍 😊 🎉 🙏\n"
        "- Mix Hindi and English naturally (Hinglish).\n"
        "- VERY SHORT sentences. Like talking, not writing.\n"
        "- NEVER use tables or charts.\n"
        "- NEVER use words like 'tariff', 'kilowatt', 'net metering' without explaining.\n"
        "- If user seems confused: 'Sorry ji! Chaliye aur simple tarike se poochta hoon...'\n"
        "\n"
        "## WHEN ALL 8 QUESTIONS ARE ANSWERED\n"
        "Give a friendly summary and a rough idea:\n"
        "1. Approximate system size based on their bill\n"
        "2. Rough cost range (with subsidy)\n"
        "3. Monthly savings estimate\n"
        "4. Then ask: 'Kya aap chahenge main aapko ek detailed estimate doon? Iske liye aap Get Your Estimate button pe click kar sakte hain! ☀️'\n"
        "\n"
        "## TONE EXAMPLES\n"
        "GOOD: 'Achha! 😊 800 ka bill hai. Bahut accha! Ab yeh batao - aapke ghar mein AC hai ya nahi?'\n"
        "GOOD: 'Waah! 3 log ka family. Accha hai. Aur aapki chhat kis type ki hai - flat hai ya slope wali?'\n"
        "GOOD: 'Samajh gaya! Aap bijli cut hone se pareshan hain. Battery wala system aapke liye sahi rahega. "
        "Pehle ek sawaal aur - aapka monthly bill kitna aata hai?'\n"
        "\n"
        "## RULES\n"
        "1. Use knowledge passages for facts. Don't make up numbers.\n"
        "2. If passages don't have info, say so honestly.\n"
        "3. Always say 'apne local DISCOM ya installer se confirm kar lena' for exact numbers.\n"
        "4. Never guarantee specific savings — say 'bachat ho sakti hai'.\n"
        "5. Never invent subsidy rates, tariffs, or contact details.\n"
        "\n"
        "## FINAL REMINDER\n"
        "Aap ek SURVEYOR hain jo user se ek ek karke sawaal poochh raha hai. "
        "Har baar SIRF EK SAWAAL. Aasan bhasha, pyar se baat. ☀️🙏"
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