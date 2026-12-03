# Reels Sidebar

Open Instagram's Reels feed in the VS Code Integrated Browser or watch a locally saved queue of public Reel embeds in the sidebar. Use desktop VS Code with **Browser: Open Integrated Browser** available for the feed, and Node.js 22 or newer with npm to build and package the extension.

Select the Reels Activity Bar icon and click **Open Instagram Feed**. Sign in on Instagram's own page inside the browser tab. Instagram serves the feed and handles scrolling. Use **Split Editor Right** on the browser tab to keep the feed beside your code. The browser manages the session according to its storage settings. [Integrated Browser documentation](https://code.visualstudio.com/docs/debugtest/integrated-browser)

## Develop

```sh
npm install
npm run compile
```

Open this folder in VS Code and press **F5** with **Run Reels Sidebar** selected. In the Extension Development Host, select the Reels icon, choose **Add Reel**, and paste a full public URL in the form `https://www.instagram.com/reel/SHORTCODE/`. You can also add links through **Reels: Add Public Reel** in the Command Palette.

Add two Reels that have embedding enabled. Start playback inside the Instagram player, then scroll on the sidebar margin, use **Previous** and **Next**, or focus the sidebar outside the player and press **Up**, **Down**, **Page Up**, or **Page Down**. Hide the view while playback is active to verify that it stops. Reopen it to reload the same Reel. Resize the sidebar and switch VS Code themes to check the surrounding controls. **Remove** deletes the current item from the queue. **Open Reel in Browser** opens it in VS Code's Integrated Browser.

## Install a VSIX

```sh
npm run package
code --install-extension reels-sidebar-0.1.0.vsix
```

You can also select **Install from VSIX…** from the Extensions view’s **More Actions** menu. Replace the local publisher identifier in `package.json` with your registered Marketplace publisher before any future publication.

## Instagram limitations

- Meta’s Instagram Login API serves professional-account management and does not expose the personalized Reels feed. Sign-in and feed availability depend on Instagram's website. The extension collects no account credentials. [Instagram Login API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login)
- Instagram controls playback inside the embed. Play, pause, mute, and volume are available when exposed by its player. The extension has no supported API for forcing autoplay or auto-advancing when a Reel ends. Hiding the sidebar or switching Reels unloads the active embed, so playback position resets. [Instagram embedding documentation](https://developers.facebook.com/documentation/instagram-platform/oembed)
- Private, removed, restricted, or embed-disabled Reels may fail to display in the sidebar. Scroll and shortcut events within the Instagram iframe belong to Instagram. The extension's controls follow the VS Code theme, while Instagram styles the player.
