import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  GitBranch,
  Network,
  FileCode2,
  BarChart3,
  Code2,
  ArrowRight,
  Sparkles,
  Zap,
  Shield,
  Globe,
  Moon,
  Sun,
  ChevronRight,
  Play,
} from 'lucide-react';

// Custom GitHub icon (not available in latest lucide-react)
function Github({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
    </svg>
  );
}
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useMutation } from '@apollo/client/react';
import { useNavigate } from 'react-router-dom';
import { ANALYZE_REPOSITORY } from '../graphql/mutations';

const EXPLANATION_TECHNIQUES = [
  {
    icon: Brain,
    title: 'Natural Language Summary',
    description: 'AI-generated plain-English explanation of purpose, logic, and patterns for any code unit.',
    color: 'from-indigo-500 to-purple-500',
    tag: 'P0',
  },
  {
    icon: Network,
    title: 'Architecture Diagram',
    description: 'Auto-generated system architecture showing modules, services, and boundaries.',
    color: 'from-cyan-500 to-blue-500',
    tag: 'P0',
  },
  {
    icon: GitBranch,
    title: 'Call Graph Visualization',
    description: 'Interactive directed graph of function/method call relationships with drill-down.',
    color: 'from-emerald-500 to-teal-500',
    tag: 'P0',
  },
  {
    icon: BarChart3,
    title: 'Data Flow Diagram',
    description: 'Traces how data is created, transformed, and consumed across the codebase.',
    color: 'from-amber-500 to-orange-500',
    tag: 'P0',
  },
  {
    icon: FileCode2,
    title: 'Dependency Map',
    description: 'Visual map of all internal and external dependencies with vulnerability flags.',
    color: 'from-rose-500 to-pink-500',
    tag: 'P0',
  },
  {
    icon: Code2,
    title: 'Annotated Code View',
    description: 'Inline AI-generated annotations explaining each logical block within the code.',
    color: 'from-violet-500 to-indigo-500',
    tag: 'P0',
  },
];

const STATS = [
  { value: '<3s', label: 'Snippet Response' },
  { value: '6+', label: 'AI Techniques' },
  { value: '10GB', label: 'Max Repo Size' },
  { value: '99.9%', label: 'Uptime SLA' },
];

