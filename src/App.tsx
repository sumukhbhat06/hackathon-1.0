import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Upload, 
  Youtube, 
  MessageSquare, 
  Layout, 
  ChevronRight, 
  Search, 
  User, 
  LogOut, 
  FileText, 
  BrainCircuit,
  ArrowLeft,
  Send,
  ExternalLink,
  CheckCircle2,
  X
} from 'lucide-react';
import Markdown from 'react-markdown';
import confetti from 'canvas-confetti';
import mermaid from 'mermaid';

// Initialize mermaid
mermaid.initialize({
  startOnLoad: true,
  theme: 'neutral',
  securityLevel: 'loose',
});

const Mermaid = ({ chart }: { chart: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ref.current && chart) {
      const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
      setError(null);
      
      try {
        // First check if syntax is valid
        mermaid.parse(chart).then((valid) => {
          if (valid) {
            mermaid.render(id, chart).then((result) => {
              if (ref.current) {
                ref.current.innerHTML = result.svg;
              }
            }).catch((err) => {
              console.error("Mermaid render error:", err);
              setError("Failed to render flowchart. The AI generated invalid syntax.");
            });
          } else {
            setError("Invalid flowchart syntax.");
          }
        }).catch((err) => {
          console.error("Mermaid parse error:", err);
          setError("Flowchart syntax error.");
        });
      } catch (err) {
        console.error("Mermaid catch error:", err);
        setError("Flowchart error.");
      }
    }
  }, [chart]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center bg-red-50 rounded-lg border border-red-100">
        <p className="text-sm font-medium text-red-600 mb-2">{error}</p>
        <pre className="text-[10px] text-slate-500 bg-white p-2 rounded border overflow-x-auto max-w-full text-left">
          {chart}
        </pre>
      </div>
    );
  }

  return <div ref={ref} className="flex justify-center w-full overflow-x-auto" />;
};
import { cn } from './lib/utils';
import { extractTextFromPDF } from './services/pdf';
import { generateStudyMaterials, chatWithNotes } from './services/gemini';
import { Flashcard, StudyContent, Message } from './types';

