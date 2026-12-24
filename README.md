# RITA LY — personal website

A hand-built static site. No frameworks, no build step, nothing to install.
Open any file, edit the text, save, refresh the browser.

## Files

| File | What it is |
|---|---|
| `index.html` | Home: the 3-second greeting written in eight languages with your logo beside it, and the opening curtain, About Rita, then Professional Experiences: the perspective and My Professional Journey (oldest first, a photograph beside each story), then Volunteering & Community, then Licenses & Certifications, all in one scroll |
| `grab-cambodia.html` | Strategy Specialist, Grab Cambodia (the only page that uses Grab green) |
| `cfa-research-challenge.html` | CFA Research Challenge |
| `marketing-intern-cp-all.html` | Marketing Intern, CP ALL (Cambodia) — 7-Eleven Cambodia: TikTok videos and all 62 posts, grouped in ten categories |
| `bookshelf.html` | My Bookshelf: your reading photo and words, then three rows of book covers, each with its number of books beside the title. It follows Goodreads by itself (see "My Bookshelf" below) |
| `travels.html` | My Travels & Arts: the world map fills the screen, your places are listed on the left, your own photographs of the place chosen fill the right (see "My Travels & Arts" below) |
| `certifications.html` | Only sends old links to the Certifications section of the home page |
| `volunteering.html` | Only sends old links to the Volunteering section of the home page |
| `assets/css/site.css` | The one stylesheet every page uses: colours, fonts, spacing and layout |
| `assets/js/site.js` | The one script every page uses: greeting and curtains, menu, dark mode, the timelines with their moving markers (the little Rita, the black car, the star, the heart), films and their subtitles, the mouse dot, the next-chapter prompt, photo viewer |
| `assets/js/little-rita.js` | The little Rita who walks the Professional Journey. The chauffeur stands on the same skeleton |
| `assets/js/chauffeur.js` | The chauffeur on the Grab page: opens the car door, drives, says thank you and waves goodbye |
| `assets/js/bookshelf.js` | My Bookshelf: sliding the rows, asking for the newest books while the page is open, and the note "This bookshelf was last updated … ago" |
| `assets/js/book.js` | The little book with turning pages on the card "Next chapter: My Bookshelf" (Home) |
| `assets/js/globe.js` | The little turning Earth with its plane on the card "Next chapter: My Travels & Arts" (Bookshelf). `tools/globe_land.py` writes the continents into it |
| `assets/js/travels.js` | My Travels & Arts: the opening (the whole world, the plane naming every place in the order of the list, then the photographs coming in), the label under the mouse, a press on a place (the map flies in, the country wears its flag, its photographs appear), the menu folding into one round button |
| `media/map/` | One small file per country on the map (and per city in Cambodia and the US): its region drawn in fine detail, used when the map flies in. `flags.js` holds the national flags. Made by `tools/travels_map.py` |
| `assets/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` | The RLy icon in the browser tab and on an iPhone home screen |
| `media/optimized/` | **Every photo and design the pages show.** Made from your originals by `tools/optimize_images.py`: each picture in several widths, as AVIF (small and very sharp) plus a JPEG backup for older browsers. The browser picks the one file that suits the screen. Photographs use the highest quality setting (95 of 100, full colour detail). Small timeline logos are in `media/optimized/logos/` |
| `media/cp-all/`, `media/cfa/`, `media/vol/` | The videos (and their still "poster" frames) still live here |
| `media/certs/`, `media/vol/` | The logos that are drawings (`.svg`: Penn, Cambridge, Yale, Google, Accenture, Habitat, AIESEC) — sharp at any size, so they were left as they are |
| `Portfolio Pics Orginals/` | All your original full-size photos, videos and logos. Kept on this Mac only, not uploaded (see `.gitignore`). Never changed — the optimized copies are made from them |
| `tools/optimize_images.py` | The picture-making tool (stays on this Mac, like the originals). It only ever writes into `media/optimized/` |
| `tools/logo-sources/` | The larger originals of four small logos (AUPP, CMU, AII, CCSP), used by the picture-making tool (stays on this Mac) |
| `tools/preview.py` | Starts the full preview on this Mac (see "Looking at it on your Mac" below) |
| `tools/website_date.py` | Sets the date in "Website last updated on …" at the bottom of every page |
| `tools/bookshelf_save.py` | Refreshes the copy of the books saved inside `bookshelf.html` |
| `tools/travels_map.py` | Draws the world map of `travels.html` from the list of places on that page (stays on this Mac; its map data is in `tools/map-data/`). It also runs `tools/travels_flags.py`, which draws the national flags: a new country needs its flag there, without one it stays gold |
| `tools/travels_photos.py` | The photographs of `travels.html`: which ones, in what order, their descriptions and the words under the art; writes them into the page (stays on this Mac) |

