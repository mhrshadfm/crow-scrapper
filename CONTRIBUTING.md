# Contributing to Crow Scrapper

Thank you for helping. Bug reports, ideas and pull requests are all welcome.

## What helps most

- Profiles where a number is wrong or missing. Say what you expected.
- Steps that broke after Instagram changed its pages.
- Excel or CSV files that don't import correctly.

## Report a problem or share an idea

[Open an issue](https://github.com/mhrshadfm/crow-scrapper/issues/new/choose) and say what you did, what you expected and what happened instead. A screenshot often helps. Please don't post the link of your private Google Sheet.

For questions, use [Discussions](https://github.com/mhrshadfm/crow-scrapper/discussions).

## Run it from source

```bash
git clone https://github.com/mhrshadfm/crow-scrapper.git
```

Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `crow-scrapper` folder. There is nothing to build or install.

## Test your change

```bash
node tests/scraper.test.js
node tests/xlsx-and-dom.test.js
node tests/v1.3-import.test.js
```

These are the quick ones. The README lists all tests. The ones ending in `-e2e` need Chrome in its normal Windows folder.

## Please keep

- It only runs when somebody clicks: no crawling in the background.
- Pinned Reels must stay out of the numbers.
- It stays free of dependencies.

## Send a pull request

1. Fork the repository and make a branch.
2. Keep it to one topic. For something big, open an issue first.
3. Say what changed and how you tested it.

By contributing, you agree that your work is shared under the [MIT License](LICENSE).
