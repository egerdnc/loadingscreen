# Singularity loading screen

[GitHub Pages](https://egerdnc.github.io/loadingscreen/) serves a static page for the Singularity HL2RP server. The game schema supplies the URL in `Schema.LoadingURL` when `sv_loadingurl` is empty. A push to `main` triggers the Pages workflow.

## Preview

Open `index.html?demo=1` to simulate a connection in a browser. The demo runs silently and leaves saved timing samples untouched. Open `index.html` without parameters to test the [Garry’s Mod callbacks](https://wiki.facepunch.com/gmod/Loading_URL) directly.

## City 24

The orange building is Central Station on [City 24 District 2](https://steamcommunity.com/sharedfiles/filedetails/?id=3742095651). The illustration is an offline Blender render of the district’s exterior from Singularity’s city model, with rebuilt roofs, street façades, platforms and rails. Clients download a single WebP. The ground in it is a second render of the same scene with a dark ground plane, joined under the buildings by a holdout mask, so the buildings are unchanged from the original render. The page background, `--bg` in `style.css`, is the decoded ground colour, so the image has no visible edge. The image, station label and SVG use the same 4:3 canvas. The route follows the tracks into the station, leaving the bottom right free for the engine.

The loading screen always displays English, regardless of the browser and game language. `GameDetails` starts music if the player has enabled it. The player’s volume scales the existing 7% mix. The layout and progress work with audio blocked. Fonts, branding and music are local.

The header shows the game’s release stage and version. Keep its `.build` text in `index.html` in sync with `uimJoinCoverStamp` and the menu’s `schemaVersionCode` when preparing a release. The loader is static and has no access to the menu configuration.

## Progress

The percentage estimates the join phase. While Workshop add-ons download, Garry’s Mod only reports that the phase started and ended, so the marker creeps toward 68% without reaching it until `Workshop Complete!`. `SetFilesTotal` and `SetFilesNeeded` drive server file downloads by file count, up to 68% before Workshop completion and up to 80% after it. `SetStatusChanged` advances the marker through mounting, handshake, map preparation and spawning. Outside the Workshop phase, progress holds between signals. It stops at 98% for the in-game `ixJoinCover` handoff. Only the demo simulates arrival at 100%, after replaying the join in the order Garry’s Mod reports it.

The time estimate uses the observed file rate plus the median of the last five saved post-download timings, starting with a 42-second default. A timing is saved only when a join reaches spawning, so a cancelled join leaves the estimate unchanged. When a join runs past the estimate, it holds at one second instead of disappearing. From then on, each time the marker moves on, it is recalculated from the share of the join still left. Clearing site data resets the estimate. The page omits it during the Workshop phase, when no timing is available. Reduced motion disables the direction arrows’ animation, marker pulse and interpolation.

## Media credits

Referenced for visual inspiration or demonstration in this project's loader assets:

MoonRealis — SFM animation and cinematic visuals
https://www.youtube.com/@moonrealis/videos

TheParryGod — visual and animation content used as stylistic reference
https://www.youtube.com/@TheParryGod

All such media is the intellectual property of their respective creators. This project does not claim
ownership of third-party content, and such content is included only for community reference or
demonstration. Any use of third-party media will be removed promptly upon request by the rights holder.
