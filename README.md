# <img src="assets/icon.svg" width="36" height="36" alt=""> Tutti

**[Watch Morning Mood](https://tutti.datarelic.dev/)** · 3:50 · Edvard Grieg · Czech National Symphony Orchestra

A flute plays six notes over a still lake. The oboe gives them back an octave lower. Follow the little gold star as the tune changes hands, all the way to the bow stroke that brings up the sun.

[![Trumpets join the strings at sunrise, with golden notes and fireworks bursting behind the lead violin.](docs/sunrise.webp)](https://tutti.datarelic.dev/)

Tutti is an orchestral film you can explore in a browser. Its first performance, **The Sunmakers**, follows all 87 bars of _Morning Mood_, the first movement of Grieg’s _Peer Gynt Suite No. 1_, Op. 46.

## Follow a sound

Open **Program notes** and choose **Instruments**. Each of the 11 portraits takes you to the moment just before that instrument comes forward. Try **Horn** at 2:03. As the horn takes the melody, the violins lift their bows. You can hear the little plucks underneath.

<p>
  <a href="docs/flute.webp"><img src="docs/flute.webp" width="49%" alt="A trail of blue notes follows the opening call of a silver flute over the lake at dawn."></a>
  <a href="docs/horn.webp"><img src="docs/horn.webp" width="49%" alt="A golden horn and a violin hover over the same lake in daylight as the strings are plucked."></a>
</p>

**Passages** offers 15 places to start. **CC** adds [short listening cues](public/morning.vtt) throughout the piece. Screen reader descriptions follow the lead instrument. The stage adapts to portrait and landscape screens and respects the system’s reduced motion setting.

Move the pointer or tap once to reveal the controls. Click the scene to pause or resume. Choose **Tutti** to return to the title.

| Key            | Action                            |
| -------------- | --------------------------------- |
| Space or K     | Play or pause                     |
| C              | Toggle listening captions         |
| M              | Mute or unmute                    |
| F              | Toggle fullscreen where supported |
| ← or →         | Skip five seconds                 |
| Shift + ← or → | Step a quarter of a second        |
| Home           | Return to the beginning           |

## Run locally

Use Node.js 24 or newer and pnpm 11. The recording, fonts, scenery and instruments are included.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

- `pnpm build` type-checks the code and writes the site to `dist/`. Run `pnpm preview` to play that build.
- `pnpm portable` creates `portable/Tutti-Morning-Mood.html`. Open the single file in a browser to watch offline, including captions, instrument portraits and credits.

## How it works

The [player](src/main.ts) reads the audio clock on every frame. A [cue sheet](src/music/score.ts) maps this particular recording to 1,117 timed gestures. [Camera direction](src/scene/direction.ts), [the path of the melody](src/scene/voices.ts) and the movement of each bow all follow that same clock, even when you seek backwards.

The [instrument models](src/scene/models) are built in Three.js. When hardware WebGL 2 is unavailable, the [canvas renderer](src/scene/illustrated.ts) animates views of those same models. The choreography follows selected voices in the orchestra. Fingerings and bow directions are illustrative.

### Development checks

```sh
pnpm lint
pnpm test
pnpm exec playwright install chromium firefox webkit
pnpm test:e2e
```

The browser tests build both editions and cover playback, seeking, touch, keyboard navigation, accessibility and graphics fallback. After changing instrument geometry or materials, run `pnpm plates` to refresh the illustrated views.

## Credits and licenses

The music is the complete 2012 Musopen performance by the **Czech National Symphony Orchestra**. See [sources and credits](PROVENANCE.md) for the public-domain composition, reference score and recording, the audio preparation and the use of OpenAI image generation for the scenery.

- **Software and technical documentation** are under the [MIT license](LICENSE).
- **Original creative work** is under [CC BY 4.0](LICENSE-ASSETS.txt), including the art, choreography, screenshots, program notes and listening captions.
- **Third-party material** keeps its own terms. See the [notices](public/notices.txt) for Fraunces, DM Sans, Three.js and the Vite helpers.
