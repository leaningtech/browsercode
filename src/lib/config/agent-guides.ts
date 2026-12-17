export type AgentGuidePath = '/agents/claude/online' | '/agents/codex/online' | '/agents/pi/online';

export type AgentGuide = {
	path: AgentGuidePath;
	tool: 'claude' | 'codex' | 'pi';
	query: string;
	description: string;
	/** The line under the embed's title. */
	caption: string;
};

/** One search query per page; /agents/<tool> must not be titled with any of them, or the two compete. */
export const agentGuides: AgentGuide[] = [
	{
		path: '/agents/claude/online',
		tool: 'claude',
		query: 'Claude Code in the browser',
		description:
			'Run Claude Code in a sandbox in your browser tab, with nothing to install and no access to your files. Sign in with your Claude or Anthropic Console account.',
		caption: 'Sign in with a pasted code, then give it a task.'
	},
	{
		path: '/agents/codex/online',
		tool: 'codex',
		query: 'Codex CLI online',
		description:
			'Run OpenAI Codex CLI in a sandbox in your browser tab, with nothing to install and no access to your files. Use your own OpenAI API key.',
		caption: 'Paste an OpenAI API key, then describe a task.'
	},
	{
		path: '/agents/pi/online',
		tool: 'pi',
		query: 'Pi coding agent online',
		description:
			'Run the Pi coding agent in a sandbox in your browser tab, with nothing to install. Use it with Anthropic, OpenAI, Gemini or OpenRouter.',
		caption: 'Type /login to choose a provider.'
	}
];

export function findAgentGuide(path: string | null): AgentGuide | undefined {
	return agentGuides.find((guide) => guide.path === path);
}
