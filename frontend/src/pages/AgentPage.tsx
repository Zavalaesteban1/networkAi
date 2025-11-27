import React, { useState, useRef, useEffect } from 'react';
import { HiSparkles } from 'react-icons/hi2';
import { HiPencil, HiTrash, HiDotsVertical } from 'react-icons/hi';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  command?: string;
}

interface SavedSession {
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

const AgentPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);
  const [showSidebar, setShowSidebar] = useState(true);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [renamingSession, setRenamingSession] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (openDropdown) {
        setOpenDropdown(null);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdown]);

  // Load saved sessions with caching
  const loadSavedSessions = async (forceRefresh: boolean = false) => {
    // Check cache first (cache for 30 seconds)
    const cacheKey = 'sessions_cache';
    const cacheTimeKey = 'sessions_cache_time';
    const cacheTime = localStorage.getItem(cacheTimeKey);
    const cachedData = localStorage.getItem(cacheKey);
    
    const now = Date.now();
    const isCacheValid = cacheTime && cachedData && (now - parseInt(cacheTime)) < 30000; // 30 second cache
    
    if (!forceRefresh && isCacheValid) {
      setSavedSessions(JSON.parse(cachedData));
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:8000/sessions', {
        headers
      });
      
      if (response.ok) {
        const data = await response.json();
        setSavedSessions(data.sessions);
        // Update cache
        localStorage.setItem(cacheKey, JSON.stringify(data.sessions));
        localStorage.setItem(cacheTimeKey, now.toString());
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  // Load a specific conversation
  const loadConversation = async (session_id: string) => {
    try {
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:8000/history/${session_id}`, {
        headers
      });
      
      if (response.ok) {
        const data = await response.json();
        
        // Convert database format to message format
        const loadedMessages: Message[] = [];
        data.conversations.forEach((conv: any) => {
          if (conv.natural_language) {
            loadedMessages.push({
              role: 'user',
              content: conv.natural_language
            });
          }
          if (conv.bash_command || conv.output) {
            loadedMessages.push({
              role: 'assistant',
              content: conv.output || 'Command executed',
              command: conv.bash_command
            });
          }
        });
        
        setMessages(loadedMessages);
        setSessionId(session_id);
        localStorage.setItem('current_session_id', session_id);
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  };

  // Initialize or retrieve session ID and load conversation
  useEffect(() => {
    let currentSessionId = localStorage.getItem('current_session_id');
    if (!currentSessionId) {
      currentSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('current_session_id', currentSessionId);
    }
    setSessionId(currentSessionId);
    loadSavedSessions();
    
    // Load existing conversation if session has messages
    if (currentSessionId) {
      loadConversation(currentSessionId);
    }
  }, []);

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

      // Call backend API with session ID for conversation continuity
      const response = await fetch('http://localhost:8000/execute', {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          command: input,
          session_id: sessionId 
        }),
      });

      const data = await response.json();

      // Combine output and error for display
      let content = data.output || '';
      if (data.error) {
        content = content ? `${content}\n\nError: ${data.error}` : data.error;
      }
      if (!content) {
        content = 'Command executed (no output)';
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: content,
        command: data.bash_command,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      
      // Refresh saved sessions list (force refresh to show new data)
      loadSavedSessions(true);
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

  const handleNewChat = () => {
    // Generate new session ID
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('current_session_id', newSessionId);
    setSessionId(newSessionId);
    setMessages([]);
    // No need to refresh sessions immediately - will refresh when first message is sent
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('current_session_id');
    window.location.href = '/';
  };

  const handleDeleteSession = async (session_id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!window.confirm('Delete this conversation? This cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:8000/sessions/${session_id}`, {
        method: 'DELETE',
        headers
      });
      
      if (response.ok) {
        // If we deleted the current session, start a new one
        if (session_id === sessionId) {
          handleNewChat();
        }
        // Refresh the sessions list (force refresh after deletion)
        loadSavedSessions(true);
        setOpenDropdown(null);
      }
    } catch (error) {
      console.error('Error deleting session:', error);
      alert('Failed to delete conversation');
    }
  };

  const handleRenameSession = async (session_id: string, newTitle: string) => {
    if (!newTitle.trim()) {
      setRenamingSession(null);
      setRenameValue('');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:8000/sessions/${session_id}/title`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ title: newTitle.trim() })
      });
      
      if (response.ok) {
        // Update local state
        setSavedSessions(savedSessions.map(session => 
          session.session_id === session_id 
            ? { ...session, title: newTitle.trim() }
            : session
        ));
        setRenamingSession(null);
        setRenameValue('');
        setOpenDropdown(null);
      } else {
        alert('Failed to rename conversation');
      }
    } catch (error) {
      console.error('Error renaming session:', error);
      alert('Failed to rename conversation');
    }
  };

  const startRename = (session: SavedSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingSession(session.session_id);
    setRenameValue(session.title);
    setOpenDropdown(null);
  };

  return (
    <div className="h-screen bg-black flex overflow-hidden">
      {/* Sidebar - Saved Conversations */}
      <div className={`${showSidebar ? 'w-80' : 'w-0'} h-full border-r border-green-500/20 bg-gray-950 flex flex-col transition-all duration-300 overflow-hidden`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-green-500/20">
          <button
            onClick={handleNewChat}
            className="w-full px-4 py-3 bg-green-500 text-black rounded-lg hover:bg-green-400 transition font-medium flex items-center justify-center gap-2"
          >
            <span>+</span> New Chat
          </button>
        </div>

        {/* Saved Sessions List */}
        <div className="flex-1 overflow-y-auto p-2">
          {savedSessions.length === 0 ? (
            <div className="text-center text-gray-500 text-sm mt-4">
              No saved conversations yet
            </div>
          ) : (
            savedSessions.map((session) => (
              <div
                key={session.session_id}
                className={`relative group rounded-lg mb-2 transition ${
                  session.session_id === sessionId
                    ? 'bg-green-500/20 border border-green-500/50'
                    : 'hover:bg-gray-900 border border-transparent'
                }`}
              >
                {renamingSession === session.session_id ? (
                  <div className="p-3">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleRenameSession(session.session_id, renameValue);
                        } else if (e.key === 'Escape') {
                          setRenamingSession(null);
                          setRenameValue('');
                        }
                      }}
                      onBlur={() => {
                        if (renameValue.trim()) {
                          handleRenameSession(session.session_id, renameValue);
                        } else {
                          setRenamingSession(null);
                        }
                      }}
                      className="w-full bg-gray-800 border border-green-500/30 rounded px-2 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      autoFocus
                    />
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => loadConversation(session.session_id)}
                      className="w-full text-left p-3 pr-10"
                    >
                      <div className="text-white text-sm font-medium truncate">
                        {session.title}
                      </div>
                      <div className="text-gray-500 text-xs mt-1">
                        {new Date(session.updated_at).toLocaleDateString()} • {session.message_count} messages
                      </div>
                    </button>
                    
                    {/* 3-Dot Menu Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenDropdown(openDropdown === session.session_id ? null : session.session_id);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded hover:bg-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <HiDotsVertical className="text-gray-400 w-4 h-4" />
                    </button>

                    {/* Dropdown Menu */}
                    {openDropdown === session.session_id && (
                      <div className="absolute right-2 top-12 bg-gray-800 border border-green-500/30 rounded-lg shadow-lg z-10 py-1 min-w-[150px]">
                        <button
                          onClick={(e) => startRename(session, e)}
                          className="w-full text-left px-4 py-2 text-sm text-white hover:bg-gray-700 flex items-center gap-2"
                        >
                          <HiPencil className="w-4 h-4" />
                          Rename
                        </button>
                        <button
                          onClick={(e) => handleDeleteSession(session.session_id, e)}
                          className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-gray-700 flex items-center gap-2"
                        >
                          <HiTrash className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-green-500/20">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 text-sm border border-green-500/30 text-green-500 rounded-lg hover:bg-green-500/10 transition"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 h-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="border-b border-green-500/20 bg-black/80 p-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="p-2 hover:bg-gray-900 rounded-lg transition"
              >
                <div className="w-5 h-5 flex flex-col justify-center gap-1">
                  <div className="w-full h-0.5 bg-green-500"></div>
                  <div className="w-full h-0.5 bg-green-500"></div>
                  <div className="w-full h-0.5 bg-green-500"></div>
                </div>
              </button>
              <h1 className="text-xl font-bold text-green-500">Network AI Agent</h1>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 w-full">
          <div className="max-w-4xl mx-auto">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 mt-20">
            <div className="flex justify-center mb-4">
              <HiSparkles size={48} className="text-green-500" />
            </div>
            <p className="text-xl mb-4 font-semibold text-white">Welcome to Network AI Agent</p>
            <p className="text-lg">Type a command to get started</p>
            <div className="mt-8 space-y-2">
              <p className="text-sm text-gray-500">Example commands:</p>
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
    </div>
  );
};

export default AgentPage;

