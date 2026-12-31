import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Serves api/review.ts during `npm run dev` and `npm run preview`, so the whole site works locally. */
function localApi(): Plugin {
  type Next = (e?: unknown) => void;
  const handler = async (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: Next) => {
    if (req.url?.split('?')[0] !== '/api/review') return next();
    try {
      const api = await import('./api/review');
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const headers = new Headers(Object.entries(req.headers).map(([k, v]) => [k, String(v)] as [string, string]));
      const out = req.method === 'POST'
        ? await api.POST(new Request('http://local/api/review', { method: 'POST', headers, body: Buffer.concat(chunks).toString() }))
        : api.GET();
      res.statusCode = out.status;
      out.headers.forEach((v, k) => res.setHeader(k, v));
      res.end(await out.text());
    } catch (e) { next(e); }
  };
  return {
    name: 'local-api',
    configureServer: (s) => void s.middlewares.use(handler),
    configurePreviewServer: (s) => void s.middlewares.use(handler),
  };
}

export default defineConfig(({ mode }) => {
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) process.env[k] ??= v;
  return { plugins: [react(), localApi()], server: { host: true }, build: { target: 'es2022' } };
});
