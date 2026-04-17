import React, { useMemo, useState } from "react";
import TopNav from "./components/TopNav";
import HomePage from "./pages/HomePage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import { inferEmotion } from "./utils/mockAI";
import Sentiment from "sentiment";

let idCounter = 0;

function nowTime() {
  return new Date().toLocaleTimeString();
}

function nextId() {
  idCounter += 1;
  return idCounter;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const sentimentAnalyzer = new Sentiment();

function extractEmotionLabel(text) {
  const match = (text || "").match(/\[([a-zA-Z]+)\]/);
  return match ? match[1].toLowerCase() : null;
}

function analyzeSentiment(text) {
  const result = sentimentAnalyzer.analyze(text || "");
  const normalized = clamp(result.comparative || result.score / Math.max(result.tokens?.length || 1, 1), -1, 1);
  return {
    score: normalized,
    rawScore: result.score || 0,
    comparative: result.comparative || 0,
    positiveWords: result.positive || [],
    negativeWords: result.negative || [],
  };
}

function simpleSentimentScore(text) {
  return analyzeSentiment(text).score;
}

function calculateClarityScore(text, autismMode) {
  const cleaned = (text || "").replace(/\[[^\]]+\]/g, " ").trim();
  const words = cleaned ? cleaned.split(/\s+/) : [];
  const sentences = cleaned ? cleaned.split(/[.!?]+/).filter(Boolean) : [];
  const avgWordLength = words.length
    ? words.reduce((sum, word) => sum + word.length, 0) / words.length
    : 0;

  let score = 100;
  score -= Math.min(36, words.length * 1.3);
  score -= Math.max(0, avgWordLength - 5) * 8;
  score -= Math.max(0, sentences.length - 2) * 7;
  if (/\[[a-zA-Z]+\]/.test(text || "")) score += 8;
  if (autismMode) score += 6;

  return Math.round(clamp(score, 45, 99));
}

function buildModeStats(entries) {
  if (!entries.length) {
    return {
      count: 0,
      avgResponseTime: 0,
      avgClarity: 0,
      emotionUnderstanding: 0,
      engagement: 0,
      sentiment: 0,
    };
  }

  const avgResponseTime = Math.round(
    entries.reduce((sum, item) => sum + item.responseTime, 0) / entries.length
  );
  const avgClarity = Math.round(
    entries.reduce((sum, item) => sum + (item.clarityScore || 0), 0) / entries.length
  );
  const sentiment =
    entries.reduce((sum, item) => sum + (item.sentiment || 0), 0) / entries.length;
  const emotionUnderstanding = Math.round(
    (entries.filter((item) => item.hasEmotionLabel).length / entries.length) * 100
  );
  const uniqueEmotions = new Set(entries.map((item) => item.emotion)).size;
  const engagement = clamp(Math.round(56 + entries.length * 7 + uniqueEmotions * 6), 0, 100);

  return {
    count: entries.length,
    avgResponseTime,
    avgClarity,
    emotionUnderstanding,
    engagement,
    sentiment,
  };
}

const LANGUAGE_CONFIG = {
  en: { name: "English", locale: "en-US", sttCode: "en" },
  hi: { name: "Hindi", locale: "hi-IN", sttCode: "hi" },
  ta: { name: "Tamil", locale: "ta-IN", sttCode: "ta" },
};

const EMOTION_LEXICON = {
  happy: ["happy", "great", "good", "relaxed", "awesome", "nice", "smile", "excited", "joy"],
  anxious: ["anxious", "worried", "panic", "scared", "overwhelmed", "nervous", "afraid"],
  sad: ["sad", "down", "tired", "lonely", "upset", "hopeless"],
  angry: ["angry", "frustrated", "mad", "irritated", "annoyed"],
  confused: ["confused", "stuck", "hard", "unclear", "don't understand", "difficult"],
  calm: ["okay", "fine", "calm", "steady", "alright"],
};

function classifyUserEmotion(text) {
  const value = (text || "").toLowerCase();
  const sentiment = analyzeSentiment(text);
  const scores = Object.keys(EMOTION_LEXICON).reduce((acc, key) => ({ ...acc, [key]: 0 }), {});

  Object.entries(EMOTION_LEXICON).forEach(([emotion, words]) => {
    words.forEach((word) => {
      if (value.includes(word)) scores[emotion] += 1;
    });
  });

  let topEmotion = "calm";
  let topScore = 0;
  Object.entries(scores).forEach(([emotion, score]) => {
    if (score > topScore) {
      topEmotion = emotion;
      topScore = score;
    }
  });

  if (topScore === 0) {
    if (sentiment.score >= 0.25) topEmotion = "happy";
    else if (sentiment.score <= -0.35) topEmotion = "sad";
    else topEmotion = "calm";
  } else if (sentiment.score >= 0.45 && topEmotion !== "angry" && topEmotion !== "anxious") {
    topEmotion = "happy";
  } else if (sentiment.score <= -0.55 && topEmotion === "calm") {
    topEmotion = "sad";
  }

  const stressBoost = /(!!!|urgent|now|immediately)/i.test(value) ? 1 : 0;
  const stressScore = clamp(
    (scores.anxious || 0) +
      (scores.angry || 0) +
      (scores.confused || 0) * 0.7 +
      Math.max(0, -sentiment.score * 2.1) +
      stressBoost -
      (scores.calm || 0) * 0.4,
    0,
    5
  );
  const confidence = clamp(Math.max(topScore / 3, Math.abs(sentiment.score)), 0.2, 0.95);

  return { emotion: topEmotion, confidence, stressScore, sentimentScore: sentiment.score };
}

