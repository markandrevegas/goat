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
	<iframe :src="src" :style="{ height: height + 'px' }" class="bg-palladian w-full border-0" loading="lazy" title="Booking" />
</template>
