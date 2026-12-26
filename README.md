# Dhaar: camps on the ridge

The website of a tent-camping service around Chakrata, Uttarakhand. Tents, bedding and food are pitched for the guest at scouted viewpoints, for a fraction of a resort room.

This is a static site. There is no backend, no payments and the booking form does not send anything yet.

"Dhaar" (धार, Pahadi for a ridge) is a working name. To change it, search the project for `dhaar` and `Dhaar`.

## Run it

```bash
npm install
npm run dev      # local server with live reload
npm run build    # production build into dist/
npm run preview  # serve the production build
```

## Where things live

| File | What is in it |
| --- | --- |
| `src/data.js` | Everything likely to change: prices, the six spots, seasons, steps, kit list, FAQs, photo credits |
| `index.html` | Page structure and the fixed copy for each section |
| `src/styles.css` | All styling. Colours for each time of day are at the top |
| `src/main.js` | Animation and behaviour for every section |
| `src/ambient.js` | The weather canvas: snow, dust, embers, stars, petals, rain, leaves |
| `src/map.js` | The spot map. Pins use each spot's real latitude and longitude; the contour lines are a sketch |
| `src/door.js` | The tent door in the hero: cloth, zip teeth and the slider with its pull |
| `src/range.js` | The footer view (WebGL): relights the photo, draws the ice letters, the falling snow and the snow that settles |
| `src/sun.js` | Works out first light and sunrise at Chakrata for any date |
| `public/media` | Photos and video clips, already graded and compressed |
| `scripts/build-media.sh` | How the media was made from the source files (ffmpeg and cwebp) |
| `scripts/build-footer.py` | Traces the ridge in the footer photograph and makes its masks |
| `scripts/shoot.mjs` | Takes screenshots of the running site at chosen scroll positions |
| `scripts/retry-check.mjs` | Drops one picture request on purpose and checks that the page fetches it again |

## How the page is put together

The page is one day at camp. Each section has a time of day, the background colour travels with it, and the small clock in the nav follows your scroll.

1. 6:40 am. You are inside the tent. The zip runs up the door and the flaps open on the valley.
2. 8:15 am. The idea and the price, with a calculator against a resort room.
3. 12:10 pm. Six spots on a map that follows the list as you scroll, each with a short looping film of three shots.
4. 2:00 pm. Seasons. Picking one changes the weather on the page.
5. 4:30 pm. How it works and what is included.
6. 5:40 pm. Fire and food.
7. 9:00 pm. The night sky.
8. 6:40 am, next morning. Booking form and questions.
9. A few minutes before sunrise. The footer: first light on the real range above Chakrata, with the name in ice between the peaks and the near ridge, and snow settling on it. The time of the next first light and sunrise is worked out for the day of the visit.

Visitors who ask their device for reduced motion get the same page without the animation.

## Before this goes live

These are placeholders or assumptions, and need the team's decision:

- **Prices.** ₹349 a person a night, ₹150 more with meals. Set in `PRICING` in `src/data.js`.
- **What is included.** The kit list, the toilet tent, the camp host and the meals are a reasonable guess at the offer, not a confirmed one.
- **Photos and clips.** Almost everything you see is stock. The camp photographs are from other places, and so are the films in "Pick your view" (three stock shots for each spot): none of them was filmed at the spot it sits beside. They set the mood and should be replaced with the team's own pictures and footage of each place before launch. The one real picture of the area is the Himalayan range, used in the autumn panel and the footer.
- **Permissions.** The copy says camps are set up only where camping is permitted and that forest permits are arranged. That has to be true before launch. See "Rules worth knowing" below.
- **Contact details.** There is no phone number, WhatsApp link or Instagram handle yet.

## Rules worth knowing

Found while fact-checking the copy in December 2026. Treat these as leads to confirm with the authorities, not as legal advice.

- **Cantonment.** Chakrata is a military cantonment and access for foreign nationals is restricted. The site says Indian nationals only, with photo ID.
- **Forest land.** Camping or lighting a fire in a reserved forest needs Forest Department permission (Indian Forest Act, section 26). Deoban has a permit barrier on the road; Kanasar and Mundali rest houses are booked through the forest division.
- **Meadows.** A 2018 Uttarakhand High Court order banned overnight stays on alpine meadows (bugyals), and Moila Top is listed as one. News reports say the Supreme Court set that ban aside in July 2026, while keeping the rule that nothing permanent may be built on a meadow. The site therefore says the Budher camp sits in the trees below the meadow. Confirm the current position with the Chakrata forest division before advertising it.
- **Fire season.** Uttarakhand's forest-fire season runs from 15 February to 15 June. Open fires at forest spots may not be allowed then, which is why the copy promises a bonfire only where fires are allowed.
- **Registration.** Uttarakhand Tourism registers tent-camp businesses.
- **The price comparison.** In-season resort rooms at ₹3,000 to ₹4,500 and existing camps from ₹1,500 a person come from travel listings and vary by date. Budget hotel rooms are listed at ₹1,000 to ₹2,200, which is why the calculator says "resort" and not "hotel".
- **Distances and heights** differ between sources. The figures in `src/data.js` use the Uttarakhand Tourism or Outlook Traveller numbers where they exist, and map elevation data where they do not (Chilmiri Neck, Lokhandi, Kanasar).

## Deploying

Pushing to `main` builds the site and publishes it to GitHub Pages (see `.github/workflows/deploy.yml`).

To put it on Vercel instead: import the repository at vercel.com/new. Vercel detects Vite on its own; no settings need changing. If the address changes, update the two `og:` URLs near the top of `index.html` so link previews keep working.