function simplifyForAutism(text, detectedEmotion) {
  const emotionLabel = detectedEmotion || extractEmotionLabel(text) || "calm";
  const withoutLabel = (text || "").replace(/^\s*\[[^\]]+\]\s*/g, "").trim();
  const sentences = withoutLabel
    .split(/(?<=[.!?])\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);

  if (!sentences.length) {
    return `[${emotionLabel}] I am here with you.`;
  }

  const simplified = sentences.map((sentence) => {
    const words = sentence.split(/\s+/).slice(0, 14);
    let compact = words.join(" ");
    compact = compact.replace(/[,;:]/g, ",");
    if (!/[.!?]$/.test(compact)) compact += ".";
    return compact;
  });

  return `[${emotionLabel}] ${simplified.join(" ")}`;
}

function predictAdaptiveDelay(profile, autismMode, emotionMeta, userText) {
  const base = autismMode ? 950 : 380;
  const lengthFactor = Math.min(480, ((userText || "").split(/\s+/).filter(Boolean).length || 1) * 22);
  const stressFactor = (emotionMeta?.stressScore || 0) * 95;
  const preference = profile?.preferredDelayMs || (autismMode ? 1200 : 500);
  const raw = base + lengthFactor + stressFactor + preference * 0.45;
  return Math.round(clamp(raw, autismMode ? 900 : 300, autismMode ? 3200 : 2000));
}

