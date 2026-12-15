import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { resolveSupabaseEventId } from './eventsService';

const ALLOWED_DOC_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);
const ALLOWED_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp']);
const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function sanitizeStorageFileName(fileName = 'document.pdf') {
  return String(fileName)
    .replace(/[/\\]+/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);
}

export function validateUploadFile(fileBlob, maxBytes = DEFAULT_MAX_FILE_SIZE_BYTES) {
  if (!fileBlob) {
    throw new Error('Please choose a file to upload.');
  }
  if (fileBlob.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`File exceeds the maximum allowed size of ${maxMb} MB.`);
  }
  const name = fileBlob.name || '';
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  const mime = (fileBlob.type || '').toLowerCase();

  const mimeOk = mime && ALLOWED_DOC_MIME_TYPES.has(mime);
  const extOk = ext && ALLOWED_EXTENSIONS.has(ext);
  if (!mimeOk && !extOk) {
    throw new Error('Unsupported file format. Only PDF, JPG, PNG, and WEBP files are allowed.');
  }
}

export const documentsService = {
  isConfigured: isSupabaseConfigured,

  /**
   * Upload a generated document or asset to Supabase Storage
   * @param {string} bucketName - 'event-flyers', 'event-documents', or 'event-photos'
   * @param {string} filePath - path inside bucket, e.g. 'EVT-2026-001/flyer.pdf'
   * @param {Blob|File} fileBlob
   */
  async uploadFile(bucketName, filePath, fileBlob, maxBytes = DEFAULT_MAX_FILE_SIZE_BYTES) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Document storage service is unavailable. Please verify backend configuration.');
    }

    validateUploadFile(fileBlob, maxBytes);

    const safePath = String(filePath)
      .split('/')
      .map((seg) => sanitizeStorageFileName(seg))
      .filter(Boolean)
      .join('/');

    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(safePath, fileBlob, {
        cacheControl: '3600',
        upsert: true,
        contentType: fileBlob.type || undefined
      });

    if (error) {
      throw error;
    }

    return data;
  },

  /**
   * Get public or signed URL for a file
   */
  async getFileUrl(bucketName, filePath, isPrivate = false) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Document storage service is unavailable.');
    }

    if (isPrivate) {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(filePath, 3600);
      if (error) throw error;
      return data?.signedUrl;
    }
    const { data } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);
    return data?.publicUrl;
  },

  /**
   * Attach storage path and metadata to documents table
   */
  async recordDocumentUpload(eventId, documentType, fileName, storagePath, metadata = {}) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Database service is unavailable. Please verify backend configuration.');
    }

    const dbEventId = await resolveSupabaseEventId(eventId);
    if (!dbEventId) {
      throw new Error('Could not find event record in Supabase.');
    }

    const safeFileName = sanitizeStorageFileName(fileName);
    const { error } = await supabase
      .from('documents')
      .update({
        file_name: safeFileName,
        storage_path: storagePath,
        status: 'submitted',
        metadata,
        updated_at: new Date().toISOString()
      })
      .match({ event_id: dbEventId, document_type: documentType });

    if (error) {
      throw error;
    }
  }
};
