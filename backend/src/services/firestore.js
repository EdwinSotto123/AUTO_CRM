/**
 * Firestore Service
 */

import { Firestore, FieldValue } from '@google-cloud/firestore';
import { GOOGLE_CLOUD } from '../config/services.js';

const firestore = new Firestore({ projectId: GOOGLE_CLOUD.PROJECT_ID });

export const getDocument = async (collection, documentId) => {
  const doc = await firestore.collection(collection).doc(documentId).get();
  
  if (!doc.exists) {
    return null;
  }
  
  return { id: doc.id, ...doc.data() };
};

export const queryDocuments = async (collection, filters = {}) => {
  let query = firestore.collection(collection);
  
  if (filters.where) {
    filters.where.forEach(([field, operator, value]) => {
      query = query.where(field, operator, value);
    });
  }
  
  if (filters.orderBy) {
    const [field, direction = 'asc'] = Array.isArray(filters.orderBy) 
      ? filters.orderBy 
      : [filters.orderBy];
    query = query.orderBy(field, direction);
  }
  
  if (filters.limit) {
    query = query.limit(filters.limit);
  }
  
  const snapshot = await query.get();
  const documents = [];
  
  snapshot.forEach(doc => {
    documents.push({ id: doc.id, ...doc.data() });
  });
  
  return documents;
};

export const createDocument = async (collection, data, documentId = null) => {
  const docRef = documentId
    ? firestore.collection(collection).doc(documentId)
    : firestore.collection(collection).doc();
  
  await docRef.set({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  });
  
  return { id: docRef.id, ...data };
};

export const updateDocument = async (collection, documentId, data) => {
  const docRef = firestore.collection(collection).doc(documentId);
  
  await docRef.update({
    ...data,
    updatedAt: FieldValue.serverTimestamp()
  });
  
  return { id: documentId, ...data };
};

export const deleteDocument = async (collection, documentId) => {
  await firestore.collection(collection).doc(documentId).delete();
  return { success: true };
};

// Real-time updates
export const listenToCollection = (collection, callback) => {
  return firestore.collection(collection).onSnapshot(snapshot => {
    const changes = [];
    snapshot.docChanges().forEach(change => {
      changes.push({
        type: change.type,
        doc: { id: change.doc.id, ...change.doc.data() }
      });
    });
    callback(changes);
  });
};
