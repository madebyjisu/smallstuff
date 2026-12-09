Smallstuff size guide package

1. Extract all files into a folder called smallstuff-guide-package in the project root (package.json location).
2. Run: node ./smallstuff-guide-package/apply-size-guides.mjs
3. Run: npm run build
4. Run: npm run dev

The script supports the original layout and the previously patched layout. It adds 21 cropped WebP files under public/images/size-guide and maps 88 variants. Existing measurements and source URLs remain intact. Original files are backed up to a temporary directory. Do not commit the package folder itself.

The two source drawings City Walk Rain Poncho and Wellon down puffer vest do not include measurement arrows; their original diagrams were retained without inventing labels.
