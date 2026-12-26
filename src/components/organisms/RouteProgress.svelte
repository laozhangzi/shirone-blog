<script lang="ts">
/**
 * 屏幕顶部导航进度指示：复用主题的 Material 3 双线原子。
 * 只跟随 Swup 的真实导航生命周期显隐，不设置最短展示延时，也不干预路由。
 */
import ProgressIndicator from "@components/atoms/feedback/ProgressIndicator.svelte";
import { onMount } from "svelte";
import { siteConfig } from "@/config";

const style = siteConfig.progressIndicator.style;
let visible = $state(false);
let progressEl: HTMLDivElement;

function show() {
	visible = true;
}

function hide() {
	visible = false;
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

	for (const event of startEvents) document.addEventListener(event, show);
	for (const event of endEvents) document.addEventListener(event, hide);

	return () => {
		progressEl?.remove();
		for (const event of startEvents) document.removeEventListener(event, show);
		for (const event of endEvents) document.removeEventListener(event, hide);
	};
});
</script>

<div
	bind:this={progressEl}
	class="route-progress route-progress--{style}"
	class:route-progress--visible={visible}
	aria-hidden="true"
	data-route-progress
	data-route-state={visible ? "loading" : "idle"}
>
	<ProgressIndicator indeterminate={style} trackColor="transparent" ariaHidden={true} />
</div>

<style lang="stylus">
// 固定在视口最顶部并横跨整个屏幕，与顶栏高度、圆角和滚动状态无关。
.route-progress
	position: fixed
	top: 0
	left: 0
	right: 0
	height: 4px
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
			background: var(--primary)
</style>
