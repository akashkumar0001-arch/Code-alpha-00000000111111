import React, { useState, useEffect, useRef } from "react";
import { Send, Sparkles, MessageSquare, ShieldCheck, PhoneCall, Video } from "lucide-react";
import { Conversation, Message, User } from "../types";

interface MessageViewProps {
  currentUser: User;
}

export default function MessageView({ currentUser }: MessageViewProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typedMessage, setTypedMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 5000); // Poll conversations regularly
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedPartnerId) {
      fetchMessageHistory(selectedPartnerId);
    }
  }, [selectedPartnerId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch("/api/messages/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setConversations(data);

        // Auto select first conversation partner if none selected
        if (data.length > 0 && !selectedPartnerId) {
          setSelectedPartnerId(data[0].partner.id);
        }
      }
    } catch (err) {
      console.error("Failed to load conversations:", err);
    }
  };

  const fetchMessageHistory = async (partnerId: string) => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch(`/api/messages/${partnerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error("Message history retrieval failed:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerId || !typedMessage.trim() || sending) return;

    setSending(true);
    const contentToSend = typedMessage.trim();
    setTypedMessage("");

    // Optimistically add message to UI
    const tempId = "temp-" + Date.now();
    const tempMsg: Message = {
      id: tempId,
      senderId: currentUser.id,
      receiverId: selectedPartnerId,
      content: contentToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ receiverId: selectedPartnerId, content: contentToSend }),
      });

      if (res.ok) {
        const data = await res.json();
        // Replace optimistic message and append any simulated reply
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== tempId);
          const list = [...filtered, data.message];
          if (data.autoReply) {
            // Append delayed reply shortly after
            setTimeout(() => {
              setMessages((current) => [...current, data.autoReply]);
              fetchConversations();
            }, 1000);
          }
          return list;
        });

        fetchConversations();
      }
    } catch (err) {
      console.error("Failed to transmit message:", err);
    } finally {
      setSending(false);
    }
  };

  const activePartner = conversations.find((c) => c.partner.id === selectedPartnerId)?.partner;

  return (
    <div className="flex-1 h-[80vh] flex bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
      {/* 1. Left Side: Active Conversational Partners list */}
      <div className="w-80 border-r border-zinc-100 dark:border-white/10 flex flex-col h-full bg-zinc-50/50 dark:bg-[#050507]/20">
        <div className="p-5 border-b border-zinc-100 dark:border-white/10">
          <h3 className="text-md font-bold font-display text-zinc-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-violet-500" /> Direct Messages
          </h3>
          <p className="text-[10px] text-zinc-400 mt-1 font-mono">
            SECURE STATIC CONVERSATIONAL ENGINE
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 italic text-xs">
              No conversations active. Follow creators in the suggested widget to start a chat!
            </div>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv.partner.id === selectedPartnerId;
              return (
                <div
                  key={conv.partner.id}
                  onClick={() => setSelectedPartnerId(conv.partner.id)}
                  className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all ${
                    isSelected
                      ? "bg-gradient-to-r from-violet-600/10 to-cyan-500/5 border border-violet-500/20"
                      : "hover:bg-zinc-100 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="relative">
                    <img
                      src={conv.partner.avatar}
                      alt={conv.partner.displayName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <span
                      className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white dark:border-[#050507] rounded-full ${
                        conv.partner.isOnline ? "bg-emerald-500" : "bg-zinc-400"
                      }`}
                    ></span>
                  </div>

                  <div className="flex-1 text-left min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-display flex items-center gap-1">
                        {conv.partner.displayName}
                        {conv.partner.isVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-violet-600 fill-violet-600/10" />
                        )}
                      </h4>
                    </div>
                    {conv.lastMessage && (
                      <p className="text-[10px] text-zinc-400 truncate pr-2 font-medium">
                        {conv.lastMessage.senderId === currentUser.id ? "You: " : ""}
                        {conv.lastMessage.content}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Right Side: Open Conversation History and send form */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-zinc-950/10 justify-between">
        {activePartner ? (
          <>
            {/* Header section with partner avatar */}
            <div className="p-4 border-b border-zinc-100 dark:border-white/10 flex justify-between items-center bg-zinc-50/50 dark:bg-[#050507]/20">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={activePartner.avatar}
                    alt={activePartner.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-violet-500/10"
                  />
                  <span
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-2 border-white dark:border-[#050507] rounded-full ${
                      activePartner.isOnline ? "bg-emerald-500" : "bg-zinc-400"
                    }`}
                  ></span>
                </div>
                <div className="text-left">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-display flex items-center gap-1">
                    {activePartner.displayName}
                    {activePartner.isVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-violet-600" />
                    )}
                  </h4>
                  <p className="text-[9px] text-zinc-400 font-mono">
                    {activePartner.isOnline ? "ONLINE NOW" : "OFFLINE"}
                  </p>
                </div>
              </div>

              {/* Call Mock Controls */}
              <div className="flex items-center gap-1">
                <button className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-700 dark:hover:text-[#e2e8f0] transition-colors">
                  <PhoneCall className="w-4 h-4" />
                </button>
                <button className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-700 dark:hover:text-[#e2e8f0] transition-colors">
                  <Video className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat message bubbles scroll viewport */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingHistory ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-3 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-zinc-400">
                  <Sparkles className="w-6 h-6 text-violet-500/50 mb-2 animate-pulse" />
                  <p className="text-xs italic">End-to-end encrypted channel. Send a greeting to start chatting.</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isOwnMessage = msg.senderId === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOwnMessage ? "justify-end" : "justify-start"} animate-fade-in`}
                    >
                      <div
                        className={`max-w-xs md:max-w-md p-3.5 rounded-2xl text-left text-xs ${
                          isOwnMessage
                            ? "bg-gradient-to-tr from-violet-600 to-blue-600 text-white rounded-tr-none shadow-md"
                            : "bg-zinc-100 dark:bg-white/5 text-zinc-800 dark:text-[#e2e8f0] rounded-tl-none border border-zinc-200/40 dark:border-white/10"
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        <span
                          className={`block text-[8px] mt-1.5 font-mono ${
                            isOwnMessage ? "text-violet-200 text-right" : "text-zinc-400"
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Send input Form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-zinc-100 dark:border-white/10 bg-zinc-50/20">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type a secure message..."
                  value={typedMessage}
                  onChange={(e) => setTypedMessage(e.target.value)}
                  className="flex-1 bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 focus:border-violet-500 rounded-xl py-2.5 px-4 text-xs text-zinc-800 dark:text-white placeholder-zinc-400 outline-none transition-all"
                  required
                />
                <button
                  type="submit"
                  disabled={!typedMessage.trim() || sending}
                  className="p-2.5 bg-gradient-to-r from-violet-600 to-cyan-500 text-white rounded-xl hover:opacity-95 disabled:opacity-50 active:scale-95 transition-all cursor-pointer flex items-center justify-center"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center text-zinc-400">
            <MessageSquare className="w-10 h-10 text-violet-500/40 mb-3 animate-pulse" />
            <h4 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 font-display">No Conversations Selected</h4>
            <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
              Pick a conversation from the left tray, or follow creators to trigger new chat threads.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
