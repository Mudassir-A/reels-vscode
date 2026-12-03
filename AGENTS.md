# Reels Sidebar

- `src/extension.ts` registers the Activity Bar webview provider and commands. `src/providers/ReelsViewProvider.ts` validates Reel URLs, persists the queue, handles visibility, and opens Instagram in the VS Code Integrated Browser. Instagram handles sign-in and the browser manages session storage.
- `media/` contains the webview HTML, CSS, JavaScript, and Activity Bar icon. Keep one Instagram iframe mounted while the view is visible. Use VS Code theme variables and preserve keyboard navigation and reduced-motion support.
- Keep runtime dependencies at zero. Use public Instagram embeds and validate webview messages at the extension host boundary. Keep webview resources scoped to `media/` and preserve the origin restrictions in the CSP.
- Use `npm run compile` and the **Run Reels Sidebar** F5 profile when execution is authorized. Verify with two real, embeddable URLs, then check navigation, hide/show, reopening, and theme changes. `npm run package` builds a VSIX without publishing.
