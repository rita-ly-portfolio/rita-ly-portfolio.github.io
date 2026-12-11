# RITA LY — personal website

A hand-built static site. No frameworks, no build step, nothing to install.
Open any file, edit the text, save, refresh the browser.

## Files

| File | What it is |
|---|---|
| `index.html` | Home — About RITA + Experiences + the journey timeline |
| `marketing-intern-cp-all.html` | Sub-page: Marketing Intern, CP ALL (Cambodia) |
| `cfa-research-challenge.html` | Sub-page: CFA Research Challenge |
| `grab-cambodia.html` | Sub-page: Strategy Specialist, Grab Cambodia |
| `certifications.html` | Licenses & Certifications — the gold scroll-line of courses (edit the `cx-node` cards; they alternate `left` / `right`) |
| `volunteering.html` | Volunteering & Community — the heartbeat line of volunteer roles (edit the `vl-item` blocks, newest first) |
| `media/about/rita.jpg` | The portrait on the home page (web copy; your original `Rita-About Me Pic.jpg` is not uploaded) |
| `media/cp-all/` | Web-sized photos, thumbnails and videos for the CP ALL / 7-Eleven page |
| `CP All - 7 Eleven/` | Your original full-size files, one folder per category. Not uploaded (see `.gitignore`) |
| `media/cfa/` | Web-sized photos and video for the CFA Research Challenge page |
| `CFA/` | Your original CFA files. Not uploaded (see `.gitignore`) |
| `media/grab/` | Web-sized photo for the Grab page |
| `Grab/` | Your original Grab photo. Not uploaded (see `.gitignore`) |
| `media/certs/` | Institution logos for the Certifications page (from Wikimedia Commons; Accenture mark drawn by hand) |
| `media/vol/` | Everything on the Volunteering page: logos (Habitat, AIESEC and Aii official; CCSP cropped from its posters; CDL), `opol/` One Package One Life photo + videos, `ccsp/` CCSP poster designs + motion posts, the Aii fundraising photo |
| `One Package, One Life/`, `Committee for Community Service Program/` | Your original files. Not uploaded (see `.gitignore`) |
| `media/habitat/` | Web-sized photos and thumbnails shown in the Habitat card on the Volunteering page |
| `Habitat for Humanity Cambodia/` | Your original Habitat photos. Not uploaded (see `.gitignore`) |

Keep every file in the SAME folder. The pages link to each other by filename.

## Running it

Double-click `index.html`. That's it — it opens in your browser and works offline.

## The things you'll most likely want to change

All inside `index.html`:

- **Greetings in the intro** — the `greetings` list near the bottom, in the `<script>`.
  `SPEED` is how long each one shows, in milliseconds.
- **Colours** — the `:root` block at the very top. `--gold` is the accent.
  The block under it, `:root[data-theme="dark"]`, is the night version.
- **Timeline stops** — each one is an `<article class="tl-node left">` or `right`.
  They alternate down the page, so if you add one, flip the rest.
- **Photo size** — `.portrait { width: 220px }`.

## Going live

1. Create a free GitHub account
2. Install GitHub Desktop
3. Add this folder as a repository, commit, publish (leave it public)
4. On github.com: Settings -> Pages -> Branch: main -> Save
5. Two minutes later your site is at `https://YOURNAME.github.io/REPO/`

## Notes

- The YouTube video on the Grab page only plays on a real web address.
  Preview windows block embedded video.
- Everything respects "reduce motion" system settings.