Keep every file where it is. The pages link to each other, and to `assets/` and `media/`, by these names.

## Adding or replacing a photo

1. Put the full-size original in `Portfolio Pics Orginals/` (any size; iPhone `.HEIC` is fine).
2. Add one line for it to the `PICTURES` list in `tools/optimize_images.py`, then in Terminal (in this folder) run
   `python3 tools/optimize_images.py`. It makes the sizes in `media/optimized/` and never touches your original.
3. `python3 tools/optimize_images.py --snippet <name>` prints the HTML to paste into the page.

The tool keeps each photo's own colours exactly (no filters, no brightness or colour changes), turns it the
right way up, never enlarges it past its real size, and leaves out GPS location and other private data.

## Looking at it on your Mac

- **Quick look:** double-click `index.html`. Everything works except the YouTube films on the Grab page
  (YouTube refuses to play inside a file opened from the disk), so that page shows a "watch on YouTube" card instead.
- **Full preview, exactly like the real website:** open Terminal and paste these two lines:

  ```
  cd "$HOME/Library/Mobile Documents/com~apple~CloudDocs/RIta's Personal/rita-ly-portfolio github website"
  python3 tools/preview.py
  ```

  Then open <http://localhost:8000> in your browser. To stop it, click the Terminal window and press `Control` + `C`.
  (The older command `python3 -m http.server 8000 --bind 127.0.0.1` works too, but on pages with many
  pictures it now and then drops one while loading — a limit of that simple program, not of the website.
  If you use it and a picture is missing, refresh the page.)

## The things you'll most likely want to change

- **Words on a page** — edit them directly in that page's `.html` file.
- **Greeting** — the `GREETINGS` list in part 4 of `assets/js/site.js` holds the words, their order and timing. Type a new
  word there to change it.
- **Colours** — section 1 of `assets/css/site.css`: the light colours, then the dark ones
  (`:root[data-theme="dark"]`), then Grab green (`body.theme-grab`). `--gold` is the accent.
- **Typeface** — Literata for everything (the `--font` line in section 1 of `site.css`), in weights 300 to 700. The
  RLy monogram alone keeps Cormorant Garamond. Khmer and Thai words use Noto Serif, because Literata has no such letters.
- **My Professional Journey** (the timeline) — in `index.html`, oldest first. A year is a `<div class="j-year" data-stop>`; a stop with a
  photograph is an `<article class="j-photo photo-left|photo-right" data-stop>`; a short stop without one is an
  `<article class="j-item left|right" data-stop>`; the two degrees share one `<section class="j-dual">`. The marks on the
  line are Education (cap), Experience (briefcase) and Award (trophy). Pressing a photo opens it large.
  Grab, Certifications and Volunteering use the same idea (`g-item`, `c-item`, `v-item`). The line,
  its gold fill and the little marker are drawn by `site.js` through every `data-stop`.
- **The end of each page** — the `<nav class="chapter-end">` block: "previous" on the left, the next chapter
  on the right. The prompt that appears in the bottom-right corner copies the next-chapter link by itself.
  The reading order is Home → Marketing Intern → CFA → Grab → Volunteering and Certifications (on Home) → Bookshelf → Travels & Arts (the last page).
