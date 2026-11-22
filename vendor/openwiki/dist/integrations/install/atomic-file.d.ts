/**
 * Atomically replaces one UTF-8 text file while preserving existing mode bits.
 *
 * @param filePath - Absolute destination path.
 * @param content - Complete replacement content.
 * @param defaultMode - Mode used when the destination does not yet exist.
 */
export declare function writeTextAtomic(filePath: string, content: string, defaultMode?: number): Promise<void>;
