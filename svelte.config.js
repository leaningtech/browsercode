import adapter from '@sveltejs/adapter-static';
/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		adapter: adapter({
			pages: 'dist',
			assets: 'dist',
			// The SPA shell for URLs with no file of their own. Named 404.html because Cloudflare serves a
			// top-level 404.html, with a 404 status, for any unmatched URL; without one it serves
			// index.html, which is now the prerendered home page and would hydrate as home on any URL.
			// static/_redirects serves it with a 200 for the client-side routes (/ide/github/…).
			fallback: '404.html'
		}),
		// Absolute asset URLs so module scripts load on nested SPA-fallback routes (/agents/[tool]).
		paths: { relative: false },
		prerender: {
			handleUnseenRoutes: 'ignore'
		}
	}
};

export default config;
