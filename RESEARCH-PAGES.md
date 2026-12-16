# Updating the research pages

- Edit the existing paper records, citation data, and archive links in `index.html`.
- For working papers, also maintain the full author-written abstract, author order, and dated version in `paper-abstracts.json`, keyed by the PDF filename without its extension. The public PDF and the abstract should be from the same version.
- Rebuild and commit the generated pages and the sitemap:
  ```sh
  npm install --no-save --no-package-lock jsdom@26.1.0
  node build-research.cjs
  ```
- The generated list pages and `files/*.html` should not be edited by hand.
- Existing PDF URLs and old section links remain valid. Adding a paper page does not require renaming any existing PDF.
