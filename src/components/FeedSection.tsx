import React, { useState, useEffect } from "react";
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Trash2,
  Send,
  Plus,
  Image as ImageIcon,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { Post, User, Comment } from "../types";

interface FeedSectionProps {
  currentUser: User;
  onSelectUser: (userId: string) => void;
  onTabChange: (tab: string) => void;
  posts: Post[];
  onRefreshPosts: () => void;
  title?: string;
  isCreatePostOpen?: boolean;
  onCloseCreatePost?: () => void;
}

export default function FeedSection({
  currentUser,
  onSelectUser,
  onTabChange,
  posts,
  onRefreshPosts,
  title = "Home Timeline",
  isCreatePostOpen = false,
  onCloseCreatePost,
}: FeedSectionProps) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [showImageInput, setShowImageInput] = useState(false);
  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);
  const [postComments, setPostComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  const [nestedReplyToCommentId, setNestedReplyToCommentId] = useState<string | null>(null);
  const [nestedReplyText, setNestedReplyText] = useState("");
  const [submittingPost, setSubmittingPost] = useState(false);
  const [activeReactionPostId, setActiveReactionPostId] = useState<string | null>(null);

  // Preset Unsplash scenic images for easy, beautiful attachments!
  const imagePresets = [
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80", // tech setup
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80", // abstract design
    "https://images.unsplash.com/photo-1541462608141-27b2c7453c6e?w=800&auto=format&fit=crop&q=80", // visual graphics
    "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&auto=format&fit=crop&q=80", // travel mountain
  ];

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !imageUrl) return;

    setSubmittingPost(true);
    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content, image: imageUrl || undefined }),
      });

      if (res.ok) {
        setContent("");
        setImageUrl("");
        setShowImageInput(false);
        if (onCloseCreatePost) onCloseCreatePost();
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Failed to create post:", err);
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleLikePost = async (postId: string) => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Like toggling failed:", err);
    }
  };

  const handleReactionClick = async (postId: string, reactionType: string) => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch(`/api/posts/${postId}/reaction`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type: reactionType }),
      });

      if (res.ok) {
        setActiveReactionPostId(null);
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Reaction failed:", err);
    }
  };

  const handleBookmarkPost = async (postId: string) => {
    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch(`/api/posts/${postId}/bookmark`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Bookmark toggle failed:", err);
    }
  };

  const handleRepostPost = async (postId: string) => {
    if (!window.confirm("Do you want to repost this broadcast to your feed?")) return;

    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch(`/api/posts/${postId}/repost`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Repost failed:", err);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm("Are you sure you want to delete this broadcast? This cannot be undone.")) return;

    try {
      const token = localStorage.getItem("code_alpha_token");
      if (!token) return;

      const res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Post deletion failed:", err);
    }
  };

  // Comments Management
  const handleToggleComments = async (postId: string) => {
    if (activeCommentsPostId === postId) {
      setActiveCommentsPostId(null);
      setPostComments([]);
      return;
    }

    setActiveCommentsPostId(postId);
    fetchComments(postId);
  };

  const fetchComments = async (postId: string) => {
    try {
      const res = await fetch(`/api/posts/${postId}/comments`);
      if (res.ok) {
        const comments = await res.json();
        setPostComments(comments);
      }
    } catch (err) {
      console.error("Error loading comments", err);
    }
  };

  const handleAddCommentSubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch(`/api/posts/${postId}/comment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newCommentText }),
      });

      if (res.ok) {
        setNewCommentText("");
        fetchComments(postId);
        onRefreshPosts(); // Update comment counts
      }
    } catch (err) {
      console.error("Comment failed:", err);
    }
  };

  const handleAddNestedCommentSubmit = async (e: React.FormEvent, postId: string, parentId: string) => {
    e.preventDefault();
    if (!nestedReplyText.trim()) return;

    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch(`/api/posts/${postId}/comment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: nestedReplyText, parentId }),
      });

      if (res.ok) {
        setNestedReplyText("");
        setNestedReplyToCommentId(null);
        fetchComments(postId);
        onRefreshPosts();
      }
    } catch (err) {
      console.error("Nested reply failed:", err);
    }
  };

  const handleAuthorClick = (authorId: string) => {
    onSelectUser(authorId);
    onTabChange("profile");
  };

  return (
    <div className="flex-1 w-full flex flex-col space-y-6">
      {/* Title Header */}
      <div className="flex justify-between items-center pb-4 border-b border-zinc-100 dark:border-white/5">
        <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-[#e2e8f0] font-display">
          {title}
        </h2>
        <span className="font-mono text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
          • Real-time Synced
        </span>
      </div>

      {/* Inline Create Post Section (at top of main feed) */}
      {!isCreatePostOpen && (
        <form
          onSubmit={handleCreatePost}
          className="bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4"
        >
          <div className="flex gap-4">
            <img
              src={currentUser.avatar}
              alt={currentUser.displayName}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-violet-500/10"
            />
            <div className="flex-1">
              <textarea
                placeholder="Broadcast a new idea or project asset..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                className="w-full bg-transparent border-none text-sm text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:ring-0 outline-none resize-none"
              ></textarea>
            </div>
          </div>

          {/* Quick aesthetic attachment drawer */}
          {showImageInput && (
            <div className="border-t border-zinc-50 dark:border-white/5 pt-3 space-y-3">
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                Attach Beautiful Mock-Ups (Select or Paste URL)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {imagePresets.map((url, index) => (
                  <button
                    type="button"
                    key={index}
                    onClick={() => setImageUrl(url)}
                    className={`h-14 rounded-xl overflow-hidden border-2 transition-all ${
                      imageUrl === url ? "border-violet-500 scale-95" : "border-transparent hover:scale-105"
                    }`}
                  >
                    <img src={url} alt="preset thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
              <input
                type="url"
                placeholder="Paste custom mockup image URL..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-white/5 border border-zinc-100 dark:border-white/10 focus:border-violet-500 rounded-xl py-2 px-3 text-xs text-zinc-800 dark:text-white placeholder-zinc-500 outline-none transition-all"
              />
            </div>
          )}

          <div className="flex justify-between items-center pt-3 border-t border-zinc-50 dark:border-white/5">
            <button
              type="button"
              onClick={() => setShowImageInput(!showImageInput)}
              className={`p-2 rounded-xl flex items-center gap-2 text-xs font-semibold cursor-pointer transition-all ${
                showImageInput
                  ? "bg-violet-500/10 text-violet-500"
                  : "text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 hover:text-zinc-700 dark:hover:text-zinc-200"
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Attach Mock-Up</span>
            </button>

            <button
              type="submit"
              disabled={submittingPost || (!content.trim() && !imageUrl)}
              className="py-2 px-5 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:opacity-90 disabled:opacity-50 active:scale-[0.98] rounded-xl text-white font-semibold text-xs transition-all flex items-center gap-1.5 shadow-sm shadow-violet-500/10 cursor-pointer"
            >
              {submittingPost ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Broadcast</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Global Float Create Post Modal Popup */}
      {isCreatePostOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#050507] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 w-full max-w-lg shadow-2xl relative glass">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-zinc-100 dark:border-white/10">
              <h3 className="text-md font-bold font-display text-zinc-900 dark:text-[#e2e8f0] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-500 animate-pulse" /> New Global Broadcast
              </h3>
              <button
                onClick={onCloseCreatePost}
                className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div className="flex gap-3">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-violet-500/10"
                />
                <textarea
                  placeholder="Share code, aesthetics, designs, or ideas with the entire Code-Alpha network..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                  className="w-full bg-transparent border-none text-sm text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:ring-0 outline-none resize-none"
                  required
                ></textarea>
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800 pt-3 space-y-3">
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Select Visual Graphic Attachment (Preset Mockups)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {imagePresets.map((url, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setImageUrl(url)}
                      className={`h-12 rounded-xl overflow-hidden border-2 transition-all ${
                        imageUrl === url ? "border-violet-500 scale-95" : "border-transparent hover:scale-105"
                      }`}
                    >
                      <img src={url} alt="preset thumbnail" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="Paste custom mockup image URL..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 focus:border-violet-500 rounded-xl py-2 px-3 text-xs text-zinc-800 dark:text-white placeholder-zinc-500 outline-none transition-all"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={onCloseCreatePost}
                  className="flex-1 py-2.5 border border-zinc-200 dark:border-white/10 hover:bg-zinc-50 dark:hover:bg-white/5 rounded-xl text-zinc-500 font-semibold text-xs transition-all cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={submittingPost}
                  className="flex-1 py-2.5 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white hover:opacity-95 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-violet-500/10 cursor-pointer"
                >
                  {submittingPost ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>Transmit</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Broadcast Timeline List */}
      <div className="space-y-5">
        {posts.length === 0 ? (
          <div className="bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl p-10 text-center">
            <Sparkles className="w-8 h-8 text-violet-500/60 mx-auto mb-3 animate-pulse" />
            <h4 className="text-sm font-bold text-zinc-900 dark:text-[#e2e8f0] font-display">No Broadcasts Available</h4>
            <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
              Welcome! Be the first to publish a premium visual layout, or explore the suggestions sidebar.
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const reactionsArray = post.reactions ? Object.values(post.reactions) : [];
            const reactionsCount = reactionsArray.length;

            return (
              <article
                key={post.id}
                className="bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4 hover:border-zinc-200 dark:hover:border-white/20 transition-all relative"
              >
                {/* Repost Header Accent if applicable */}
                {post.repostedFrom && (
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-widest pb-1">
                    <Share2 className="w-3.5 h-3.5 text-violet-500" />
                    <span>Reposted from @{post.originalAuthor?.username}</span>
                  </div>
                )}

                {/* Post Author info */}
                <div className="flex justify-between items-center">
                  <div
                    onClick={() => handleAuthorClick(post.author.id)}
                    className="flex items-center gap-3 cursor-pointer group"
                  >
                    <img
                      src={post.author.avatar}
                      alt={post.author.displayName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-violet-500/15 group-hover:border-violet-500 transition-colors"
                    />
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-display flex items-center gap-1 group-hover:text-violet-500 transition-colors">
                        {post.author.displayName}
                        {post.author.isVerified && (
                          <span className="w-3.5 h-3.5 rounded-full bg-violet-600 flex items-center justify-center text-white text-[8px] font-bold">
                            ✓
                          </span>
                        )}
                      </h4>
                      <p className="text-[10px] text-zinc-400 font-mono">
                        @{post.author.username} • {new Date(post.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Options: Delete button if own post */}
                  {currentUser.id === post.userId && (
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Post Text Description */}
                {post.content && (
                  <p className="text-xs lg:text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed text-left whitespace-pre-wrap">
                    {post.content}
                  </p>
                )}

                {/* Post Image Visual Graphic block */}
                {post.image && (
                  <div className="w-full h-64 sm:h-80 md:h-96 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 relative group border border-zinc-100 dark:border-zinc-900">
                    <img
                      src={post.image}
                      alt="post attachment"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <a
                        href={post.image}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-white/80 backdrop-blur text-zinc-800 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 hover:bg-white transition-all shadow-md"
                      >
                        <ExternalLink className="w-3 h-3" /> Inspect Asset
                      </a>
                    </div>
                  </div>
                )}

                {/* Interaction metrics panel bar */}
                <div className="flex justify-between items-center pt-2.5 border-t border-zinc-50 dark:border-zinc-900 select-none relative">
                  {/* Reaction Hover/Popup launcher */}
                  <div className="flex items-center gap-1 relative">
                    <button
                      onClick={() => handleLikePost(post.id)}
                      onMouseEnter={() => setActiveReactionPostId(post.id)}
                      className={`p-2 rounded-xl flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-all ${
                        post.liked
                          ? "bg-red-500/10 text-red-500"
                          : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5 dark:hover:text-[#e2e8f0]"
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.liked ? "fill-red-500" : ""}`} />
                      <span>{post.likes.length}</span>
                    </button>

                    {/* Reactions Floating Bar */}
                    {activeReactionPostId === post.id && (
                      <div
                        onMouseLeave={() => setActiveReactionPostId(null)}
                        className="absolute bottom-11 left-0 z-30 bg-[#050507]/95 border border-white/10 p-1.5 rounded-full shadow-2xl flex gap-1.5 animate-fade-in glass-morphism"
                      >
                        {["❤️", "🔥", "😂", "😮", "👏"].map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => handleReactionClick(post.id, emoji)}
                            className="w-8 h-8 rounded-full hover:bg-zinc-800 flex items-center justify-center text-md active:scale-90 transition-transform cursor-pointer"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Active reactions pill display */}
                    {reactionsCount > 0 && (
                      <div className="flex -space-x-1 items-center bg-zinc-100 dark:bg-white/5 px-2 py-1 rounded-full text-[10px] border border-zinc-200 dark:border-white/10">
                        {reactionsArray.slice(0, 3).map((emoji, idx) => (
                          <span key={idx}>{emoji}</span>
                        ))}
                        <span className="text-zinc-500 font-bold ml-1 font-mono">{reactionsCount}</span>
                      </div>
                    )}
                  </div>

                  {/* Comment Toggle launcher */}
                  <button
                    onClick={() => handleToggleComments(post.id)}
                    className={`p-2 rounded-xl flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-all ${
                      activeCommentsPostId === post.id
                        ? "bg-violet-500/10 text-violet-500"
                        : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5 dark:hover:text-[#e2e8f0]"
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{post.commentsCount || 0}</span>
                  </button>

                  {/* Repost button */}
                  <button
                    onClick={() => handleRepostPost(post.id)}
                    className="p-2 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5 dark:hover:text-[#e2e8f0] cursor-pointer transition-all"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>{post.repostsCount || 0}</span>
                  </button>

                  {/* Bookmark Button */}
                  <button
                    onClick={() => handleBookmarkPost(post.id)}
                    className={`p-2 rounded-xl flex items-center text-xs font-semibold cursor-pointer transition-all ${
                      post.bookmarked
                        ? "bg-cyan-500/10 text-cyan-500"
                        : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5 dark:hover:text-[#e2e8f0]"
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${post.bookmarked ? "fill-cyan-500" : ""}`} />
                  </button>
                </div>

                {/* Collapsible Comments and replies drawer panel */}
                {activeCommentsPostId === post.id && (
                  <div className="border-t border-zinc-100 dark:border-white/5 pt-4 space-y-4 animate-fade-in text-left">
                    {/* List existing comments */}
                    <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                      {postComments.length === 0 ? (
                        <p className="text-xs text-zinc-400 italic text-center py-2">
                          No comments on this broadcast yet. Be the first to share your thoughts!
                        </p>
                      ) : (
                        postComments
                          .filter((c) => !c.parentId) // Main comments
                          .map((comment) => (
                            <div key={comment.id} className="space-y-2">
                              {/* Parent comment */}
                              <div className="flex gap-2.5 items-start p-2.5 rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-100/50 dark:border-white/10">
                                <img
                                  src={comment.author.avatar}
                                  alt={comment.author.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover border border-violet-500/10"
                                />
                                <div className="flex-1">
                                  <div className="flex justify-between items-center">
                                    <h5 className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 font-display flex items-center gap-1">
                                      {comment.author.displayName}
                                      {comment.author.isVerified && (
                                        <span className="w-3 h-3 rounded-full bg-violet-600 flex items-center justify-center text-white text-[7px] font-bold">
                                          ✓
                                        </span>
                                      )}
                                    </h5>
                                    <span className="text-[9px] text-zinc-400 font-mono">
                                      {new Date(comment.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1">
                                    {comment.content}
                                  </p>
                                  <button
                                    onClick={() => {
                                      setNestedReplyToCommentId(
                                        nestedReplyToCommentId === comment.id ? null : comment.id
                                      );
                                      setNestedReplyText("");
                                    }}
                                    className="text-[10px] text-violet-500 hover:underline font-bold mt-1.5 cursor-pointer"
                                  >
                                    Reply
                                  </button>
                                </div>
                              </div>

                              {/* Nested Sub replies list */}
                              {postComments
                                .filter((child) => child.parentId === comment.id)
                                .map((reply) => (
                                  <div
                                    key={reply.id}
                                    className="flex gap-2.5 items-start ml-8 p-2 rounded-2xl bg-zinc-50/50 dark:bg-zinc-900/10 border border-l-2 border-l-violet-500/30 border-zinc-100/10"
                                  >
                                    <img
                                      src={reply.author.avatar}
                                      alt={reply.author.displayName}
                                      referrerPolicy="no-referrer"
                                      className="w-6 h-6 rounded-full object-cover border border-violet-500/10"
                                    />
                                    <div className="flex-1">
                                      <div className="flex justify-between items-center">
                                        <h5 className="text-[10px] font-bold text-zinc-900 dark:text-zinc-100 font-display flex items-center gap-1">
                                          {reply.author.displayName}
                                          {reply.author.isVerified && (
                                            <span className="w-3 h-3 rounded-full bg-violet-600 flex items-center justify-center text-white text-[7px] font-bold">
                                              ✓
                                            </span>
                                          )}
                                        </h5>
                                        <span className="text-[9px] text-zinc-400 font-mono">
                                          {new Date(reply.createdAt).toLocaleDateString()}
                                        </span>
                                      </div>
                                      <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1">
                                        {reply.content}
                                      </p>
                                    </div>
                                  </div>
                                ))}

                              {/* Nested Reply form */}
                              {nestedReplyToCommentId === comment.id && (
                                <form
                                  onSubmit={(e) => handleAddNestedCommentSubmit(e, post.id, comment.id)}
                                  className="flex gap-2 ml-8 pt-1"
                                >
                                  <input
                                    type="text"
                                    placeholder={`Reply to @${comment.author.username}...`}
                                    value={nestedReplyText}
                                    onChange={(e) => setNestedReplyText(e.target.value)}
                                    className="flex-1 bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 focus:border-violet-500 rounded-xl py-1.5 px-3.5 text-xs text-zinc-800 dark:text-white placeholder-zinc-500 outline-none transition-all"
                                  />
                                  <button
                                    type="submit"
                                    className="py-1.5 px-3.5 bg-violet-600 text-white font-bold rounded-xl text-[10px] hover:bg-violet-700 transition-colors cursor-pointer"
                                  >
                                    Send
                                  </button>
                                </form>
                              )}
                            </div>
                          ))
                      )}
                    </div>

                     {/* Root add comment form */}
                    <form onSubmit={(e) => handleAddCommentSubmit(e, post.id)} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Add your review / thought on this broadcast..."
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        className="flex-1 bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 focus:border-violet-500 rounded-xl py-2 px-4 text-xs text-zinc-800 dark:text-white placeholder-zinc-500 outline-none transition-all"
                      />
                      <button
                        type="submit"
                        className="py-2 px-4 bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-bold rounded-xl text-xs hover:opacity-90 transition-all cursor-pointer flex items-center justify-center"
                      >
                        Comment
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
