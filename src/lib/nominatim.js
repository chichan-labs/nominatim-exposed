const MIN_REQUEST_INTERVAL_MS = 1100
let lastRequestTimestamp = 0

function trimTrailingSlash(value) {
  return value.replace(/\/$/, '')
}

function getCacheKey(url) {
  return `nominatim-cache:${url}`
}

function readCache(url) {
  const cached = sessionStorage.getItem(getCacheKey(url))
  return cached ? JSON.parse(cached) : null
}

function writeCache(url, data) {
  sessionStorage.setItem(getCacheKey(url), JSON.stringify(data))
}

async function waitForTurn() {
  const now = Date.now()
  const diff = now - lastRequestTimestamp

  // Evita disparar requests seguidos contra el servicio público.
  if (diff < MIN_REQUEST_INTERVAL_MS) {
    await new Promise((resolve) => {
      setTimeout(resolve, MIN_REQUEST_INTERVAL_MS - diff)
    })
  }

  lastRequestTimestamp = Date.now()
}

async function fetchJson(url, signal) {
  const cached = readCache(url)
  if (cached) return cached

  // Centraliza espera, fetch y caché para ambos flujos: search y reverse.
  await waitForTurn()

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    referrerPolicy: 'strict-origin-when-cross-origin',
    signal,
  })

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}`)
  }

  const data = await response.json()
  writeCache(url, data)
  return data
}

function appendCommonParams(searchParams, config) {
  // Reutiliza la configuración transversal para cualquier endpoint de Nominatim.
  searchParams.set('accept-language', config.acceptLanguage || 'es')

  if (config.contactEmail?.trim()) {
    searchParams.set('email', config.contactEmail.trim())
  }
}

export async function geocodeAddress(query, config, signal) {
  // Busca coincidencias textuales y limita la respuesta a un conjunto pequeño y legible.
  const searchParams = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '5',
  })

  appendCommonParams(searchParams, config)

  const url = `${trimTrailingSlash(config.baseUrl)}/search?${searchParams.toString()}`
  return fetchJson(url, signal)
}

export async function reverseGeocode(lat, lon, config, signal) {
  // Resuelve coordenadas puntuales a una dirección humanamente interpretable.
  const searchParams = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
  })

  appendCommonParams(searchParams, config)

  const url = `${trimTrailingSlash(config.baseUrl)}/reverse?${searchParams.toString()}`
  return fetchJson(url, signal)
}
