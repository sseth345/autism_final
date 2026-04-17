import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";

function MetricCard({ title, value, hint }) {
  return (
    <article className="panel p-4">
      <p className="text-slate-600 text-sm">{title}</p>
      <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{hint}</p>
    </article>
  );
}

export default function ReportsPage({ metrics }) {
  const comparisonData = metrics.comparisonData || [];
  const trendData = metrics.trendData || [];
  const radarData = metrics.radarData || [];
  const insights = metrics.insights || [];

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Response Time" value={`${metrics.avgResponseTime} ms`} hint="assistant latency" />
        <MetricCard title="Conversation Length" value={`${metrics.conversationLength} messages`} hint="session depth" />
        <MetricCard title="Sentiment Score" value={metrics.sentimentScore.toFixed(2)} hint="-1 to +1 range" />
        <MetricCard title="Engagement Score" value={`${metrics.engagementScore}%`} hint="interaction consistency" />
      </section>

      <section className="panel p-4 md:p-5">
        <h3 className="text-xl font-bold text-slate-700 mb-3">Mode Comparison Graph</h3>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="normal" fill="#7ab8ff" radius={[8, 8, 0, 0]} />
              <Bar dataKey="autism" fill="#76b8ab" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <article className="panel p-4 md:p-5">
          <h3 className="text-xl font-bold text-slate-700 mb-3">Response Time Trend</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData.length ? trendData : [{ turn: 1, responseMs: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="turn" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="responseMs" stroke="#4c8dd8" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel p-4 md:p-5">
          <h3 className="text-xl font-bold text-slate-700 mb-3">Communication Radar</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" />
                <PolarRadiusAxis />
                <Radar name="Normal" dataKey="normal" stroke="#7ab8ff" fill="#7ab8ff" fillOpacity={0.4} />
                <Radar name="Autism" dataKey="autism" stroke="#76b8ab" fill="#76b8ab" fillOpacity={0.4} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="panel p-4 md:p-5">
        <h3 className="text-xl font-bold text-slate-700 mb-2">Conversation-Driven Insights</h3>
        <ul className="space-y-2 text-slate-700">
          {insights.map((insight) => (
            <li key={insight}>{insight}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
