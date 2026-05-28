import { useState, useEffect, useRef, FormEvent } from 'react';
import Editor from '@monaco-editor/react';
import { Download, Code, Play, Moon, Sun, Search, Sparkles, X, Send, Bot, Wand2, Copy, Trash2 } from 'lucide-react';

const defaultHTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Documento</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      background-color: #f8fafc;
      color: #1e293b;
    }
    .card {
      background: white;
      padding: 2rem;
      border-radius: 1rem;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
      text-align: center;
    }
    h1 {
      color: #2563eb;
      margin-top: 0;
    }
    p {
      margin-bottom: 0;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>¡Hola, Mundo!</h1>
    <p>Empieza a escribir para ver los cambios en tiempo real.</p>
  </div>
</body>
</html>`;

export default function App() {
  const [code, setCode] = useState(() => {
    const saved = localStorage.getItem('editorCode');
    return saved || defaultHTML;
  });
  const [debouncedCode, setDebouncedCode] = useState(code);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // AI Chat states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'ai', content: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  
  const [editorWidth, setEditorWidth] = useState(50);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const draggingRef = useRef(false);
  const editorRef = useRef<any>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const newWidth = (e.clientX / window.innerWidth) * 100;
      if (newWidth > 15 && newWidth < 85) {
        setEditorWidth(newWidth);
      }
    };
    const handleMouseUp = () => {
      draggingRef.current = false;
      document.body.style.userSelect = 'auto';
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Auto-save to localStorage
  useEffect(() => {
    localStorage.setItem('editorCode', code);
  }, [code]);

  // Debounce the preview update to avoid flickering while typing
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedCode(code);
    }, 500);
    return () => clearTimeout(handler);
  }, [code]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    alert('Código copiado al portapapeles');
  };

  const handleReset = () => {
    if (confirm('¿Estás seguro de que deseas reiniciar el editor? Se perderán todos los cambios.')) {
      setCode(defaultHTML);
    }
  };

  const handleExport = () => {
    const blob = new Blob([code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
  };

  const openSearch = () => {
    if (editorRef.current) {
      editorRef.current.focus();
      editorRef.current.getAction('actions.find')?.run();
    }
  };

  const formatCode = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  // Auto-scroll chat
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMessage = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsChatLoading(true);

    try {
      const msgs = [...chatMessages, { role: 'user', content: userMessage }];
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: msgs,
          codeContext: code 
        }),
      });

      if (!res.ok) throw new Error('Network error');
      
      const data = await res.json();
      setChatMessages(prev => [...prev, { role: 'ai', content: data.text }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { role: 'ai', content: 'Lo siento, hubo un error al conectar con el asistente.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const renderMessageContent = (content: string, isAi: boolean, isDarkMode: boolean) => {
    const parts = content.split(/(```[\w]*\n[\s\S]*?\n```)/g);
    return parts.map((part, i) => {
      if (part.startsWith('```')) {
        const match = part.match(/```([\w]*)\n([\s\S]*?)\n```/);
        const codeString = match ? match[2] : part.replace(/```[\w]*\n/, '').replace(/\n```$/, '');
        return (
          <div key={i} className="my-2 flex flex-col w-full max-w-full">
            <div className={`flex justify-between items-center px-3 py-1.5 rounded-t-xl text-xs font-mono font-medium ${isDarkMode ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600 border border-b-0 border-slate-200'}`}>
              <span>Código {match && match[1]}</span>
              {isAi && (
                <button 
                  onClick={() => setCode(codeString)}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                  title="Aplicar código al editor"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Aplicar
                </button>
              )}
            </div>
            <pre className={`p-3 rounded-b-xl overflow-x-auto text-[10px] md:text-xs font-mono max-h-60 overflow-y-auto w-full ${isDarkMode ? 'bg-slate-900 text-slate-300' : 'bg-slate-50 text-slate-700 border border-slate-200'}`}>
              {codeString}
            </pre>
          </div>
        );
      }
      return <p key={i} className="whitespace-pre-wrap break-words">{part}</p>;
    });
  };

  return (
    <div className={`flex flex-col h-screen transition-colors duration-300 ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-800'} font-sans overflow-hidden`}>
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-6 md:px-8 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl transition-colors ${isDarkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
               <Code className="w-5 h-5" />
            </div>
            <h1 className={`font-semibold text-lg tracking-tight ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>Editor HTML en Vivo</h1>
          </div>
          <div className={`hidden md:block h-4 w-[1px] ${isDarkMode ? 'bg-slate-700' : 'bg-slate-300'}`}></div>
          <div className="hidden md:flex items-center gap-2">
            <button 
              onClick={openSearch}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm transition-all shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
              title="Ctrl+F / Cmd+F"
            >
              <Search className="w-4 h-4" />
              <span>Buscar / Reemplazar</span>
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-3 md:gap-4">
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`flex items-center gap-2 px-4 py-2 font-medium text-sm rounded-xl border shadow-sm transition-all ${
              isChatOpen
                ? 'bg-purple-600 text-white border-purple-600 hover:bg-purple-700'
                : isDarkMode 
                  ? 'bg-slate-800 border-slate-700 text-purple-400 hover:bg-slate-700 hover:text-purple-300' 
                  : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden md:inline">Asistente AI</span>
          </button>
          
          <button
            onClick={formatCode}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm transition-all shadow-sm hidden md:flex ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
            title="Formatear código"
          >
            <Wand2 className="w-4 h-4" />
            <span className="hidden md:inline">Dar Formato</span>
          </button>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-2 rounded-xl border transition-all shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700 text-yellow-500 hover:bg-slate-700 hover:text-yellow-400' : 'bg-white border-slate-200 text-indigo-500 hover:bg-slate-50 hover:text-indigo-600'}`}
            title={isDarkMode ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          
          <button
            onClick={handleCopy}
            className={`border font-medium p-2 md:px-3 md:py-2 text-sm rounded-xl shadow-sm flex items-center gap-2 transition-all ${isDarkMode ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-blue-400 hover:border-blue-500/50' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200'}`}
            title="Copiar código"
          >
            <Copy className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleReset}
            className={`border font-medium p-2 md:px-3 md:py-2 text-sm rounded-xl shadow-sm flex items-center gap-2 transition-all ${isDarkMode ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-red-400 hover:border-red-500/50' : 'bg-white text-slate-700 border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200'}`}
            title="Reiniciar editor"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleExport}
            className={`border font-medium p-2 md:px-4 md:py-2 text-sm rounded-xl shadow-sm flex items-center gap-2 transition-all ${isDarkMode ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-blue-400 hover:border-blue-500/50' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200'}`}
            title="Exportar archivo .html"
          >
            <Download className="w-4 h-4" />
            <span className="hidden lg:inline">Exportar .html</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden px-4 md:px-6 pb-4 md:pb-6">
        {/* Editor Pane */}
        <section 
          className={`w-full flex mb-4 md:mb-0 flex-col border rounded-2xl shadow-sm overflow-hidden relative transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}
          style={{ width: !isMobile ? `${editorWidth}%` : '100%' }}
        >
          <div className={`flex items-center justify-between border-b px-5 py-3 shrink-0 z-10 transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-100'}`}>
            <div className="flex gap-4">
              <span className={`text-sm font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>index.html</span>
            </div>
             <div className="md:hidden">
              <button 
                onClick={openSearch}
                className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}
                title="Buscar"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className={`flex-1 relative outline-none ${isDarkMode ? 'bg-slate-950' : 'bg-white'}`}>
            <Editor
              height="100%"
              defaultLanguage="html"
              theme={isDarkMode ? "vs-dark" : "light"}
              value={code}
              onChange={(value) => setCode(value || '')}
              onMount={handleEditorDidMount}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
                lineNumbers: 'on',
                folding: true,
                automaticLayout: true,
                tabSize: 2,
                scrollBeyondLastLine: false,
                padding: { top: 16, bottom: 16 },
                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
              }}
            />
          </div>
        </section>

        {/* Resizer */}
        <div 
          className="hidden md:flex w-6 cursor-col-resize items-center justify-center -mx-3 z-20 group relative"
          onMouseDown={(e) => {
            e.preventDefault();
            draggingRef.current = true;
            document.body.style.userSelect = 'none';
          }}
        >
          <div className={`w-1.5 h-12 rounded-full transition-colors ${isDarkMode ? 'bg-slate-700 group-hover:bg-blue-500' : 'bg-slate-200 group-hover:bg-blue-400'}`} />
        </div>

        {/* Preview Pane */}
        <section 
          className={`w-full flex mt-4 md:mt-0 flex-col border rounded-2xl shadow-sm overflow-hidden relative transition-colors duration-300 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
          style={{ width: !isMobile ? `${100 - editorWidth}%` : '100%' }}
        >
          <div className={`border-b px-5 py-3 flex items-center justify-between shrink-0 z-10 transition-colors duration-300 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <span className={`text-sm font-medium flex items-center gap-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              <Play className="w-4 h-4 text-emerald-500" />
              Vista Previa
            </span>
            <div className="flex gap-1.5">
              <div className={`w-2.5 h-2.5 rounded-full ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`}></div>
              <div className={`w-2.5 h-2.5 rounded-full ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`}></div>
              <div className={`w-2.5 h-2.5 rounded-full ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`}></div>
            </div>
          </div>
          <div className="flex-1 overflow-hidden bg-white rounded-b-2xl">
            <iframe
              srcDoc={debouncedCode}
              title="preview"
              className="w-full h-full border-none outline-none bg-white"
              sandbox="allow-scripts allow-same-origin allow-modals allow-forms allow-popups"
            />
          </div>
        </section>
      </div>
      
      {/* Footer */}
      <footer className={`h-8 md:h-10 flex items-center justify-between px-6 pb-2 text-xs font-medium shrink-0 transition-colors duration-300 ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
        <div>UTF-8</div>
        <div className="flex items-center gap-4">
          <span>HTML5</span>
          <span className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="hidden md:inline">Sincronización Activa</span>
          </span>
        </div>
      </footer>

      {/* AI Assistant Chat Panel */}
      {isChatOpen && (
        <div className={`absolute bottom-4 left-4 right-4 md:left-auto md:right-8 md:w-96 h-[30rem] rounded-2xl shadow-2xl flex flex-col overflow-hidden border z-50 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-indigo-600 border-indigo-700 text-white'}`}>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-300" />
              <h3 className={`font-semibold ${isDarkMode ? 'text-slate-100' : 'text-white'}`}>Asistente IA</h3>
            </div>
            <button onClick={() => setIsChatOpen(false)} className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-indigo-500 text-indigo-100'}`}>
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className={`flex-1 p-4 overflow-y-auto flex flex-col gap-4 ${isDarkMode ? 'bg-slate-950' : 'bg-slate-50'}`}>
            {chatMessages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center opacity-70">
                <Bot className="w-12 h-12 mb-3 text-purple-500" />
                <p className={`text-sm px-4 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>¡Hola! Puedo ayudarte con tu sistema de ferretería en Supabase. ¿Qué necesitas?</p>
              </div>
            ) : (
              chatMessages.map((msg, i) => (
                <div key={i} className={`flex max-w-[90%] flex-col w-full ${msg.role === 'user' ? 'self-end' : 'self-start'}`}>
                  <div className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-sm self-end' : isDarkMode ? 'bg-slate-800 text-slate-200 border border-slate-700 rounded-tl-sm self-start' : 'bg-white text-slate-700 border border-slate-200 rounded-tl-sm self-start'}`}>
                    {renderMessageContent(msg.content, msg.role === 'ai', isDarkMode)}
                  </div>
                </div>
              ))
            )}
            {isChatLoading && (
              <div className={`flex self-start max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${isDarkMode ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-slate-200'}`}>
                <div className="flex gap-1.5 items-center h-4">
                  <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                  <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                  <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={handleSendMessage} className={`p-3 border-t shrink-0 flex gap-2 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
            <input 
              type="text" 
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Pregúntale a la IA..."
              className={`flex-1 rounded-xl px-3 py-2 text-sm outline-none border transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500 focus:border-blue-500' : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-blue-500'}`}
            />
            <button 
              type="submit" 
              disabled={!chatInput.trim() || isChatLoading}
              className={`p-2 rounded-xl transition-all ${!chatInput.trim() || isChatLoading ? (isDarkMode ? 'bg-slate-800 text-slate-600' : 'bg-slate-100 text-slate-400') : 'bg-blue-600 text-white shadow-sm hover:bg-blue-700'}`}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
