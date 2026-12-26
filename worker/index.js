// Runs on Cloudflare, not in the browser.
export default {
  // Only called when an address does not match a file in dist
  fetch(request, env) {
    // An old script or style that a newer version replaced
    if (new URL(request.url).pathname.startsWith('/assets/')) {
      return new Response('Not found', { status: 404 })
    }
    // Everything else is a page of the website
    return env.ASSETS.fetch(request)
  },

  // Free Supabase projects are paused after about a week with little activity.
  // This small read, a few times a day, keeps the database active.
  async scheduled(_event, env) {
    if (!env.SUPABASE_URL || !env.SUPABASE_KEY) {
      throw new Error('Supabase values are missing. The Deploy command must be: npm run deploy')
    }
    const response = await fetch(`${env.SUPABASE_URL}/rest/v1/companies?select=id&limit=1`, {
      headers: { apikey: env.SUPABASE_KEY },
    })
    if (!response.ok) throw new Error(`Supabase answered with status ${response.status}`)
    console.log('Supabase is active')
  },
}
