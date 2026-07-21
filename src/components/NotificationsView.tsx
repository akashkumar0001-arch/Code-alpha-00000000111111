import { useEffect, useState } from "react";
import { Bell, Heart, MessageCircle, UserPlus, Share2, Sparkles, CheckCircle } from "lucide-react";
import { Notification } from "../types";

interface NotificationsViewProps {
  onSelectUser: (userId: string) => void;
  onTabChange: (tab: string) => void;
  onNotificationsRead: () => void;
}

export default function NotificationsView({
  onSelectUser,
  onTabChange,
  onNotificationsRead,
}: NotificationsViewProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch("/api/notifications/mark-read", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        onNotificationsRead();
      }
    } catch (err) {
      console.error("Failed to mark notifications read:", err);
    }
  };

  const handleSenderClick = (senderId: string) => {
    onSelectUser(senderId);
    onTabChange("profile");
  };

  const getNotifIcon = (type: string) => {
    switch (type) {
      case "like":
        return <Heart className="w-4 h-4 text-red-500 fill-red-500/10" />;
      case "comment":
        return <MessageCircle className="w-4 h-4 text-violet-500" />;
      case "follow":
        return <UserPlus className="w-4 h-4 text-cyan-500" />;
      case "repost":
        return <Share2 className="w-4 h-4 text-amber-500" />;
      case "reaction":
        return <Sparkles className="w-4 h-4 text-emerald-500" />;
      default:
        return <Bell className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <div className="flex-1 w-full space-y-6">
      {/* Header card details */}
      <div className="flex justify-between items-center pb-4 border-b border-zinc-100 dark:border-white/5">
        <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-[#e2e8f0] font-display flex items-center gap-2">
          <Bell className="w-5 h-5 text-violet-500" /> Notifications Drawer
        </h2>

        {notifications.some((n) => !n.isRead) && (
          <button
            onClick={handleMarkAllAsRead}
            className="text-xs font-bold text-violet-500 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <CheckCircle className="w-3.5 h-3.5" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-3 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="space-y-3.5 max-w-2xl mx-auto">
          {notifications.length === 0 ? (
            <div className="bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl p-10 text-center">
              <Bell className="w-8 h-8 text-zinc-400/50 mx-auto mb-3 animate-pulse" />
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 font-display">Inbox is Clear</h4>
              <p className="text-xs text-zinc-400 mt-1">
                You're completely up to date! New comments, likes, or followers will notify you instantly.
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`flex gap-4 items-start p-4 rounded-2xl border transition-all ${
                  notif.isRead
                    ? "bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border-zinc-100 dark:border-white/10"
                    : "bg-gradient-to-r from-violet-600/10 to-cyan-500/5 border-violet-500/25 shadow-sm glow-purple"
                }`}
              >
                {/* Visual Category Icon */}
                <div className="p-2.5 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200/20 dark:border-white/10">
                  {getNotifIcon(notif.type)}
                </div>

                {/* Sender information and notification text details */}
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2 mb-1.5">
                    <img
                      src={notif.senderAvatar}
                      alt={notif.senderName}
                      referrerPolicy="no-referrer"
                      onClick={() => handleSenderClick(notif.senderId)}
                      className="w-7 h-7 rounded-full object-cover cursor-pointer border border-violet-500/10 hover:scale-105 transition-transform"
                    />
                    <p className="text-xs text-zinc-800 dark:text-zinc-200">
                      <span
                        onClick={() => handleSenderClick(notif.senderId)}
                        className="font-bold font-display hover:text-violet-500 cursor-pointer transition-colors"
                      >
                        {notif.senderName}
                      </span>{" "}
                      {notif.type === "like" && "liked your premium broadcast"}
                      {notif.type === "comment" && (notif.additionalInfo || "reviewed your broadcast")}
                      {notif.type === "follow" && "started following your broadcast channel"}
                      {notif.type === "repost" && "reposted your broadcast to their feed"}
                      {notif.type === "reaction" && `reacted ${notif.additionalInfo || "🔥"} to your broadcast`}
                    </p>
                  </div>

                  <span className="text-[9px] text-zinc-400 font-mono">
                    {new Date(notif.createdAt).toLocaleDateString()} at{" "}
                    {new Date(notif.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>

                {/* Unread indicator dot */}
                {!notif.isRead && (
                  <span className="w-2.5 h-2.5 bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full animate-pulse self-center"></span>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
