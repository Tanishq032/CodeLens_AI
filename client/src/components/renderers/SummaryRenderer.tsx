import React from 'react';
import { useTheme } from '../../context/ThemeContext';

interface SummaryData {
  purpose: string;
  keyComponents?: string[];
  patterns?: string[];
  audienceSummary?: string;
  error?: string;
  stack?: string;
}

export const SummaryRenderer: React.FC<{ data: string }> = ({ data }) => {
  const { theme } = useTheme();
  let parsed: SummaryData;

  try {
    parsed = JSON.parse(data);
  } catch (e) {
    return <div className="text-red-500">Failed to parse summary data.</div>;
  }

  if (parsed.error) {
    return (
      <div className={`p-4 rounded-lg border ${theme === 'dark' ? 'bg-red-900/20 border-red-800' : 'bg-red-50 border-red-200'}`}>
        <h3 className="text-red-500 font-bold mb-2">Analysis Failed</h3>
        <p className="text-red-400 text-sm mb-4">{parsed.error}</p>
        {parsed.stack && (
          <pre className="text-xs text-red-300 bg-black/20 p-2 rounded overflow-x-auto">
            {parsed.stack}
          </pre>
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
      <section>
        <h2 className="text-xl font-semibold mb-2 text-indigo-500">Purpose</h2>
        <p className="leading-relaxed">{parsed.purpose}</p>
      </section>

      {parsed.keyComponents && parsed.keyComponents.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-2 text-indigo-500">Key Components</h2>
          <ul className="list-disc pl-5 space-y-1">
            {parsed.keyComponents.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      {parsed.patterns && parsed.patterns.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-2 text-indigo-500">Patterns & Practices</h2>
          <ul className="list-disc pl-5 space-y-1">
            {parsed.patterns.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>
      )}

      {parsed.audienceSummary && (
        <section>
          <h2 className="text-xl font-semibold mb-2 text-indigo-500">Summary</h2>
          <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
            <p className="italic">{parsed.audienceSummary}</p>
          </div>
        </section>
      )}
    </div>
  );
};
