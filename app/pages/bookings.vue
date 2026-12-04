<script setup lang="ts">
const bookingUrl = "https://floatinggoat.dk/goat-booking?type=1"
</script>

<template>
	<main class="mx-auto max-w-3xl px-4 py-12">
		<h1 class="mb-8 text-3xl font-semibold">Booking</h1>
		<BookingEmbed :src="bookingUrl" />
	</main>
</template>
