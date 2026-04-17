export function buildMockResponse(userText, autismMode) {
  const clean = (userText || "").trim();
  const emotion = inferEmotion(clean);

  if (!clean) {
    return {
      text: autismMode
        ? "[calm] I am here. You can type a short message when you are ready."
        : "[calm] I am here whenever you are ready to chat.",
      emotion,
      clarityScore: 88,
      sentiment: 0.2,
    };
  }

  if (autismMode) {
    return {
      text: `[${emotion}] Thank you for sharing. I understand: \"${clean}\". We can do one small step now.`,
      emotion,
      clarityScore: 96,
      sentiment: sentimentScore(clean),
    };
  }

  return {
    text: `[${emotion}] I hear you saying \"${clean}\". Let us explore a helpful next action together.`,
    emotion,
    clarityScore: 82,
    sentiment: sentimentScore(clean),
  };
}

export function inferEmotion(text) {
  const value = text.toLowerCase();
  if (/(happy|great|good|yay|love|excited)/.test(value)) return "happy";
  if (/(sad|down|upset|bad|angry|frustrated)/.test(value)) return "calm";
  if (/(help|confused|stuck|hard|anxious|scared)/.test(value)) return "supportive";
  return "calm";
}

function sentimentScore(text) {
  const value = text.toLowerCase();
  const positive = ["good", "great", "happy", "safe", "love", "nice"];
  const negative = ["bad", "angry", "sad", "hard", "upset", "stress"];

  let score = 0;
  positive.forEach((word) => {
    if (value.includes(word)) score += 0.15;
  });
  negative.forEach((word) => {
    if (value.includes(word)) score -= 0.15;
  });

  return Math.max(-1, Math.min(1, score));
}
