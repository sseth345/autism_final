import React from "react";

const tabs = [
  { id: "home", label: "Home" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const languages = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
];

export default function TopNav({
  activeTab,
  onTabChange,
  autismMode,
  onToggleMode,
  language,
  onLanguageChange,
}) {
  return (
    <header className="panel p-4 md:p-6 mb-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-700">Autism Support AI Avatar</h1>
          <p className="text-slate-600">v1 prototype for supportive communication</p>
        </div>

        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold text-slate-600">
            Language
            <select
              value={language}
              onChange={(event) => onLanguageChange(event.target.value)}
              className="focus-ring mt-1 w-full bg-white border-2 border-slate-200 rounded-xl px-3 py-2 text-slate-700"
              aria-label="Language selector"
            >
              {languages.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleMode}
            aria-pressed={autismMode}
            className={`focus-ring big-btn min-w-[220px] border-2 ${
              autismMode
                ? "bg-baseGreen border-emerald-300 text-emerald-800"
                : "bg-baseBlue border-blue-300 text-blue-800"
            }`}
          >
            Autism Mode {autismMode ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      <nav className="mt-5 flex gap-3 flex-wrap" aria-label="Main navigation">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`focus-ring big-btn border-2 ${
              activeTab === tab.id
                ? "bg-accent text-white border-blue-300"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
