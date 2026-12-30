# How the parts fit together

```
art/     the pictures, as text                    pure Blood
game/    the rules: World.step                     pure Blood, seeded, no clock
wire/    who is there and what is said             pure Blood: Hall, and the bytes between server and page
server/  sockets, files, the clock                 native Blood, one thread
web/     what the page shows of what it hears      Blood, compiled to wasm; walks with the same code as the server
host/    canvas, sound, keys, socket for web/      as little JavaScript as possible
```

The server is always right. It steps the world 30 times a second and tells each visitor 15 times a second what is in their view. The page shows that a tenth of a second late, or up to a fifth where the network is unsteady, and glides from one to the next; if one is late all the same, everything goes on for up to a quarter of a second as it was going (`web/tide.blood`). Not so your own hunter: that one walks at once, with the same Blood code the server runs, and is set right by what the server says.

## server/ calls wire/

```
namespace wire
pub fn Hall.new(seed: u32) -> Hall
pub fn Hall.enter(mut h: Hall) -> u32                                             // someone opened the page: their number
pub fn Hall.leave(mut h: Hall, visitor: u32)
pub fn Hall.hear(mut h: Hall, visitor: u32, message: [u8]) -> bool                // one binary message; false: nonsense, hang up
pub fn Hall.step(mut h: Hall)                                                     // one thirtieth of a second
pub fn Hall.speak(mut h: Hall, visitor: u32, mut out: std.bytes.Bytes)            // appends ONE binary message, or nothing
pub fn Hall.visitors(h: Hall) -> u64
```

After every `step` the server calls `speak` for each visitor until nothing is appended, at most four times. A visitor whose socket is clogged is not spoken to until it has drained: pictures of the world may be skipped, never cut.

## The page speaks (first byte says what; numbers little-endian)

| | |
|---|---|
| `1` hello | version u8 = 2, view width u16, view height u16, token u32. First of all, and again whenever the view changes. The token belongs to one tab: whoever comes back with it within 45 seconds, by a reload or on a new line, goes on where they were, and pausing if they were. While nobody at all is connected the world stands still and a place is kept for about 15 minutes, unless somebody else begins a night of their own. Whoever was out there for less than five seconds has nothing to come back to, and there are never more than 150 kept places |
| `2` walk in | name, utf-8, at most 16 characters |
| `3` step | number u16, x i8, y i8 (−127..127): one thirtieth of a second of walking. Sent 30 times a second while walking in the world |
| `4` choose | offer u8, card u8 |
| `5` fate | the server chooses all that is owed |
| `6` pause | on u8 |
| `7` at the bench | what u8 (`game.Work`: fuse, part, lay, take), a u16, b u16: the numbers of things (weapons first, then gifts), or of the lot that is taken |
| `8` ping | time u32, sent back as it is |
| `9` order | which u8, in the order of `game.Order`; the last is to climb up or down |