export default function Landing() {
  const [repoUrl, setRepoUrl] = useState('');
  const { theme, toggleTheme } = useTheme();
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [analyzeRepo, { loading: isAnalyzing }] = useMutation(ANALYZE_REPOSITORY, {
    onCompleted: () => {
      navigate('/dashboard');
    },
    onError: (err) => {
      console.error('Analysis failed:', err);
      // In a real app we'd show a toast here
    }
  });

  const handleAnalyze = () => {
    if (!isAuthenticated) {
      login();
      return;
    }
    
    if (repoUrl.trim()) {
      analyzeRepo({
        variables: {
          input: {
            githubUrl: repoUrl,
            depth: 'STANDARD',
            techniques: [
              'natural-language-summary',
              'architecture-diagram',
              'call-graph',
              'data-flow'
            ]
          }
        }
      });
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col items-center justify-start bg-[#0a0f1e]" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Background effects */}
      <div className="fixed inset-0 gradient-hero pointer-events-none" />
      <div className="fixed inset-0 grid-bg pointer-events-none" />

      {/* Floating orbs */}
      <div className="fixed top-20 left-10 w-48 h-48 md:w-72 md:h-72 bg-indigo-600/10 rounded-full blur-[80px] md:blur-[120px] animate-float pointer-events-none" />
      <div className="fixed bottom-20 right-10 w-64 h-64 md:w-96 md:h-96 bg-cyan-600/8 rounded-full blur-[100px] md:blur-[140px] animate-float pointer-events-none" style={{ animationDelay: '3s' }} />
      <div className="fixed top-1/2 left-1/2 w-48 h-48 md:w-64 md:h-64 bg-purple-600/5 rounded-full blur-[70px] md:blur-[100px] animate-float pointer-events-none" style={{ animationDelay: '1.5s' }} />

      {/* Navigation */}
      <nav 
        className="sticky top-0 z-50 flex items-center justify-between px-6 lg:px-12 py-4 glass border-b border-white/5"
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl gradient-brand flex items-center justify-center glow-brand">
            <Code2 size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            <span className="gradient-text">CodeLens</span>
            <span className="text-slate-400 font-light ml-1">AI</span>
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex items-center gap-3"
        >
          <button
            onClick={toggleTheme}
            className="btn-ghost rounded-lg p-2"
            aria-label="Toggle theme"
            id="theme-toggle"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <img
                src={user?.avatarUrl || ''}
                alt={user?.name || 'User'}
                className="w-8 h-8 rounded-full ring-2 ring-indigo-500/30"
              />
              <span className="text-sm text-slate-300 hidden sm:inline">{user?.name}</span>
            </div>
          ) : (
            <button onClick={login} className="btn-secondary flex items-center gap-2" id="github-login">
              <Github size={16} />
              <span className="hidden sm:inline">Sign in with GitHub</span>
              <span className="sm:hidden">Sign in</span>
            </button>
          )}
        </motion.div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center justify-start w-full" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <section 
          className="w-full px-6 flex flex-col items-center text-center"
          style={{ width: '100%', maxWidth: '1152px', paddingTop: '80px', paddingBottom: '80px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex justify-center mb-8"
          >
            <div className="badge-brand flex items-center gap-1.5 px-4 py-1.5 text-xs">
              <Sparkles size={12} />
              AI-Powered Codebase Intelligence
            </div>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="text-center text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.2] tracking-tight"
            style={{ marginBottom: '32px' }}
          >
            <span className="text-white">Understand any codebase</span>
            <br />
            <span className="gradient-text">in seconds, not days</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="text-center text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed"
            style={{ marginBottom: '48px' }}
          >
            Transform complex GitHub repositories into intuitive visual explanations.
            AI-powered diagrams, summaries, and annotations for every developer.
          </motion.p>

          {/* URL Input */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="w-full max-w-2xl mx-auto"
            style={{ marginBottom: '32px' }}
          >
            <div className="relative group">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-indigo-600/20 via-cyan-500/20 to-indigo-600/20 blur-lg opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-all duration-500" />
              <div className="relative flex gap-3 p-2 rounded-2xl glass border border-white/5 group-focus-within:border-indigo-500/30 transition-all">
                <div className="flex items-center pl-3 text-slate-500">
                  <Github size={20} />
                </div>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repository"
                  className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-slate-500 font-mono text-sm sm:text-base py-2 min-w-0"
                  id="repo-url-input"
                  onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                />
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="btn-primary flex items-center gap-2 px-6 py-3 rounded-xl whitespace-nowrap disabled:opacity-50 shrink-0"
                  id="analyze-btn"
                >
                  <Zap size={16} />
                  <span className="hidden sm:inline">
                    {isAnalyzing ? 'Analyzing...' : 'Analyze'}
                  </span>
                </button>
              </div>
            </div>

            <p className="text-center text-xs text-slate-500 mt-4">
              Paste any GitHub URL — repository, file, directory, or pull request
            </p>
          </motion.div>

          {/* Quick examples */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="flex flex-wrap justify-center gap-3"
            style={{ marginBottom: '48px' }}
          >
            {['expressjs/express', 'vercel/next.js', 'facebook/react'].map((repo) => (
              <button
                key={repo}
                onClick={() => setRepoUrl(`https://github.com/${repo}`)}
                className="text-xs text-slate-500 hover:text-indigo-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1"
              >
                <Play size={10} />
                {repo}
              </button>
            ))}
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.9 }}
            className="w-full flex flex-wrap justify-center gap-8"
            style={{ width: '100%', maxWidth: '896px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '32px' }}
          >
            {STATS.map((stat, i) => (
              <div
                key={stat.label}
                className="text-center animate-fade-in-up"
                style={{ animationDelay: `${1 + i * 0.1}s` }}
              >
                <div className="text-3xl font-bold gradient-text mb-1">{stat.value}</div>
                <div className="text-xs text-slate-500 uppercase tracking-widest">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </section>

        {/* Explanation Techniques Section */}
        <section 
          className="relative w-full px-6 flex flex-col items-center"
          style={{ width: '100%', maxWidth: '1152px', paddingTop: '80px', paddingBottom: '80px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center"
            style={{ marginBottom: '64px' }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-6">
              <span className="text-white">6 AI-Powered </span>
              <span className="gradient-text-warm">Explanation Techniques</span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              Every technique is a self-contained plugin. Extensible by design —
              add new techniques without touching existing code.
            </p>
          </motion.div>

          <div 
            className="w-full flex flex-wrap justify-center gap-8"
            style={{ width: '100%', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '32px' }}
          >
            {EXPLANATION_TECHNIQUES.map((tech, index) => {
              const Icon = tech.icon;
              return (
                <motion.div
                  key={tech.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                  className="glass rounded-2xl p-6 cursor-pointer group hover:border-indigo-500/20 transition-all duration-300"
                  style={{ width: '100%', maxWidth: '340px', display: 'flex', flexDirection: 'column' }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${tech.color} flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity`}>
                      <Icon size={20} className="text-white" />
                    </div>
                    <span className="badge-brand text-[10px]">{tech.tag}</span>
                  </div>
                  <h3 className="text-white font-semibold text-base mb-2 group-hover:text-indigo-200 transition-colors">
                    {tech.title}
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {tech.description}
                  </p>
                  <div className="mt-4 flex items-center text-xs text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    Learn more <ChevronRight size={14} className="ml-1" />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section 
          className="relative w-full px-6 flex flex-col items-center"
          style={{ width: '100%', maxWidth: '1152px', paddingTop: '80px', paddingBottom: '80px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center"
            style={{ marginBottom: '64px' }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-6 text-white">
              How It Works
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              From GitHub URL to multi-layered understanding in three simple steps.
            </p>
          </motion.div>

          <div 
            className="w-full flex flex-wrap justify-center gap-12 lg:gap-16"
            style={{ width: '100%', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '48px' }}
          >
            {[
              {
                step: '01',
                title: 'Paste a GitHub URL',
                desc: 'Enter any public or private repository, file, directory, or pull request URL.',
                icon: Globe,
              },
              {
                step: '02',
                title: 'AI Analyzes Code',
                desc: 'Our plugin engine processes your code with 6+ explanation techniques simultaneously.',
                icon: Sparkles,
              },
              {
                step: '03',
                title: 'Explore & Share',
                desc: 'Navigate interactive diagrams, summaries, and annotations. Share with your team.',
                icon: ArrowRight,
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                  className="relative"
                  style={{ width: '100%', maxWidth: '300px', display: 'flex', flexDirection: 'column', position: 'relative' }}
                >
                  <div className="text-6xl font-extrabold text-indigo-500/10 absolute -top-6 -left-2 select-none">
                    {item.step}
                  </div>
                  <div className="relative pt-8">
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4 border border-indigo-500/20">
                      <Icon size={22} className="text-indigo-400" />
                    </div>
                    <h3 className="text-white font-semibold text-lg mb-2">{item.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* CTA Section */}
        <section 
          className="relative w-full px-6 flex flex-col items-center"
          style={{ width: '100%', maxWidth: '1152px', paddingTop: '80px', paddingBottom: '80px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative w-full glass rounded-3xl p-12 lg:p-16 text-center overflow-hidden border border-indigo-500/20 shadow-2xl shadow-indigo-500/10"
          >
            <div className="absolute inset-0 gradient-mesh pointer-events-none" />
            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
                Ready to understand your codebase?
              </h2>
              <p className="text-slate-400 mb-10 max-w-xl mx-auto text-lg leading-relaxed">
                Join thousands of developers who use CodeLens AI to navigate,
                review, and document their code faster than ever.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={login}
                  className="btn-primary flex items-center justify-center gap-2 px-8 py-3.5 text-base"
                  id="cta-github-login"
                >
                  <Github size={18} />
                  Get Started with GitHub
                </button>
                <button className="btn-secondary flex items-center justify-center gap-2 px-8 py-3.5">
                  <Shield size={16} />
                  View Security Docs
                </button>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer 
          className="relative w-full bg-[#0a0f1e]/80 border-t border-white/10 mt-auto"
          style={{ width: '100%', paddingTop: '48px', paddingBottom: '48px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <div 
            className="w-full px-6 flex flex-col md:flex-row items-center justify-between gap-6"
            style={{ width: '100%', maxWidth: '1152px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div className="flex flex-col items-center md:items-start gap-2 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <Code2 size={20} className="text-indigo-500" />
                <span className="font-semibold text-slate-300">CodeLens AI</span>
              </div>
              <span>© 2025 CodeLens AI. Built for developers.</span>
            </div>
            <div className="flex items-center gap-8 text-sm text-slate-400 font-medium">
              <a href="#" className="hover:text-indigo-400 transition-colors">Privacy</a>
              <a href="#" className="hover:text-indigo-400 transition-colors">Terms</a>
              <a href="#" className="hover:text-indigo-400 transition-colors">Documentation</a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 hover:text-white transition-colors ml-4"
              >
                <Github size={20} />
              </a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
