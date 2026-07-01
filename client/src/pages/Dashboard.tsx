import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Layout, Code, Activity, GitBranch } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useQuery, useLazyQuery } from '@apollo/client/react';
import { GET_RECENT_ANALYSES, GET_ANALYSIS, GET_FILE_CONTENT } from '../graphql/queries';
import { FileTree, buildNestedTree } from '../components/FileTree';
import { SummaryRenderer } from '../components/renderers/SummaryRenderer';
import { MermaidRenderer } from '../components/renderers/MermaidRenderer';
import { FlowRenderer } from '../components/renderers/FlowRenderer';
import { CodeViewer } from '../components/CodeViewer';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [activeTechnique, setActiveTechnique] = useState<string>('natural-language-summary');

  const { data, loading, error, stopPolling } = useQuery(GET_RECENT_ANALYSES, {
    variables: { limit: 1 },
    fetchPolicy: 'cache-and-network',
    pollInterval: 2000,
  });

  const latestAnalysis = (data as any)?.recentAnalyses?.[0];
  
  // Stop polling once it's finished
  if (latestAnalysis && (latestAnalysis.status === 'COMPLETED' || latestAnalysis.status === 'FAILED')) {
    stopPolling();
  }

  // Fetch full analysis data (including results and fileTree)
  const { data: fullAnalysisData } = useQuery(GET_ANALYSIS, {
    variables: { id: latestAnalysis?.id },
    skip: !latestAnalysis?.id || (latestAnalysis.status !== 'COMPLETED' && latestAnalysis.status !== 'FAILED'),
    fetchPolicy: 'cache-and-network',
  });

  const activeAnalysis = fullAnalysisData?.analysis || latestAnalysis;
  
  const [getFileContent, { data: fileData }] = useLazyQuery(GET_FILE_CONTENT);

  const repository = activeAnalysis?.repository;

  React.useEffect(() => {
    if (activeFile && repository?.id) {
      getFileContent({
        variables: {
          repositoryId: repository.id,
          path: activeFile
        }
      });
    }
  }, [activeFile, repository?.id, getFileContent]);
  const repoName = repository ? repository.fullName : "No Repository Selected";
  
  const rawFileTree = repository?.fileTree ? (typeof repository.fileTree === 'string' ? JSON.parse(repository.fileTree) : repository.fileTree) : [];
  const nestedFileTree = rawFileTree.length > 0 ? buildNestedTree(rawFileTree) : [];

  const results = activeAnalysis?.results || [];
  const activeResult = results.find((r: any) => r.techniqueId === activeTechnique) || results[0];

  const renderExplanation = () => {
    if (!activeResult) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-slate-400">
          <Activity className="w-12 h-12 mb-4 opacity-50" />
          <p>No explanation generated yet.</p>
        </div>
      );
    }
    
    const content = typeof activeResult.content === 'string' ? activeResult.content : JSON.stringify(activeResult.content);

    switch (activeResult.renderType) {
      case 'TEXT':
        return <SummaryRenderer data={content} />;
      case 'DIAGRAM':
        return <MermaidRenderer chart={content} />;
      case 'INTERACTIVE':
        return <FlowRenderer data={content} />;
      case 'annotated-code':
        return (
          <div className="flex flex-col space-y-4">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg">
              <h3 className="text-indigo-900 dark:text-indigo-300 font-semibold mb-1">Annotated Code View</h3>
              <p className="text-sm text-indigo-700 dark:text-indigo-400">
                Detailed explanations have been injected directly into the code editor on the right. 
                Look for highlighted lines and hover over them to see the AI's insights.
              </p>
            </div>
            <div className="space-y-2">
              {activeResult.content.annotations?.map((ann: any, i: number) => (
                <div key={i} className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-sm">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono text-slate-500">Lines {ann.startLine} - {ann.endLine}</span>
                  </div>
                  <p className="text-sm">{ann.text}</p>
                </div>
              ))}
            </div>
          </div>
        );
      default:
        return <pre className="text-sm overflow-auto p-4">{content}</pre>;
    }
  };

  if (!latestAnalysis && loading) {
    return (
      <div 
        className={`h-screen w-full flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-[#0F172A] text-slate-300' : 'bg-slate-50 text-slate-800'}`}
        style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
      >
        <Activity className="w-12 h-12 mb-4 animate-bounce text-indigo-500" />
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  const isProcessing = latestAnalysis?.status === 'PENDING' || latestAnalysis?.status === 'PROCESSING';

  if (isProcessing) {
    return (
      <div 
        className={`h-screen w-full flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-[#0F172A] text-slate-300' : 'bg-slate-50 text-slate-800'}`}
        style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
      >
        <Activity className="w-12 h-12 mb-4 animate-spin text-indigo-500" />
        <h2 className="text-xl font-bold mb-2">Analyzing Repository</h2>
        <p className="text-slate-500">Parsing code and generating AI explanations. This might take a few moments...</p>
        <div className="mt-4 w-64 h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-indigo-500 rounded-full animate-pulse w-2/3"></div>
        </div>
      </div>
    );
  }

  if (latestAnalysis?.status === 'FAILED') {
    return (
      <div 
        className={`h-screen w-full flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-[#0F172A] text-slate-300' : 'bg-slate-50 text-slate-800'}`}
        style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
      >
        <div className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-4 rounded-full mb-4">
          <Activity className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold mb-2">Analysis Failed</h2>
        <p className="text-slate-500 max-w-md text-center mb-6">
          {latestAnalysis.error || "An unexpected error occurred while analyzing the repository. Please try again."}
        </p>
        <a 
          href="/"
          className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
        >
          Return to Home & Try Again
        </a>
      </div>
    );
  }

  return (
    <div 
      className={`h-screen w-full flex flex-col overflow-hidden ${theme === 'dark' ? 'bg-[#0F172A] text-slate-300' : 'bg-slate-50 text-slate-800'}`}
      style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      
      {/* Top Navigation Bar */}
      <header 
        className={`h-14 flex items-center justify-between px-4 border-b ${theme === 'dark' ? 'border-slate-800 bg-[#1E293B]' : 'border-slate-200 bg-white'}`}
        style={{ width: '100%', minHeight: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', boxSizing: 'border-box' }}
      >
        <div className="flex items-center space-x-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="bg-indigo-600 p-1.5 rounded-md">
            <Layout className="w-5 h-5 text-white" />
          </div>
          <span className={`font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            CodeLens AI
          </span>
          <span className="mx-2 text-slate-500">/</span>
          <div className="flex items-center space-x-2 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            <GitBranch className="w-4 h-4" />
            <span className="text-sm font-medium">{repoName}</span>
          </div>
        </div>

        <div className="flex items-center space-x-4" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button onClick={toggleTheme} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <div className="flex items-center space-x-2 border-l border-slate-300 dark:border-slate-700 pl-4" style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '16px' }}>
            {user?.avatarUrl && <img src={user.avatarUrl} alt="Avatar" className="w-8 h-8 rounded-full" />}
            <span className="text-sm font-medium">{user?.name || user?.email}</span>
            <button onClick={logout} className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace (Split View) */}
      <div className="flex-1 flex overflow-hidden" style={{ flex: 1, display: 'flex', flexDirection: 'row', overflow: 'hidden', height: '100%' }}>
        
        {/* Left Sidebar: Repository Explorer */}
        <aside 
          className={`w-64 flex-shrink-0 flex flex-col border-r ${theme === 'dark' ? 'border-slate-800 bg-[#1E293B]' : 'border-slate-200 bg-white'}`}
          style={{ width: '256px', minWidth: '256px', flexShrink: 0, display: 'flex', flexDirection: 'column', height: '100%' }}
        >
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm uppercase tracking-wider text-slate-500">
            Explorer
          </div>
          <div className="flex-1 overflow-y-auto p-2" style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {loading ? (
              <div className="text-sm text-slate-500 italic p-4">Loading repository...</div>
            ) : error ? (
              <div className="text-sm text-red-500 p-4">Failed to load repository.</div>
            ) : nestedFileTree.length > 0 ? (
              <FileTree 
                data={nestedFileTree} 
                onSelectFile={setActiveFile} 
                activePath={activeFile} 
              />
            ) : (
              <div className="text-sm text-slate-500 italic p-4">No file tree available.</div>
            )}
          </div>
        </aside>

        {/* Center Panel: Explanation View */}
        <main 
          className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-[#0F172A]"
          style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100%' }}
        >
          {/* Technique Selector Tabs */}
          <div 
            className={`flex border-b overflow-x-auto ${theme === 'dark' ? 'border-slate-800 bg-[#1E293B]' : 'border-slate-200 bg-white'}`}
            style={{ display: 'flex', flexDirection: 'row', overflowX: 'auto', width: '100%' }}
          >
            {[
              { id: 'natural-language-summary', label: 'Summary' },
              { id: 'architecture-diagram', label: 'Architecture' },
              { id: 'call-graph', label: 'Call Graph' },
              { id: 'data-flow', label: 'Data Flow' },
              { id: 'annotated-code', label: 'Annotations' }
            ].map(tech => (
              <button 
                key={tech.id}
                onClick={() => setActiveTechnique(tech.id)}
                className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors
                  ${activeTechnique === tech.id 
                    ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400' 
                    : 'border-transparent text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400'
                  }`}
              >
                {tech.label}
              </button>
            ))}
          </div>
          
          <div className="flex-1 p-6 overflow-y-auto" style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
            {renderExplanation()}
          </div>
        </main>

        {/* Right Panel: Code Viewer */}
        <aside 
          className={`w-[40%] flex-shrink-0 flex flex-col border-l ${theme === 'dark' ? 'border-slate-800 bg-[#1E293B]' : 'border-slate-200 bg-white'}`}
          style={{ width: '40%', flexShrink: 0, display: 'flex', flexDirection: 'column', height: '100%' }}
        >
          <div className="p-3 flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800" style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Code className="w-4 h-4 text-slate-500" />
            <span className="font-semibold text-sm truncate">{activeFile || 'No file selected'}</span>
          </div>
          <div className="flex-1 overflow-hidden relative" style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
             <CodeViewer 
               content={(fileData as any)?.fileContent || ''}
               language="typescript"
               filePath={activeFile || ''}
               annotations={activeResult?.techniqueId === 'annotated-code' ? activeResult.content.annotations.map((a: any) => ({ line: a.startLine, text: a.text })) : []}
             />
          </div>
        </aside>

      </div>
    </div>
  );
}
