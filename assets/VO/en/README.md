# Voice-over clips

One clip per spoken key in `locales/locales.json`, named `<key>.webm` (Opus in
WebM, mono, 48 kHz), e.g. `w1Ask.webm`. Each clip is listed under
`voiceOver.en.files`, and the moment each word starts (ms from the clip's start,
one entry per word as the Typer splits the line) under `voiceOver.en.cues`.

The other clips were cut from one recording of the full script, aligned line by
line against the text. Word cues are estimated from the pauses in the audio and
the length of each word. If a line's text changes, its cues stop matching and
the line is typed at the Typer's own pace until it is re-recorded.

`e2`, the `Hint3` clips other than `c7Hint3`, `f2WrongHalf`, `p1BaseHint2` and
`p1WrongOther` were cut from a second recording (24 December 2026). Their word
cues were aligned to the audio itself, word by word, not estimated.

Every spoken line has a clip.
