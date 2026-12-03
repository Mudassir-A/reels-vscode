# Shorts Sidebar

Select **YouTube Shorts** in the VS Code Activity Bar. Scroll beside the player, press **Up** or **Down** outside it, or use **Previous** and **Next**. **Open on YouTube** opens the current video in your browser.

The sidebar loops through the starter Shorts by default. To discover more videos as you scroll, enable YouTube Data API v3 in a Google Cloud project and enter a key restricted to that API through **Set API Key**. VS Code stores the key in Secret Storage. Submit an empty value to clear it.

Discovery pages through public, embeddable short videos returned by the YouTube Data API for `#shorts`. Results can include other short videos. Availability depends on API quota and search results. When discovery runs out of results, scrolling loops through the loaded videos. YouTube's own Shorts recommendations are available on YouTube. [YouTube search API](https://developers.google.com/youtube/data/reference/rest/v3/search/list)

The desktop extension serves the player page on the local loopback address so YouTube can receive a playback referrer. If the sidebar reports a load timeout, try **Retry Player**. YouTube controls playback and can block autoplay or embedding. Use **Open on YouTube** when a video fails to play. Hiding the sidebar stops playback. Reopening it reloads the selected video.

If VS Code cannot reach the local player page, publish `media/player.html` as a static page on an HTTPS host you control. Set **Shorts Sidebar: Player Page URL** to the direct URL of that file and run **Developer: Reload Window**. The extension loads the page inside the sidebar and passes the current video ID in the URL fragment. The API key stays in VS Code Secret Storage.

## Develop

```sh
npm ci
npm run compile
```

Press **F5** with **Run Shorts Sidebar** selected. In the Extension Development Host, open **YouTube Shorts** and play two starter videos. Check scrolling, wrapping, keyboard navigation, hide and reopen, and theme changes. To test discovery, enter an API key and scroll past the last video.

## Install a VSIX

```sh
npm run package
code --install-extension shorts-sidebar-0.1.0.vsix
```

The package uses a new extension ID, `local-shorts.shorts-sidebar`. Uninstall the previous Reels Sidebar extension if it remains installed.
