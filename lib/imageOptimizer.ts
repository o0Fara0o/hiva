/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

/**
 * Loads an image from a data URL.
 */
const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = src;
    });
};

/**
 * Resizes and compresses an image to ensure it is lightweight (< 400KB)
 * and fit for UI display.
 * 
 * @param dataUrl The raw base64 string from the AI.
 * @param maxWidth The maximum width (default 800px is plenty for UI cards).
 * @param quality JPEG quality (0 to 1). 0.7 is a good balance.
 */
export async function optimizeImage(dataUrl: string, maxWidth = 800, quality = 0.7): Promise<string> {
    try {
        const img = await loadImage(dataUrl);
        const canvas = document.createElement('canvas');
        
        let width = img.width;
        let height = img.height;

        // Calculate new dimensions keeping aspect ratio
        if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');

        // Draw image to canvas
        ctx.drawImage(img, 0, 0, width, height);

        // Export as compressed JPEG
        // 0.7 quality usually results in files ~50-150KB for 800px images
        return canvas.toDataURL('image/jpeg', quality);
    } catch (error) {
        console.error("Image optimization failed, returning original:", error);
        return dataUrl; // Fallback to original if optimization fails
    }
}
