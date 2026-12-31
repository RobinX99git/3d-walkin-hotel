# Linden Court Budapest — Boutique Apartment House

A scroll-driven walk-in website for a fictional boutique hotel in Budapest's
District VII. The entrance stop is a real-time Three.js scene: the house
itself, built from boxes at dusk — ivory plaster volumes, forest-green hip
roofs, brass details and lit windows — turning slowly, answering the cursor,
and rising/turning further as you scroll away from it. Scrolling then walks
the visitor through four stops — street entrance, lobby and courtyard, a
quiet third-floor room, and the rooftop
terrace over the Danube — while a fixed counter (01 / 04), floor label and
progress line follow the journey. Below the walk: rooms with Ft/night rates,
house amenities, breakfast, check-in details, and a booking request form
that opens a prefilled email.

**Live placeholder:** https://robinx99git.github.io/3d-walkin-hotel/

## Run locally

```bash
cd 3d-walkin-hotel
python3 -m http.server 8000
# open http://localhost:8000
```

## Structure

- `index.html` — page content and structure
- `css/style.css` — all styling, including the mobile layout and the
  Three.js hero stage/fallback states
- `js/main.js` — GSAP ScrollTrigger walk (counter, labels, parallax stops),
  mobile nav, and the booking form's mailto builder
- `js/three-hero.js` — the Three.js entrance scene (ES module; Three.js
  0.160.0 pinned on jsDelivr). Procedural canvas textures (plaster,
  stone, roof tiles, cobblestones, window interiors, door) with
  bump, recessed emissive windows, balconies, dormers, bare linden
  trees, street lamps and fogged neighbours; ACES tone mapping,
  soft shadows, dusk hemisphere/directional/point lighting.
  Restart-safe: scrolling back to the hero always revives the canvas. Slow idle rotation, scroll-linked
  rotation and camera rise, and mouse parallax; framing adapts so the house
  sits right of the headline on wide screens and centred above the copy on
  phones.

## Notes

- Linden Court, its address, prices and contact details are fictional and
  illustrative; the footer says so on the page.
- Booking uses a `mailto:` placeholder (`stay@example.com`) — swap in a real
  inbox or booking engine before using this for an actual property. The form
  never claims a room is booked; it only prepares an email.
- Photography is hotlinked from Unsplash (images.unsplash.com).
- Animation respects `prefers-reduced-motion` (the 3D scene renders one
  still frame), and the counter still updates without GSAP via
  IntersectionObserver.
- The 3D hero pauses when scrolled off-screen or the tab is hidden, caps
  pixel ratio at 1.75, resizes with its container, and falls back to a real
  Budapest Danube photograph if WebGL or the Three.js CDN module is unavailable —
  the photo only fades out after the scene's first frame renders.
