# Design notes: the ascent over the dunes

The direction agreed with the owner for the whole site, in rounds on the
prototype "Подъём над дюнами" (an Artifact, the source of every decision
below). Every page stands in one world: a desert of soft dunes under a sky.
Scrolling down the page is a slow ascent, the dunes sink and the sky deepens,
until the footer looks out over the dunes from above. Dark is a violet night
with stars and a moon, light is a blue day with a sun. Text sits directly on
that world or on frosted glass; there are no boxes for their own sake.

Dela Gothic One for display, Onest for text (IBM Plex Sans for Arabic, Thai
and Korean, Zen Kaku Gothic New for Japanese), Martian Mono for small labels.
Each script of the text is a family of its own (`ZL Text`, `ZL Text Japanese`,
`ZL Text Arabic`, …), so no face can take a weight away from Onest, and
Onest's quotation marks come from a copy with tighter sides. The 茂住 seal, the
kanji in the menu and the white cat carry the character.

## Rules

- **Dark is the main theme.** Light is a full second theme, never an inversion.
- **The theme and the language are remembered on every page**: cookie
  `zl-theme` / `zl-lang` on `.zolatau.com`, plus `localStorage`. The inline
  head script applies them before the first paint, into `data-zl-theme` and
  `lang`. The 404 keeps the language but is always night, with no theme button.
- **Quotation marks follow each language**: “…” in English, „…“ in German,
  « … » in French, «…» in Russian, 「…」 in Japanese, and so on. The names of
  the plugin's settings are quoted exactly as the plugin shows them.
- **No em dashes** in the site's text.
- **No counts as selling points.** No "16 languages", no "4 providers": a
  number appears only where it is a fact someone needs (a step, a limit).
- **Unofficial**: no Discord or Telegram logo as the site's own branding. Their
  icons appear only beside a link to that service.
- **Complete at rest**: everything meant to be read is visible without
  waiting for an animation, and with scripts off. Motion only decorates.
- **Performance**: animate `transform`, `opacity` and the registered colour
  tokens only. Nothing is drawn in 3D while the page runs: the world is
  pictures rendered beforehand. The current theme's pictures load first, the
  other theme's when the page is idle. The fonts the name and the demo will
  show are fetched up front, so no face arrives in the middle of an animation.

## Tokens

