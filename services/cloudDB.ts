import { HistoryItem, Comment } from '../types';
import { db } from '../firebase';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  where,
  Timestamp
} from 'firebase/firestore';

// Collection names
const REPORTS_COLLECTION = 'reports';
const COMMENTS_COLLECTION = 'comments';
const RATINGS_COLLECTION = 'ratings';

/**
 * Converts a URL to a Firestore-safe document ID
 */
const urlToDocId = (url: string): string => {
  // Replace characters that aren't allowed in Firestore document IDs
  return url.replace(/[\/\?&#]/g, '_').replace(/^https?:\/\//, '').substring(0, 150);
};

/**
 * Retrieves a report from Firestore by its URL.
 */
export const getReportByUrl = async (url: string): Promise<HistoryItem | null> => {
  if (!db) {
    // Fallback to localStorage for local development
    try {
      const reports = JSON.parse(localStorage.getItem('trustle-global-reports-db') || '{}');
      return reports[url] || null;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return null;
    }
  }
  
  try {
    if (!url || !url.startsWith('http')) {
      return null;
    }
    
    const docId = urlToDocId(url);
    const reportRef = doc(db, REPORTS_COLLECTION, docId);
    const reportSnap = await getDoc(reportRef);
    
    if (reportSnap.exists()) {
      const data = reportSnap.data();
      // Convert Firestore Timestamp to ISO string
      return {
        ...data,
        timestamp: data.timestamp?.toDate?.().toISOString() || data.timestamp || new Date().toISOString(),
      } as HistoryItem;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching report:', error);
    return null;
  }
};

/**
 * Saves or updates a report in Firestore.
 */
export const saveReport = async (report: HistoryItem): Promise<void> => {
  if (!db) {
    // Fallback to localStorage for local development
    try {
      if (!report.url || !report.url.startsWith('http')) {
        return;
      }
      const reports = JSON.parse(localStorage.getItem('trustle-global-reports-db') || '{}');
      reports[report.url] = report;
      localStorage.setItem('trustle-global-reports-db', JSON.stringify(reports));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
    return;
  }
  
  try {
    // Do not save reports for non-URL inputs
    if (!report.url || !report.url.startsWith('http')) {
      return;
    }
    
    const docId = urlToDocId(report.url);
    const reportRef = doc(db, REPORTS_COLLECTION, docId);
    
    await setDoc(reportRef, {
      ...report,
      timestamp: Timestamp.fromDate(new Date(report.timestamp)),
      updatedAt: Timestamp.now()
    }, { merge: true });
  } catch (error) {
    console.error('Error saving report:', error);
    throw new Error('Failed to save report to database.');
  }
};

/**
 * Retrieves comments for a specific URL from Firestore.
 */
export const getCommentsByUrl = async (url: string): Promise<Comment[]> => {
  if (!db) {
    // Fallback to localStorage for local development
    try {
      const comments = JSON.parse(localStorage.getItem('trustle-global-comments-db') || '{}');
      return comments[url] || [];
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return [];
    }
  }
  
  try {
    if (!url || !url.startsWith('http')) {
      return [];
    }
    
    const urlDocId = urlToDocId(url);
    const commentsRef = collection(db, COMMENTS_COLLECTION);
    const q = query(
      commentsRef,
      where('url', '==', url),
      orderBy('timestamp', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const comments: Comment[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      comments.push({
        id: doc.id,
        author: data.author || data.authorId || 'Anonymous',
        text: data.text,
        timestamp: data.timestamp?.toDate?.().toISOString() || data.timestamp || new Date().toISOString()
      });
    });
    
    return comments;
  } catch (error) {
    console.error('Error fetching comments:', error);
    return [];
  }
};

/**
 * Adds a new comment to Firestore.
 * userId should be passed from auth.currentUser.uid
 */
export const addComment = async (url: string, comment: Comment, userId?: string): Promise<void> => {
  if (!db) {
    // Fallback to localStorage for local development
    try {
      if (!url || !url.startsWith('http')) {
        return;
      }
      const comments = JSON.parse(localStorage.getItem('trustle-global-comments-db') || '{}');
      const urlComments = comments[url] || [];
      urlComments.push(comment);
      comments[url] = urlComments;
      localStorage.setItem('trustle-global-comments-db', JSON.stringify(comments));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
    return;
  }
  
  try {
    if (!url || !url.startsWith('http')) {
      return;
    }
    
    const commentsRef = collection(db, COMMENTS_COLLECTION);
    const newCommentRef = doc(commentsRef);
    
    await setDoc(newCommentRef, {
      url,
      author: comment.author,
      authorId: userId || '', // Store userId for security rules
      text: comment.text,
      timestamp: Timestamp.now()
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    throw new Error('Failed to add comment to database.');
  }
};

/**
 * Adds a new rating for a specific URL to Firestore.
 * userId should be passed from auth.currentUser.uid
 */
export const addRating = async (url: string, rating: number, userId?: string): Promise<void> => {
  if (!db) {
    // Fallback to localStorage for local development
    try {
      if (!url || !url.startsWith('http') || rating < 1 || rating > 10) {
        return;
      }
      const ratings = JSON.parse(localStorage.getItem('trustle-global-ratings-db') || '{}');
      const urlRatings = ratings[url] || [];
      urlRatings.push(rating);
      ratings[url] = urlRatings;
      localStorage.setItem('trustle-global-ratings-db', JSON.stringify(ratings));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
    return;
  }
  
  try {
    if (!url || !url.startsWith('http') || rating < 1 || rating > 10) {
      return;
    }
    
    const ratingsRef = collection(db, RATINGS_COLLECTION);
    const newRatingRef = doc(ratingsRef);
    
    await setDoc(newRatingRef, {
      url,
      rating,
      userId: userId || '', // Store userId for security rules
      timestamp: Timestamp.now()
    });
  } catch (error) {
    console.error('Error adding rating:', error);
    throw new Error('Failed to add rating to database.');
  }
};

/**
 * Retrieves all reports from Firestore (for trending/top reports).
 */
export const getAllReports = async (): Promise<Record<string, HistoryItem>> => {
  try {
    const reportsRef = collection(db, REPORTS_COLLECTION);
    const q = query(reportsRef, orderBy('updatedAt', 'desc'), limit(100));
    const querySnapshot = await getDocs(q);
    
    const reports: Record<string, HistoryItem> = {};
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      reports[data.url] = {
        ...data,
        timestamp: data.timestamp?.toDate?.().toISOString() || data.timestamp || new Date().toISOString(),
      } as HistoryItem;
    });
    
    return reports;
  } catch (error) {
    console.error('Error fetching all reports:', error);
    return {};
  }
};

/**
 * Retrieves all comments from Firestore.
 */
export const getAllComments = async (): Promise<Record<string, Comment[]>> => {
  try {
    const commentsRef = collection(db, COMMENTS_COLLECTION);
    const q = query(commentsRef, orderBy('timestamp', 'desc'), limit(500));
    const querySnapshot = await getDocs(q);
    
    const commentsByUrl: Record<string, Comment[]> = {};
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const url = data.url;
      if (!commentsByUrl[url]) {
        commentsByUrl[url] = [];
      }
      commentsByUrl[url].push({
        id: doc.id,
        author: data.author,
        text: data.text,
        timestamp: data.timestamp?.toDate?.().toISOString() || data.timestamp || new Date().toISOString()
      });
    });
    
    return commentsByUrl;
  } catch (error) {
    console.error('Error fetching all comments:', error);
    return {};
  }
};

/**
 * Retrieves all ratings from Firestore and calculates averages.
 */
export const getAllRatings = async (): Promise<Record<string, number[]>> => {
  try {
    const ratingsRef = collection(db, RATINGS_COLLECTION);
    const q = query(ratingsRef, orderBy('timestamp', 'desc'), limit(1000));
    const querySnapshot = await getDocs(q);
    
    const ratingsByUrl: Record<string, number[]> = {};
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const url = data.url;
      if (!ratingsByUrl[url]) {
        ratingsByUrl[url] = [];
      }
      ratingsByUrl[url].push(data.rating);
    });
    
    return ratingsByUrl;
  } catch (error) {
    console.error('Error fetching all ratings:', error);
    return {};
  }
};
