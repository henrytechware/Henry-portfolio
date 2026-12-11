# Henry — Personal Portfolio Website

A responsive, static personal portfolio website built with plain HTML, CSS, and JavaScript. No backend, database, login, package manager, or build step is required.

## Files

- `index.html` — page content and sections
- `styles.css` — layout, colors, responsive styling, and animations
- `script.js` — mobile navigation, photo viewer, and current year
- `assets/images/` — place your own photos here

## Add your own pictures

Copy your photos into `assets/images/` and use these filenames:

- `profile.jpg` — profile portrait (homepage and gallery)
- `school.jpg` — UNIZIK / campus photo
- `hobby.jpg` — sports, table tennis, or another hobby
- `technology.jpg` — coding, web development, or technology

JPG, PNG, and WebP are supported. If you use a different filename or extension, update the matching `src` in `index.html`. The website displays a designed placeholder until a matching image is available.

For best results:
- Profile portrait: vertical photo, at least 800 px tall.
- School photo: landscape photo, at least 1200 px wide.
- Hobby / technology: landscape or square photos, at least 800 px wide.
- Use images you have permission to publish.

## Run locally

Open `index.html` in a browser. For a more reliable local preview, use any static-file server you already have available. There is no installation step.

## Publish online

Upload the whole `henry-personal-portfolio` folder to a static hosting provider such as GitHub Pages, Netlify, or Cloudflare Pages. Keep the folder structure intact so the CSS, JavaScript, and images load correctly.

## Customize

Edit the text in `index.html`, links in the Contact section, and color variables at the top of `styles.css`. The page intentionally avoids publishing private contact details or sensitive personal information.


## My Favorite Things carousel
The “My Favorite Things” section uses local SVG artwork in `assets/favorites/`. These images are included in the project; no extra image downloads or manual photo placement are needed for that section. The carousel auto-advances, supports touch swipes and mouse dragging, pauses while visitors interact, and resumes after a short idle period.

## Added features (files: features.css, features.js)
- Light/dark theme toggle (remembers the visitor's choice)
- Typing effect in the hero, scroll fade-ins, journey timeline, skills strip
- Contact form: set `FORM_ENDPOINT` at the top of `features.js` (free form at formspree.io)
- Active-section highlight in the menu, back-to-top button
- Pause/play button for the auto-sliding carousels
- Share preview: after hosting, change `og:image` in `index.html` to the full address of `og-image.jpg`