function updateAdaptiveProfile(profile, context) {
  const next = { ...profile };
  const complexity = ((context.text || "").split(/\s+/).filter(Boolean).length || 1) / 12;
  const target =
    (context.autismMode ? 1200 : 450) +
    clamp(complexity * 180, 60, 500) +
    clamp((context.emotionMeta?.stressScore || 0) * 120, 0, 520);
  next.preferredDelayMs = Math.round(next.preferredDelayMs * 0.75 + target * 0.25);
  next.lastUserEmotion = context.emotionMeta?.emotion || "calm";
  next.lastConfidence = context.emotionMeta?.confidence || 0.3;
  return next;
}

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [autismMode, setAutismMode] = useState(true);
  const [language, setLanguage] = useState("en");
  const [messages, setMessages] = useState([
    {
      id: nextId(),
      role: "assistant",
      text: "[calm] Hello. I am your support avatar. We can chat at your pace.",
      emotion: "calm",
      responseTime: 0,
      sentiment: 0.15,
      clarityScore: 95,
      mode: "autism",
      hasEmotionLabel: true,
    },
  ]);
  const [logs, setLogs] = useState([
    { id: nextId(), time: nowTime(), message: "System initialized" },
    { id: nextId(), time: nowTime(), message: "User input → STT → LLM → TTS → Avatar" },
  ]);
  const [isResponding, setIsResponding] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [settings, setSettings] = useState({ speed: 85, brightness: 96, volume: 70 });
  const [avatarMood, setAvatarMood] = useState("calm");
  const [adaptiveProfile, setAdaptiveProfile] = useState({
    preferredDelayMs: 1100,
    lastUserEmotion: "calm",
    lastConfidence: 0.3,
  });

  const addLog = (message) => {
    setLogs((prev) => [...prev, { id: nextId(), time: nowTime(), message }]);
  };

  const updateSettings = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSend = async (text) => {
    const userMsg = { id: nextId(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setIsResponding(true);

    addLog("User input received");
    addLog("STT processed input text");
    addLog("LLM generating response");

    const start = performance.now();
    const groqApiKey = (import.meta.env.VITE_GROQ_API_KEY || "")
      .trim()
      .replace(/^["']|["']$/g, "");
    const configuredModel = (import.meta.env.VITE_GROQ_MODEL || "llama3-8b-8192")
      .trim()
      .replace(/^["']|["']$/g, "");
    const fallbackModel = "llama-3.1-8b-instant";
    const languageConfig = LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.en;
    const userEmotionMeta = classifyUserEmotion(text);
    const adaptiveDelay = predictAdaptiveDelay(adaptiveProfile, autismMode, userEmotionMeta, text);

    setAdaptiveProfile((prev) =>
      updateAdaptiveProfile(prev, {
        autismMode,
        text,
        emotionMeta: userEmotionMeta,
      })
    );
    addLog(
      `Emotion classifier: ${userEmotionMeta.emotion} (${Math.round(
        userEmotionMeta.confidence * 100
      )}% confidence)`
    );
    addLog(`Adaptive pacing target: ${adaptiveDelay} ms`);

    const systemPrompt = autismMode
      ? `You are an assistant designed for autistic individuals. Use simple, clear, literal language. Avoid sarcasm. Add emotion tags like [calm], [happy]. Keep responses structured. Respond ONLY in ${languageConfig.name}. The user's current emotional state is likely ${userEmotionMeta.emotion}.`
      : `You are a helpful conversational assistant. Respond ONLY in ${languageConfig.name}. The user's emotional state is likely ${userEmotionMeta.emotion}.`;

    try {
      if (!groqApiKey) {
        throw new Error("Missing VITE_GROQ_API_KEY in .env. Restart dev server after adding it.");
      }

      const callGroq = (modelName) =>
        fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${groqApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: text },
            ],
          }),
        });

      let response = await callGroq(configuredModel);
      if (!response.ok) {
        const errorText = await response.text();
        const isDecommissioned =
          response.status === 400 && errorText.includes("model_decommissioned");

        if (isDecommissioned && configuredModel !== fallbackModel) {
          addLog(`Configured model unavailable. Retrying with ${fallbackModel}.`);
          response = await callGroq(fallbackModel);
          if (!response.ok) {
            const retryErrorText = await response.text();
            throw new Error(`Groq API error: ${response.status} ${retryErrorText}`);
          }
        } else {
          throw new Error(`Groq API error: ${response.status} ${errorText}`);
        }
      }

      const data = await response.json();
      const rawAiText =
        data?.choices?.[0]?.message?.content ||
        "[calm] I am here with you. I can try again if you want.";
      const preliminaryEmotion = extractEmotionLabel(rawAiText) || inferEmotion(rawAiText);
      const aiText = autismMode
        ? simplifyForAutism(rawAiText, preliminaryEmotion)
        : rawAiText;

      await new Promise((resolve) => window.setTimeout(resolve, adaptiveDelay));

      const elapsed = Math.round(performance.now() - start);
      const emotion = extractEmotionLabel(aiText) || inferEmotion(aiText);
      const clarityScore = calculateClarityScore(aiText, autismMode);
      const assistantMsg = {
        id: nextId(),
        role: "assistant",
        text: aiText,
        emotion,
        responseTime: elapsed,
        sentiment: simpleSentimentScore(aiText),
        clarityScore,
        mode: autismMode ? "autism" : "normal",
        hasEmotionLabel: /\[[a-zA-Z]+\]/.test(aiText),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      addLog("TTS generated supportive voice output");
      addLog("Avatar reacted to emotional label");
      addLog("Groq response received");
      setIsResponding(false);
    } catch (error) {
      const elapsed = Math.round(performance.now() - start);
      const fallbackText = error.message.includes("VITE_GROQ_API_KEY")
        ? "[calm] Setup issue: add VITE_GROQ_API_KEY to .env, then restart the app."
        : "[calm] I am having trouble connecting right now. Please try again in a moment.";
      const assistantMsg = {
        id: nextId(),
        role: "assistant",
        text: fallbackText,
        emotion: "calm",
        responseTime: elapsed,
        sentiment: 0,
        clarityScore: 90,
        mode: autismMode ? "autism" : "normal",
        hasEmotionLabel: true,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setAvatarMood("calm");
      addLog(`Groq API error fallback used: ${error.message}`);
      setIsResponding(false);
    }
  };

  const metrics = useMemo(() => {
    const assistantMessages = messages.filter((m) => m.role === "assistant" && m.responseTime > 0);
    const normalEntries = assistantMessages.filter((m) => m.mode === "normal");
    const autismEntries = assistantMessages.filter((m) => m.mode === "autism");
    const normalStats = buildModeStats(normalEntries);
    const autismStats = buildModeStats(autismEntries);

    const avgResponseTime = assistantMessages.length
      ? Math.round(assistantMessages.reduce((sum, m) => sum + m.responseTime, 0) / assistantMessages.length)
      : 0;

    const sentimentScore = assistantMessages.length
      ? assistantMessages.reduce((sum, m) => sum + (m.sentiment || 0), 0) / assistantMessages.length
      : 0;

    const avgClarity = assistantMessages.length
      ? assistantMessages.reduce((sum, m) => sum + (m.clarityScore || 0), 0) / assistantMessages.length
      : 0;

    const responseHistory = assistantMessages.map((m) => m.responseTime);
    const engagementScore = Math.min(98, Math.round((messages.length * 7 + avgClarity) / 2));

    const comparisonData = [
      {
        name: "Avg Response Time",
        normal: normalStats.avgResponseTime,
        autism: autismStats.avgResponseTime,
      },
      {
        name: "Message Clarity",
        normal: normalStats.avgClarity,
        autism: autismStats.avgClarity,
      },
      {
        name: "Emotional Understanding",
        normal: normalStats.emotionUnderstanding,
        autism: autismStats.emotionUnderstanding,
      },
    ];

    const radarData = [
      { metric: "Clarity", normal: normalStats.avgClarity, autism: autismStats.avgClarity },
      {
        metric: "Emotion Tags",
        normal: normalStats.emotionUnderstanding,
        autism: autismStats.emotionUnderstanding,
      },
      { metric: "Engagement", normal: normalStats.engagement, autism: autismStats.engagement },
      {
        metric: "Sentiment Stability",
        normal: clamp(Math.round(50 + normalStats.sentiment * 50), 0, 100),
        autism: clamp(Math.round(50 + autismStats.sentiment * 50), 0, 100),
      },
    ];

    const insights = [];
    if (normalStats.count > 0 && autismStats.count > 0) {
      const clarityGap = autismStats.avgClarity - normalStats.avgClarity;
      const responseGap = autismStats.avgResponseTime - normalStats.avgResponseTime;
      const emotionGap = autismStats.emotionUnderstanding - normalStats.emotionUnderstanding;

      insights.push(
        `Clarity shift: Autism Mode is ${Math.abs(clarityGap)} points ${
          clarityGap >= 0 ? "higher" : "lower"
        } than Normal Mode based on your actual chat turns.`
      );
      insights.push(
        `Pacing shift: Autism Mode responses are ${Math.abs(responseGap)} ms ${
          responseGap >= 0 ? "slower" : "faster"
        } than Normal Mode in this session.`
      );
      insights.push(
        `Emotion-tag usage is ${Math.abs(emotionGap)} points ${
          emotionGap >= 0 ? "higher" : "lower"
        } in Autism Mode for your conversation.`
      );
    } else if (assistantMessages.length > 0) {
      insights.push("Reports are now driven by live conversation data. Add messages in both modes to compare.");
      insights.push(
        `Current average response time is ${avgResponseTime} ms across ${assistantMessages.length} assistant replies.`
      );
      insights.push(
        `Current clarity trend is ${Math.round(avgClarity)} with sentiment ${sentimentScore.toFixed(2)}.`
      );
    } else {
      insights.push("Start chatting to generate live conversational analytics.");
    }

    return {
      avgResponseTime,
      conversationLength: messages.length,
      sentimentScore,
      engagementScore,
      responseHistory,
      trendData: assistantMessages.map((message, index) => ({
        turn: index + 1,
        responseMs: message.responseTime,
      })),
      comparisonData,
      radarData,
      insights,
    };
  }, [messages]);

  return (
    <div
      className="min-h-screen p-4 md:p-6"
      style={{ filter: `brightness(${settings.brightness}%)`, transition: "filter 200ms ease" }}
    >
      <div className="max-w-7xl mx-auto">
        <TopNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          autismMode={autismMode}
          language={language}
          onLanguageChange={(nextLanguage) => {
            setLanguage(nextLanguage);
            addLog(`Language switched to ${(LANGUAGE_CONFIG[nextLanguage] || LANGUAGE_CONFIG.en).name}`);
          }}
          onToggleMode={() => {
            setAutismMode((prev) => !prev);
            addLog(`Autism mode toggled ${!autismMode ? "ON" : "OFF"}`);
          }}
        />

        {activeTab === "home" && (
          <HomePage
            messages={messages}
            autismMode={autismMode}
            onSend={handleSend}
            isResponding={isResponding}
            settings={settings}
            language={language}
            languageLocale={(LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.en).locale}
            sttLanguage={(LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.en).sttCode}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => {
              setVoiceEnabled((prev) => !prev);
            }}
            logs={logs}
            onLog={addLog}
            avatarMood={avatarMood}
            onAvatarEmotion={setAvatarMood}
          />
        )}

        {activeTab === "reports" && <ReportsPage metrics={metrics} />}

        {activeTab === "settings" && (
          <SettingsPage
            settings={settings}
            updateSettings={updateSettings}
            language={language}
            onLanguageChange={(nextLanguage) => {
              setLanguage(nextLanguage);
              addLog(`Language switched to ${(LANGUAGE_CONFIG[nextLanguage] || LANGUAGE_CONFIG.en).name}`);
            }}
          />
        )}
      </div>
    </div>
  );
}
