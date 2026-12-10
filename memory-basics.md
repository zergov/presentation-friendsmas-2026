# Computer memory basics (noob friendly)

## Bit = a light switch
- On or off. 1 or 0. That's all a computer really knows.
- Like a yes/no question.

## More switches = more combinations
- 1 switch → 2 possibilities
- 2 switches → 4
- 8 switches → 256
- Each switch you add doubles the possibilities (like a bike lock: more digits, more combinations).

## Byte = 8 bits = one letter
- 8 switches is enough to number every letter, digit and symbol.
- "A" = `01000001`
- A text message ≈ 100 bytes.

## Bytes don't mean anything by themselves
A byte is just a number from 0 to 255. We *agree* on what it means.

### Letters
- An agreed-upon table (like a secret decoder ring): 65 = "A", 66 = "B", 97 = "a", 32 = space…
- `72 105 33` → "Hi!"

### Colors (R, G, B)
- 3 bytes: how much red, green, blue light (0 = none, 255 = max).
- `255, 0, 0` → red
- `255, 255, 0` → yellow
- `0, 0, 0` → black
- `255, 255, 255` → white
- 256 × 256 × 256 ≈ 16.7 million colors.

### Transparency (R, G, B, A)
- A 4th byte for "alpha": 0 = invisible, 255 = solid, in between = see-through (like a tinted window).

### Same bytes, different meaning
- `72 105 33` as text → "Hi!"
- `72 105 33` as a color → a dark green
- The computer only knows which one because we told it.

### Bonus: an image is just a grid of colors
- A 12-megapixel photo = 12 million pixels × 3 bytes ≈ 36 MB before compression.

## Memory = a wall of numbered mailboxes
- Each mailbox holds one byte.
- Each mailbox has a number (its address), so the computer can find stuff.
- "My phone has 8 GB of RAM" = 8 billion mailboxes.

## The units (each one ≈ 1000× the previous)
| Unit | Roughly |
|---|---|
| 1 KB | a short paragraph of text |
| 1 MB | a novel (text only) / a phone photo is a few MB |
| 1 GB | a movie |
| 1 TB | ~1000 movies / a lifetime of photos |

## RAM vs storage
- **RAM = your desk:** small, fast, where you work right now. Cleared when you leave (turn it off).
- **Storage = your closet:** big, slower, stuff stays there when the power is off.
- Restarting your computer = clearing the desk.
