# Government Photo Editor

A web page that sizes and lines up a headshot for a Canadian citizenship application, so the print comes out at the right measurements.

<!-- Screenshot: index.html with a photo lined up in the guides. Use a stock or drawn face, not a real applicant. Save it as docs/editor.png and replace this comment with ![A headshot lined up with the head, chin and shoulder guides](docs/editor.png) -->

## What it does

- Sets the photo to 50 × 70 mm, with guides for the head, chin and shoulders.
- Lets you move, scale and rotate the photo until it lines up.
- Saves one photo, or a 4 × 6 inch sheet with two copies that a photo counter can print.
- Keeps the photo on your device. Nothing is uploaded.

## How it works

Plain HTML, CSS and JavaScript, with no packages, build step or server.

| File | Contents |
| --- | --- |
| `index.html` | The page and its instructions |
| `app.js` | Placement, guides and export |
| `styles.css` | Layout |

- Photos are drawn on a canvas at 600 dots per inch. A 50 × 70 mm photo is 1181 × 1654 pixels.
- The print size is written into the JPEG and PNG files, so they open at the right measurements.
- The guides are a separate layer and never appear in the saved file.

## Run locally

Open `index.html` in a browser. There is nothing to install.

A photo with the background already removed works best, since the page places it on white. When printing the 4 × 6 sheet, choose borderless and turn off cropping and color correction.

## Contributing

- Sizes are constants at the top of `app.js`. Another country's format starts there, along with the text in `index.html`.
- There are no automated tests. Before opening a pull request, save each file type and check its size.

---

Not affiliated with the Government of Canada. The guides help you place a photo but don't check it or guarantee it will be accepted. Canada asks for an unaltered photo taken by a commercial photographer, so read the [current photo rules](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/citizenship-application-photograph-specifications.html) first. No license has been chosen yet.
