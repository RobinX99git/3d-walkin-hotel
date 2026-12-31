# Linden Court Budapest — Boutique Apartment House

A scroll-driven walk-in website for a fictional boutique hotel in Budapest's
District VII. The entrance stop is a real photograph of a grand historic
Budapest facade (Gresham Palace) with cinematic scroll parallax/zoom and
mouse parallax (CSS/GSAP only — no 3D). Scrolling walks the visitor through
four stops — street entrance, lobby and courtyard, a quiet third-floor
room, and the rooftop terrace over the Danube — while a fixed counter
(01 / 04), floor label and progress line follow the journey. Below the
walk: rooms with Ft/night rates, house amenities, breakfast, check-in
details, and a booking request form that opens a prefilled email.

**Live:** https://robinx99git.github.io/3d-walkin-hotel/

## Run locally

```bash
cd 3d-walkin-hotel
python3 -m http.server 8000
# open http://localhost:8000
```

## Structure

- `index.html` — page content and structure
- `css/style.css` — all styling, including the mobile layout and hero photo treatment
- `js/main.js` — GSAP ScrollTrigger walk (counter, labels, parallax stops,
  hero photo zoom/mouse parallax), mobile nav, booking mailto builder

## Notes

- Linden Court, its address, prices and contact details are fictional and
  illustrative; the footer says so on the page.
- Booking uses a `mailto:` placeholder (`stay@example.com`).
- Photography via Unsplash; hero facade: "Gresham palota.jpg" by
  michael clarke stuff, CC BY-SA 2.0, via Wikimedia Commons.
- Animation respects `prefers-reduced-motion`; the counter still updates
  without GSAP via IntersectionObserver.
