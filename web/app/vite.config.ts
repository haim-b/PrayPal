import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// Legacy (experimental) decorators + decorator metadata, required by MobX legacy
// decorators and Inversify constructor injection.
export default defineConfig({
  plugins: [
    react({
      tsDecorators: true,
      useAtYourOwnRisk_mutateSwcOptions(options) {
        options.jsc ??= {};
        options.jsc.parser = { syntax: 'typescript', tsx: true, decorators: true };
        options.jsc.transform ??= {};
        options.jsc.transform.legacyDecorator = true;
        options.jsc.transform.decoratorMetadata = true;
        options.jsc.transform.useDefineForClassFields = false;
      },
    }),
  ],
  server: { port: 5173 },
});
