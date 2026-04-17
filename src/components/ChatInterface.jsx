import React, { useMemo, useRef, useState } from "react";

function extractEmotionTag(text) {
  const match = (text || "").match(/\[([a-zA-Z]+)\]/);
  return match ? match[1].toLowerCase() : null;
}

function normalizeEmotion(emotion) {
  const value = (emotion || "").toLowerCase();
  if (["calm", "happy", "supportive", "sad", "neutral"].includes(value)) return value;
  if (["excited", "joyful"].includes(value)) return "happy";
  if (["worried", "anxious"].includes(value)) return "supportive";
  return "calm";
}

function voiceProfile(emotion) {
  const profiles = {
    happy: { rate: 0.98, pitch: 1.12, volumeMultiplier: 1.0 },
    calm: { rate: 0.82, pitch: 0.92, volumeMultiplier: 0.95 },
    supportive: { rate: 0.86, pitch: 0.98, volumeMultiplier: 0.98 },
    neutral: { rate: 0.9, pitch: 1.0, volumeMultiplier: 1.0 },
    sad: { rate: 0.78, pitch: 0.88, volumeMultiplier: 0.9 },
  };
  return profiles[normalizeEmotion(emotion)] || profiles.calm;
}

function emotionFromSentiment(sentimentScore) {
  if (sentimentScore >= 0.45) return "happy";
  if (sentimentScore <= -0.5) return "sad";
  if (sentimentScore <= -0.2) return "supportive";
  return "calm";
}

