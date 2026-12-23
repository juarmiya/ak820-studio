<p align="center">
  <img src="assets/icon.png" alt="Logo de AK820 Studio" width="96" height="96" />
</p>

<h1 align="center">AK820 Studio</h1>

<p align="center">
  <strong>Aplicación de escritorio open-source para Windows que controla el teclado mecánico Ajazz AK820 Pro de forma inalámbrica por el dongle 2.4 GHz y por USB.</strong>
</p>

<p align="center">
  <a href="README.md">🇬🇧 Read in English</a> ·
  <a href="https://github.com/Juarmiya/ak820-studio/releases">⬇️ Descargar instalador (Releases)</a> ·
  <a href="#características-principales">✨ Características</a> ·
  <a href="#compilar-desde-código-fuente">🛠️ Compilar desde código</a>
</p>

---

> **Aviso legal:** AK820 Studio es una **herramienta open-source no oficial creada por la comunidad** bajo licencia MIT. **No está afiliada, respaldada ni patrocinada por Ajazz** ni por ningún otro fabricante de periféricos. Todas las marcas comerciales pertenecen a sus respectivos propietarios. El software se ofrece «tal cual», sin garantías.

---

## ¿Por qué AK820 Studio?

La aplicación original del Ajazz AK820 Pro obliga a conectar el teclado por cable USB cada vez que quieres cambiar la iluminación, las teclas o los perfiles. **AK820 Studio** se comunica directamente con la interfaz HID del teclado (`VID 0x0C45`, dongle 2.4 GHz `PID 0xFEFE` y USB `PID 0x800A`) para que puedas configurarlo casi todo **sin cables a través del dongle 2.4 GHz**, desde una aplicación nativa rápida y limpia para Windows.

## Características principales

- **Detección automática 2.4 GHz y USB:** Configura el teclado sin enchufar el cable, con lectura de batería en tiempo real, estado de carga, detección de reposo y notificación de Windows por batería baja (`<= 15%`).
- **RGB Studio (Editor de iluminación por capas):**
  - 19 efectos nativos hardware a 60 FPS (Onda, Respiración, Ciclo de espectro, Reactivo, Onda expansiva, Luz estelar, Rueda, etc.) con vista previa animada 1:1.
  - Pintado de colores tecla por tecla, selección rectangular, degradados y composición por capas guardada en la memoria del teclado.
  - Distribución exacta **ISO Español (ES)** de 82 teclas (`Ñ`, `´`, `Ç`, `<>`, Enter vertical ISO).
- **Perfiles y Juegos Vinculados:** Crea, duplica, renombra, importa y exporta perfiles (`.json`), y cambia automáticamente de perfil al abrir tus juegos o aplicaciones favoritas.
- **Remapeo de teclas y Macros Hardware:** Reasigna teclas tanto en la capa **Estándar** como en la **Capa Fn**, y graba o edita macros directamente en la memoria del teclado.
- **Modo Gaming y baja latencia:** Bloqueo de tecla Windows, `Alt+Tab` y `Alt+F4`, NKRO, tiempo de reposo inalámbrico y ajuste de debounce (`keyDelay` 1–5 ms), con un botón rápido de Modo Gaming (`2 ms + NKRO + Bloqueo Win`).
- **Control de pantalla TFT (128×128):**
  - Sincronización automática de fecha y hora por **2.4 GHz o USB** al conectar.
  - Subida de imágenes estáticas (`PNG`, `JPG`, `WebP`) o **GIFs animados** a la pantalla TFT del teclado (evitando automáticamente que el teclado entre en reposo durante la transferencia).
  - **Aviso importante de hardware:** Por diseño del firmware/dongle del AK820 Pro, **los GIFs e imágenes para la pantalla TFT solo se pueden transferir conectando el teclado por cable USB** (la sincronización de hora y todo el resto de funciones funcionan de forma inalámbrica por 2.4 GHz).
- **Integración con la bandeja del sistema:** Minimiza junto al reloj de Windows con consulta rápida de batería y cambio de perfil en un clic.

## Capturas de pantalla

<!-- Guarda tus capturas en docs/screenshots/ y descomenta las líneas de abajo -->
<!--
| Panel principal | RGB Studio |
| :---: | :---: |
| ![Panel](docs/screenshots/dashboard.png) | ![RGB Studio](docs/screenshots/rgb-studio.png) |

| Personalización de teclas | Pantalla TFT |
| :---: | :---: |
| ![Personalizar](docs/screenshots/customize.png) | ![Pantalla TFT](docs/screenshots/tft-screen.png) |
-->

*Capturas próximamente — guarda las imágenes en `docs/screenshots/` para mostrarlas aquí.*

## Descargar e instalar (Windows)

1. Ve a la sección de [Releases](https://github.com/Juarmiya/ak820-studio/releases).
2. Descarga el último instalador **`AK820 Studio Setup X.Y.Z.exe`**.
3. Ejecuta el instalador y abre **AK820 Studio**.

> **Nota sobre Windows SmartScreen:** Al ser un proyecto open-source independiente sin certificado de firma digital de pago, Windows puede mostrar un aviso de *"Editor desconocido"* la primera vez. Pulsa **Más información → Ejecutar de todas formas** (o compílalo tú mismo desde el código fuente).

## Compilar desde código fuente

### Requisitos
- **Windows 10 / 11 (x64)**
- **Node.js 18+** (incluye `npm`)

### Comandos

```bash
# 1. Clonar el repositorio
git clone https://github.com/Juarmiya/ak820-studio.git
cd ak820-studio

# 2. Instalar dependencias
npm install

# 3. Ejecutar en local
npm start

# 4. Generar el instalador de Windows (.exe en release/)
npm run dist
```

## Compatibilidad

- Probado en **Ajazz AK820 Pro** (distribución ISO Español, firmware `v1.16`, Dongle 2.4 GHz `0x0C45:0xFEFE` y USB `0x0C45:0x800A`).
- Otras revisiones del AK820 Pro con el mismo protocolo HID pueden funcionar, aunque la vista del teclado está diseñada para la matriz ISO ES de 82 teclas.

## Licencia

Distribuido bajo la [Licencia MIT](LICENSE).

## Apoyar el proyecto

Si **AK820 Studio** te ha resultado útil y quieres apoyar su desarrollo, puedes invitarme a un café en Ko-fi:

<p align="left">
  <a href="https://ko-fi.com/juarmiya" target="_blank">
    <img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Apóyame en Ko-fi" height="36" />
  </a>
</p>
