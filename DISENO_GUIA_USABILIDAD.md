# Guía de diseño, usabilidad y desglose técnico

Este documento explica **qué tiene realmente este proyecto**, **por qué está
armado así** y **cómo replicar el patrón** en otro demo sin depender de
librerías extra más allá de React.

La idea es que cuando luego te toque repasar o presentar el proyecto, no solo
veas "pantallas y botones", sino que entiendas:

1. qué resuelve cada parte
2. cómo se conecta con Nominatim
3. qué está hecho manualmente
4. qué decisiones de usabilidad se tomaron

---

## 1. Qué hace este proyecto

El demo resuelve dos flujos principales:

1. **Dirección o lugar → coordenadas**
2. **Coordenadas → dirección**

Además incorpora soporte práctico para pruebas reales:

- configuración editable del endpoint de Nominatim
- idioma configurable
- email de contacto opcional
- caché en sesión
- espera mínima entre peticiones
- cancelación de requests anteriores
- persistencia de configuración en `localStorage`
- uso opcional de geolocalización del navegador
- atribución visible a OpenStreetMap

---

## 2. Estructura real del proyecto

```text
src/
├─ App.jsx
├─ main.jsx
├─ styles.css
├─ hooks/
│  └─ useLocalStorageState.js
└─ lib/
   └─ nominatim.js
```

### Rol de cada archivo

`src/main.jsx`
: punto de entrada. Monta React y carga estilos globales.

`src/App.jsx`
: contiene la interfaz completa, el estado principal y los eventos de usuario.

`src/styles.css`
: define toda la capa visual del demo.

`src/hooks/useLocalStorageState.js`
: hook manual para guardar configuración en `localStorage`.

`src/lib/nominatim.js`
: encapsula la comunicación con Nominatim, la espera mínima entre peticiones y
  la caché de sesión.

---

## 3. Cómo se traduce la guía de usabilidad al proyecto actual

La guía anterior hablaba de un patrón genérico con sidebar y stepper. Este
proyecto no usa esa misma composición visual, pero sí aplica **los mismos
principios de usabilidad**:

### Principio 1. El usuario debe ver el contexto antes de actuar

Eso se resuelve con el bloque `hero`:

- deja claro qué hace el demo
- advierte que no es para abuso del API público
- muestra la configuración activa

Ejemplo real en `src/App.jsx`:

```jsx
<section className="hero card">
  <div>
    <p className="eyebrow">React + Vite + Nominatim</p>
    <h1>Geocodificación y reverse geocoding sin hacer un desastre</h1>
    <p className="lead">...</p>
  </div>

  <div className="policy-box">
    <strong>Configuración activa</strong>
    <span>{configSummary}</span>
  </div>
</section>
```

### Principio 2. La configuración importante debe estar visible y editable

En vez de esconder la URL del servicio dentro del código, el demo la expone en
una card propia.

Ventajas:

- permite cambiar del endpoint público a uno propio
- facilita pruebas sin recompilar
- deja visible el idioma y el email de contacto

### Principio 3. Cada flujo principal vive en su propio bloque

Se usan dos cards paralelas:

- una para búsqueda por texto
- otra para reverse geocoding

Eso evita mezclar formularios y hace más claro qué entrada produce qué salida.

### Principio 4. El sistema debe comunicar estado y errores

El proyecto muestra:

- loading de búsqueda
- loading de reverse geocoding
- loading de geolocalización
- errores separados por flujo
- estado vacío cuando aún no hay resultado

### Principio 5. Las restricciones del proveedor deben formar parte del diseño

No se deja al usuario hacer cualquier cosa. La UI ya nace adaptada a la
política de Nominatim:

- no hay autocompletado al escribir
- las búsquedas son manuales
- existe una espera mínima entre requests
- la atribución queda visible

---

## 4. Anatomía de `App.jsx`

`App.jsx` es el centro del proyecto. Ahí vive casi toda la orquestación.

## 4.1 Estado principal

```jsx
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
```

### Qué representa cada grupo

`config`
: valores persistentes del endpoint y parámetros comunes.

`searchText`, `latitude`, `longitude`
: entradas controladas del formulario.

