// This file extends the types from @types/mousetrap, which do not declare the
// prototype. Mousetrap's docs say to use it for customizing stopCallback.
import 'mousetrap';

declare module 'mousetrap' {
  interface MousetrapStatic {
    prototype: MousetrapInstance;
  }
}
