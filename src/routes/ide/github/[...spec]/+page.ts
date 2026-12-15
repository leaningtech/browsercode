import { redirect } from '@sveltejs/kit';

// Legacy URLs: cloned repos lived under /ide/github before they moved to /github. Keep them
// working permanently, since they are linked from READMEs.
export function load({ params }: { params: { spec: string } }): never {
	redirect(308, `/github/${params.spec}`);
}
