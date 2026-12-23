import { profile } from "./profile.mjs";
import { onRequest } from './functions/api/inquiries.js';
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/profile" || path === "/api/admin") return profile(request, env);
    if (path === '/api/inquiries' || path === '/api/inquiries/') {
      return onRequest({ request, env });
    }
    if (path.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  }
};
