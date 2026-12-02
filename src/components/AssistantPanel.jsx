import { apiFetch as fetch } from "../services/api.js";
("use client");
import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  Paperclip,
  X,
  CalendarDays,
  MapPin,
  Clock,
  RefreshCw,
} from "lucide-react";
import {
  assistantContext,
  MAX_IMAGE_BYTES,
  missingFields,
  responseSchema,
} from "../data/assistant";
export default function AssistantPanel({ data, demo, onReview }) {
  const [messages, setMessages] = useState([]),
    [text, setText] = useState(""),
    [attachment, setAttachment] = useState(null),
    [pending, setPending] = useState(null),
    [busy, setBusy] = useState(false),
    [loadingImage, setLoadingImage] = useState(false),
    [status, setStatus] = useState("checking"),
    [error, setError] = useState("");
  const fileInput = useRef(null),
    chatBody = useRef(null),
    sending = useRef(false),
    request = useRef(null);
  async function check() {
    setStatus("checking");
    try {
      const r = await fetch("/api/assistant");
      if (!r.ok) throw Error();
      const result = await r.json();
      setStatus(result.configured ? "configured" : "offline");
    } catch {
      setStatus("unknown");
    }
  }
  useEffect(() => {
    check();
    return () => request.current?.abort();
  }, []);
  useEffect(() => {
    if (chatBody.current)
      chatBody.current.scrollTop = chatBody.current.scrollHeight;
  }, [messages, busy, pending]);
  useEffect(() => {
    setPending(null);
    setMessages([]);
    setAttachment(null);
    setText("");
    setError("");
  }, [demo]);
  async function choose(file) {
    if (!file) return;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError(
        "Use a PNG, JPEG, or WebP screenshot. Export HEIC photos as JPEG first.",
      );
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(
        "Choose an image under 4 MB. Crop or resize your screenshot first.",
      );
      return;
    }
    setLoadingImage(true);
    try {
      const uri = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(Error("Could not read the image."));
        reader.readAsDataURL(file);
      });
      setAttachment({
        name: file.name,
        mimeType: file.type,
        data: uri.split(",")[1],
      });
    } catch {
      setError("Could not read that image. Try exporting it again.");
    } finally {
      setLoadingImage(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  async function send(e) {
    e.preventDefault();
    if (sending.current || loadingImage || (!text.trim() && !attachment))
      return;
    setError("");
    if (status === "offline") {
      setError(
        "AI is not connected on this server. See the connection instructions below. No event or task was created.",
      );
      return;
    }
    sending.current = true;
    setBusy(true);
    request.current = new AbortController();
    const message = text.trim(),
      image = attachment;
    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: request.current.signal,
        body: JSON.stringify({
          message,
          image: image
            ? { mimeType: image.mimeType, data: image.data }
            : undefined,
          history: messages.slice(-8).map(({ role, text }) => ({ role, text })),
          pendingDraft: pending,
          context: assistantContext(data),
        }),
      });
      const body = await r.json();
      if (!r.ok)
        throw Error(
          body.error || "The assistant could not respond. Try again.",
        );
      const result = responseSchema.parse(body);
      setMessages((m) =>
        [
          ...m,
          {
            role: "user",
            text: message || "Read this event image.",
            attachment: image?.name,
          },
          { role: "assistant", text: result.reply },
        ].slice(-40),
      );
      setText("");
      setAttachment(null);
      if (result.intent === "cancel") setPending(null);
      else if (result.draft) setPending(result.draft);
    } catch (e) {
      if (e.name !== "AbortError")
        setError(
          e.message || "The assistant could not respond. Nothing was added.",
        );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="assistant card conversational-assistant">
      <div className="assistanthead">
        <span className="assistanticon">
          <Sparkles size={18} />
        </span>
        <div>
          <h2>A little help from Tempo</h2>
          <small>
            {status === "configured"
              ? "Gemini key configured"
              : status === "checking"
                ? "Checking AI connection…"
                : status === "offline"
                  ? "AI not connected"
                  : "Connection status unavailable"}
          </small>
        </div>
        <button
          type="button"
          className="iconbutton"
          aria-label="Check AI connection"
          disabled={busy || status === "checking"}
          onClick={check}
        >
          <RefreshCw size={15} />
        </button>
      </div>
      <div
        className="chatbody"
        ref={chatBody}
        role="log"
        aria-label="Conversation with Tempo"
        aria-live="polite"
      >
        {messages.length ? (
          messages.map((m, i) => (
            <div
              key={i}
              className={
                "bubble " + (m.role === "user" ? "you" : "assistant-reply")
              }
            >
              {m.attachment && (
                <small className="sent-attachment">
                  <Paperclip size={13} />
                  {m.attachment}
                </small>
              )}
              {m.text}
            </div>
          ))
        ) : (
          <>
            <h3>Talk it through.</h3>
            <p>
              Ask a question, tell me about a deadline, or share an event
              screenshot. I’ll ask about missing details.
            </p>
            <button
              type="button"
              className="prompt"
              onClick={() =>
                setText("I have an AIS meeting at 7pm at ECSW room 2.210")
              }
            >
              Plan an AIS meeting
            </button>
            <button
              type="button"
              className="prompt"
              onClick={() =>
                setText("Explain machine learning in simple terms.")
              }
            >
              Ask a general question
            </button>
          </>
        )}
        {busy && (
          <p role="status">
            {attachment ? "Reading your image…" : "Working on your reply…"}
          </p>
        )}
      </div>
      {pending && (
        <div className="chat-draft">
          <div className="section-title">
            <span className="draft-label">
              {pending.kind === "event" ? "EVENT" : "TASK"} DRAFT · NOT SAVED
            </span>
            <button
              type="button"
              className="iconbutton"
              aria-label="Discard draft"
              disabled={busy}
              onClick={() => {
                setPending(null);
                setMessages((m) => [
                  ...m,
                  {
                    role: "assistant",
                    text: "Draft discarded. Your calendar is unchanged.",
                  },
                ]);
              }}
            >
              <X size={16} />
            </button>
          </div>
          <strong>{pending.title || "Untitled draft"}</strong>
          <p>
            <CalendarDays size={14} />
            {pending.date || "Date needed"} · {pending.time || "Time needed"}
          </p>
          <p>
            <Clock size={14} />
            {pending.minutes
              ? `${pending.minutes} minutes`
              : "Duration / work estimate needed"}
          </p>
          {pending.location && (
            <p>
              <MapPin size={14} />
              {pending.location}
            </p>
          )}
          {pending.notes && <p>{pending.notes}</p>}
          {missingFields(pending).length > 0 && (
            <small>
              Reply with the missing details, or fill them in during review.
            </small>
          )}
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() =>
              onReview(pending, () => {
                setPending(null);
                setMessages((m) => [
                  ...m,
                  {
                    role: "assistant",
                    text: "Your reviewed item was saved to the calendar.",
                  },
                ]);
              })
            }
          >
            Review & save
          </button>
        </div>
      )}
      <form className="composer" onSubmit={send}>
        {attachment && (
          <div className="attachment-preview">
            <img
              src={`data:${attachment.mimeType};base64,${attachment.data}`}
              alt="Attached event screenshot"
            />
            <span>{attachment.name}</span>
            <button
              type="button"
              aria-label="Remove image"
              disabled={busy}
              onClick={() => setAttachment(null)}
            >
              <X size={15} />
            </button>
          </div>
        )}
        <textarea
          aria-label="Message Tempo"
          placeholder="Ask anything, or describe an event…"
          maxLength={3000}
          disabled={busy}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(e);
            }
          }}
        />
        <div className="composer-controls">
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="visually-hidden"
            aria-label="Choose event image"
            disabled={busy || loadingImage}
            onChange={(e) => choose(e.target.files?.[0])}
          />
          <button
            type="button"
            className="attach-button"
            aria-label="Upload event photo or screenshot"
            disabled={busy || loadingImage}
            onClick={() => fileInput.current?.click()}
          >
            <Paperclip size={18} />
          </button>
          <span>
            {loadingImage ? "Reading attachment…" : "Review before saving"}
          </span>
          <button
            type="submit"
            aria-label="Send message"
            disabled={busy || loadingImage || (!text.trim() && !attachment)}
          >
            <Send size={16} />
          </button>
        </div>
      </form>
      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}
      {status === "offline" && (
        <details className="chat-connection">
          <summary>Connect the AI</summary>
          <p>
            For localhost: put GEMINI_API_KEY in the ignored backend/.env file
            and restart the Python backend.
          </p>
          <p>
            For the hosted website: add GEMINI_API_KEY as a secret in the Python
            server’s environment settings and restart the backend. A local key
            does not connect the hosted copy. Never paste a key into chat.
          </p>
          <p>
            Use a Google AI Studio project on the Free tier with billing
            disabled. Check its current limits there.
          </p>
        </details>
      )}
      <p className="chat-privacy">
        Messages, a limited schedule snapshot, and attached images are sent to
        Google Gemini when you press Send. Images aren’t saved by Tempo.
        Google’s free tier may use content to improve its products. Chat history
        clears on reload.
      </p>
    </section>
  );
}
