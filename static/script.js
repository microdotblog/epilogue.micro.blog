async function loadRecentBooks() {
  const section = document.querySelector('.recent-books');
  const covers = section.querySelector('.book-covers');
  covers.setAttribute('aria-busy', 'true');
  section.hidden = false;

  let feed;
  try {
    const response = await fetch('https://micro.blog/posts/discover/books', {
      signal: AbortSignal.timeout?.(10000)
    });
    if (response.ok) feed = await response.json();
  } catch {
    // The rest of the homepage works without the Discover feed.
  }
  if (!Array.isArray(feed?.items)) {
    section.hidden = true;
    return;
  }

  const seen = new Set();
  const posts = feed.items.filter(item => {
    const book = item?._microblog;
    if (!/^https:\/\//i.test(book?.cover_url) || !/^https?:\/\//i.test(item.url)) return false;
    const key = book.isbn || book.cover_url;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  function revealWhenReady() {
    if (covers.getAttribute('aria-busy') === 'true' && !covers.querySelector('.loading')) {
      covers.setAttribute('aria-busy', 'false');
    }
  }

  function fillRow() {
    // The grid's auto-fill columns tell us how many complete covers fit.
    const columns = getComputedStyle(covers).gridTemplateColumns.split(' ').length;
    const count = Math.min(columns, posts.length);
    while (covers.childElementCount > count) covers.lastElementChild.remove();
    while (covers.childElementCount < count) {
      const post = posts[covers.childElementCount];
      const book = post._microblog;
      const link = document.createElement('a');
      link.href = post.url;
      link.classList.add('loading');
      const image = document.createElement('img');
      image.alt = book.book_title ? `Read the post about ${book.book_title}` : 'Read the book post';

      // A stalled image shouldn't keep the entire strip loading.
      const timeout = setTimeout(skipCover, 8000);
      function skipCover() {
        clearTimeout(timeout);
        if (!link.isConnected) return;
        posts.splice(posts.indexOf(post), 1);
        link.remove();
        fillRow();
      }

      image.addEventListener('error', skipCover);
      image.addEventListener('load', () => {
        clearTimeout(timeout);
        if (!link.isConnected) return;
        // Open Library returns a 1×1 image when a cover is missing.
        if (image.naturalWidth === 1 && image.naturalHeight === 1) return skipCover();
        link.classList.remove('loading');
        revealWhenReady();
      });
      image.src = book.cover_url;
      link.append(image);
      covers.append(link);
    }
    if (!posts.length) {
      observer.disconnect();
      section.hidden = true;
      return;
    }
    revealWhenReady();
  }

  const observer = new ResizeObserver(fillRow);
  observer.observe(covers);
}

loadRecentBooks();

const screenshots = [
  { key: 'bookshelves', title: 'Your bookshelves', alt: 'The Currently reading bookshelf in Epilogue, with a search field and barcode scan button.' },
  { key: 'book-details', title: 'A closer look at a book', alt: 'Jade City by Fonda Lee, with its cover, description, and bookshelf options.' },
  { key: 'reading-goals', title: 'Your reading goals', alt: 'Yearly reading goals and the covers of completed books from 2022 through 2026.' },
  { key: 'reading-calendar', title: 'Your reading calendar', alt: 'Finished books grouped by month, with illustrated headers, completion dates, and page counts.' },
  { key: 'discover', title: 'Find your next favorite', alt: 'Epilogue’s Discover screen, showing colorful covers of books recently shared on Micro.blog.' },
  { key: 'web-goals', title: 'At home on Micro.blog', alt: 'The Micro.blog website displaying yearly reading goals and completed book covers.' }
];
const dialog = document.querySelector('.screenshot-dialog');
const dialogImage = dialog.querySelector('.dialog-image');
const dialogTitle = dialog.querySelector('#screenshot-title');
const dialogCount = dialog.querySelector('.dialog-count');
let currentScreenshot = 0;

function showScreenshot(index) {
  currentScreenshot = (index + screenshots.length) % screenshots.length;
  const shot = screenshots[currentScreenshot];
  dialogImage.src = `assets/${shot.key}.webp`;
  dialogImage.alt = shot.alt;
  dialogTitle.textContent = shot.title;
  dialogCount.textContent = `${currentScreenshot + 1} / ${screenshots.length}`;
}

for (const button of document.querySelectorAll('[data-shot]')) {
  button.addEventListener('click', () => {
    showScreenshot(screenshots.findIndex(shot => shot.key === button.dataset.shot));
    document.body.classList.add('dialog-open');
    dialog.showModal();
  });
}
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.querySelector('.dialog-prev').addEventListener('click', () => showScreenshot(currentScreenshot - 1));
dialog.querySelector('.dialog-next').addEventListener('click', () => showScreenshot(currentScreenshot + 1));
dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    showScreenshot(currentScreenshot + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
