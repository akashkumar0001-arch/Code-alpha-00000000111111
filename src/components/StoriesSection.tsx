import React, { useState, useEffect, useRef } from "react";
import { Plus, X, ChevronLeft, ChevronRight, Sparkles, Send } from "lucide-react";
import { StoryGroup, User } from "../types";

interface StoriesSectionProps {
  currentUser: User;
}

export default function StoriesSection({ currentUser }: StoriesSectionProps) {
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [activeGroupIndex, setActiveGroupIndex] = useState<number | null>(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number>(0);
  const [createStoryOpen, setCreateStoryOpen] = useState(false);
  const [storyImage, setStoryImage] = useState("");
  const [storyCaption, setStoryCaption] = useState("");
  const [loading, setLoading] = useState(false);

  // Story presets for user to pick beautiful images easily!
  const storyPresets = [
    "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=600&auto=format&fit=crop&q=80", // Vibrant pastel gradient
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80", // Abstract dark violet
    "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=600&auto=format&fit=crop&q=80", // Neon visual art
    "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=600&auto=format&fit=crop&q=80", // Cyberpunk alley
  ];

  const progressTimer = useRef<any>(null);
  const STORY_DURATION = 5000; // 5s story view duration
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    fetchStories();
  }, []);

  // Story auto-progression timer logic
  useEffect(() => {
    if (activeGroupIndex !== null) {
      setProgress(0);
      const intervalTime = 50;
      const step = (intervalTime / STORY_DURATION) * 100;

      if (progressTimer.current) clearInterval(progressTimer.current);

      progressTimer.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            handleNextStory();
            return 0;
          }
          return prev + step;
        });
      }, intervalTime);
    } else {
      if (progressTimer.current) clearInterval(progressTimer.current);
    }

    return () => {
      if (progressTimer.current) clearInterval(progressTimer.current);
    };
  }, [activeGroupIndex, activeStoryIndex]);

  const fetchStories = async () => {
    try {
      const res = await fetch("/api/stories");
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
      }
    } catch (err) {
      console.error("Failed to load stories:", err);
    }
  };

  const handleNextStory = () => {
    if (activeGroupIndex === null) return;
    const currentGroup = groups[activeGroupIndex];
    if (activeStoryIndex < currentGroup.stories.length - 1) {
      setActiveStoryIndex((prev) => prev + 1);
    } else {
      // Go to next user's story
      if (activeGroupIndex < groups.length - 1) {
        setActiveGroupIndex((prev) => prev! + 1);
        setActiveStoryIndex(0);
      } else {
        // End of all stories
        setActiveGroupIndex(null);
      }
    }
  };

  const handlePrevStory = () => {
    if (activeGroupIndex === null) return;
    if (activeStoryIndex > 0) {
      setActiveStoryIndex((prev) => prev - 1);
    } else {
      // Go to previous user's story
      if (activeGroupIndex > 0) {
        setActiveGroupIndex((prev) => prev! - 1);
        const prevGroup = groups[activeGroupIndex - 1];
        setActiveStoryIndex(prevGroup.stories.length - 1);
      } else {
        // First story of first user
        setProgress(0);
      }
    }
  };

  const handleCreateStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyImage) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("code_alpha_token");
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ image: storyImage, caption: storyCaption }),
      });

      if (res.ok) {
        setStoryImage("");
        setStoryCaption("");
        setCreateStoryOpen(false);
        fetchStories();
      }
    } catch (err) {
      console.error("Story creation failed", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Horizontal List View */}
      <div className="flex gap-4 p-4 overflow-x-auto bg-white dark:bg-white/[0.02] dark:backdrop-blur-md border border-zinc-100 dark:border-white/10 rounded-2xl shadow-sm scrollbar-none select-none">
        {/* Current user Add Story option */}
        <div className="flex flex-col items-center flex-shrink-0 cursor-pointer">
          <div
            onClick={() => setCreateStoryOpen(true)}
            className="w-14 h-14 rounded-full border-2 border-dashed border-zinc-300 dark:border-white/10 flex items-center justify-center relative hover:border-violet-500 hover:scale-105 transition-all"
          >
            <Plus className="w-6 h-6 text-zinc-400 hover:text-violet-500" />
            <span className="absolute bottom-[-1px] right-[-1px] w-5 h-5 bg-gradient-to-r from-violet-600 to-cyan-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow-md">
              +
            </span>
          </div>
          <span className="text-[10px] font-medium text-zinc-500 dark:text-[#e2e8f0]/60 mt-2">
            My Story
          </span>
        </div>

        {/* Dynamic group stories */}
        {groups.map((group, gIdx) => (
          <div
            key={group.user.id}
            onClick={() => {
              setActiveGroupIndex(gIdx);
              setActiveStoryIndex(0);
            }}
            className="flex flex-col items-center flex-shrink-0 cursor-pointer group"
          >
            <div className="story-ring rounded-full shadow-lg shadow-violet-500/5 group-hover:scale-105 transition-all duration-300">
              <div className="p-0.5 bg-white dark:bg-[#050507] rounded-full">
                <img
                  src={group.user.avatar}
                  alt={group.user.displayName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover"
                />
              </div>
            </div>
            <span className="text-[10px] font-semibold text-zinc-800 dark:text-[#e2e8f0]/80 mt-2 truncate max-w-[65px] font-display">
              {group.user.displayName.split(" ")[0]}
            </span>
          </div>
        ))}
      </div>

      {/* Story Viewer Modal Backdrop Overlay */}
      {activeGroupIndex !== null && groups[activeGroupIndex] && (
        <div className="fixed inset-0 z-50 bg-[#050507]/95 backdrop-blur-lg flex items-center justify-center p-4 animate-fade-in">
          <button
            onClick={() => setActiveGroupIndex(null)}
            className="absolute top-6 right-6 p-2 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer z-50"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Left Arrow Controls */}
          <button
            onClick={handlePrevStory}
            className="hidden sm:flex absolute left-8 p-3 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-colors cursor-pointer z-50"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Story Main visual Box container */}
          <div className="relative w-full max-w-md h-[75vh] sm:h-[80vh] rounded-3xl overflow-hidden bg-black shadow-2xl flex flex-col justify-between border border-white/10">
            {/* Multi story indicators segment bar */}
            <div className="absolute top-3 left-3 right-3 z-50 flex gap-1.5">
              {groups[activeGroupIndex].stories.map((s, idx) => (
                <div key={s.id} className="h-[3px] flex-1 bg-zinc-800/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-75"
                    style={{
                      width:
                        idx < activeStoryIndex
                          ? "100%"
                          : idx === activeStoryIndex
                          ? `${progress}%`
                          : "0%",
                    }}
                  ></div>
                </div>
              ))}
            </div>

            {/* Current user header in story */}
            <div className="absolute top-6 left-4 right-4 z-50 flex items-center gap-3 bg-gradient-to-b from-black/60 to-transparent p-2 rounded-xl">
              <img
                src={groups[activeGroupIndex].user.avatar}
                alt={groups[activeGroupIndex].user.displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border-2 border-violet-500/50"
              />
              <div className="text-left">
                <h4 className="text-xs font-bold text-white font-display flex items-center gap-1">
                  {groups[activeGroupIndex].user.displayName}
                  {groups[activeGroupIndex].user.isVerified && (
                    <span className="w-3.5 h-3.5 rounded-full bg-violet-600 flex items-center justify-center text-white text-[8px] font-bold">
                      ✓
                    </span>
                  )}
                </h4>
                <p className="text-[9px] text-zinc-300 font-mono">
                  {new Date(groups[activeGroupIndex].stories[activeStoryIndex].createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            {/* Story Visual Center Image */}
            <div
              className="w-full h-full bg-cover bg-center absolute inset-0 filter blur-sm scale-110 opacity-40"
              style={{ backgroundImage: `url(${groups[activeGroupIndex].stories[activeStoryIndex].image})` }}
            ></div>
            <img
              src={groups[activeGroupIndex].stories[activeStoryIndex].image}
              alt="Story display"
              className="relative w-full h-full object-contain z-10"
            />

            {/* Story bottom Caption section */}
            {groups[activeGroupIndex].stories[activeStoryIndex].caption && (
              <div className="absolute bottom-6 left-4 right-4 z-40 bg-black/60 backdrop-blur-md p-4 rounded-2xl text-center border border-white/5">
                <p className="text-sm font-semibold text-white tracking-wide">
                  {groups[activeGroupIndex].stories[activeStoryIndex].caption}
                </p>
              </div>
            )}
          </div>

          {/* Right Arrow Controls */}
          <button
            onClick={handleNextStory}
            className="hidden sm:flex absolute right-8 p-3 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-colors cursor-pointer z-50"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Story Creator Modal Popup Panel */}
      {createStoryOpen && (
        <div className="fixed inset-0 z-50 bg-[#050507]/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#050507] border border-white/10 rounded-3xl p-6 w-full max-w-md shadow-2xl text-white glass">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold font-display bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-400" /> Create Epic Story
              </h3>
              <button
                onClick={() => setCreateStoryOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStorySubmit} className="space-y-5">
              {/* Preset selectors or custom input */}
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Select Visual Style Accent:
                </label>
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {storyPresets.map((presetUrl) => (
                    <button
                      type="button"
                      key={presetUrl}
                      onClick={() => setStoryImage(presetUrl)}
                      className={`h-16 rounded-xl overflow-hidden border-2 transition-all relative ${
                        storyImage === presetUrl
                          ? "border-violet-500 scale-95"
                          : "border-transparent hover:scale-105"
                      }`}
                    >
                      <img src={presetUrl} className="w-full h-full object-cover" alt="story style preset" />
                    </button>
                  ))}
                </div>

                <div className="text-center text-xs text-zinc-500 my-2">-- OR --</div>

                <input
                  type="url"
                  placeholder="Paste custom visual image URL..."
                  value={storyImage}
                  onChange={(e) => setStoryImage(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Story Caption Message
                </label>
                <input
                  type="text"
                  placeholder="What's happening? (e.g. Code grinds! 🚀)"
                  value={storyCaption}
                  onChange={(e) => setStoryCaption(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-500 outline-none transition-all"
                  maxLength={50}
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setCreateStoryOpen(false)}
                  className="flex-1 py-3 border border-white/10 hover:bg-white/5 rounded-xl text-zinc-400 font-semibold text-xs transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !storyImage}
                  className="flex-1 py-3 bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:opacity-90 active:scale-[0.98] rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-500/10 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>Deploy Story</span>
                      <Send className="w-3.5 h-3.5" />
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
