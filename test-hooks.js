/**
 * Lets `npm test` load app modules as Vite does: `$lib/…` maps to src/lib, and an import without
 * an extension finds its `.ts` file.
 */
import { registerHooks } from 'node:module';

const LIB = new URL('./src/lib/', import.meta.url);

registerHooks({
	resolve(specifier, context, next) {
		const target = specifier.startsWith('$lib/')
			? new URL(specifier.slice('$lib/'.length), LIB).href
			: specifier;
		try {
			return next(target, context);
		} catch {
			return next(`${target}.ts`, context);
		}
	}
});
