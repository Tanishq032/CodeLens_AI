import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { useTheme } from '../../context/ThemeContext';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

export const MermaidRenderer: React.FC<{ chart: string }> = ({ chart }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const { theme } = useTheme();

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : 'default',
      securityLevel: 'loose',
    });

    const renderChart = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        
        // Parse the JSON. The backend might send { "diagram": "graph TD..." }
        let rawChart = chart;
        try {
          const parsed = JSON.parse(chart);
          rawChart = parsed.diagram || parsed.mermaid || rawChart;
        } catch(e) {} // If it's just raw string

        // Remove markdown wrappers if any
        rawChart = rawChart.replace(/```mermaid\n?/g, '').replace(/```\n?/g, '').trim();

        const { svg } = await mermaid.render(id, rawChart);
        setSvgContent(svg);
      } catch (error) {
        console.error('Mermaid rendering failed', error);
        setSvgContent(`<div class="text-red-500">Failed to render architecture diagram. Invalid syntax.</div>`);
      }
    };

    if (chart) {
      renderChart();
    }
  }, [chart, theme]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-white dark:bg-[#1E293B] rounded-lg border border-slate-200 dark:border-slate-800 p-4">
      <div className="absolute top-4 right-4 flex space-x-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-md border border-slate-200 dark:border-slate-700">
        <button className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-500 dark:text-slate-400">
          <ZoomIn className="w-4 h-4" />
        </button>
        <button className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-500 dark:text-slate-400">
          <ZoomOut className="w-4 h-4" />
        </button>
        <button className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-500 dark:text-slate-400">
          <Maximize className="w-4 h-4" />
        </button>
      </div>
      <div 
        ref={containerRef}
        className="w-full h-full overflow-auto flex items-center justify-center [&>svg]:max-w-full [&>svg]:h-auto"
        dangerouslySetInnerHTML={{ __html: svgContent }}
      />
    </div>
  );
};
