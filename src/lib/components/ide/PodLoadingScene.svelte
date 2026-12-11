<script lang="ts">
	import mark from '$lib/assets/browserpod.svg';
	import { themeState } from '$lib/stores/theme.svelte';
	import BootLog from './BootLog.svelte';
	import type { LoadingSceneProps } from './loading-scenes';

	let { lines, activeLine, flash, onFlashComplete }: LoadingSceneProps = $props();

	// Handoff to the preview fires at LAUNCH_MS
	const LAUNCH_MS = 620;
	const ARRIVAL_MS = 900;

	// Road-scene geometry, shared by the canvas and the rail's vertical placement.
	const CAM_H = 30; // camera height above the road (world units)
	const CELL = 34; // grid cell size (world units)
	const Z_FAR = 2200; // furthest road row drawn
	// The mark fits this box (world units): a tall mark is capped by height, a wide wordmark by width.
	const MARK_MAX_W = 80;
	const MARK_MAX_H = 38.5;
	const CRUISE_Z = 230; // how far ahead of the camera the mark rides
	const NEAR_Z = 70; // closest the pod gets on arrival (smaller z = bigger, perspective growth)
	const HORIZON_FRAC = 0.46; // horizon height as a fraction of the canvas
	const FOCAL_FRAC = 0.55; // focal length as a fraction of the longest side

	// One set of colours per theme, shared by the canvas, readout and boot log so they
	// can't drift apart. `ink` is an "r g b" triplet: the canvas wraps it in rgba(), the CSS in rgb(var(--ink)).
	// The background isn't here: the canvas is transparent and the scene's box shows the page
	// colour (--color-bc-abyss) through it, as the CheerpJ loader does. On light, the lines and the
	// haze turn slate, since a white glow can't show on a near-white page. The arrival bloom stays
	// white in both: it hands over to the preview.
	const PALETTES = {
		dark: {
			ink: '255 255 255',
			haze: 0.1,
			rows: 0.32,
			cols: 0.22,
			cursorGlow: '0 0 8px rgb(255 255 255 / 50%)'
		},
		light: {
			ink: '15 23 42',
			haze: 0.06,
			rows: 0.2,
			cols: 0.14,
			cursorGlow: 'none'
		}
	} as const;

	let palette = $derived(PALETTES[themeState.current]);
	const rgba = (ink: string, alpha: number) => `rgba(${ink.replaceAll(' ', ',')},${alpha})`;

	// Canvas size, tracked so the stage rail can sit right under where the mark rests on the road.
	let sceneW = $state(0);
	let sceneH = $state(0);
	let railTop = $derived.by(() => {
		if (!sceneH) return 0;
		const horizon = sceneH * HORIZON_FRAC;
		const focal = Math.max(sceneW, sceneH) * FOCAL_FRAC;
		const roadY = horizon + (focal * CAM_H) / CRUISE_Z; // the mark's bottom edge at rest
		return roadY + 14;
	});

	$effect(() => {
		if (!flash) return;
		const id = setTimeout(() => onFlashComplete(), LAUNCH_MS);
		return () => clearTimeout(id);
	});

	let status = $derived(activeLine >= 0 && activeLine < lines.length ? lines[activeLine] : '');

	// ── stage rail (below the logo) ──

	let elapsed = $state(0);
	$effect(() => {
		const started = performance.now();
		const id = setInterval(() => {
			elapsed = (performance.now() - started) / 1000;
		}, 100);
		return () => clearInterval(id);
	});

	// Canvas road scene. One perspective projection (screen size ∝ 1/z) drives grid, horizon and mark.
	function roadScene(canvas: HTMLCanvasElement) {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		// Non-null const so the type survives into the frame() closure.
		const scene: CanvasRenderingContext2D = ctx;

		// BrowserPod's mark is a raster (a base64 PNG wrapped in SVG). Drawing a bitmap rescaled every
		// frame makes its edges shimmer as it drifts, so bake a flat copy in the theme's ink (source-in
		// keeps the shape's alpha) at roughly its on-screen size and draw that ~1:1. A vector mark gets
		// the same bake, which also flattens its colours to the scene's ink.
		const markImage = new Image();
		// Height over width, read from the image so each runtime's mark keeps its own shape.
		let markAspect = 1;
		const markWorldW = (): number => Math.min(MARK_MAX_W, MARK_MAX_H / markAspect);
		let inkMark: HTMLCanvasElement | null = null;
		let inkMarkPx = 0;
		let inkMarkInk = '';

		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		let w = 0;
		let h = 0;
		let raf = 0;
		let last: number | null = null;
		let scroll = 0;
		let launchAt: number | null = null;

		// Rebuild the inked mark at the mark's cruise (resting) size in device pixels, so the
		// per-frame blit is ~1:1 and translates smoothly instead of shimmering. Also re-run each frame,
		// where it's a no-op unless the theme changed the ink.
		function buildInkMark() {
			if (!markImage.complete || !markImage.naturalWidth || !w || !h) return;
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const focal = Math.max(w, h) * FOCAL_FRAC;
			const px = Math.max(1, Math.round(((focal * markWorldW()) / CRUISE_Z) * dpr));
			const ink = palette.ink;
			if (inkMark && inkMarkPx === px && inkMarkInk === ink) return;
			const oc = document.createElement('canvas');
			oc.width = px;
			oc.height = Math.max(1, Math.round(px * markAspect));
			const octx = oc.getContext('2d');
			if (!octx) return;
			octx.imageSmoothingEnabled = true;
			octx.imageSmoothingQuality = 'high';
			octx.drawImage(markImage, 0, 0, oc.width, oc.height);
			octx.globalCompositeOperation = 'source-in';
			octx.fillStyle = rgba(ink, 1);
			octx.fillRect(0, 0, oc.width, oc.height);
			inkMark = oc;
			inkMarkPx = px;
			inkMarkInk = ink;
		}
		markImage.onload = () => {
			markAspect = markImage.naturalHeight / markImage.naturalWidth;
			buildInkMark();
		};
		markImage.src = mark;

		const ro = new ResizeObserver(() => {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			sceneW = w;
			sceneH = h;
			canvas.width = Math.max(1, Math.round(w * dpr));
			canvas.height = Math.max(1, Math.round(h * dpr));
			scene.setTransform(dpr, 0, 0, dpr, 0, 0);
			// Setting canvas.width resets smoothing to the default low quality — restore it.
			scene.imageSmoothingEnabled = true;
			scene.imageSmoothingQuality = 'high';
			buildInkMark();
		});
		ro.observe(canvas);

		function frame(now: number) {
			raf = requestAnimationFrame(frame);
			if (!w || !h) return;
			const dt = last == null ? 0 : (now - last) / 1000;
			last = now;
			const t = now / 1000;

			const cx = w / 2;
			const horizon = h * HORIZON_FRAC;
			const roadH = h - horizon;
			const focal = Math.max(w, h) * FOCAL_FRAC;

			// Arrival: the pod accelerates toward the camera and blooms. `arrive` runs a little past
			// 1 so it's still moving when the overlay starts dissolving.
			let arrive = 0;
			if (flash) {
				if (launchAt == null) launchAt = now;
				arrive = Math.min(1.25, (now - launchAt) / ARRIVAL_MS);
			} else {
				launchAt = null;
			}
			const ease = arrive * arrive; // ease-in
			// Brightness follows the zoom (not elapsed time) so it peaks late, during the dissolve —
			// no early camera-flash white-out.
			const bloom = Math.min(1, ease);

			if (!reduceMotion) scroll += dt * (60 + ease * 1400); // road rushes as the pod accelerates in

			// Read per frame rather than captured, so a theme switch mid-boot repaints straight away.
			const { ink, haze, rows, cols: colAlpha } = palette;
			buildInkMark();

			// Cleared, not filled: the box behind the canvas supplies the background.
			scene.clearRect(0, 0, w, h);

			// glow centred on the horizon, filled full-height so the haze fades on both sides of the
			// horizon instead of cutting off in a hard seam at y = horizon
			const sky = scene.createRadialGradient(cx, horizon, 0, cx, horizon, h * 0.55);
			sky.addColorStop(0, rgba(ink, haze));
			sky.addColorStop(1, rgba(ink, 0));
			scene.fillStyle = sky;
			scene.fillRect(0, 0, w, h);

			// grid rows, y = horizon + f·camH / z
			scene.lineWidth = 1;
			for (let z = CELL - (scroll % CELL); z < Z_FAR; z += CELL) {
				const y = horizon + (focal * CAM_H) / z;
				if (y > h + 20) continue;
				if (y < horizon + 0.5) break;
				const nearness = (y - horizon) / roadH; // 0 at horizon → 1 at bottom
				// alpha must reach zero at the horizon: far rows land sub-pixel apart there, and any
				// constant floor stacks them into a bright band with a hard cutoff at Z_FAR
				scene.strokeStyle = rgba(ink, nearness * rows);
				scene.beginPath();
				scene.moveTo(0, y);
				scene.lineTo(w, y);
				scene.stroke();
			}

			// grid columns → vanishing point
			const spread = roadH / CAM_H; // bottom-edge px per world unit of x
			const cols = Math.ceil(cx / (CELL * spread)) + 1;
			for (let m = -cols; m <= cols; m++) {
				const xBottom = cx + m * CELL * spread;
				const g = scene.createLinearGradient(cx, horizon, xBottom, h);
				g.addColorStop(0, rgba(ink, 0));
				g.addColorStop(1, rgba(ink, colAlpha));
				scene.strokeStyle = g;
				scene.beginPath();
				scene.moveTo(cx, horizon);
				scene.lineTo(xBottom, h);
				scene.stroke();
			}

			// the mark: gentle bob/sway while cruising; surges toward the camera and recenters on arrival
			const bob = reduceMotion ? 0 : Math.sin(t * 1.1) * 9;
			const sway = reduceMotion ? 0 : Math.sin(t * 0.6) * 5;
			const arriveZoom = reduceMotion ? 0 : ease;
			const z = Math.max(NEAR_Z, CRUISE_Z + bob - arriveZoom * (CRUISE_Z - NEAR_Z));
			const size = (focal * markWorldW()) / z;
			const markH = size * markAspect;
			const markX = cx + (focal * sway * (1 - Math.min(1, arrive))) / z;
			const roadY = horizon + (focal * CAM_H) / z;
			const centerY = roadY - markH / 2;

			if (inkMark) {
				scene.drawImage(inkMark, markX - size / 2, centerY - markH / 2, size, markH);
			}

			// arrival bloom: a soft radial light from the pod (no hard white slab) so the overlay
			// dissolves gently into the preview
			if (bloom > 0) {
				const br = Math.max(w, h) * (0.2 + bloom * 0.95);
				const glowWash = scene.createRadialGradient(markX, centerY, 0, markX, centerY, br);
				glowWash.addColorStop(0, `rgba(255,255,255,${0.92 * bloom})`);
				glowWash.addColorStop(0.5, `rgba(255,255,255,${0.55 * bloom})`);
				glowWash.addColorStop(1, 'rgba(255,255,255,0)');
				scene.fillStyle = glowWash;
				scene.fillRect(0, 0, w, h);
			}
		}
		raf = requestAnimationFrame(frame);

		return {
			destroy() {
				cancelAnimationFrame(raf);
				ro.disconnect();
			}
		};
	}
