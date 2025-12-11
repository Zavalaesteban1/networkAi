import React, { useState, useRef, useEffect } from 'react';
import { HiSparkles } from 'react-icons/hi2';
import { HiPencil, HiTrash, HiDotsVertical, HiChevronDown, HiChatAlt2 } from 'react-icons/hi';
import { FiServer } from 'react-icons/fi';
import { API_URL } from '../config';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  command?: string;
  isConversation?: boolean;  // True if this is a conversational response (no command)
}

interface SavedSession {
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

interface VM {
  id: number;
  name: string;
  host: string;
  port: number;
  username: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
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
  const [vms, setVms] = useState<VM[]>([]);
  const [selectedVM, setSelectedVM] = useState<number | null>(null);
  const [showVMDropdown, setShowVMDropdown] = useState(false);
  const vmDropdownRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Multi-VM execution state
  const [multiVMMode, setMultiVMMode] = useState(false);
  const [selectedVMs, setSelectedVMs] = useState<number[]>([]);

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
      
      // Close VM dropdown if clicking outside
      if (showVMDropdown && vmDropdownRef.current && !vmDropdownRef.current.contains(e.target as Node)) {
        setShowVMDropdown(false);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdown, showVMDropdown]);

  // Load saved sessions with caching - filtered by current VM
  const loadSavedSessions = async (forceRefresh: boolean = false) => {
    if (selectedVM === null) return; // Don't load sessions if no VM selected
    
    // Check cache first (cache for 30 seconds per VM)
    const cacheKey = `sessions_cache_vm_${selectedVM}`;
    const cacheTimeKey = `sessions_cache_time_vm_${selectedVM}`;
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

      // Filter sessions by current VM
      const url = `${API_URL}/sessions?vm_id=${selectedVM}`;
      const response = await fetch(url, {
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

  // Load a specific conversation for the current VM
  const loadConversation = async (session_id: string) => {
    try {
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Add vm_id as query parameter to filter history by VM
      const url = selectedVM 
        ? `${API_URL}/history/${session_id}?vm_id=${selectedVM}`
        : `${API_URL}/history/${session_id}`;

      const response = await fetch(url, {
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
            // Detect if this is a conversation (status = "conversation" or no bash_command)
            const isConversation = conv.status === 'conversation' || !conv.bash_command;
            
            loadedMessages.push({
              role: 'assistant',
              content: conv.output || 'Command executed',
              command: conv.bash_command || undefined,
              isConversation: isConversation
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

  // Load available VMs
  const loadVMs = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_URL}/vms`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setVms(data.vms);
        
        // Auto-select default VM
        const defaultVM = data.vms.find((vm: VM) => vm.is_default);
        if (defaultVM) {
          setSelectedVM(defaultVM.id);
        } else if (data.vms.length > 0) {
          setSelectedVM(data.vms[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading VMs:', error);
    }
  };

  // Initialize VMs on mount
  useEffect(() => {
    loadVMs();
    // Note: loadSavedSessions will be called when selectedVM is set
  }, []);

  // When VM changes, load or create session for that VM
  useEffect(() => {
    if (selectedVM === null) return;

    // Clear messages when switching VMs
    setMessages([]);

    // Get or create session ID specific to this VM
    const vmSessionKey = `session_vm_${selectedVM}`;
    let currentSessionId = localStorage.getItem(vmSessionKey);
    
    if (!currentSessionId) {
      // Create new session for this VM
      currentSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem(vmSessionKey, currentSessionId);
    }
    
    setSessionId(currentSessionId);
    
    // Load existing conversation for this VM's session
    loadConversation(currentSessionId);
    
    // Load saved sessions for this VM
    loadSavedSessions(true);
  }, [selectedVM]);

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

      // Multi-VM execution
      if (multiVMMode && selectedVMs.length > 0) {
        const response = await fetch(`${API_URL}/execute-multi`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            command: input,
            vm_ids: selectedVMs,
            session_id: sessionId
          }),
        });

        const data = await response.json();

        if (data.mode === 'conversation') {
          const assistantMessage: Message = {
            role: 'assistant',
            content: data.response,
            isConversation: true,
          };
          setMessages((prev) => [...prev, assistantMessage]);
        } else {
          // Show multi-VM results - clean terminal style
          const results = data.results || [];
          let combinedContent = '';

          results.forEach((result: any, index: number) => {
            // VM header
            combinedContent += `[${result.vm_name}]\n`;
            combinedContent += `$ ${data.bash_command}\n\n`;
            
            // Output
            if (result.output) {
              combinedContent += result.output.trim();
            }
            if (result.error) {
              combinedContent += `\nError: ${result.error}`;
            }
            if (!result.output && !result.error) {
              combinedContent += '(No output)';
            }
            
            // Separator between VMs
            if (index < results.length - 1) {
              combinedContent += `\n\n`;
            }
          });

          const assistantMessage: Message = {
            role: 'assistant',
            content: combinedContent,
            command: data.bash_command,
            isConversation: false,
          };
          setMessages((prev) => [...prev, assistantMessage]);
        }
      } else {
        // Single VM execution (original logic)
        const response = await fetch(`${API_URL}/execute`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ 
            command: input,
            session_id: sessionId,
            vm_id: selectedVM
          }),
        });

        const data = await response.json();

        // Detect if this is a conversation or command execution
        const isConversation = data.status === 'conversation' || !data.bash_command;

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
          command: data.bash_command || undefined,
          isConversation: isConversation,
        };

        setMessages((prev) => [...prev, assistantMessage]);
      }
      
      // Refresh saved sessions list (force refresh to show new data)
      if (!multiVMMode) {
        loadSavedSessions(true);
      }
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
    if (selectedVM === null) return;
    
    // Generate new session ID for current VM
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const vmSessionKey = `session_vm_${selectedVM}`;
    localStorage.setItem(vmSessionKey, newSessionId);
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

      const response = await fetch(`${API_URL}/sessions/${session_id}`, {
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

      const response = await fetch(`${API_URL}/sessions/${session_id}/title`, {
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
            
            {/* VM Selector - Custom Dropdown */}
            <div className="flex items-center gap-3">
              {vms.length > 0 && (
                <div className="relative" ref={vmDropdownRef}>
                  <button
                    onClick={() => setShowVMDropdown(!showVMDropdown)}
                    className="flex items-center gap-2 bg-gray-900 border border-green-500/30 text-white rounded-lg px-3 py-2 text-sm hover:border-green-500 transition"
                  >
                    <FiServer className="text-green-500" />
                    <span>
                      {vms.find(vm => vm.id === selectedVM)?.name || 'Select VM'}
                    </span>
                    <HiChevronDown className={`text-green-500 transition-transform ${showVMDropdown ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Custom Dropdown Menu */}
                  {showVMDropdown && (
                    <div className="absolute right-0 top-full mt-2 bg-gray-800 border border-green-500/30 rounded-lg shadow-lg z-50 min-w-[250px] max-h-[400px] overflow-y-auto">
                      {vms.map((vm) => (
                        <button
                          key={vm.id}
                          onClick={() => {
                            setSelectedVM(vm.id);
                            setShowVMDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition flex items-start gap-3 border-b border-green-500/10 last:border-b-0 ${
                            vm.id === selectedVM ? 'bg-green-500/20' : ''
                          }`}
                        >
                          <FiServer className={`mt-1 ${vm.id === selectedVM ? 'text-green-400' : 'text-gray-400'}`} />
                          <div className="flex-1">
                            <div className={`font-medium ${vm.id === selectedVM ? 'text-green-400' : 'text-white'}`}>
                              {vm.name}
                              {vm.is_default && (
                                <span className="ml-2 text-xs bg-green-500 text-black px-2 py-0.5 rounded">DEFAULT</span>
                              )}
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              {vm.host}:{vm.port} • {vm.username}
                            </div>
                          </div>
                          {vm.id === selectedVM && (
                            <div className="text-green-400 mt-1">✓</div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {vms.length === 0 && (
                <a
                  href="/dashboard/vm-setup"
                  className="text-sm text-yellow-500 border border-yellow-500/30 px-3 py-2 rounded-lg hover:bg-yellow-500/10 transition"
                >
                  ⚠️ No VMs configured - Add one
                </a>
              )}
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
            <p className="text-lg">Execute commands or have conversations with AI</p>
            <div className="mt-8 space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-2">Execute commands:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">Show disk usage</span>
                  <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">List processes</span>
                  <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">Check memory</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-2">Ask questions:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">What does this mean?</span>
                  <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">Why is that high?</span>
                  <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-sm text-green-500">Explain this</span>
                </div>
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
                  {/* Conversation indicator for AI responses */}
                  {msg.isConversation && msg.role === 'assistant' && (
                    <div className="flex items-center gap-2 mb-3 text-green-400 text-xs font-semibold">
                      <HiChatAlt2 className="w-4 h-4" />
                      <span>AI Response</span>
                    </div>
                  )}
                  
                  {/* Conversation responses - formatted nicely */}
                  {msg.isConversation ? (
                    <div className="leading-relaxed">
                      {msg.content.split('\n').map((line, i) => {
                        // Parse inline code, bold text, and regular text
                        const parseFormattedText = (text: string) => {
                          const parts: JSX.Element[] = [];
                          let currentIndex = 0;
                          const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
                          let match;

                          while ((match = regex.exec(text)) !== null) {
                            // Add text before the match
                            if (match.index > currentIndex) {
                              parts.push(<span key={`text-${currentIndex}`}>{text.slice(currentIndex, match.index)}</span>);
                            }

                            const matched = match[0];
                            if (matched.startsWith('`') && matched.endsWith('`')) {
                              // Inline code
                              parts.push(
                                <code key={`code-${match.index}`} className="bg-black/50 text-green-400 rounded px-2 py-0.5 text-sm font-mono border border-green-500/30">
                                  {matched.slice(1, -1)}
                                </code>
                              );
                            } else if (matched.startsWith('**') && matched.endsWith('**')) {
                              // Bold text
                              parts.push(
                                <strong key={`bold-${match.index}`} className="text-green-400 font-semibold">
                                  {matched.slice(2, -2)}
                                </strong>
                              );
                            }

                            currentIndex = match.index + matched.length;
                          }

                          // Add remaining text
                          if (currentIndex < text.length) {
                            parts.push(<span key={`text-${currentIndex}`}>{text.slice(currentIndex)}</span>);
                          }

                          return parts.length > 0 ? parts : text;
                        };

                        // Handle bullet points
                        if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
                          const content = line.replace(/^[\s•-]+/, '');
                          return (
                            <p key={i} className="ml-4 mb-1.5 text-gray-200">
                              <span className="text-green-400 mr-2">•</span>
                              {parseFormattedText(content)}
                            </p>
                          );
                        }
                        
                        // Empty lines
                        if (!line.trim()) {
                          return <div key={i} className="h-2" />;
                        }

                        // Regular text with formatting
                        return (
                          <p key={i} className="mb-2 text-gray-200">
                            {parseFormattedText(line)}
                          </p>
                        );
                      })}
                    </div>
                  ) : (
                    /* Command output - monospace */
                    <p className="whitespace-pre-wrap font-mono text-sm leading-relaxed">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-900 border border-green-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    {/*<span className="text-gray-400 font-mono text-sm">generating...</span>*/}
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
            {/* Multi-VM Mode Toggle */}
            {vms.length > 1 && (
              <div className="mb-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const newMode = !multiVMMode;
                    setMultiVMMode(newMode);
                    if (!newMode) {
                      setSelectedVMs([]);
                    } else {
                      setSelectedVMs(vms.map(vm => vm.id));
                    }
                  }}
                  className={`px-3 py-1.5 rounded font-mono text-xs border transition ${
                    multiVMMode
                      ? 'bg-green-500/20 border-green-500 text-green-400'
                      : 'bg-gray-900 border-green-500/30 text-gray-400 hover:border-green-500'
                  }`}
                >
                  {multiVMMode ? `Multi-VM (${selectedVMs.length})` : 'Multi-VM Mode'}
                </button>

                {/* VM Selection Pills */}
                {multiVMMode && (
                   <>
                    {vms.map((vm) => (
                      <button
                        key={vm.id}
                        type="button"
                        onClick={() => {
                          if (selectedVMs.includes(vm.id)) {
                            setSelectedVMs(selectedVMs.filter(id => id !== vm.id));
                          } else {
                            setSelectedVMs([...selectedVMs, vm.id]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded font-mono text-xs border transition ${
                          selectedVMs.includes(vm.id)
                            ? 'bg-green-500/20 border-green-500 text-green-400'
                            : 'bg-gray-900 border-gray-700 text-gray-500 hover:border-green-500/50'
                        }`}
                      >
                        {vm.name}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={multiVMMode 
                  ? `Execute on ${selectedVMs.length} VM(s)... (e.g., 'check disk space')`
                  : "Execute commands or ask questions... (e.g., 'show disk usage' or 'what does this mean?')"
                }
                className="flex-1 bg-gray-900 border border-green-500/30 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                disabled={loading || (multiVMMode && selectedVMs.length === 0)}
              />
              <button
                type="submit"
                disabled={loading || !input.trim() || (multiVMMode && selectedVMs.length === 0)}
                className="bg-green-500 text-black px-6 py-3 rounded-lg font-medium hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {multiVMMode ? `Send to ${selectedVMs.length} VMs` : 'Send'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentPage;

