/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, Brain, HelpCircle, Loader, MessageSquare } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function SanyaAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      content: `Assalamu'alaikum! Saya **Sanya**, konsultan pakar keuangan SAK ETAP khusus Biro Perjalanan Umroh dan Wisata Anda. 🕌
      
Silakan tanyakan hal-hal terkait standar pencatatan akuntansi syariah, ketentuan PSAK/SAK ETAP, pengakuan pendapatan visa/tiket, atau perhitungan pajak jasa keagamaan!`
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Quick preset questions spécifiques block
  const presetQuestions = [
    'Bagaimana pengakuan DP / Booking fee Umroh?',
    'Bagaimana penandingan sisa block-seat pesawat?',
    'Kapan biro sah mengakui beban visa jemaah?',
    'Bagaimana PPN 1.1% pada tiket jasa umroh?'
  ];

  useEffect(() => {
    // Scroll logs elegantly
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const triggerSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `chat-usr-${Date.now()}`,
      role: 'user',
      content: text
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: text,
          history
        })
      });

      const data = await response.json();
      
      const assistantMsg: ChatMessage = {
        id: `chat-ast-${Date.now()}`,
        role: 'assistant',
        content: data.answer
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `chat-err-${Date.now()}`,
          role: 'assistant',
          content: 'Mohon maaf, terjadi kendala saat merespon pertanyaan Anda. Silakan coba kembali sesaat lagi.'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const parseRichMarkdown = (content: string) => {
    // Process markdown lists, boldings, and newlines beautifully and carefully avoiding external heavy packages
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      let segment = line;
      
      // Look for list items
      const isListItem = segment.trim().startsWith('-') || segment.trim().match(/^\d+\./);
      
      // Parse strong tags **bold**
      const boldSegments = segment.split('**');
      const childrenNodes = boldSegments.map((part, pIdx) => {
        if (pIdx % 2 === 1) {
          return <strong key={pIdx} className="font-bold text-slate-900">{part}</strong>;
        }
        return part;
      });

      return (
        <p key={idx} className={`leading-relaxed text-sm text-slate-700 font-sans ${isListItem ? 'pl-4 py-0.5' : 'mb-2.5'}`}>
          {isListItem && <span className="text-emerald-500 font-semibold mr-1.5">•</span>}
          {childrenNodes}
        </p>
      );
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[600px]">
      {/* Bot Chat Header */}
      <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center font-bold text-lg text-white font-sans">
              SY
            </div>
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse"></span>
          </div>
          <div>
            <h3 className="font-semibold text-sm leading-none flex items-center gap-1.5">
              Sanya <span className="bg-emerald-500/20 text-emerald-400 text-[9px] font-bold px-1.5 py-0.5 rounded">Konsultan SAK ETAP AI</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1 font-sans">Mutlak & Kepatuhan Keuangan Umroh Bergaransi</p>
          </div>
        </div>
        <div className="p-2 bg-slate-800 text-slate-300 rounded-lg">
          <Brain className="h-4 w-4 text-emerald-500" />
        </div>
      </div>

      {/* Preset Fast Questions */}
      <div className="bg-slate-50 border-b border-slate-100 p-3 flex flex-wrap gap-2">
        <span className="text-[11px] font-semibold text-slate-450 uppercase tracking-wide self-center flex items-center gap-1">
          <HelpCircle className="h-3.5 w-3.5" /> Konsultasi Kilat:
        </span>
        {presetQuestions.map((q, id) => (
          <button
            key={id}
            onClick={() => triggerSendMessage(q)}
            disabled={isLoading}
            className="bg-white hover:bg-emerald-50/50 hover:border-emerald-200 border border-slate-200 text-[11px] font-medium text-slate-650 px-2.5 py-1 rounded-xl transition cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat logs screen */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}>
            {/* Avatar */}
            <div className={`h-8 w-8 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${m.role === 'user' ? 'bg-slate-900 text-white' : 'bg-emerald-600 text-white'}`}>
              {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            {/* Content body */}
            <div className={`p-4 rounded-2xl border ${
              m.role === 'user' ? 'bg-slate-900 text-slate-100 border-slate-800 rounded-tr-none' : 'bg-white text-slate-800 border-slate-200/80 rounded-tl-none shadow-sm'
            }`}>
              {m.role === 'user' ? (
                <p className="text-sm font-medium font-sans leading-relaxed">{m.content}</p>
              ) : (
                <div className="prose prose-sm max-w-none prose-slate">
                  {parseRichMarkdown(m.content)}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="h-8 w-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 rounded-tl-none shadow-sm flex items-center gap-2 text-xs text-slate-400 font-medium">
              <Loader className="h-4 w-4 animate-spin text-emerald-600" />
                Sanya sedang menyusun analisis standar akuntansi...
            </div>
          </div>
        )}
      </div>

      {/* Chat bottom input tool */}
      <div className="border-t border-slate-150 p-3 bg-white flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') triggerSendMessage(inputText);
          }}
          disabled={isLoading}
          placeholder="Ketik topik keuangan disini (contoh: Pajak visa, Voyage complete...)"
          className="flex-1 text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500/20 disabled:bg-slate-5 w-full cursor-text"
        />
        <button
          onClick={() => triggerSendMessage(inputText)}
          disabled={isLoading || !inputText.trim()}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white p-3 rounded-xl transition shadow-sm cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
