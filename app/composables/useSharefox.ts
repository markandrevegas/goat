type Localized = { dk: string; en: string }
export type SharefoxAccessoryRef = { id: number } & Partial<Omit<SharefoxAccessoryPricing, "id">>

export interface SharefoxExtraView extends SharefoxAccessoryRef {
	name: string
	slug: string
	image?: string
}
export interface SharefoxProductListItem {
	id: number
	name: Localized
	slug: string
	price: number
	priceExclVat: number
	perDay: boolean
	images: { link: string; heading?: string }[]
	descriptionWeb?: string
	productAvailability?: number
}

export interface SharefoxAccessoryPricing {
	id: number
	productAvailability: number
	price: number
	priceExclVat: number
	priceFinal: number
	priceFinalExclVat: number
	memberFinal: number
}

export interface SharefoxAvailability {
	product: {
		id: number
		productAvailability: number
		price: number
		priceExclVat: number
		priceFinal: number
		priceFinalExclVat: number
		memberFinal: number
	}
	variants: { id: number; productAvailability: number; price: number; priceExclVat: number }[]
	recommendedAccessories: SharefoxAccessoryPricing[]
}

export interface SharefoxProduct {
	id: number
	slug: string
	seoTitle?: string
	seoDescription?: string
	retailPriceForDisplay?: number
	productGroup: {
		name: string
		price: number
		priceExclVat: number
		perDay: boolean
		summary?: string
		descriptionWeb?: string
		titleTag?: string
		images?: { link: string; heading?: string }
		productCategories: { id: number; name: string; slug?: string }[]
	}
	photosVideos?: any[]
	includedAccessories: SharefoxAccessoryRef[]
	recommendedAccessories: SharefoxAccessoryRef[]
}

export interface ProductUnavailabilityDays {
	fullDays: string[]
	partialDays: string[]
	closedDays: string[]
	bookedDays: string[]
}

export interface DayAvailabilityBreakdown {
	date: string
	available: boolean
	unavailable: boolean
	reason?: string
	slots?: {
		startTime: string
		endTime: string
		available: boolean
		quantityAvailable?: number
	}[]
}

export type ProductUnavailabilityDaysResponse = DayAvailabilityBreakdown[] | Record<string, any>

export function matchExtras(accessories: SharefoxAccessoryRef[], products: SharefoxProductListItem[]): SharefoxExtraView[] {
	const byId = new Map(products.map((p) => [p.id, p]))

	return accessories.flatMap((a) => {
		if ((a.productAvailability ?? 1) <= 0) return [] // only filter when the field exists
		const p = byId.get(a.id)
		if (!p) return []
		return [{ ...a, name: p.name?.dk || p.name?.en || "", slug: p.slug, image: p.images?.[0]?.link }]
	})
}

export function useSharefox() {
	const sfServerFetch = <T>(path: string, query?: Record<string, any>) => {
		const cleanPath = path.replace(/^\/+/, "")
		return $fetch<T>(`/api/sharefox/${cleanPath}`, {
			query,
			retry: 1,
			retryDelay: 1000
		})
	}

	const getProducts = (query?: { limit?: number; offset?: number; categories?: string; search?: string }) => useAsyncData(`sharefox-products-${JSON.stringify(query ?? {})}`, () => sfServerFetch<SharefoxProductListItem[]>("products", query))
	const getAllProducts = () =>
		useAsyncData("sharefox-products-all", async () => {
			const pageSize = 100
			const all: SharefoxProductListItem[] = []
			const seen = new Set<number>()
	
			for (let offset = 0; offset < 2000; offset += pageSize) {
				const page = await sfServerFetch<SharefoxProductListItem[]>("products", { limit: pageSize, offset })
				const fresh = (page ?? []).filter((p) => !seen.has(p.id))
				if (!fresh.length) break // empty page, or the API ignored offset and repeated itself
				fresh.forEach((p) => seen.add(p.id))
				all.push(...fresh)
			}
			return all
		})
	const getAvailableProducts = (startDate: string) =>
		useAsyncData(`sharefox-available-${startDate}`, async () => {
			const products = await sfServerFetch<SharefoxProductListItem[]>("products", { startDate })
			return (products || []).filter((p) => (p.productAvailability ?? 0) > 0)
		})

	const getProduct = (id: number | string, startDate?: string) => useAsyncData(`sharefox-product-${id}-${startDate ?? "none"}`, () => sfServerFetch<SharefoxProduct>(`products/${id}`, startDate ? { startDate } : undefined))

	const fetchUnavailabilityDays = async (productId: number | string, params: { month: number; year: number }) => {
		const res = await sfServerFetch<ProductUnavailabilityDays>(`product-unavailability/${productId}/days`, {
			locationId: 4,
			channelId: 1,
			type: "pickup",
			breakdown: 1,
			...params
		})
		const full = new Set([...(res?.fullDays || []), ...(res?.closedDays || [])])
		const partial = new Set([...(res?.partialDays || []), ...(res?.bookedDays || [])])

		// A day that's full or closed is never partial
		for (const d of full) partial.delete(d)
		return {
			fullDays: [...full],
			partialDays: [...partial],
			closedDays: [...new Set(res?.closedDays || [])],
			bookedDays: [...new Set(res?.bookedDays || [])]
		}
	}

	// Date-aware pricing + recommendedAccessories (ids and prices only)
	const fetchProductAvailability = (productId: number | string, params: { startDate: string; endDate: string; startTimeId: number; endTimeId: number }) =>
		sfServerFetch<SharefoxAvailability>(`product-availability/${productId}`, {
			locationId: 4,
			...params
		})

	return {
		getProducts,
		getAllProducts,
		getAvailableProducts,
		getProduct,
		fetchUnavailabilityDays,
		fetchProductAvailability,
		matchExtras
	}
}
