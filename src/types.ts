export interface User {
  id: string;
  username: string;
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
  likes: string[];
  bookmarks?: string[];
  repostsCount?: number;
  repostedFrom?: string;
  reactions?: { [userId: string]: string };
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    isVerified: boolean;
  };
  originalAuthor?: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    isVerified: boolean;
  };
  liked?: boolean;
  bookmarked?: boolean;
  commentsCount?: number;
  userReaction?: string | null;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  parentId?: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    isVerified: boolean;
  };
}

export interface StoryGroup {
  user: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    isVerified: boolean;
  };
  stories: {
    id: string;
    userId: string;
    image: string;
    caption?: string;
    createdAt: string;
  }[];
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
}

export interface Conversation {
  partner: {
    id: string;
    username: string;
    displayName: string;
    avatar: string;
    isVerified: boolean;
    isOnline: boolean;
  };
  lastMessage?: Message;
}

export interface Notification {
  id: string;
  userId: string;
  type: "like" | "comment" | "follow" | "mention" | "repost" | "reaction";
  senderId: string;
  senderName: string;
  senderAvatar: string;
  postId?: string;
  commentId?: string;
  additionalInfo?: string;
  isRead: boolean;
  createdAt: string;
}
