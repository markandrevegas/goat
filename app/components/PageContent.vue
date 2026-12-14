<script setup lang="ts">
import EntryHeader from "~/layouts/EntryHeader.vue"
import Social from "./ui/Social.vue"
import PrimaryButton from "./ui/PrimaryButton.vue"
import MapEmbed from "./ui/MapEmbed.vue"
import ThreeCardLayout from "./ui/ThreeCardLayout.vue"
import LazyThreeColumns from "~/components/ui/ThreeColumns.vue"
import Pdf from "./icons/Pdf.vue"
import Calendar from "./Calendar.vue"
import SharefoxCalendar from "./SharefoxCalendar.vue"
import type { SharefoxExtraItem } from "~/composables/useSharefox"

interface BookedRange {
	start: string
	end: string
	summary: string
}

interface RelatedPage {
	id: number
	title: { rendered: string }
	slug: string
}

const props = defineProps<{
	title: string
	body: string
	slug: string
	acf?: Record<string, any>
	layoutStyle?: string
	authorName?: string
	datePublished?: string | null
	formattedDate?: string
	featuredImageUrl?: string | null
	featuredImageAlt?: string
	featuredImageWidth?: number
	featuredImageHeight?: number
	relatedPages?: RelatedPage[]
	excerpt?: string
	pageVideoHeaderUrl?: string
	pageVideoHeaderPoster?: string
}>()

const sharedLayout = useLayoutStyle()
watch(
	() => props.layoutStyle ?? props.acf?.layoutstyle,
	(value) => {
		sharedLayout.value = value ?? null
	},
	{ immediate: true }
)

const { getProducts, getProduct } = useSharefox()
const { data: products } = await getProducts()
const product = computed(() => products.value?.find((p) => p.slug === props.slug) ?? null)

const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Copenhagen" })

const extrasSources: Record<string, string[]> = {
	"rooftop-terrace": ["rooftop-terrace"],
	"business-lounge": ["business-lounge"],
	"extra-services": ["rooftop-terrace", "business-lounge"]
}
const sourceIds = (extrasSources[props.slug] ?? []).map((s) => products.value?.find((p) => p.slug === s)?.id).filter((id): id is number => id != null)

const details = await Promise.all(sourceIds.map((id) => getProduct(id, today)))
const extras = computed(() => {
	const seen = new Set<number | string>()
	return details.flatMap((d) => d.data.value?.recommendedAccessories ?? []).filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)))
})

const { data: productDetail } = product.value?.id ? await getProduct(product.value.id, today) : { data: ref(null) }

console.log(productDetail.value?.recommendedAccessories)
if (import.meta.client) {
	console.log("product = ", extras.value)
}

const lang: "dk" | "en" = "en"
const loc = (v?: { dk?: string; en?: string } | string) => (typeof v === "string" ? v : v?.[lang] || v?.dk || v?.en || "")

const extraTitle = (e: SharefoxExtraView) => loc(e.name).replace(/:\s*(from\s+|fra\s+)?(DKK\s*)?\d.*$/i, "")
const extraPrice = (e: SharefoxExtraView) => {
	const p = e.priceFinal ?? e.price
	return p != null ? `DKK ${p}` : ""
}
const extraImage = (e: SharefoxExtraItem) => {
	const link = e.images?.[0]?.link
	if (!link) return null
	return link.startsWith("http") ? link : `${imageBase}${encodeURI(link)}`
}

const threeColumnItems = useCookie<any[]>("threeColumnsData", { default: () => [] })

const specialSlugs = ["business-lounge", "studio-apartment", "rooftop-terrace", "simple-meeting"]
const isSpecialSlug = computed(() => specialSlugs.includes(props.slug))

const imageBase = "https://fg.floatinggoat.dk"
const pick = (v: any) => (typeof v === "string" ? v : v?.dk || v?.en || undefined)

useHead(() => {
	const p = product.value
	if (!p) return {}

	const name = pick(p.name)
	if (!name) return {}
	console.log()
	const jsonLd = {
		"@context": "https://schema.org",
		"@type": "Product",
		name,
		description: props.excerpt,
		aggregateRating: null,
		review: "",
		image: (p.images ?? []).map((i: { link: string }) => (i.link.startsWith("http") ? i.link : `${imageBase}${i.link}`)),
		sku: String(p.id ?? p.slug),
		brand: { "@type": "Brand", name: "Floating G.O.A.T." },
		offers: {
			"@type": "Offer",
			url: `https://floatinggoat.dk/${props.slug}`,
			price: String(p.price),
			priceCurrency: "DKK",
			availability: "https://schema.org/InStock",
			hasMerchantReturnPolicy: "",
			shippingDetails: ""
		}
	}

	return {
		script: [
			{
				key: "ld-product",
				type: "application/ld+json",
				innerHTML: JSON.stringify(jsonLd).replace(/</g, "\\u003c")
			}
		]
	}
})

