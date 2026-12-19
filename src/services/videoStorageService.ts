// IndexedDB service for storing and rehydrating user-uploaded dancer videos and GIFs

export interface StoredVideoRecord {
  id: string;
  name: string;
  type: 'video' | 'gif';
  mimeType: string;
  blob: Blob;
  createdAt: number;
}

const DB_NAME = 'ClubVisualizerVideosDB';
const STORE_NAME = 'dancer_videos';
const DB_VERSION = 1;

class VideoStorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private activeBlobUrls: Map<string, string> = new Map();

  private getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        if (typeof window === 'undefined' || !window.indexedDB) {
          reject(new Error('IndexedDB not supported in this environment'));
          return;
        }

        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (e) => {
          const db = (e.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };

        request.onsuccess = () => {
          resolve(request.result);
        };

        request.onerror = () => {
          reject(request.error);
        };
      });
    }
    return this.dbPromise;
  }

  /**
   * Save a video or GIF blob into IndexedDB
   */
  async saveVideo(id: string, name: string, file: File | Blob): Promise<string> {
    try {
      const db = await this.getDB();
      const mimeType = file.type || (file instanceof File ? (file.name.endsWith('.gif') ? 'image/gif' : 'video/mp4') : 'video/mp4');
      const isGif = mimeType.includes('gif');

      const record: StoredVideoRecord = {
        id,
        name,
        type: isGif ? 'gif' : 'video',
        mimeType,
        blob: file,
        createdAt: Date.now(),
      };

      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(record);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });

      // Revoke any previous URL for this ID
      if (this.activeBlobUrls.has(id)) {
        URL.revokeObjectURL(this.activeBlobUrls.get(id)!);
      }

      const url = URL.createObjectURL(file);
      this.activeBlobUrls.set(id, url);
      return url;
    } catch (err) {
      console.warn('Failed to persist video in IndexedDB, using temporary ObjectURL', err);
      const url = URL.createObjectURL(file);
      this.activeBlobUrls.set(id, url);
      return url;
    }
  }

  /**
   * Load all stored videos and generate active ObjectURLs
   */
  async loadAllVideos(): Promise<Array<{ id: string; name: string; type: 'video' | 'gif'; url: string }>> {
    try {
      const db = await this.getDB();
      const records = await new Promise<StoredVideoRecord[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });

      return records.map((rec) => {
        // Create fresh ObjectURL for each stored Blob
        let url = this.activeBlobUrls.get(rec.id);
        if (!url) {
          url = URL.createObjectURL(rec.blob);
          this.activeBlobUrls.set(rec.id, url);
        }
        return {
          id: rec.id,
          name: rec.name,
          type: rec.type,
          url,
        };
      });
    } catch (err) {
      console.warn('Failed to load videos from IndexedDB', err);
      return [];
    }
  }

  /**
   * Delete a video by ID
   */
  async deleteVideo(id: string): Promise<void> {
    try {
      const db = await this.getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });

      if (this.activeBlobUrls.has(id)) {
        URL.revokeObjectURL(this.activeBlobUrls.get(id)!);
        this.activeBlobUrls.delete(id);
      }
    } catch (err) {
      console.warn('Failed to delete video from IndexedDB', err);
    }
  }

  /**
   * Clean up all created object URLs
   */
  dispose() {
    this.activeBlobUrls.forEach((url) => {
      URL.revokeObjectURL(url);
    });
    this.activeBlobUrls.clear();
  }
}

export const videoStorageService = new VideoStorageService();
