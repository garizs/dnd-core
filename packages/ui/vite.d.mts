/** Serves the drawings of the package and puts them into a build. */
export function uiArt(options?: { path?: string; emit?: boolean }): {
  name: string;
  configResolved(config: { command: string }): void;
  configureServer(server: any): void;
  buildStart(this: any): void;
};
