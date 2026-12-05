import { getAuth } from '@react-native-firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  onSnapshot,
  doc,
  getDoc,
  deleteDoc,
  updateDoc,
  Timestamp,
} from '@react-native-firebase/firestore';

const db = getFirestore();
const notesCollection = collection(db, 'notes');

const getCurrentUserId = () => {
  const uid = getAuth().currentUser?.uid;
  if (!uid) {
    throw new Error('User is not authenticated');
  }
  return uid;
};

// CREATE: Add a new user-specific note with optional reminder
export const addNote = async (title, content, reminderTime = null) => {
  try {
    const userId = getCurrentUserId();
    const docRef = await addDoc(notesCollection, {
      userId,
      title: title.trim(),
      content: content.trim(),
      reminderTime: reminderTime ? Timestamp.fromDate(reminderTime) : null,
      reminderSent: false,
      createdAt: serverTimestamp(),
    });

    console.log('Note added:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error adding note:', error);
    throw error;
  }
};

// READ: Subscribe to current user's notes in real time
export const subscribeNotes = (callback, onError) => {
  const uid = getAuth().currentUser?.uid;
  if (!uid) {
    callback([]);
    return () => {};
  }

  const notesQuery = query(notesCollection, where('userId', '==', uid));

  const unsubscribe = onSnapshot(
    notesQuery,
    snapshot => {
      const notes = snapshot.docs
        .map(item => ({
          id: item.id,
          ...item.data(),
        }))
        .sort((a, b) => {
          const aMs = a.createdAt?.toMillis?.() ?? 0;
          const bMs = b.createdAt?.toMillis?.() ?? 0;
          return bMs - aMs;
        });

      callback(notes);
    },
    error => {
      console.error('Error listening to notes:', error);
      onError?.(error);
    },
  );

  return unsubscribe;
};

// READ ONE: Get a single note by ID
export const getNote = async id => {
  try {
    const snap = await getDoc(doc(db, 'notes', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    console.error('Error getting note:', error);
    return null;
  }
};

// DELETE: Delete a note by ID
export const deleteNote = async id => {
  try {
    await deleteDoc(doc(db, 'notes', id));
    console.log('Note deleted:', id);
  } catch (error) {
    console.error('Error deleting note:', error);
    throw error;
  }
};

// UPDATE: Update note title, content, and optionally reminderTime
export const updateNote = async (id, title, content, reminderTime) => {
  const payload = {
    title: title.trim(),
    content: content.trim(),
  };

  if (reminderTime !== undefined) {
    payload.reminderTime = reminderTime
      ? Timestamp.fromDate(reminderTime)
      : null;
    payload.reminderSent = false;
  }

  return updateDoc(doc(db, 'notes', id), payload);
};

// SNOOZE: Postpone a note's reminder by N minutes
export const snoozeReminder = async (id, minutes = 5) => {
  const nextTime = new Date(Date.now() + minutes * 60000);
  return updateDoc(doc(db, 'notes', id), {
    reminderTime: Timestamp.fromDate(nextTime),
    reminderSent: false,
  });
};
