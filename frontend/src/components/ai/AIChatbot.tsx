import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Bot, User, CornerDownLeft, Sparkles, RefreshCw } from 'lucide-react';
import { complaintService } from '../../services/api';

interface Message {
  sender: 'ai' | 'user';
  text: string;
  timestamp: Date;
}

export const AIChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: 'Hello! I am your Smart City AI Assistant. How can I help you today? You can ask me about grievance statuses, ward zones, or safety policies.',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const quickQuestions = [
    'How do I report an issue?',
    'What is a Safety Emergency?',
    'Check SCM Demo Status',
    'AI Categorization Details'
  ];

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: Message = {
      sender: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Simulate AI response delay
    setTimeout(async () => {
      let replyText = "I'm analyzing your request. For civic reporting rules, please register or login as a citizen to file complaints. Our AI model will automatically check duplicates and severity indices.";

      const normalized = textToSend.toLowerCase();

      if (normalized.includes('report') || normalized.includes('how to')) {
        replyText = 'To report a civic issue:\n1. Log in to your Citizen Account.\n2. Fill out the 6-Step Submission Wizard.\n3. Pin the location on our Leaflet Map.\n4. Upload before-images. Our Gemini AI engine will parse the details and dispatch responders.';
      } else if (normalized.includes('emergency') || normalized.includes('safety')) {
        replyText = 'Safety Emergency flags should be used for immediate community hazards like active flooding, live electric wires, or collapsed roads. These complaints bypass standard response queues and trigger an automated push notification to responders.';
      } else if (normalized.includes('scm') || normalized.includes('status') || normalized.includes('track')) {
        replyText = 'To check a complaint status, navigate to the Tracking Page by clicking the tracking option in your history panel, or enter the ID in the search filter bar on your dashboard.';
      } else if (normalized.includes('category') || normalized.includes('duplicate')) {
        replyText = 'Our AI Duplicate Engine checks GPS proximity (within 100 meters) and description keyword matches to flag active duplicate incidents. This prevents duplicate dispatch of field responders.';
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: replyText,
          timestamp: new Date()
        }
      ]);
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9998]">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full bg-gradient-to-tr from-govblue-600 to-sky-500 hover:from-govblue-700 hover:to-sky-600 text-white shadow-2xl flex items-center justify-center transition-all hover:scale-115 animate-bounce"
          title="Open Smart City AI Assistant"
          aria-label="Open AI chatbot"
        >
          <Bot className="w-7 h-7" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-sky-500 text-[8px] font-bold text-white items-center justify-center">AI</span>
          </span>
        </button>
      )}

      {/* Chat Drawer Panel */}
      {isOpen && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-80 sm:w-96 h-[480px] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-in">
          {/* Header */}
          <div className="bg-gradient-to-r from-govblue-900 to-govblue-800 p-4 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="w-5 h-5 text-sky-400" />
              <div>
                <h4 className="text-xs font-bold font-display">City Copilot AI</h4>
                <span className="text-[9px] text-slate-300 font-medium">Active Assistant Engine</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Close Assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50 dark:bg-slate-950/40">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`p-1.5 rounded-lg flex-shrink-0 ${
                  m.sender === 'user' ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}>
                  {m.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-govblue-600 dark:text-sky-400" />}
                </div>
                <div className={`p-3 rounded-2xl text-xs max-w-[75%] leading-relaxed ${
                  m.sender === 'user' 
                    ? 'bg-sky-600 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none shadow-sm'
                }`}>
                  <p className="whitespace-pre-line">{m.text}</p>
                  <span className={`text-[8px] mt-1 block text-right ${m.sender === 'user' ? 'text-sky-200' : 'text-slate-400'}`}>
                    {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-slate-400 text-xs italic">
                <RefreshCw className="w-3 h-3 animate-spin text-sky-500" />
                <span>AI typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestion tags */}
          <div className="p-2 border-t border-slate-100 dark:border-slate-800 flex gap-1.5 overflow-x-auto whitespace-nowrap bg-white dark:bg-slate-900 scrollbar-none">
            {quickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q)}
                className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-850 border border-slate-200/60 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded-full transition-colors flex items-center space-x-0.5"
              >
                <Sparkles className="w-2.5 h-2.5 text-sky-500" />
                <span>{q}</span>
              </button>
            ))}
          </div>

          {/* Input field */}
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center space-x-2"
          >
            <input
              type="text"
              placeholder="Ask anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 bg-govblue-600 text-white hover:bg-govblue-500 disabled:opacity-40 rounded-xl shadow-md transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
