# Catherine Jenishtha J, portfolio

Personal portfolio of Catherine Jenishtha J, a software developer in Chennai working with Python, Django, React and Flutter.

Live site: https://cathyjenish.github.io/Portfolio/

## What's on the page

- About, work experience (Amorio Technologies, Mspace Drone Technology), projects, grouped skills, education and certifications
- Contact form that sends through Formspree, with inline validation
- Responsive layout for phones, tablets and desktops
- Accessibility: skip link, semantic sections, labelled form fields, keyboard-friendly menu, visible focus, reduced-motion support
- SEO: page title and description, canonical URL, Open Graph and Twitter preview image, Person structured data, sitemap

## Tech

Plain HTML, CSS and JavaScript with no build step.

```
index.html            the whole site (single page)
assets/css/main.css   styles
assets/js/main.js     menu, scroll effects, hero sparkles, contact form
assets/img/           favicon and social preview image
sitemap.xml
```

The old folders (`Home/`, `About/`, `skills/`, `projects/`, `Expirence/`, `Contact/`) now only hold small pages that redirect old links to the matching section.

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Updating content

Edit the sections in `index.html`. Each project is one `<li class="project">` card; search for `TODO` to find links that still need filling in.
