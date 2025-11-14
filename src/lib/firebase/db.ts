import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  limit,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
  Query,
  addDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  documentId
} from 'firebase/firestore';
import { db } from './config';
import { normalizeTeacher } from '@/lib/normalize';
import { ParseResult } from 'papaparse';

export interface Question {
  id?: string; // Document ID will be added when retrieved
  question: string;
  teacher: string;
  subject: string; // primary subject for backward compatibility
  subjects?: string[]; // normalized list of subjects (supports multi-subject)
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProgress {
  userId: string;
  questionsStudied: string[]; // Array of question IDs
  lastStudiedAt: Date;
  updatedAt: Date;
}

export type UserRole = 'student' | 'admin';

export interface UserRecord {
  uid: string;
  email?: string;
  displayName?: string;
  role: UserRole;
}

// Questions Collection
const questionsRef = collection(db, 'questions');
const userProgressRef = collection(db, 'userProgress');
const usersRef = collection(db, 'users');

// Question Operations
export const addQuestion = async (question: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    const now = new Date();
    const docRef = await addDoc(questionsRef, {
      ...question,
      teacher: normalizeTeacher((question as any).teacher),
      // Ensure subjects array exists and normalized
      subjects: (question as any).subjects ?? [question.subject],
      createdAt: now,
      updatedAt: now,
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding question:', error);
    throw error;
  }
};

// Users Management helpers
export const listUsers = async (): Promise<UserRecord[]> => {
  const snap = await getDocs(usersRef);
  const out: UserRecord[] = [];
  snap.forEach((d) => {
    const data = d.data() as Partial<UserRecord>;
    out.push({
      uid: d.id,
      email: data.email,
      displayName: data.displayName,
      role: (data.role as UserRole) || 'student',
    });
  });
  return out;
};

export const setUserRole = async (uid: string, role: UserRole): Promise<void> => {
  await setDoc(doc(usersRef, uid), { role }, { merge: true });
};

// Danger zone: delete all questions in chunks of 500
export const deleteAllQuestions = async (): Promise<number> => {
  try {
    let totalDeleted = 0;
    const PAGE = 500;
    while (true) {
      const q = query(collection(db, 'questions'), limit(PAGE));
      const snap = await getDocs(q);
      if (snap.empty) break;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      totalDeleted += snap.size;
      // Yield to event loop (optional)
      await new Promise((r) => setTimeout(r, 0));
    }
    return totalDeleted;
  } catch (error) {
    console.error('Error deleting all questions:', error);
    throw error;
  }
};

export const getQuestions = async (filters?: {
  subject?: string;
  teacher?: string;
  limit?: number;
  startAfterDoc?: QueryDocumentSnapshot<DocumentData>;
  excludeStudied?: string[];
}): Promise<{ questions: Question[]; lastVisible: QueryDocumentSnapshot<DocumentData> | null }> => {
  try {
    let q: Query<DocumentData> = query(
      questionsRef,
      orderBy('createdAt', 'desc')
    );

    if (filters?.subject) {
      // Support multi-subject via array-contains on subjects[]
      q = query(q, where('subjects', 'array-contains', filters.subject));
    }
    
    if (filters?.teacher) {
      const normT = normalizeTeacher(filters.teacher);
      q = query(q, where('teacher', '==', normT));
    }

    if (filters?.limit) {
      q = query(q, limit(filters.limit));
    }

    if (filters?.startAfterDoc) {
      q = query(q, startAfter(filters.startAfterDoc));
    }

    const querySnapshot = await getDocs(q);
    
    const questions: Question[] = [];
    querySnapshot.forEach((doc) => {
      // Skip if this question is in the exclude list
      if (!filters?.excludeStudied?.includes(doc.id)) {
        questions.push({
          id: doc.id,
          ...doc.data(),
        } as Question);
      }
    });

    return {
      questions,
      lastVisible: querySnapshot.docs[querySnapshot.docs.length - 1] || null,
    };
  } catch (error) {
    console.error('Error getting questions:', error);
    throw error;
  }
};

// User Progress Operations
export const getUserProgress = async (userId: string): Promise<UserProgress | null> => {
  try {
    const userProgressDoc = await getDoc(doc(userProgressRef, userId));
    if (userProgressDoc.exists()) {
      return userProgressDoc.data() as UserProgress;
    }
    // Create a new progress document if it doesn't exist
    const newProgress: Omit<UserProgress, 'userId'> = {
      questionsStudied: [],
      lastStudiedAt: new Date(0), // Epoch
      updatedAt: new Date(),
    };
    await setDoc(doc(userProgressRef, userId), newProgress);
    return { ...newProgress, userId };
  } catch (error) {
    console.error('Error getting user progress:', error);
    throw error;
  }
};

export const updateUserProgress = async (
  userId: string, 
  questionId: string
): Promise<void> => {
  try {
    const progress = await getUserProgress(userId);
    if (!progress) throw new Error('User progress not found');

    const updatedQuestions = Array.from(
      new Set([...progress.questionsStudied, questionId])
    );

    await updateDoc(doc(userProgressRef, userId), {
      questionsStudied: updatedQuestions,
      lastStudiedAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error('Error updating user progress:', error);
    throw error;
  }
};

export const resetUserProgress = async (userId: string): Promise<void> => {
  try {
    await updateDoc(doc(userProgressRef, userId), {
      questionsStudied: [],
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error('Error resetting user progress:', error);
    throw error;
  }
};

// CSV Import/Export
export const importQuestionsFromCSV = async (csvData: string): Promise<number> => {
  try {
    // Normalize newlines and trim
    const normalized = csvData.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = normalized.split('\n');

    const records: Array<{ question: string; teacher: string; subject: string; subjects: string[] }> = [];
    for (let raw of lines) {
      const line = raw.trim();
      if (!line) continue; // skip empty
      // Skip header line if present
      if (/^oral\s+question\s*;/i.test(line)) continue;

      // Expect format: question ; teacher ; subject(s)
      const parts = line.split(';');
      const question = (parts[0] ?? '').trim();
      const teacherRaw = ((parts[1] ?? '').trim()) || 'Anonymous';
      const teacher = normalizeTeacher(teacherRaw);
      const rawSubject = ((parts[2] ?? '').trim()) || 'General';
      if (!question) continue;

      const subjects = rawSubject
        .split(/[\/,|]/)
        .map(s => s.trim())
        .filter(Boolean);
      const primary = subjects[0] || 'General';

      records.push({ question, teacher, subject: primary, subjects: subjects.length ? subjects : [primary] });
    }

    if (records.length === 0) return 0;

    // Firestore limits writeBatch to 500 operations. Chunk writes.
    let inserted = 0;
    const CHUNK = 500;
    const questionsCol = collection(db, 'questions');

    for (let i = 0; i < records.length; i += CHUNK) {
      const slice = records.slice(i, i + CHUNK);
      const batchWrite = writeBatch(db);
      for (const rec of slice) {
        const ref = doc(questionsCol);
        batchWrite.set(ref, {
          question: rec.question,
          teacher: rec.teacher,
          subject: rec.subject,
          subjects: rec.subjects,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batchWrite.commit();
      inserted += slice.length;
      // Throttle slightly to avoid rate limits on very large imports
      await new Promise((r) => setTimeout(r, 150));
    }

    return inserted;
  } catch (error) {
    console.error('Error importing questions from CSV:', error);
    throw error;
  }
};

export const getAllQuestions = async (filters?: { 
  subject?: string; 
  teacher?: string; 
  max?: number;
  excludeStudied?: string[]; 
}): Promise<Question[]> => {
  const out: Question[] = [];
  let last: QueryDocumentSnapshot<DocumentData> | null = null;
  const cap = filters?.max ?? 5000;
  while (out.length < cap) {
    const { questions, lastVisible } = await getQuestions({
      subject: filters?.subject,
      teacher: filters?.teacher,
      limit: 200,
      startAfterDoc: last || undefined,
      excludeStudied: filters?.excludeStudied,
    });
    out.push(...questions);
    if (!lastVisible || questions.length === 0) break;
    last = lastVisible;
  }
  return out;
};

// Saved Questions (per user)
const savedRef = (userId: string) => collection(db, `users/${userId}/saved`);

export const listSavedIds = async (userId: string): Promise<string[]> => {
  const snap = await getDocs(savedRef(userId));
  return snap.docs.map((d) => d.id);
};

export const saveQuestion = async (userId: string, questionId: string): Promise<void> => {
  await setDoc(doc(savedRef(userId), questionId), { savedAt: serverTimestamp() }, { merge: true });
};

export const unsaveQuestion = async (userId: string, questionId: string): Promise<void> => {
  await deleteDoc(doc(savedRef(userId), questionId));
};

export const getSavedQuestions = async (userId: string): Promise<Question[]> => {
  const ids = await listSavedIds(userId);
  if (ids.length === 0) return [];
  const out: Question[] = [];
  // Firestore 'in' supports up to 10 IDs per query
  for (let i = 0; i < ids.length; i += 10) {
    const chunk = ids.slice(i, i + 10);
    const q = query(questionsRef, where(documentId(), 'in', chunk));
    const snap = await getDocs(q);
    snap.forEach((d) => out.push({ id: d.id, ...(d.data() as any) }));
  }
  // Keep a stable order: by createdAt desc similar to getQuestions
  return out.sort((a, b) => ((b.createdAt as any) as number) - ((a.createdAt as any) as number));
};
