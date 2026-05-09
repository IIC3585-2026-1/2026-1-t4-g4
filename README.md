# Trabajo 4: PWA

Aplicacion web progresiva inspirada en SplittyPie para dividir gastos entre amigos.

Demo: https://phenomenal-strudel-431fa0.netlify.app/

## Como probar

La app usa solo HTML, CSS y JavaScript.

```bash
python3 -m http.server 8080
```

Luego abrir `http://localhost:8080`.

## Probar en celular

Lo mas simple es desplegar el repo en Netlify:

1. Subir este repo a GitHub.
2. En Netlify elegir "Add new site" > "Import an existing project".
3. Conectar GitHub y seleccionar este repo.
4. Dejar build command vacio.
5. Usar `.` como publish directory.
6. Deploy.

Netlify entrega HTTPS automaticamente, que es necesario para service workers, instalacion y notificaciones fuera de `localhost`.

En Android con Chrome:

1. Abrir la URL de Netlify.
2. Abrir el menu de Chrome.
3. Elegir "Agregar a pantalla principal" o "Instalar app".
4. Abrir la app desde el icono instalado.
5. Activar modo avion y recargar/abrir la app para demostrar offline.
6. Volver online y usar "Probar notificacion".

En iPhone la instalacion se prueba desde Safari con "Compartir" > "Agregar a pantalla de inicio". Las notificaciones web en iOS dependen de version/configuracion del sistema, por eso para la demo conviene tener Chrome en Android como camino principal.

## Caracteristicas PWA para la demo

- Offline: el `service worker` cachea la app shell y los datos se guardan en `localStorage`.
- Notificaciones: el boton "Probar notificacion" pide permiso y muestra una notificacion desde el service worker. `sw.js` tambien incluye listener `push`.
- Instalable: `manifest.webmanifest` define nombre, iconos, `display: fullscreen`, orientacion portrait y colores de splash/theme.
