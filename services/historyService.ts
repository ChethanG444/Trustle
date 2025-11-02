import { HistoryItem } from '../types';
import { db } from '../firebase';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  deleteDoc,
  Timestamp
} from 'firebase/firestore';

const HISTORY_COLLECTION = 'userHistory';

/**
 * Load history for a specific user from Firestore
 */
export const loadUserHistory = async (userId: string): Promise<HistoryItem[]> => {
  if (!db) {
    console.warn('Firestore not initialized. Falling back to localStorage for history.');
    // Fallback to localStorage for local development
    try {
      const historyKey = `agentic-intelligence-history-${userId}`;
      const storedHistory = localStorage.getItem(historyKey);
      if (storedHistory) {
        return JSON.parse(storedHistory);
      }
    } catch (error) {
      console.error('Error loading history from localStorage:', error);
    }
    return [];
  }
  
  try {
    if (!userId) return [];
    
    const historyRef = collection(db, HISTORY_COLLECTION);
    const q = query(
      historyRef,
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(100)
    );
    const querySnapshot = await getDocs(q);
    
    const history: HistoryItem[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      history.push({
        id: doc.id,
        url: data.url,
        report: data.report,
        timestamp: data.timestamp?.toDate?.().toISOString() || data.timestamp || new Date().toISOString(),
        pipelineState: data.pipelineState,
        analysisResults: data.analysisResults || {},
        isQuickScan: data.isQuickScan || false
      });
    });
    
    return history;
  } catch (error) {
    console.error('Error loading user history:', error);
    return [];
  }
};

/**
 * Save a history item for a specific user to Firestore
 */
export const saveHistoryItem = async (userId: string, item: HistoryItem): Promise<void> => {
  try {
    if (!userId) return;
    
    const historyRef = collection(db, HISTORY_COLLECTION);
    const itemRef = doc(historyRef, item.id);
    
    await setDoc(itemRef, {
      ...item,
      timestamp: Timestamp.fromDate(new Date(item.timestamp)),
      userId // Store userId for querying
    }, { merge: true });
  } catch (error) {
    console.error('Error saving history item:', error);
    throw new Error('Failed to save history item to database.');
  }
};

/**
 * Add a new history item (creates a new document)
 */
export const addHistoryItem = async (userId: string, item: HistoryItem): Promise<void> => {
  if (!db) {
    console.warn('Firestore not initialized. Falling back to localStorage for history.');
    // Fallback to localStorage for local development
    try {
      if (!userId) return;
      const historyKey = `agentic-intelligence-history-${userId}`;
      const existing = localStorage.getItem(historyKey) || '[]';
      const history: HistoryItem[] = JSON.parse(existing);
      history.unshift(item);
      localStorage.setItem(historyKey, JSON.stringify(history));
    } catch (error) {
      console.error('Error saving history to localStorage:', error);
    }
    return;
  }
  
  try {
    if (!userId) return;
    
    const historyRef = collection(db, HISTORY_COLLECTION);
    const itemRef = doc(historyRef, item.id);
    
    await setDoc(itemRef, {
      ...item,
      timestamp: Timestamp.fromDate(new Date(item.timestamp)),
      userId,
      createdAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error adding history item:', error);
    throw new Error('Failed to add history item to database.');
  }
};

/**
 * Delete all history for a specific user
 */
export const clearUserHistory = async (userId: string): Promise<void> => {
  if (!db) {
    console.warn('Firestore not initialized. Clearing localStorage history.');
    // Fallback to localStorage for local development
    try {
      if (!userId) return;
      const historyKey = `agentic-intelligence-history-${userId}`;
      localStorage.removeItem(historyKey);
    } catch (error) {
      console.error('Error clearing history from localStorage:', error);
    }
    return;
  }
  
  try {
    if (!userId) return;
    
    const historyRef = collection(db, HISTORY_COLLECTION);
    const q = query(historyRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    
    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
  } catch (error) {
    console.error('Error clearing user history:', error);
    throw new Error('Failed to clear user history from database.');
  }
};

/**
 * Delete a specific history item
 */
export const deleteHistoryItem = async (userId: string, itemId: string): Promise<void> => {
  try {
    if (!userId) return;
    
    const historyRef = collection(db, HISTORY_COLLECTION);
    const itemRef = doc(historyRef, itemId);
    
    // Verify the item belongs to the user before deleting
    const itemSnap = await getDoc(itemRef);
    if (itemSnap.exists() && itemSnap.data().userId === userId) {
      await deleteDoc(itemRef);
    }
  } catch (error) {
    console.error('Error deleting history item:', error);
    throw new Error('Failed to delete history item from database.');
  }
};

