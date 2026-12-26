<script lang="ts">
/**
 * 顶栏导航进度指示：复用主题的 Material 3 双线原子，只在真实导航期间显示。
 * 默认 Swup 切页很快，这里保证至少可见一小段时间，避免效果一闪而过；
 * 指示条不拦截点击，也不延迟实际路由切换。
 */
import ProgressIndicator from "@components/atoms/feedback/ProgressIndicator.svelte";
import { onMount } from "svelte";
import { siteConfig } from "@/config";

const style = siteConfig.progressIndicator.style;
/** 足够看清一次双线扫描，但不拖慢用户继续操作。 */
const MIN_VISIBLE_MS = 650;

let visible = $state(false);
let progressEl: HTMLDivElement;
let shownAt = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function show() {
	if (hideTimer !== undefined) {
		clearTimeout(hideTimer);
		hideTimer = undefined;
	}
	shownAt = performance.now();
	visible = true;
}

function scheduleHide() {
	if (!visible || hideTimer !== undefined) return;
	const elapsed = Math.max(0, performance.now() - shownAt);
	hideTimer = setTimeout(() => {
		visible = false;
		hideTimer = undefined;
	}, Math.max(0, MIN_VISIBLE_MS - elapsed));
}

onMount(() => {
	// 布局里的 #main-layout 是 z-index:30 的层叠上下文，会把它挡在玻璃顶栏后面。
	// 把同一个响应式节点挂到 body，作为视口级 overlay 浮在顶栏之上。
	if (progressEl && progressEl.parentElement !== document.body) document.body.appendChild(progressEl);

	const startEvents = ["swup:visit:start"];
	const endEvents = [
		"swup:page:view",
		"swup:visit:end",
		"swup:visit:abort",
		"swup:visit:fail",
		"swup:fetch:error",
		"swup:fetch:timeout",
	];

	// 初次打开也显示一次启动扫描；客户端的真实加载仍按浏览器正常流程进行。
	show();
	scheduleHide();

	for (const event of startEvents) document.addEventListener(event, show);
	for (const event of endEvents) document.addEventListener(event, scheduleHide);

	return () => {
		if (hideTimer !== undefined) clearTimeout(hideTimer);
		progressEl?.remove();
		for (const event of startEvents) document.removeEventListener(event, show);
		for (const event of endEvents) document.removeEventListener(event, scheduleHide);
	};
});
</script>

<div
	bind:this={progressEl}
	class="route-progress route-progress--{style}"
	class:route-progress--visible={visible}
	aria-hidden="true"
	data-route-progress
	data-min-visible-ms={MIN_VISIBLE_MS}
	data-route-state={visible ? "loading" : "idle"}
	style={`--route-visible-ms: ${MIN_VISIBLE_MS}ms`}
>
	<ProgressIndicator indeterminate={style} trackColor="transparent" ariaHidden={true} />
</div>

<style lang="stylus">
// 贴在玻璃胶囊底边内侧；左右留出圆角弦长与视口 gutter，窄屏也不溢出。
.route-progress
	--route-progress-gutter: clamp(0.5rem, 1.3vw, 0.875rem)
	position: fixed
	top: calc(0.75rem + 3.625rem - 0.25rem)
	left: 50%
	width: min(calc(100% - 2 * var(--route-progress-gutter) - 2.25rem), calc(var(--page-width) - 2.25rem))
	height: 4px
	border-radius: var(--shape-corner-full)
	transform: translateX(-50%)
	z-index: 65
	overflow: hidden
	opacity: 0
	pointer-events: none
	transition: opacity var(--m3e-duration-short) var(--m3e-easing-standard)

	&--visible
		opacity: 1

	@media (prefers-reduced-motion: reduce)
		transition: none

		:global(.m3-progress)
			visibility: hidden

		&::after
			content: ""
			position: absolute
			inset: 0
			border-radius: inherit
			background: var(--primary)
</style>
