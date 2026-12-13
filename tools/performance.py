# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "soundfile==0.14.0"]
# ///
"""Make a gapless listening copy of the complete movement from Musopen's unmodified 2012 FLAC."""

from hashlib import sha256
from pathlib import Path
import subprocess
import sys

import numpy as np
import soundfile as sf

SOURCE_HASH = "b667041ee4766e81b77e062e8fb1861c8aae418b4747fb0e3fec1dc0c80e3292"
SOURCE = "https://commons.wikimedia.org/wiki/File:Grieg_-_Peer_Gynt_Suite_No._1,_Op._46_-_I._Morning_Mood_(Musopen_Symphony).flac"
RATE = 48_000
PRE_ROLL = 39_214
LENGTH = 230
OUTPUT = Path(__file__).resolve().parents[1] / "src/music/morning.mp3"


def ramp(t, a, b):
    return 0.5 - 0.5 * np.cos(np.pi * np.clip((t - a) / (b - a), 0, 1))


def performance(source):
    if sha256(source.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError(f"Expected the original FLAC from {SOURCE}")
    mix, rate = sf.read(source)
    if rate != RATE or mix.shape != (RATE * LENGTH - PRE_ROLL, 2):
        raise ValueError("Unexpected length or format")
    t = np.arange(len(mix)) / RATE
    # Slow fader moves leave the dynamics within each phrase intact.
    gain_db = (
        3.4
        - 3.8 * ramp(t, 41.8, 49.5)
        + 2.4 * ramp(t, 114, 123.6)
        + 1.4 * ramp(t, 151, 158)
        - 2.4 * ramp(t, 216.8, 222.5)
    )
    mix *= (10 ** (gain_db / 20))[:, None]
    # Give the first note room to arrive. Keep every sample of the hall decay.
    return np.pad(mix, ((PRE_ROLL, 0), (0, 0)))


def encode(mix):
    credits = {
        "artist": "Czech National Symphony Orchestra",
        "album": "Musopen Kickstarter Project",
        "composer": "Edvard Grieg",
        "title": "Morning Mood · Peer Gynt Suite No. 1, Op. 46, I",
        "date": "2012",
        "comment": f"Musopen, public domain. Lead-in and level adjustment by Tutti. {SOURCE}",
    }
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
            "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", "256k", "-write_xing", "1",
            *[arg for k, v in credits.items() for arg in ("-metadata", f"{k}={v}")],
            "-y", str(OUTPUT),
        ],
        input=mix.astype("<f4").tobytes(),
        check=True,
    )


if __name__ == "__main__":
    encode(performance(Path(sys.argv[1])))
