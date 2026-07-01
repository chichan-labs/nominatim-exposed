# Guía de Presentación Para Labs

Este documento te deja una forma clara de mostrar los proyectos como un desglose de uso, dando crédito a la base de cada herramienta y explicando su funcionamiento con una personalidad distinta.

## Idea central de la presentación

La colección muestra tres momentos distintos dentro de una experiencia geoespacial:

1. **Ubicar al usuario** con MapLibre y geolocalización.
2. **Calcular rutas y tiempos** con OSRM.
3. **Buscar lugares por texto** con Nominatim.

Con eso puedes contar una historia simple:

> primero sé dónde está el usuario, luego calculo cómo se mueve y después encuentro lugares por nombre o dirección.

## Cómo presentar cada proyecto

## 1. Location Manager

### Qué es

Es un demo web hecho con React + Vite que toma la idea de `LocationManager` de MapLibre React Native y la adapta al navegador.

### Crédito de referencia

- Base conceptual: documentación oficial de **MapLibre React Native LocationManager**
- Apoyo visual: documentación oficial de **MapLibre GL JS GeolocateControl**
- Implementación web real: **Geolocation API del navegador**

Fuentes sugeridas para citar:

- https://maplibre.org/maplibre-react-native/docs/modules/location-manager/
- https://maplibre.org/maplibre-gl-js/docs/API/classes/GeolocateControl/

### Qué hace

- solicita permiso de ubicación
- obtiene la ubicación actual
- inicia seguimiento continuo
- detiene seguimiento
- filtra cambios por desplazamiento mínimo
- muestra posición y recorrido en mapa

### Cómo funciona

La idea principal es que el proyecto **no usa el módulo nativo real de React Native**, porque ese módulo es para Android/iOS. En su lugar crea una versión web que imita la misma intención:

- `requestPermissions()` para pedir acceso
- `getCurrentPosition()` para una lectura puntual
- `start()` para activar seguimiento
- `stop()` para detener seguimiento
- `addListener()` para reaccionar a cada cambio
- `setMinDisplacement()` para ignorar movimientos muy pequeños

### Personalidad de la herramienta

**MapLibre aquí es el explorador en tiempo real.**

Así lo puedes decir:

> La personalidad de este demo es la de una herramienta observadora y dinámica. Está pendiente de dónde está el usuario y cómo se mueve en el mapa en tiempo real.

### Qué valor demuestra

- interacción en tiempo real
- relación entre permisos, sensores y UI
- diferencia entre una API nativa móvil y una adaptación web

### Mensaje corto para exponer

> Este proyecto demuestra cómo convertir una API pensada para móvil en una experiencia web comprensible, conservando la misma lógica mental del desarrollador.

## 2. OSRM API Showcase

### Qué es

Es un demo para mostrar cómo OSRM resuelve problemas de ruteo sobre red vial.

### Crédito de referencia

- Base: documentación oficial de **OSRM API**

Fuente sugerida para citar:

- https://project-osrm.org/docs/v5.24.0/api/

### Qué hace

- permite elegir origen y destino
- consulta `route`
- consulta `nearest`
- consulta `table`
- calcula un valor estimado local usando distancia y duración
- explica visualmente otros endpoints de OSRM

### Cómo funciona

El flujo es muy fácil de contar:

1. el usuario marca puntos en el mapa
2. el frontend arma la URL del servicio OSRM
3. OSRM devuelve geometría, distancia y tiempo
4. la app pinta la ruta y resume los datos
5. con esos datos se puede calcular una tarifa local

### Qué hace cada endpoint

`route`
: encuentra la ruta más rápida entre coordenadas.

`nearest`
: ajusta un punto a la red vial y devuelve el segmento enrutable más cercano.

`table`
: construye una matriz de tiempos o distancias entre varios puntos.

### Personalidad de la herramienta

**OSRM es el estratega logístico.**

Así lo puedes decir:

> La personalidad de OSRM es analítica y operativa. No piensa en el usuario como persona sino como movimiento sobre la red vial: tiempo, trayecto, distancia y optimización.

### Qué valor demuestra

- uso real de APIs geoespaciales
- separación entre cálculo de ruta y cálculo de negocio
- posibilidad de escalar hacia logística, transporte y despacho

