# Public / images

Place site images under **`public/images/`**. They are served from the site root as `/images/...`.

## Logo

The navbar and footer use the SVG logo in **`public/`**: **`soil2spoon_white.svg`**. The favicon in `index.html` also points to `/soil2spoon_white.svg`. Replace or update that file to change the logo. A light-background version is at `soil2spoon.svg`.

## Structure

- **`/` (public root)** — Logo SVGs: `soil2spoon.svg`, `soil2spoon_white.svg`
- **`/images/`** — Icons, banners, etc.
- **`/images/products/`** — Product photos (e.g. for `src/data/products.js`)
  - Example: `garlic-paste.jpg` → use as `/images/products/garlic-paste.jpg`

## Using local images in products

In `src/data/products.js`, replace Unsplash URLs with local paths:

```js
image: '/images/products/garlic-paste.jpg',
images: ['/images/products/garlic-paste.jpg', '/images/products/garlic-paste-2.jpg'],
```

Vite serves everything in `public/` at the root, so no import is needed for these paths.

## When using the backend (Admin)

When the app uses the backend (`VITE_API_URL` set), product images are set in the **Admin** panel (Add/Edit product). You can use either full URLs (e.g. Cloudinary, CDN) or paths like `/images/products/garlic-paste.jpg` that point to files in `public/images/`.

## Why product images might not show

1. **Check the path** — Local files must be in `public/images/products/`. Paths are relative to the site root, e.g. `/images/products/garlic-paste.jpg`.
2. **Check the filename** — If using static data in `src/data/products.js`, the app looks for the exact filenames you set. With the backend, use the image URL or path you entered in Admin.
3. **Restart the dev server** — After adding files to `public/`, restart `npm run dev` and refresh the page.
