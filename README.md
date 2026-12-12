# गारो · gaaro

![गारो on a 390 px phone: a 10 × 9 ft, 9" wall with one door gives ८६३ bricks, २ bags of cement and १४ cft sand](docs/screenshot.png)

**For the mistri and small thekedar who works out bricks, cement and sand on a cigarette packet — and the house owner who wants to see the working.**

गारो, प्लास्टर र ढलानको सामान हिसाब — फिट-इन्चमा, 3D मा हेरेर, घरधनीलाई पठाउनुहोस्।

## The daily loop

1. Open the app — it opens straight on **गारो** (wall).
2. Type length and height in **feet + inches** (or switch to metres).
3. Tap a thickness: **४"**, **९"** or **१४"**.
4. Tap **ढोका / झ्याल** presets to cut doors and windows out (tap the row to change its size).
5. Bricks, cement bags, sand (cft and tipper) and the cost appear as you type. Tap **साइटमा थप्नुहोस्** — the site keeps every wall, plaster and slab with one total.
6. Labour is by the day, or ठेक्का — per sq ft or per 1000 bricks — chosen per site.
7. **3D मा हेर्नुहोस्** shows exactly that wall: openings cut out, courses to scale (English bond for 9" and 14"), dimension lines, and chips with the length × height, number of courses and brick count. Tap a brick and its course lights up so the owner can count it.
8. **कोटेशन बनाउनुहोस्** makes a लागत इस्टिमेट image: your name and phone on top, BS date, each wall drawn with dimensions, itemised रु, material and labour totals, how long the rates hold (15 days), the basis and what is not included. One tap sends it to WhatsApp/Viber, or print it.

| Estimate image | 3D wall, one course lit |
|---|---|
| ![estimate image](docs/quote-image.png) | ![3D wall](docs/wall-3d.png) |

## Install it on the home screen

Open the site in Chrome on the phone, open the ⋮ menu and tap **Add to Home screen** (Install app). After the first visit it works with no internet.

## How it works

- Bricks = net wall area × (thickness + joint) ÷ the volume one brick takes with its mortar, (230+10)×(110+10)×(55+10) mm by default. No brick counts are hardcoded.
- Mortar = built wall volume (net area × thickness) − brick volume, × 1.33 for dry volume, split 1 : x into cement and sand; one 50 kg bag = 50 ÷ 1440 = 0.0347 m³. Concrete uses 1.54 and the chosen mix.
- Every one of those numbers is on the **मान्यता** screen, editable, with where it comes from ("सामान्य प्रचलन" — common practice; no standard is cited because none was checked).
- Rates are yours: brick per piece, cement per bag, sand and aggregate per tipper or per cft, labour per day or by ठेक्का. Each line is rounded to whole rupees.
- three.js loads only when you open 3D; phones without WebGL get a front elevation drawn in SVG.

अनुमान मात्र — संरचनाको लागि इन्जिनियरसँग सल्लाह गर्नुहोस्। There is no rebar or structural design here.

## Privacy

Everything — sites, rates, your name — stays on the phone (IndexedDB). Nothing is sent anywhere. **साइट → ब्याकअप** saves a JSON file or a text code (with a QR when it is small) so you can move to a new phone.

## Develop

```sh
npm ci
npm test            # vitest: estimator fixtures, units, BS dates, i18n keys, layout, quote, backup
npm run build
npm run preview     # http://localhost:4185
npm run smoke       # puppeteer-core + system Chrome at 390×844 (needs a build)
VW=360 VH=800 npm run smoke
```

MIT licence.
