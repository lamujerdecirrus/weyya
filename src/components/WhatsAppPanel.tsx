import { useEffect, useRef } from 'react';
import { MessageCircle, Send } from 'lucide-react';

export interface WhatsAppMessage {
  id: number;
  from: 'bot' | 'user';
  text: string;
  time: string;
}

interface WhatsAppPanelProps {
  messages: WhatsAppMessage[];
}

const WhatsAppPanel = ({ messages }: WhatsAppPanelProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-full max-h-[600px] border border-border rounded-xl overflow-hidden shadow-sm">
      {/* WhatsApp Header */}
      <div className="px-4 py-3 flex items-center gap-3" style={{ background: 'hsl(142, 70%, 30%)' }}>
        <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.18)' }}>
          <MessageCircle className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-white text-sm font-semibold">Terminal Bot</p>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.65)' }}>En línea</p>
        </div>
      </div>

      {/* Chat messages area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ background: 'hsl(30, 12%, 90%)', minHeight: 200 }}>
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground text-xs py-10">
            Los mensajes del bot aparecerán aquí cuando se asigne una operación.
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] px-3 py-2 text-sm shadow-sm ${
                msg.from === 'bot'
                  ? 'rounded-lg rounded-tl-none'
                  : 'rounded-lg rounded-tr-none'
              }`}
              style={{
                background: msg.from === 'bot' ? '#fff' : 'hsl(142, 55%, 85%)',
                color: 'hsl(0, 0%, 12%)',
              }}
            >
              {msg.from === 'bot' && (
                <p className="text-xs font-semibold mb-1" style={{ color: 'hsl(142, 65%, 32%)' }}>Terminal Bot</p>
              )}
              <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
              <p className="text-[10px] text-right mt-1" style={{ color: 'hsl(0, 0%, 55%)' }}>{msg.time}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area (decorative) */}
      <div className="px-3 py-2 flex items-center gap-2" style={{ background: 'hsl(210, 8%, 94%)' }}>
        <div className="flex-1 rounded-full px-4 py-2 text-xs" style={{ background: '#fff', color: 'hsl(0,0%,60%)' }}>
          Escribe un mensaje...
        </div>
        <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'hsl(142, 68%, 32%)' }}>
          <Send className="w-3.5 h-3.5 text-white" />
        </div>
      </div>
    </div>
  );
};

export default WhatsAppPanel;
