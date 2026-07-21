import express, { Request, Response, NextFunction } from "express";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createServer as createViteServer } from "vite";
import {
  readDB,
  writeDB,
  User,
  Post,
  Comment,
  Follow,
  Message,
  Notification,
  Story,
} from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "code-alpha-jwt-secret-99887766";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set up standard express middlewares
  app.use(express.json());

  // Helper middleware for logging
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Authentication Middleware
  const authenticateToken = (req: any, res: Response, next: NextFunction) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({ error: "Access token is missing" });
      return;
    }

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) {
        res.status(403).json({ error: "Invalid or expired token" });
        return;
      }
      req.userId = decoded.userId;
      next();
    });
  };

  // Optional authentication middleware (doesn't fail if no token)
  const optionalAuthenticateToken = (req: any, res: Response, next: NextFunction) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      req.userId = null;
      next();
      return;
    }

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) {
        req.userId = null;
      } else {
        req.userId = decoded.userId;
      }
      next();
    });
  };

  // --- API ROUTES ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date() });
  });

  // Auth: Register
  app.post("/api/auth/register", (req, res) => {
    const { username, password, displayName, bio } = req.body;

    if (!username || !password || !displayName) {
      res.status(400).json({ error: "Username, password, and display name are required" });
      return;
    }

    const db = readDB();
    const normalizedUsername = username.trim().toLowerCase();

    const existingUser = db.users.find((u) => u.username.toLowerCase() === normalizedUsername);
    if (existingUser) {
      res.status(400).json({ error: "Username already exists" });
      return;
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    // Give them a random aesthetic avatar and banner
    const randomAvatarId = Math.floor(Math.random() * 70);
    const randomBannerId = Math.floor(Math.random() * 50);
    const avatar = `https://i.pravatar.cc/150?img=${randomAvatarId}`;
    const banner = `https://picsum.photos/800/250?random=${randomBannerId}`;

    const newUser: User = {
      id: "user-" + Math.random().toString(36).substring(2, 9),
      username: username.trim(),
      passwordHash,
      displayName: displayName.trim(),
      avatar,
      banner,
      bio: bio ? bio.trim() : "Hey there! I am using Code-Alpha.",
      isVerified: false,
      isOnline: true,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDB(db);

    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: "7d" });

    // Exclude passwordHash from user info returned
    const { passwordHash: _, ...safeUser } = newUser;
    res.status(201).json({ user: safeUser, token });
  });

  // Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required" });
      return;
    }

    const db = readDB();
    const user = db.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());

    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      res.status(400).json({ error: "Invalid username or password" });
      return;
    }

    // Update user to online status
    user.isOnline = true;
    writeDB(db);

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });

    const { passwordHash: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  });

  // Auth: Logout
  app.post("/api/auth/logout", authenticateToken, (req: any, res) => {
    const db = readDB();
    const user = db.users.find((u) => u.id === req.userId);
    if (user) {
      user.isOnline = false;
      writeDB(db);
    }
    res.json({ status: "success", message: "Logged out successfully" });
  });

  // Auth: Current User
  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    const db = readDB();
    const user = db.users.find((u) => u.id === req.userId);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const { passwordHash: _, ...safeUser } = user;
    res.json({ user: safeUser });
  });

  // Users: Get Profile by ID
  app.get("/api/users/:id", optionalAuthenticateToken, (req: any, res) => {
    const db = readDB();
    const targetId = req.params.id;
    const user = db.users.find((u) => u.id === targetId || u.username.toLowerCase() === targetId.toLowerCase());

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Gather Stats
    const userPosts = db.posts.filter((p) => p.userId === user.id);
    const followers = db.follows.filter((f) => f.followingId === user.id).map((f) => f.followerId);
    const following = db.follows.filter((f) => f.followerId === user.id).map((f) => f.followingId);

    const isFollowing = req.userId ? followers.includes(req.userId) : false;

    const { passwordHash: _, ...safeUser } = user;

    res.json({
      user: safeUser,
      stats: {
        postsCount: userPosts.length,
        followersCount: followers.length,
        followingCount: following.length,
      },
      isFollowing,
    });
  });

  // Users: Search
  app.get("/api/users-search", (req, res) => {
    const query = (req.query.q as string || "").trim().toLowerCase();
    const db = readDB();

    if (!query) {
      res.json([]);
      return;
    }

    const results = db.users
      .filter((u) => u.username.toLowerCase().includes(query) || u.displayName.toLowerCase().includes(query))
      .map(({ passwordHash, ...safeUser }) => safeUser);

    res.json(results);
  });

  // Users: Edit Profile
  app.put("/api/users/profile", authenticateToken, (req: any, res) => {
    const { displayName, bio, avatar, banner, location, website } = req.body;
    const db = readDB();
    const userIndex = db.users.findIndex((u) => u.id === req.userId);

    if (userIndex === -1) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const user = db.users[userIndex];
    if (displayName) user.displayName = displayName.trim();
    if (bio !== undefined) user.bio = bio.trim();
    if (avatar) user.avatar = avatar;
    if (banner) user.banner = banner;
    if (location !== undefined) user.location = location.trim();
    if (website !== undefined) user.website = website.trim();

    db.users[userIndex] = user;
    writeDB(db);

    const { passwordHash: _, ...safeUser } = user;
    res.json(safeUser);
  });

  // Users: Toggle Follow/Unfollow
  app.post("/api/users/:id/follow", authenticateToken, (req: any, res) => {
    const targetId = req.params.id;
    if (targetId === req.userId) {
      res.status(400).json({ error: "You cannot follow yourself" });
      return;
    }

    const db = readDB();
    const targetUser = db.users.find((u) => u.id === targetId);

    if (!targetUser) {
      res.status(404).json({ error: "User to follow not found" });
      return;
    }

    const followIndex = db.follows.findIndex(
      (f) => f.followerId === req.userId && f.followingId === targetUser.id
    );

    let isFollowing = false;

    if (followIndex > -1) {
      // Unfollow
      db.follows.splice(followIndex, 1);
    } else {
      // Follow
      db.follows.push({
        followerId: req.userId,
        followingId: targetUser.id,
        createdAt: new Date().toISOString(),
      });
      isFollowing = true;

      // Generate Notification
      const currentUser = db.users.find((u) => u.id === req.userId);
      if (currentUser) {
        db.notifications.push({
          id: "notif-" + Math.random().toString(36).substring(2, 9),
          userId: targetUser.id,
          type: "follow",
          senderId: currentUser.id,
          senderName: currentUser.displayName,
          senderAvatar: currentUser.avatar,
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    writeDB(db);
    res.json({ isFollowing });
  });

  // --- POSTS & COMMENTS ---

  // Get single post
  app.get("/api/posts/:id", optionalAuthenticateToken, (req: any, res) => {
    const db = readDB();
    const post = db.posts.find((p) => p.id === req.params.id);

    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const author = db.users.find((u) => u.id === post.userId);
    const { passwordHash, ...safeAuthor } = author || {
      id: "unknown",
      username: "deleted_user",
      displayName: "Deleted User",
      avatar: "https://i.pravatar.cc/150",
      banner: "",
      bio: "",
      isVerified: false,
      isOnline: false,
      createdAt: "",
    };

    // Calculate details
    const liked = req.userId ? post.likes.includes(req.userId) : false;
    const bookmarked = req.userId ? post.bookmarks.includes(req.userId) : false;
    const commentsCount = db.comments.filter((c) => c.postId === post.id).length;
    const userReaction = req.userId ? post.reactions[req.userId] || null : null;

    res.json({
      ...post,
      author: safeAuthor,
      liked,
      bookmarked,
      commentsCount,
      userReaction,
    });
  });

  // Posts: Create post
  app.post("/api/posts", authenticateToken, (req: any, res) => {
    const { content, image } = req.body;

    if (!content && !image) {
      res.status(400).json({ error: "Post content or image is required" });
      return;
    }

    const db = readDB();
    const newPost: Post = {
      id: "post-" + Math.random().toString(36).substring(2, 9),
      userId: req.userId,
      content: content ? content.trim() : "",
      image: image || undefined,
      likes: [],
      bookmarks: [],
      repostsCount: 0,
      reactions: {},
      createdAt: new Date().toISOString(),
    };

    db.posts.unshift(newPost);
    writeDB(db);

    const author = db.users.find((u) => u.id === req.userId);
    const { passwordHash: _, ...safeAuthor } = author!;

    res.status(201).json({
      ...newPost,
      author: safeAuthor,
      liked: false,
      bookmarked: false,
      commentsCount: 0,
      userReaction: null,
    });
  });

  // Posts: Repost/Share
  app.post("/api/posts/:id/repost", authenticateToken, (req: any, res) => {
    const postId = req.params.id;
    const db = readDB();
    const originalPost = db.posts.find((p) => p.id === postId);

    if (!originalPost) {
      res.status(404).json({ error: "Post to repost not found" });
      return;
    }

    // Create a repost content
    const author = db.users.find((u) => u.id === req.userId);
    if (!author) {
      res.status(404).json({ error: "Author not found" });
      return;
    }

    // Increment original repost count
    originalPost.repostsCount = (originalPost.repostsCount || 0) + 1;

    // Create a special repost reference post
    const newPost: Post = {
      id: "post-" + Math.random().toString(36).substring(2, 9),
      userId: req.userId,
      content: originalPost.content,
      image: originalPost.image,
      likes: [],
      bookmarks: [],
      repostsCount: 0,
      repostedFrom: originalPost.id,
      reactions: {},
      createdAt: new Date().toISOString(),
    };

    db.posts.unshift(newPost);

    // Send notification to original post owner
    if (originalPost.userId !== req.userId) {
      db.notifications.push({
        id: "notif-" + Math.random().toString(36).substring(2, 9),
        userId: originalPost.userId,
        type: "repost",
        senderId: req.userId,
        senderName: author.displayName,
        senderAvatar: author.avatar,
        postId: originalPost.id,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }

    writeDB(db);

    const { passwordHash: _, ...safeAuthor } = author;
    const originalAuthor = db.users.find((u) => u.id === originalPost.userId);
    const safeOriginalAuthor = originalAuthor ? {
      id: originalAuthor.id,
      username: originalAuthor.username,
      displayName: originalAuthor.displayName,
      avatar: originalAuthor.avatar,
      isVerified: originalAuthor.isVerified
    } : undefined;

    res.status(201).json({
      ...newPost,
      author: safeAuthor,
      originalAuthor: safeOriginalAuthor,
      liked: false,
      bookmarked: false,
      commentsCount: 0,
      userReaction: null,
    });
  });

  // Posts: Delete Post
  app.delete("/api/posts/:id", authenticateToken, (req: any, res) => {
    const db = readDB();
    const index = db.posts.findIndex((p) => p.id === req.params.id && p.userId === req.userId);

    if (index === -1) {
      res.status(404).json({ error: "Post not found or unauthorized to delete" });
      return;
    }

    db.posts.splice(index, 1);
    // Delete associated comments, notifications, bookmarks too
    db.comments = db.comments.filter((c) => c.postId !== req.params.id);
    db.notifications = db.notifications.filter((n) => n.postId !== req.params.id);

    writeDB(db);
    res.json({ success: true });
  });

  // Posts: Toggle Like
  app.post("/api/posts/:id/like", authenticateToken, (req: any, res) => {
    const db = readDB();
    const post = db.posts.find((p) => p.id === req.params.id);

    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const likeIndex = post.likes.indexOf(req.userId);
    let liked = false;

    if (likeIndex > -1) {
      post.likes.splice(likeIndex, 1);
    } else {
      post.likes.push(req.userId);
      liked = true;

      // Generate notification if not liking own post
      if (post.userId !== req.userId) {
        const currentUser = db.users.find((u) => u.id === req.userId);
        if (currentUser) {
          db.notifications.push({
            id: "notif-" + Math.random().toString(36).substring(2, 9),
            userId: post.userId,
            type: "like",
            senderId: currentUser.id,
            senderName: currentUser.displayName,
            senderAvatar: currentUser.avatar,
            postId: post.id,
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    writeDB(db);
    res.json({ liked, likesCount: post.likes.length });
  });

  // Posts: Reactions (❤️, 🔥, 😂, 😮, 👏)
  app.post("/api/posts/:id/reaction", authenticateToken, (req: any, res) => {
    const { type } = req.body; // reaction type
    const db = readDB();
    const post = db.posts.find((p) => p.id === req.params.id);

    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    if (!post.reactions) post.reactions = {};

    const currentReaction = post.reactions[req.userId];

    if (currentReaction === type) {
      // Remove reaction if clicked twice
      delete post.reactions[req.userId];
    } else {
      // Set new reaction
      post.reactions[req.userId] = type;

      // Send notification if not own post
      if (post.userId !== req.userId) {
        const currentUser = db.users.find((u) => u.id === req.userId);
        if (currentUser) {
          db.notifications.push({
            id: "notif-" + Math.random().toString(36).substring(2, 9),
            userId: post.userId,
            type: "reaction",
            senderId: currentUser.id,
            senderName: currentUser.displayName,
            senderAvatar: currentUser.avatar,
            postId: post.id,
            additionalInfo: type,
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    writeDB(db);
    res.json({ reactions: post.reactions });
  });

  // Posts: Toggle Bookmark
  app.post("/api/posts/:id/bookmark", authenticateToken, (req: any, res) => {
    const db = readDB();
    const post = db.posts.find((p) => p.id === req.params.id);

    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    if (!post.bookmarks) post.bookmarks = [];

    const index = post.bookmarks.indexOf(req.userId);
    let bookmarked = false;

    if (index > -1) {
      post.bookmarks.splice(index, 1);
    } else {
      post.bookmarks.push(req.userId);
      bookmarked = true;
    }

    writeDB(db);
    res.json({ bookmarked });
  });

  // Get comments on post
  app.get("/api/posts/:id/comments", (req, res) => {
    const db = readDB();
    const comments = db.comments.filter((c) => c.postId === req.params.id);

    // Hydrate author info
    const hydratedComments = comments.map((c) => {
      const author = db.users.find((u) => u.id === c.userId);
      const { passwordHash, ...safeAuthor } = author || {
        id: "unknown",
        username: "deleted_user",
        displayName: "Deleted User",
        avatar: "https://i.pravatar.cc/150",
        isVerified: false,
      };
      return {
        ...c,
        author: safeAuthor,
      };
    });

    res.json(hydratedComments);
  });

  // Posts: Comment
  app.post("/api/posts/:id/comment", authenticateToken, (req: any, res) => {
    const { content, parentId } = req.body;
    const postId = req.params.id;

    if (!content || !content.trim()) {
      res.status(400).json({ error: "Comment text is required" });
      return;
    }

    const db = readDB();
    const post = db.posts.find((p) => p.id === postId);

    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const newComment: Comment = {
      id: "comment-" + Math.random().toString(36).substring(2, 9),
      postId,
      userId: req.userId,
      content: content.trim(),
      parentId: parentId || undefined,
      createdAt: new Date().toISOString(),
    };

    db.comments.push(newComment);

    const currentUser = db.users.find((u) => u.id === req.userId);

    // Notify post owner (if not commenting own post)
    if (post.userId !== req.userId && currentUser) {
      db.notifications.push({
        id: "notif-" + Math.random().toString(36).substring(2, 9),
        userId: post.userId,
        type: "comment",
        senderId: currentUser.id,
        senderName: currentUser.displayName,
        senderAvatar: currentUser.avatar,
        postId: post.id,
        commentId: newComment.id,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }

    // Notify parent comment owner if nested reply
    if (parentId && currentUser) {
      const parentComment = db.comments.find((c) => c.id === parentId);
      if (parentComment && parentComment.userId !== req.userId && parentComment.userId !== post.userId) {
        db.notifications.push({
          id: "notif-" + Math.random().toString(36).substring(2, 9),
          userId: parentComment.userId,
          type: "comment",
          senderId: currentUser.id,
          senderName: currentUser.displayName,
          senderAvatar: currentUser.avatar,
          postId: post.id,
          commentId: newComment.id,
          additionalInfo: "replied to your comment",
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    writeDB(db);

    const { passwordHash: _, ...safeAuthor } = currentUser!;
    res.status(201).json({
      ...newComment,
      author: safeAuthor,
    });
  });

  // --- FEEDS & EXPLORE ---

  // Main chronological feed
  app.get("/api/feed", optionalAuthenticateToken, (req: any, res) => {
    const db = readDB();
    let posts = [...db.posts];

    // If authenticated, we can optionally prioritize posts of followed users, or keep chronological
    // For premium feel, let's keep it chronologically sorted but with rich hydration
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const hydratedPosts = posts.map((post) => {
      const author = db.users.find((u) => u.id === post.userId);
      const { passwordHash, ...safeAuthor } = author || {
        id: "unknown",
        username: "deleted_user",
        displayName: "Deleted User",
        avatar: "https://i.pravatar.cc/150",
        isVerified: false,
        isOnline: false,
        createdAt: "",
      };

      // Original author in case of a repost
      let originalAuthor = undefined;
      if (post.repostedFrom) {
        const origPost = db.posts.find((p) => p.id === post.repostedFrom);
        if (origPost) {
          const origUser = db.users.find((u) => u.id === origPost.userId);
          if (origUser) {
            originalAuthor = {
              id: origUser.id,
              username: origUser.username,
              displayName: origUser.displayName,
              avatar: origUser.avatar,
              isVerified: origUser.isVerified,
            };
          }
        }
      }

      const liked = req.userId ? post.likes.includes(req.userId) : false;
      const bookmarked = req.userId ? post.bookmarks && post.bookmarks.includes(req.userId) : false;
      const commentsCount = db.comments.filter((c) => c.postId === post.id).length;
      const userReaction = req.userId && post.reactions ? post.reactions[req.userId] || null : null;

      return {
        ...post,
        author: safeAuthor,
        originalAuthor,
        liked,
        bookmarked,
        commentsCount,
        userReaction,
      };
    });

    res.json(hydratedPosts);
  });

  // Bookmarks Feed
  app.get("/api/bookmarks", authenticateToken, (req: any, res) => {
    const db = readDB();
    const posts = db.posts.filter((p) => p.bookmarks && p.bookmarks.includes(req.userId));

    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const hydratedPosts = posts.map((post) => {
      const author = db.users.find((u) => u.id === post.userId);
      const { passwordHash, ...safeAuthor } = author!;

      const commentsCount = db.comments.filter((c) => c.postId === post.id).length;
      const liked = post.likes.includes(req.userId);
      const userReaction = post.reactions ? post.reactions[req.userId] || null : null;

      return {
        ...post,
        author: safeAuthor,
        liked,
        bookmarked: true,
        commentsCount,
        userReaction,
      };
    });

    res.json(hydratedPosts);
  });

  // User posts
  app.get("/api/users/:id/posts", optionalAuthenticateToken, (req: any, res) => {
    const db = readDB();
    const targetUser = db.users.find(
      (u) => u.id === req.params.id || u.username.toLowerCase() === req.params.id.toLowerCase()
    );

    if (!targetUser) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const posts = db.posts.filter((p) => p.userId === targetUser.id);
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const hydratedPosts = posts.map((post) => {
      const { passwordHash, ...safeAuthor } = targetUser;
      const liked = req.userId ? post.likes.includes(req.userId) : false;
      const bookmarked = req.userId ? post.bookmarks && post.bookmarks.includes(req.userId) : false;
      const commentsCount = db.comments.filter((c) => c.postId === post.id).length;
      const userReaction = req.userId && post.reactions ? post.reactions[req.userId] || null : null;

      return {
        ...post,
        author: safeAuthor,
        liked,
        bookmarked,
        commentsCount,
        userReaction,
      };
    });

    res.json(hydratedPosts);
  });

  // Explore & Suggested Users / Trending Topics
  app.get("/api/explore", optionalAuthenticateToken, (req: any, res) => {
    const db = readDB();
    const posts = [...db.posts];

    // Popular posts first (likesCount + commentsCount + repostsCount desc)
    posts.sort((a, b) => {
      const scoreA = a.likes.length + db.comments.filter((c) => c.postId === a.id).length + (a.repostsCount || 0);
      const scoreB = b.likes.length + db.comments.filter((c) => c.postId === b.id).length + (b.repostsCount || 0);
      return scoreB - scoreA;
    });

    const hydratedPosts = posts.map((post) => {
      const author = db.users.find((u) => u.id === post.userId);
      const { passwordHash, ...safeAuthor } = author || {
        id: "unknown",
        username: "deleted_user",
        displayName: "Deleted User",
        avatar: "https://i.pravatar.cc/150",
        isVerified: false,
        isOnline: false,
        createdAt: "",
      };

      const liked = req.userId ? post.likes.includes(req.userId) : false;
      const bookmarked = req.userId ? post.bookmarks && post.bookmarks.includes(req.userId) : false;
      const commentsCount = db.comments.filter((c) => c.postId === post.id).length;
      const userReaction = req.userId && post.reactions ? post.reactions[req.userId] || null : null;

      return {
        ...post,
        author: safeAuthor,
        liked,
        bookmarked,
        commentsCount,
        userReaction,
      };
    });

    // Suggested users to follow
    const suggestedUsers = db.users
      .filter((u) => u.id !== req.userId)
      .slice(0, 5)
      .map(({ passwordHash, ...safeUser }) => {
        const followed = req.userId
          ? db.follows.some((f) => f.followerId === req.userId && f.followingId === safeUser.id)
          : false;
        return {
          ...safeUser,
          isFollowing: followed,
        };
      });

    res.json({
      posts: hydratedPosts,
      suggestedUsers,
    });
  });

  // Trending Sidebar list
  app.get("/api/trending", (req, res) => {
    // Generate trending topics based on actual hashtag regex in posts content or simulated hashtags
    const hashtags: { [tag: string]: number } = {
      "#codealpha": 124,
      "#react19": 89,
      "#typescript": 62,
      "#uidesign": 53,
      "#webdev": 48,
      "#ambientcoding": 34,
      "#cyberpunk": 29,
    };

    const trending = Object.keys(hashtags).map((tag) => ({
      tag,
      postsCount: hashtags[tag],
    }));

    res.json(trending);
  });

  // Suggested Sidebar creators list
  app.get("/api/suggested-creators", optionalAuthenticateToken, (req: any, res) => {
    const db = readDB();
    const creators = db.users
      .filter((u) => u.id !== req.userId)
      .slice(0, 3)
      .map(({ passwordHash, ...safeUser }) => {
        const following = req.userId
          ? db.follows.some((f) => f.followerId === req.userId && f.followingId === safeUser.id)
          : false;
        return {
          ...safeUser,
          isFollowing: following,
        };
      });

    res.json(creators);
  });

  // --- STORIES ---

  // Get active stories
  app.get("/api/stories", (req, res) => {
    const db = readDB();
    const activeStories: any[] = [];

    // Group stories by user
    const grouped = db.stories.reduce((acc: any, story) => {
      if (!acc[story.userId]) {
        acc[story.userId] = [];
      }
      acc[story.userId].push(story);
      return acc;
    }, {});

    Object.keys(grouped).forEach((userId) => {
      const user = db.users.find((u) => u.id === userId);
      if (user) {
        const { passwordHash, ...safeUser } = user;
        // Sort stories chronologically
        grouped[userId].sort((a: Story, b: Story) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        activeStories.push({
          user: safeUser,
          stories: grouped[userId],
        });
      }
    });

    res.json(activeStories);
  });

  // Create Story
  app.post("/api/stories", authenticateToken, (req: any, res) => {
    const { image, caption } = req.body;

    if (!image) {
      res.status(400).json({ error: "Story image is required" });
      return;
    }

    const db = readDB();
    const newStory: Story = {
      id: "story-" + Math.random().toString(36).substring(2, 9),
      userId: req.userId,
      image,
      caption: caption || undefined,
      createdAt: new Date().toISOString(),
    };

    db.stories.unshift(newStory);
    writeDB(db);

    const author = db.users.find((u) => u.id === req.userId);
    const { passwordHash: _, ...safeAuthor } = author!;

    res.status(201).json({
      ...newStory,
      author: safeAuthor,
    });
  });

  // --- DIRECT MESSAGING ---

  // Conversations List
  app.get("/api/messages/conversations", authenticateToken, (req: any, res) => {
    const db = readDB();
    const userId = req.userId;

    // Get unique other users that the current user has chatted with
    const directChatPartners = new Set<string>();
    db.messages.forEach((msg) => {
      if (msg.senderId === userId) {
        directChatPartners.add(msg.receiverId);
      } else if (msg.receiverId === userId) {
        directChatPartners.add(msg.senderId);
      }
    });

    const conversations = Array.from(directChatPartners).map((partnerId) => {
      const partner = db.users.find((u) => u.id === partnerId);
      const chatHistory = db.messages.filter(
        (m) =>
          (m.senderId === userId && m.receiverId === partnerId) ||
          (m.senderId === partnerId && m.receiverId === userId)
      );

      // Sort chat chronologically and get last message
      chatHistory.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      const lastMessage = chatHistory[chatHistory.length - 1];

      const { passwordHash, ...safePartner } = partner || {
        id: partnerId,
        username: "deleted_user",
        displayName: "Deleted User",
        avatar: "https://i.pravatar.cc/150",
        isVerified: false,
        isOnline: false,
        createdAt: "",
      };

      return {
        partner: safePartner,
        lastMessage,
      };
    });

    // Sort conversations by last message date desc
    conversations.sort((a, b) => {
      const dateA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const dateB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return dateB - dateA;
    });

    res.json(conversations);
  });

  // Message history with user
  app.get("/api/messages/:userId", authenticateToken, (req: any, res) => {
    const partnerId = req.params.userId;
    const userId = req.userId;
    const db = readDB();

    const messages = db.messages.filter(
      (m) =>
        (m.senderId === userId && m.receiverId === partnerId) ||
        (m.senderId === partnerId && m.receiverId === userId)
    );

    messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    res.json(messages);
  });

  // Send message
  app.post("/api/messages", authenticateToken, (req: any, res) => {
    const { receiverId, content } = req.body;

    if (!receiverId || !content || !content.trim()) {
      res.status(400).json({ error: "Receiver and message content are required" });
      return;
    }

    const db = readDB();
    const recipient = db.users.find((u) => u.id === receiverId);

    if (!recipient) {
      res.status(404).json({ error: "Recipient user not found" });
      return;
    }

    const newMessage: Message = {
      id: "msg-" + Math.random().toString(36).substring(2, 9),
      senderId: req.userId,
      receiverId,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };

    db.messages.push(newMessage);

    // Dynamic responses / simulating chatbot messages if sending message to Elena, Marcus or CyberPunk!
    // This creates an interactive premium live feel for direct messages!
    const partner = db.users.find((u) => u.id === receiverId);
    let autoReply: Message | null = null;

    if (partner && ["alpha-ceo", "design-guru", "cyber-punk"].includes(partner.id)) {
      let replyText = "Hey! I'm away right now, but I'll reply to your Code-Alpha chat as soon as I'm online!";
      if (partner.id === "alpha-ceo") {
        replyText = `Fantastic, thank you for checking out Code-Alpha! I am currently working on scaling the database structures. Follow my feed for regular developer logs! 🚀`;
      } else if (partner.id === "design-guru") {
        replyText = `Hey there! That's excellent feedback. I'm tweaking some glassmorphism overlays right now. What do you think about our premium gradients? ✨`;
      } else if (partner.id === "cyber-punk") {
        replyText = `⚡ Sync lock confirmed. Coding up a storm with modular sound systems. Catch my synth live-stream on the timeline tomorrow! 🎧`;
      }

      // Append reply after 1.5 seconds simulated latency
      autoReply = {
        id: "msg-" + Math.random().toString(36).substring(2, 9),
        senderId: partner.id,
        receiverId: req.userId,
        content: replyText,
        createdAt: new Date(Date.now() + 1500).toISOString(),
      };
      db.messages.push(autoReply);
    }

    writeDB(db);

    res.status(201).json({
      message: newMessage,
      autoReply,
    });
  });

  // --- NOTIFICATIONS ---

  // Get notifications
  app.get("/api/notifications", authenticateToken, (req: any, res) => {
    const db = readDB();
    const userNotifications = db.notifications.filter((n) => n.userId === req.userId);

    // Sort desc (newest first)
    userNotifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json(userNotifications);
  });

  // Mark all read
  app.post("/api/notifications/mark-read", authenticateToken, (req: any, res) => {
    const db = readDB();
    db.notifications.forEach((n) => {
      if (n.userId === req.userId) {
        n.isRead = true;
      }
    });
    writeDB(db);
    res.json({ success: true });
  });

  // --- VITE DEV / PRODUCTION MIDDLEWARE ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Code-Alpha Node Server] Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical server startup error", err);
});
