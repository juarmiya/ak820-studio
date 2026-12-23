<p align="center">
  <img src="assets/icon.png" alt="AK820 Studio Logo" width="96" height="96" />
</p>

<h1 align="center">AK820 Studio</h1>

<p align="center">
  <strong>Open-source Windows desktop controller for the Ajazz AK820 Pro mechanical keyboard — working wirelessly over the 2.4 GHz dongle and over USB.</strong>
</p>

<p align="center">
  <a href="README.es.md">🇪🇸 Leer en Español</a> ·
  <a href="https://github.com/Juarmiya/ak820-studio/releases">⬇️ Download Installer (Releases)</a> ·
  <a href="#features">✨ Features</a> ·
  <a href="#build-from-source">🛠️ Build from Source</a>
</p>

---

> **Disclaimer:** AK820 Studio is an **unofficial, community-created open-source project** licensed under the MIT License. It is **not affiliated with, endorsed by, or sponsored by Ajazz** or any other peripheral manufacturer. All product names and trademarks belong to their respective owners. Use at your own risk.

---

## Why AK820 Studio?

The official software for the Ajazz AK820 Pro requires plugging the keyboard in via USB cable to configure lighting, keys, or profiles. **AK820 Studio** communicates directly with the keyboard's HID interface (`VID 0x0C45`, 2.4 GHz dongle `PID 0xFEFE` and USB `PID 0x800A`), letting you customize almost everything **wirelessly over the 2.4 GHz dongle** in a fast, clean native Windows app.

## Features

- **Wireless 2.4 GHz & USB Auto-Detection:** Configure your keyboard without plugging in the cable, with real-time battery level, charging status, sleep detection, and low-battery Windows notifications (`<= 15%`).
- **RGB Studio (Layered Lighting Editor):**
  - 19 native 60 FPS hardware lighting effects (Wave, Breathing, Spectrum, Reactive, Ripple, Starlight, Wheel, etc.) with real-time 1:1 animated preview.
  - Per-key custom color painting, marquee selection, gradients, and multi-layer composition saved directly to keyboard memory.
  - Exact **ISO Spanish (ES)** 82-key layout (`Ñ`, `´`, `Ç`, `<>`, vertical ISO Enter).
- **Profiles & Linked Games:** Create, duplicate, rename, import, and export profiles (`.json`), and automatically switch profiles when specific games or apps launch.
- **Key Remapping & Hardware Macros:** Remap keys on both the **Standard** layer and the **Fn** layer, and record/edit hardware macros stored on the keyboard.
- **Gaming Mode & Low-Latency Tuning:** Toggle Win Key lock, `Alt+Tab` / `Alt+F4` lock, NKRO, wireless sleep timeout, and key debounce (`keyDelay` 1–5 ms), including a 1-click Gaming Mode preset (`2 ms + NKRO + Win Lock`).
- **TFT Screen Control (128×128):**
  - Automatic date/time sync over **2.4 GHz or USB** when connecting.
  - Upload custom static images (`PNG`, `JPG`, `WebP`) or animated **GIFs** to the keyboard's TFT display (with automatic sleep-prevention during transfer).
  - **Important hardware note:** Due to the AK820 Pro firmware/dongle design, **uploading GIFs/images to the TFT screen requires a wired USB connection** (clock sync and all other features work wirelessly over 2.4 GHz).
- **System Tray Integration:** Minimize to the Windows tray with quick battery readout and instant profile switching.

## Screenshots

<!-- Add your screenshots in docs/screenshots/ and uncomment the lines below -->
<!--
| Dashboard | RGB Studio |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![RGB Studio](docs/screenshots/rgb-studio.png) |

| Key Customization | TFT Screen |
| :---: | :---: |
| ![Customize](docs/screenshots/customize.png) | ![TFT Screen](docs/screenshots/tft-screen.png) |
-->

*Screenshots coming soon — run the app and drop captures into `docs/screenshots/`.*

## Download & Install (Windows)

1. Go to the [Releases](https://github.com/Juarmiya/ak820-studio/releases) page.
2. Download the latest **`AK820 Studio Setup X.Y.Z.exe`** installer.
3. Run the installer and launch **AK820 Studio**.

> **Windows SmartScreen note:** Because this is an independent open-source project without a paid code-signing certificate, Windows SmartScreen may show an *"Unknown publisher"* warning on first launch. Click **More info → Run anyway** (or build it yourself from source below).

## Build from Source

### Prerequisites
- **Windows 10 / 11 (x64)**
- **Node.js 18+** (includes `npm`)

### Commands

```bash
# 1. Clone the repository
git clone https://github.com/Juarmiya/ak820-studio.git
cd ak820-studio

# 2. Install dependencies
npm install

# 3. Run in development / local preview
npm start

# 4. Build the Windows NSIS installer (output in release/)
npm run dist
```

## Hardware Compatibility

- Tested on **Ajazz AK820 Pro** (ISO Spanish layout, firmware `v1.16`, 2.4 GHz Dongle `0x0C45:0xFEFE` & USB `0x0C45:0x800A`).
- Other AK820 Pro revisions using the same HID protocol may also work, though key layout visuals are tailored to the 82-key ISO ES matrix.

## License

Released under the [MIT License](LICENSE).

## Support the Project

If **AK820 Studio** has been useful to you and you'd like to support its development, you can buy me a coffee on Ko-fi:

<p align="left">
  <a href="https://ko-fi.com/juarmiya" target="_blank">
    <img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi" height="36" />
  </a>
</p>
