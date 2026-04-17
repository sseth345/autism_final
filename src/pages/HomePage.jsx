import React from "react";
import ChatInterface from "../components/ChatInterface";
import AvatarSection from "../components/AvatarSection";
import PipelineLogs from "../components/PipelineLogs";

export default function HomePage({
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
  logs,
  onLog,
  avatarMood,
  onAvatarEmotion,
}) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <div className="xl:col-span-2">
        <ChatInterface
          messages={messages}
          autismMode={autismMode}
          onSend={onSend}
          isResponding={isResponding}
          settings={settings}
          language={language}
          languageLocale={languageLocale}
          sttLanguage={sttLanguage}
          voiceEnabled={voiceEnabled}
          onToggleVoice={onToggleVoice}
          onLog={onLog}
          onAvatarEmotion={onAvatarEmotion}
        />
      </div>
      <AvatarSection avatarMood={avatarMood} onLog={onLog} />
      <div className="xl:col-span-3">
        <PipelineLogs logs={logs} />
      </div>
    </div>
  );
}
