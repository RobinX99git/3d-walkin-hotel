/* Linden Court Budapest — walk counter, parallax stops, booking mailto */
(function () {
  "use strict";

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Mobile nav */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("siteNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* Header turns solid once the walk is behind us */
  var header = document.querySelector(".site-header");
  var walk = document.getElementById("walk");
  function onScrollHeader() {
    if (!header || !walk) return;
    var pastWalk = window.scrollY > walk.offsetHeight - window.innerHeight * 0.55;
    header.classList.toggle("is-solid", pastWalk);
  }
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  /* Room links preselect the room in the booking form */
  var roomSelect = document.getElementById("roomSelect");
  document.querySelectorAll("[data-room]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (!roomSelect) return;
      var wanted = link.getAttribute("data-room");
      for (var i = 0; i < roomSelect.options.length; i++) {
        if (wanted.indexOf(roomSelect.options[i].text.split(" —")[0]) === 0) {
          roomSelect.selectedIndex = i;
          break;
        }
      }
    });
  });

  /* Booking form -> prefilled email (no fake confirmation) */
  var form = document.getElementById("bookForm");
  if (form) {
    var arrival = form.elements.arrival;
    var departure = form.elements.departure;
    var today = new Date();
    var iso = function (d) { return d.toISOString().slice(0, 10); };
    arrival.min = iso(today);
    arrival.addEventListener("change", function () {
      if (!arrival.value) return;
      var next = new Date(arrival.value + "T12:00:00");
      next.setDate(next.getDate() + 1);
      departure.min = iso(next);
      if (!departure.value || departure.value <= arrival.value) {
        departure.value = iso(next);
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var nights = "";
      if (data.get("arrival") && data.get("departure")) {
        var ms = new Date(data.get("departure")) - new Date(data.get("arrival"));
        var n = Math.round(ms / 86400000);
        if (n > 0) nights = " (" + n + (n === 1 ? " night" : " nights") + ")";
      }
      var subject = "Linden Court booking request — " + data.get("arrival") + " to " + data.get("departure");
      var body = [
        "Hello Linden Court,",
        "",
        "I would like to request a room:",
        "",
        "Name: " + data.get("name"),
        "Arrival: " + data.get("arrival"),
        "Departure: " + data.get("departure") + nights,
        "Room: " + data.get("room"),
        "Guests: " + data.get("guests"),
        "Notes: " + (data.get("notes") || "—"),
        "",
        "Please let me know if the room is available. Thank you!"
      ].join("\n");
      window.location.href =
        "mailto:stay@example.com?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
    });
  }

  /* Deterministic walk state: recomputed from scroll position on
     every scroll/resize, so returning to the top always resets
     the counter to 01 and the header to its walk state. */
  function syncWalkState() {
    var stopsEls = document.querySelectorAll(".stop");
    var mid = window.innerHeight * 0.55, current = stopsEls[0];
    stopsEls.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) current = s;
    });
    if (window.scrollY < 40) current = stopsEls[0];
    if (current && window.__setWalkStop) window.__setWalkStop(current);
    var meterEl = document.getElementById("walkMeter");
    var walkEl = document.getElementById("walk");
    if (meterEl && walkEl) {
      var wr = walkEl.getBoundingClientRect();
      meterEl.classList.toggle("is-hidden", wr.bottom < window.innerHeight * 0.35);
    }
  }
  window.addEventListener("scroll", syncWalkState, { passive: true });
  window.addEventListener("resize", syncWalkState);

  /* ---------- GSAP walk: counter + labels follow the scroll ---------- */
  var meter = document.getElementById("walkMeter");
  var meterNow = document.getElementById("meterNow");
  var meterFloor = document.getElementById("meterFloor");
  var meterLabel = document.getElementById("meterLabel");
  var meterFill = document.getElementById("meterFill");
  var dots = meter ? meter.querySelectorAll(".meter-dots li") : [];
  var stops = Array.prototype.slice.call(document.querySelectorAll(".stop"));
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var currentStopN = 0;
  function setStop(stop) {
    var n = parseInt(stop.getAttribute("data-stop"), 10);
    if (n === currentStopN) return;
    currentStopN = n;
    if (meterNow) meterNow.textContent = (n < 10 ? "0" : "") + n;
    if (meterFloor) meterFloor.textContent = stop.getAttribute("data-floor");
    if (meterLabel) meterLabel.textContent = stop.getAttribute("data-label");
    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === n - 1);
    });
    if (meter && window.gsap && !reduced) {
      gsap.fromTo(meterNow, { y: 8, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" });
      gsap.fromTo(meterLabel, { y: 6, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" });
    }
  }

  window.__setWalkStop = setStop;
  if (window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);

    /* Each stop: image drifts and settles as you arrive — the "move"
       that joins one stop to the next. Copy rises into place. */
    stops.forEach(function (stop, stopIndex) {
      var img = stop.querySelector(".stop-media img");
      var copy = stop.querySelector(".stop-copy");
      if (stopIndex === 0) gsap.fromTo(img,
        { scale: 1.16, yPercent: 2 },
        {
          scale: 1.04, yPercent: -3, ease: "none",
          scrollTrigger: { trigger: stop, start: "top top", end: "bottom top", scrub: true }
        });
      if (stopIndex > 0) gsap.fromTo(img,
        { scale: 1.14, yPercent: -3 },
        {
          scale: 1.02, yPercent: 3, ease: "none",
          scrollTrigger: { trigger: stop, start: "top bottom", end: "bottom top", scrub: true }
        });
      if (stopIndex > 0) gsap.fromTo(copy,
        { y: 56, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: stop, start: "top 62%" }
        });
      ScrollTrigger.create({
        trigger: stop,
        start: "top 55%",
        end: "bottom 55%",
        onEnter: function () { setStop(stop); },
        onEnterBack: function () { setStop(stop); }
      });
    });

    /* Hero photo mouse parallax (fine pointers only) */
    var heroStop = stops[0], heroImg = heroStop && heroStop.querySelector(".hero-photo-img");
    if (heroImg && window.matchMedia("(pointer: fine)").matches) {
      heroStop.addEventListener("pointermove", function (e) {
        gsap.to(heroImg, { x: (e.clientX / window.innerWidth - 0.5) * -18, duration: 0.9, ease: "power2.out", overwrite: "auto" });
      }, { passive: true });
    }

    /* Progress line across the whole walk */
    gsap.fromTo(meterFill,
      { width: "4%" },
      {
        width: "100%", ease: "none",
        scrollTrigger: { trigger: walk, start: "top top", end: "bottom bottom", scrub: 0.3 }
      });

    /* Meter retires once the walk ends */
    ScrollTrigger.create({
      trigger: walk,
      start: "top top",
      end: "bottom 65%",
      onLeave: function () { meter.classList.add("is-hidden"); },
      onEnterBack: function () { meter.classList.remove("is-hidden"); }
    });

    /* Gentle reveals for the content sections */
    gsap.utils.toArray(".reveal").forEach(function (el) {
      gsap.fromTo(el,
        { y: 42, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 86%" }
        });
    });
  } else {
    /* No GSAP or reduced motion: still keep counter + labels honest */
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setStop(entry.target);
        });
      }, { rootMargin: "-45% 0px -45% 0px" });
      stops.forEach(function (stop) { io.observe(stop); });

      var walkIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          meter.classList.toggle("is-hidden", !entry.isIntersecting);
        });
      }, { threshold: 0.02 });
      if (walk) walkIo.observe(walk);
    }
    if (meterFill) meterFill.style.width = "25%";
  }
  syncWalkState();
})();
