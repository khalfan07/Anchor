
import React, { useState, useEffect } from 'react';
import { Personality, Message, PERSONALITIES, VALID_INPUT_PATTERN } from './types';
import { GoogleGenAI } from '@google/genai';
import ChatWindow from './components/ChatWindow';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import VoiceInterface from './components/VoiceInterface';

const App: React.FC = () => {
  const [selectedPersonality, setSelectedPersonality] = useState<Personality>('SAIF');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    const config = PERSONALITIES[selectedPersonality];
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: config.greeting,
        timestamp: new Date()
      }
    ]);
  }, [selectedPersonality]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    // التحقق النهائي قبل الإرسال البرمجي
    if (!VALID_INPUT_PATTERN.test(text)) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'عذراً، يرجى التأكد من أن الرسالة تحتوي على أحرف وأرقام ورموز الترقيم الأساسية فقط ليتمكن النظام من معالجتها بدقة جمركية.',
        timestamp: new Date()
      }]);
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const config = PERSONALITIES[selectedPersonality];
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: text,
        config: {
          systemInstruction: config.systemInstruction,
          temperature: 0.3,
        },
      });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text || 'عذراً، لم أستطع مراجعة الأنظمة حالياً. يرجى المحاولة لاحقاً.',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('API Error:', error);
      setMessages(prev => [...prev, {
        id: 'error',
        role: 'assistant',
        content: 'حصل خطأ في الاتصال بالمرجع الذكي، يرجى المحاولة مرة ثانية.',
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans select-none tracking-tight">
      <Sidebar 
        currentPersonality={selectedPersonality} 
        onSwitchPersonality={setSelectedPersonality}
        messages={messages}
      />

      <div className="flex-1 flex flex-col h-full relative">
        <Header 
          personality={PERSONALITIES[selectedPersonality]} 
          onToggleVoice={() => setIsVoiceMode(!isVoiceMode)}
          isVoiceMode={isVoiceMode}
          messages={messages}
        />
        
        <main className="flex-1 overflow-hidden relative flex flex-col">
          {isVoiceMode ? (
            <VoiceInterface 
              personality={PERSONALITIES[selectedPersonality]} 
              onClose={() => setIsVoiceMode(false)}
            />
          ) : (
            <ChatWindow 
              messages={messages} 
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              personality={PERSONALITIES[selectedPersonality]}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
