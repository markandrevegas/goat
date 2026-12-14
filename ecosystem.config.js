// ecosystem.config.js
module.exports = {
	apps: [
		{
			name: "floatinggoat",
			script: "./.output/server/index.mjs",
			env: {
				NODE_ENV: "production",
				PORT: 3000,
				NUXT_PUBLIC_GOAT_WORDPRESS_URL: "https://floatinggoat.dk/wp-json/wp/v2",
				NUXT_PUBLIC_GTM_ID: "GTM-PN69ZCQJ",
				NUXT_SHAREFOX_SHOP_DOMAIN: "https://fg.floatinggoat.dk",
				NUXT_SHAREFOX_STORE_URL: "https://fg.floatinggoat.dk",
				NUXT_SHAREFOX_API_URL: "https://api.mysharefox.com/api-v2",
				NUXT_SHAREFOX_ADMIN_DOMAIN: "https://mar-k-waterside.admin.mysharefox.com"
			}
		}
	]
}