import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, AlertCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { sendChatMessage } from '../api/client';
import type { ChatMessage } from '../types';

const EXAMPLE_PROMPTS = [
  "I have a GED and want to become a Data Analyst. What should I do?",
  "What's the path from LPN to Registered Nurse?",
  "I know Python and SQL. What careers match my skills?",
  "What financial aid is available for bootcamps?",
  "I want to transition from Data Analyst to Data Engineer",
  "Compare Backend Developer vs Full Stack Developer careers",
];

export default function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [learnerSkills, setLearnerSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (text?: string) => {
    const message = text || input.trim();
    if (!message || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: message };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const response = await sendChatMessage({
        message,
        conversation_history: history,
        learner_skills: learnerSkills,
      });
      const assistantMsg: ChatMessage = { role: 'assistant', content: response.reply };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const detail = err?.response?.data?.detail || 'Failed to get response. Is the backend running?';
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    const skill = skillInput.trim();
    if (skill && !learnerSkills.includes(skill)) {
      setLearnerSkills((prev) => [...prev, skill]);
    }
    setSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setLearnerSkills((prev) => prev.filter((s) => s !== skill));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Career Guide</h1>
        <p className="text-slate-500 text-sm mt-1">
          Powered by <span className="font-medium text-purple-600">OpenAI</span> +{' '}
          <span className="font-medium text-green-600">MongoDB</span> +{' '}
          <span className="font-medium text-blue-600">Neo4j</span>{' '}
          — RAG pipeline fetches real data from both databases
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Chat area */}
        <div className="lg:col-span-3 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm" style={{ height: 600 }}>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Sparkles className="h-10 w-10 text-indigo-300 mb-3" />
                <h3 className="text-lg font-semibold text-slate-700 mb-1">Pathfinder AI Guide</h3>
                <p className="text-sm text-slate-400 mb-6 max-w-md">
                  Ask me about career pathways, education programs, skill gaps, or financial aid.
                  I pull context from MongoDB and Neo4j to give grounded answers.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                  {EXAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleSend(prompt)}
                      className="text-left text-xs bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 p-3 rounded-lg border border-slate-200 hover:border-indigo-200 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                {msg.role === 'assistant' && (
                  <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                    <Bot className="h-4 w-4 text-indigo-600" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="prose prose-sm prose-slate max-w-none [&>h1]:text-base [&>h1]:font-bold [&>h1]:mt-3 [&>h1]:mb-1 [&>h2]:text-sm [&>h2]:font-bold [&>h2]:mt-3 [&>h2]:mb-1 [&>h3]:text-sm [&>h3]:font-semibold [&>h3]:mt-2 [&>h3]:mb-1 [&>p]:my-1.5 [&>ul]:my-1.5 [&>ol]:my-1.5 [&>li]:my-0.5">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center">
                    <User className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                  <Bot className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="bg-slate-100 rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 bg-red-50 text-red-700 rounded-lg p-3 text-sm">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-slate-200 p-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Ask about careers, programs, skill gaps..."
                disabled={loading}
                className="flex-1 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none disabled:opacity-50"
              />
              <button
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar: Skills context */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Your Skills (RAG context)</h3>
            <p className="text-xs text-slate-400 mb-3">
              Add your skills to get personalized recommendations. These are sent to the RAG pipeline.
            </p>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                placeholder="e.g. Python"
                className="flex-1 border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button
                onClick={addSkill}
                className="bg-indigo-600 text-white px-2 py-1.5 rounded-lg text-xs hover:bg-indigo-700"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {learnerSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded-full"
                >
                  {skill}
                  <button onClick={() => removeSkill(skill)} className="text-indigo-400 hover:text-indigo-600">
                    ×
                  </button>
                </span>
              ))}
              {learnerSkills.length === 0 && (
                <span className="text-xs text-slate-300 italic">No skills added yet</span>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">How RAG Works</h3>
            <ol className="text-xs text-slate-500 space-y-2">
              <li className="flex gap-2">
                <span className="bg-indigo-100 text-indigo-700 rounded-full w-5 h-5 flex-shrink-0 flex items-center justify-center font-bold">1</span>
                <span>Your message is analyzed for career/program intent</span>
              </li>
              <li className="flex gap-2">
                <span className="bg-green-100 text-green-700 rounded-full w-5 h-5 flex-shrink-0 flex items-center justify-center font-bold">2</span>
                <span>MongoDB is queried for matching programs & financial aid</span>
              </li>
              <li className="flex gap-2">
                <span className="bg-blue-100 text-blue-700 rounded-full w-5 h-5 flex-shrink-0 flex items-center justify-center font-bold">3</span>
                <span>Neo4j is queried for career paths, skills & relationships</span>
              </li>
              <li className="flex gap-2">
                <span className="bg-purple-100 text-purple-700 rounded-full w-5 h-5 flex-shrink-0 flex items-center justify-center font-bold">4</span>
                <span>Context from both DBs is injected into the OpenAI prompt</span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
