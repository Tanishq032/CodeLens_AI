import React from 'react';
import Editor, { useMonaco } from '@monaco-editor/react';
import { useTheme } from '../context/ThemeContext';
import { Loader2 } from 'lucide-react';

interface CodeViewerProps {
  content: string;
  language: string;
  filePath: string;
  annotations?: { line: number; text: string }[];
}

export const CodeViewer: React.FC<CodeViewerProps> = ({ content, language, filePath, annotations }) => {
  const { theme } = useTheme();
  const monaco = useMonaco();

  // Optionally inject annotations using Monaco's deltaDecorations API
  React.useEffect(() => {
    if (monaco && annotations && annotations.length > 0) {
      // Find the editor instance - this is a simplified approach. 
      // For a robust implementation, we'd need a ref to the editor instance via onMount.
    }
  }, [monaco, annotations]);

  const handleEditorDidMount = (editor: any, monacoInstance: any) => {
    if (annotations && annotations.length > 0) {
      const decorations = annotations.map(ann => ({
        range: new monacoInstance.Range(ann.line, 1, ann.line, 1),
        options: {
          isWholeLine: true,
          className: 'bg-indigo-500/20 border-l-4 border-indigo-500',
          glyphMarginClassName: 'fas fa-info-circle text-indigo-500',
          hoverMessage: { value: ann.text }
        }
      }));
      editor.deltaDecorations([], decorations);
    }
  };

  if (!content) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full text-slate-500 bg-slate-50 dark:bg-[#0F172A]">
        <CodeIcon className="w-12 h-12 mb-4 opacity-20" />
        <p>No file selected</p>
      </div>
    );
  }

  // Determine monaco language from file extension if not provided explicitly
  let editorLanguage = language || 'typescript';
  if (filePath) {
    const ext = filePath.split('.').pop()?.toLowerCase();
    const langMap: Record<string, string> = {
      'ts': 'typescript', 'tsx': 'typescript',
      'js': 'javascript', 'jsx': 'javascript',
      'json': 'json', 'md': 'markdown',
      'py': 'python', 'go': 'go', 'java': 'java',
      'html': 'html', 'css': 'css'
    };
    if (ext && langMap[ext]) editorLanguage = langMap[ext];
  }

  return (
    <div className="w-full h-full flex-1 relative bg-white dark:bg-[#1E293B]">
      <Editor
        height="100%"
        language={editorLanguage}
        theme={theme === 'dark' ? 'vs-dark' : 'light'}
        value={content}
        path={filePath}
        onMount={handleEditorDidMount}
        loading={
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mb-2" />
            <span className="text-sm">Loading Editor...</span>
          </div>
        }
        options={{
          readOnly: true,
          minimap: { enabled: true },
          scrollBeyondLastLine: false,
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          padding: { top: 16, bottom: 16 },
          glyphMargin: !!(annotations && annotations.length > 0),
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          formatOnPaste: true,
        }}
      />
    </div>
  );
};

const CodeIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="16 18 22 12 16 6"></polyline>
    <polyline points="8 6 2 12 8 18"></polyline>
  </svg>
);
