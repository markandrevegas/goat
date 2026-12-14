import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"

const SNAPSHOT_DIR = join(process.cwd(), "server/assets/sharefox")
const toFileName = (p: string) => p.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9_-]+/gi, "_") + ".json"

// Snapshot: product list (no query) and product detail (any startDate)
const shouldSnapshot = (path: string, query: Record<string, any>) => (path === "products" && Object.keys(query).length === 0) || /^products\/\d+$/.test(path)

export default defineEventHandler(async (event) => {
	const config = useRuntimeConfig()
	const cleanPath = (event.context.params?.path || "").replace(/^\/+|\/+$/g, "")
	const query = getQuery(event)

	const snapshot = shouldSnapshot(cleanPath, query)
	const file = toFileName(cleanPath)

	// PROD: serve the saved JSON for snapshotted paths, never call Sharefox
	if (snapshot && !import.meta.dev) {
		const stored = await useStorage("assets:server").getItem<any>(`sharefox/${file}`)
		if (stored == null) {
			throw createError({ statusCode: 404, statusMessage: `No Sharefox snapshot for "${cleanPath}"` })
		}
		return typeof stored === "string" ? JSON.parse(stored) : stored
	}

	// Live request (everything in dev, non-snapshot paths in prod)
	const rawDomain = config.public?.sharefoxShopDomain || config.sharefoxShopDomain || ""
	const shopDomain = rawDomain.replace(/^https?:\/\//, "").replace(/\/$/, "")
	const rawBaseUrl = config.sharefoxApiUrl || config.public?.sharefoxApiUrl || "https://api.mysharefox.com/api-v2"
	const baseUrl = rawBaseUrl.replace(/\/$/, "")
	const targetUrl = `${baseUrl}/${cleanPath}`

	try {
		const result = await $fetch(targetUrl, {
			query,
			headers: {
				"x-sharefox-shop-domain": shopDomain,
				locale: "da"
			}
		})

		// DEV: record the response
		if (snapshot && import.meta.dev) {
			await mkdir(SNAPSHOT_DIR, { recursive: true })
			await writeFile(join(SNAPSHOT_DIR, file), JSON.stringify(result, null, 2))
		}

		return result
	} catch (error: any) {
		throw createError({
			statusCode: error?.response?.status || 500,
			statusMessage: error?.response?.statusText || "Failed to fetch from Sharefox API",
			data: error?.data
		})
	}
})
