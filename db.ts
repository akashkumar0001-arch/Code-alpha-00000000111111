import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

// Database file path
const DB_PATH = path.join(process.cwd(), "db.json");

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  avatar: string;
  banner: string;
  bio: string;
  location?: string;
  website?: string;
  isVerified: boolean;
  isOnline: boolean;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  content: string;
  image?: string;
  likes: string[]; // List of userIds
  bookmarks: string[]; // List of userIds
  repostsCount: number;
  repostedFrom?: string; // Original post ID if it's a repost
  reactions: { [userId: string]: string }; // userId -> reactionType (❤️, 🔥, 😂, 😮, 👏)
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  parentId?: string; // Supporting nested replies
  createdAt: string;
}

export interface Follow {
  followerId: string;
  followingId: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string; // Recipient
  type: "like" | "comment" | "follow" | "mention" | "repost" | "reaction";
  senderId: string;
  senderName: string;
  senderAvatar: string;
  postId?: string;
  commentId?: string;
  additionalInfo?: string; // e.g. reaction type or brief text
  isRead: boolean;
  createdAt: string;
}

export interface Story {
  id: string;
  userId: string;
  image: string;
  caption?: string;
  createdAt: string;
}

export interface DatabaseSchema {
  users: User[];
  posts: Post[];
  comments: Comment[];
  follows: Follow[];
  messages: Message[];
  notifications: Notification[];
  stories: Story[];
}

const DEFAULT_DB: DatabaseSchema = {
  users: [],
  posts: [],
  comments: [],
  follows: [],
  messages: [],
  notifications: [],
  stories: []
};

// Helper to read database
export function readDB(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_PATH)) {
      writeDB(DEFAULT_DB);
      seedDatabase();
      return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
    }
    const content = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(content);
  } catch (err) {
    console.error("Error reading database file", err);
    return DEFAULT_DB;
  }
}

// Helper to write database
export function writeDB(data: DatabaseSchema): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing to database file", err);
  }
}

