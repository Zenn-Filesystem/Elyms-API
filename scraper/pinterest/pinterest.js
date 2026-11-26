import axios from 'axios'

/**
 * Cari pin di Pinterest berdasarkan keyword.
 *
 * Manggil endpoint internal "BaseSearchResource" yang sama dipakai browser
 * Pinterest sendiri pas ngetik di kolom search (cek DevTools > Network >
 * filter "BaseSearchResource"). Bukan scrape HTML biasa, karena halaman
 * search Pinterest render hasilnya via JS jadi HTML mentahnya kosong.
 * Endpoint ini gak resmi didokumentasikan, strukturnya bisa berubah kapan aja.
 *
 * @param {string} query
 * @param {object} [opts]
 * @param {number} [opts.limit=20] - maksimal hasil, di-cap ~50 (satu request, tanpa pagination)
 * @param {string} [opts.cookie] - optional, isi kalau request mulai kena 403/block
 * @returns {Promise<Array<{id: string, title: string, image_url: string|null, pin_url: string}>>}
 */
export async function search(query, opts = {}) {
  if (!query || typeof query !== 'string' || !query.trim()) {
    throw new Error('Missing query')
  }

  const q = query.trim()
  const limit = opts.limit || 20

  const data = {
    options: {
      query: q,
      scope: 'pins',
      auto_correction_disabled: false,
      page_size: Math.min(limit, 50),
      no_fetch_context_on_resource: false
    },
    context: {}
  }

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: 'application/json, text/javascript, */*, q=0.01',
    'X-Requested-With': 'XMLHttpRequest',
    'X-Pinterest-PWS-Handler': 'www/search/[scope].js',
    Referer: `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`
  }

  if (opts.cookie) headers.Cookie = opts.cookie

  const res = await axios.get('https://www.pinterest.com/resource/BaseSearchResource/get/', {
    params: {
      source_url: `/search/pins/?q=${encodeURIComponent(q)}`,
      data: JSON.stringify(data)
    },
    headers,
    timeout: 15000
  })

  // path hasil kadang beda tergantung versi endpoint yang lagi aktif
  const body = res.data || {}
  const results =
    body?.resource_response?.data?.results ||
    body?.resource_response?.data ||
    body?.data?.results ||
    []

  if (!Array.isArray(results)) {
    throw new Error('Unrecognized Pinterest response shape')
  }

  const pins = []
  for (const item of results) {
    if (!item || !item.id) continue

    const images = item.images || {}
    const imageUrl =
      images.orig?.url ||
      images['736x']?.url ||
      images['474x']?.url ||
      Object.values(images)[0]?.url ||
      null

    const title =
      [item.title, item.grid_title, item.description].find(t => typeof t === 'string' && t.trim()) || 'Untitled'

    pins.push({
      id: String(item.id),
      title: title.trim(),
      image_url: imageUrl,
      pin_url: `https://pinterest.com/pin/${item.id}/`
    })

    if (pins.length >= limit) break
  }

  return pins
}