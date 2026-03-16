import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot,
  doc,
  getDoc,
  orderBy
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, Course, LearningRequest, SKILL_CATEGORIES, Rating, Message } from './types';
import { skillService } from './services/skillService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { 
  Search, 
  User as UserIcon, 
  BookOpen, 
  MessageSquare, 
  Plus, 
  Star, 
  Zap, 
  Trophy,
  LogOut,
  Check,
  X,
  ChevronRight,
  Play,
  Mail,
  Lock,
  Send,
  GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Toaster, toast } from 'react-hot-toast';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const AuthScreen = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error(error);
      toast.error('Google login failed');
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 text-white overflow-hidden relative">
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 w-full max-w-md"
      >
        <div className="text-center mb-12">
          <h1 className="text-7xl font-black tracking-tighter mb-2 italic">MINDMINGLE</h1>
          <p className="text-emerald-400 font-mono text-sm tracking-widest uppercase">Exchange Skills, Not Money</p>
        </div>

        <div className="bg-white/5 border border-white/10 p-8 rounded-3xl backdrop-blur-xl">
          <h2 className="text-2xl font-bold mb-6 text-center">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>

          <form onSubmit={handleEmailAuth} className="space-y-4 mb-8">
            <div className="space-y-2">
              <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input 
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="email@example.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input 
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-emerald-500 text-black font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100"
            >
              {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
            </button>
          </form>

          <div className="relative mb-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#0a0a0a] px-2 text-gray-500 font-mono">Or continue with</span>
            </div>
          </div>

          <button 
            onClick={handleGoogleLogin}
            className="w-full py-4 bg-white text-black font-bold rounded-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all"
          >
            <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google" />
            Google
          </button>

          <p className="mt-8 text-center text-sm text-gray-500">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-emerald-400 font-bold hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const ProfileSetup = ({ user, onComplete }: { user: User, onComplete: () => void }) => {
  const [username, setUsername] = useState(user.displayName || '');
  const [bio, setBio] = useState('');
  const [teach, setTeach] = useState<string[]>([]);
  const [learn, setLearn] = useState<string[]>([]);
  const [newTeachSkill, setNewTeachSkill] = useState('');
  const [newLearnSkill, setNewLearnSkill] = useState('');

  const handleSave = async () => {
    if (!username || teach.length === 0 || learn.length === 0) {
      toast.error('Please fill in all required fields');
      return;
    }
    try {
      await skillService.saveProfile({
        username,
        bio,
        skillsCanTeach: teach,
        skillsWantToLearn: learn,
        profilePicture: user.photoURL || '',
        xp: 0,
        streak: 0,
        badges: []
      });
      onComplete();
    } catch (error) {
      console.error(error);
      toast.error('Failed to save profile');
    }
  };

  const toggleSkill = (skill: string, list: string[], setList: (s: string[]) => void) => {
    if (list.includes(skill)) {
      setList(list.filter(s => s !== skill));
    } else {
      setList([...list, skill]);
    }
  };

  const addCustomSkill = (skill: string, list: string[], setList: (s: string[]) => void, clearInput: () => void) => {
    const trimmed = skill.trim();
    if (trimmed && !list.includes(trimmed)) {
      setList([...list, trimmed]);
      clearInput();
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6 pb-24">
      <div className="max-w-md mx-auto">
        <h2 className="text-4xl font-black tracking-tight mb-8">Setup Profile</h2>
        
        <div className="space-y-8">
          <div>
            <label className="block text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Username</label>
            <input 
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Bio</label>
            <textarea 
              value={bio}
              onChange={e => setBio(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors h-24"
              placeholder="Tell us about yourself..."
            />
          </div>

          <div id="teach-section">
            <label className="block text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">I can teach</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {SKILL_CATEGORIES.map(skill => (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill, teach, setTeach)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium transition-all",
                    teach.includes(skill) ? "bg-emerald-500 text-black" : "bg-white/5 text-gray-400 hover:bg-white/10"
                  )}
                >
                  {skill}
                </button>
              ))}
              {teach.filter(s => !SKILL_CATEGORIES.includes(s)).map(skill => (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill, teach, setTeach)}
                  className="px-4 py-2 rounded-full text-sm font-medium bg-emerald-500 text-black transition-all"
                >
                  {skill}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input 
                value={newTeachSkill}
                onChange={e => setNewTeachSkill(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCustomSkill(newTeachSkill, teach, setTeach, () => setNewTeachSkill(''))}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-emerald-500"
                placeholder="Add custom skill..."
              />
              <button 
                onClick={() => addCustomSkill(newTeachSkill, teach, setTeach, () => setNewTeachSkill(''))}
                className="p-2 bg-emerald-500/20 text-emerald-500 rounded-xl hover:bg-emerald-500/30"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div id="learn-section">
            <label className="block text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">I want to learn</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {SKILL_CATEGORIES.map(skill => (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill, learn, setLearn)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium transition-all",
                    learn.includes(skill) ? "bg-indigo-500 text-white" : "bg-white/5 text-gray-400 hover:bg-white/10"
                  )}
                >
                  {skill}
                </button>
              ))}
              {learn.filter(s => !SKILL_CATEGORIES.includes(s)).map(skill => (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill, learn, setLearn)}
                  className="px-4 py-2 rounded-full text-sm font-medium bg-indigo-500 text-white transition-all"
                >
                  {skill}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input 
                value={newLearnSkill}
                onChange={e => setNewLearnSkill(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCustomSkill(newLearnSkill, learn, setLearn, () => setNewLearnSkill(''))}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500"
                placeholder="Add custom skill..."
              />
              <button 
                onClick={() => addCustomSkill(newLearnSkill, learn, setLearn, () => setNewLearnSkill(''))}
                className="p-2 bg-indigo-500/20 text-indigo-500 rounded-xl hover:bg-indigo-500/30"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button 
            onClick={handleSave}
            className="w-full py-4 bg-white text-black font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all mt-8"
          >
            Start Mingling
          </button>
        </div>
      </div>
    </div>
  );
};

const DiscoverTab = ({ userProfile, onShowProfile }: { userProfile: UserProfile, onShowProfile: (u: UserProfile) => void }) => {
  const [potentialMatches, setPotentialMatches] = useState<UserProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [exitX, setExitX] = useState<number | string>(0);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0, 1, 1, 1, 0]);
  
  const likeOpacity = useTransform(x, [50, 150], [0, 1]);
  const nopeOpacity = useTransform(x, [-150, -50], [1, 0]);
  
  const bgGreenOpacity = useTransform(x, [0, 150], [0, 0.3]);
  const bgRedOpacity = useTransform(x, [-150, 0], [0.3, 0]);

  useEffect(() => {
    const fetchMatches = async () => {
      const matches = await skillService.findMatches(userProfile);
      setPotentialMatches(matches);
    };
    fetchMatches();
  }, [userProfile]);

  const handleSwipe = async (direction: 'left' | 'right') => {
    setExitX(direction === 'left' ? -1000 : 1000);
    
    if (direction === 'right') {
      const target = potentialMatches[currentIndex];
      await skillService.sendRequest(target.uid);
      toast.success(`Request sent to ${target.username}!`);
    }
    
    // Small delay to allow exit animation to start
    setTimeout(() => {
      setCurrentIndex(prev => prev + 1);
      x.set(0);
    }, 50);
  };

  if (currentIndex >= potentialMatches.length) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center p-6">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4">
          <Search className="w-8 h-8 text-gray-500" />
        </div>
        <h3 className="text-xl font-bold mb-2">No more matches</h3>
        <p className="text-gray-500">Check back later for new skill swappers!</p>
      </div>
    );
  }

  const current = potentialMatches[currentIndex];

  return (
    <div className="p-4 flex flex-col items-center relative overflow-hidden h-[75vh]">
      {/* Background Swipe Indicators */}
      <motion.div 
        style={{ opacity: bgRedOpacity }}
        className="absolute inset-0 bg-red-600 pointer-events-none z-0"
      />
      <motion.div 
        style={{ opacity: bgGreenOpacity }}
        className="absolute inset-0 bg-emerald-600 pointer-events-none z-0"
      />

      <div className="relative w-full max-w-sm aspect-[3/4] z-10">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={current.uid}
            style={{ x, rotate, opacity }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x > 100) {
                handleSwipe('right');
              } else if (info.offset.x < -100) {
                handleSwipe('left');
              }
            }}
            onTap={() => onShowProfile(current)}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ x: exitX, opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
            whileDrag={{ scale: 1.05 }}
            className="absolute inset-0 bg-white/5 border border-white/10 rounded-3xl overflow-hidden cursor-grab active:cursor-grabbing shadow-2xl"
          >
            {/* Swipe Overlays */}
            <motion.div 
              style={{ opacity: likeOpacity }}
              className="absolute top-10 left-10 z-20 border-4 border-emerald-500 text-emerald-500 px-4 py-2 rounded-xl font-black text-3xl rotate-[-15deg] uppercase pointer-events-none"
            >
              Accept
            </motion.div>
            <motion.div 
              style={{ opacity: nopeOpacity }}
              className="absolute top-10 right-10 z-20 border-4 border-red-500 text-red-500 px-4 py-2 rounded-xl font-black text-3xl rotate-[15deg] uppercase pointer-events-none"
            >
              Reject
            </motion.div>

            <img 
              src={current.profilePicture || `https://picsum.photos/seed/${current.uid}/400/600`}
              className="w-full h-full object-cover pointer-events-none"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
            
            <div className="absolute bottom-0 left-0 right-0 p-6 pointer-events-none">
              <div className="flex justify-between items-start mb-1">
                <h3 className="text-3xl font-black">{current.username}</h3>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onShowProfile(current);
                  }}
                  className="p-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 hover:scale-110 transition-transform pointer-events-auto"
                >
                  <UserIcon className="w-4 h-4" />
                </button>
              </div>
              <p className="text-gray-300 text-sm mb-4 line-clamp-2">{current.bio}</p>
              
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">Can Teach</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {current.skillsCanTeach.map(s => (
                      <span key={s} className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] rounded-full border border-emerald-500/30">{s}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400">Wants to Learn</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {current.skillsWantToLearn.map(s => (
                      <span key={s} className="px-2 py-0.5 bg-indigo-500/20 text-indigo-400 text-[10px] rounded-full border border-indigo-500/30">{s}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex gap-6 mt-8 z-20">
        <button 
          onClick={() => handleSwipe('left')}
          className="w-16 h-16 bg-white/5 border border-white/10 rounded-full flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/50 transition-all active:scale-90 shadow-lg"
        >
          <X className="w-8 h-8 text-red-500" />
        </button>
        <button 
          onClick={() => handleSwipe('right')}
          className="w-16 h-16 bg-white/5 border border-white/10 rounded-full flex items-center justify-center hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-all active:scale-90 shadow-lg"
        >
          <Check className="w-8 h-8 text-emerald-500" />
        </button>
      </div>
    </div>
  );
};

const RequestsTab = ({ userProfile, onOpenChat, onShowProfile }: { userProfile: UserProfile, onOpenChat: (otherUid: string) => void, onShowProfile: (u: UserProfile) => void }) => {
  const [requests, setRequests] = useState<LearningRequest[]>([]);
  const [acceptedRequests, setAcceptedRequests] = useState<LearningRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});

  useEffect(() => {
    const q = query(
      collection(db, 'requests'),
      where('toUid', '==', userProfile.uid),
      where('status', '==', 'pending')
    );
    
    const unsubscribePending = onSnapshot(q, async (snap) => {
      const pendingReqs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as LearningRequest));
      setRequests(pendingReqs);
      
      // Fetch profiles for pending requests
      const uids = new Set<string>();
      pendingReqs.forEach(r => uids.add(r.fromUid));
      
      const profileMap: Record<string, UserProfile> = { ...profiles };
      let changed = false;
      for (const uid of uids) {
        if (!profileMap[uid]) {
          const p = await skillService.getProfile(uid);
          if (p) {
            profileMap[uid] = p;
            changed = true;
          }
        }
      }
      if (changed) setProfiles(profileMap);
      setLoading(false);
    });

    const fetchAccepted = async () => {
      const accepted = await skillService.getAcceptedRequests();
      setAcceptedRequests(accepted);
      
      // Fetch profiles for accepted requests
      const uids = new Set<string>();
      accepted.forEach(r => {
        uids.add(r.fromUid === userProfile.uid ? r.toUid : r.fromUid);
      });
      
      const profileMap: Record<string, UserProfile> = { ...profiles };
      let changed = false;
      for (const uid of uids) {
        if (!profileMap[uid]) {
          const p = await skillService.getProfile(uid);
          if (p) {
            profileMap[uid] = p;
            changed = true;
          }
        }
      }
      if (changed) setProfiles(profileMap);
    };

    fetchAccepted();

    return () => {
      unsubscribePending();
    };
  }, [userProfile]);

  const handleAction = async (id: string, status: 'accepted' | 'rejected') => {
    await skillService.updateRequestStatus(id, status);
    toast.success(`Request ${status}`);
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading inbox...</div>;

  return (
    <div className="p-4 space-y-8">
      <section>
        <h2 className="text-2xl font-black mb-6">Incoming Requests</h2>
        {requests.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-white/5 rounded-2xl border border-white/10 border-dashed">
            No pending requests
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map(req => {
              const profile = profiles[req.fromUid];
              return (
                <div key={req.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
                  <div 
                    className="flex items-center gap-3 cursor-pointer group"
                    onClick={() => profile && onShowProfile(profile)}
                  >
                    <div className="w-12 h-12 bg-white/10 rounded-full overflow-hidden border border-white/10 group-hover:border-emerald-500 transition-colors">
                      <img src={profile?.profilePicture || `https://picsum.photos/seed/${req.fromUid}/100/100`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-bold group-hover:text-emerald-400 transition-colors">{profile?.username || 'New Request'}</p>
                      <p className="text-xs text-gray-500">{new Date(req.timestamp).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleAction(req.id, 'rejected')} className="p-2 bg-red-500/20 text-red-500 rounded-lg hover:bg-red-500/30 transition-colors"><X className="w-5 h-5" /></button>
                    <button onClick={() => handleAction(req.id, 'accepted')} className="p-2 bg-emerald-500/20 text-emerald-500 rounded-lg hover:bg-emerald-500/30 transition-colors"><Check className="w-5 h-5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-2xl font-black mb-6">Active Chats</h2>
        {acceptedRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-white/5 rounded-2xl border border-white/10 border-dashed">
            No active chats yet
          </div>
        ) : (
          <div className="space-y-4">
            {acceptedRequests.map(req => {
              const otherUid = req.fromUid === userProfile.uid ? req.toUid : req.fromUid;
              const profile = profiles[otherUid];
              return (
                <div 
                  key={req.id} 
                  className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between hover:bg-white/10 transition-all group"
                >
                  <div 
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => profile && onShowProfile(profile)}
                  >
                    <div className="w-14 h-14 bg-white/10 rounded-full overflow-hidden border-2 border-emerald-500/30 hover:border-emerald-500 transition-colors">
                      <img src={profile?.profilePicture || `https://picsum.photos/seed/${otherUid}/100/100`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-bold text-lg hover:text-emerald-400 transition-colors">{profile?.username || 'Loading...'}</p>
                      <p className="text-xs text-emerald-400 font-mono uppercase tracking-widest">Connected</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => onOpenChat(otherUid)}
                    className="p-3 bg-white/5 rounded-full hover:bg-emerald-500 hover:text-black transition-all"
                  >
                    <MessageSquare className="w-5 h-5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

const ChatView = ({ userProfile, otherUid, onBack }: { userProfile: UserProfile, otherUid: string, onBack: () => void }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [otherProfile, setOtherProfile] = useState<UserProfile | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchOther = async () => {
      const p = await skillService.getProfile(otherUid);
      setOtherProfile(p);
    };
    fetchOther();

    const unsubscribe = skillService.subscribeToMessages(otherUid, (msgs) => {
      setMessages(msgs);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    return () => unsubscribe();
  }, [otherUid]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    const text = inputText;
    setInputText('');
    try {
      await skillService.sendMessage(otherUid, text);
    } catch (error) {
      console.error(error);
      toast.error('Failed to send message');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#050505] flex flex-col">
      <header className="p-4 border-b border-white/10 flex items-center gap-4 bg-black/50 backdrop-blur-xl">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full"><X className="w-6 h-6" /></button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-emerald-500/50">
            <img src={otherProfile?.profilePicture || `https://picsum.photos/seed/${otherUid}/100/100`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
          </div>
          <div>
            <h3 className="font-bold">{otherProfile?.username || 'Loading...'}</h3>
            <p className="text-[10px] text-emerald-400 font-mono uppercase tracking-widest">Online</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => {
          const isMe = m.senderUid === userProfile.uid;
          return (
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              key={m.id || i} 
              className={cn(
                "flex w-full",
                isMe ? "justify-end" : "justify-start"
              )}
            >
              <div className={cn(
                "max-w-[80%] p-4 rounded-2xl text-sm shadow-lg",
                isMe 
                  ? "bg-emerald-500 text-black rounded-tr-none" 
                  : "bg-white/10 text-white border border-white/10 rounded-tl-none"
              )}>
                {m.text}
                <div className={cn(
                  "text-[8px] mt-1 opacity-50 font-mono",
                  isMe ? "text-black" : "text-gray-400"
                )}>
                  {m.timestamp ? new Date(m.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Sending...'}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-white/10 bg-black/50 backdrop-blur-xl flex gap-2">
        <input 
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
        />
        <button 
          type="submit"
          className="p-4 bg-emerald-500 text-black rounded-xl hover:scale-105 active:scale-95 transition-all"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

const RatingStars = ({ rating, max = 5, onRate }: { rating: number, max?: number, onRate?: (val: number) => void }) => {
  return (
    <div className="flex gap-1">
      {[...Array(max)].map((_, i) => (
        <button
          key={i}
          type="button"
          disabled={!onRate}
          onClick={() => onRate?.(i + 1)}
          className={cn(
            "transition-all",
            i < rating ? "text-yellow-500" : "text-gray-600",
            onRate && "hover:scale-110 active:scale-90"
          )}
        >
          <Star className={cn("w-4 h-4", i < rating && "fill-current")} />
        </button>
      ))}
    </div>
  );
};

const RatingModal = ({ teacher, onClose, onRatingSubmitted }: { teacher: UserProfile, onClose: () => void, onRatingSubmitted: () => void }) => {
  const [ratings, setRatings] = useState({
    teachingQuality: 0,
    communication: 0,
    courseClarity: 0,
    knowledgeLevel: 0
  });
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.values(ratings).some(v => v === 0)) {
      toast.error('Please rate all categories');
      return;
    }
    setSubmitting(true);
    try {
      if (!auth.currentUser) return;
      await skillService.submitRating({
        fromUid: auth.currentUser.uid,
        toUid: teacher.uid,
        ...ratings,
        comment
      });
      toast.success('Rating submitted!');
      onRatingSubmitted();
      onClose();
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-[#0a0a0a] border border-white/10 w-full max-w-md rounded-3xl p-8 space-y-6"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-black">Rate {teacher.username}</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full"><X className="w-6 h-6" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {[
              { key: 'teachingQuality', label: 'Teaching Quality' },
              { key: 'communication', label: 'Communication' },
              { key: 'courseClarity', label: 'Course Clarity' },
              { key: 'knowledgeLevel', label: 'Knowledge Level' }
            ].map(({ key, label }) => (
              <div key={key} className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-400">{label}</span>
                <RatingStars 
                  rating={ratings[key as keyof typeof ratings]} 
                  onRate={(val) => setRatings(prev => ({ ...prev, [key]: val }))} 
                />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Comment (Optional)</label>
            <textarea 
              value={comment}
              onChange={e => setComment(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm h-24 focus:outline-none focus:border-emerald-500 transition-colors"
              placeholder="Share your experience..."
            />
          </div>

          <button 
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-emerald-500 text-black font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Rating'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const ProfileTab = ({ userProfile, isOwnProfile = true }: { userProfile: UserProfile, isOwnProfile?: boolean }) => {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [showRatingModal, setShowRatingModal] = useState(false);

  useEffect(() => {
    const fetchRatings = async () => {
      const data = await skillService.getRatings(userProfile.uid);
      setRatings(data);
    };
    fetchRatings();
  }, [userProfile.uid]);

  const avgRating = ratings.length > 0 
    ? (ratings.reduce((acc, r) => acc + (r.teachingQuality + r.communication + r.courseClarity + r.knowledgeLevel) / 4, 0) / ratings.length).toFixed(1)
    : 'N/A';

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-emerald-500 p-1">
            <img 
              src={userProfile.profilePicture || `https://picsum.photos/seed/${userProfile.uid}/200/200`} 
              className="w-full h-full object-cover rounded-full"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-black text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
            <Zap className="w-3 h-3 fill-current" />
            LVL {Math.floor(userProfile.xp / 100) + 1}
          </div>
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-black">{userProfile.username}</h2>
              <p className="text-gray-500 text-sm">{userProfile.bio || 'No bio yet'}</p>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 text-yellow-500 justify-end">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-xl font-black">{avgRating}</span>
              </div>
              <p className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">{ratings.length} Reviews</p>
            </div>
          </div>
        </div>
      </div>

      {!isOwnProfile && (
        <button 
          onClick={() => setShowRatingModal(true)}
          className="w-full py-4 bg-emerald-500 text-black font-bold rounded-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all"
        >
          <Star className="w-5 h-5" />
          Rate this Teacher
        </button>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-orange-400 mb-1">
            <Zap className="w-4 h-4 fill-current" />
            <span className="text-xs font-mono uppercase tracking-widest">XP Points</span>
          </div>
          <p className="text-2xl font-black">{userProfile.xp}</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-emerald-400 mb-1">
            <Trophy className="w-4 h-4" />
            <span className="text-xs font-mono uppercase tracking-widest">Streak</span>
          </div>
          <p className="text-2xl font-black">{userProfile.streak} Days</p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500 mb-3">Skills I Teach</h3>
          <div className="flex flex-wrap gap-2">
            {userProfile.skillsCanTeach.map(skill => (
              <span key={skill} className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-sm font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500 mb-3">Skills I Want</h3>
          <div className="flex flex-wrap gap-2">
            {userProfile.skillsWantToLearn.map(skill => (
              <span key={skill} className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-sm font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500 mb-4">Badges</h3>
        <div className="flex gap-4">
          {userProfile.badges.length === 0 ? (
            <p className="text-sm text-gray-600 italic">No badges earned yet. Start teaching!</p>
          ) : (
            userProfile.badges.map(badge => (
              <div key={badge} className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                <Star className="w-6 h-6 text-yellow-500" />
              </div>
            ))
          )}
        </div>
      </div>

      {ratings.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500">Recent Feedback</h3>
          <div className="space-y-3">
            {ratings.slice(0, 3).map(r => (
              <div key={r.id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <RatingStars rating={Math.round((r.teachingQuality + r.communication + r.courseClarity + r.knowledgeLevel) / 4)} />
                  <span className="text-[10px] text-gray-500 font-mono">{new Date(r.timestamp).toLocaleDateString()}</span>
                </div>
                {r.comment && <p className="text-sm text-gray-300 italic">"{r.comment}"</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {isOwnProfile && (
        <button 
          onClick={() => signOut(auth)}
          className="w-full py-4 bg-white/5 border border-white/10 text-red-500 font-bold rounded-xl flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      )}

      {showRatingModal && (
        <RatingModal 
          teacher={userProfile} 
          onClose={() => setShowRatingModal(false)} 
          onRatingSubmitted={() => {
            skillService.getRatings(userProfile.uid).then(setRatings);
          }}
        />
      )}
    </div>
  );
};

const CourseUpload = ({ onBack, userProfile }: { onBack: () => void, userProfile: UserProfile }) => {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [diff, setDiff] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [category, setCategory] = useState(SKILL_CATEGORIES[0]);

  const handleUpload = async () => {
    if (!title || !desc) {
      toast.error('Please fill in all fields');
      return;
    }
    try {
      await skillService.uploadCourse({
        teacherUid: userProfile.uid,
        title,
        description: desc,
        difficulty: diff,
        category,
        previewVideoUrl: 'https://example.com/preview.mp4',
        units: ['Unit 1', 'Unit 2'],
        rating: 0,
        ratingCount: 0
      });
      toast.success('Course uploaded!');
      onBack();
    } catch (error) {
      console.error(error);
      toast.error('Upload failed');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4 mb-4">
        <button onClick={onBack} className="p-2 bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
        <h2 className="text-2xl font-black">Upload Course</h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-2">Course Title</label>
          <input 
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500"
            placeholder="e.g. Master React in 10 Days"
          />
        </div>

        <div>
          <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-2">Description</label>
          <textarea 
            value={desc}
            onChange={e => setDesc(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 h-24"
            placeholder="What will learners achieve?"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-2">Difficulty</label>
            <select 
              value={diff}
              onChange={e => setDiff(e.target.value as any)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-2">Category</label>
            <select 
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none"
            >
              {SKILL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="p-8 border-2 border-dashed border-white/10 rounded-2xl text-center">
          <Plus className="w-8 h-8 mx-auto mb-2 text-gray-500" />
          <p className="text-xs text-gray-500">Upload Unit Videos & Preview Clip</p>
        </div>

        <button 
          onClick={handleUpload}
          className="w-full py-4 bg-emerald-500 text-black font-bold rounded-xl hover:scale-[1.02] transition-all"
        >
          Publish Course
        </button>
      </div>
    </div>
  );
};

const StudyView = ({ course, onBack }: { course: Course, onBack: () => void }) => {
  const [enrollment, setEnrollment] = useState<any>(null);
  const [activeUnit, setActiveUnit] = useState(0);

  useEffect(() => {
    const fetchEnrollment = async () => {
      const data = await skillService.getEnrollment(course.id);
      setEnrollment(data);
    };
    fetchEnrollment();
  }, [course.id]);

  const handleComplete = async (index: number) => {
    await skillService.updateProgress(course.id, index);
    const data = await skillService.getEnrollment(course.id);
    setEnrollment(data);
    toast.success('Unit completed!');
  };

  const completedCount = enrollment?.completedUnits?.length || 0;
  const progress = (completedCount / course.units.length) * 100;

  return (
    <div className="min-h-screen bg-[#050505] pb-24">
      <div className="p-6 flex items-center gap-4 border-b border-white/5 bg-black/50 backdrop-blur-md sticky top-0 z-20">
        <button onClick={onBack} className="p-2 bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
        <div>
          <h2 className="text-xl font-black">{course.title}</h2>
          <div className="flex items-center gap-2 mt-1">
            <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-emerald-500"
              />
            </div>
            <span className="text-[10px] font-mono text-gray-500">{Math.round(progress)}% COMPLETE</span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-8">
        <div className="aspect-video bg-white/5 rounded-3xl border border-white/10 flex items-center justify-center relative overflow-hidden">
          <img src={`https://picsum.photos/seed/${course.id}_${activeUnit}/800/450`} className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 bg-emerald-500 text-black rounded-full flex items-center justify-center hover:scale-110 transition-transform cursor-pointer shadow-2xl shadow-emerald-500/20">
              <Play className="w-10 h-10 fill-current ml-1" />
            </div>
          </div>
          <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
            <p className="text-xs font-bold">Unit {activeUnit + 1}: {course.units[activeUnit]}</p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500">Course Curriculum</h3>
          <div className="space-y-2">
            {course.units.map((unit, index) => {
              const isCompleted = enrollment?.completedUnits?.includes(index);
              const isActive = activeUnit === index;

              return (
                <div 
                  key={index}
                  onClick={() => setActiveUnit(index)}
                  className={cn(
                    "p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between",
                    isActive ? "bg-emerald-500/10 border-emerald-500/50" : "bg-white/5 border-white/10 hover:bg-white/10"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                      isCompleted ? "bg-emerald-500 text-black" : "bg-white/10 text-gray-400"
                    )}>
                      {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
                    </div>
                    <div>
                      <p className={cn("font-bold", isActive ? "text-emerald-400" : "text-white")}>{unit}</p>
                      <p className="text-[10px] text-gray-500 uppercase tracking-widest">Video • 12:45</p>
                    </div>
                  </div>
                  {isActive && !isCompleted && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleComplete(index);
                      }}
                      className="px-3 py-1 bg-emerald-500 text-black text-[10px] font-bold rounded-full hover:scale-105 transition-transform"
                    >
                      MARK COMPLETE
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const MyLearningTab = ({ userProfile, onStudy }: { userProfile: UserProfile, onStudy: (c: Course) => void }) => {
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLearning = async () => {
      const enrolledIds = await skillService.getEnrolledCourses();
      const allCourses = await skillService.getCourses();
      const filtered = allCourses.filter(c => enrolledIds.includes(c.id));
      setEnrolledCourses(filtered);
      setLoading(false);
    };
    fetchLearning();
  }, []);

  if (loading) return <div className="p-12 text-center text-gray-500">Loading your journey...</div>;

  return (
    <div className="p-4 space-y-6">
      <h2 className="text-2xl font-black">My Learning</h2>
      {enrolledCourses.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/10">
            <BookOpen className="w-10 h-10 text-gray-600" />
          </div>
          <p className="text-gray-500">You haven't enrolled in any courses yet.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {enrolledCourses.map(course => (
            <div 
              key={course.id} 
              onClick={() => onStudy(course)}
              className="bg-white/5 border border-white/10 rounded-2xl p-4 flex gap-4 cursor-pointer hover:bg-white/10 transition-all group"
            >
              <div className="w-24 h-24 bg-white/10 rounded-xl overflow-hidden flex-shrink-0">
                <img src={`https://picsum.photos/seed/${course.id}/200/200`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="flex-1 py-1">
                <h3 className="font-bold mb-1 group-hover:text-emerald-400 transition-colors">{course.title}</h3>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-3">By {course.teacherUid === userProfile.uid ? 'You' : 'Expert Teacher'}</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 w-1/3" />
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">RESUME</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const CourseMarketplace = ({ userProfile, onShowProfile, onStudy }: { userProfile: UserProfile, onShowProfile: (u: UserProfile) => void, onStudy: (c: Course) => void }) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'courses'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      setCourses(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course)));
      setLoading(false);
    });

    const fetchEnrolled = async () => {
      const ids = await skillService.getEnrolledCourses();
      setEnrolledIds(ids);
    };
    fetchEnrolled();

    return unsubscribe;
  }, []);

  const handleEnroll = async (course: Course) => {
    await skillService.enrollCourse(course.id);
    setEnrolledIds(prev => [...prev, course.id]);
    toast.success('Successfully enrolled!');
  };

  if (showUpload) return <CourseUpload onBack={() => setShowUpload(false)} userProfile={userProfile} />;

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black">Courses</h2>
        <button 
          onClick={() => setShowUpload(true)}
          className="p-2 bg-emerald-500 text-black rounded-full hover:scale-110 transition-transform"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading courses...</div>
      ) : (
        <div className="grid gap-4">
          {courses.map(course => {
            const isEnrolled = enrolledIds.includes(course.id);
            return (
              <div key={course.id} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden group">
                <div className="aspect-video bg-white/10 relative">
                  <img 
                    src={`https://picsum.photos/seed/${course.id}/400/225`} 
                    className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30 group-hover:scale-110 transition-transform">
                      <Play className="w-6 h-6 fill-current" />
                    </div>
                  </div>
                  <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded-md text-[10px] font-bold uppercase tracking-widest border border-white/10">
                    {course.difficulty}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{course.title}</h3>
                    <div className="flex items-center gap-1 text-yellow-500">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="text-xs font-bold">{course.rating || 'New'}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2 mb-4">{course.description}</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={async () => {
                        const profile = await skillService.getProfile(course.teacherUid);
                        if (profile) onShowProfile(profile);
                      }}
                      className="flex-1 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold hover:bg-white/10 transition-colors"
                    >
                      View Teacher
                    </button>
                    {isEnrolled ? (
                      <button 
                        onClick={() => onStudy(course)}
                        className="flex-1 py-2 bg-white/10 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold hover:bg-emerald-500 hover:text-black transition-all"
                      >
                        Study Now
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleEnroll(course)}
                        className="flex-1 py-2 bg-emerald-500 text-black rounded-xl text-xs font-bold hover:scale-[1.02] transition-all"
                      >
                        Enroll Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'discover' | 'requests' | 'courses' | 'learning' | 'profile'>('discover');
  const [viewingProfile, setViewingProfile] = useState<UserProfile | null>(null);
  const [activeChatUid, setActiveChatUid] = useState<string | null>(null);
  const [studyingCourse, setStudyingCourse] = useState<Course | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const profile = await skillService.getProfile(u.uid);
        setUserProfile(profile);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="text-4xl font-black italic tracking-tighter text-white"
      >
        MINDMINGLE
      </motion.div>
    </div>
  );

  if (!user) return <AuthScreen />;

  if (!userProfile) return <ProfileSetup user={user} onComplete={async () => {
    const p = await skillService.getProfile(user.uid);
    setUserProfile(p);
  }} />;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#050505] text-white pb-24">
        <Toaster position="top-center" />
        
        <header className="p-6 flex justify-between items-center border-b border-white/5">
          <h1 className="text-2xl font-black italic tracking-tighter">MINDMINGLE</h1>
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1 rounded-full border border-white/10">
            <Zap className="w-4 h-4 text-emerald-400 fill-current" />
            <span className="text-xs font-bold">{userProfile.xp} XP</span>
          </div>
        </header>

        <main>
          {studyingCourse ? (
            <StudyView course={studyingCourse} onBack={() => setStudyingCourse(null)} />
          ) : viewingProfile ? (
            <div className="relative">
              <button 
                onClick={() => setViewingProfile(null)}
                className="absolute top-4 left-4 z-10 p-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 hover:scale-110 transition-transform"
              >
                <X className="w-6 h-6" />
              </button>
              <ProfileTab userProfile={viewingProfile} isOwnProfile={false} />
            </div>
          ) : (
            <>
              {activeTab === 'discover' && <DiscoverTab userProfile={userProfile} onShowProfile={setViewingProfile} />}
              {activeTab === 'requests' && <RequestsTab userProfile={userProfile} onOpenChat={setActiveChatUid} onShowProfile={setViewingProfile} />}
              {activeTab === 'profile' && <ProfileTab userProfile={userProfile} />}
              {activeTab === 'courses' && <CourseMarketplace userProfile={userProfile} onShowProfile={setViewingProfile} onStudy={setStudyingCourse} />}
              {activeTab === 'learning' && <MyLearningTab userProfile={userProfile} onStudy={setStudyingCourse} />}
            </>
          )}
          {activeChatUid && (
            <ChatView 
              userProfile={userProfile} 
              otherUid={activeChatUid} 
              onBack={() => setActiveChatUid(null)} 
            />
          )}
        </main>

        <nav className="fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-xl border-t border-white/5 p-4 flex justify-around items-center z-50">
          <button 
            onClick={() => setActiveTab('discover')}
            className={cn("p-2 transition-all", activeTab === 'discover' ? "text-emerald-500 scale-110" : "text-gray-500")}
          >
            <Search className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('requests')}
            className={cn("p-2 transition-all", activeTab === 'requests' ? "text-emerald-500 scale-110" : "text-gray-500")}
          >
            <MessageSquare className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('learning')}
            className={cn("p-2 transition-all", activeTab === 'learning' ? "text-emerald-500 scale-110" : "text-gray-500")}
          >
            <GraduationCap className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('courses')}
            className={cn("p-2 transition-all", activeTab === 'courses' ? "text-emerald-500 scale-110" : "text-gray-500")}
          >
            <BookOpen className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('profile')}
            className={cn("p-2 transition-all", activeTab === 'profile' ? "text-emerald-500 scale-110" : "text-gray-500")}
          >
            <UserIcon className="w-6 h-6" />
          </button>
        </nav>
      </div>
    </ErrorBoundary>
  );
}