Defined once in `src/css/10-base.css`. Every colour token is a registered
custom property (`@property`, syntax `<color>`), so a change of theme fades all
of them together with the sky in 2.2 s. Components use tokens, never literals
that read in one theme only.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` / `--bg-2` | `#0B0814` / `#120D22` | `#ECEBF8` / `#F7F7FD` | page (also `theme-color`) and raised surfaces |
| `--ink` / `--ink-2` / `--ink-3` | `#EEE9FF` / `#CDC5EA` / `#9C94BE` | `#262C5E` / `#40477D` / `#5A6094` | text, secondary text, labels |
| `--ink-head` | `#EEE9FF` | `#343C72` | headings and large type; a little softer than `--ink` in light |
| `--acc` / `--acc-hi` / `--acc-lo` | `#A78BFA` / `#C4B5FD` / `#7C5CF0` | `#4158D6` / `#6A80EE` / `#2F42B5` | the one accent: violet at night, blue by day |
| `--acc-head` | `#A78BFA` | `#4B63DE` | the accent in headings (the surname, the wordmark's lower half) |
| `--acc-text` / `--acc-soft` | `#C4B5FD` / violet 16 % | `#3447BF` / blue 14 % | accent as text; tag backgrounds |
| `--on-acc` | `#140E26` | `#FFFFFF` | text on `--acc` |
| `--line` / `--line-strong` | ink 12 % / 24 % | ink 14 % / 26 % | rules and outlines |
| `--glass` / `--glass-line` / `--glass-hi` / `--glass-strong` | | | frosted panels, their edge, their highlight, the chooser and the menus |
| `--seal` / `--on-seal` | `#7C5CF0` / white | `#4158D6` / white | the seal in the bar and the loader of zolatau.com, and on the 404 |
| `--bubble` / `--on-bubble` | | | the cat's speech bubble |
| `--cat-fur` | `#F3EDE3` | `#FFFFFF` | the cat is white in both themes, without an outline |
| `--n` | 0 | 1 | how far the sky has turned to night; drives the world's crossfade |

Radii: `--r-s` 12, `--r-m` 18, `--r-l` 28, pill. Gutter `--pad` 20 px.
Content width `--maxw` 1200 px. The bar is `--nav-h` 60 px.

## Motion

- Easing `--ease` `cubic-bezier(.2, .7, .1, 1)` for entrances and hovers,
  `--ease-io` for the theme and the world.
- **Theme**: the sun or the moon sets and the other rises, the sky, the dunes
  and every token fade in 2.2 s. The sun and the moon are buttons too. The one
  that sets fades out on its way down and the one that rises fades in on its
  way up, so the one below never rests on the sand at the bottom of the screen;
  it can't be pressed there either.
- **Ascent**: the near dunes move with 90 % of a screen over the first 1.7
  screens of scroll, the middle ones 58 %, the far ones 34 %; the sky moves
  over the whole page. A mouse moves the ranges a little apart. The screen is
  measured once per width, so a phone's toolbar does not shake the world.
- **Loader**: once a browser session across both domains (a session cookie on
  `.zolatau.com` and `sessionStorage`). The icon of the bar glows in (the seal
  on zolatau.com, the translator's icon on the plugin's pages), the ground
  brightens, the name writes itself, then the icon flies into the bar, where a
  glass circle has opened for it; it presses in and the bar opens. It waits
  for every range of dunes of the theme, at most 3 s; a click skips it. Never with reduced motion, never on the 404.
- **Hover** (`.pb`): the pointer-origin fill grows in .45 s on a small button
  and up to .9 s on a full row. On a touch screen it answers a tap only, never
  a scroll.
- **The world's pictures** fade in only when they arrive late, on a first
  visit. From the cache (every page after the first, a reload, a tab the
  browser brings back) they are there in the first frame, decoded before it is
  drawn, so the light low sky never flashes where the dunes will be.
- **Entrances**: blocks come in from a blur (`.rv`), the hero in a short
  sequence (`.as`). Under 1 s each.
- **The first name** changes script every 2.8 s while on screen: the old
  spelling leaves in a blur, the new one comes. It starts from the reader's
  own language.
- **My languages** rise from under their lines as one group, a beat apart; the
  rows above sink a little as the page goes on.
- `prefers-reduced-motion: reduce`: no loader, no ascent, no name changes, no
  typing; everything in its final state.

## Components

**World (`.world`).** Fixed behind everything: the sky, a canvas of stars drawn
once, the glow on the horizon, the sun and the moon, and three ranges of dunes
(`far`, `mid`, `near`), each a pre-rendered WebP for day and for night at two
widths (`public/assets/img/world/`). A picture is shown only once it has
arrived. The footer has its own picture: the dunes seen from above. Both
domains take the pictures from zolatau.com, so the first page on the other
domain finds them in the cache. By night the day's pictures are hidden once
the sky has turned: under the night's soft edges they drew a light line along
every crest. The world is as tall as the screen with a phone's toolbars hidden
(`100lvh`), so a toolbar coming or going never stretches the sky, moves the
sun or lifts the dunes. The stars come from a fixed seed: a phone turned or a
window resized keeps the same sky.

**Nav pill.** Floating glass pill, centred. On the left one icon that never
changes: the 茂住 seal on zolatau.com, the translator's icon on
translate.zolatau.com, the platform pages and the privacy page. The plugin's
pages have no zolatau.com icon in the bar; the menu and the footer lead there.
The link of the section in view sits in a drop of glass that stretches from
link to link. The bar hides after a clear scroll down and comes back on a small
scroll up. Phone: icon, theme, language, menu; the menu is full screen with the
same links, each with its kanji.

**Home.** The hero: a chip with the news, the name (the first name changes
script inside the width of the surname), one line about AI Translate, and the
time in Belarus with a dot that turns yellow from 23:00 to 7:00. Then AI
Translate: the lead, a link to the plugin's page and the demo, where your
message is typed in the reader's language and goes out in a friend's (Japanese,
English, Korean, German; the reader's own gives its place to Russian), in the
same style. Under it "Where it works": Discord and Telegram as two squares,
Telegram Desktop (in development) and Instagram (planned) stacked beside them,
the four together one rectangle. Then About: the photo cut out in a glass
frame with the seal, the bio, three facts and my languages. The demo lives in
`demo.js`, which the platform pages load as well.

**Footer.** Every page except the 404. "Feedback" with the Discord server and
Telegram as large links; a glass panel with Projects (AI Translate, the source
code, Privacy) and Site (theme, language, back to top). Under it the wordmark
ZOLATAU, the cat sitting on its T, and a line with the copyright. The wordmark
is ordinary text: a click on it clears a selection like anywhere else.

**Privacy.** A page of its own at translate.zolatau.com/privacy, in the same
world with the plugin's bar and the footer. The heading and the lead, then the
document on one frosted panel, with its contents beside it on a wide screen,
marking the part being read. What the plugin stores, what it sends where, what
each provider does with requests (with links to their documents, as of the
date at the top), what can reach me, updates, removal.

**Platform chooser.** A `<dialog>` with Discord and Telegram, opened by every
`[data-pick]` button (the Install button of translate.zolatau.com). Focus moves
to the first option and back on close; Tab goes round inside; Escape and a
click outside close it.

**Install steps.** Every step in view at once, nothing scrolls sideways: a grid
of frosted cards, three to a row, the card with the command (or the longest
text) twice as wide; one column on a phone. The systems of the Discord page are
tabs above it, two by two on a phone.

**Cat.** White in both themes, with oval pupils that follow the pointer. A tap
plays a different move each time (hop, wiggle, stretch, bounce, spin, shake,
none repeating until all have played) and the meow is in the reader's language
first, then in others.

## The plugin's pages

translate.zolatau.com, zolatau.com/discord, zolatau.com/telegram and the
privacy page stand in the same world, with the same bar and footer. Their
panels (feature tiles, step cards, the comparison, the providers table, the
cards under "Good to know", command boxes) are frosted glass like the tiles on
the home page, in both themes, so the stars never show through text. The hero
of a platform page shows the same demo as the home page, with its kanji drawn in
a quiet outline behind it.