function formatSpeechText(text) {
  const withoutLabels = (text || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return withoutLabels
    .replace(/\s+/g, " ")
    .replace(/([.!?])\s/g, "$1  ")
    .trim();
}

export default function ChatInterface({
  messages,
  autismMode,
  onSend,
  isResponding,
  settings,
  language,
  languageLocale,
  sttLanguage,
  voiceEnabled,
  onToggleVoice,
  onLog,
  onAvatarEmotion,
}) {
  const [input, setInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsReady, setTtsReady] = useState(false);
  const [voiceOptions, setVoiceOptions] = useState([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState("auto");
  const recognitionRef = useRef(null);
  const recorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const lastSpokenMessageIdRef = useRef(null);
  const activeSpeechEmotionRef = useRef("calm");
  const missingVoiceWarnedRef = useRef({});

  const supportsSpeechRecognition = useMemo(
    () => typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition),
    []
  );
  const supportsAudioRecording = useMemo(
    () =>
      typeof window !== "undefined" &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof window.MediaRecorder !== "undefined",
    []
  );
  const supportsMic = supportsSpeechRecognition || supportsAudioRecording;
  const supportsTTS = useMemo(
    () => typeof window !== "undefined" && !!window.speechSynthesis && !!window.SpeechSynthesisUtterance,
    []
  );

  const submit = () => {
    const text = input.trim();
    if (!text || isResponding) return;
    onSend(text);
    setInput("");
  };

  const transcribeWithGroq = async (audioBlob) => {
    const groqApiKey = (import.meta.env.VITE_GROQ_API_KEY || "")
      .trim()
      .replace(/^["']|["']$/g, "");
    const sttModel = (import.meta.env.VITE_GROQ_STT_MODEL || "whisper-large-v3")
      .trim()
      .replace(/^["']|["']$/g, "");

    if (!groqApiKey) {
      onLog("STT unavailable: missing VITE_GROQ_API_KEY");
      return;
    }

    try {
      onLog("STT transcription started (Groq Whisper)");
      const formData = new FormData();
      formData.append("model", sttModel);
      formData.append("file", audioBlob, "speech.webm");
      formData.append("language", sttLanguage || "en");

      const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`STT API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      const transcript = (data?.text || "").trim();
      if (transcript) {
        setInput((prev) => `${prev} ${transcript}`.trim());
        onLog(`STT transcript captured: ${transcript}`);
      } else {
        onLog("STT complete: no speech detected");
      }
    } catch (error) {
      onLog(`STT failed: ${error.message}`);
    }
  };

  const startRecognitionSTT = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = languageLocale || "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    setIsRecording(true);
    onLog("STT listening started (browser speech recognition)");

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setInput((prev) => `${prev} ${transcript}`.trim());
      onLog(`STT transcript captured: ${transcript}`);
    };

    recognition.onerror = (event) => {
      onLog(`STT error: ${event.error || "microphone recognition issue"}`);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  const startRecorderSTT = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        audioStreamRef.current?.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        setIsRecording(false);
        await transcribeWithGroq(blob);
      };

      recorder.start();
      setIsRecording(true);
      onLog("STT recording started (audio capture fallback)");
    } catch {
      onLog("STT error: microphone permission denied or unavailable");
      setIsRecording(false);
    }
  };

  const startListening = async () => {
    if (isResponding || isRecording) return;
    if (supportsSpeechRecognition) {
      startRecognitionSTT();
      return;
    }
    if (supportsAudioRecording) {
      await startRecorderSTT();
      return;
    }
    onLog("STT unavailable on this browser");
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  };

  const stopSpeakingNow = (log = true) => {
    if (!supportsTTS) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    activeSpeechEmotionRef.current = "calm";
    onAvatarEmotion("calm");
    if (log) onLog("TTS playback stopped by user");
  };

  const handleToggleVoice = () => {
    if (voiceEnabled) {
      stopSpeakingNow(false);
      onLog("Voice output disabled");
    } else {
      onLog("Voice output enabled");
    }
    onToggleVoice();
  };

  const pickVoice = (preferredLocale) => {
    if (!supportsTTS) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    if (selectedVoiceUri !== "auto") {
      const selected = voices.find((voice) => voice.voiceURI === selectedVoiceUri);
      if (selected) return selected;
    }

    const locale = (preferredLocale || "en-US").toLowerCase();
    const prefix = locale.split("-")[0];
    const exact = voices.find((voice) => (voice.lang || "").toLowerCase() === locale);
    if (exact) return exact;
    const samePrefix = voices.find((voice) => (voice.lang || "").toLowerCase().startsWith(`${prefix}-`));
    if (samePrefix) return samePrefix;
    const genericPrefix = voices.find((voice) => (voice.lang || "").toLowerCase().startsWith(prefix));
    if (genericPrefix) return genericPrefix;
    if (prefix === "en") {
      return voices.find((voice) => (voice.lang || "").toLowerCase().startsWith("en-")) || voices[0];
    }
    return null;
  };

  const speakText = (messageId, text, fallbackEmotion, sentimentScore = 0) => {
    if (!voiceEnabled || !supportsTTS) return false;
    if (settings.volume <= 0) {
      onLog("TTS muted: voice volume is set to 0 in Settings");
      return false;
    }

    const detectedEmotion = normalizeEmotion(
      extractEmotionTag(text) || fallbackEmotion || emotionFromSentiment(sentimentScore)
    );
    const profile = voiceProfile(detectedEmotion);
    const spokenText = formatSpeechText(text) || text;
    const utterance = new SpeechSynthesisUtterance(spokenText);
    const speedRate = Math.max(0.55, settings.speed / 100);

    const sentimentShift = Math.max(-0.25, Math.min(0.25, sentimentScore || 0));
    const targetRate = speedRate * (profile.rate + sentimentShift * 0.08);
    utterance.rate = autismMode
      ? Math.min(0.88, Math.max(0.6, targetRate))
      : Math.min(1.2, Math.max(0.7, targetRate));
    utterance.pitch = autismMode
      ? Math.min(1.08, Math.max(0.85, profile.pitch + sentimentShift * 0.06))
      : Math.min(1.25, Math.max(0.85, profile.pitch + sentimentShift * 0.1));
    utterance.volume = Math.min(1, (settings.volume / 100) * profile.volumeMultiplier);
    const targetLocale = languageLocale || "en-US";
    const selectedVoice = pickVoice(targetLocale);
    const localePrefix = targetLocale.split("-")[0].toLowerCase();
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang || targetLocale;
    } else {
      utterance.lang = targetLocale;
      if (localePrefix !== "en" && !missingVoiceWarnedRef.current[localePrefix]) {
        missingVoiceWarnedRef.current[localePrefix] = true;
        onLog(
          `No high-quality ${localePrefix.toUpperCase()} voice is available in this browser. Install OS voices for better output.`
        );
      }
    }
    utterance.onstart = () => {
      lastSpokenMessageIdRef.current = messageId;
      setIsSpeaking(true);
      activeSpeechEmotionRef.current = detectedEmotion;
      onAvatarEmotion(detectedEmotion);
      onLog(
        `TTS playback started with ${detectedEmotion} tone (sentiment ${sentimentScore.toFixed(2)})`
      );
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      activeSpeechEmotionRef.current = "calm";
      onAvatarEmotion("calm");
      onLog("TTS playback completed");
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      activeSpeechEmotionRef.current = "calm";
      onAvatarEmotion("calm");
      onLog("TTS playback error");
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();
    window.setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 40);
    return true;
  };

  React.useEffect(() => {
    const latest = messages[messages.length - 1];
    if (!latest || latest.role !== "assistant") return;
    if (lastSpokenMessageIdRef.current === latest.id) return;
    speakText(latest.id, latest.text, latest.emotion, latest.sentiment || 0);
  }, [messages, voiceEnabled, autismMode, settings.speed, settings.volume, languageLocale]);

  React.useEffect(() => {
    if (!voiceEnabled && isSpeaking) {
      stopSpeakingNow(false);
    }
  }, [voiceEnabled, isSpeaking]);

  React.useEffect(() => {
    if (!supportsTTS) return;

    const syncVoices = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      setTtsReady(voices.length > 0);
      const normalized = voices
        .map((voice) => ({
          voiceURI: voice.voiceURI,
          name: voice.name,
          lang: voice.lang,
        }))
        .sort((a, b) => `${a.lang}-${a.name}`.localeCompare(`${b.lang}-${b.name}`));
      setVoiceOptions(normalized);

      if (selectedVoiceUri !== "auto") {
        const selectedStillExists = voices.some((voice) => voice.voiceURI === selectedVoiceUri);
        if (!selectedStillExists) {
          setSelectedVoiceUri("auto");
          onLog("Selected voice no longer available. Reverted to auto voice selection.");
        }
      }
    };

    syncVoices();
    window.speechSynthesis.addEventListener("voiceschanged", syncVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", syncVoices);
    };
  }, [supportsTTS, selectedVoiceUri]);

  React.useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (supportsTTS) {
        stopSpeakingNow(false);
      }
    };
  }, [supportsTTS]);

  return (
    <section className="panel p-4 md:p-5 h-full" aria-label="Chat interface">
      <div className="flex justify-between gap-4 mb-3 items-center">
        <h2 className="text-xl md:text-2xl font-bold text-slate-700">Support Chat</h2>
        <span
          className={`text-sm px-3 py-1 rounded-full ${
            autismMode ? "bg-baseGreen text-emerald-700" : "bg-baseBlue text-blue-700"
          }`}
        >
          {autismMode ? "Autism Mode Response" : "Normal Mode Response"}
        </span>
      </div>
      <p className="text-sm text-slate-500 mb-2">Language: {language?.toUpperCase() || "EN"}</p>
      <div className="mb-3">
        <label className="text-sm font-semibold text-slate-600">
          Assistant Voice
          <select
            value={selectedVoiceUri}
            onChange={(event) => {
              const next = event.target.value;
              setSelectedVoiceUri(next);
              if (next === "auto") {
                onLog("Assistant voice set to auto");
              } else {
                const picked = voiceOptions.find((voice) => voice.voiceURI === next);
                onLog(
                  `Assistant voice set to ${picked ? `${picked.name} (${picked.lang})` : "custom voice"}`
                );
              }
            }}
            className="focus-ring mt-1 w-full bg-white border-2 border-slate-200 rounded-xl px-3 py-2 text-slate-700"
            aria-label="Assistant voice selector"
            disabled={!supportsTTS || !ttsReady}
          >
            <option value="auto">Auto (Recommended)</option>
            {voiceOptions.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} ({voice.lang})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="bg-white/90 rounded-2xl border border-slate-100 p-3 h-[340px] overflow-y-auto space-y-3">
        {messages.map((msg) => (
          <article
            key={msg.id}
            className={`max-w-[90%] rounded-2xl p-3 ${
              msg.role === "user" ? "bg-baseBlue ml-auto" : "bg-baseGreen"
            }`}
          >
            <p className="text-xs font-semibold uppercase text-slate-600">{msg.role}</p>
            <p className="text-slate-800 leading-relaxed">{msg.text}</p>
            {msg.role === "assistant" && (
              <p className="text-xs text-slate-500 mt-1">
                emotion: [{msg.emotion}] | response time: {msg.responseTime} ms
              </p>
            )}
          </article>
        ))}
      </div>

      <div className="mt-4 flex flex-col md:flex-row gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Type your message here"
          aria-label="Chat input"
          className="focus-ring w-full text-lg p-3 rounded-2xl border-2 border-slate-200"
        />
        <button
          type="button"
          onClick={isRecording ? stopListening : startListening}
          className="focus-ring big-btn min-w-[140px] bg-baseBlue border-2 border-blue-200 text-blue-800"
          disabled={!supportsMic}
        >
          {!supportsMic ? "Mic N/A" : isRecording ? "Stop Mic" : "Mic"}
        </button>
        <button
          type="button"
          onClick={handleToggleVoice}
          className={`focus-ring big-btn min-w-[140px] border-2 ${
            voiceEnabled
              ? "bg-baseGreen border-emerald-200 text-emerald-800"
              : "bg-white border-slate-200 text-slate-700"
          }`}
        >
          {voiceEnabled ? "Voice ON" : "Voice OFF"}
        </button>
        <button
          type="button"
          onClick={() => stopSpeakingNow(true)}
          className="focus-ring big-btn min-w-[140px] bg-white border-2 border-rose-200 text-rose-700"
          disabled={!isSpeaking}
        >
          Stop Voice
        </button>
        <button
          type="button"
          onClick={submit}
          className="focus-ring big-btn min-w-[140px] bg-accent text-white border-2 border-blue-300"
          disabled={isResponding}
        >
          {isResponding ? "Thinking..." : "Send"}
        </button>
      </div>
      {!supportsTTS && (
        <p className="mt-2 text-sm text-rose-600">Voice output is not supported in this browser.</p>
      )}
      {supportsTTS && !ttsReady && (
        <p className="mt-2 text-sm text-slate-500">Loading voice engine...</p>
      )}
    </section>
  );
}
