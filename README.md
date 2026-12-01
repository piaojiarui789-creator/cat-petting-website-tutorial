# Build an Interactive Cat-Petting Website

**English** · [한국어](README.ko.md) · [简体中文](README.zh-CN.md)

Follow this tutorial to build a page where you can pet a cat with a mouse or your finger. The repository includes the source code, images, audio, and Cloudflare Pages deployment instructions. The [live demo](https://gaseoo-ssei.pages.dev/) shows the finished result.

## Run the same version locally

1. On GitHub, select **Code → Download ZIP**, or clone the repository with Git.
2. Open a terminal in the folder containing `index.html` and run the command below. On Windows, use `py -3` in place of `python3` if you use the Python launcher.

   ```sh
   python3 -m http.server 4173 --bind 127.0.0.1
   ```

3. Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). The site uses static HTML, CSS, and JavaScript. All images and audio are included, so there are no frontend dependencies or API keys to configure. Use the local server because the desktop purr loads over HTTP.
4. Use the checklist below to compare your local copy with the live demo. Both use the same scene and interactions. Fonts, playback volume, and the timing of idle actions can vary by device and browser.

| Feature | How to try it |
| --- | --- |
| Side and front views | Select **Front view** (**정면 보기**) or **Side view** (**옆모습 보기**) at the top right to switch poses smoothly. |
| Petting and relaxation | Stroke the forehead or back with your mouse or finger. The fur yields slightly near the contact point, and the cat leans into forehead strokes. Gentle petting makes the cat slowly close its eyes and relax. It opens them again after you stop. Press **H** to pet the head or **Space** to pet the back or chest. |
| Tail and shadows | In side view, pull the tail outward or press **T**. The tail eases back when released, and its shadow moves with it. |
| Idle reactions | Wait a few seconds. The cat occasionally blinks slowly or flicks an ear. In side view, it may also move the tip of its tail. |
| Purr and meow | Select **Purr** (**골골송**) to enable sound. Stroke the cat to hear a soft purr and tap it to hear a short meow. On a keyboard, you can also press **M**. Select **Purr** again to turn sound off. |
| Lighting, photo, and fullscreen | Switch between **Moonlight** (**달빛**) and **Sunlight** (**햇빛**). Select **Save photo** (**사진 저장**) to download the scene as a PNG or **Fullscreen** (**전체 화면**) to enlarge it. |

## How the scene and interactions work

1. **Choose reference photos.** Use the [front reference](reference/ssei-reference-front.png) to match the cat's face, eyes, and orange-and-white markings. Use the [resting reference](reference/ssei-reference-resting.jpg) for its proportions and pose.
2. **Create consistent animation frames.** Generate transparent PNGs for the front and side poses, plus relaxed eyes and a head lift for each. Keep the same camera, composition, and light within each view. Change the eyelids for the relaxed expression and the head and neck for the lean-in frame. Keep the body and paws aligned. Use the included frames to reproduce the current animation.
3. **Assemble the scene.** The window seat is a separate background. Canvas draws the cat and the petting hand. The silhouette supplies the soft window-light shadow, with closer shadows under the body, paws, and tail. CSS places the background, canvas, and controls in an explicit order so the background remains visible in mobile web views.
4. **Respond to touch.** The canvas checks the image alpha to tell whether the pointer touches the cat and deforms the fur locally. Blinking and leaning blend only the affected regions. The tail stretches and returns separately. Each motion eases out on release, with occasional short idle motions between strokes.
5. **Add sound for desktop and mobile.** The visitor enables sound explicitly. iPhone and iPad use native media playback. The desktop version uses Web Audio to shape the purr volume. A tap triggers a short meow, while stroking drives the purr.

| File or asset | Purpose |
| --- | --- |
| `index.html`, `style.css` | Korean demo UI, controls, feature notes, and responsive layout |
| `cat.js` | Drawing, touch input, animation, shadows, audio, and PNG export |
| `assets/ssei-facing*.png` | Front-view idle, relaxed, and lean-in frames |
| `assets/ssei-lounging*.png` | Side-view idle, relaxed, and lean-in frames |
| `assets/window-seat.jpg`, `assets/petting-hand.png` | Window-seat background and petting hand |
| `assets/purr-soft.wav`, `assets/meow.wav` | Soft purr and short meow |
| `reference/` | Appearance and pose references with common capture and editing metadata removed |

## Deploy your own version

The live demo uses **Cloudflare Pages Direct Upload**. The [deployment guide](docs/cloudflare-pages.md) covers browser uploads, command-line updates, and checks for mobile background rendering and sound.
