# Autism Support AI Avatar System (v1 Prototype)

A frontend-first assistive communication prototype built with React, Tailwind, Groq APIs, browser speech APIs, and live conversation analytics.

This project is designed for calm and structured interactions for autistic users while still supporting normal conversational mode.

## 1) Problem Statement
Many chatbot interfaces are visually crowded, fast-paced, and emotionally ambiguous. This project explores a sensory-friendly assistant where:
- language can be simplified,
- response pacing can be adapted,
- emotion is made explicit,
- avatar and voice cues are synchronized,
- reports are generated from real session behavior.

## 2) Project Objectives
- Build an autism-friendly AI chat prototype with multilingual support.
- Integrate Groq LLM responses with speech input/output.
- Simulate practical ML layers for personalization and accessibility.
- Provide an explainable dashboard using live interaction metrics.

## 3) Current Feature Set

### Core Chat
- Groq Chat Completions API integration.
- Normal mode and Autism mode.
- Emotion tags in assistant output (for UI and avatar logic).
- Robust error fallback messaging.

### Multilingual
- Language options: English (`en`), Hindi (`hi`), Tamil (`ta`).
- Language drives:
  - system prompt instruction,
  - STT language code,
  - TTS locale and voice selection.

### Speech
- STT input:
  - Web Speech API when available.
  - Audio recording + Groq Whisper transcription fallback when Web Speech API is unavailable.
- TTS output:
  - Emotion-aware voice profile (rate, pitch, volume shaping).
  - `Voice ON/OFF` and `Stop Voice` controls.
  - Bracket emotion tags (e.g. `[calm]`) are not spoken.

### Avatar
- Avatar types:
  - Support Bot
  - Cat
  - Dog
  - Inanimate Object
- Image upload and webcam capture.
- Emotion reaction shown and synchronized during speech.
- Fallback avatar generation if remote assets fail.

### Reports (Live, Conversation-Driven)
- Response time, conversation length, sentiment, engagement.
- Mode comparison graphs (Normal vs Autism mode).
- Radar visualization for communication dimensions.
- Dynamic insights derived from actual conversation data.

### Architecture Logs
- Timeline panel for simulated pipeline events:
  - Input
  - STT
  - LLM
  - TTS
  - Avatar updates

## 4) Added ML Implementations (as requested)

### ML-1: Adaptive Response Pacing
Implemented in app state as an adaptive profile:
- Predicts next delay from:
  - current mode,
  - message length/complexity,
  - stress signal from emotion classification,
  - learned preferred delay.
- Updates preferred delay over time (online adaptation).

### ML-2: Response Simplification (Autism Mode)
- Post-processes model output into shorter/literal sentence chunks.
- Keeps emotional context while reducing complexity.
- Limits sentence length and structure for easier comprehension.

### ML-3: User Emotion Classifier (Text)
- Lexicon-based classifier over user message text.
- Produces:
  - predicted emotion,
  - confidence estimate,
  - stress score.
- Feeds adaptive pacing and prompt context.

## 5) Tech Stack
- React 18 + Vite
- Tailwind CSS
- Recharts
- Groq API (chat + transcription)
- Browser APIs:
  - SpeechSynthesis
  - SpeechRecognition (when available)
  - MediaRecorder
  - getUserMedia

## 6) Project Structure

```text
.
|-- index.html
|-- package.json
|-- README.md
|-- src/
|   |-- App.jsx
|   |-- main.jsx
|   |-- index.css
|   |-- components/
|   |   |-- AvatarSection.jsx
|   |   |-- ChatInterface.jsx
|   |   |-- PipelineLogs.jsx
|   |   |-- TopNav.jsx
|   |-- pages/
|   |   |-- HomePage.jsx
|   |   |-- ReportsPage.jsx
|   |   |-- SettingsPage.jsx
|   |-- utils/
|       |-- mockAI.js
```

## 7) Environment Variables
Create `.env` in project root:

```env
VITE_GROQ_API_KEY=your_groq_api_key
VITE_GROQ_MODEL=llama-3.1-8b-instant
VITE_GROQ_STT_MODEL=whisper-large-v3
```

Important:
- Do not add quotes around values.
- Restart dev server after any `.env` change.
- Do not commit secrets.

## 8) Run Instructions

Install:
```bash
npm install
```

Development:
```bash
npm run dev
```
Open: `http://localhost:5173`

Production build:
```bash
npm run build
npm run preview
```

## 9) Functional Flow

1. User enters text or speaks via mic.
2. STT resolves text (browser STT or Groq Whisper fallback).
3. Emotion classifier predicts user emotion and stress.
4. Adaptive pacing computes delay target.
5. Groq LLM generates response with mode/language constraints.
6. Autism mode simplifier optionally rewrites response.
7. UI updates chat + metrics + logs.
8. TTS speaks response with emotion-tonality profile.
9. Avatar reacts during speech.

## 10) Accessibility and UX Decisions
- Soft pastel palette and high-contrast text.
- Large controls, low visual clutter.
- Explicit mode switching and language visibility.
- Voice controls include immediate stop behavior.
- Sensory settings for speed, brightness, and volume.

## 11) API Integrations

### Chat Completions
- Endpoint: `POST https://api.groq.com/openai/v1/chat/completions`
- Uses OpenAI-compatible payload.
- Model fallback behavior for decommissioned models.