### Mensaje corto para exponer

> Este proyecto muestra que OSRM no vende ni cobra: su fortaleza es transformar coordenadas en rutas, tiempos y decisiones logísticas.

## 3. nominatim-exposed

### Qué es

Es un demo funcional orientado a geocodificación y reverse geocoding con Nominatim.

### Crédito de referencia

- Base: documentación oficial de **Nominatim Search API**

Fuente sugerida para citar:

- https://nominatim.org/release-docs/latest/api/Search/

### Qué debería hacer conceptualmente

- recibir texto como dirección, lugar o referencia
- consultar Nominatim manualmente
- devolver coordenadas y resultados coincidentes
- resolver coordenadas a una dirección legible
- permitir cambiar endpoint, idioma y email de contacto
- reutilizar resultados con caché en sesión

### Cómo funciona Nominatim

Nominatim toma una descripción textual y la convierte en resultados geográficos. Soporta dos estilos de consulta:

- búsqueda libre, por ejemplo una dirección escrita naturalmente
- búsqueda estructurada, separando calle, ciudad, país, etc.

En este demo, eso se traduce en dos flujos concretos:

1. `search`
   convierte texto a una lista corta de coincidencias.
2. `reverse`
   convierte latitud y longitud en una dirección legible.

Además, el proyecto incorpora varias decisiones de uso responsable:

- no hace autocompletado al escribir
- aplica espera mínima entre peticiones
- guarda caché temporal por URL
- deja visible la atribución a OpenStreetMap
- permite usar geolocalización del navegador para rellenar coordenadas

### Personalidad de la herramienta

**Nominatim es el intérprete del lenguaje humano.**

Así lo puedes decir:

> La personalidad de Nominatim es conversacional. Mientras OSRM piensa en rutas y MapLibre en visualización, Nominatim entiende cómo escribe una persona cuando busca un lugar.

### Qué valor demuestra

- puente entre lenguaje humano y coordenadas
- entrada natural para apps de mapas
- base para geocoding, reverse geocoding y búsqueda de POI
- uso cuidadoso del API público sin depender de librerías extra

### Mensaje corto para exponer

> Este proyecto representa la capa semántica de la experiencia: convierte lo que el usuario escribe en algo que el sistema puede ubicar en el mapa, y también traduce coordenadas en una dirección entendible.

## Resumen rápido de personalidades

Si quieres una parte más memorable en la presentación, usa esta tabla mental:

- **MapLibre**: el explorador visual
- **OSRM**: el estratega de rutas
- **Nominatim**: el intérprete de direcciones

## Cómo unirlos en un solo discurso

Puedes presentarlos como pipeline:

1. **Nominatim** entiende qué lugar quiere el usuario.
2. **MapLibre** muestra ese lugar y la interacción visual.
3. **OSRM** calcula cómo llegar y cuánto tarda.

O también así:

- Nominatim entiende
- MapLibre muestra
- OSRM decide la ruta

## Guion corto de 2 minutos

> En estos labs estoy mostrando tres piezas de una solución geoespacial moderna. La primera es MapLibre, que se encarga de la parte visual y de ubicación en tiempo real. La segunda es OSRM, que toma coordenadas y calcula rutas, tiempos y distancias sobre red vial. La tercera es Nominatim, que traduce texto humano como nombres de lugares o direcciones a coordenadas utilizables.  
>  
> Lo importante no es verlas aisladas sino como un flujo: primero encuentro el lugar, luego lo muestro y finalmente calculo cómo moverme. Cada herramienta tiene una personalidad distinta: Nominatim interpreta, MapLibre visualiza y OSRM optimiza.

## Recomendación para mostrarlo con honestidad

Para que la presentación se vea sólida:

- muestra `location-manager` como demo funcional de seguimiento y mapa
- muestra `osrm-api-showcase` como demo funcional de ruteo
- muestra `nominatim-exposed` como demo funcional de geocodificación responsable

Lo más honesto es aclarar que cada uno cubre una capa distinta del flujo geoespacial y que este demo de Nominatim está enfocado en aprendizaje, pruebas y uso moderado del servicio público.
