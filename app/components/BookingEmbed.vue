<script setup lang="ts">
const props = defineProps<{ src: string }>()
const height = ref(600)

function onMessage(e: MessageEvent) {
	if (e.origin !== new URL(props.src).origin) return
	if (e.data?.type === "wp-embed-height") height.value = e.data.height
}

onMounted(() => window.addEventListener("message", onMessage))
onBeforeUnmount(() => window.removeEventListener("message", onMessage))
</script>

<template>
	<iframe :src="src" :style="{ height: height + 'px' }" class="w-full border-0 bg-palladian" loading="lazy" title="Booking" />
</template>
