// Tells IndexNow (Bing, Yandex and the other engines that share it) that every URL in the live
// sitemap changed. Run by a person after a deploy: `node scripts/indexnow.mjs`. Expect 200 or 202.
//
// The key is public by design: IndexNow checks that https://browsercode.io/<key>.txt serves it,
// which proves the submitter controls the host. It lives in static/.
const HOST = 'browsercode.io';
const KEY = '40602a960a1073b0a1e8a5e4687b1c18';

const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urlList.length === 0) throw new Error('No URLs in the sitemap');

const response = await fetch('https://api.indexnow.org/indexnow', {
	method: 'POST',
	headers: { 'Content-Type': 'application/json; charset=utf-8' },
	body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList })
});
console.log(
	`${new Date().toISOString()} IndexNow: ${response.status} ${response.statusText} for ${urlList.length} URLs`
);
if (!response.ok) console.log(await response.text());