`searchResults`, `reverseResult`
: respuesta ya procesada para pintar en pantalla.

`searchLoading`, `reverseLoading`, `locationLoading`
: indicadores visuales para evitar clics repetidos y comunicar progreso.

`searchError`, `reverseError`
: errores separados para no confundir ambos flujos.

---

## 4.2 AbortController para no mezclar resultados viejos

El proyecto cancela la petición anterior si el usuario lanza otra nueva.

```jsx
searchControllerRef.current?.abort()
const controller = new AbortController()
searchControllerRef.current = controller
```

Esto evita problemas como:

- que una búsqueda vieja llegue después de una nueva
- que la UI muestre resultados fuera de orden
- dejar múltiples requests activas sin necesidad

Es una solución manual, nativa del navegador, sin librerías de fetching.

---

## 4.3 Flujo 1: dirección a coordenadas

La función principal es `handleSearch`.

### Qué hace

1. evita el submit normal del navegador
2. limpia errores anteriores
3. activa loading
4. cancela una búsqueda previa si existe
5. llama `geocodeAddress(...)`
6. guarda los resultados
7. si no hay coincidencias, informa al usuario

Ejemplo simplificado:

```jsx
async function handleSearch(event) {
  event.preventDefault()
  setSearchError('')
  setSearchLoading(true)

  try {
    const results = await geocodeAddress(searchText.trim(), config, controller.signal)
    setSearchResults(results)
  } catch (error) {
    if (error.name !== 'AbortError') {
      setSearchError(`Falló la búsqueda: ${error.message}`)
    }
  } finally {
    setSearchLoading(false)
  }
}
```

### Resultado de usabilidad

Cada coincidencia se pinta como botón seleccionable:

```jsx
<button type="button" className="result-card" onClick={() => useSelectedResult(result)}>
```

Eso permite un segundo flujo encadenado:

- buscar lugar
- elegir coincidencia
- rellenar latitud/longitud automáticamente
- después ejecutar reverse geocoding si se desea validar el punto

---

## 4.4 Flujo 2: coordenadas a dirección

La función `handleReverse` usa `reverseGeocode(latitude, longitude, config, signal)`.

### Qué hace

1. toma latitud y longitud del formulario
2. llama al endpoint `/reverse`
3. guarda un único resultado enriquecido
4. muestra `display_name` y el detalle del objeto `address`

Ejemplo de uso real:

```jsx
const result = await reverseGeocode(latitude.trim(), longitude.trim(), config, controller.signal)
setReverseResult(result)
```

---

## 4.5 Geolocalización nativa sin librerías

La función `fillWithCurrentLocation()` usa `navigator.geolocation`.

```jsx
navigator.geolocation.getCurrentPosition(
  (position) => {
    setLatitude(String(position.coords.latitude))
    setLongitude(String(position.coords.longitude))
  },
  (error) => {
    setReverseError(`No se pudo obtener la ubicación actual: ${error.message}`)
  },
  {
    enableHighAccuracy: true,
    timeout: 10000,
  },
)
```

### Qué se está haciendo manualmente aquí

- pedir ubicación actual
- capturar error del navegador
- rellenar inputs controlados
- evitar dependencia de wrappers externos

Esto es útil para estudiar porque muestra la API nativa "tal cual".

---

## 5. Lógica de Nominatim en `src/lib/nominatim.js`

Este archivo es importante porque concentra la parte más didáctica del demo:
cómo usar Nominatim de forma prudente sin meter una librería intermedia.

## 5.1 Espera mínima entre peticiones

```js
const MIN_REQUEST_INTERVAL_MS = 1100
let lastRequestTimestamp = 0
```

Luego:

```js
async function waitForTurn() {
  const now = Date.now()
  const diff = now - lastRequestTimestamp

  if (diff < MIN_REQUEST_INTERVAL_MS) {
    await new Promise((resolve) => {
      setTimeout(resolve, MIN_REQUEST_INTERVAL_MS - diff)
    })
  }

  lastRequestTimestamp = Date.now()
}
```

### Qué resuelve

- evita ráfagas de requests seguidas
- hace visible una política de uso responsable
- prepara el código para migrar luego a backend o proxy

