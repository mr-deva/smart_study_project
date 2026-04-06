import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Bot, ChevronDown, Loader2, Send, Sparkles, X } from 'lucide-react';
import { aiService } from '../services/api';

const AiChatAssistant = () => {
    const { pathname } = useLocation();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'Hi! I am your study assistant. Ask me to plan your day or give you a motivation boost.', type: 'text' },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async (event) => {
        event.preventDefault();
        if (!input.trim()) return;

        const userMsg = input;
        setInput('');
        setMessages((prev) => [...prev, { role: 'user', content: userMsg, type: 'text' }]);
        setLoading(true);

        const timeout = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('timeout')), 35000);
        });

        try {
            const res = await Promise.race([aiService.chat(userMsg), timeout]);
            setMessages((prev) => [...prev, {
                role: 'assistant',
                content: res.reply,
                type: res.type,
                data: res.data,
            }]);
        } catch (err) {
            let fallback;

            if (err?.message === 'timeout') {
                fallback = 'AI is busy right now. Please try again in a moment.';
            } else if (typeof err === 'string' && err.includes('Connection to server')) {
                fallback = 'Cannot reach the backend server. Check whether it is running on port 5000.';
            } else {
                fallback = 'AI service is currently offline. Please ensure Ollama is running.';
            }

            setMessages((prev) => [...prev, { role: 'assistant', content: fallback, type: 'text' }]);
        } finally {
            setLoading(false);
        }
    };

    if (pathname === '/login' || pathname === '/register') {
        return null;
    }

    return (
        <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end">
            <AnimatePresence>
                {isOpen && (
                    <div className="mb-3 flex h-[460px] w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-dark-border dark:bg-dark-card/95">
                        <div className="flex items-center justify-between bg-gradient-to-r from-learning to-sky-500 p-4 text-white">
                            <div className="flex items-center gap-3">
                                <div className="relative rounded-[1rem] bg-white/20 p-2 backdrop-blur-sm">
                                    <Bot size={20} />
                                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 text-slate-900 shadow-lg shadow-amber-300/40">
                                        <Sparkles size={10} />
                                    </span>
                                </div>
                                <div>
                                    <span className="block font-bold">AI Assistant</span>
                                    <span className="block text-xs font-semibold text-white/80">Study planner and helper</span>
                                </div>
                            </div>
                            <button onClick={() => setIsOpen(false)} className="rounded-full p-1 transition-colors hover:bg-white/20">
                                <ChevronDown size={20} />
                            </button>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4 dark:bg-transparent">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm ${msg.role === 'user'
                                        ? 'rounded-br-none bg-learning text-white'
                                        : 'rounded-bl-none border border-gray-100 bg-white text-gray-800 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-200'
                                        }`}>
                                        <p>{msg.content}</p>

                                        {msg.type === 'plan_generated' && msg.data && (
                                            <div className="mt-3 space-y-2 rounded-xl bg-indigo-50 p-2 dark:bg-indigo-900/20">
                                                {msg.data.slice(0, 3).map((slot, i) => (
                                                    <div key={i} className="flex items-center justify-between text-xs">
                                                        <span className="font-bold text-indigo-700 dark:text-indigo-300">{slot.subject}</span>
                                                        <span className="text-gray-500 dark:text-gray-400">{slot.duration}m</span>
                                                    </div>
                                                ))}
                                                {msg.data.length > 3 && <p className="pt-1 text-center text-xs italic opacity-70">+ {msg.data.length - 3} more</p>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {loading && (
                                <div className="flex justify-start">
                                    <div className="rounded-2xl rounded-bl-none border border-gray-100 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                                        <Loader2 className="animate-spin text-indigo-500" size={16} />
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-gray-100 bg-white p-3 dark:border-slate-800 dark:bg-dark-card">
                            <input
                                type="text"
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                placeholder="Type a message..."
                                className="flex-1 rounded-xl border-0 bg-gray-100 px-4 py-2.5 text-sm focus:ring-2 focus:ring-learning dark:bg-slate-800 dark:text-white"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || loading}
                                className="rounded-xl bg-learning p-2.5 text-white shadow-lg shadow-learning/20 transition-colors hover:bg-learning-dark disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Send size={18} />
                            </button>
                        </form>
                    </div>
                )}
            </AnimatePresence>

            <button
                onClick={() => setIsOpen(!isOpen)}
                className="group relative z-50 h-16 w-16 overflow-hidden rounded-[1.7rem] border border-white/70 bg-[radial-gradient(circle_at_top_left,_#8af0d4_0%,_#26a69a_35%,_#0f766e_100%)] text-white shadow-xl shadow-learning/30 transition-transform duration-200 hover:-translate-y-0.5"
            >
                <span className="pointer-events-none absolute inset-1 rounded-[1.4rem] border border-white/20 bg-white/5" />
                <span className="pointer-events-none absolute inset-x-3 top-2 h-5 rounded-full bg-white/20 blur-md" />
                {isOpen ? (
                    <span className="relative flex h-full items-center justify-center">
                        <X size={24} />
                    </span>
                ) : (
                    <span className="relative flex h-full items-center justify-center">
                        <Bot size={24} className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.25)]" />
                        <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-300 text-slate-900 shadow-lg shadow-amber-300/40">
                            <Sparkles size={12} />
                        </span>
                    </span>
                )}
            </button>
        </div>
    );
};

export default AiChatAssistant;
