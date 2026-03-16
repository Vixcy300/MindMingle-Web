export interface UserProfile {
  uid: string;
  username: string;
  profilePicture: string;
  skillsCanTeach: string[];
  skillsWantToLearn: string[];
  bio: string;
  xp: number;
  streak: number;
  lastActive: string;
  badges: string[];
}

export interface Course {
  id: string;
  teacherUid: string;
  title: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  previewVideoUrl: string;
  units: string[];
  category: string;
  rating: number;
  ratingCount: number;
  timestamp?: any;
}

export interface LearningRequest {
  id: string;
  fromUid: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: string;
}

export interface LearningSession {
  id: string;
  learnerUid: string;
  teacherUid: string;
  courseId: string;
  status: 'in-progress' | 'completed';
  timestamp: string;
}

export interface QuizResult {
  id: string;
  sessionId: string;
  learnerUid: string;
  score: number;
  xpEarned: number;
  timestamp: string;
}

export interface Rating {
  id: string;
  fromUid: string;
  toUid: string;
  teachingQuality: number;
  communication: number;
  courseClarity: number;
  knowledgeLevel: number;
  comment: string;
  timestamp: string;
}

export interface Message {
  id: string;
  senderUid: string;
  receiverUid: string;
  text: string;
  timestamp: any;
  read: boolean;
}

export interface Enrollment {
  uid: string;
  courseId: string;
  timestamp: number;
  completedUnits: number[];
}

export const SKILL_CATEGORIES = [
  'Technology',
  'Music',
  'Art',
  'Languages',
  'Fitness',
  'Business',
  'Academics'
];
