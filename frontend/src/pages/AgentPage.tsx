import React, { useState, useRef, useEffect } from 'react';
import { HiSparkles } from 'react-icons/hi2';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  command?: string;
}

const AgentPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
    };

    setMessages([...messages, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Get token if logged in
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Call backend API
      const response = await fetch('http://localhost:8000/execute', {
        method: 'POST',
        headers,
        body: JSON.stringify({ command: input }),
      });

      const data = await response.json();

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.output || 'Command executed',
        command: data.bash_command,  // Changed from 'command' to 'bash_command'
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Error: Could not connect to backend. Make sure it\'s running on port 8000.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 max-w-4xl w-full mx-auto">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 mt-20">
            <div className="flex justify-center mb-4">
              <HiSparkles size={48} className="text-green-500" />
            </div>
            <p className="text-xl mb-4 font-semibold text-white">Welcome to Network AI Agent!</p>
            <p className="text-lg">Type a command like "Show me disk usage" to get started</p>
            <div className="mt-8 space-y-2">
              <p className="text-sm text-gray-500">Try these examples:</p>
              <div className="flex flex-wrap justify-center gap-2 mt-3">
                <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">Show disk usage</span>
                <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">List processes</span>
                <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">Check memory</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-lg p-4 border ${
                    msg.role === 'user'
                      ? 'bg-green-500 text-black border-green-400'
                      : 'bg-gray-900 text-white border-green-500/30'
                  }`}
                >
                  {msg.command && (
                    <div className="bg-black/50 p-2 rounded mb-2 font-mono text-sm text-green-400 border border-green-500/30">
                      $ {msg.command}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-900 border border-green-500/30 rounded-lg p-4">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="border-t border-green-500/20 bg-black/80 p-4">
        <div className="max-w-4xl w-full mx-auto">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a command... (e.g., 'Show me disk usage')"
              className="flex-1 bg-gray-900 border border-green-500/30 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-green-500 text-black px-6 py-3 rounded-lg font-medium hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AgentPage;

