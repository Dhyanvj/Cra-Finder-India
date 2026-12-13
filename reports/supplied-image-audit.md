# Supplied vehicle image audit

13 December 2026. Reviewed all 118 PNGs in the project’s `images/` folder against the catalogue names and the visible vehicles. The manifest records the original filename and reviewed variant IDs. Photos illustrate the model. Some show a different trim or market specification.

- 112 supplied images matched 112 catalogue models and 122 active variants.
- 136 of 158 active variants have at least one image. This includes existing licensed photos. 22 active variants retain placeholders.
- The originals total 77.5 MiB. The 447 derived WebP files total 10.2 MiB. Responsive sizes include 160, 480 and 768 pixels where smaller than the source rendition, plus up to 1,280 pixels for the gallery.
- The supplied originals remain in `images/`, outside the static export. The gallery records user-supplied provenance. The project owner confirmed public redistribution rights for all 112 matched images. Original licence URLs were unavailable.

## Images held back

| Supplied filename           | Reason                                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bmw 5 series lwb .png`     | Shows the combustion BMW 5 Series LWB. Only the electric BMW i5 LWB is in the catalogue.                                                             |
| `kia karens .png`           | Shows the original Kia Carens. The catalogue lists the Carens Clavis and the Carens Clavis EV.                                                       |
| `porsche cayyene .png`      | Shows earlier Cayenne styling and apparent E-Hybrid brake hardware. The catalogue has a current base petrol Cayenne and a separate Cayenne Electric. |
| `renault kwid.png`          | Shows the early Renault Kwid front design. The catalogue lists the updated 2026 Evolution.                                                           |
| `tata tiago .png`           | Shows the older combustion Tiago fascia. The catalogue lists the 2026 facelift.                                                                      |
| `toyota urban cruiser .png` | Shows the earlier Brezza-based Toyota Urban Cruiser. The catalogue lists the Hyryder, Taisor and Ebella separately.                                  |

The Honda City photo shows the e:HEV badge and applies to the hybrid. The supplied Maserati Grecale photo applies to the petrol entry. The supplied BMW i7 and Lexus ES 350h images match the current model images, and their catalogue entries use illustrative captions. [BMW i7 exterior gallery](https://www.carwale.com/bmw-cars/i7/images/) · [Lexus ES 350h exterior gallery](https://www.carwale.com/lexus-cars/es-350h/images/outerview/)

The older Renault Kwid and petrol Tata Tiago images were checked against the current designs. [Renault Kwid update](https://cdn.group.renault.com/ren/in/pressrelease2026/july/Renault-India-Makes-First-Car-Ownership-Simpler-with-New-Kwid.pdf.asset.pdf/1783504989277.pdf) · [Tata Tiago model comparison](https://www.autocarindia.com/auto-features-amp/tata-tiago-new-vs-old-differences-and-similarities-explained-440558)

## Active variants still missing photos

- Honda Elevate · SV petrol
- Skoda Kodiaq RS · RS
- Maruti Invicto · Strong hybrid
- Tata Curvv EV · 55 kWh
- BMW i5 LWB · eDrive35L M Sport
- Tata Tiago · Smart Petrol MT
- Renault Kwid · Evolution 1.0 MT
- Honda City · SV Petrol MT
- BYD Atto 3 · Dynamic 49.92 kWh
- Kia Carens Clavis · HTE 1.5 Petrol MT 7S
- Tata Nexon EV · Creative Plus 30 kWh
- Tata Harrier EV · Adventure RWD 65 kWh No Charger
- Mahindra XUV 3XO EV · AX5 39.4 kWh No Charger
- Toyota Urban Cruiser Taisor · E 1.2 Petrol MT
- Hyundai i20 N Line · N6 1.0 Turbo Petrol MT
- Hyundai Venue N Line · N6 1.0 Turbo Petrol DCT
- Porsche Cayenne Electric · AWD Standard 113 kWh
- Porsche Cayenne · 3.0 V6 Turbo AWD Tiptronic
- Aston Martin Vantage · 4.0 V8 Twin Turbo Coupe
- Maserati Grecale · Folgore 105 kWh AWD
- MG Hector Plus · Sharp Pro 1.5 Turbo Petrol MT 7S
- Tata Sierra EV · Pure RWD 63 kWh No Charger

## Archived variants still missing photos

- Skoda Kodiaq · Base
- Volvo XC40 · B4 Ultimate (mild hybrid)
- Audi Q3 · Base petrol
- Hyundai Ioniq 5 · 72.6 kWh
- BMW i4 · eDrive35 M Sport

See the [asset manifest](../public/assets-manifest.json) for attribution and applicability. The [generated audit](data-quality.json) records variant identifiers and coverage.

## Verification

- The importer verified each asset’s applicability, file format, dimensions and responsive aspect ratio. The static preview served all 447 supplied WebP files. The raw PNGs stayed outside the export.
- Checked all 165 static detail pages against the shared photo data. The correct lead image appeared on 138 pages across active and archived variants. The other 27 showed the placeholder.
- Visually reviewed rendered catalogue, comparison, detail and recommendation views at representative phone, tablet, laptop and desktop widths. The image containers preserve the original proportions and fit the whole image.
- The first catalogue cards ship with their images. The rest of the shared photo metadata loads on demand during browsing, comparison or the finder. This reduced the uncompressed catalogue HTML from about 380 KiB to 280 KiB during the integration.
- All 72 unit and integration tests passed. Playwright passed 74 browser tests with 10 profile-specific skips across desktop Chromium, Firefox and WebKit and Android, iPhone and iPad emulations. The production build, data validation, lint, formatting and TypeScript checks passed.
- Confirmed the supplied Hyryder image and the existing licensed image share one gallery. The three-vehicle comparison preview had no horizontal overflow or automated axe violations at 320 px in either theme.

Local Lighthouse mobile diagnostics used the 412 × 823 px simulated device and network profile with Chrome.

| Route                | Performance | Accessibility | Largest contentful paint |
| -------------------- | ----------: | ------------: | -----------------------: |
| Explore Cars         |          95 |           100 |                   2.40 s |
| Finder               |          96 |           100 |                   2.25 s |
| Tata Punch EV detail |         100 |           100 |                   1.65 s |