No es un rate limiter perfecto para producción, pero sí una muy buena medida
didáctica y preventiva para un demo cliente.

## 5.2 Caché en `sessionStorage`

```js
function readCache(url) {
  const cached = sessionStorage.getItem(getCacheKey(url))
  return cached ? JSON.parse(cached) : null
}

function writeCache(url, data) {
  sessionStorage.setItem(getCacheKey(url), JSON.stringify(data))
}
```

### Qué gana el proyecto con esto

- no repite la misma consulta durante la sesión
- hace la UI más rápida si el usuario prueba varias veces
- reduce consumo innecesario del servicio público

## 5.3 Construcción manual de URLs

La búsqueda por texto usa:

```js
const searchParams = new URLSearchParams({
  q: query,
  format: 'jsonv2',
  addressdetails: '1',
  limit: '5',
})
```

Y reverse geocoding usa:

```js
const searchParams = new URLSearchParams({
  lat: String(lat),
  lon: String(lon),
  format: 'jsonv2',
  addressdetails: '1',
  zoom: '18',
})
```

### Por qué esto es mejor para aprender

Porque deja muy visible:

- qué endpoint se usa
- qué parámetros recibe
- qué partes dependen de configuración

No hay magia oculta.

## 5.4 Parámetros comunes compartidos

```js
function appendCommonParams(searchParams, config) {
  searchParams.set('accept-language', config.acceptLanguage || 'es')

  if (config.contactEmail?.trim()) {
    searchParams.set('email', config.contactEmail.trim())
  }
}
```

Este patrón es bueno porque evita repetir lógica y deja claro qué parte del
request depende de la configuración global.

---

## 6. Persistencia manual en `useLocalStorageState`

El hook:

```js
export function useLocalStorageState(key, initialValue) {
  const [value, setValue] = useState(() => {
    const storedValue = window.localStorage.getItem(key)
    return storedValue !== null ? JSON.parse(storedValue) : initialValue
  })

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue]
}
```

### Qué enseña este hook

- inicialización perezosa con `useState`
- lectura desde `localStorage`
- escritura reactiva con `useEffect`
- persistencia sin Zustand, Redux ni otras librerías

### Dónde se usa

Se usa para guardar:

- `baseUrl`
- `acceptLanguage`
- `contactEmail`

Así el usuario puede cerrar y abrir el demo sin perder su configuración.

---

## 7. Diseño visual en `src/styles.css`

La UI actual no usa sidebar fija; usa un layout centrado de cards. Aun así
mantiene una estructura clara y reusable.

## 7.1 Capa base

```css
:root {
  font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #e5eef7;
  background: #0b1220;
}
```

### Qué comunica

- estética técnica y sobria
- buen contraste para paneles de datos
- identidad de demo/laboratorio

## 7.2 Contenedor principal

```css
.page {
  width: min(1120px, calc(100% - 32px));
  margin: 0 auto;
  padding: 32px 0 48px;
}
```

Este patrón es fácil de reutilizar porque:

- limita el ancho de lectura
- deja aire lateral
- evita que las cards se peguen a los bordes

## 7.3 Dos columnas para los flujos

```css
.grid-two-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
```

En móvil se degrada a una columna:

```css
@media (max-width: 860px) {
  .grid-two-columns,
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
```

### Lección de usabilidad

En escritorio comparas ambos flujos lado a lado.
En móvil priorizas lectura vertical y formularios cómodos.

## 7.4 Cards reutilizables

`.card`
: define fondo, borde, radio y sombra. Es la unidad visual base del proyecto.

`.policy-box`
: resalta configuración activa.

`.result-card`, `.reverse-card`, `.empty-box`
: representan estados de resultado con el mismo lenguaje visual.

---

## 8. Ejemplos de uso desde la interfaz

## 8.1 Buscar coordenadas desde una dirección

Ejemplo:

1. escribir `Barranquilla, Atlántico, Colombia`
2. pulsar `Buscar coordenadas`
3. revisar las coincidencias devueltas
4. pulsar una coincidencia para copiar sus coordenadas a los inputs de reverse

### Qué aprende alguien revisando esto

