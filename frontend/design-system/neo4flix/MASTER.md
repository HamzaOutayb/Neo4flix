# Neo4flix design system

Neo4flix follows the UI/UX Pro Max dark entertainment direction, with an editorial display face, a warm red accent, and short interaction transitions. The Discover hero pairs a two-line headline with red auditorium seats. A row of destinations describes catalog and account capabilities in plain language.

## Color and typography

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--color-canvas` | `#100D0D` |
| Surface | `--color-surface` | `#1B1515` |
| Raised surface | `--color-raised` | `#241B1A` |
| Primary text | `--color-text` | `#FBF0E9` |
| Secondary text | `--color-muted` | `#C3AEA8` |
| Tertiary text | `--color-soft` | `#AD9690` |
| Main action | `--color-accent` | `#FA8B76` |
| Main action text | `--color-on-accent` | `#23110F` |
| Focus indicator | `--color-focus` | `#FFBDAD` |
| Error text | `--color-error` | `#FFB1A2` |
| Success text | `--color-success` | `#ABDFBD` |

Instrument Serif is used for display and section headings. Inter is used for body copy, labels, and navigation. Body copy starts at 16px. Longer text and account identifiers wrap within their containers.

## Layout and interaction

- Use a 1,280px layout maximum and fluid gutters from 16px to 56px. Build spacing from multiples of 4px.
- The main navigation moves to its own row below 48rem. Below 50rem, availability pages stack and authentication gives the form the full column.
- Use 6px radii for controls and 10px radii for large panels. Use borders for grouping and reserve shadows for input focus.
- Use 44px minimum primary control targets, visible keyboard focus, and a skip link. Move focus to the main region on route changes. Keep inline form errors and focus a linked summary when several fields need attention.
- Use short feedback transitions and honor the browser’s reduced-motion preference.
- Use availability copy when a feature lacks a service contract. The interface shows movie facts and ratings when a backend response provides them.

## Artwork

The photographs depict cinemas and filmmaking equipment. They serve as decorative brand artwork. The app bundles WebP files and uses a smaller source for the mobile hero.

- Discover auditorium. [Unsplash photograph](https://images.unsplash.com/photo-1574267432553-4b4628081c31)
- Authentication cinema aisle. [Unsplash photograph](https://images.unsplash.com/photo-1489599849927-2ee91cede3ba)
- Availability page film reels. [Unsplash photograph](https://images.unsplash.com/photo-1440404653325-ab127d49abc1)

Instrument Serif and Inter are bundled with their Open Font Licenses in `src/fonts/`.
