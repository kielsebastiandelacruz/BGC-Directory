const BATCH = 1000 // Supabase returns at most 1000 rows per request

// Loads every row, 1000 at a time. "makeQuery" must return a new, sorted query.
export async function loadAll(makeQuery) {
  const rows = []
  for (;;) {
    const { data, error } = await makeQuery().range(rows.length, rows.length + BATCH - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < BATCH) return rows
  }
}
