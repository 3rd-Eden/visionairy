# Package presentation

## Optional detail

Write the useful fact in plain text. Put a blank line after the summary and before the closing tag so Markdown readers can extract the body. Give the disclosure a label that tells the reader what they will find.

```markdown
The runner waits for each hook before starting the next one.

<details>
<summary>Execution trace for two asynchronous hooks</summary>

The first hook finishes before the second hook starts.

    start A
    finish A
    start B
    finish B

</details>
```

In the tested version of agent-packages, headings, table cells, image descriptions, HTML paragraphs and summary labels can disappear from search evidence. Put the key capability near the start in a sentence that adds information to the manifest description. Keep the first use independent of the disclosure. Check both raw and rendered forms. Readers differ.

## Visuals

Use the [visual identity guide](visual-identity.md) to choose the subject, example and states to show. Inspect existing assets and usage rights. Use original artwork or material the author supplies. Follow local asset conventions. Reuse a fitting asset without regenerating it.

For original illustration, use the available image generation tool or skill. Describe the chosen idea, action, composition, medium and space for type. Inspect the result. Use the target package's own design to keep later scenes consistent as the action and composition change. Use precise typesetting for names, commands, labels and data. A terminal capture proves behavior. Check separately what makes the package recognizable.

- **Link preview.** Design for the moment before the click. Prepare a 1280 × 640 PNG under 1 MB for GitHub. Put the name, one recognizable subject and a short promise on a continuous background. Keep critical details clear of the edges. Inspect the image at card size. For a full pass, follow [GitHub settings](github.md) to upload and verify it. An image in the README does not set the link card.
- **README header.** Make the name and theme recognizable at a glance. Check narrow widths and light and dark backgrounds. Keep the technical description selectable. Avoid a tall banner that pushes the actual result out of view.
- **Demonstration.** For motion, specify an animated GIF in the review and export the capture as a GIF during production. Use video in the README only on request. Render [campaign videos](video.md) separately. Capture the real interaction with sample data. Show the input, action and outcome. Crop irrelevant terminal or browser chrome. Remove private data. Hold the final state. Prefer a brief animation that stops within five seconds total or offer a way to hide longer motion. Use a still for appearance, matched screenshots for a visual change and copyable input and output for a value transformation.

Use an informative `alt` for the outcome and an optional `title` for extra context. Put the command or source beside the asset. A person should be able to repeat the example without transcribing an image.

For example, show a file picker filtering a list as someone types, then show the selected path. Keep the key sequence and expected path in plain text. A preview image can use the package's signature object and tagline without fitting the entire terminal into a card.

Check the file type, dimensions, size, legibility and any animation timing. Confirm that the displayed result matches the command. Do not claim to have inspected a remote card from local files alone. If capture or generation is unavailable, finish the other work, supply a precise shot description and identify the missing asset. Never leave a broken image link.
