# Morning Mood · sources and credits

The music heard in _The Sunmakers_ comes from a single orchestral recording. The score informed the choices of instruments, pitches, articulations and camera cues.

## Composition

Edvard Grieg (1843–1907), _Peer Gynt Suite No. 1_, Op. 46, movement I, _Morning Mood_ (_Morgenstemning_). The film follows all 87 bars of the first movement of the 1888 suite. The composition is in the public domain. The [work catalogue](https://imslp.org/wiki/Peer_Gynt_Suite_No.1,_Op.46_(Grieg,_Edvard)) identifies the work and date. The [Commons rights statement](https://commons.wikimedia.org/wiki/File:Grieg_-_Peer_Gynt_Suite_No._1,_Op._46_-_I._Morning_Mood_%28Musopen_Symphony%29.flac#Licensing) addresses the composer’s term and the date of publication separately from the recording.

## Score used for reference

C. F. Peters, Leipzig, [1888], plate 7188, first edition. The [IMSLP entry for the full score](https://imslp.org/wiki/Special:ReverseLookup/521719) identifies copy **#521719** as a reprint in _Peer Gynt Suites Nos. 1 and 2_ (Dover, Mineola, 1997) and marks it public domain. The original orchestral notation on pages 1–14 of the [reference copy](https://musescore.org/sites/musescore.org/files/2025-07/IMSLP521719%20-%20Peer%20Gynt%20Suite%20No.1%2C%20Op.46%20%28Grieg%2C%20Edvard%29%20-%20Complete%20-%20Complete%20Score.pdf) was consulted for the cue sheet.

The scan and its editorial material are excluded from this project. The edition the musicians used in the recording session is unspecified.

Reference PDF SHA-256 · `01d26771a8a192f14ec092ced4d717cec13f26903c6a35559030eaa89d409154`

## Performance and recording

**Czech National Symphony Orchestra**, Musopen Kickstarter Project, 2012. The FLAC credits that orchestra in both artist fields. [IMSLP’s recording catalogue](https://imslp.org/wiki/Peer_Gynt_Suite_No.1,_Op.46_(Grieg,_Edvard)#Recordings) also identifies the orchestra and Musopen. The [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Grieg_-_Peer_Gynt_Suite_No._1,_Op._46_-_I._Morning_Mood_%28Musopen_Symphony%29.flac) lists the artist as Musopen Symphony and records Musopen’s worldwide public-domain dedication for this recording, including a fallback grant where dedication is unavailable.

The rights and timings here apply to the **[specific stereo FLAC](https://upload.wikimedia.org/wikipedia/commons/c/c2/Grieg_-_Peer_Gynt_Suite_No._1%2C_Op._46_-_I._Morning_Mood_%28Musopen_Symphony%29.flac)** identified below. All the instruments heard are from this take. No separate samples or sound libraries are used.

| File                     | Digest                                                             |
| ------------------------ | ------------------------------------------------------------------ |
| Source FLAC · SHA-1      | `712a0424015467203da4b108d56b554e511e2193`                         |
| Source FLAC · SHA-256    | `b667041ee4766e81b77e062e8fb1861c8aae418b4747fb0e3fec1dc0c80e3292` |
| Listening copy · SHA-256 | `affcc2bd083f27ccca5245f8d2e82891a00a3c6b447d0b7fd8f0da277a338385` |

### Listening copy

[The audio preparation script](tools/performance.py) checks the source hash, sample rate and frame count. The stereo recording has 11,000,786 sample frames at 48 kHz. A lead-in of 39,214 silent frames gives the opening flute a little room. All 229.183 seconds of the take follow in order, including the rest in bar 76 and the natural decay in the hall. The result lasts exactly 230 seconds.

A slow gain curve lifts the opening by 3.4 dB, eases down to −0.4 dB before the first big string entrance and brings up the quieter horn and bird calls. The last chord has 1 dB of gain at its peak. Pitch, tempo and stereo placement are unchanged.

To reproduce the web audio, save the linked FLAC as `morning.flac`. With uv and FFmpeg including libmp3lame installed, run the following command at the project root.

```sh
uv run tools/performance.py morning.flac
```

This writes [the 256 kb/s listening copy](src/music/morning.mp3) with embedded credits. Encoded file hashes can vary across FFmpeg builds.

### Timing and interpretation

[The cue sheet](src/music/score.ts) uses seconds in the untrimmed source. The stage subtracts the lead-in from the audio clock. [The caption track](public/morning.vtt) and chapter links use the listening copy’s clock directly.

The map follows selected lines, including quiet entries underneath a louder section. It uses representative pitches for chords and section doublings. Quick runs subdivide the time between measured slurs. A trill is one sustained gesture with a little turn at the end. Bow travel, visible string vibration and moving keys are choreographed for legibility.

## Picture and type

DataRelic made _The Sunmakers_ for Tutti. The [fourteen paintings](artwork) were produced with OpenAI image generation. Three cover compositions frame the violin for different screens. The remaining paintings form the landscapes, skies and foregrounds of the film. The [instruments](src/scene/models), their finishes, the swallows, lighting, reflections and choreography are built in code. The instrument portraits and [illustrated views](src/scene/plates) come from those same models.

Fraunces and DM Sans are supplied through Fontsource under the SIL Open Font License 1.1. Three.js and the Vite helpers included in the browser build use the MIT license. Their [copyright and license notices](public/notices.txt) travel with both the site and the offline edition.

## Reuse

The original software and technical documentation use the [MIT license](LICENSE). DataRelic’s rights in the original [creative work](LICENSE-ASSETS.txt), including the art, choreography, program notes and listening captions, are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The composition, reference score, recording, typefaces and third-party code retain their own terms.
