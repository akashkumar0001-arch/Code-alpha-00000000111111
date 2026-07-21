import React, { useState, useEffect } from "react";
import { Search, TrendingUp, UserPlus, Sparkles, UserCheck } from "lucide-react";
import { User as UserType } from "../types";

interface RightSidebarProps {
  onSearchUser: (username: string) => void;
  onFollowToggle: (userId: string) => void;
  onTabChange: (tab: string) => void;
  onSelectUser: (userId: string) => void;
  currentUser: UserType;
}

export default function RightSidebar({
  onSearchUser,
  onFollowToggle,
  onTabChange,
  onSelectUser,
  currentUser,
}: RightSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [creators, setCreators] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Load right sidebar data
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll creators & trending
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      const [creatorsRes, trendingRes] = await Promise.all([
        fetch("/api/suggested-creators", { headers }),
        fetch("/api/trending"),
      ]);

      if (creatorsRes.ok) {
        const creatorsData = await creatorsRes.json();
        setCreators(creatorsData);
      }
      if (trendingRes.ok) {
        const trendingData = await trendingRes.json();
        setTrending(trendingData);
      }
    } catch (err) {
      console.error("Error loading right sidebar metrics:", err);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const res = await fetch(`/api/users-search?q=${encodeURIComponent(searchQuery.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch (err) {
      console.error("Search failed:", err);
    }
  };

  const handleFollowClick = async (userId: string) => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch(`/api/users/${userId}/follow`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        // Toggle following state locally for suggested list
        setCreators((prev) =>
          prev.map((c) => (c.id === userId ? { ...c, isFollowing: !c.isFollowing } : c))
        );
        onFollowToggle(userId);
      }
    } catch (err) {
      console.error("Follow toggling failed:", err);
    }
  };

  const handleUserClick = (user: any) => {
    onSelectUser(user.id);
    onTabChange("profile");
    setSearchQuery("");
    setSearchResults([]);
  };

  return (
    <aside className="hidden lg:flex flex-col w-80 h-full py-6 px-5 border-l border-zinc-200 dark:border-white/5 bg-white dark:bg-white/[0.02] dark:backdrop-blur-md overflow-y-auto space-y-6 scrollbar-none transition-all">
      {/* Dynamic User Search Card */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search creators..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!e.target.value.trim()) setSearchResults([]);
            }}
            className="w-full bg-zinc-100 dark:bg-white/5 border border-transparent dark:border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:ring-1 focus:ring-violet-500/50 outline-none transition-all"
          />
        </div>

        {/* Search Results Popup Dropdown */}
        {searchResults.length > 0 && (
          <div className="absolute top-12 left-0 right-0 z-40 bg-white dark:bg-[#050507] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-xl overflow-hidden max-h-64 overflow-y-auto p-2 glass-morphism">
            {searchResults.map((user) => (
              <div
                key={user.id}
                onClick={() => handleUserClick(user)}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
              >
                <img
                  src={user.avatar}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover"
                />
                <div className="text-left">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-[#e2e8f0] font-display flex items-center gap-1">
                    {user.displayName}
                    {user.isVerified && (
                      <span className="w-3.5 h-3.5 rounded-full bg-violet-600 flex items-center justify-center text-white text-[8px] font-bold">
                        ✓
                      </span>
                    )}
                  </h4>
                  <p className="text-[10px] text-zinc-400 font-mono">@{user.username}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Suggested Creators Sidebar Section */}
      <div className="bg-zinc-50 dark:bg-white/[0.02] border border-zinc-100 dark:border-white/10 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2 pb-1 border-b border-zinc-100 dark:border-white/5">
          <Sparkles className="w-4 h-4 text-violet-500" />
          <h3 className="text-xs font-bold text-zinc-900 dark:text-[#e2e8f0] font-display uppercase tracking-wider">
            Who To Follow
          </h3>
        </div>

        <div className="space-y-3.5">
          {creators.length === 0 ? (
            <p className="text-xs text-zinc-400 italic text-center">No current suggestions</p>
          ) : (
            creators.map((user) => (
              <div key={user.id} className="flex items-center justify-between gap-2">
                <div
                  onClick={() => handleUserClick(user)}
                  className="flex items-center gap-2.5 cursor-pointer group"
                >
                  <img
                    src={user.avatar}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-violet-500/10 group-hover:border-violet-500 transition-colors"
                  />
                  <div className="text-left">
                    <h4 className="text-xs font-bold text-zinc-900 dark:text-[#e2e8f0] font-display flex items-center gap-1 group-hover:text-violet-500 transition-colors truncate max-w-[100px]">
                      {user.displayName}
                      {user.isVerified && (
                        <span className="w-3 h-3 rounded-full bg-violet-600 flex items-center justify-center text-white text-[7px] font-bold">
                          ✓
                        </span>
                      )}
                    </h4>
                    <p className="text-[10px] text-zinc-400 font-mono truncate max-w-[90px]">
                      @{user.username}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleFollowClick(user.id)}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    user.isFollowing
                      ? "bg-zinc-200 dark:bg-white/10 text-zinc-500 hover:text-red-500"
                      : "bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:opacity-90 shadow-sm"
                  }`}
                >
                  {user.isFollowing ? (
                    <UserCheck className="w-3.5 h-3.5" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Trending Sidebar section */}
      <div className="bg-zinc-50 dark:bg-white/[0.02] border border-zinc-100 dark:border-white/10 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2 pb-1 border-b border-zinc-100 dark:border-white/5">
          <TrendingUp className="w-4 h-4 text-cyan-500" />
          <h3 className="text-xs font-bold text-zinc-900 dark:text-[#e2e8f0] font-display uppercase tracking-wider">
            Trending Topics
          </h3>
        </div>

        <div className="space-y-3.5">
          {trending.map((topic) => (
            <div
              key={topic.tag}
              onClick={() => {
                onSearchUser(topic.tag);
                onTabChange("explore");
              }}
              className="group cursor-pointer text-left"
            >
              <h4 className="text-xs font-bold text-zinc-800 dark:text-[#e2e8f0] font-display group-hover:text-violet-500 transition-colors">
                {topic.tag}
              </h4>
              <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                {topic.postsCount} broadcasts
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Branding */}
      <div className="text-center pt-2">
        <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider">
          © 2026 CODE-ALPHA LABS
        </p>
        <p className="text-[9px] text-zinc-400 mt-1">
          Designed by Marcus &Elena. Built for performance.
        </p>
      </div>
    </aside>
  );
}
