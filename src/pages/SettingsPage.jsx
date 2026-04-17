import React from "react";

function SliderControl({ label, value, onChange, min = 0, max = 100, description }) {
  return (
    <article className="panel p-4 md:p-5">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold text-slate-700">{label}</h3>
        <span className="text-sm text-slate-500">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-calm"
      />
      <p className="text-sm text-slate-500 mt-2">{description}</p>
    </article>
  );
}

const languageOptions = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
];

export default function SettingsPage({ settings, updateSettings, language, onLanguageChange }) {
  return (
    <div className="space-y-5">
      <section className="panel p-4 md:p-5">
        <h2 className="text-2xl font-bold text-slate-700">Sensory Controls</h2>
        <p className="text-slate-600 mt-1">Tune speed, brightness, and volume for personal comfort.</p>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <SliderControl
          label="Speech Speed"
          value={settings.speed}
          onChange={(value) => updateSettings("speed", value)}
          min={60}
          max={130}
          description="Controls text-to-speech pace and assistant rhythm."
        />
        <SliderControl
          label="Brightness"
          value={settings.brightness}
          onChange={(value) => updateSettings("brightness", value)}
          min={50}
          max={120}
          description="Reduces harsh visual intensity for calmer viewing."
        />
        <SliderControl
          label="Voice Volume"
          value={settings.volume}
          onChange={(value) => updateSettings("volume", value)}
          min={0}
          max={100}
          description="Adjusts spoken assistant output volume."
        />
      </div>

      <section className="panel p-4 md:p-5">
        <h3 className="text-lg font-semibold text-slate-700">Language Preferences</h3>
        <p className="text-sm text-slate-500 mt-1 mb-3">
          Choose the assistant conversation and speech language.
        </p>
        <select
          value={language}
          onChange={(event) => onLanguageChange(event.target.value)}
          className="focus-ring w-full md:w-[260px] bg-white border-2 border-slate-200 rounded-xl px-3 py-2 text-slate-700"
          aria-label="Assistant language"
        >
          {languageOptions.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </select>
      </section>
    </div>
  );
}
