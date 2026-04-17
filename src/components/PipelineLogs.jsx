import React from "react";

export default function PipelineLogs({ logs }) {
  return (
    <section className="panel p-4 md:p-5 h-full" aria-label="System pipeline logs">
      <h3 className="text-xl font-bold text-slate-700 mb-3">Architecture Simulation</h3>
      <p className="text-sm text-slate-500 mb-4">Pipeline: User input → STT → LLM → TTS → Avatar</p>
      <div className="bg-white rounded-2xl p-3 h-[260px] overflow-y-auto border border-slate-100">
        {logs.length === 0 ? (
          <p className="text-slate-500">Logs will appear when conversation starts.</p>
        ) : (
          <ul className="space-y-2">
            {logs.slice().reverse().map((entry) => (
              <li key={entry.id} className="text-sm text-slate-700 bg-baseBlue/30 rounded-xl p-2">
                <span className="font-semibold">{entry.time}</span> - {entry.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
