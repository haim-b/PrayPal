import { defineConfig } from 'vitest/config';

// Zmanim tests compare local times, so run every test in Israel's time zone.
// Set here so the worker processes inherit it.
process.env.TZ = 'Asia/Jerusalem';

export default defineConfig({
  test: {
    projects: ['packages/*', 'app'],
  },
});
