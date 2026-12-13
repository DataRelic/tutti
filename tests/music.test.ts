import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { birdsong, echoes, lowPlucks } from "../src/music/home.ts"
import {
  accent,
  crest,
  downbeat,
  duration,
  exchange,
  finalChord,
  hornSolo,
  lastNote,
  leadIn,
  notes,
  type Player,
  parts,
  playing,
  release,
  rest,
  returnOfHorns,
} from "../src/music/score.ts"
import { baton, melody } from "../src/scene/direction.ts"
import { mallet, rollPhase, stroke } from "../src/scene/gesture.ts"
import { description, program } from "../src/scene/names.ts"

test("the complete recording and gesture map fit the same clock", () => {
  assert.equal(leadIn + 11_000_786 / 48_000, duration)
  assert.equal(duration, 230)
  assert.ok(notes.length > 1000)
  assert.deepEqual(
    [...new Set(notes.map((note) => note.bar))],
    Array.from({ length: 87 }, (_, i) => i + 1).filter((bar) => bar !== 76),
  )
  for (const [name, part] of Object.entries(parts)) {
    let previous = -Infinity
    for (const note of part) {
      assert.ok(note.at >= previous - 1e-8, `${name} overlaps in bar ${note.bar}`)
      assert.ok(note.at < note.until && note.at >= 0 && note.until + leadIn <= duration)
      assert.equal(lastNote(note.player, note.at), note)
      assert.equal(playing(note.player, note.at), note)
      assert.equal(accent(note.player, note.at), note.emphasis)
      previous = note.until
    }
    assert.ok(
      part.some((n) => n.at === finalChord),
      `${name} missed the last chord`,
    )
    assert.equal(previous, name === "timpani" ? 225.97 : release)
  }
  assert.equal(lastNote("flute", 0.04), undefined)
  assert.equal(accent("flute", 0.04), 0)
})

test("six notes travel from the flute to the oboe, strings, horn and back home", () => {
  const motif = [83, 80, 78, 76, 78, 80]
  for (const [player, bar, offset] of [
    ["flute", 1, 0],
    ["oboe", 5, 12],
    ["strings", 21, 0],
    ["horn", 50, 23],
    ["cello", 56, 24],
    ["strings", 64, 12],
    ["flute", 79, 0],
    ["bassoon", 81, 24],
  ] as const) {
    const pitches = parts[player].filter((n) => n.bar === bar).map((n) => n.pitch + offset)
    assert.deepEqual(pitches, motif, `${player} in bar ${bar}`)
  }
})

test("every spotlight change lands on the incoming attack", () => {
  for (const [at, player] of baton) {
    assert.equal(melody(at), player)
    assert.notEqual(melody(at - 0.001), player)
    if (player) assert.equal(playing(player, at)?.at, at, `${player} at ${at}`)
  }
  assert.equal(parts.strings[0].at, downbeat)
  assert.equal(parts.trumpet[0].at, crest)
  assert.equal(melody(exchange), "flute")
  assert.equal(melody(hornSolo), "horn")
})

test("a slur carries several notes and the drum alternates sticks", () => {
  const positions = parts.strings.slice(0, 6).map((n) => stroke(n.at, "violin").along)
  assert.deepEqual(
    positions.slice().sort((a, b) => a - b),
    positions,
  )
  assert.ok(stroke(52.64, "violin").along > stroke(53, "violin").along)
  assert.ok(stroke(72.8, "cello").along > stroke(73.2, "cello").along)
  assert.ok(stroke(59.82, "violin").z > stroke(58.9, "violin").z + 38)
  assert.ok(stroke(60.34, "violin").z < 66)
  assert.ok(mallet(47.21, -1).y < mallet(47.21, 1).y)
  assert.ok(mallet(47.33, -1).y > mallet(47.33, 1).y)
  assert.equal(rollPhase(downbeat), 18)
  assert.ok(rollPhase(finalChord + 2) > 10)
})

test("the bow leaves the string for the lake and the three low plucks", () => {
  const high = parts.strings.filter((n) => n.touch === "pluck")
  assert.equal(high.length, 14)
  for (const [role, times] of [
    ["violin", high.map((n) => n.at)],
    ["cello", lowPlucks],
    ["doubleBass", lowPlucks],
  ] as const) {
    for (const time of times) {
      const touch = stroke(time, role)
      assert.equal(touch.bow, false)
      assert.ok(touch.z > 100 && touch.pluck > 7)
      assert.ok(Math.abs(stroke(time + 0.29, role).pluck) < 1.2)
    }
    assert.equal(stroke(finalChord, role).bow, true)
    assert.equal(stroke(finalChord, role).pluck, 0)
  }
})

test("alternating bird calls fall completely silent for bar 76", () => {
  for (const t of birdsong) assert.equal(playing("flute", t)?.touch, "trill")
  for (const t of echoes) assert.equal(playing("clarinet", t)?.touch, "trill")
  assert.equal(melody(rest), undefined)
  assert.equal(description(rest + 1), "A bar of silence.")
  for (const note of notes) assert.ok(note.until <= rest || note.at >= returnOfHorns)
  for (const player of Object.keys(parts) as Player[])
    assert.equal(playing(player, rest), undefined)
  assert.equal(melody(returnOfHorns), "horn")
  assert.equal(melody(release), undefined)
  assert.equal(description(release), "The last chord rings away.")
})

test("the timed descriptive track and short visual names cover the whole movement", () => {
  const track = readFileSync(new URL("../public/morning.vtt", import.meta.url), "utf8")
  const timings = [...track.matchAll(/(\d{2}):(\d{2}\.\d+) --> (\d{2}):(\d{2}\.\d+)/g)]
  assert.ok(timings.length > program.length)
  let last = 0
  const starts: number[] = []
  for (const [, sm, ss, em, es] of timings) {
    const start = Number(sm) * 60 + Number(ss),
      end = Number(em) * 60 + Number(es)
    assert.ok(start >= last && start < end && end <= duration)
    starts.push(start)
    last = end
  }
  assert.ok(last > duration - 0.1)
  for (const t of [
    parts.flute[0].at,
    downbeat,
    crest,
    hornSolo,
    rest,
    returnOfHorns,
    finalChord,
    release,
  ]) {
    assert.ok(
      starts.some((at) => Math.abs(at - (t + leadIn)) < 0.001),
      `missing media cue at ${t}`,
    )
  }
  for (const [i, cue] of program.entries()) {
    assert.ok(i === 0 || program[i - 1].off <= cue.at)
    assert.ok(cue.off - cue.at >= 1.5)
    assert.equal(description(cue.at + 0.2), cue.description)
    assert.match(track, new RegExp(cue.name.split(" ")[0], "i"))
  }
})
