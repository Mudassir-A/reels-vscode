# Shorts Sidebar

- `src/extension.ts` registers the Activity Bar webview provider. `src/providers/ShortsViewProvider.ts` handles visibility and loads discovery pages with `src/shortsFeed.ts`. Store the optional API key in VS Code Secret Storage.
- `media/` contains the webview HTML, CSS, JavaScript, and Activity Bar icon. Keep one YouTube iframe mounted while the view is visible. Use VS Code theme variables and preserve keyboard navigation and reduced-motion support.
- Keep runtime dependencies at zero. Use public YouTube embeds and validate webview messages at the extension host boundary. Keep webview resources scoped to `media/` and preserve the origin restrictions in the CSP.
- Use `npm run compile` and the **Run Shorts Sidebar** F5 profile when execution is authorized. Verify with two real, embeddable URLs, then check navigation, hide/show, reopening, and theme changes. `npm run package` builds a VSIX without publishing.
