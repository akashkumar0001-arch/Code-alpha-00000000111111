import React, { useState, useEffect } from "react";
import {
  MapPin,
  Link as LinkIcon,
  Calendar,
  Grid,
  Heart,
  Bookmark,
  Edit2,
  X,
  CheckCircle,
  Camera,
  Save,
} from "lucide-react";
import { User, Post } from "../types";
import FeedSection from "./FeedSection";

interface ProfileSectionProps {
  currentUser: User;
  selectedUserId: string;
  onRefreshCurrentUser: (user: User) => void;
  onSelectUser: (userId: string) => void;
  onTabChange: (tab: string) => void;
}

export default function ProfileSection({
  currentUser,
  selectedUserId,
  onRefreshCurrentUser,
  onSelectUser,
  onTabChange,
}: ProfileSectionProps) {
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ postsCount: 0, followersCount: 0, followingCount: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState<"posts" | "liked" | "bookmarks">("posts");
  const [tabPosts, setTabPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Edit fields
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [avatar, setAvatar] = useState("");
  const [banner, setBanner] = useState("");
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Random avatar and banner generator helpers
  const avatarPresets = [
    "https://i.pravatar.cc/150?img=11",
    "https://i.pravatar.cc/150?img=33",
    "https://i.pravatar.cc/150?img=47",
    "https://i.pravatar.cc/150?img=60",
    "https://i.pravatar.cc/150?img=68",
  ];

  const bannerPresets = [
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&auto=format&fit=crop&q=80",
  ];

  useEffect(() => {
    fetchProfileDetails();
  }, [selectedUserId]);

  useEffect(() => {
    fetchTabPosts();
  }, [selectedUserId, activeTab]);

  const fetchProfileDetails = async () => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await fetch(`/api/users/${selectedUserId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setProfileUser(data.user);
        setStats(data.stats);
        setIsFollowing(data.isFollowing);

        // Prepopulate edit fields
        setDisplayName(data.user.displayName);
        setBio(data.user.bio || "");
        setLocation(data.user.location || "");
        setWebsite(data.user.website || "");
        setAvatar(data.user.avatar);
        setBanner(data.user.banner);
      }
    } catch (err) {
      console.error("Failed to load user profile details:", err);
    }
  };

  const fetchTabPosts = async () => {
    setLoadingPosts(true);
    try {
      const token = localStorage.getItem("code_alpha_token");
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      let url = `/api/users/${selectedUserId}/posts`;
      if (activeTab === "bookmarks") {
        url = "/api/bookmarks";
      } else if (activeTab === "liked") {
        // Simple client filtering or backend route helper
        url = "/api/feed";
      }

      const res = await fetch(url, { headers });
      if (res.ok) {
        const posts = await res.json();
        if (activeTab === "liked") {
          // Filter feed posts that this user liked
          setTabPosts(posts.filter((p: Post) => p.liked));
        } else {
          setTabPosts(posts);
        }
      }
    } catch (err) {
      console.error("Tab posts fetch failed:", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!profileUser) return;
    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch(`/api/users/${profileUser.id}/follow`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.isFollowing);
        // Refresh followers count locally
        setStats((prev) => ({
          ...prev,
          followersCount: data.isFollowing ? prev.followersCount + 1 : prev.followersCount - 1,
        }));
      }
    } catch (err) {
      console.error("Follow toggling failed:", err);
    }
  };

  const handleEditProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingEdit(true);

    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch("/api/users/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ displayName, bio, location, website, avatar, banner }),
      });

      if (res.ok) {
        const updatedUser = await res.json();
        setProfileUser(updatedUser);
        onRefreshCurrentUser(updatedUser);
        setEditModalOpen(false);
        fetchProfileDetails();
      }
    } catch (err) {
      console.error("Edit profile failed:", err);
    } finally {
      setSubmittingEdit(false);
    }
  };

  if (!profileUser) {
    return (
      <div className="flex-1 flex items-center justify-center h-[50vh]">
        <div className="w-8 h-8 border-3 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  const isOwnProfile = currentUser.id === profileUser.id;

  return (
    <div className="flex-1 w-full space-y-6">
      {/* Profile Header Cards with Banner and Avatar overlays */}
      <div className="bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
        {/* Banner */}
        <div className="h-44 sm:h-52 md:h-60 w-full relative bg-zinc-100 dark:bg-[#050507]">
          <img src={profileUser.banner} alt="User banner" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
        </div>

        {/* Profile Details Container */}
        <div className="px-6 pb-6 relative">
          {/* Avatar floating */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-16 sm:-mt-20 mb-4 gap-4">
            <div className="relative inline-block self-start sm:self-auto">
              <img
                src={profileUser.avatar}
                alt={profileUser.displayName}
                referrerPolicy="no-referrer"
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-white dark:border-[#050507] bg-white dark:bg-[#050507] shadow-lg"
              />
              {profileUser.isOnline && (
                <span className="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-4 border-white dark:border-[#050507] rounded-full shadow-md"></span>
              )}
            </div>

            {/* Profile Action Control buttons */}
            <div className="flex gap-2 self-start sm:self-auto">
              {isOwnProfile ? (
                <button
                  onClick={() => setEditModalOpen(true)}
                  className="py-2.5 px-5 border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/5 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit Profile Card
                </button>
              ) : (
                <button
                  onClick={handleFollowToggle}
                  className={`py-2.5 px-6 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md ${
                    isFollowing
                      ? "bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20"
                      : "bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:opacity-90 shadow-violet-500/15"
                  }`}
                >
                  {isFollowing ? "Following Creator" : "Follow Creator"}
                </button>
              )}
            </div>
          </div>

          {/* Identity details */}
          <div className="space-y-3.5 text-left">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white font-display flex items-center gap-1.5">
                {profileUser.displayName}
                {profileUser.isVerified && (
                  <CheckCircle className="w-5 h-5 text-violet-600 fill-violet-600/10" />
                )}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 font-mono mt-0.5">@{profileUser.username}</p>
            </div>

            {profileUser.bio && (
              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 max-w-xl leading-relaxed whitespace-pre-wrap">
                {profileUser.bio}
              </p>
            )}

            {/* Meta details coordinates */}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">
              {profileUser.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> {profileUser.location}
                </span>
              )}
              {profileUser.website && (
                <a
                  href={`https://${profileUser.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-violet-500 hover:underline"
                >
                  <LinkIcon className="w-3.5 h-3.5" /> {profileUser.website}
                </a>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Joined {new Date(profileUser.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Profile Followers Count statistics overlay */}
            <div className="flex gap-6 pt-2 border-t border-zinc-50 dark:border-white/5">
              <div className="text-left">
                <span className="text-sm font-extrabold text-zinc-900 dark:text-white font-display">
                  {stats.postsCount}
                </span>
                <span className="text-xs text-zinc-400 ml-1.5">broadcasts</span>
              </div>
              <div className="text-left">
                <span className="text-sm font-extrabold text-zinc-900 dark:text-white font-display">
                  {stats.followersCount}
                </span>
                <span className="text-xs text-zinc-400 ml-1.5">followers</span>
              </div>
              <div className="text-left">
                <span className="text-sm font-extrabold text-zinc-900 dark:text-white font-display">
                  {stats.followingCount}
                </span>
                <span className="text-xs text-zinc-400 ml-1.5">following</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs navigation panels switcher */}
      <div className="bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl p-2.5 shadow-sm">
        <div className="grid grid-cols-3 gap-2 border-b border-zinc-50 dark:border-white/5 pb-2">
          {[
            { id: "posts", label: "My Broadcasts", icon: Grid },
            { id: "liked", label: "Liked Activity", icon: Heart },
            ...(isOwnProfile ? [{ id: "bookmarks", label: "Saved Marks", icon: Bookmark }] : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-violet-600/10 to-cyan-500/5 text-violet-600 dark:text-violet-400 font-bold border border-violet-500/10"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab contents section */}
        <div className="pt-4">
          {loadingPosts ? (
            <div className="flex justify-center py-10">
              <div className="w-6 h-6 border-2 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
            </div>
          ) : (
            <FeedSection
              currentUser={currentUser}
              onSelectUser={onSelectUser}
              onTabChange={onTabChange}
              posts={tabPosts}
              onRefreshPosts={fetchTabPosts}
              title={`${
                activeTab === "posts"
                  ? "Broadcast Grid"
                  : activeTab === "liked"
                  ? "Reactions Timeline"
                  : "Private Saved Marks"
              }`}
            />
          )}
        </div>
      </div>

      {/* Profile Edit Modal Dialog Popup */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#050507] border border-white/10 rounded-3xl p-6 w-full max-w-lg shadow-2xl text-white max-h-[90vh] overflow-y-auto scrollbar-none glass">
            <div className="flex justify-between items-center mb-6 pb-2 border-b border-white/10">
              <h3 className="text-lg font-bold font-display bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-violet-400" /> Edit Premium Profile Cards
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#050507]/80 hover:bg-[#050507] text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditProfileSubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Display Name
                </label>
                <input
                  type="text"
                  placeholder="Elena Rostova"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Bio Description
                </label>
                <textarea
                  placeholder="Creative artist @CodeAlpha..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all resize-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Location Coordinate
                  </label>
                  <input
                    type="text"
                    placeholder="San Francisco, CA"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Personal Website / Link
                  </label>
                  <input
                    type="text"
                    placeholder="elena-design.io"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Avatar Selector Presets list */}
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Choose Avatar Preset
                </label>
                <div className="flex gap-2.5 mb-3">
                  {avatarPresets.map((url, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setAvatar(url)}
                      className={`w-11 h-11 rounded-full overflow-hidden border-2 transition-all relative ${
                        avatar === url ? "border-violet-500 scale-90" : "border-transparent hover:scale-105"
                      }`}
                    >
                      <img src={url} className="w-full h-full object-cover" alt="avatar thumbnail" />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="Or paste custom Avatar URL..."
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-2.5 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                />
              </div>

              {/* Banner Preset Selector */}
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Choose Cover Banner Accent Preset
                </label>
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {bannerPresets.map((url, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setBanner(url)}
                      className={`h-11 rounded-xl overflow-hidden border-2 transition-all ${
                        banner === url ? "border-violet-500 scale-95" : "border-transparent hover:scale-105"
                      }`}
                    >
                      <img src={url} className="w-full h-full object-cover" alt="banner thumbnail" />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="Or paste custom Banner URL..."
                  value={banner}
                  onChange={(e) => setBanner(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-2.5 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/10 mt-6">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="flex-1 py-3 border border-white/10 hover:bg-white/5 rounded-xl text-zinc-400 font-semibold text-xs transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="flex-1 py-3 bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:opacity-90 active:scale-[0.98] rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-500/10 cursor-pointer"
                >
                  {submittingEdit ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Commit Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