The server takes binary messages of at most 512 bytes, about 90 a second (900 at once after a stall). After 12 silent seconds it pings, after 40 it hangs up. It closes with 1001 when it is stopped (the page comes back by itself), 1002 and 1009 for broken or overlong frames, 1003 for text, 1008 when `hear` said false or somebody talks too much. A 65th visitor from the same connection to the internet (`Fly-Client-IP`, set by Fly's proxy) gets a 429 in place of a line. Only lines that have been heard within 15 seconds count.

What happens in the world because of a message, between two pictures, is told with the next picture and only once.

A picture begins with two bytes of flags. Bit 0 of the second: safe houses follow after everything seen, bit 1: calls. Both are told within 1100 units, for the arrows at the edge of the view: a house with its place, what is left of its time in eighths of a second (255: nobody has come yet), its age, number and whether one is in it, and only then also the lots on its table; a call with what, who, where and how long yet. What the own hunter has fused is told with their build, one byte for each thing: the number of the one that follows it plus one. No more than 36 links that go off (`.Weld`) are told in one picture.

While the dead dance (`game/ball.blood`) and one is close enough to see it, bit 7 of the first flags is set and the picture goes on with the ball, before houses and calls: since u16 (steps of the world), number u8 (which figures), the place of its middle, lead u16 (who begins), then of the own hunter right u8, row u8 and hit u8 (the last right figure, from 1). The page works out figures, beat, steps and light from that alone, with the same `figure` as the server. Bit 5 of a hunter's flags: at the ball. `.Die` with b = 2 bursts into paper, `.Burrow` with b = 2 is smoke without a hole.

Once a second, with a hunter's first picture and with every one after the night is over, a picture has their tally after everything seen: how many numbers u8, then each as u32, in the order of `game/tally.blood`. It only grows while the hunter lives and begins with nothing but zeros; by that the page knows a new hunter from one that goes on after a reload.

## host/ gives web/ (imports, all begin with `js_`)

Text and lists arrive as pointer and length.

| | |
|---|---|
| `js_atlas(pixels: [u8], side: u32)` | once: the page of pictures, RGBA. Alpha 255: lit by the night. Alpha 200: shines by itself. 0: nothing |
| `js_draw(sprites: [f32], lights: [f32], frame: [f32])` | one picture |
| `js_html(id: [u8], markup: [u8])`, `js_text(id, text)`, `js_class(id, name, on: u32)`, `js_var(id, name, value: f32)` | the page around the canvas; `id` empty means the root element |
| `js_sound(name: [u8], volume: f32, pan: f32, pitch: f32)` | one of assets/sound; pan −1..1; pitch 1 is as recorded |
| `js_music(track: [u8], level: f32)` | `title`, `battle`, `boss` or nothing; battle has three stems that come in as level goes 0 → 1. A track with `once` there (`ball`) does not go round: for it level is the second at which it should be, told once a second, and the player jumps there when it is more than an eighth of a second off. Which files a track is made of stands in `assets/sound/loops.json` (`boss.m4a` is an effect, the boss's music is `boss-theme.m4a`) |
| `js_send(message: [u8])` | to the server |
| `js_save(key: [u8], value: [u8])` | kept in this browser: `name`, `best`, `quiet`, and `feats`, the achievements with all that counts towards them (`Record.write` in `game/feats.blood`) |

A sprite is 14 numbers: `x y` centre in low pixels from the upper left of the view (also parts of them: every low pixel is divided by up to 4), `w h` size in low pixels (negative: mirrored), `u v uw vh` place on the atlas in pixels, `turn` radians clockwise, `alpha` 0..1, `add` 0..1 (1: added to what is behind), `lit` 0..1 (1: the night darkens it, 0: it shines), `flash` 0..1 towards `tint`, `tint` 0xRRGGBB as a number. They are drawn in order.
A light is 6 numbers: `x y radius r g b`.
The frame is 10 numbers: `w h`, the night's own light `r g b`, `hurt` 0..1 (red edges), `dim` 0..1 (all darker, behind the cards), then `r g b` of the vignette.

## web/ gives host/ (exports, all begin with `g_`)

| | |
|---|---|
| `g_start(name: [u8], best: [u8], feats: [u8], quiet: [u8], token: u32, midnight: f64) -> u64` | the handle for all others. The texts are what `js_save` kept under these names; `midnight`: milliseconds from the last midnight on the player's clock to the moment `now` is counted from |
| `g_frame(h: u64, now: f64, w: u32, height: u32)` | milliseconds; the view in low pixels. Calls `js_draw` once |
| `g_steer(h: u64, x: f32, y: f32)` | where the keys, the stick or the pad point; length at most 1 |
| `g_do(h: u64, what: [u8])` | a click on `[data-do="..."]`, or a key: `1` `2` `3`, `enter`, `left`, `right`, `escape`, `m`, `bench` (B), `order-0` to `order-4` (Q E R F T) |
| `g_name(h: u64, name: [u8])` | what is written in the name field |
| `g_link(h: u64, state: u32)` | 0 connecting, 1 open, 2 lost |
| `g_receive(h: u64, message: [u8], now: f64)` | from the server; `now`: when it arrived, on the clock of `g_frame` |
| `g_shown(h: u64, on: u32)` | the tab came to the front or went behind |
| `g_kept(h: u64, feats: [u8])` | another page of this browser has saved `feats`: the two are joined, so that neither forgets what the other has achieved |

The view is about 270 low pixels high, enlarged by a whole number of device pixels, at most 640 × 400. The host sets on the root element: `--px`, the size of one low pixel in CSS pixels, and `--atlas`, the atlas as an image, for icons in the page.
