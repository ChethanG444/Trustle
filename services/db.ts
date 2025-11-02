import { MisinformationRecord } from '../types';
import { db } from '../firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  query, 
  where, 
  getDocs 
} from 'firebase/firestore';

const COLLECTION_NAME = 'misinformationLog';

/**
 * Initialize the database connection
 * Firestore doesn't require explicit initialization like IndexedDB
 */
export const openDB = async (): Promise<void> => {
  // Firestore is already initialized in firebase.ts
  // This function is kept for backward compatibility
  return Promise.resolve();
};

/**
 * Add a misinformation record to Firestore
 */
export const addMisinformationRecord = async (record: MisinformationRecord): Promise<void> => {
  if (!db) {
    console.warn('Firestore not initialized. Falling back to localStorage for misinformation records.');
    // Fallback to localStorage for local development
    try {
      const existing = localStorage.getItem('misinformationLog') || '{}';
      const records = JSON.parse(existing);
      records[record.domain] = record;
      localStorage.setItem('misinformationLog', JSON.stringify(records));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
    return;
  }
  
  try {
    // Use domain as document ID for efficient lookups
    const recordRef = doc(db, COLLECTION_NAME, record.domain);
    await setDoc(recordRef, {
      domain: record.domain,
      url: record.url,
      trustScore: record.trustScore,
      timestamp: record.timestamp
    });
  } catch (error) {
    console.error('Error adding misinformation record:', error);
    throw new Error('Could not add record to the log.');
  }
};

/**
 * Get a misinformation record by domain from Firestore
 */
export const getMisinformationRecordByDomain = async (domain: string): Promise<MisinformationRecord | null> => {
  if (!db) {
    console.warn('Firestore not initialized. Checking localStorage for misinformation records.');
    // Fallback to localStorage for local development
    try {
      const existing = localStorage.getItem('misinformationLog') || '{}';
      const records = JSON.parse(existing);
      return records[domain] || null;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return null;
    }
  }
  
  try {
    const recordRef = doc(db, COLLECTION_NAME, domain);
    const recordSnap = await getDoc(recordRef);
    
    if (recordSnap.exists()) {
      const data = recordSnap.data();
      return {
        domain: data.domain,
        url: data.url,
        trustScore: data.trustScore,
        timestamp: data.timestamp
      } as MisinformationRecord;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching misinformation record:', error);
    throw new Error('Could not fetch record from the log.');
  }
};
