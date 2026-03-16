import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  serverTimestamp,
  orderBy,
  limit,
  startAfter,
  QueryDocumentSnapshot
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { UserProfile, Course, LearningRequest, Rating, Message } from '../types';

export const skillService = {
  // User Profile
  async saveProfile(profile: Partial<UserProfile>) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const userRef = doc(db, 'users', auth.currentUser.uid);
    await setDoc(userRef, {
      ...profile,
      uid: auth.currentUser.uid,
      lastActive: new Date().toISOString()
    }, { merge: true });
  },

  async getProfile(uid: string): Promise<UserProfile | null> {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    return snap.exists() ? (snap.data() as UserProfile) : null;
  },

  // Courses
  async uploadCourse(course: Omit<Course, 'id'>) {
    const coursesRef = collection(db, 'courses');
    await addDoc(coursesRef, {
      ...course,
      rating: 0,
      ratingCount: 0,
      timestamp: serverTimestamp()
    });
  },

  async getCourses() {
    const coursesRef = collection(db, 'courses');
    const snap = await getDocs(coursesRef);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
  },

  async getCoursesPaginated(lastDoc: QueryDocumentSnapshot | null, pageSize: number = 5) {
    const coursesRef = collection(db, 'courses');
    let q = query(coursesRef, orderBy('timestamp', 'desc'), limit(pageSize));
    
    if (lastDoc) {
      q = query(coursesRef, orderBy('timestamp', 'desc'), startAfter(lastDoc), limit(pageSize));
    }
    
    const snap = await getDocs(q);
    const courses = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
    return {
      courses,
      lastDoc: snap.docs[snap.docs.length - 1] || null,
      hasMore: snap.docs.length === pageSize
    };
  },

  // Requests
  async sendRequest(toUid: string) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const requestsRef = collection(db, 'requests');
    await addDoc(requestsRef, {
      fromUid: auth.currentUser.uid,
      toUid,
      status: 'pending',
      timestamp: new Date().toISOString()
    });
  },

  async updateRequestStatus(requestId: string, status: 'accepted' | 'rejected') {
    const requestRef = doc(db, 'requests', requestId);
    await updateDoc(requestRef, { status });
  },

  // Matching Logic (Simple)
  async findMatches(user: UserProfile) {
    // A match happens when:
    // User A can teach what User B wants to learn
    // AND User B can teach what User A wants to learn
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef,
      where('skillsCanTeach', 'array-contains-any', user.skillsWantToLearn)
    );
    const snap = await getDocs(q);
    
    return snap.docs
      .map(doc => doc.data() as UserProfile)
      .filter(otherUser => 
        otherUser.uid !== user.uid &&
        otherUser.skillsWantToLearn.some(skill => user.skillsCanTeach.includes(skill))
      );
  },

  // Ratings
  async submitRating(rating: Omit<Rating, 'id' | 'timestamp'>) {
    const ratingsRef = collection(db, 'ratings');
    await addDoc(ratingsRef, {
      ...rating,
      timestamp: new Date().toISOString()
    });
  },

  async getRatings(toUid: string): Promise<Rating[]> {
    const ratingsRef = collection(db, 'ratings');
    const q = query(ratingsRef, where('toUid', '==', toUid), orderBy('timestamp', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Rating));
  },

  async getAcceptedRequests(): Promise<LearningRequest[]> {
    if (!auth.currentUser) return [];
    const uid = auth.currentUser.uid;
    const requestsRef = collection(db, 'requests');
    
    const q1 = query(requestsRef, where('fromUid', '==', uid), where('status', '==', 'accepted'));
    const q2 = query(requestsRef, where('toUid', '==', uid), where('status', '==', 'accepted'));
    
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    return [...snap1.docs, ...snap2.docs].map(doc => ({ id: doc.id, ...doc.data() } as LearningRequest));
  },

  // Chat
  async sendMessage(receiverUid: string, text: string) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const messagesRef = collection(db, 'messages');
    await addDoc(messagesRef, {
      senderUid: auth.currentUser.uid,
      receiverUid,
      text,
      timestamp: serverTimestamp(),
      read: false
    });
  },

  subscribeToMessages(otherUid: string, callback: (messages: Message[]) => void) {
    if (!auth.currentUser) return () => {};
    const myUid = auth.currentUser.uid;
    const messagesRef = collection(db, 'messages');
    
    const q = query(
      messagesRef,
      where('senderUid', 'in', [myUid, otherUid]),
      orderBy('timestamp', 'asc')
    );

    return onSnapshot(q, (snap) => {
      const messages = snap.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Message))
        .filter(m => 
          (m.senderUid === myUid && m.receiverUid === otherUid) ||
          (m.senderUid === otherUid && m.receiverUid === myUid)
        );
      callback(messages);
    });
  },

  // Enrollments
  async enrollCourse(courseId: string) {
    if (!auth.currentUser) return;
    const ref = doc(db, 'enrollments', `${auth.currentUser.uid}_${courseId}`);
    await setDoc(ref, {
      uid: auth.currentUser.uid,
      courseId,
      timestamp: Date.now(),
      completedUnits: []
    });
  },

  async getEnrolledCourses(): Promise<string[]> {
    if (!auth.currentUser) return [];
    const q = query(collection(db, 'enrollments'), where('uid', '==', auth.currentUser.uid));
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data().courseId);
  },

  async getEnrollment(courseId: string) {
    if (!auth.currentUser) return null;
    const ref = doc(db, 'enrollments', `${auth.currentUser.uid}_${courseId}`);
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },

  async updateProgress(courseId: string, unitIndex: number) {
    if (!auth.currentUser) return;
    const ref = doc(db, 'enrollments', `${auth.currentUser.uid}_${courseId}`);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const completedUnits = new Set(data.completedUnits || []);
      completedUnits.add(unitIndex);
      await updateDoc(ref, {
        completedUnits: Array.from(completedUnits)
      });
    }
  }
};
