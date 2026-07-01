import { useMemo, useRef, useState } from 'react'
import { geocodeAddress, reverseGeocode } from './lib/nominatim'
import { useLocalStorageState } from './hooks/useLocalStorageState'

// Configuración por defecto lista para entorno local o para ser reemplazada vía .env.
const DEFAULT_CONFIG = {
  baseUrl:
    import.meta.env.VITE_DEFAULT_NOMINATIM_URL || 'https://nominatim.openstreetmap.org',
  acceptLanguage: import.meta.env.VITE_DEFAULT_ACCEPT_LANGUAGE || 'es',
  contactEmail: import.meta.env.VITE_DEFAULT_CONTACT_EMAIL || '',
}

const EDUCATIONAL_STEPS = [
  {
    id: 'configure',
    title: 'Configura la fuente de datos',
    detail:
      'Define la URL base, el idioma y el email de contacto para que la integración quede lista para pruebas o para migrar a proxy propio.',
  },
  {
    id: 'search',
    title: 'Busca un lugar por texto',
    detail:
      'Escribe una dirección, barrio, ciudad o referencia y ejecuta la consulta manualmente. No hay autocompletado para respetar el uso prudente del API público.',
  },
  {
    id: 'select',
    title: 'Selecciona una coincidencia',
    detail:
      'Cada resultado devuelve nombre, coordenadas y detalle de dirección. Al elegir uno, el demo rellena latitud y longitud para encadenar el siguiente flujo.',
  },
  {
    id: 'reverse',
    title: 'Valida coordenadas o usa tu ubicación',
    detail:
      'Puedes resolver latitud y longitud a una dirección legible o rellenar los campos con geolocalización nativa del navegador.',
  },
]

const STACK_ITEMS = [
  {
    title: 'Nominatim',
    description: 'Convierte texto en coordenadas y coordenadas en dirección usando endpoints `/search` y `/reverse`.',
  },
  {
    title: 'Fetch + AbortController',
    description: 'Hace consultas nativas y cancela requests anteriores para evitar mezclar respuestas viejas con nuevas.',
  },
  {
    title: 'localStorage + sessionStorage',
    description: 'Persiste configuración del usuario y reutiliza resultados en la sesión para no repetir consultas iguales.',
  },
  {
    title: 'Geolocation API',
    description: 'Obtiene coordenadas actuales del navegador para alimentar el flujo de reverse geocoding sin librerías extra.',
  },
]

const INTEGRATION_EXAMPLE = `import { geocodeAddress, reverseGeocode } from './lib/nominatim'

const config = {
  baseUrl: 'https://nominatim.openstreetmap.org',
  acceptLanguage: 'es',
  contactEmail: 'equipo@demo.com',
}

const controller = new AbortController()

const places = await geocodeAddress(
  'Barranquilla, Colombia',
  config,
  controller.signal,
)

const address = await reverseGeocode(
  '10.968540',
  '-74.781320',
  config,
  controller.signal,
)`

// Presenta coordenadas con el mismo formato visual en toda la interfaz.
function formatLatLon(lat, lon) {
  return `${Number(lat).toFixed(6)}, ${Number(lon).toFixed(6)}`
}

// Convierte el objeto address de Nominatim en una línea breve y legible.
function buildAddress(address = {}) {
  return Object.entries(address)
    .map(([key, value]) => `${key}: ${value}`)
    .join(' • ')
}

// Deriva el progreso educativo desde el estado real de la app.
function buildWorkflowState({
  config,
  searchText,
  searchResults,
  reverseResult,
  latitude,
  longitude,
}) {
  return {
    configure:
      Boolean(config.baseUrl.trim()) &&
      Boolean((config.acceptLanguage || 'es').trim()),
    search: Boolean(searchText.trim()),
    select: searchResults.length > 0,
    reverse: Boolean(reverseResult) || (Boolean(latitude.trim()) && Boolean(longitude.trim())),
  }
}