### Audio Transcription
- Endpoint: `POST https://api.groq.com/openai/v1/audio/transcriptions`
- Uses `multipart/form-data` with recorded audio blob.

## 12) Reliability and Fallbacks
- Missing key detection and explicit setup logs.
- Model decommission fallback.
- STT fallback path when browser speech recognition is unsupported.
- Avatar image fallback if external services fail.
- TTS fallback voice selection; warns when high-quality locale voice is missing.

## 13) Known Limitations
- API key is currently client-side (not production-safe).
- Voice quality depends on browser + OS installed voices.
- Lexicon emotion classifier is simple and heuristic-based.
- Metrics are session-local and not persisted.

## 14) Security and Privacy Notes
- Move Groq calls to a backend proxy for production.
- Avoid storing raw sensitive conversations without consent.
- Add consent UI before recording microphone input.
- Consider encryption and retention controls for logs/history.

## 15) Testing Checklist

### Chat
- Send text in Normal mode and Autism mode.
- Toggle language and confirm response language changes.

### STT
- Test browser speech recognition path.
- Test MediaRecorder + Groq Whisper fallback path.

### TTS
- Toggle Voice ON/OFF.
- Press Stop Voice during playback and confirm immediate stop.
- Verify tags like `[calm]` are not spoken.

### Avatar
- Switch avatar types and generate each type.
- Upload image and webcam capture.
- Confirm fallback rendering on failed source.

### Reports
- Generate enough conversation turns in both modes.
- Check comparison charts update from live data.

## 16) Demo Script (for presentation)
1. Open Home and explain Autism Mode purpose.
2. Switch language to Hindi or Tamil.
3. Send a message and show Groq response.
4. Use Mic input and show STT pipeline log.
5. Play voice response, then press Stop Voice.
6. Switch avatar type (cat/dog/object) and regenerate.
7. Open Reports and explain live metrics + graphs.
8. Open Settings and show sensory controls.

## 17) Potential Teacher/Viva Questions with Answer Pointers

### A. Project Understanding
1. What real-world problem does this solve?
2. Why do we need Autism Mode separately?
3. What is unique about your UI/UX decisions?
4. Why did you include emotion tags in responses?

### B. Architecture and Design
5. Explain the end-to-end pipeline from input to avatar output.
6. Why keep this prototype frontend-first?
7. How is state managed across pages/components?
8. Why use Recharts instead of custom chart rendering?

### C. API and Integration
9. Why did you choose Groq API?
10. What is meant by OpenAI-compatible API format?
11. How do you handle model deprecation or API errors?
12. What are the security risks of storing API keys in `.env` on frontend projects?

### D. Speech and Voice
13. Why does `Mic N/A` happen in some browsers?
14. How does your STT fallback work when Web Speech API is missing?
15. How do you prevent emotion tags from being spoken?
16. How is Stop Voice implemented to stop immediately?

### E. Multilingual
17. How is language propagated through chat, STT, and TTS?
18. Why might Hindi/Tamil voice sound different across devices?
19. How would you improve multilingual quality further?

### F. ML Concepts in This Prototype
20. Explain your emotion classifier design and limitations.
21. How does adaptive pacing learn user preference over time?
22. How does response simplification improve accessibility?
23. Are these models trained ML or heuristic ML simulation? Why is that acceptable for v1?

### G. Analytics and Evaluation
24. Which metrics are computed and how?
25. How do you compare Normal vs Autism mode fairly?
26. What does engagement score represent in your logic?
27. How would you validate clinical usefulness scientifically?

### H. Reliability, Ethics, and Safety
28. What happens if Groq is down?
29. What safeguards exist for distressed users?
30. How do you address privacy for voice and chat data?
31. What accessibility standards would you target next (WCAG, ARIA improvements)?

### I. Extension Questions
32. How would you convert this into production architecture?
33. How would you persist sessions and user profiles?
34. How would you add therapist/caregiver dashboards?
35. What additional ML models would you prioritize and why?

## 18) Strong One-Line Answers (Quick Revision)
- "Autism Mode ensures literal, slower, emotionally explicit communication to reduce ambiguity and cognitive load."
- "The system is resilient through layered fallbacks: model fallback, STT fallback, avatar fallback, and voice stop controls."
- "Current ML is hybrid simulation: practical heuristics now, swappable with trained models later."
- "Voice quality in Hindi/Tamil depends on local OS/browser voices; app logic already selects locale voices when available."
- "Reports are not static; they are generated from live conversation events and per-message metrics."

## 19) Future Work Roadmap
- Backend API proxy for secure key handling.
- Persistent storage for conversations and analytics.
- Better multilingual NLU and translation guardrails.
- Advanced emotion modeling (text + prosody).
- Personalized user profile and long-term adaptive pacing.
- Clinical validation with supervised user studies.

## 20) License / Academic Use
This project is currently a prototype intended for educational demonstration and iterative research-style development.

## 21) Custom LLM Training Add-on
If you want a genuinely trained adapter (instead of only prompt-mode behavior), use:

- [training/README.md](c:/Users/seths/Downloads/autissmm/training/README.md)
- [training/autism_lora_colab.ipynb](c:/Users/seths/Downloads/autissmm/training/autism_lora_colab.ipynb)

This pipeline prepares an autism-related dataset, fine-tunes a LoRA adapter, and runs inference with the trained model.

