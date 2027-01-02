// This file declares types for the parts of the 'gifshot' module that Oppia uses, since the library does not provide its own.

declare module 'gifshot' {
  interface GifshotOptions {
    gifWidth: number;
    gifHeight: number;
    images: string[];
  }

  // Reference: https://github.com/yahoo/gifshot#creategifoptions-callback.
  export interface GifshotCallbackObject {
    image: string;
    cameraStream: MediaStream;
    error: boolean;
    errorCode: string;
    errorMsg: string;
    savedRenderingContexts: ImageData;
  }

  const gifshot: {
    createGIF(
      options: GifshotOptions,
      callback: (result: GifshotCallbackObject) => void
    ): void;
  };

  export default gifshot;
}
