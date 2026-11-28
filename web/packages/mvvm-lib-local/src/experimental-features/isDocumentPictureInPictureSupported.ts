declare global {
  /** Document Picture-in-Picture, which TypeScript's DOM types don't declare yet. */
  interface DocumentPictureInPicture {
    requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  }

  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture;
  }
}

/** Only Chromium has Document Picture-in-Picture, and only on HTTPS or localhost. */
export const isDocumentPictureInPictureSupported = (): boolean => window.documentPictureInPicture !== undefined;
