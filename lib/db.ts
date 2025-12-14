/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

const DB_NAME = 'HivaGalleryDB';
const DB_VERSION = 1;
const STORE_NAME = 'album_covers';

// Open the database
const openDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            resolve((event.target as IDBOpenDBRequest).result);
        };

        request.onerror = (event) => {
            reject((event.target as IDBOpenDBRequest).error);
        };
    });
};

// Save an image (base64 string) associated with a theme ID
export const saveCoverImage = async (id: string, imageData: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put({ id, imageData, timestamp: Date.now() });

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

// Retrieve a specific cover image
export const getCoverImage = async (id: string): Promise<string | null> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => {
            resolve(request.result ? request.result.imageData : null);
        };
        request.onerror = () => reject(request.error);
    });
};

// Retrieve all cover images to populate initial state
export const getAllCoverImages = async (): Promise<Record<string, string>> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            const results = request.result;
            const map: Record<string, string> = {};
            results.forEach((item: any) => {
                map[item.id] = item.imageData;
            });
            resolve(map);
        };
        request.onerror = () => reject(request.error);
    });
};
