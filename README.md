# Keystone Collective

Website and sign-up portal for Keystone Collective, a Louisville network that connects companies, universities, community groups and students through sponsored, semester-long community projects.

## How it is built

- **Plain web files.** No build step. `index.html`, `css/`, `js/`, `img/` and `photos/`.
- **Supabase** handles accounts (email and password) and stores profiles, applications, the project bank and pricing settings. Connection details are in `js/config.js`.
- **Netlify** hosts the site and deploys automatically from this repository's `main` branch. Settings are in `netlify.toml`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The whole page: hero, sections, account and application screens |
| `css/site.css` | The look of the public site |
| `css/app.css` | The look of the account and application screens |
| `js/site.js` | The clickable K, the money chart, header and scroll effects |
| `js/app.js` | Accounts, the four applications, and saving to Supabase |
| `js/config.js` | Supabase project address and publishable key |
| `js/supabase.js` | The Supabase client library (v2.120.0) |

## Supabase tables

- `profiles`: one per account (organization type, name, email, organization)
- `applications`: everything people send from the four applications
- `projects`: the project bank companies choose from
- `settings`: editable values such as pricing (`key = 'pricing'`)
- `admins`: Hub team members who can see and manage everything

Every table has row-level security: people only see their own profile and applications; only admins see everything and change statuses, scores, projects and pricing.

## Images

The photos in `img/` are illustrative, AI-generated images. The people shown are not Keystone Collective students or partners.
