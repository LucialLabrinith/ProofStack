import {
  AlertCircle,
  BookOpen,
  ExternalLink,
  FileText,
  Globe,
  KeyRound,
  Loader2,
  Maximize2,
  MessageSquareText,
  Mic,
  MicOff,
  Minimize2,
  Paperclip,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  LOCAL_STORAGE_CHAT_KEY,
  LOCAL_STORAGE_TARGET_FIELD_KEY,
  LOCAL_STORAGE_VOICE_KEY,
  MENTOR_STARTER_PROMPTS,
  MENTOR_VOICES,
} from "../constants";
import type {
  ApplicationPack,
  ApplicationRequest,
  ChatMessage,
  MentorVoice,
  PdfResumePayload,
} from "../types";
import { CopyButton } from "./CopyButton";
import { RichMessage } from "./RichMessage";

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: { readonly transcript: string };
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    readonly [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface CareerMentorChatProps {
  open: boolean;
  onClose: () => void;
  form: ApplicationRequest;
  pack: ApplicationPack | null;
  apiKey: string;
  onAttachPdf: (pdf: PdfResumePayload) => void;
  onOpenVault: () => void;
  onToast: (msg: string) => void;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildAuditSummary(pack: ApplicationPack | null): string {
  if (!pack) return "";
  const surgerySnippet = pack.resumeSurgery
    .slice(0, 3)
    .map((s) => `- ${s.sectionLabel}: ${s.rewrittenXyzLine}`)
    .join("\n");
  return [
    `ATS Score: ${pack.atsScore}/100. ${pack.scoreVerdict}`,
    `Missing Keywords: ${pack.missingCriticalKeywords.join(", ")}`,
    surgerySnippet ? `Top Suggested Rewrites:\n${surgerySnippet}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function CareerMentorChat({
  open,
  onClose,
  form,
  pack,
  apiKey,
  onAttachPdf,
  onOpenVault,
  onToast,
}: CareerMentorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_CHAT_KEY);
      return saved ? (JSON.parse(saved) as ChatMessage[]) : [];
    } catch {
      return [];
    }
  });
  const [targetField, setTargetField] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_TARGET_FIELD_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [voice, setVoice] = useState<MentorVoice>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_VOICE_KEY);
      if (
        saved &&
        MENTOR_VOICES.some((v) => v.id === (saved as MentorVoice))
      ) {
        return saved as MentorVoice;
      }
    } catch {
      // ignore
    }
    return "Kore";
  });

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [useSearch, setUseSearch] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice playback state
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  // Microphone dictation state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const dictBaseInputRef = useRef<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_STORAGE_CHAT_KEY,
        JSON.stringify(messages.slice(-30))
      );
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_TARGET_FIELD_KEY, targetField);
    } catch {
      // ignore
    }
  }, [targetField]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_VOICE_KEY, voice);
    } catch {
      // ignore
    }
  }, [voice]);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [open, messages.length, isSending]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Cleanup audio and mic on unmount
  useEffect(() => {
    const cachedUrls = audioCacheRef.current;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      cachedUrls.forEach((url) => URL.revokeObjectURL(url));
      cachedUrls.clear();
    };
  }, []);

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingMessageId(null);
    setLoadingAudioId(null);
  };

  const speakMessage = async (msgId: string, text: string) => {
    if (playingMessageId === msgId) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    setError(null);

    const cacheKey = `${msgId}::${voice}`;
    const cachedUrl = audioCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      const audio = new Audio(cachedUrl);
      audioRef.current = audio;
      setPlayingMessageId(msgId);
      audio.onended = () => {
        if (audioRef.current === audio) {
          setPlayingMessageId(null);
          audioRef.current = null;
        }
      };
      audio.onerror = () => {
        setPlayingMessageId(null);
        setError("Audio playback failed in this browser.");
      };
      await audio.play().catch(() => {
        setPlayingMessageId(null);
        setError("Click Listen again to start audio playback.");
      });
      return;
    }

    setLoadingAudioId(msgId);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey.trim()) {
        headers["x-gemini-api-key"] = apiKey.trim();
      }

      const res = await fetch("/api/speak", {
        method: "POST",
        headers,
        body: JSON.stringify({ text, voice }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Voice synthesis failed.");
      }

      const binary = atob(data.audioBase64 as string);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], {
        type: (data.mimeType as string) || "audio/wav",
      });
      const objectUrl = URL.createObjectURL(blob);
      audioCacheRef.current.set(cacheKey, objectUrl);

      const audio = new Audio(objectUrl);
      audioRef.current = audio;
      setLoadingAudioId(null);
      setPlayingMessageId(msgId);
      audio.onended = () => {
        if (audioRef.current === audio) {
          setPlayingMessageId(null);
          audioRef.current = null;
        }
      };
      audio.onerror = () => {
        setPlayingMessageId(null);
        setError("Audio playback failed in this browser.");
      };
      await audio.play();
    } catch (err: unknown) {
      setLoadingAudioId(null);
      setPlayingMessageId(null);
      setError(
        err instanceof Error
          ? err.message
          : "Could not synthesize voice response."
      );
    }
  };

  const toggleDictation = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setError(
        "Voice dictation is not supported in this browser. Try Chrome, Edge, or Safari."
      );
      return;
    }

    setError(null);
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    dictBaseInputRef.current = input.trim();

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const prefix = dictBaseInputRef.current
        ? `${dictBaseInputRef.current} `
        : "";
      setInput(`${prefix}${transcript}`.trimStart());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setError(`Microphone error: ${event.error}. Check mic permissions.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setError("Could not start microphone dictation.");
    }
  };

  const sendMessage = async (rawContent: string) => {
    const content = rawContent.trim();
    if (!content || isSending) return;

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    setError(null);
    const userMsg: ChatMessage = {
      id: makeId(),
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey.trim()) {
        headers["x-gemini-api-key"] = apiKey.trim();
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          targetField: targetField.trim(),
          useSearch,
          pdfResume: form.pdfResume,
          context: {
            jobTitle: form.jobTitle,
            companyName: form.companyName,
            jobDescription: form.jobDescription,
            candidateBackground: form.candidateBackground,
            experienceLevel: form.experienceLevel,
            auditSummary: buildAuditSummary(pack),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to reach career mentor.");
      }

      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content:
          (data.reply as string) ||
          "I didn't receive a text response—please try rephrasing your question.",
        timestamp: new Date().toISOString(),
        sources: Array.isArray(data.sources) ? data.sources : [],
        modelUsed: typeof data.modelUsed === "string" ? data.modelUsed : "",
        usedSearch: Boolean(data.usedSearch),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (autoSpeak && assistantMsg.content) {
        speakMessage(assistantMsg.id, assistantMsg.content);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected error talking to the career mentor."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Please attach a valid .pdf resume file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("PDF exceeds the 10 MB limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      const base64Data = commaIdx !== -1 ? result.slice(commaIdx + 1) : result;
      if (!base64Data) return;
      onAttachPdf({
        fileName: file.name,
        fileSize: file.size,
        base64Data,
        mimeType: "application/pdf",
      });
      setError(null);
      onToast(`Attached ${file.name} to Mentor & Studio`);
    };
    reader.readAsDataURL(file);
  };

  const handleNewChat = () => {
    stopSpeaking();
    setMessages([]);
    setError(null);
    onToast("Started a fresh mentoring conversation");
  };

  if (!open) return null;

  const hasContext = Boolean(
    form.pdfResume ||
      form.candidateBackground.trim() ||
      form.jobTitle.trim() ||
      pack
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-mentor-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col h-full bg-[#070c18]/95 backdrop-blur-2xl border-l border-white/15 shadow-[-24px_0_80px_rgba(0,0,0,0.75)] transition-all duration-300 spring-transition ${
          expanded
            ? "w-full max-w-5xl mx-auto border-r rounded-none sm:rounded-2xl sm:my-3 sm:h-[calc(100%-24px)]"
            : "w-full sm:w-[540px] lg:w-[600px]"
        }`}
      >
        {/* Ambient inner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/15 blur-[100px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/12 blur-[100px]"
        />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.35)] shrink-0">
              <MessageSquareText className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <h2
                id="career-mentor-title"
                className="text-sm sm:text-base font-bold text-white truncate"
              >
                Personal Career Mentor
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Resume · Courses · Studies · Live Search · Voice
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              title={
                autoSpeak
                  ? "Auto-Speak replies ON (click to mute)"
                  : "Auto-Speak replies OFF (click to enable)"
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                autoSpeak
                  ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                  : "bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]"
              }`}
            >
              {autoSpeak ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span className="hidden sm:inline">
                {autoSpeak ? "Auto-Speak On" : "Auto-Speak"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? "Shrink chat panel" : "Expand chat panel"}
              className="hidden sm:inline-flex p-2 rounded-lg bg-white/[0.04] border border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.09] transition-colors cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleNewChat}
                aria-label="New conversation"
                title="New Chat"
                className="p-2 rounded-lg bg-white/[0.04] border border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.09] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Career Mentor"
              className="p-2 rounded-lg bg-white/[0.04] border border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.09] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Context & Preferences Bar */}
        <div className="relative z-10 px-4 sm:px-5 py-3 border-b border-white/10 bg-black/25 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <BookOpen className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={targetField}
                onChange={(e) => setTargetField(e.target.value)}
                placeholder="Target field or goal (e.g. AI Engineering, Data Science, FinTech PM)"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60"
              />
            </div>

            <select
              aria-label="Mentor Voice"
              value={voice}
              onChange={(e) => setVoice(e.target.value as MentorVoice)}
              className="px-2.5 py-1.5 rounded-lg bg-black/45 border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-emerald-400/60 cursor-pointer"
            >
              {MENTOR_VOICES.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#0b1220]">
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2 text-slate-400 min-w-0">
              <FileText
                className={`w-3.5 h-3.5 shrink-0 ${
                  form.pdfResume
                    ? "text-emerald-400"
                    : hasContext
                    ? "text-blue-400"
                    : "text-slate-500"
                }`}
              />
              <span className="truncate max-w-[260px]">
                {form.pdfResume
                  ? `Reading PDF: ${form.pdfResume.fileName}`
                  : form.jobTitle
                  ? `Context: ${form.jobTitle}`
                  : hasContext
                  ? "Using studio resume context"
                  : "No resume attached yet"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setUseSearch((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                useSearch
                  ? "bg-blue-500/15 border-blue-400/35 text-blue-200"
                  : "bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200"
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>{useSearch ? "Google Search On" : "Search Off"}</span>
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5">
          {messages.length === 0 ? (
            <div className="space-y-5 pt-2">
              <div className="p-5 rounded-2xl glass-surface-subtle space-y-2">
                <h3 className="text-base font-bold text-white">
                  Ask anything about your resume, target field, or study plan.
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  I can inspect your uploaded PDF resume line by line, search
                  Google live for real courses, certifications, degrees, and
                  hiring trends, and speak my advice out loud. Talk with the
                  mic or type below.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-400 px-1">
                  Quick conversation starters
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {MENTOR_STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="text-left px-4 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-blue-400/35 text-xs sm:text-sm text-slate-200 hover:text-white transition-all cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              const isPlaying = playingMessageId === msg.id;
              const isLoadingAudio = loadingAudioId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1 px-1">
                    <span className="font-medium text-slate-400">
                      {isUser ? "You" : "Career Mentor"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatTime(msg.timestamp)}</span>
                    {!isUser && msg.usedSearch && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-300">Search Grounded</span>
                      </>
                    )}
                  </div>

                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? "bg-blue-500/20 border border-blue-400/35 text-white text-[13px] sm:text-sm leading-relaxed whitespace-pre-wrap"
                        : "glass-surface-subtle text-slate-100 w-full"
                    }`}
                  >
                    {isUser ? (
                      msg.content
                    ) : (
                      <RichMessage content={msg.content} />
                    )}
                  </div>

                  {/* Assistant Sources & Voice Controls */}
                  {!isUser && (
                    <div className="w-full max-w-[92%] mt-2 space-y-2.5">
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 px-0.5">
                          {msg.sources.slice(0, 5).map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-400/25 text-[11px] text-blue-200 transition-colors max-w-[240px]"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0 text-blue-400" />
                            </a>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 px-0.5">
                        <button
                          type="button"
                          onClick={() => speakMessage(msg.id, msg.content)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                            isPlaying
                              ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                              : "bg-white/[0.04] border-white/15 text-slate-200 hover:bg-white/[0.09]"
                          }`}
                        >
                          {isLoadingAudio ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-300" />
                              <span>Generating Voice...</span>
                            </>
                          ) : isPlaying ? (
                            <>
                              <Square className="w-3 h-3 fill-emerald-300 text-emerald-300" />
                              <span>Stop Speaking</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>

                        <CopyButton
                          text={msg.content}
                          label="Copy"
                          onCopied={onToast}
                          toastMessage="Mentor advice copied!"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isSending && (
            <div className="flex flex-col items-start">
              <div className="text-[11px] text-slate-400 mb-1 px-1">
                Career Mentor
              </div>
              <div className="rounded-2xl glass-surface-subtle px-4 py-3 inline-flex items-center gap-2.5 text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400 shrink-0" />
                <span>
                  {useSearch
                    ? "Searching Google & reviewing your profile..."
                    : "Thinking through tailored career advice..."}
                </span>
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Inline Error Banner */}
        {error && (
          <div className="relative z-10 mx-4 sm:mx-5 mb-2 p-3 rounded-xl bg-rose-500/12 border border-rose-400/30 text-xs text-rose-200 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="leading-relaxed">{error}</p>
                {(error.toLowerCase().includes("key") ||
                  error.toLowerCase().includes("permission") ||
                  error.toLowerCase().includes("403")) && (
                  <button
                    type="button"
                    onClick={onOpenVault}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-300 hover:text-blue-200 underline underline-offset-2 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>Open API Key Vault</span>
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="text-rose-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="relative z-10 p-3.5 sm:p-4 border-t border-white/10 bg-black/30"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handlePdfUpload}
            className="hidden"
          />

          <div className="rounded-2xl bg-white/[0.04] border border-white/15 focus-within:border-blue-400/60 focus-within:ring-2 focus-within:ring-blue-500/20 p-2 flex items-end gap-2 transition-all">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach or replace PDF resume"
              aria-label="Attach PDF resume"
              className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleDictation}
              title={isListening ? "Stop voice input" : "Speak your question"}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
              className={`p-2.5 rounded-xl border transition-all shrink-0 cursor-pointer ${
                isListening
                  ? "bg-amber-500/25 border-amber-400/60 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                  : "bg-white/[0.04] hover:bg-white/[0.1] border-white/10 text-slate-300 hover:text-white"
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={
                isListening
                  ? "Listening... speak naturally"
                  : "Ask about your resume, courses, degrees, or career switch..."
              }
              className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 resize-none py-2 px-1 max-h-32 focus:outline-none leading-relaxed"
            />

            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-emerald-500 text-white hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 px-1 flex items-center justify-between gap-2">
            <span>Enter to send · Shift+Enter for new line</span>
            <span>{isListening ? "Recording microphone..." : "Mic + Gemini Voice Ready"}</span>
          </p>
        </form>
      </div>
    </div>
  );
}
