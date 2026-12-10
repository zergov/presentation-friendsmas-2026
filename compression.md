# Compression

Hook: a 12 MP photo should be ~36 MB, but your phone saves ~3 MB. Where did the other 33 MB go?

## Lossless: remove repetition (ZIP, PNG)
- A blue sky = "blue, blue, blue…" thousands of times → "1000× blue".
- Text: `aaaaabbb` → `5a3b`.
- Nothing lost: you get back exactly the same bytes.

## Lossy: throw away what you won't notice (JPEG, MP3, Netflix)
- JPEG drops detail your eye doesn't catch; MP3 drops sounds you can't hear.
- Demo: same photo compressed harder and harder until it's blocky → the "deep-fried meme" look.

## Extras
- You can't compress randomness: TV static or sand barely shrinks.
- πfs: store files as their position in π (the position is bigger than the file).
- Zip bomb: 42.zip is 42 KB → 4.5 PB.