- **CP ALL photos** — ten `<section class="photo-group">` blocks, one per category, all shown. If you add a photo, also
  update the number in the group's title and in the tag at the top.
- **Space between sections** — two lines in section 1 of `site.css`: `--gap-section` and `--gap-block`.
  A design that is not square carries `show-whole`, so its tile shows all of it instead of cutting the edges.
- **Logo, menu and footer** — they are repeated at the top and bottom of every page. If you change one, change all six (Home, Marketing Intern, CFA, Grab, Bookshelf, Travels & Arts).
  On Travels & Arts the footer's two lines stand in one row at the bottom of the first screen, so nobody needs to scroll for them.

## My Bookshelf

- You change nothing here: add, finish or rate a book on Goodreads, and the page follows, usually within the hour.
- A small separate GitHub project, `bookshelf-data`, reads the shelves twice an hour and keeps the list and the covers.
  It cannot touch this website, so it never clashes with publishing. GitHub runs it for free because it is public.
- The page asks for the newest list when it is opened, every five minutes while it stays open, and when a reader comes back to it.
- "This bookshelf was last updated 12 minutes ago", above the rows at the right, counts from the last time Goodreads was read, new books or not.
- `bookshelf.html` also holds a saved copy of the books, shown whenever the newest list cannot be reached.
  `python3 tools/bookshelf_save.py` refreshes that copy; run it before publishing the website.

## My Travels & Arts

- On a computer the world map fills the screen and stays while you scroll. Your places are on the left, listed like the menu;
  the photographs of the place chosen are on the right. Pressing a city (in the list or on the map) flies the map there and shows its photographs.
  The menu of the other pages folds into one round button ("Menu") at the top right; it drops down under the mouse and stays until the mouse has clearly left it.
  A country the map has flown into wears its national flag; on the whole world the countries stay gold.
  On phones: the title, the map, the places in a row, then the photographs.
- **Your photographs** stay in `Portfolio Pics Orginals/Travels & Arts/<city>/` (never changed, never uploaded). You number the files 1, 2, 3… in the order
  you want; a folder inside a city becomes a small titled group after them. The website's list of that order, the short
  descriptions and the words under the two Seattle art series are written in `tools/travels_photos.py`. After adding or moving a photo, in Terminal,
  in this folder: `python3 tools/optimize_images.py` (makes the web copies, takes a while) then `python3 tools/travels_photos.py` (puts them on the page).
- **The places** are written in `travels.html`, in the list on the left. To add a town, copy a town line, change the name, its `data-city` and leave its
  position empty (`data-at=""`); to add a country, copy a whole country. Then `python3 tools/travels_map.py`: it finds the position, draws the map again
  and counts the countries and towns. A new town also needs its own city in `tools/travels_photos.py`. To change the order, change it in both places and run both tools.
- The map is centred on the Pacific (Asia on the left, the United States on the right). The map is the free Natural Earth map (public domain).

## The two dates

- **"Website last updated on …"**, at the bottom of every page, is the day the website itself was last changed and published.
  It is set by hand, with `python3 tools/website_date.py`, as the last step before publishing. Nothing else changes it.
- **"This bookshelf was last updated …"**, on the Bookshelf page only, runs by itself and never touches the other one.

## Notes

- The YouTube films on the Grab page only play on a real web address (or the full preview above).
- The greeting plays once per visit. "Say hello again" at the foot of the home page plays it again.
- Moving from page to page, the old page goes softly out of focus as it fades and the next one comes into focus (under a second), as on the first version of the site.
- Everything respects the "reduce motion" setting on your device: no greeting, no curtains, no moving markers, everything shown at once.
- Dark by default; the sun button switches to light, and each browser remembers the choice once it is pressed.
- Paragraphs are black on the light page and white on the dark one (`--ink-2`); grey (`--muted`) is only for short lines: dates, labels, captions.
