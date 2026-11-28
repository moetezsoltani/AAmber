import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Sparkles, Cpu, RefreshCw, Image, Paperclip, Trash2 } from 'lucide-react';
import { translations } from '../data/translations';

interface Message {
  sender: 'user' | 'bot';
  text: string;
  timestamp: Date;
  image?: string; // Client-side base64/data URL for rendering in chat
}

interface AttachedImage {
  data: string;     // base64 encoded string
  mimeType: string; // e.g. "image/jpeg"
  name: string;     // e.g. "motherboard.jpg"
}

interface ChatbotProps {
  language?: 'en' | 'ar';
}

export default function Chatbot({ language = 'en' }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = translations[language];

  // Set initial welcome message depending on language, update when language changes
  useEffect(() => {
    setMessages([
      {
        sender: 'bot',
        text: language === 'ar' 
          ? "مرحباً بك! أنا مساعد بنشمارك-تي الذكي وخبير الأجهزة والتوافق. اسألني أي شيء عن المكونات والترقيات أو الأداء، أو قم برفع صورة لقطع حاسوبك لتحليلها تقنياً وتلقائياً!"
          : "Hello! I'm Benchmark-ia, your expert AI Advisor for Benchmark-T. Ask me about motherboard compatibility, RTX 4090 power supply requirements, or upload an image of a PC part/build for an automated technical analysis!",
        timestamp: new Date()
      }
    ]);
  }, [language]);

  // Auto scroll to bottom when message arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  // Pre-configured helper query chips
  const suggestionChips = language === 'ar' ? [
    "اقترح ملحقات RTX 4090",
    "توافق اللوحة الأم والمعالج",
    "سياسة الشحن لبنشمارك-تي",
    "كيف تعمل نقاط المكافآت؟"
  ] : [
    "Suggest RTX 4090 accessories",
    "AMD vs Intel motherboard socket matching",
    "Verify Benchmark-T shipping policy",
    "How do Reward Points work?"
  ];

  const handleImageUpload = (file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const resultString = reader.result as string;
      const commaIndex = resultString.indexOf(',');
      if (commaIndex !== -1) {
        setAttachedImage({
          data: resultString.substring(commaIndex + 1),
          mimeType: file.type,
          name: file.name
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageUpload(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() && !attachedImage) return;

    const actualText = textToSend.trim() || (language === 'ar' ? "قم بتحليل هذه الصورة المرفقة." : "Analyze this attached component image.");

    // Add user message with image preview if present
    const userMsg: Message = { 
      sender: 'user', 
      text: actualText, 
      timestamp: new Date(),
      image: attachedImage ? `data:${attachedImage.mimeType};base64,${attachedImage.data}` : undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const payload = {
      message: actualText,
      history: messages.slice(1).map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text
      })),
      image: attachedImage ? { data: attachedImage.data, mimeType: attachedImage.mimeType } : undefined
    };

    // Clear attached image
    setAttachedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      // Call secure Express server proxy API
      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('API server returned error');
      }

      const data = await response.json();
      
      const botMsg: Message = {
        sender: 'bot',
        text: data.reply || (language === 'ar' ? "واجهت مشكلة أثناء المعالجة. يرجى المحاولة مرة أخرى." : "I encountered a bottleneck while processing. Please try again."),
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg: Message = {
        sender: 'bot',
        text: language === 'ar'
          ? "مساعد بنشمارك الذكي غير متصل حالياً. يرجى التحقق من اتصالك بالشبكة أو إعداد مفتاح GEMINI_API_KEY الخاص بك."
          : "Benchmark-ia is temporarily offline. Check your network or make sure your GEMINI_API_KEY is configured in your secrets.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 text-left font-sans" id="tech-builder-chatbot">
      
      {/* Floating Action Circle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="h-14 w-14 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white flex items-center justify-center shadow-xl shadow-blue-500/30 hover:scale-105 transition-all cursor-pointer relative animate-pulse"
          id="chatbot-launcher-btn"
          title="Consult Benchmark-ia AI"
        >
          <MessageSquare className="h-6 w-6" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-cyan-500 text-[8px] items-center justify-center font-bold text-white">ia</span>
          </span>
        </button>
      )}

      {/* Expanded Chat Window Card */}
      {isOpen && (
        <div 
          className="w-80 sm:w-96 h-[520px] rounded-3xl border border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0e1712] shadow-2xl overflow-hidden flex flex-col transition-all duration-300 relative"
          id="chatbot-window-panel"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Drag & Drop Overlay */}
          {isDragging && (
            <div className="absolute inset-0 bg-blue-600/15 backdrop-blur-[2px] border-4 border-dashed border-blue-500 rounded-3xl z-40 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
              <div className="p-4 rounded-full bg-white dark:bg-gray-900 shadow-lg text-blue-500 mb-2">
                <Image className="h-8 w-8 animate-bounce" />
              </div>
              <p className="text-sm font-bold text-blue-600 dark:text-cyan-400">
                {language === 'ar' ? 'أفلت صورة جهازك هنا' : 'Drop your hardware image here'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {language === 'ar' ? 'سوف يقوم المساعد بتحليل مواصفاتها' : 'Benchmark-ia will analyze its specifications'}
              </p>
            </div>
          )}

          {/* Header Banner */}
          <div className="px-5 py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-cyan-200" />
              <div>
                <h4 className="font-bold text-sm tracking-tight flex items-center gap-1.5">
                  <span>{t.chatbotTitle}</span>
                  <Sparkles className="h-3 w-3 fill-white text-yellow-300" />
                </h4>
                <p className="text-[10px] text-cyan-100 font-mono">
                  {language === 'ar' ? 'مستشار حاسوب خبير • نشط مباشر' : 'Expert PC Advisor by Benchmark-T • Live'}
                </p>
              </div>
            </div>
            
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-full hover:bg-white/10 transition-colors text-white/80 hover:text-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages Display Board */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 dark:bg-gray-950/20" id="chatbot-board">
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-xs leading-relaxed shadow-sm ${
                    m.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800/60 text-gray-800 dark:text-[#F8FAFC] rounded-tl-none'
                  }`}
                >
                  {m.image && (
                    <div className="mb-2 max-w-full overflow-hidden rounded-lg border border-gray-100 dark:border-gray-800">
                      <img 
                        src={m.image} 
                        alt="Attached file preview" 
                        className="max-h-40 w-full object-cover" 
                      />
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
                <span className="text-[9px] text-gray-400 font-mono mt-1 px-1">
                  {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {/* Simulated Typing loader */}
            {isLoading && (
              <div className="flex items-center gap-2 pl-2 animate-pulse">
                <RefreshCw className="h-3.5 w-3.5 text-blue-500 animate-spin" />
                <span className="text-[10px] text-gray-400 font-mono">
                  {language === 'ar' ? 'المساعد يقوم بالتحليل حالياً...' : 'Benchmark-ia is analyzing...'}
                </span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick chip queries panel */}
          {messages.length === 1 && !attachedImage && (
            <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900/30 border-t border-gray-150 dark:border-gray-800/40 shrink-0">
              <span className="text-[9px] text-gray-400 font-mono uppercase block mb-1.5">
                {language === 'ar' ? 'أسئلة شائعة وسريعة' : 'Common Quick Questions'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {suggestionChips.map(chip => (
                  <button
                    key={chip}
                    onClick={() => handleSendMessage(chip)}
                    className="text-[10px] px-2.5 py-1 rounded-full bg-white dark:bg-[#0e1712] hover:bg-blue-50 dark:hover:bg-cyan-950/20 text-gray-600 dark:text-cyan-400 border border-gray-200 dark:border-gray-800 transition-all text-left truncate max-w-full cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Attached Image Preview bar */}
          {attachedImage && (
            <div className="px-4 py-2 bg-blue-50/50 dark:bg-blue-950/20 border-t border-gray-250 dark:border-gray-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="h-8 w-8 rounded bg-gray-100 overflow-hidden shrink-0 border border-gray-200">
                  <img src={`data:${attachedImage.mimeType};base64,${attachedImage.data}`} alt="Attached thumbnail" className="h-full w-full object-cover" />
                </div>
                <span className="text-[10px] text-gray-600 dark:text-cyan-400 truncate font-mono max-w-[200px]">
                  {attachedImage.name}
                </span>
              </div>
              <button 
                onClick={() => setAttachedImage(null)}
                className="text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50/50 dark:hover:bg-red-950/10 cursor-pointer"
                title="Remove image"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Form input console */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(input);
            }} 
            className="p-3 border-t border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0e1712] flex gap-2 shrink-0 items-center"
          >
            {/* Hidden Input File */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageChange} 
              accept="image/*" 
              className="hidden" 
            />

            {/* Upload Button */}
            <button
              type="button"
              onClick={triggerFileInput}
              disabled={isLoading}
              className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 dark:bg-gray-950 dark:hover:bg-gray-900 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-800 flex items-center justify-center cursor-pointer hover:text-blue-600 transition-colors shrink-0"
              title="Import hardware image for AI analysis"
            >
              <Paperclip className="h-4.5 w-4.5" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder={attachedImage ? (language === 'ar' ? "أضف تعليقاً على الصورة..." : "Add comments about image...") : t.chatbotPlaceholder}
              className="flex-1 px-3 py-2.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={isLoading || (!input.trim() && !attachedImage)}
              className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
              id="chatbot-submit-btn"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

        </div>
      )}

    </div>
  );
}

