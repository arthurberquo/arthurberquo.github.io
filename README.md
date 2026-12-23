# arthurberquo.github.io

Portfolio page. Plain HTML, CSS and JavaScript, with no build step and no dependencies.

- `figures.js` draws every figure in the browser from the files in `data/`.
- `tools/build_data.py` creates those files from the project folders. It recomputes the
  carbon averages of 12 power grids and stops if they differ from the published study.
- The year at the top is 2024, not 2025. On December 16, 2025 the source changed how it
  reports California, and the jump looks like a real change when it is not.

Preview with `python3 -m http.server` and open <http://localhost:8000>. Merging to `main`
publishes the page.

The fonts are Funnel Display and Funnel Sans, under the SIL Open Font License
([fonts/OFL.txt](fonts/OFL.txt)).
