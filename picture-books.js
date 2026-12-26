// Old picture books from Wikimedia Commons.
//
// This is a fixed list, not a search of Commons. Each scan was looked through
// by hand: the artists died before 1916, Commons marks the files as public
// domain, and later adverts and blank pages are left out.
const api = 'https://commons.wikimedia.org/w/api.php';

const range = (first, last, step = 1) =>
  Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, i) => first + i * step);

const fables = [
  'The Fox and the Crow', "The Ass in the Lion's Skin",
  'The Fisherman and the Little Fish', 'The Jackdaw and the Doves',
  'The Coppersmith and His Puppy', 'The Frogs Desiring a King',
  'The Dog and the Wolf', 'The Stag Looking into the Water',
  'The Frogs and the Fighting Bulls', 'The Lion and Other Beasts',
  'The Fox and the Stork', 'The Horse and the Stag', 'The Cock and the Jewel',
  'The Ass, the Lion, and the Cock', 'The Wolf and the Lamb',
  'The Man and His Two Wives', 'The Fox without a Tail',
  'The Eagle and the Fox', 'The Ox and the Frog', 'The Hawk Chasing the Dove',
];

const books = [
  {
    id: 'fables',
    title: "Some of Aesop's Fables",
    author: 'Alfred and Randolph Caldecott',
    description: 'Twenty fables, each with a modern twist drawn beside it. Published in 1883.',
    file: "Some of Aesop's fables - with modern instances shewn in designs by Randolph Caldecott (IA someofaesopsfabl1883cald).pdf",
    // Every fable fills four pages, starting on page 13.
    parts: fables.map((title, i) => ({ title, pages: range(13 + i * 4, 16 + i * 4) })),
  },
  {
    id: 'max-moritz',
    title: 'Max und Moritz',
    author: 'Wilhelm Busch',
    description: 'A story of two boys in seven pranks, one of the first picture stories. In German, published in 1865.',
    file: 'Max and Moritz- A Story of Naughty Boys in Seven Pranks WDL7495.pdf',
    // Printed on one side of the paper, so every second page is blank.
    // The sixth prank starts at the foot of the page where the fifth ends.
    parts: [
      { title: 'Vorwort', pages: [1, 5, 7] },
      { title: 'Erster Streich', pages: range(9, 23, 2) },
      { title: 'Zweiter Streich', pages: range(25, 37, 2) },
      { title: 'Dritter Streich', pages: range(39, 51, 2) },
      { title: 'Vierter Streich', pages: range(53, 65, 2) },
      { title: 'Fünfter Streich', pages: range(67, 83, 2) },
      { title: 'Sechster Streich', pages: range(83, 99, 2) },
      { title: 'Letzter Streich', pages: range(101, 113, 2) },
    ],
  },
  {
    id: 'jack',
    title: 'The House that Jack Built',
    author: 'Randolph Caldecott',
    description: 'The nursery rhyme, told in pictures first published in 1878.',
    file: 'The house that Jack built (IA housethatjackbuicald).pdf',
    parts: [{ title: 'Whole book', pages: [1, ...range(3, 33)] }],
  },
  {
    id: 'bouquet',
    title: "The Baby's Bouquet",
    author: 'Walter Crane',
    description: 'Old rhymes and their tunes, with a decorated border on every page. First published in 1878.',
    file: "The baby's bouquet - a fresh bunch of old rhymes & tunes (IA babysbouquetfres00cran 0).pdf",
    parts: [{ title: 'Whole book', pages: [1, 8, 9, ...range(11, 60)] }],
  },
];

const find = (id) => {
  const book = books.find((book) => book.id === id);
  if (!book) throw new Error("That book isn't in this list any more.");
  return book;
};

/// Asks Commons where the first page of each book's scan is, as an image.
async function firstPages(list, width) {
  const query = {
    action: 'query',
    format: 'json',
    formatversion: 2,
    titles: list.map((book) => `File:${book.file}`).join('|'),
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: width,
    iiurlparam: `page1-${width}px`,
  };
  const text = Object.entries(query)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&');
  const reply = await sandbox.request(`${api}?${text}`);
  if (reply.status === 429) throw new Error('Wikimedia Commons is busy. Try again in a minute.');
  if (reply.status !== 200) throw new Error(`Wikimedia Commons answered ${reply.status}.`);
  const { query: found } = reply.json();
  if (!found) throw new Error('Wikimedia Commons is busy. Try again in a minute.');
  return new Map(found.pages.map((page) => [
    page.title,
    page.imageinfo?.[0]?.thumburl?.split('?')[0],
  ]));
}

async function toItems(list) {
  if (list.length === 0) return [];
  const covers = await firstPages(list, 500);
  return list.map((book) => ({
    id: book.id,
    title: book.title,
    author: book.author,
    description: book.description,
    coverUrl: covers.get(`File:${book.file}`),
    completed: true,
  }));
}

const getPopular = (page) => toItems(page === 1 ? books : []);

function search(query, page) {
  const words = query.toLowerCase().split(/\s+/);
  return toItems(page !== 1 ? [] : books.filter((book) => {
    const text = `${book.title} ${book.author} ${book.parts.map((part) => part.title).join(' ')}`.toLowerCase();
    return words.every((word) => text.includes(word));
  }));
}

const getDetails = async (id) => (await toItems([find(id)]))[0];

const getChapters = (id) =>
  find(id).parts.map((part, i) => ({ id: `${i + 1}`, title: part.title, number: i + 1 }));

async function getPages(partId, id) {
  const book = find(id);
  const part = book.parts[partId - 1];
  if (!part) throw new Error("That part isn't in this book.");
  const first = (await firstPages([book], 960)).get(`File:${book.file}`);
  if (!first?.includes('/page1-')) throw new Error("Wikimedia Commons doesn't have this scan any more.");
  return part.pages.map((page) => first.replace('/page1-', `/page${page}-`));
}
