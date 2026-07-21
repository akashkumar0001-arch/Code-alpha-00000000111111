import {
  Sparkles,
  Home,
  Compass,
  MessageSquare,
  Bell,
  Bookmark,
  User,
  LogOut,
  Sun,
  Moon,
  PlusSquare,
  Palette,
} from "lucide-react";
import { User as UserType } from "../types";

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  currentUser: UserType;
  onLogout: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  unreadNotifications: number;
  unreadMessages: number;
  onOpenCreatePost: () => void;
  bgTemplate: string;
  onOpenPresets: () => void;
}

export default function Sidebar({
  currentTab,
  onTabChange,
  currentUser,
  onLogout,
  isDarkMode,
  onToggleTheme,
  unreadNotifications,
  unreadMessages,
  onOpenCreatePost,
  bgTemplate,
  onOpenPresets,
}: SidebarProps) {
  const menuItems = [
    { id: "feed", label: "Home Feed", icon: Home, badge: 0 },
    { id: "explore", label: "Explore Hub", icon: Compass, badge: 0 },
    {
      id: "messages",
      label: "Direct Chat",
      icon: MessageSquare,
      badge: unreadMessages,
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
      badge: unreadNotifications,
    },
    { id: "bookmarks", label: "Saved Marks", icon: Bookmark, badge: 0 },
    { id: "profile", label: "My Profile", icon: User, badge: 0 },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 h-full justify-between py-6 px-4 border-r border-zinc-200 dark:border-white/5 bg-white dark:bg-white/[0.02] dark:backdrop-blur-md transition-all">
      {/* Brand & Menu */}
      <div className="space-y-8">
        {/* Brand */}
        <div
          onClick={() => onTabChange("feed")}
          className="flex items-center gap-3 px-3 cursor-pointer group"
        >
          <div className="p-2 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 text-white shadow-md shadow-violet-500/10">
            <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform duration-300" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 dark:from-violet-400 dark:via-blue-400 dark:to-cyan-400 bg-clip-text text-transparent font-display">
              CODE-ALPHA
            </h2>
            <p className="text-[10px] text-zinc-400 font-mono tracking-widest uppercase">
              V2.4.0 STABLE
            </p>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all group cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-violet-600/10 to-cyan-500/5 text-violet-600 dark:text-violet-400 border-l-4 border-violet-600"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <Icon
                    className={`w-5 h-5 transition-transform group-hover:scale-110 duration-200 ${
                      isActive ? "text-violet-600 dark:text-violet-400" : ""
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Create Post Button */}
        <button
          onClick={onOpenCreatePost}
          className="w-full py-3.5 px-4 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:opacity-95 active:scale-[0.98] rounded-xl text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-500/15 cursor-pointer mt-4"
        >
          <PlusSquare className="w-4 h-4" />
          <span>New Broadcast</span>
        </button>
      </div>

      {/* Theme Toggle & User Info Footer */}
      <div className="space-y-3 pt-6 border-t border-zinc-100 dark:border-white/5">
        {/* Style Presets toggle */}
        <button
          onClick={onOpenPresets}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-violet-500" />
            <span>Style Templates</span>
          </span>
          <span className="font-mono text-[9px] bg-violet-500/10 text-violet-600 dark:text-violet-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
            {bgTemplate}
          </span>
        </button>

        {/* Dark/Light mode toggle */}
        <button
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {isDarkMode ? (
              <>
                <Sun className="w-4 h-4 text-amber-500 animate-pulse" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-violet-600" />
                <span>Dark Mode</span>
              </>
            )}
          </span>
          <span className="font-mono text-[9px] bg-zinc-200 dark:bg-white/10 px-1.5 py-0.5 rounded text-zinc-600 dark:text-zinc-400">
            🌓 SYNC
          </span>
        </button>

        {/* User Card */}
        <div className="flex items-center justify-between px-2.5">
          <div
            onClick={() => onTabChange("profile")}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="relative">
              <img
                src={currentUser.avatar}
                alt={currentUser.displayName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border-2 border-violet-500/20 dark:border-white/10 group-hover:border-violet-500 transition-colors"
              />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-[#050507] rounded-full"></span>
            </div>
            <div className="text-left">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-[#e2e8f0] font-display truncate max-w-[100px] lg:max-w-[130px]">
                {currentUser.displayName}
              </h4>
              <p className="text-[10px] text-zinc-400 truncate max-w-[100px] lg:max-w-[130px]">
                @{currentUser.username}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Sign Out"
            className="p-2 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
