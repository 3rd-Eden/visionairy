# Produce the launch videos

Read [visual identity](visual-identity.md) and [voice](voice.md). Pick a visual idea that can explain the operation without a paragraph. A viewer who misses the joke must still see the benefit. Make the two clips recognizable as one project. Give each a different question, composition and ending.

## Direct the sequence

These times are editing targets. Adjust them to give the viewer time to read the actual result.

| Time | Opening film | Application film |
| --- | --- | --- |
| First 2 seconds | Show the surprising problem with a recognizable input. | Put the viewer at a real decision. What would they expect to happen? |
| Next 4 seconds | Animate the operation. Keep the original in view so the change is clear. | Show the actual command, interaction or caller. Change one condition. |
| Next 5 to 15 seconds | Hold the observed result. Repeat with another input if that makes the claim stronger. | Follow the result into the next step. Show the consequence and who controls it. |
| Last 2 to 3 seconds | Hold the name and a verified way to try it. | Give the reader the corresponding command or next decision. |

For a CLI or app, capture a real run with safe sample data. Crop to the part that changes. For a library, drive original motion graphics from the observed values. Label illustrations that could pass for a product screen. Keep units, scale and meaning stable. Never animate through invented observations as if they were measured. Remove private names, paths, tokens and notifications.

Give motion a job. Follow the same object through the change. Use rhythm, pauses and a change of scale to draw attention. Synchronize original or licensed sound with the action and resolve it at the end. Use captions for speech. Make the point work muted. Respect an intentional silent direction. If audio production is blocked, report the gap. A logo reveal, a scrolling README, a converted GIF or slides of the post text leave the film unfinished.

**For a campaign, make two supporting images.** Compare verified examples at a glance in one. In the other, show when a default, exception or integration changes the outcome. Design for the feed. Keep the examples and their limits legible at phone width. Supply an image description for each.

## Render locally

Use an existing production tool when it fits. Otherwise use the bundled [renderer](../scripts/render.mjs) for custom HTML scenes. It uses Node.js 24, Chrome, Playwright Core and FFmpeg with libx264 and AAC. Work in a private campaign directory. Reuse an available installation. When downloads are permitted, install the browser library there with `npm install --prefix . --no-save --ignore-scripts --no-package-lock playwright-core@1.66.0`. Keep dependencies out of the user's project.

1. Save each original scene as local HTML. Use a 1280 × 720 canvas or layout. Define `window.draw(seconds)` to draw the complete frame at that time, starting at zero. Return a promise for pending work. Use local assets. Base every transition on that time, including any video seek. Avoid wall clocks and unseeded randomness. Review the source before running it.
2. Run these commands from the campaign directory. Set `SKILL` to the installed Project Marketing directory. Substitute actual durations, sources and mixes. Omit the last argument for silence. Use fresh filenames. The renderer samples at 30 frames per second and leaves existing exports intact.

```sh
node "$SKILL/scripts/render.mjs" result.html 16 result.mp4 result.wav
node "$SKILL/scripts/render.mjs" application.html 25 application.mp4 application.wav
```

3. Keep the scenes, inputs, rights information, sound and exact rebuild commands with the exports. Keep them accessible to the next authorized run. For each file check the target service's current media requirements when online. Check the local export even when offline.

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,duration,nb_frames result.mp4
ffmpeg -v error -xerror -i result.mp4 -f null -
```

## Watch the exports

Play both finished files at phone size, first muted and then with sound. Check the first frame, transitions, caption timing, mix and final hold. Can a viewer name the problem, see the change and repeat the next step without opening the post? Check the values against the runs. Fix clipped text, empty frames, jumps, stale labels and illegible detail. A successful encode proves none of these.

Link both files and describe the action in plain text. If a tool is unavailable, try another allowed render path. Give precise timed shots for anything still missing and name the incomplete check. A storyboard cannot satisfy a production request.
