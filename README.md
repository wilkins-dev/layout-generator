# Layout generator

Simple Sizelabs layout concept generator for sales conversations.

It lets a user assemble modules such as:

- In-feed conveyors
- Processing conveyors
- Weight checkers
- Parcel dimensioners
- Pallet dimensioners
- Barcode readers
- Outfeed / exit conveyors
- Sorters, including lane notation such as `4x4`

The app generates a sketch-style sales drawing with:

- Plan / top view
- Side view
- Front / exit-end view
- Dimension callouts in feet
- Notes / features
- SVG export
- PNG export

## Run locally

No build step is required.

```bash
cd "Layout generator"
python3 -m http.server 5173
```

Open:

```text
http://localhost:5173
```

You can also open `index.html` directly in a browser.

## Current status

This is a first functional prototype. It is intended for sales concept images, not engineering drawings.
