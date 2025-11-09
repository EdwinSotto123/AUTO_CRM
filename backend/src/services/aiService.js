/**
 * AI Service Client
 */

import axios from 'axios';
import { SERVICES } from '../config/services.js';

export const processWithAI = async (type, content, metadata = {}) => {
  try {
    const response = await axios.post(SERVICES.AI_SERVICE, {
      type,
      content,
      metadata
    }, {
      timeout: 120000 // 2 minutes for video processing
    });
    
    return response.data;
  } catch (error) {
    console.error('AI Service error:', error.message);
    throw new Error(`AI Service failed: ${error.message}`);
  }
};

export const processCommand = async (command, userId) => {
  return await processWithAI('text', command, {
    source: 'command_center',
    userId,
    timestamp: new Date().toISOString()
  });
};

export const processAudio = async (audioUrl, metadata = {}) => {
  return await processWithAI('audio', audioUrl, {
    ...metadata,
    source: metadata.source || 'upload'
  });
};

export const processVideo = async (videoUrl, metadata = {}) => {
  return await processWithAI('video', videoUrl, {
    ...metadata,
    source: metadata.source || 'upload'
  });
};
