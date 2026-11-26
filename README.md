# KaBhumM!!! — Water as Mirror · Virtual Experience (parallax site)

Open with a local server (video + image sequence need http, not file://):

    cd website
    python -m http.server 8000      # then visit http://localhost:8000

No build step and no libraries — plain HTML/CSS/JS (`index.html`, `css/style.css`, `js/main.js`).

## Structure (sitemap)
1. **Water as Mirror** — landing: 3-sec loop (`assets/video/loop.mp4`, first 3 s of *Main Edit.mp4*), heading, ENTER.
   ENTER unlocks a scroll-scrubbed image sequence (`assets/seq/f_0001–0475.webp`, rest of *Main Edit.mp4* at 12 fps).
   When the last frame is reached the page continues into The Crisis.
2. **The Crisis** — Kadal · Kayal · Kandal
3. **Art for Coastal Commons** — Welcome to Kochi (Hariharan S.), Why Aazhi/Azhi/Azhal, curator, artist marquee
4. **The Virtual Exhibition** — six encounter rooms → artwork modal (Image / Artist / Title / Size / Listen · Watch · Explore)
5. **The Water Leaves Evidence** — horizontal: intro | Who watches the Water? | Where does it Go? | Seasight
6. **The Sandbox**
7. **Grief** — horizontal: Grief | Where do we Go?

## Placeholders to replace
- `js/main.js` → `rooms` array: real artwork data per room (artist, title, size, media).
- Tidal calendar (5.1): sample entries generated in `main.js` — replace with scans/real observations.
- Flood map (5.2): illustrative SVG layers in `index.html` (`#floodMap .layer`) — swap for real map layers.
- Seasight (5.3): sample chart data in `main.js`.
- Catalogue button opens a placeholder — connect to the flipbook.

## Re-generating the image sequence
    ffmpeg -ss 3 -i "Main Edit.mp4" -to 39.6 -an -vf "fps=12,scale=1280:-2" -c:v libwebp -quality 62 assets/seq/f_%04d.webp
If the frame count changes, update `FRAMES` at the top of `js/main.js`.
