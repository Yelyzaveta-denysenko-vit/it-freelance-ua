import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import { format } from 'date-fns';

interface Message { id: string; content: string; senderId: string; createdAt: string; sender: { name: string; avatar?: string } }
interface Chat { id: string; order: { id: string; title: string }; client: { id: string; name: string; avatar?: string }; freelancer: { id: string; name: string; avatar?: string }; messages: Message[]; _count: { messages: number } }

export const ChatsPage = () => {
  const { user, accessToken } = useAuthStore();
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chats
  useEffect(() => {
    api.get('/chats').then(r => setChats(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Socket.io
  useEffect(() => {
    const s = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000', {
      auth: { token: accessToken },
    });
    setSocket(s);

    s.on('new_message', (msg: Message) => {
      setMessages(prev => [...prev, msg]);
    });
    s.on('user_typing', () => setIsTyping(true));
    s.on('user_stop_typing', () => setIsTyping(false));

    return () => { s.disconnect(); };
  }, [accessToken]);

  // Load messages when chat selected
  const selectChat = async (chat: Chat) => {
    setActiveChat(chat);
    socket?.emit('join_chat', chat.id);
    const r = await api.get(`/chats/${chat.id}/messages`);
    setMessages(r.data.messages);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim() || !activeChat || !socket) return;
    socket.emit('send_message', { chatId: activeChat.id, content: newMessage });
    setNewMessage('');
    socket.emit('stop_typing', activeChat.id);
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    if (activeChat) socket?.emit('typing', activeChat.id);
  };

  const getPartner = (chat: Chat) =>
    user?.id === chat.client.id ? chat.freelancer : chat.client;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 h-[calc(100vh-120px)]">
      <div className="bg-white rounded-2xl border border-gray-100 h-full flex overflow-hidden">
        {/* Chat list */}
        <div className="w-72 border-r border-gray-100 flex flex-col">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">Повідомлення</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="animate-pulse h-16 bg-gray-50 rounded-xl" />)}</div>
            ) : chats.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">Немає розмов</div>
            ) : chats.map(chat => {
              const partner = getPartner(chat);
              const last = chat.messages[0];
              return (
                <button key={chat.id} onClick={() => selectChat(chat)}
                  className={`w-full p-4 text-left hover:bg-gray-50 transition-colors border-b border-gray-50 ${activeChat?.id === chat.id ? 'bg-purple-50' : ''}`}>
                  <div className="flex items-center gap-3">
                    {partner.avatar
                      ? <img src={partner.avatar} className="w-10 h-10 rounded-full shrink-0" />
                      : <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center shrink-0 text-purple-600 font-bold">{partner.name[0]}</div>}
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 text-sm truncate">{partner.name}</div>
                      <div className="text-xs text-gray-400 truncate">{chat.order.title}</div>
                      {last && <div className="text-xs text-gray-400 truncate">{last.content}</div>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Message area */}
        {activeChat ? (
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-100 flex items-center gap-3">
              {(() => { const p = getPartner(activeChat);
                return p.avatar
                  ? <img src={p.avatar} className="w-9 h-9 rounded-full" />
                  : <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">{p.name[0]}</div>;
              })()}
              <div>
                <div className="font-semibold text-gray-900 text-sm">{getPartner(activeChat).name}</div>
                <div className="text-xs text-gray-400">{activeChat.order.title}</div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map(msg => {
                const isMe = msg.senderId === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                      isMe ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                      <p>{msg.content}</p>
                      <p className={`text-xs mt-1 ${isMe ? 'text-purple-200' : 'text-gray-400'}`}>
                        {format(new Date(msg.createdAt), 'HH:mm')}
                      </p>
                    </div>
                  </div>
                );
              })}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-2 rounded-2xl text-sm text-gray-500 italic">друкує...</div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-100">
              <div className="flex gap-3">
                <input value={newMessage} onChange={handleTyping}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Написати повідомлення..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                <button onClick={sendMessage} disabled={!newMessage.trim()}
                  className="bg-purple-600 text-white px-4 py-3 rounded-xl hover:bg-purple-700 disabled:opacity-50 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <div className="text-5xl mb-3">💬</div>
              <p>Оберіть розмову</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
