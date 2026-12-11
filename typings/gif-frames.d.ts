//  This file declares the module 'gif-frames' so that TypeScript does not throw errors when importing it.

declare module 'gif-frames' {
  interface GifFrame {
    getImage: () => HTMLCanvasElement;
    frameInfo: {
      disposal: number;
    };
  }

  function gifFrames(
    options: Record<string, string | number | boolean>
  ): Promise<GifFrame[]>;

  export default gifFrames;
}