if (import.meta.client && import.meta.dev) {
	// console.log(props.acf)
	// console.log(props.relatedPages)
	/*if (product.value) {
		console.log(product.value)
	}*/
}
const { data } = await useFetch<{ success: boolean; bookedRanges: BookedRange[] }>("/api/calendar")
const bookedRanges = computed(() => data.value?.bookedRanges ?? [])
</script>

<template>
	<article class="relative w-full">
		<EntryHeader :layout-style="layoutStyle" :title="title" :excerpt="excerpt" :call-to-action="acf?.call_to_action" :call-to-action-url="acf?.call_to_action_url" :video-url="pageVideoHeaderUrl" :poster-url="pageVideoHeaderPoster" :featured-image-url="featuredImageUrl" :featured-image-alt="featuredImageAlt" :featured-image-width="featuredImageWidth" :featured-image-height="featuredImageHeight" :slug="slug" />

		<div v-if="body && slug !== 'information-for-guests'" class="flex flex-col gap-4 md:grid md:grid-cols-4">
			<div class="col-span-1 mb-4 flex flex-col gap-4">
				<p class="text-sm font-bold uppercase md:block">Share content</p>
				<Social class="w-max" />
			</div>
			<div class="col-span-2 col-start-2 flex flex-col gap-2 md:pr-8">
				<NuxtImg v-if="acf?.layoutstyle !== 'hero' && featuredImageUrl" :src="featuredImageUrl" :alt="featuredImageAlt" loading="eager" fetchpriority="high" sizes="100vw sm:100vw md:100vw lg:100vw" :densities?="[1, 2, 3]" class="mb-4 h-auto w-full object-cover" />
				<div v-if="body" class="prose mb-4 max-w-none" v-html="body"></div>
				<div v-if="body && slug === 'ferry-access'">
					<h2 class="mb-4">Studio Apartment</h2>
					<div class="flex w-full flex-wrap justify-start gap-4">
						<PrimaryButton :target="'_blank'" :text="''" :event-name="'download_check_in_studio_apartment_pdf'" :url="'https://floatinggoat.dk/wp-content/uploads/pdfs/check-in-check-out-studio-apartment-dec2026.pdf'" class="bg-palladian text-brand hover:bg-brand hover:text-palladian block text-xl uppercase hover:cursor-pointer">
							<slot>
								<span class="flex items-center justify-start gap-1"> <Pdf /><span class="inline-block">Check-in / Check-out Info</span> </span>
							</slot>
						</PrimaryButton>
						<PrimaryButton :target="'_blank'" :text="''" :event-name="'download_general_info_studio_apartment_pdf'" :url="'https://floatinggoat.dk/wp-content/uploads/pdfs/general-info-studio-apartment-dec2026.pdf'" class="bg-palladian text-brand hover:bg-brand hover:text-palladian text-xl uppercase hover:cursor-pointer">
							<slot>
								<span class="flex items-center justify-start gap-1"> <Pdf /><span class="inline-block">General info</span></span>
							</slot>
						</PrimaryButton>
						<PrimaryButton :target="'_blank'" :text="''" :event-name="'download_directions_to_studio_apartment_pdf'" :url="'https://floatinggoat.dk/wp-content/uploads/pdfs/directions-to-ferry-dec2026.pdf'" class="bg-palladian text-brand hover:bg-brand hover:text-palladian text-xl uppercase hover:cursor-pointer">
							<slot>
								<span class="flex items-center justify-start gap-1"> <Pdf /><span class="inline-block">Directions to apartment</span></span>
							</slot>
						</PrimaryButton>
					</div>
				</div>
				<p v-if="!body" class="font-display italic">This page has no content body text.</p>
				<div v-if="slug === 'terms-and-conditions'" class="flex flex-col justify-start gap-2">
					<NuxtLink to="/terms-private" v-html="'For private rentals'" class="border-brand hover:border-palladian w-max border-b-2 font-semibold transition-opacity duration-400" />
					<NuxtLink to="/terms-business" v-html="'For companies'" class="border-brand hover:border-palladian w-max border-b-2 font-semibold transition-opacity duration-400" />
				</div>
				<PrimaryButton :text="acf?.call_to_action" :event-name="'book_meetings_and_events'" class="bg-brand text-palladian hover:bg-brand/80 hidden text-xl uppercase hover:cursor-pointer" />
				<div v-if="['rooftop-terrace', 'business-lounge', 'extra-services'].includes(slug)">
					<h3 class="text-lg font-semibold"><span v-html="title"></span></h3>
					<ul v-if="extras.length" class="flex flex-col gap-4">
						<li v-for="extra in extras" :key="extra.id">
							<details class="group border-palladian mt-8 w-full border-t [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:opacity-0 details-content:transition-[height,opacity,content-visibility] details-content:transition-discrete details-content:duration-300 details-content:ease-out open:details-content:h-auto open:details-content:opacity-100">
								<summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold select-none [&::-webkit-details-marker]:hidden">
									<span class="flex-1 font-semibold">{{ extraTitle(extra) }}</span>
									<svg class="size-5 shrink-0 transition-transform duration-300 group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M5 8l5 5 5-5" />
									</svg>
								</summary>
								<div class="grid grid-cols-[120px_auto] gap-6">
									<img v-if="extraImage(extra)" :src="extraImage(extra)!" :alt="loc(extra.images[0]?.heading) || extraTitle(extra)" width="80" height="80" loading="lazy" class="w-full flex-1 object-cover" />
									<div v-html="extra.descriptionWeb?.en" class="text-palladian text-sm leading-relaxed [&_a]:underline [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul_ul]:mt-1 [&>*+*]:mt-3"></div>
								</div>
							</details>
						</li>
					</ul>
				</div>
				<details v-if="acf?.extended_info_content" class="group border-palladian mt-8 w-full border-t [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:opacity-0 details-content:transition-[height,opacity,content-visibility] details-content:transition-discrete details-content:duration-300 details-content:ease-out open:details-content:h-auto open:details-content:opacity-100">
					<summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold select-none [&::-webkit-details-marker]:hidden">
						Practical information
						<svg class="size-5 shrink-0 transition-transform duration-300 group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M5 8l5 5 5-5" />
						</svg>
					</summary>
					<div class="text-palladian pb-5 text-sm leading-relaxed [&_a]:underline [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul_ul]:mt-1 [&>*+*]:mt-3" v-html="acf?.extended_info_content"></div>
				</details>
				<details v-if="slug === 'studio-apartment'" class="group border-palladian mt-8 hidden w-full border-t [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:opacity-0 details-content:transition-[height,opacity,content-visibility] details-content:transition-discrete details-content:duration-300 details-content:ease-out open:details-content:h-auto open:details-content:opacity-100">
					<summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold select-none [&::-webkit-details-marker]:hidden">
						Airbnb Calendar
						<svg class="size-5 shrink-0 transition-transform duration-300 group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M5 8l5 5 5-5" />
						</svg>
					</summary>
					<Calendar :booked-ranges />
				</details>
				<details v-if="isSpecialSlug" class="group border-palladian mt-8 hidden w-full border-t [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:opacity-0 details-content:transition-[height,opacity,content-visibility] details-content:transition-discrete details-content:duration-300 details-content:ease-out open:details-content:h-auto open:details-content:opacity-100">
					<summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold select-none [&::-webkit-details-marker]:hidden">
						Sharefox Calendar
						<svg class="size-5 shrink-0 transition-transform duration-300 group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M5 8l5 5 5-5" />
						</svg>
					</summary>
					<SharefoxCalendar :slug="slug" />
				</details>
			</div>
			<div v-if="!['about-us', 'privacy-policy', 'terms-and-conditions', 'terms-business', 'terms-private', 'ferry-access'].includes(slug)" class="col-span-1 mt-16 flex flex-col sm:mt-0">
				<p class="mb-4 text-sm font-bold uppercase md:block">Related</p>
				<ul class="list-reset space-y-2 sm:space-y-1">
					<li v-for="item in relatedPages" :key="item.id">
						<NuxtLink :to="`/${item.slug?.replace(/^\/+/, '')}`"><span v-html="item.title?.rendered" class="w-max font-semibold transition-opacity duration-400 hover:border-b-2"></span></NuxtLink>
					</li>
				</ul>
			</div>
		</div>
		<div v-if="slug === 'information-for-guests'">
			<div v-if="body" class="prose text-palladian mx-auto mb-16 max-w-3xl text-center text-lg/8" v-html="body"></div>
			<ThreeCardLayout :acf="acf" />
			<MapEmbed :query="acf?.ferryaddress" :address="acf?.ferryaddress" :email="acf?.email" :tel="acf?.tel" />
		</div>
		<div v-if="slug === 'apartments'" class="mt-16 w-full">
			<LazyThreeColumns v-if="threeColumnItems.length" :items="threeColumnItems" />
		</div>
		<div v-if="slug === 'meetings-and-events'" class="mt-16 w-full">
			<LazyThreeColumns v-if="threeColumnItems.length" :items="threeColumnItems" />
		</div>
	</article>
</template>
