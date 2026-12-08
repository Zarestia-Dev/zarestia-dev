# UI styling

- Draw decorative outlines with `box-shadow: 0 0 0 1px var(--line)`. Use an inset shadow for dividers or whenever the line needs to stay inside the element. Reserve `border: 0` for resetting native control styling.
- If a component also uses an elevation shadow, list the outline and elevation in the same `box-shadow` declaration. Keep `border-radius` for rounded corners and `outline` for visible keyboard focus.

## Language and localization

- Follow the grammar, spelling, and punctuation conventions of the target language. Use natural phrasing and preserve accents, diacritics, and the native writing system.
- Keep translation keys and interpolation placeholders in sync across all registered locales. When adding a language, verify its text wraps and its characters render on narrow screens.

## GitHub integration

- Use durable numeric GitHub IDs in API requests, cache keys, and project lookups. Obtain the IDs from GitHub API responses. Use current names and response URLs for display and navigation.
- When an endpoint requires a login or repository name, resolve it from the resource ID at runtime.
