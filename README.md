<div align="center">

# Astra Maan 1.0

**Schermbeveiliging voor macOS · Moon screen saver for macOS**

[**Download voor Mac / Download for Mac**](https://github.com/rpg86x/astra-maan/raw/refs/heads/main/Downloads/Astra-Maan-1.0-macOS.zip) · [Nederlands](#nederlands) · [English](#english) · [☕ Gumroad](https://urbantechmonk.gumroad.com/coffee)

![Astra Maan · Bewegende volle maan tussen de sterren / A full moon drifting among the stars](Preview/astra-maan.gif)

macOS 13+  ·  Apple silicon & Intel  ·  NL / EN  ·  Offline

</div>

## Nederlands

Een volle maan zweeft in een kleine ellips voor een stille sterrenhemel. Elke ronde duurt 2,4 seconden. De animatie herhaalt zich zolang je wilt.

### Aan de slag

[Download het zipbestand voor macOS](https://github.com/rpg86x/astra-maan/raw/refs/heads/main/Downloads/Astra-Maan-1.0-macOS.zip) en pak het uit. Je kunt beide onderdelen los gebruiken.

- **Astra Maan.app** opent direct op volledig scherm. Druk op **I** voor informatie. Klik op de animatie of druk op **Esc** om te stoppen.
- **Astra Maan.saver** is de optionele schermbeveiliging. Open het bestand en selecteer de module in de systeeminstellingen als je Mac deze ondersteunt. Via de opties open je het infovenster.

De interface volgt je taalvoorkeur in macOS. Met **NL** en **EN** wissel je voor de huidige sessie van taal. Bij het afspelen is er geen internetverbinding nodig.

<img src="Preview/app-nl.png" width="384" alt="Nederlandstalig infovenster met taalknoppen en de donatielink">

De download is lokaal ondertekend en niet door Apple genotariseerd. macOS kan het openen blokkeren. Je kunt de app ook zelf bouwen met de [broncode](#bouwen--build).

Geniet je van de maan? [Trakteer me op een koffie via Gumroad](https://urbantechmonk.gumroad.com/coffee). Een bijdrage is vrijwillig.

## English

A full moon traces a small ellipse against a still star field. Each orbit takes 2.4 seconds and repeats for as long as you like.

### Getting started

[Download the macOS ZIP](https://github.com/rpg86x/astra-maan/raw/refs/heads/main/Downloads/Astra-Maan-1.0-macOS.zip) and unzip it. You can use either component on its own.

- **Astra Maan.app** opens in full screen. Press **I** for information. Click the animation or press **Esc** to quit.
- **Astra Maan.saver** is the optional screen saver. Open it and select the module in System Settings if your Mac supports it. Its options open the information panel.

The interface follows your macOS language preferences. Select **NL** or **EN** to switch languages for this session. Playback works offline.

<img src="Preview/app-en.png" width="384" alt="English information panel with the language switch and donation link">

The download is ad hoc signed and has not been notarized by Apple. macOS may block it on first launch. You can also [build it from source](#bouwen--build).

Enjoy the view? [Buy me a coffee on Gumroad](https://urbantechmonk.gumroad.com/coffee). Donations are optional.

## Bouwen / Build

Gebruik macOS met de Xcode Command Line Tools en Python 3. Voer deze opdrachten uit in de projectmap. De app, schermbeveiliging en het zipbestand staan daarna in `build/`.

On macOS with the Xcode Command Line Tools and Python 3, run these commands from the project directory. Find the app, screen saver and ZIP in `build/`.

```sh
python3 build.py
sh Tests/check.sh
```

[SHA-256 van de download / Download checksum](Downloads/SHA256SUMS)

## Maankaart / Moon map

[CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) · Ernie Wright, NASA Scientific Visualization Studio<br>
Lunar Reconnaissance Orbiter Camera · NASA/GSFC/Arizona State University

De sterrenhemel en het reliëf zijn artistieke weergaven. De maan blijft in deze versie vol.<br>
The star field and relief are artistic renderings. This version always shows a full moon.
