# Remotion creator templates

This folder contains developer-facing Remotion compositions. It is separate from the Electron Video Production Lab's active FFmpeg export path.

- `CreatorReel`: a simple title card composition.
- `StoryboardReel`: animated, scene-by-scene vertical storyboard composition with fade/lift motion.

Run `npm run remotion:studio` to preview compositions. Render the storyboard template with `npx remotion render video-engine/remotion/src/index.jsx StoryboardReel output/storyboard-reel.mp4`.

Remotion has special commercial licensing terms. Review https://github.com/remotion-dev/remotion/blob/main/LICENSE.md before using it in a product you sell or distribute. The Electron app currently renders with FFmpeg; this template is not yet connected to the in-app storyboard editor.
