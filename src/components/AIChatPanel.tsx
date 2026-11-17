import { useState, useRef, useEffect, useCallback } from 'react';
import { MessageSquare, Send, X, Bot, User, Loader2, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import type { DatasetColumn, DatasetIssue } from '@/lib/dataset-types';

type Msg = { role: 'user' | 'assistant'; content: string };

interface Props {
  columns: DatasetColumn[];
  issues: DatasetIssue[];
  rowCount: number;
  onAction: (action: ParsedAction) => void;
}

export interface ParsedAction {
  action: string;
  column?: string;
  description: string;
  params?: Record<string, unknown>;
}

function parseAction(text: string): ParsedAction | null {
  const match = text.match(/```json\s*([\s\S]*?)```/);
  if (!match) return null;
  try {
    const obj = JSON.parse(match[1].trim());
    return {
      action: obj.action,
      column: obj.column,
      description: text.replace(/```json[\s\S]*?```/, '').trim(),
      params: obj.params,
    };
  } catch {
    return null;
  }
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

export function AIChatPanel({ columns, issues, rowCount, onAction }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const buildContext = useCallback(() => {
    if (columns.length === 0) return '';
    const colInfo = columns.map(c => `${c.name} (${c.type}, ${c.missingCount} missing, ${c.uniqueCount} unique)`).join('; ');
    const issueInfo = issues.slice(0, 5).map(i => `${i.type}: ${i.description}`).join('; ');
    return `\n\n[Dataset context: ${rowCount} rows, columns: ${colInfo}. Issues: ${issueInfo}]`;
  }, [columns, issues, rowCount]);

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput('');

    const userContent = text + buildContext();
    const userMsg: Msg = { role: 'user', content: userContent };
    const displayMsg: Msg = { role: 'user', content: text };

    setMessages(prev => [...prev, displayMsg]);
    setIsLoading(true);

    let assistantSoFar = '';
    const allMessages = [...messages.map(m => ({ role: m.role, content: m.content })), { role: userMsg.role, content: userMsg.content }];

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: allMessages }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to connect to AI');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') { streamDone = true; break; }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantSoFar += content;
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === 'assistant') {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
                }
                return [...prev, { role: 'assistant', content: assistantSoFar }];
              });
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      // Check for action in final response
      const action = parseAction(assistantSoFar);
      if (action) {
        onAction(action);
      }
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : 'Unknown error';
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ Error: ${errMsg}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating toggle button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full text-primary-foreground shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
            style={{ background: 'var(--gradient-neon)', boxShadow: 'var(--shadow-neon)' }}
          >
            <Zap className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 w-[calc(100vw-3rem)] sm:w-[400px] h-[70vh] sm:h-[560px] rounded-2xl flex flex-col overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, hsl(220 20% 8%), hsl(240 15% 12%))',
              border: '1px solid hsl(var(--neon-cyan) / 0.3)',
              boxShadow: '0 0 30px hsl(var(--neon-cyan) / 0.15), 0 0 60px hsl(var(--neon-magenta) / 0.08), 0 25px 50px rgba(0,0,0,0.5)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3"
              style={{
                borderBottom: '1px solid hsl(var(--neon-cyan) / 0.2)',
                background: 'linear-gradient(90deg, hsl(var(--neon-cyan) / 0.08), hsl(var(--neon-magenta) / 0.08))',
              }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: 'hsl(var(--neon-cyan) / 0.15)', boxShadow: '0 0 12px hsl(var(--neon-cyan) / 0.3)' }}
                >
                  <Bot className="w-4 h-4" style={{ color: 'hsl(var(--neon-cyan))' }} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: 'hsl(0 0% 95%)' }}>Data FilterFlow AI</p>
                  <p className="text-[10px]" style={{ color: 'hsl(var(--neon-cyan) / 0.7)' }}>Ask me to clean your data</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: 'hsl(0 0% 50%)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'hsl(0 0% 100% / 0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center pt-8 space-y-3">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center mx-auto"
                    style={{ background: 'hsl(var(--neon-cyan) / 0.1)', boxShadow: '0 0 20px hsl(var(--neon-cyan) / 0.2)' }}
                  >
                    <MessageSquare className="w-6 h-6" style={{ color: 'hsl(var(--neon-cyan))' }} />
                  </div>
                  <p className="text-sm" style={{ color: 'hsl(0 0% 55%)' }}>Try commands like:</p>
                  <div className="space-y-1.5">
                    {['Remove rows with missing values', 'Drop columns with >50% NaN', 'Convert name to lowercase', 'Remove duplicate rows'].map(s => (
                      <button
                        key={s}
                        onClick={() => { setInput(s); }}
                        className="block w-full text-left text-xs px-3 py-2 rounded-lg transition-colors"
                        style={{
                          background: 'hsl(0 0% 100% / 0.03)',
                          border: '1px solid hsl(var(--neon-cyan) / 0.1)',
                          color: 'hsl(0 0% 80%)',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = 'hsl(var(--neon-cyan) / 0.08)';
                          e.currentTarget.style.borderColor = 'hsl(var(--neon-cyan) / 0.3)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'hsl(0 0% 100% / 0.03)';
                          e.currentTarget.style.borderColor = 'hsl(var(--neon-cyan) / 0.1)';
                        }}
                      >
                        "{s}"
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: 'hsl(var(--neon-cyan) / 0.15)', boxShadow: '0 0 8px hsl(var(--neon-cyan) / 0.2)' }}
                    >
                      <Bot className="w-3.5 h-3.5" style={{ color: 'hsl(var(--neon-cyan))' }} />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm`}
                    style={msg.role === 'user'
                      ? {
                          background: 'linear-gradient(135deg, hsl(var(--neon-cyan)), hsl(var(--neon-magenta)))',
                          color: 'hsl(0 0% 100%)',
                          boxShadow: '0 0 15px hsl(var(--neon-cyan) / 0.3)',
                        }
                      : {
                          background: 'hsl(0 0% 100% / 0.05)',
                          border: '1px solid hsl(var(--neon-cyan) / 0.15)',
                          color: 'hsl(0 0% 88%)',
                        }
                    }
                  >
                    {msg.role === 'assistant' ? (
                      <div className="prose prose-sm prose-invert max-w-none [&_p]:m-0 [&_pre]:rounded-lg [&_pre]:p-2 [&_code]:text-xs" style={{ ['--tw-prose-body' as string]: 'hsl(0 0% 85%)', ['--tw-prose-headings' as string]: 'hsl(0 0% 95%)' }}>
                        <ReactMarkdown>{msg.content.replace(/```json[\s\S]*?```/g, '').trim()}</ReactMarkdown>
                        {parseAction(msg.content) && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'hsl(var(--neon-cyan))' }}>
                            <Zap className="w-3 h-3" /> Action applied to preview
                          </div>
                        )}
                      </div>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: 'hsl(var(--neon-magenta) / 0.15)' }}
                    >
                      <User className="w-3.5 h-3.5" style={{ color: 'hsl(var(--neon-magenta))' }} />
                    </div>
                  )}
                </div>
              ))}

              {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
                <div className="flex gap-2.5">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center"
                    style={{ background: 'hsl(var(--neon-cyan) / 0.15)' }}
                  >
                    <Bot className="w-3.5 h-3.5" style={{ color: 'hsl(var(--neon-cyan))' }} />
                  </div>
                  <div className="rounded-xl px-3.5 py-2.5" style={{ background: 'hsl(0 0% 100% / 0.05)' }}>
                    <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'hsl(var(--neon-cyan))' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-3" style={{ borderTop: '1px solid hsl(var(--neon-cyan) / 0.15)' }}>
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
                  placeholder="Describe what to clean..."
                  className="flex-1 px-3 py-2 rounded-lg text-sm focus:outline-none transition-all"
                  style={{
                    background: 'hsl(0 0% 100% / 0.05)',
                    border: '1px solid hsl(var(--neon-cyan) / 0.15)',
                    color: 'hsl(0 0% 90%)',
                  }}
                  onFocus={e => {
                    e.currentTarget.style.borderColor = 'hsl(var(--neon-cyan) / 0.5)';
                    e.currentTarget.style.boxShadow = '0 0 12px hsl(var(--neon-cyan) / 0.15)';
                  }}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = 'hsl(var(--neon-cyan) / 0.15)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                  disabled={isLoading}
                />
                <button
                  onClick={send}
                  disabled={isLoading || !input.trim()}
                  className="px-3 py-2 rounded-lg disabled:opacity-30 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, hsl(var(--neon-cyan)), hsl(var(--neon-magenta)))',
                    color: 'hsl(0 0% 100%)',
                    boxShadow: '0 0 15px hsl(var(--neon-cyan) / 0.3)',
                  }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
