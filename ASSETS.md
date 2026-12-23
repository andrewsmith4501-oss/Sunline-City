# Art, sound and dependencies

## Original game content

The city, layout, story, names, actions and visual designs were created for Sunline City. All game art ships as local code and vector markup. No stock images, paid assets, remote fonts or hosted textures are needed.

| Content | Implementation |
| --- | --- |
| Coastal sky, clouds, stars, waves and reflected light | Procedural shaders and a seeded noise texture in `coast.js` |
| Shoreline, boats, ferry, lighthouse and hills | Original models in `bayfront.js` |
| Windows, shop signs, striped awnings and paving | Canvas-generated materials and painted meshes in `city-materials.js` and `frontages.js` |
| Tree shapes, trunk bands and fronds | Indexed models in `plants.js` |
| Street shade, moving silhouettes and light pools | Generated texture maps in `street-light.js` |
| Clothing, faces, animated joints and vehicle bodies | Indexed shapes, glass shader and paint finishes in `actors.js`, `vehicles.js` and `paint-kit.js` |
| Story portraits, world props, icon and controls | Original vector art, CSS and geometry in the story modules, `icon.svg` and `index.html` |
| Third Bell notes | Web Audio oscillators in `story.js` |

## Redistributed dependency

[Three.js](https://threejs.org/) 0.170.0 is bundled at `vendor/three.module.min.js` under the [MIT license](vendor/THREE-LICENSE.txt). The license file must remain with the bundle. The version and npm integrity string are recorded in `package-lock.json`.

Chromium, Playwright, Python and Node are development tools. Browser binaries and test profiles are excluded from this distribution. Screenshots in the private comparison are renders of the game running with synthetic test profiles.
