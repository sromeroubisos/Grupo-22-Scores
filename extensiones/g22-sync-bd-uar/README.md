# G22 – Sync BD UAR (extensión de Chrome)

Carga en G22 Scores las planillas de BD UAR (formaciones y eventos) **sin depender de nadie**: corre en tu Chrome,
con tu sesión de bd.uar.com.ar ya abierta, cada N horas o cuando apretás el botón.

## Qué hace

1. Le pregunta a G22 qué partidos ya jugados tienen número de planilla pero todavía no tienen eventos ni formación
   (`GET /api/bd-uar/pendientes`).
2. Abre cada planilla en `bd.uar.com.ar/Matches/view/<nro>` con tu sesión.
3. Manda a G22 solo las incidencias y, de los planteles, **dorsal y nombre** (`POST /api/bd-uar/planillas`).
4. G22 carga la formación y los eventos. Si los eventos no suman el resultado guardado, carga solo la formación.
   Nunca crea partidos ni cambia resultados.

## Privacidad

- Tu usuario y contraseña de BD UAR **no** se guardan ni se envían: la extensión usa la sesión que ya tenés abierta.
- La columna **Doc. (DNI)** y el resto de los datos del plantel (certificado, apto médico, posiciones) **no salen del
  navegador**: el recorte se hace en `bduar.js` antes de enviar nada.
- La API key de G22 queda solo en este Chrome (`chrome.storage.local`) y se revoca desde Super Admin.

## Instalación (una vez)

1. En G22: **Super Admin › Configuración › API keys** → crear una key con el permiso
   **"Sincronizar planillas de BD UAR"**. Copiá el valor (`g22_...`), se muestra una sola vez.
2. En Chrome: `chrome://extensions` → activar **Modo de desarrollador** → **Cargar descomprimida** → elegir esta
   carpeta (`extensiones/g22-sync-bd-uar`).
3. Clic en el ícono de la extensión → pegar la API key → elegir cada cuánto sincroniza → **Guardar**.
4. Entrá a bd.uar.com.ar e iniciá sesión. Listo: sincroniza sola mientras Chrome esté abierto.

## Límites

- Necesita Chrome abierto y la sesión de BD UAR iniciada. Si la sesión venció, el ícono muestra `!` y el mensaje lo dice.
- Completa planillas de partidos que **ya están** en G22 con su número de planilla. Dar de alta torneos o partidos nuevos
  sigue siendo una carga aparte.
