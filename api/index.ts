import { app } from '../server/app.js';

// Satu fungsi Vercel untuk semua rute /api/*. Isinya ada di server/app.ts.
export default { fetch: app.fetch };
