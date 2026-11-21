+++
title = "Motion and feedback"
description = "Soft landings, a slight spring, layout that never reflows mid-animation, and a promise to stand still when asked."
weight = 20
+++

## Three curves

| Token | Curve | For |
|---|---|---|
| `motion.ease.out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Things that arrive: a soft landing |
| `motion.ease.in` | `cubic-bezier(0.55, 0, 1, 0.45)` | Things that leave |
| `motion.ease.spring` | `cubic-bezier(0.34, 1.4, 0.64, 1)` | Things that pop: a slight overshoot |

Durations are `fast` (160 ms) for hover and focus, `base` (280 ms) for panels and indicators, and `slow` (420 ms) for layout, such as the sidebar collapsing. Leaving is always quicker than arriving: the palette pops in over 280 ms and is gone in 160.

## Primitives

The foundation defines four keyframe animations and a class for each:

| Class | Motion |
|---|---|
| `.ws-rise-in` | Fades in and rises 8 px |
| `.ws-pop-in` | Fades in, rises 6 px and scales up from 0.97, with the spring |
| `.ws-fade-in` | Fades in |
| `.ws-grow-y` | Grows downwards from 60 % height |

They read their delay from `--ws-stagger`. Put `data-ws-stagger` on a container inside the shell (or call `stagger(container)`) and its children cascade in 30 ms apart, capped near 190 ms so long lists never keep anyone waiting. Page content rises in when a page opens.

## Layout never reflows mid-animation

When the sidebar collapses, only its column animates. Its contents keep their full width and slide a little to the side as they fade, so text does not rewrap thirty times on the way out. The title bar's leading area is built on the same grid columns, so it follows the sidebar exactly. Both are tested frame by frame.

## Things that glide

- **Between pages.** In a multi-page app (server-rendered, LiveView dead views, a static site like this one), the shell opts in to cross-document view transitions. The title bar, rail and sidebar stay still; the page content hands over with a quick fade and rises in; the current rail app and the current sidebar link glide to their new places with the spring. Browsers without view transitions simply navigate. To opt out, put `@view-transition { navigation: none; }` in your own CSS.
- **Switching apps in place.** `rail.setActive(id)` uses a same-document view transition, so the indicator travels from the old app to the new one.
- **The palette's selection.** One highlight glides from entry to entry, with the keyboard or the pointer. When the results change, the panel eases to its new height instead of snapping, and on open the first entries cascade in.
- **The composer.** As lines are added or removed, its top edge rises and settles over 160 ms; the caret line never leaves view. The send button rests slightly smaller while there is nothing to send and springs up when there is.

## Feedback

- Hover and focus changes glide over the fast duration.
- A pressed button gives a little: it scales to 0.97.
- Anything waiting on a server says so at once: set `aria-busy="true"` and it gets a progress cursor; buttons and forms also turn muted. The composer does this itself when it posts a real form.
- Keyboard focus is always visible as a 2 px ring with a 2 px offset; a mouse click on a button draws no ring. Text fields show focus with a soft accent outline.

## Reduced motion

With *reduce motion* turned on in the operating system, every animation and transition in the page collapses to about 1 ms, delays drop to zero, page-to-page view transitions are switched off, and the script-driven motion (the palette's height, the composer's growth, the rail's view transition) is skipped. State still changes; it just does not travel. This rule sits in a cascade layer and uses `!important`, which makes it outrank every later layer and all unlayered styles, so a project's own CSS cannot accidentally undo it.