</script>

<div
	class="road-scene bg-bc-abyss"
	style:--ink={palette.ink}
	style:--cursor-glow={palette.cursorGlow}
>
	<canvas class="road-canvas" use:roadScene aria-hidden="true"></canvas>

	<!-- The boot log carries the current step to screen readers. -->

	<!-- stage readout, just below where the mark rests on the road -->
	<div class="hud" class:hud-hide={flash} style="top: {railTop}px" aria-hidden="true">
		<div class="line">
			<span class="clock">[{elapsed.toFixed(1)}]</span>
			{#key status}
				<span class="label">{status}</span>
			{/key}
			<span class="cursor"></span>
		</div>
	</div>

	<BootLog
		{lines}
		{activeLine}
		hidden={flash}
		surface={themeState.current === 'light' ? 'light' : 'dark'}
		ink={palette.ink}
	/>
</div>

<style>
	.road-scene {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.road-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}

	/* ── stage readout styles (below the logo) ── */

	/* `top` is set inline to sit just below where the mark rests on the road. */
	.hud {
		position: absolute;
		left: 0;
		right: 0;
		z-index: 3;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0 16px;
		transition: opacity 0.2s ease;
	}
	.hud-hide {
		opacity: 0;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		font-family: 'Stack Sans Text', system-ui, sans-serif;
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		white-space: nowrap;
	}
	.clock {
		color: rgb(var(--ink) / 40%);
		font-variant-numeric: tabular-nums;
		/* fixed width so the ticking digit never nudges the label */
		min-width: 3.6em;
		text-align: right;
	}
	.label {
		color: rgb(var(--ink) / 92%);
		animation: label-in 0.22s ease both;
	}
	.cursor {
		width: 7px;
		height: 13px;
		background: rgb(var(--ink));
		box-shadow: var(--cursor-glow);
		animation: cursor-blink 1s steps(2, start) infinite;
	}
	@keyframes label-in {
		from {
			opacity: 0;
			transform: translateY(3px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@keyframes cursor-blink {
		50% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.label {
			animation: none;
		}
		.cursor {
			animation: none;
			opacity: 0.7;
		}
	}
</style>