- cómo convertir texto humano en coordenadas
- que una búsqueda puede devolver varias coincidencias
- que conviene dejar al usuario escoger el resultado exacto

## 8.2 Obtener dirección desde coordenadas

Ejemplo:

1. usar `10.968540` y `-74.781320`
2. pulsar `Buscar dirección`
3. revisar `display_name` y desglose de `address`

### Qué aprende alguien revisando esto

- cómo convertir coordenadas en dirección legible
- que la respuesta puede venir con distintos niveles de detalle

## 8.3 Usar ubicación actual

Ejemplo:

1. pulsar `Usar mi ubicación`
2. aceptar permiso del navegador
3. observar cómo se llenan latitud y longitud
4. pulsar `Buscar dirección`

### Qué demuestra

- integración entre API nativa del navegador y Nominatim
- separación correcta entre "obtener coordenadas" y "resolver dirección"

---

## 9. Ejemplos de uso desde código

## 9.1 Geocodificación manual

```js
import { geocodeAddress } from './lib/nominatim'

const results = await geocodeAddress(
  'Barranquilla, Colombia',
  {
    baseUrl: 'https://nominatim.openstreetmap.org',
    acceptLanguage: 'es',
    contactEmail: '',
  },
  controller.signal,
)
```

## 9.2 Reverse geocoding manual

```js
import { reverseGeocode } from './lib/nominatim'

const result = await reverseGeocode(
  '10.968540',
  '-74.781320',
  {
    baseUrl: 'https://nominatim.openstreetmap.org',
    acceptLanguage: 'es',
    contactEmail: '',
  },
  controller.signal,
)
```

## 9.3 Persistencia manual de configuración

```js
const [config, setConfig] = useLocalStorageState('nominatim-exposed-config', {
  baseUrl: 'https://nominatim.openstreetmap.org',
  acceptLanguage: 'es',
  contactEmail: '',
})
```

---

## 10. Qué está hecho sin librerías adicionales

Además de React, las partes importantes están hechas a mano:

- persistencia con `localStorage`
- caché de respuestas con `sessionStorage`
- abortado de requests con `AbortController`
- temporización entre peticiones con `setTimeout`
- geolocalización con `navigator.geolocation`
- serialización de query strings con `URLSearchParams`
- manejo de red con `fetch`

Eso vuelve el proyecto muy útil para estudiar fundamentos.

---

## 11. Qué revisar cuando vuelvas a estudiar este proyecto

Si luego quieres repasarlo rápido, concéntrate en estas preguntas:

1. ¿Dónde vive el estado de la UI y qué estado es persistente?
2. ¿Cómo se construyen las URLs de Nominatim?
3. ¿Cómo se evita abusar del API público?
4. ¿Cómo se cancelan requests viejos?
5. ¿Cómo se conecta una selección de resultado con el flujo de reverse geocoding?
6. ¿Qué responsabilidades son de la UI y cuáles del módulo `lib/nominatim.js`?

---

## 12. Checklist para replicar el patrón en otro proyecto

- [ ] Crear un módulo aislado para geocoding y reverse geocoding
- [ ] Mantener configuración editable por el usuario
- [ ] Persistir configuración importante en `localStorage`
- [ ] Aplicar espera mínima entre peticiones
- [ ] Guardar caché temporal por URL
- [ ] Cancelar requests anteriores con `AbortController`
- [ ] No usar autocompletado si dependes del API público de Nominatim
- [ ] Mostrar atribución visible a OpenStreetMap
- [ ] Separar visualmente los dos flujos principales
- [ ] Dar feedback claro de loading, error y estado vacío

---

## 13. Resumen corto para exposición

Puedes describir este proyecto así:

> Es un demo en React + Vite que enseña a usar Nominatim de forma prudente.
> Permite convertir texto en coordenadas y coordenadas en dirección, usando
> solo APIs nativas del navegador para caché, persistencia, fetch,
> geolocalización y control de peticiones.

Y si quieres resumir la intención técnica:

> No intenta esconder la complejidad con librerías; al contrario, deja visible
> cómo se arma el flujo completo para que sea fácil estudiarlo, explicarlo y
> migrarlo después a una solución más robusta.
