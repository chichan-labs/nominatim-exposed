# nominatim-exposed

Demo simple para convertir:

- **Dirección o lugar → coordenadas**
- **Coordenadas → dirección**

El proyecto está hecho con **React + Vite** y usa el API público de **Nominatim** de forma prudente para pruebas y uso ocasional.

## Qué incluye

- Búsqueda manual de direcciones o lugares
- Reverse geocoding con latitud y longitud
- Selector simple de configuración en tiempo de ejecución
- Espera mínima entre peticiones para evitar ráfagas
- Caché en `sessionStorage` para no repetir consultas iguales
- Atribución visible a OpenStreetMap
- Sin autocompletado del lado cliente

## Por qué está hecho así

La política oficial del servicio público de Nominatim pone límites importantes:

- Máximo **1 request por segundo**
- Debe existir **User-Agent o Referer** válido identificando la app
- Debe haber **atribución visible** a OpenStreetMap
- El **autocompletado del lado cliente no está permitido**
- Para apps, conviene poder cambiar fácilmente el endpoint y usar caché

Por eso este demo:

- **no** hace búsquedas al escribir
- solo consulta al pulsar el botón
- guarda resultados de la sesión
- te deja cambiar la URL base sin tocar código

## Cómo correrlo

```bash
npm install
npm run dev
```

Luego abre la URL local que te entregue Vite.

## Variables opcionales

Copia `.env.example` a `.env` si quieres dejar valores por defecto:

```bash
cp .env.example .env
```

Variables disponibles:

```env
VITE_DEFAULT_NOMINATIM_URL=https://nominatim.openstreetmap.org
VITE_DEFAULT_ACCEPT_LANGUAGE=es
VITE_DEFAULT_CONTACT_EMAIL=
```

## Estructura

```text
nominatim-exposed/
├─ src/
│  ├─ hooks/
│  │  └─ useLocalStorageState.js
│  ├─ lib/
│  │  └─ nominatim.js
│  ├─ App.jsx
│  ├─ main.jsx
│  └─ styles.css
├─ .env.example
├─ index.html
├─ package.json
├─ vite.config.js
└─ README.md
```

## Recomendación seria para producción

Este demo sirve para aprender, validar flujo y uso ocasional. Si vas a tener tráfico real o clientes:

1. pon un **backend/proxy**
2. agrega **caché del lado servidor**
3. controla límites por IP/usuario
4. evalúa **tu propia instancia de Nominatim** o un proveedor tercero

## Licencia y atribución

Datos de geocodificación: **© OpenStreetMap contributors**

Revisa siempre la política vigente antes de usar el servicio público en un producto real.
