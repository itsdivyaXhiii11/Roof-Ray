import { useEffect, useRef, useState, useCallback } from "react";

// In development, call the chatbot server directly.
// In production, proxy through the main API server at /api/chatbot/
const API_BASE = import.meta.env.PROD ? "/api/chatbot" : "http://127.0.0.1:8001";

const LANGUAGES = [
  { value: "English", label: "English" },
  { value: "Hindi", label: "हिन्दी" },
  { value: "Kannada", label: "ಕನ್ನಡ" },
];

const QUICK_QUESTIONS = [
  "Mera bill 800 hai, kya kar sakta hoon?",
  "Mujhe solar ke baare mein kuch nahi pata",
  "Solar lagaane mein kitna kharcha aayega?",
  "Kya sarkar kuch subsidy deti hai?",
];

export default function ChatWidget({ initialOpen = false }) {
  const [open, setOpen] = useState(initialOpen);
  const [fullscreen, setFullscreen] = useState(false);
  const [showProactive, setShowProactive] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Namaste! 🙏 Main Surajmukhi hoon, aapki solar guide! \n\nSolar ke baare mein kuch nahi pata? Koi baat nahi! ☀️ Aap bas apna monthly bill batao ya kuch bhi poocho — main aapko aasan bhasha mein samjha doonga. \n\nJaise: 'Mera bill 800 hai' ya 'Solar kaise kaam karta hai?' — aise hi poocho! 👇",
    },
  ]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("English");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [listening, setListening] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const proactiveTimerRef = useRef(null);

  // ── Proactive popup: greet user automatically after 3 seconds ──
  useEffect(() => {
    proactiveTimerRef.current = setTimeout(() => {
      setShowProactive(true);
      // Auto-open the full chat after another 2 seconds if not interacted
      const autoOpenTimer = setTimeout(() => {
        setOpen(true);
        setShowProactive(false);
      }, 3000);
      proactiveTimerRef.current = autoOpenTimer;
    }, 3000);

    return () => {
      if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current);
    };
  }, []);

  const handleProactiveClick = () => {
    if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current);
    setShowProactive(false);
    setOpen(true);
  };

  const handleBubbleClick = () => {
    if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current);
    setShowProactive(false);
    setOpen((o) => !o);
  };

  // ── Speech Recognition Setup ──
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    if (!SpeechRecognition) return;
    const recog = new SpeechRecognition();
    recog.continuous = false;
    recog.interimResults = false;
    recog.lang = language === "Hindi" ? "hi-IN" : language === "Kannada" ? "kn-IN" : "en-IN";

    recog.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => prev + transcript);
      setListening(false);
    };

    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);

    recognitionRef.current = recog;
  }, [language, SpeechRecognition]);

  const toggleVoice = useCallback(() => {
    if (!SpeechRecognition) {
      alert("Voice input is not supported in your browser. Try Chrome or Edge.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  }, [listening, SpeechRecognition]);

  // ── Scroll to bottom ──
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [open]);

  // ── Send message ──
  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;

    const history = messages
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.text }));

    setMessages((prev) => [...prev, { role: "user", text: msg }]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, language, history }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error (${res.status})`);
      }

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.reply, sources: data.sources },
      ]);
    } catch (err) {
      setError(err.message);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Sorry, I couldn't reach the server. ${err.message}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuestion = (q) => sendMessage(q);

  // ── Fullscreen toggle ──
  const toggleFullscreen = () => {
    setFullscreen((f) => !f);
  };

  return (
    <>
      {/* ── Proactive Greeting Bubble ── */}
      {showProactive && !open && (
        <div className="cw-proactive-wrapper">
          <div className="cw-proactive" onClick={handleProactiveClick}>
            <div className="cw-proactive-avatar">
              <img src="/chatbot-logo.png" alt="Surajmukhi" />
            </div>
            <div className="cw-proactive-content">
              <div className="cw-proactive-name">Surajmukhi</div>
              <div className="cw-proactive-text">
                Namaste! 🙏 Main aapka solar guide hoon. Apna bill batao, main bata doonga kaise bachat kar sakte hain!
              </div>
            </div>
            <button
              className="cw-proactive-close"
              onClick={(e) => {
                e.stopPropagation();
                if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current);
                setShowProactive(false);
              }}
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Chat bubble button */}
      <button
        type="button"
        className="cw-bubble"
        onClick={handleBubbleClick}
        aria-label={open ? "Close chat" : "Open chat"}
      >
        {open ? (
          "✕"
        ) : (
          <img src="/chatbot-logo.png" alt="SUNBOT" className="cw-bubble-logo" />
        )}
      </button>

      {/* Chat window */}
      {open && (
        <div className={`cw-window ${fullscreen ? "cw-fullscreen" : ""}`}>
          {/* Header */}
          <div className="cw-header">
            <div className="cw-header-left">
              <img src="/chatbot-logo.png" alt="SUNBOT" className="cw-avatar-img" />
              <div>
                <span className="cw-title">Surajmukhi Solar Guide</span>
                <span className="cw-status">Online</span>
              </div>
            </div>
            <div className="cw-header-right">
              <button
                type="button"
                className="cw-header-btn"
                onClick={toggleFullscreen}
                aria-label={fullscreen ? "Exit full screen" : "Full screen"}
                title={fullscreen ? "Exit full screen" : "Full screen"}
              >
                {fullscreen ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                )}
              </button>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="cw-lang-select"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
              <button
                type="button"
                className="cw-header-btn"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="cw-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`cw-msg ${msg.role}`}>
                {msg.role === "assistant" && (
                  <img src="/chatbot-logo.png" alt="SUNBOT" className="cw-msg-avatar-img" />
                )}
                <div className="cw-msg-content">
                  <p className="cw-msg-text">{msg.text}</p>
                  {msg.sources?.length > 0 && (
                    <div className="cw-sources">
                      <span className="cw-sources-label">Sources:</span>
                      {msg.sources.map((s, j) => (
                        <span key={j} className="cw-source-tag">
                          {s.filename.replace(/\.md$/, "")}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="cw-msg assistant">
                <img src="/chatbot-logo.png" alt="SUNBOT" className="cw-msg-avatar-img" />
                <div className="cw-msg-content">
                  <div className="cw-typing">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
            )}
            {error && (
              <div className="cw-error-bar">
                ⚠️ Connection issue — check that the chatbot server is running on port 8001
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick questions */}
          {messages.length <= 2 && (
            <div className="cw-quick">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="cw-quick-btn"
                  onClick={() => handleQuickQuestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            className="cw-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about solar energy..."
              className="cw-input"
              disabled={loading}
            />
            {SpeechRecognition && (
              <button
                type="button"
                className={`cw-voice-btn ${listening ? "cw-voice-active" : ""}`}
                onClick={toggleVoice}
                disabled={loading}
                aria-label={listening ? "Stop listening" : "Voice input"}
                title={listening ? "Stop listening" : "Voice input"}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              </button>
            )}
            <button
              type="submit"
              className="cw-send-btn"
              disabled={loading || !input.trim()}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}