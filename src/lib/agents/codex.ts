import type { BrowserPod, Terminal, TextFile } from '@leaningtech/browserpod';
import { downloadProgram } from '$lib/pod/download-program';
import {
	POD_HOME,
	podFileSize,
	writePodBinaryFile,
	writePodFile,
	writeToTerminal
} from '$lib/pod/fs';

/**
 * Pinned, with the binary's SHA-512, since it is fetched at launch rather than baked into a
 * reviewed disk image. Bump both together.
 */
const CODEX_VERSION = '0.178.0';
const CODEX_URL = `https://opt.browserpod.io/agents/codex/${CODEX_VERSION}/codex`;
const CODEX_SHA512 =
	'6de1b7f5f906d14cf7bb28faad2709c72124ce92ed3828ec19225d9b32e8c7ef0c0df4ffa924b5f22b8323d7d6fde379b3f26504409c03abf3a8f2a2cd566f1f';

/** Versioned, so a bump installs alongside rather than over a half-written older copy. */
const CODEX_DIR = `${POD_HOME}/.browsercode/codex-${CODEX_VERSION}`;
export const CODEX_BIN_PATH = `${CODEX_DIR}/codex`;
/** Written last, so an install cut short by a reload is redone rather than launched. */
const INSTALLED_MARKER = `${CODEX_DIR}/.installed`;

const CODEX_CONFIG_PATH = '/home/user/.codex/config.toml';
const API_KEY_STORAGE = 'codex-api-key';

/**
 * The built-in OpenAI provider shows Codex's own login screen even with the key in the env; a
 * custom provider that reads it from `env_key` skips straight to the prompt.
 */
const CODEX_CONFIG = `sandbox_mode = "danger-full-access"
model_provider = "openai-http"

[model_providers.openai-http]
name = "OpenAI"
env_key = "OPENAI_API_KEY"

[analytics]
enabled = false
`;

/** Embedded in a third-party frame the browser may partition storage away, or refuse it outright. */
export function getCodexApiKey(): string | null {
	try {
		return localStorage.getItem(API_KEY_STORAGE);
	} catch (error) {
		console.warn('Could not read the stored API key:', error);
		return null;
	}
}

export function setCodexApiKey(key: string): void {
	try {
		localStorage.setItem(API_KEY_STORAGE, key);
	} catch (error) {
		console.warn('Could not persist the API key:', error);
	}
}

/** Codex reads the key from its environment, so it is only injectable at launch. */
export function codexEnv(): string[] {
	const key = getCodexApiKey();
	return key ? [`OPENAI_API_KEY=${key}`] : [];
}

export async function prepareCodexPod(pod: BrowserPod, terminal: Terminal): Promise<void> {
	if (!(await isCodexInstalled(pod))) await installCodex(pod, terminal);
	if (!(await hasCodexConfig(pod))) await writePodFile(pod, CODEX_CONFIG_PATH, CODEX_CONFIG);
}

async function installCodex(pod: BrowserPod, terminal: Terminal): Promise<void> {
	writeToTerminal(terminal, `Downloading Codex ${CODEX_VERSION} (first launch only)...\r\n`);
	const binary = await downloadProgram(CODEX_URL, CODEX_SHA512, (data) =>
		writeToTerminal(terminal, data)
	);
	await writePodBinaryFile(pod, CODEX_BIN_PATH, binary);
	// The file API has no mode argument, so the binary lands non-executable.
	const chmodTerminal = await pod.createCustomTerminal({ onOutput: () => {} });
	// Typed as an opaque `Process`, but awaiting it yields the exit code.
	const exitCode = (await pod.run('chmod', ['755', CODEX_BIN_PATH], {
		terminal: chmodTerminal,
		echo: false
	})) as unknown as number;
	if (exitCode !== 0) throw new Error(`Could not make Codex executable (exit code ${exitCode})`);

	await writePodFile(pod, INSTALLED_MARKER, CODEX_VERSION);
}

async function isCodexInstalled(pod: BrowserPod): Promise<boolean> {
	try {
		return (await podFileSize(pod, INSTALLED_MARKER)) > 0;
	} catch {
		return false;
	}
}

async function hasCodexConfig(pod: BrowserPod): Promise<boolean> {
	try {
		const file = (await pod.openFile(CODEX_CONFIG_PATH, 'utf-8')) as TextFile;
		const size = await file.getSize();
		await file.close();
		return size > 0;
	} catch {
		return false;
	}
}
