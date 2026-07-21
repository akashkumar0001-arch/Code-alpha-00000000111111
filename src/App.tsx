import { useState, useEffect } from "react";
import { Sparkles, Compass, AlertCircle, Plus, Palette, X, Home, MessageSquare, Bell, Bookmark, User as UserIcon, LogOut, Sun, Moon } from "lucide-react";
import { User, Post } from "./types";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import RightSidebar from "./components/RightSidebar";
import StoriesSection from "./components/StoriesSection";
import FeedSection from "./components/FeedSection";
import MessageView from "./components/MessageView";
import ProfileSection from "./components/ProfileSection";
import NotificationsView from "./components/NotificationsView";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("code_alpha_token"));
  const [currentTab, setCurrentTab] = useState("feed");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [isGlobalCreatePostOpen, setIsGlobalCreatePostOpen] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState("");
  const [bgTemplate, setBgTemplate] = useState<string>(() => {
    return localStorage.getItem("code_alpha_bg_template") || "cosmic";
  });
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);

  // Theme management effect
  useEffect(() => {
    const savedTheme = localStorage.getItem("code_alpha_theme");
    if (savedTheme === "light") {
      setIsDarkMode(false);
      document.documentElement.classList.remove("dark");
    } else {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const handleToggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("code_alpha_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("code_alpha_theme", "light");
    }
  };

  // Auth verification and token setup
  useEffect(() => {
    if (token) {
      localStorage.setItem("code_alpha_token", token);
      verifyCurrentUser();
    } else {
      localStorage.removeItem("code_alpha_token");
      setCurrentUser(null);
    }
  }, [token]);

  // Periodic metrics sync (Notifications, DMs, Posts)
  useEffect(() => {
    if (currentUser) {
      syncMetrics();
      const interval = setInterval(syncMetrics, 8000);
      return () => clearInterval(interval);
    }
  }, [currentUser, currentTab]);

  useEffect(() => {
    if (currentUser) {
      loadTimelinePosts();
    }
  }, [currentUser, currentTab, appSearchQuery]);

  const verifyCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        setSelectedUserId(data.user.id);
      } else {
        // Bad token
        setToken(null);
      }
    } catch (err) {
      console.error("Auth verification failed", err);
      setToken(null);
    }
  };

  const syncMetrics = async () => {
    if (!token) return;
    try {
      // Unread notifications count
      const notifRes = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (notifRes.ok) {
        const data = await notifRes.json();
        const unread = data.filter((n: any) => !n.isRead).length;
        setUnreadNotifications(unread);
      }

      // Unread DM indicators
      const msgRes = await fetch("/api/messages/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (msgRes.ok) {
        const data = await msgRes.json();
        // Since we don't have an isRead on message schema, count conversations where last message is not by current user as mock
        const unreadConv = data.filter(
          (c: any) => c.lastMessage && c.lastMessage.senderId !== currentUser?.id
        ).length;
        setUnreadMessages(unreadConv > 0 ? 1 : 0); // show notification dot if there are unread chats
      }
    } catch (err) {
      console.error("Failed to sync client metrics:", err);
    }
  };

  const loadTimelinePosts = async () => {
    setLoadingPosts(true);
    try {
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      let endpoint = "/api/feed";

      if (currentTab === "explore") {
        endpoint = "/api/explore";
      } else if (currentTab === "bookmarks") {
        endpoint = "/api/bookmarks";
      }

      const res = await fetch(endpoint, { headers });
      if (res.ok) {
        const data = await res.json();
        let postsList = currentTab === "explore" ? data.posts : data;

        // Apply visual filtering / hashtag matching if search query exists
        if (appSearchQuery.trim()) {
          const q = appSearchQuery.toLowerCase();
          postsList = postsList.filter(
            (p: Post) =>
              p.content.toLowerCase().includes(q) ||
              p.author.username.toLowerCase().includes(q) ||
              p.author.displayName.toLowerCase().includes(q)
          );
        }

        setPosts(postsList);
      }
    } catch (err) {
      console.error("Timeline posts loading error:", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleAuthSuccess = (user: User, userToken: string) => {
    setToken(userToken);
    setCurrentUser(user);
    setSelectedUserId(user.id);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error("Logout error", err);
    }
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem("code_alpha_token");
  };

  const getBgClass = () => {
    switch (bgTemplate) {
      case "cosmic":
        return "bg-zinc-50 dark:bg-[#050507]";
      case "aurora":
        return "bg-[#f2f8f6] dark:bg-[#020b0e]";
      case "sunset":
        return "bg-[#fdfbf7] dark:bg-[#0a0510]";
      case "matrix":
        return "bg-[#fafbfa] dark:bg-black";
      case "cyberpunk":
        return "bg-[#faf9ff] dark:bg-[#040314]";
      case "monochrome":
      default:
        return "bg-white dark:bg-zinc-950";
    }
  };

  const renderBgGlows = () => {
    switch (bgTemplate) {
      case "cosmic":
        return (
          <>
            <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-violet-600/10 dark:bg-violet-600/15 blur-[120px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-cyan-500/10 dark:bg-cyan-500/15 blur-[120px] pointer-events-none animate-pulse"></div>
          </>
        );
      case "aurora":
        return (
          <>
            <div className="absolute top-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 blur-[150px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-[-15%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-teal-500/10 dark:bg-teal-500/15 blur-[120px] pointer-events-none animate-pulse"></div>
          </>
        );
      case "sunset":
        return (
          <>
            <div className="absolute top-[-10%] left-[-5%] w-[45vw] h-[45vw] rounded-full bg-rose-500/10 dark:bg-rose-500/15 blur-[110px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-5%] w-[50vw] h-[50vw] rounded-full bg-amber-500/10 dark:bg-amber-500/15 blur-[130px] pointer-events-none"></div>
            <div className="absolute top-[30%] right-[20%] w-[30vw] h-[30vw] rounded-full bg-pink-500/5 dark:bg-pink-500/10 blur-[100px] pointer-events-none animate-pulse"></div>
          </>
        );
      case "matrix":
        return (
          <>
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(16,185,129,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none"></div>
            <div className="absolute top-[10%] left-[20%] w-[40vw] h-[40vw] rounded-full bg-emerald-600/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[20%] right-[15%] w-[45vw] h-[45vw] rounded-full bg-green-500/5 blur-[130px] pointer-events-none"></div>
          </>
        );
      case "cyberpunk":
        return (
          <>
            <div className="absolute top-[-15%] left-[-10%] w-[55vw] h-[55vw] rounded-full bg-fuchsia-600/15 dark:bg-fuchsia-600/20 blur-[130px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-yellow-500/10 dark:bg-yellow-500/15 blur-[120px] pointer-events-none"></div>
          </>
        );
      case "monochrome":
      default:
        return null;
    }
  };

  // If user is not authenticated, render the glorious AuthPage
  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  const presets = [
    { id: "cosmic", name: "Cosmic Cyber", desc: "Midnight indigo with purple & cyan neon highlights", colorClass: "from-violet-600 to-cyan-400" },
    { id: "aurora", name: "Emerald Aurora", desc: "Shimmering deep sea teal with minty green glow", colorClass: "from-emerald-500 to-teal-400" },
    { id: "sunset", name: "Sunset Nebula", desc: "Warm aubergine with rich coral and amber bursts", colorClass: "from-rose-500 to-amber-400" },
    { id: "matrix", name: "Matrix Digital", desc: "Retro terminal slate with terminal scanning grids", colorClass: "from-emerald-600 to-green-500" },
    { id: "cyberpunk", name: "Cyberpunk Laser", desc: "Vibrant neon purple with electric yellow leaks", colorClass: "from-fuchsia-600 to-yellow-500" },
    { id: "monochrome", name: "Zen Slate", desc: "Stark monochrome design with flat visual purity", colorClass: "from-zinc-400 to-zinc-600" },
  ];

  return (
    <div className={`min-h-screen ${getBgClass()} text-zinc-900 dark:text-[#e2e8f0] flex justify-center transition-all duration-500 relative overflow-hidden`}>
      {/* Ambient Style Presets glows */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {renderBgGlows()}
      </div>

      {/* Main App Canvas */}
      <div className="w-full max-w-7xl h-screen flex flex-col overflow-hidden relative z-10">
        
        {/* MOBILE STICKY TOP HEADER */}
        <header className="md:hidden flex h-16 items-center justify-between px-4 border-b border-zinc-200 dark:border-white/5 bg-white/70 dark:bg-[#050507]/60 backdrop-blur-md z-30 shrink-0">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setCurrentTab("feed"); setAppSearchQuery(""); }}>
            <div className="p-1.5 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 text-white shadow-md shadow-violet-500/10">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold tracking-tight bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 dark:from-violet-400 dark:via-blue-400 dark:to-cyan-400 bg-clip-text text-transparent font-display">
              CODE-ALPHA
            </h2>
          </div>

          <div className="flex items-center gap-1">
            {/* Palette trigger */}
            <button
              onClick={() => setIsPresetsOpen(true)}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 active:scale-90 transition-all cursor-pointer"
              title="Aesthetic Presets"
            >
              <Palette className="w-4 h-4 text-violet-500" />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={handleToggleTheme}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 active:scale-90 transition-all cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-violet-600" />}
            </button>

            {/* Sign out */}
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-zinc-400 hover:text-red-500 active:scale-90 transition-all cursor-pointer"
              title="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* MAIN INTERFACE CONTAINER */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar (Only visible on MD and up) */}
          <Sidebar
            currentTab={currentTab}
            onTabChange={(tab) => {
              setCurrentTab(tab);
              setAppSearchQuery("");
              if (tab === "profile") {
                setSelectedUserId(currentUser.id);
              }
            }}
            currentUser={currentUser}
            onLogout={handleLogout}
            isDarkMode={isDarkMode}
            onToggleTheme={handleToggleTheme}
            unreadNotifications={unreadNotifications}
            unreadMessages={unreadMessages}
            onOpenCreatePost={() => setIsGlobalCreatePostOpen(true)}
            bgTemplate={bgTemplate}
            onOpenPresets={() => setIsPresetsOpen(true)}
          />

          {/* Main Feed Content Scroll Container */}
          <main className="flex-1 h-full overflow-y-auto px-4 md:px-6 lg:px-8 py-6 pb-28 md:pb-6 scrollbar-none flex flex-col space-y-6">
            {/* Story horizontal segment (only on Home feed) */}
            {currentTab === "feed" && !appSearchQuery && (
              <StoriesSection currentUser={currentUser} />
            )}

            {/* Dynamic Tab Switcher Render */}
            <div className="flex-1 flex flex-col">
              {currentTab === "feed" && (
                <>
                  {loadingPosts && posts.length === 0 ? (
                     <div className="flex-1 flex items-center justify-center">
                       <div className="w-8 h-8 border-3 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
                     </div>
                  ) : (
                    <FeedSection
                      currentUser={currentUser}
                      onSelectUser={(userId) => {
                        setSelectedUserId(userId);
                        setCurrentTab("profile");
                      }}
                      onTabChange={setCurrentTab}
                      posts={posts}
                      onRefreshPosts={loadTimelinePosts}
                      isCreatePostOpen={isGlobalCreatePostOpen}
                      onCloseCreatePost={() => setIsGlobalCreatePostOpen(false)}
                    />
                  )}
                </>
              )}

              {currentTab === "explore" && (
                <div className="space-y-6 text-left">
                  {/* Search query box */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by topic, tag, or creator..."
                      value={appSearchQuery}
                      onChange={(e) => setAppSearchQuery(e.target.value)}
                      className="w-full bg-white dark:bg-white/[0.03] backdrop-blur-md border border-zinc-200 dark:border-white/10 focus:border-violet-500 rounded-2xl py-3 px-5 text-sm text-zinc-800 dark:text-white placeholder-zinc-400 outline-none transition-all shadow-sm"
                    />
                    {appSearchQuery && (
                      <button
                        onClick={() => setAppSearchQuery("")}
                        className="absolute right-4 top-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-white font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {loadingPosts ? (
                    <div className="flex justify-center py-12">
                      <div className="w-8 h-8 border-3 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
                    </div>
                  ) : (
                    <FeedSection
                      currentUser={currentUser}
                      onSelectUser={(userId) => {
                        setSelectedUserId(userId);
                        setCurrentTab("profile");
                      }}
                      onTabChange={setCurrentTab}
                      posts={posts}
                      onRefreshPosts={loadTimelinePosts}
                      title={appSearchQuery ? `Matches for: "${appSearchQuery}"` : "Global Discover Hub"}
                    />
                  )}
                </div>
              )}

              {currentTab === "messages" && <MessageView currentUser={currentUser} />}

              {currentTab === "notifications" && (
                <NotificationsView
                  onSelectUser={(userId) => {
                    setSelectedUserId(userId);
                    setCurrentTab("profile");
                  }}
                  onTabChange={setCurrentTab}
                  onNotificationsRead={() => setUnreadNotifications(0)}
                />
              )}

              {currentTab === "bookmarks" && (
                <>
                  {loadingPosts ? (
                    <div className="flex justify-center py-12">
                      <div className="w-8 h-8 border-3 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
                    </div>
                  ) : (
                    <FeedSection
                      currentUser={currentUser}
                      onSelectUser={(userId) => {
                        setSelectedUserId(userId);
                        setCurrentTab("profile");
                      }}
                      onTabChange={setCurrentTab}
                      posts={posts}
                      onRefreshPosts={loadTimelinePosts}
                      title="Saved Bookmarks"
                    />
                  )}
                </>
              )}

              {currentTab === "profile" && (
                <ProfileSection
                  currentUser={currentUser}
                  selectedUserId={selectedUserId}
                  onRefreshCurrentUser={setCurrentUser}
                  onSelectUser={setSelectedUserId}
                  onTabChange={setCurrentTab}
                />
              )}
            </div>
          </main>

          {/* Right Sidebar Widget (Only visible on LG and up, hidden on DMs) */}
          {currentTab !== "messages" && (
            <RightSidebar
              onSearchUser={(query) => {
                setAppSearchQuery(query);
                setCurrentTab("explore");
              }}
              onFollowToggle={(userId) => {
                if (userId === selectedUserId) {
                  verifyCurrentUser();
                }
                loadTimelinePosts();
              }}
              onTabChange={setCurrentTab}
              onSelectUser={setSelectedUserId}
              currentUser={currentUser}
            />
          )}
        </div>

        {/* MOBILE FIXED BOTTOM NAVIGATION BAR */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white/80 dark:bg-[#050507]/80 backdrop-blur-md border-t border-zinc-200 dark:border-white/5 flex items-center justify-around px-2 z-30 shadow-lg">
          <button
            onClick={() => { setCurrentTab("feed"); setAppSearchQuery(""); }}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all cursor-pointer ${currentTab === "feed" ? "text-violet-600 dark:text-violet-400 scale-105 font-bold" : "text-zinc-400 dark:text-zinc-500"}`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[9px] font-medium font-display mt-0.5">Home</span>
          </button>

          <button
            onClick={() => { setCurrentTab("explore"); setAppSearchQuery(""); }}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all cursor-pointer ${currentTab === "explore" ? "text-violet-600 dark:text-violet-400 scale-105 font-bold" : "text-zinc-400 dark:text-zinc-500"}`}
          >
            <Compass className="w-5 h-5" />
            <span className="text-[9px] font-medium font-display mt-0.5">Explore</span>
          </button>

          <button
            onClick={() => setCurrentTab("messages")}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all relative cursor-pointer ${currentTab === "messages" ? "text-violet-600 dark:text-violet-400 scale-105 font-bold" : "text-zinc-400 dark:text-zinc-500"}`}
          >
            <MessageSquare className="w-5 h-5" />
            {unreadMessages > 0 && (
              <span className="absolute top-2.5 right-6 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#050507]"></span>
            )}
            <span className="text-[9px] font-medium font-display mt-0.5">Chats</span>
          </button>

          <button
            onClick={() => setCurrentTab("notifications")}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all relative cursor-pointer ${currentTab === "notifications" ? "text-violet-600 dark:text-violet-400 scale-105 font-bold" : "text-zinc-400 dark:text-zinc-500"}`}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-5 px-1.5 py-0.5 text-[8px] font-extrabold rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 text-white min-w-[14px] flex items-center justify-center shadow-sm">
                {unreadNotifications}
              </span>
            )}
            <span className="text-[9px] font-medium font-display mt-0.5">Alerts</span>
          </button>

          <button
            onClick={() => setCurrentTab("bookmarks")}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all cursor-pointer ${currentTab === "bookmarks" ? "text-violet-600 dark:text-violet-400 scale-105 font-bold" : "text-zinc-400 dark:text-zinc-500"}`}
          >
            <Bookmark className="w-5 h-5" />
            <span className="text-[9px] font-medium font-display mt-0.5">Marks</span>
          </button>

          <button
            onClick={() => { setSelectedUserId(currentUser.id); setCurrentTab("profile"); }}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all cursor-pointer ${currentTab === "profile" ? "text-violet-600 dark:text-violet-400 scale-105 font-bold" : "text-zinc-400 dark:text-zinc-500"}`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[9px] font-medium font-display mt-0.5">Profile</span>
          </button>
        </nav>
      </div>

      {/* Floating action Broadcast button (positioned perfectly above the bottom bar) */}
      <button
        onClick={() => setIsGlobalCreatePostOpen(true)}
        className="md:hidden fixed bottom-20 right-5 p-4 rounded-full bg-gradient-to-tr from-violet-600 via-blue-600 to-cyan-500 text-white shadow-xl hover:scale-105 active:scale-95 transition-all z-40 cursor-pointer animate-bounce"
        title="New Broadcast"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* GORGEOUS STYLE PRESETS SELECTOR MODAL */}
      {isPresetsOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#050507]/95 border border-white/10 rounded-3xl p-6 w-full max-w-lg shadow-2xl text-white max-h-[90vh] overflow-y-auto scrollbar-none glass">
            <div className="flex justify-between items-center mb-6 pb-2 border-b border-white/10">
              <h3 className="text-lg font-bold font-display bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
                <Palette className="w-5 h-5 text-violet-400" /> Interface Style Studio
              </h3>
              <button
                onClick={() => setIsPresetsOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-zinc-400 leading-relaxed">
                Select an ambient style preset to transform Code-Alpha's background templates, lighting glows, and interactive layout aesthetics:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {presets.map((preset) => {
                  const isSelected = bgTemplate === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setBgTemplate(preset.id);
                        localStorage.setItem("code_alpha_bg_template", preset.id);
                      }}
                      className={`p-3.5 rounded-2xl text-left border cursor-pointer transition-all ${
                        isSelected
                          ? "bg-white/10 border-violet-500 shadow-md ring-1 ring-violet-500/30"
                          : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold font-display text-white">
                          {preset.name}
                        </span>
                        <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-tr ${preset.colorClass} shadow-sm`} />
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-snug">
                        {preset.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-6 border-t border-white/10 mt-6">
              <button
                onClick={() => setIsPresetsOpen(false)}
                className="w-full py-3 bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-95 active:scale-[0.98] rounded-xl text-white font-semibold text-xs transition-all cursor-pointer text-center"
              >
                Apply Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