export default function App() {
  // La configuración persiste para que el usuario no tenga que reescribirla en cada visita.
  const [config, setConfig] = useLocalStorageState('nominatim-exposed-config', DEFAULT_CONFIG)
  const [searchText, setSearchText] = useState('Barranquilla, Atlántico, Colombia')
  const [latitude, setLatitude] = useState('10.968540')
  const [longitude, setLongitude] = useState('-74.781320')
  const [searchResults, setSearchResults] = useState([])
  const [reverseResult, setReverseResult] = useState(null)
  const [searchLoading, setSearchLoading] = useState(false)
  const [reverseLoading, setReverseLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [reverseError, setReverseError] = useState('')
  const [locationLoading, setLocationLoading] = useState(false)

  const searchControllerRef = useRef(null)
  const reverseControllerRef = useRef(null)

  // Resume la configuración activa en una sola línea visible para el usuario.
  const configSummary = useMemo(() => {
    return `${config.baseUrl} · idioma: ${config.acceptLanguage || 'es'}${
      config.contactEmail ? ' · email configurado' : ' · sin email de contacto'
    }`
  }, [config])

  const workflowState = useMemo(
    () =>
      buildWorkflowState({
        config,
        searchText,
        searchResults,
        reverseResult,
        latitude,
        longitude,
      }),
    [config, searchText, searchResults, reverseResult, latitude, longitude],
  )

  const completedStepCount = EDUCATIONAL_STEPS.filter((step) => workflowState[step.id]).length

  async function handleSearch(event) {
    event.preventDefault()
    setSearchError('')
    setSearchLoading(true)

    // Si el usuario vuelve a buscar antes de terminar, cancelamos la petición anterior.
    searchControllerRef.current?.abort()
    const controller = new AbortController()
    searchControllerRef.current = controller

    try {
      const results = await geocodeAddress(searchText.trim(), config, controller.signal)
      setSearchResults(results)

      if (results.length === 0) {
        setSearchError('No hubo coincidencias para esa dirección o lugar.')
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setSearchError(`Falló la búsqueda: ${error.message}`)
      }
    } finally {
      setSearchLoading(false)
    }
  }

  async function handleReverse(event) {
    event.preventDefault()
    setReverseError('')
    setReverseLoading(true)

    // El flujo inverso también se protege de respuestas fuera de orden.
    reverseControllerRef.current?.abort()
    const controller = new AbortController()
    reverseControllerRef.current = controller

    try {
      const result = await reverseGeocode(latitude.trim(), longitude.trim(), config, controller.signal)
      setReverseResult(result)
    } catch (error) {
      if (error.name !== 'AbortError') {
        setReverseError(`Falló la decodificación inversa: ${error.message}`)
      }
    } finally {
      setReverseLoading(false)
    }
  }

  function useSelectedResult(result) {
    // Encadena el flujo search -> reverse copiando la coincidencia elegida.
    setLatitude(result.lat)
    setLongitude(result.lon)
    setReverseResult(null)
  }

  function handleConfigChange(field, value) {
    setConfig((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function handleResetConfig() {
    setConfig(DEFAULT_CONFIG)
  }

  function fillWithCurrentLocation() {
    if (!navigator.geolocation) {
      setReverseError('Tu navegador no soporta geolocalización.')
      return
    }

    // Usa la API nativa del navegador para rellenar coordenadas sin dependencias extra.
    setLocationLoading(true)
    setReverseError('')

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(String(position.coords.latitude))
        setLongitude(String(position.coords.longitude))
        setLocationLoading(false)
      },
      (error) => {
        setReverseError(`No se pudo obtener la ubicación actual: ${error.message}`)
        setLocationLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      },
    )
  }

  return (
    <main className="page">
      <section className="hero card">
        <div className="hero-copy">
          <p className="eyebrow">React + Vite + Nominatim</p>
          <h1>Una herramienta que enseña geocodificación mientras la usas</h1>
          <p className="lead">
            Esta interfaz no solo consulta Nominatim: también explica qué usa, por qué evita
            autocompletado, cómo encadenar búsquedas y cómo integrar la misma lógica en otro
            proyecto sin depender de librerías extra.
          </p>
        </div>

        <div className="hero-side">
          <div className="policy-box">
            <strong>Configuración activa</strong>
            <span>{configSummary}</span>
          </div>

          <div className="progress-box">
            <span className="progress-label">Ruta de aprendizaje</span>
            <strong>
              {completedStepCount}/{EDUCATIONAL_STEPS.length} pasos entendidos o listos
            </strong>
            <p>
              La pantalla está organizada para que primero entiendas el flujo y luego ejecutes la
              integración real.
            </p>
          </div>
        </div>
      </section>

      <section className="overview-grid">
        <article className="card info-card">
          <div className="section-header compact">
            <div>
              <h2>Qué usa esta herramienta</h2>
              <p>Estas son las piezas reales que hacen funcionar el demo y que puedes reutilizar.</p>
            </div>
          </div>

          <div className="info-list">
            {STACK_ITEMS.map((item) => (
              <div key={item.title} className="info-item">
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="card info-card">
          <div className="section-header compact">
            <div>
              <h2>Cómo usarlo de forma educativa</h2>
              <p>El orden importa: la UX te guía desde la configuración hasta la validación.</p>
            </div>
          </div>

          <div className="stepper-list">
            {EDUCATIONAL_STEPS.map((step, index) => {
              const isDone = workflowState[step.id]

              return (
                <article
                  key={step.id}
                  className={`stepper-item ${isDone ? 'done' : 'pending'}`}
                >
                  <div className="stepper-marker">
                    <span>{isDone ? '✓' : index + 1}</span>
                  </div>
                  <div className="stepper-body">
                    <h3>{step.title}</h3>
                    <p>{step.detail}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </article>
      </section>

      <section className="card settings-card">
        <div className="section-header">
          <div>
            <h2>Paso 1. Configuración reusable</h2>
            <p>
              Cambia el endpoint sin tocar código. Esto deja lista la integración para moverse del
              servicio público a un proxy o una instancia propia.
            </p>
          </div>
          <button type="button" className="ghost-button" onClick={handleResetConfig}>
            Restaurar
          </button>
        </div>

        <div className="settings-grid">
          <label>
            Base URL
            <input
              value={config.baseUrl}
              onChange={(event) => handleConfigChange('baseUrl', event.target.value)}
              placeholder="https://nominatim.openstreetmap.org"
            />
          </label>

          <label>
            Idioma
            <input
              value={config.acceptLanguage}
              onChange={(event) => handleConfigChange('acceptLanguage', event.target.value)}
              placeholder="es"
            />
          </label>

          <label className="full-width">
            Email de contacto (opcional)
            <input
              value={config.contactEmail}
              onChange={(event) => handleConfigChange('contactEmail', event.target.value)}
              placeholder="tu-correo@dominio.com"
            />
          </label>
        </div>

        <div className="mini-note">
          <strong>Qué habilita esta capa:</strong>
          <span>
            puedes reapuntar el mismo frontend a otro backend o instancia sin reescribir la lógica
            de búsqueda.
          </span>
        </div>
      </section>

      <section className="grid-two-columns">
        <article className="card">
          <div className="section-header compact">
            <div>
              <h2>Paso 2. Dirección → Coordenadas</h2>
              <p>
                Escribe una dirección o un lugar y ejecuta la búsqueda manualmente. Así se respeta
                el límite del API público y se vuelve más comprensible el flujo.
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="stack">
            <label>
              Dirección o lugar
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Ej: Calle 84 #52-35, Barranquilla"
                required
              />
            </label>

            <div className="button-row">
              <button type="submit" disabled={searchLoading || !searchText.trim()}>
                {searchLoading ? 'Buscando...' : 'Buscar coordenadas'}
              </button>
            </div>
          </form>

          <div className="mini-note">
            <strong>Qué devuelve:</strong>
            <span>una lista de coincidencias con nombre visible, lat/lon y detalle de dirección.</span>
          </div>

          {searchError ? <p className="error-text">{searchError}</p> : null}

          <div className="results-list">
            {searchResults.length > 0 ? (
              searchResults.map((result) => (
                <button
                  key={`${result.place_id}-${result.lat}-${result.lon}`}
                  type="button"
                  className="result-card"
                  onClick={() => useSelectedResult(result)}
                >
                  <strong>{result.display_name}</strong>
                  <span>Lat/Lon: {formatLatLon(result.lat, result.lon)}</span>
                  <small>{buildAddress(result.address)}</small>
                </button>
              ))
            ) : (
              <div className="empty-box">
                <span>Cuando ejecutes una búsqueda, aquí aparecerán las coincidencias seleccionables.</span>
              </div>
            )}
          </div>
        </article>

        <article className="card">
          <div className="section-header compact">
            <div>
              <h2>Paso 3. Coordenadas → Dirección</h2>
              <p>
                Usa latitud y longitud manuales, un resultado seleccionado o tu ubicación actual
                para validar el punto y traducirlo a una dirección legible.
              </p>
            </div>
          </div>

          <form onSubmit={handleReverse} className="stack">
            <label>
              Latitud
              <input
                value={latitude}
                onChange={(event) => setLatitude(event.target.value)}
                placeholder="10.968540"
                required
              />
            </label>

            <label>
              Longitud
              <input
                value={longitude}
                onChange={(event) => setLongitude(event.target.value)}
                placeholder="-74.781320"
                required
              />
            </label>

            <div className="button-row wrap">
              <button
                type="submit"
                disabled={reverseLoading || !latitude.trim() || !longitude.trim()}
              >
                {reverseLoading ? 'Resolviendo...' : 'Buscar dirección'}
              </button>

              <button
                type="button"
                className="ghost-button"
                onClick={fillWithCurrentLocation}
                disabled={locationLoading}
              >
                {locationLoading ? 'Tomando ubicación...' : 'Usar mi ubicación'}
              </button>
            </div>
          </form>

          <div className="mini-note">
            <strong>Qué valida:</strong>
            <span>que las coordenadas correspondan a un lugar interpretable por el usuario final.</span>
          </div>

          {reverseError ? <p className="error-text">{reverseError}</p> : null}

          {reverseResult ? (
            <div className="reverse-card">
              <strong>{reverseResult.display_name}</strong>
              <span>Coordenadas devueltas: {formatLatLon(reverseResult.lat, reverseResult.lon)}</span>
              <small>{buildAddress(reverseResult.address)}</small>
            </div>
          ) : (
            <div className="empty-box">
              <span>Aún no has consultado una coordenada. Puedes usar una del paso anterior o tu ubicación.</span>
            </div>
          )}
        </article>
      </section>

      <section className="overview-grid">
        <article className="card info-card">
          <div className="section-header compact">
            <div>
              <h2>Integración a un proyecto de ejemplo</h2>
              <p>Este es el mínimo reusable para llevar la misma lógica a otra app.</p>
            </div>
          </div>

          <pre className="code-block">
            <code>{INTEGRATION_EXAMPLE}</code>
          </pre>

          <div className="mini-note">
            <strong>Idea de arquitectura:</strong>
            <span>
              deja `lib/nominatim.js` como módulo aislado y conecta la UI con formularios controlados
              y estados de loading/error.
            </span>
          </div>
        </article>

        <article className="card info-card">
          <div className="section-header compact">
            <div>
              <h2>Reglas de uso e integración responsable</h2>
              <p>La herramienta también educa sobre los límites del servicio que está consumiendo.</p>
            </div>
          </div>

          <ul className="rules-list">
            <li>No hay autocompletado porque el API público no está pensado para ráfagas desde cliente.</li>
            <li>Se usa espera mínima entre peticiones para no disparar requests seguidos.</li>
            <li>La caché en sesión evita repetir la misma consulta varias veces.</li>
            <li>La atribución a OpenStreetMap permanece visible dentro del flujo.</li>
            <li>Si esto pasa a producción, conviene mover las consultas a un proxy o backend propio.</li>
          </ul>
        </article>
      </section>

      <footer className="footer">
        <span>
          Datos © OpenStreetMap contributors · Este demo enseña geocodificación, reverse geocoding
          e integración prudente con Nominatim.
        </span>
      </footer>
    </main>
  )
}
