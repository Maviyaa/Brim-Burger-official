# Locations globe

Land silhouette derived from Natural Earth 1:110m land polygons.
Source: https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson
Terms: https://www.naturalearthdata.com/about/terms-of-use/ (public domain).

`scripts/prepare-globe.cjs` samples equal-distance dots and writes the small local
`src/data/globe-land.json` dataset. No live map API, key or visitor location is used.
The globe displays the selected existing UK branch from `src/data/locations.ts`.
It is an overview; directions use the branch's existing Google Maps link.

UK close-up uses the more detailed Natural Earth 1:50m land polygons:
https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
The preparation script retains only UK-area dots and coast segments in the shipped
regional dataset. Source GeoJSON stays outside the public directory.
The curved connection between successive branch selections is a visual transition,
not a road route. Google Maps remains the destination for actual directions.