// Seeding standard high-fidelity mock data to make the experience incredible on first load!
function seedDatabase(): void {
  const salt = bcrypt.genSaltSync(10);
  const hashedPass = bcrypt.hashSync("password123", salt);

  // 1. Core Seed Users
  const seedUsers: User[] = [
    {
      id: "alpha-ceo",
      username: "elena_dev",
      passwordHash: hashedPass,
      displayName: "Elena Rostova",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
      banner: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
      bio: "Tech Lead & Designer @CodeAlpha 🚀 Crafting the future of human connection. Let's build things that matter.",
      location: "San Francisco, CA",
      website: "code-alpha.dev/elena",
      isVerified: true,
      isOnline: true,
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "design-guru",
      username: "marcus_design",
      passwordHash: hashedPass,
      displayName: "Marcus Vance",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      banner: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=800&auto=format&fit=crop&q=80",
      bio: "Visual Artist & UI Designer. Creating aesthetics for web, mobile, and spatial experiences. Minimalist to the core. ✨",
      location: "London, UK",
      website: "behance.net/marcus_design",
      isVerified: true,
      isOnline: true,
      createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "alex-travels",
      username: "alex_wander",
      passwordHash: hashedPass,
      displayName: "Alex Rivera",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      banner: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&auto=format&fit=crop&q=80",
      bio: "Documenting remote corners of the world 🏔️ Full-time explorer, photographer, and coffee connoisseur.",
      location: "Nomadic / Bali",
      website: "alexwander.com",
      isVerified: false,
      isOnline: false,
      createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "cyber-punk",
      username: "neon_shadow",
      passwordHash: hashedPass,
      displayName: "Cyber_K",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
      banner: "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&auto=format&fit=crop&q=80",
      bio: "Synthesizer musician. Cyberpunk aesthetics enthusiast. Midnight coder. 🕹️⚡⌨️",
      location: "Tokyo, JP",
      website: "soundcloud.com/neon_shadow",
      isVerified: true,
      isOnline: true,
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  // 2. Stories
  const seedStories: Story[] = [
    {
      id: "story-1",
      userId: "alpha-ceo",
      image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600&auto=format&fit=crop&q=80",
      caption: "Late night coding session! ☕💻",
      createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "story-2",
      userId: "design-guru",
      image: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=600&auto=format&fit=crop&q=80",
      caption: "New palette experiments 🎨🎨",
      createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "story-3",
      userId: "alex-travels",
      image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=600&auto=format&fit=crop&q=80",
      caption: "Morning sunrise hike 🌅⛰️",
      createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
    }
  ];

  // 3. Posts
  const seedPosts: Post[] = [
    {
      id: "post-1",
      userId: "alpha-ceo",
      content: "Thrilled to launch Code-Alpha! 🚀 A modern visual hub built with cutting-edge UI components, fluid feedback loops, glassmorphism elements, and instant interactions. This is the playground for the next generation of visual content creators. What do you guys think? Let's talk layout, colors, and features!",
      image: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&auto=format&fit=crop&q=80",
      likes: ["design-guru", "cyber-punk"],
      bookmarks: ["design-guru"],
      repostsCount: 2,
      reactions: {
        "design-guru": "🔥",
        "cyber-punk": "❤️"
      },
      createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-2",
      userId: "design-guru",
      content: "Just finalized the design tokens for our dark theme. A delicate blend of deep indigo, high-contrast cyan glow borders, and elegant backdrop filters. Modern, cozy, and highly readable. Light mode toggle is fully synced too! 🌓 Let your eyes rest and enjoy the vibe.",
      image: "https://images.unsplash.com/photo-1541462608141-27b2c7453c6e?w=800&auto=format&fit=crop&q=80",
      likes: ["alpha-ceo", "cyber-punk", "alex-travels"],
      bookmarks: [],
      repostsCount: 1,
      reactions: {
        "alpha-ceo": "👏",
        "cyber-punk": "🔥"
      },
      createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-3",
      userId: "alex-travels",
      content: "Lost in the clouds at Mount Batur, Bali. Woke up at 3 AM to climb this active volcano, and it was absolutely worth every single step. Nature is the ultimate designer. 🌋✨⛰️ Check out this view!",
      image: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&auto=format&fit=crop&q=80",
      likes: ["alpha-ceo", "design-guru"],
      bookmarks: ["alpha-ceo"],
      repostsCount: 0,
      reactions: {
        "alpha-ceo": "😮",
        "design-guru": "❤️"
      },
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-4",
      userId: "cyber-punk",
      content: "Testing out some rich soundscapes for my next release. The midnight coding grind hits differently when paired with a modular synth and ambient low-pass filters. Live streaming the performance tomorrow night, tune in! 🕹️⚡🎧🎹",
      likes: ["alpha-ceo"],
      bookmarks: [],
      repostsCount: 0,
      reactions: {
        "alpha-ceo": "🔥"
      },
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  // 4. Comments
  const seedComments: Comment[] = [
    {
      id: "comment-1",
      postId: "post-1",
      userId: "design-guru",
      content: "This looks absolutely breathtaking! The transitions are so buttery smooth. Love the violet-cyan gradient details on the badges.",
      createdAt: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-2",
      postId: "post-1",
      userId: "cyber-punk",
      content: "Incredible project, Elena! Count me in. Let's add full synth soundscapes to interactions or premium chat bubbles! ⚡🎹",
      createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-3",
      postId: "post-1",
      userId: "alpha-ceo",
      parentId: "comment-1", // Nested reply
      content: "Thank you Marcus! The layout grid owes its balance to your outstanding core guidelines.",
      createdAt: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-4",
      postId: "post-2",
      userId: "alpha-ceo",
      content: "This dark mode palette is an absolute masterpiece. High readability, very easy on the eyes. Beautiful work!",
      createdAt: new Date(Date.now() - 16 * 60 * 60 * 1000).toISOString()
    }
  ];

  // 5. Follows
  const seedFollows: Follow[] = [
    { followerId: "alpha-ceo", followingId: "design-guru", createdAt: new Date().toISOString() },
    { followerId: "alpha-ceo", followingId: "cyber-punk", createdAt: new Date().toISOString() },
    { followerId: "design-guru", followingId: "alpha-ceo", createdAt: new Date().toISOString() },
    { followerId: "cyber-punk", followingId: "alpha-ceo", createdAt: new Date().toISOString() },
    { followerId: "alex-travels", followingId: "alpha-ceo", createdAt: new Date().toISOString() },
    { followerId: "alex-travels", followingId: "design-guru", createdAt: new Date().toISOString() }
  ];

  // 6. Messages
  const seedMessages: Message[] = [
    {
      id: "msg-1",
      senderId: "design-guru",
      receiverId: "alpha-ceo",
      content: "Hey Elena! Did you see my latest post about the dark theme tokens?",
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "msg-2",
      senderId: "alpha-ceo",
      receiverId: "design-guru",
      content: "Yes, Marcus! I just saw it and replied. The deep indigo is gorgeous.",
      createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "msg-3",
      senderId: "design-guru",
      receiverId: "alpha-ceo",
      content: "Amazing, thanks! Let's schedule a brief sync tomorrow to talk about stories animation.",
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "msg-4",
      senderId: "cyber-punk",
      receiverId: "alpha-ceo",
      content: "Hey Elena, I would love to build a premium audio plugin for Code-Alpha, check it out sometime!",
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
    }
  ];

  // 7. Notifications
  const seedNotifications: Notification[] = [
    {
      id: "notif-1",
      userId: "alpha-ceo",
      type: "like",
      senderId: "design-guru",
      senderName: "Marcus Vance",
      senderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      postId: "post-1",
      isRead: false,
      createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "notif-2",
      userId: "alpha-ceo",
      type: "comment",
      senderId: "design-guru",
      senderName: "Marcus Vance",
      senderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      postId: "post-1",
      commentId: "comment-1",
      isRead: false,
      createdAt: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "notif-3",
      userId: "alpha-ceo",
      type: "follow",
      senderId: "alex-travels",
      senderName: "Alex Rivera",
      senderAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      isRead: true,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  const initialDB: DatabaseSchema = {
    users: seedUsers,
    posts: seedPosts,
    comments: seedComments,
    follows: seedFollows,
    messages: seedMessages,
    notifications: seedNotifications,
    stories: seedStories
  };

  fs.writeFileSync(DB_PATH, JSON.stringify(initialDB, null, 2), "utf-8");
}