// --- Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost', size?: 'default' | 'icon' }>(
  ({ className, variant = 'primary', size = 'default', ...props }, ref) => {
    const variants = {
      primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
      secondary: 'bg-white text-slate-900 border border-slate-200 hover:bg-slate-50',
      ghost: 'bg-transparent text-slate-600 hover:bg-slate-100'
    };
    const sizes = {
      default: 'px-4 py-2',
      icon: 'h-10 w-10 p-0'
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('rounded-xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
    {children}
  </div>
);

// --- Main App ---

export default function App() {
  const [view, setView] = useState<'login' | 'signup' | 'home' | 'results'>('login');
  const [user, setUser] = useState<{ username: string; phone: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState<StudyContent | null>(null);
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState<'notes' | 'flashcards' | 'flowchart' | 'videos'>('notes');
  const [homeTab, setHomeTab] = useState<'search' | 'profile'>('search');
  const [masteredCards, setMasteredCards] = useState<Set<string>>(new Set());

  // Auth Handlers
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setUser({ username: 'Demo User', phone: '1234567890' });
    setView('home');
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setUser({ username: 'New Student', phone: '0987654321' });
    setView('home');
  };

  // Processing Handlers
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const text = await extractTextFromPDF(file);
      const result = await generateStudyMaterials(text, 'pdf');
      setContent(result);
      setView('results');
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (error) {
      console.error(error);
      alert('Failed to process PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleYoutubeSubmit = async (url: string) => {
    if (!url) return;
    setLoading(true);
    try {
      const result = await generateStudyMaterials(`Analyze the content of this YouTube video: ${url}`, 'youtube');
      setContent(result);
      setView('results');
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (error) {
      console.error(error);
      alert('Failed to process YouTube video.');
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !content) return;

    const userMsg: Message = { role: 'user', text: chatInput };
    setChatHistory(prev => [...prev, userMsg]);
    setChatInput('');

    try {
      const response = await chatWithNotes(content.notes, chatHistory, chatInput);
      setChatHistory(prev => [...prev, { role: 'model', text: response }]);
    } catch (error) {
      console.error(error);
    }
  };

  // --- Views ---

  if (view === 'login' || view === 'signup') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white shadow-lg">
              <BookOpen className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Lumina Study AI</h1>
            <p className="mt-2 text-slate-500">Your intelligent lecture companion</p>
          </div>

          <Card>
            <form onSubmit={view === 'login' ? handleLogin : handleSignup} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Username</label>
                <Input placeholder="Enter your username" required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Password</label>
                <Input type="password" placeholder="••••••••" required />
              </div>
              {view === 'signup' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Phone Number</label>
                  <Input type="tel" placeholder="+1 (555) 000-0000" required />
                </div>
              )}
              <Button type="submit" className="w-full py-6 text-lg">
                {view === 'login' ? 'Sign In' : 'Create Account'}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <span className="text-slate-500">
                {view === 'login' ? "Don't have an account? " : "Already have an account? "}
              </span>
              <button 
                onClick={() => setView(view === 'login' ? 'signup' : 'login')}
                className="font-semibold text-brand-600 hover:underline"
              >
                {view === 'login' ? 'Sign up' : 'Log in'}
              </button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (view === 'home') {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Navbar */}
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-slate-900">Lumina</span>
            </div>
            <div className="flex items-center gap-6">
              <nav className="hidden sm:flex items-center gap-1">
                <button 
                  onClick={() => setHomeTab('search')}
                  className={cn(
                    "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                    homeTab === 'search' ? "bg-brand-50 text-brand-600" : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  Search & Upload
                </button>
                <button 
                  onClick={() => setHomeTab('profile')}
                  className={cn(
                    "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                    homeTab === 'profile' ? "bg-brand-50 text-brand-600" : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  Profile
                </button>
              </nav>
              <div className="flex items-center gap-4">
                <div className="hidden items-center gap-2 sm:flex">
                  <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600">
                    <User className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium text-slate-700">{user?.username}</span>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setView('login')}>
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {homeTab === 'search' ? (
            <>
              <div className="mb-12 text-center">
                <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                  What are we learning today?
                </h2>
                <p className="mt-4 text-lg text-slate-500">
                  Search for topics or upload your lecture materials to get started.
                </p>
                
                {/* Search Bar */}
                <div className="mx-auto mt-8 max-w-2xl">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <Input 
                      placeholder="Search for topics (e.g., 'Quantum Physics', 'Cell Biology')..." 
                      className="h-14 pl-10 text-lg shadow-md"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-8 md:grid-cols-2">
                {/* PDF Upload */}
                <motion.div whileHover={{ y: -5 }}>
                  <Card className="flex h-full flex-col items-center justify-center border-2 border-dashed border-slate-200 bg-white p-12 text-center transition-colors hover:border-brand-500">
                    <div className="mb-4 rounded-full bg-brand-50 p-4 text-brand-600">
                      <Upload className="h-8 w-8" />
                    </div>
                    <h3 className="mb-2 text-xl font-bold text-slate-900">Upload PDF Notes</h3>
                    <p className="mb-6 text-slate-500">Support for lecture slides, textbooks, and handwritten notes.</p>
                    <label className="cursor-pointer">
                      <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
                      <div className="rounded-lg bg-brand-600 px-6 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-brand-700">
                        Select PDF File
                      </div>
                    </label>
                  </Card>
                </motion.div>

                {/* YouTube Link */}
                <motion.div whileHover={{ y: -5 }}>
                  <Card className="flex h-full flex-col items-center justify-center border-2 border-dashed border-slate-200 bg-white p-12 text-center transition-colors hover:border-brand-500">
                    <div className="mb-4 rounded-full bg-red-50 p-4 text-red-600">
                      <Youtube className="h-8 w-8" />
                    </div>
                    <h3 className="mb-2 text-xl font-bold text-slate-900">YouTube Video</h3>
                    <p className="mb-6 text-slate-500">Paste a video URL to generate notes and flashcards automatically.</p>
                    <div className="flex w-full max-w-sm gap-2">
                      <Input 
                        id="yt-url"
                        placeholder="https://youtube.com/watch?v=..." 
                        className="flex-1"
                      />
                      <Button onClick={() => {
                        const input = document.getElementById('yt-url') as HTMLInputElement;
                        handleYoutubeSubmit(input.value);
                      }}>
                        Analyze
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              </div>
            </>
          ) : (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="mx-auto max-w-2xl"
            >
              <Card className="p-8">
                <div className="flex items-center gap-6 mb-8">
                  <div className="h-24 w-24 rounded-full bg-brand-100 flex items-center justify-center text-brand-600">
                    <User className="h-12 w-12" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">{user?.username}</h3>
                    <p className="text-slate-500">{user?.phone}</p>
                    <div className="mt-2 flex gap-2">
                      <span className="inline-flex items-center rounded-full bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-700/10">Student</span>
                      <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-700/10">Active Learner</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">Study Stats</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-lg bg-slate-50 p-4">
                        <div className="text-2xl font-bold text-slate-900">12</div>
                        <div className="text-sm text-slate-500">Materials Generated</div>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-4">
                        <div className="text-2xl font-bold text-slate-900">{masteredCards.size}</div>
                        <div className="text-sm text-slate-500">Flashcards Mastered</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">Recent Activity</h4>
                    <div className="space-y-3">
                      {[
                        { title: 'Quantum Mechanics Lecture 1', date: '2 hours ago', type: 'PDF' },
                        { title: 'Cell Biology Basics', date: 'Yesterday', type: 'YouTube' },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                          <div className="flex items-center gap-3">
                            {item.type === 'PDF' ? <FileText className="h-4 w-4 text-brand-600" /> : <Youtube className="h-4 w-4 text-red-600" />}
                            <span className="text-sm font-medium text-slate-700">{item.title}</span>
                          </div>
                          <span className="text-xs text-slate-400">{item.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}

          {loading && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
              <div className="text-center">
                <div className="mb-4 flex justify-center">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-600 border-t-transparent"></div>
                </div>
                <h3 className="text-xl font-bold text-slate-900">Analyzing Content...</h3>
                <p className="text-slate-500">Gemini is extracting key concepts and generating your study materials.</p>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  if (view === 'results' && content) {
    return (
      <div className="flex h-screen flex-col bg-slate-50">
        {/* Results Header */}
        <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setView('home')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-xl font-bold text-slate-900">Study Materials</h1>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => window.print()}>
                <FileText className="mr-2 h-4 w-4" />
                Print
              </Button>
            </div>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-4xl">
              {/* Tabs */}
              <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
                {[
                  { id: 'notes', label: 'Notes', icon: FileText },
                  { id: 'flashcards', label: 'Flashcards', icon: BrainCircuit },
                  { id: 'flowchart', label: 'Flowchart', icon: Layout },
                  { id: 'videos', label: 'Related Videos', icon: Youtube },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      'flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all',
                      activeTab === tab.id 
                        ? 'bg-brand-600 text-white shadow-md' 
                        : 'bg-white text-slate-600 hover:bg-slate-100'
                    )}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {activeTab === 'notes' && (
                  <motion.div
                    key="notes"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <Card className="prose prose-slate max-w-none">
                      <Markdown>{content.notes}</Markdown>
                    </Card>
                  </motion.div>
                )}

                {activeTab === 'flashcards' && (
                  <motion.div
                    key="flashcards"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="grid gap-6 sm:grid-cols-2"
                  >
                    {content.flashcards.map((card) => (
                      <FlashcardComponent 
                        key={card.id} 
                        card={card} 
                        isMastered={masteredCards.has(card.id)}
                        onToggleMastered={() => {
                          setMasteredCards(prev => {
                            const next = new Set(prev);
                            if (next.has(card.id)) next.delete(card.id);
                            else next.add(card.id);
                            return next;
                          });
                        }}
                      />
                    ))}
                  </motion.div>
                )}

                {activeTab === 'flowchart' && (
                  <motion.div
                    key="flowchart"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <Card className="flex flex-col items-center justify-center min-h-[400px] overflow-hidden">
                      <h3 className="mb-4 text-lg font-bold text-slate-900">Concept Flowchart</h3>
                      <div className="w-full overflow-x-auto p-4 bg-white rounded-lg">
                        <Mermaid chart={content.flowchartData || ''} />
                      </div>
                      <p className="mt-4 text-sm text-slate-500 italic">
                        Visualizing the logical connections between key topics.
                      </p>
                    </Card>
                  </motion.div>
                )}

                {activeTab === 'videos' && (
                  <motion.div
                    key="videos"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="grid gap-6 sm:grid-cols-2"
                  >
                    {content.relatedVideos.map((video, i) => (
                      <a 
                        key={i} 
                        href={video.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="group"
                      >
                        <Card className="overflow-hidden p-0 transition-transform group-hover:-translate-y-1">
                          <img 
                            src={video.thumbnail} 
                            alt={video.title} 
                            className="h-40 w-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="p-4">
                            <h4 className="font-bold text-slate-900 group-hover:text-brand-600">{video.title}</h4>
                            <div className="mt-2 flex items-center text-sm text-slate-500">
                              <Youtube className="mr-1 h-4 w-4 text-red-600" />
                              Watch on YouTube
                              <ExternalLink className="ml-auto h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                            </div>
                          </div>
                        </Card>
                      </a>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </main>

          {/* Chatbot Sidebar */}
          <aside className="hidden w-80 border-l border-slate-200 bg-white lg:flex flex-col">
            <div className="border-b border-slate-200 p-4">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <MessageSquare className="h-5 w-5 text-brand-600" />
                Study Assistant
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatHistory.length === 0 && (
                <div className="text-center py-8">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <BrainCircuit className="h-6 w-6" />
                  </div>
                  <p className="text-sm text-slate-500">Ask me anything about your notes!</p>
                </div>
              )}
              {chatHistory.map((msg, i) => (
                <div key={i} className={cn(
                  "flex flex-col max-w-[85%]",
                  msg.role === 'user' ? "ml-auto items-end" : "items-start"
                )}>
                  <div className={cn(
                    "rounded-2xl px-4 py-2 text-sm",
                    msg.role === 'user' 
                      ? "bg-brand-600 text-white rounded-tr-none" 
                      : "bg-slate-100 text-slate-800 rounded-tl-none"
                  )}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleChat} className="border-t border-slate-200 p-4">
              <div className="relative">
                <Input 
                  placeholder="Ask a question..." 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="pr-10"
                />
                <button 
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-600 hover:text-brand-700"
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
            </form>
          </aside>
        </div>
      </div>
    );
  }

  return null;
}

function FlashcardComponent({ 
  card, 
  isMastered, 
  onToggleMastered 
}: { 
  card: Flashcard; 
  isMastered: boolean;
  onToggleMastered: () => void;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div 
      className={cn("group h-64 w-full perspective-1000 cursor-pointer", flipped && "flashcard-flipped")}
      onClick={() => setFlipped(!flipped)}
    >
      <div className="flashcard-inner relative h-full w-full shadow-lg rounded-xl">
        {/* Front */}
        <div className={cn(
          "flashcard-front absolute inset-0 flex flex-col items-center justify-center rounded-xl border p-6 text-center transition-colors",
          isMastered ? "bg-green-50 border-green-200" : "bg-white border-slate-200"
        )}>
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Question</span>
            {isMastered && <span className="inline-flex items-center rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-medium text-green-700">Mastered</span>}
          </div>
          <p className="text-lg font-medium text-slate-900">{card.question}</p>
          <div className="mt-6 flex items-center text-sm text-brand-600 font-semibold">
            Click to reveal answer
            <ChevronRight className="ml-1 h-4 w-4" />
          </div>
        </div>
        {/* Back */}
        <div className="flashcard-back absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-brand-200 bg-brand-50 p-6 text-center">
          <span className="absolute top-4 left-4 text-xs font-bold uppercase tracking-wider text-brand-400">Answer</span>
          <p className="text-lg font-medium text-slate-900">{card.answer}</p>
          
          <div className="mt-6 flex gap-3">
            <Button 
              size="default" 
              variant={isMastered ? "secondary" : "primary"}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMastered();
                if (!isMastered) {
                  confetti({
                    particleCount: 40,
                    spread: 50,
                    origin: { y: 0.8 }
                  });
                }
              }}
              className="h-9 text-xs"
            >
              {isMastered ? "Mark as Unmastered" : "Mark as Mastered"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
