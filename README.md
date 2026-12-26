# Sample extension repository

One small extension, for checking that a reader app can add a repository, install an extension from it, and read a book.

It lists four picture books first published between 1865 and 1883, read from [Wikimedia Commons](https://commons.wikimedia.org). It's a fixed list, not a search, because labels on upload sites can be wrong. Each scan was looked through by hand.

| Book | Artist | Parts |
|---|---|---|
| Some of Aesop's Fables (1883) | Randolph Caldecott, 1846–1886 | 20 |
| Max und Moritz (1865, in German) | Wilhelm Busch, 1832–1908 | 8 |
| The House that Jack Built (1878) | Randolph Caldecott, 1846–1886 | 1 |
| The Baby's Bouquet (1878) | Walter Crane, 1845–1915 | 1 |

## Files

- `index.json` is the repository. Its web address is what people add in the app.
- `picture-books.js` is the extension.

## Changing it

1. Edit `picture-books.js`.
2. Run `shasum -a 256 picture-books.js` and put the result in `index.json` as `sha256`.
3. Raise `version` and `versionCode`.

Before adding a book, check when its artist and author died, read its licence on Commons, and look at every page. Some scans of old books carry a notice that limits commercial use.
