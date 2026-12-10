# Trailer
Everything lands in `out/trailer` (not in git). Run from there:
1. Three builds of `src/`, only `CONFIG.camera.viewHeight` changed, as `bA/dist/index.html` (15), `bB` (22) and `bC` (11.25): the camera closer for the film.
2. `python3 -I tools/trailer/caps.py` writes the caption ribbons (`cap_*.png`).
3. `node tools/trailer/film.cjs still|full [shot,...]` steps the game's clock a frame at a time, one mp4 a shot.
4. `st.js` bundled with esbuild renders the V's sound into `sting.raw` (44.1 kHz mono, 16 bit).
5. `sh tools/trailer/mix.sh <dist/music>` joins the shots and lays in the sound.
6. Upright, for Shorts and TikTok (1080x1920): `caps_v.py`, `film_v.cjs`, `mix_v.sh`, the same way.
