/**
 * Core logic for Crow Scrapper (by @mhrshadfm) Extension.
 * Handles count parsing, pinned post & most-recent post exclusion, 6-recent-reel
 * engagement & view rate metrics (ER + benchmarks, V.R. + bands, AV VIEW, AV LIKE,
 * AV COMMENTS, LIKES PER COMMENT, Price/REEL), CSV generation, native OpenXML (.xlsx)
 * generation with clickable hyperlinks, and Google Sheets sync & deduplication.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.InstaScraperCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const EXTENSION_NAME = 'Crow Scrapper';
  const EXTENSION_OWNER = '@mhrshadfm';
  const EXTENSION_OWNER_URL = 'https://www.instagram.com/mhrshadfm/';
  const CROW_WHITE_DATA_URI =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAF2ElEQVR42u1baWwVVRR+paAFCiJLCYLaiEUDLkWB9A/GpWqCa7QSiyYkaGLU5w8IamKUkFjcYzRqEDSVxSWWihWDC0ZF0YpARFHBiEWRgNVi6wMqRXgdv5N8E09uZl5nmHm8O6Yn+dK+mbed7557z/pSqV7plVjEcZx+wA3AKuBpoBwo+r8rPRiYAswHfgMOAGuBF4E64HXgKeBl4GohKekKDwXOB9LAQ8Ay4KDznwgJ20jCZuAb4BdgB8lZB0xOksIjgXE07xLgLOAu4CXgDeCwUr4b2AVsBbJ8LPffBZ4nCQ6fU2a74iOASvOL4vEE4HYqtBB4ElgKdFFplwhXZPW/JCk/qeuNQF9blS/myk8HFgGrgQ+5koJXgeXACiov+/xPQ3Et2/m6emC3un6PrQTIKj8HtBgm7id/57h3BOgEfgVeAzaoe0LaGTZvgyJgEDBavihQy9P9PWATsN/Y/34WIAS0Aj/wkNSyRT4jqR5hAHAH0BHASrLGXy0Lk+4aLzZcoStCzB+GlfiRc0XSSZjjodh+7vMst0FXDgsRb3Fi0sPgr3Kstih/qIdt8kjSreA2dfK3cuWzDHy2+8QJWvYBFUkmYKzyBh1UWtzpM0yQ2gMcls8mmYA+wB4S0MUVlSRoJd3dkRyr74rEHZclmYQNSkkhYQ1XPqsU7EnagJqkErDeUOYveoCsSpCCyD8SYySRgM+Ubw+qbK7gSeoMY5KifAVrAVFkLy1mKUPnr1lQqUgCAZcD30ZQXg7KjTT/Dm6fLA9W8SbjbSegkodc5igJmA1MBSYBVcDDDK520ZNIHWK4zQQcb8T+YaWdtYYZstrMREeyHtFNAuZaW0jJkROEkYw6AB9lCe5sXtvIM+Z021PkzU58IlughtUnkd+BxbafBbcymIlLtrIwu07lEpNsJuAEWSUnXtlGl+hGlE22W8FM9gHyJWIFZ9pMwEU8tPIlB1ll7mdzZtiURwLeB9603QquzCMBnSzHL7CZgAt9qsBxyvdAf5sbqZ15JkDabtfYSkAJW2rdefAArkjtsdpWAo4DboyYIfrVCfYqb1Bp8znwFvB4gJJ4WGlhye1n5h9VthLwMfAR8HnMBDSqQEsy0FuAWTYScC+/ZH3AgmjQeuF3wAfq2gK23qttI2AlFT9kdJOjyioWYN12206ggd3nQTYRsIIprMMZgbjOgjZuq3ZuBek53M0plGk2EdDk0f6KQ/axaCpDWJ8y3ljEPsRj1oznsZgZt+xQ7lAiwRe4HdpYRxQrmyeBmA0E3JkHAsw2+zucWBMSlqjnXGVLPqBP76kcrJQhyrdZ+nZCRIsZ7neTkB+5JT5hFdlhOX1CoQk41Wh69FH3BhotdSdA43S9YQEZKu4OazXTGnQlqazQ4bAbsHT4jORdxy5yA7/wGpq1KxLtPcjrdYwtljDKbDWsR0rnZRzkdDPR5oJOn9A83S0wsIfn9mcxZbxSYLEiq56Tao1c/S1cebeLdL96r0s5zeZwsq24UAR8oVbopICvGa22RaO6fhqDoJ0koJsEZFglmu1hgWm22l4BhhWCgLWKgPIQM8quBaz2mErbQxfYYvQWa71WWhTnAOgFhSCgWWVwfY/idQ943Eur0pgWGcmdnrJwakTk2pCvm8cTv9pninW5j7dYZk21WE5fhsM3hT2EqKT49bE+94ewJOZVMZprCwF1UZIThrYTc9wfY5wDekg7XdCcAB9+Lle/KOLsYXUPzylnE/WwR/NkZiH7gxKojIv4PucBNwesQG/ysIQDBdkONP10TD/ZmRPwuaM8Sm9iBU8Edb9xdoRk9UtjeK+Tw8wDcD5hvhq02M1KVO2xPPUbWKMbHsMA9gy2xSeHfO0o/kxvALdjWb4SnaH8EHFZpUxEpAx+X5SWFXOBU6hEXdgY4lhleYM5yDSCsfv1bItX8f+KCL9Ym0Xla/j4EuYBE2VGCDhHhrJSFk6JFasgZkiEnuIUklpCEx5Gwkt1Cz7VK70SWf4FtvDgfcaciTAAAAAASUVORK5CYII=';

  const RECENT_POSTS_LIMIT = 6;

  const SHEET_COLUMNS = [
    'USERNAME',
    'Follower',
    'ER',
    'V.R.',
    'AV VIEW',
    'AV LIKE',
    'AV COMMENTS',
    'LIKES PER COMMENT',
    'Price/REEL',
    'ID/Phone'
  ];

  /** Plausibility limits used to flag rows that are probably mis-scraped. */
  const QUALITY_LIMITS = {
    maxPlausibleVr: 1500, // % — far beyond any normal account; usually wrong reels/views
    maxPlausibleEr: 60, // %
    minPostsForConfidence: 3
  };

  /**
   * Turns the digits of a written count into a plain number string. The last separator is the
   * decimal one ("1,234.5", "1.234,5", "1234,5"), except when every group after it has 3 digits
   * and there is no K/M/B behind it ("373,760", "1.234.567").
   */
  function plainNumberText(numPart, hasSuffix) {
    if (!hasSuffix && /^\d{1,3}(?:(?:,\d{3})+|(?:\.\d{3})+)$/.test(numPart)) return numPart.replace(/[.,]/g, '');
    const last = Math.max(numPart.lastIndexOf(','), numPart.lastIndexOf('.'));
    if (last < 0) return numPart;
    // The same separator more than once can only group thousands ("1,234,567K").
    if (numPart.split(numPart[last]).length > 2) return numPart.replace(/[.,]/g, '');
    return `${numPart.slice(0, last).replace(/[.,]/g, '')}.${numPart.slice(last + 1)}`;
  }

  /**
   * Parses human-formatted or raw counts from Instagram (e.g., "373,760", "71.9K", "1.2M", "1,5M", "120Kviews", "\u20661.5M\u2069", 878).
   * Clamps negative numbers (such as -1 for hidden like counts) to 0.
   * @param {string|number|null|undefined} raw
   * @returns {number}
   */
  function parseCount(raw) {
    if (raw === null || raw === undefined) return 0;
    if (typeof raw === 'number') {
      return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
    }
    if (typeof raw !== 'string') return 0;

    // Strip invisible Unicode directional/zero-width marks and normalize Persian/Arabic digits & suffixes
    const str = raw
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
      .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[\u066B٫]/g, '.')
      .replace(/[\u066C٬]/g, ',')
      // Arabic Yeh (U+064A) → Persian Yeh (U+06CC) so Arabic "مليون/مليار" match the Persian forms
      .replace(/\u064A/g, '\u06CC')
      .replace(/میلیارد|ملیارد|ملیار/g, 'B')
      .replace(/میلیون|ملیون|ملین/g, 'M')
      .replace(/([\d\s.,]|^)(?:mio|mln|mill(?:ion(?:e?s)?|ones|ón|on)?|milh(?:ões|ão|oes|ao))\.?(?=$|[^a-zA-Z0-9])/gi, '$1M')
      .replace(/هزار|ألف|الف|آلاف/g, 'K')
      // Other Instagram UI locales: es/pt "12,3 mil" = 12.3K, pt "1,2 mi" = 1.2M,
      // ru "тыс./млн/млрд", id "rb/jt", de "Tsd.", fr "Md".
      .replace(/(\d)\s*mil(?![a-zA-Z])\.?/gi, '$1K')
      .replace(/(\d)\s*mi(?![a-zA-Z])\.?/gi, '$1M')
      .replace(/(\d)\s*млрд\.?/gi, '$1B')
      .replace(/(\d)\s*млн\.?/gi, '$1M')
      .replace(/(\d)\s*тыс\.?/gi, '$1K')
      .replace(/(\d)\s*rb(?![a-zA-Z])\.?/gi, '$1K')
      .replace(/(\d)\s*jt(?![a-zA-Z])\.?/gi, '$1M')
      .replace(/(\d)\s*tsd(?![a-zA-Z])\.?/gi, '$1K')
      .replace(/(\d)\s*md(?![a-zA-Z])\.?/gi, '$1B')
      // Units that K / M / B can't express: zh/ja/ko 万 = 10,000 and 億 = 100 million, India's lakh = 100,000 and
      // crore = 10 million. Each becomes one sign that the number pattern below knows.
      .replace(/(\d)\s*(?:[千천]|\u0939(?:\u091C\u093C?|\u095B)\u093E\u0930)/g, '$1K')
      .replace(/(\d)\s*[万萬만]/g, '$1万')
      .replace(/(\d)\s*[億亿억]/g, '$1億')
      .replace(/(\d)\s*(?:(?:lakhs?|lacs?)(?![a-zA-Z])|\u0932\u093E\u0916)/gi, '$1ल')
      .replace(/(\d)\s*(?:(?:crores?|cr)(?![a-zA-Z])\.?|\u0915(?:\u0930\u094B(?:\u0921\u093C?|\u095C)|\u0970))/gi, '$1क')
      .trim();
    if (!str) return 0;

    // Extract the first number-like token with optional K/M/B suffix
    // Handles: "373,760 followers", "373Kfollowers", "120Kviews", "1.5M plays", "78,007 likes", "71.9K", "1,25M", "-1"
    const match = str.match(
      /(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d{1,3}(?:[ \u00A0\u202F]\d{3})+|-?\d+(?:[.,]\d+)?)\s*([kmbKMB万億लक])?(?=$|[^a-zA-Z0-9]|followers?|likes?|comments?|views?|plays?|reels?|posts?)/i
    );
    if (!match) return 0;

    let numPart = match[1].replace(/[\s\u00A0\u202F]+/g, '');
    const suffix = match[2] ? match[2].toUpperCase() : '';

    if (numPart.startsWith('-')) return 0;

    // Languages with 万, 億, lakh and crore never use a decimal comma: 1,234万 is 12.34 million.
    if (/[万億लक]/.test(suffix)) numPart = numPart.replace(/,/g, '');
    numPart = plainNumberText(numPart, Boolean(suffix));
    if (suffix) {
      // With suffix (e.g., "71.9K" or "1,5M" or "1,234.5K")
      const base = parseFloat(numPart);
      if (!Number.isFinite(base) || base < 0) return 0;
      const mult = { K: 1e3, 万: 1e4, ल: 1e5, M: 1e6, क: 1e7, 億: 1e8, B: 1e9 }[suffix] || 1;
      return Math.round(base * mult);
    }

    const parsed = parseFloat(numPart);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  }

  /**
   * Formats a number into Instagram's compact written K/M/B notation (e.g. 120000 -> "120K", 1500000 -> "1.5M", 850 -> "850").
   * @param {number|string|null|undefined} num
   * @returns {string}
   */
  function formatCompactCount(num) {
    if (typeof num === 'string') {
      const parsedFromStr = parseCount(num);
      if (parsedFromStr <= 0) return '0';
      return formatCompactCount(parsedFromStr);
    }
    const n = Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
    if (n <= 0) return '0';

    if (n >= 1e9) {
      const b = Math.round((n / 1e9) * 10) / 10;
      return (Number.isInteger(b) ? String(b) : b.toFixed(1)) + 'B';
    }

    if (n >= 1e6) {
      const m = Math.round((n / 1e6) * 10) / 10;
      if (m >= 1000) {
        const b = Math.round((n / 1e9) * 10) / 10;
        return (Number.isInteger(b) ? String(b) : b.toFixed(1)) + 'B';
      }
      return (Number.isInteger(m) ? String(m) : m.toFixed(1)) + 'M';
    }

    if (n >= 1e3) {
      const k = (n >= 1e5 && n % 100 !== 0)
        ? Math.round(n / 1e3)
        : Math.round((n / 1e3) * 10) / 10;
      if (k >= 1000) {
        return '1M';
      }
      return (Number.isInteger(k) ? String(k) : k.toFixed(1)) + 'K';
    }

    return String(n);
  }

  /**
   * Converts a raw or written count into the numeric value corresponding to Instagram's written K/M/B badge.
   * For example, "1.5M" -> 1,500,000; 1,542,891 -> 1,500,000 ("1.5M"); "120K" -> 120,000; 452,891 -> 453,000 ("453K").
   * @param {string|number|null|undefined} raw
   * @returns {number}
   */
  function roundToWrittenCount(raw) {
    if (raw === null || raw === undefined) return 0;
    if (typeof raw === 'string') {
      const cleaned = raw.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '').trim();
      if (
        /\d\s*(?:[kmbKMB]|هزار|میلیون|ملیون|ملین|میلیارد|ملیارد|mio|mln|mill(?:ion)?s?|[千천万萬만億亿억]|lakhs?|lacs?|crores?|cr|\u0939(?:\u091C\u093C?|\u095B)\u093E\u0930|\u0932\u093E\u0916|\u0915(?:\u0930\u094B(?:\u0921\u093C?|\u095C)|\u0970))\.?(?=$|[^a-zA-Z0-9]|followers?|likes?|comments?|views?|plays?|reels?|posts?)/i.test(
          cleaned
        )
      ) {
        return parseCount(cleaned);
      }
    }
    const parsed = parseCount(raw);
    if (parsed <= 0) return 0;
    return parseCount(formatCompactCount(parsed));
  }

  /**
   * Returns the View Rate (V.R.) band classification for a given V.R. percentage:
   * - Very low: ≤ 10%
   * - Low: 10%-15%
   * - Medium: 15%-30%
   * - High: 30%-50%
   * - Very high: ≥ 50%
   *
   * @param {number|string} vrPercent
   * @returns {{ band: string, range: string, label: string, vrBand: string, vrBandRange: string }}
   */
  function getViewRateBand(vrPercent) {
    const raw = typeof vrPercent === 'string' ? parseFloat(vrPercent.replace('%', '')) : Number(vrPercent);
    const vr = Number.isFinite(raw) && raw > 0 ? raw : 0;

    let band = 'Very low';
    let range = '≤ 10%';

    if (vr <= 10) {
      band = 'Very low';
      range = '≤ 10%';
    } else if (vr <= 15) {
      band = 'Low';
      range = '10%-15%';
    } else if (vr <= 30) {
      band = 'Medium';
      range = '15%-30%';
    } else if (vr < 50) {
      band = 'High';
      range = '30%-50%';
    } else {
      band = 'Very high';
      range = '≥ 50%';
    }

    return {
      band,
      range,
      label: band,
      vrBand: band,
      vrBandRange: range
    };
  }

  /**
   * Returns the Engagement Rate (E.R.) benchmark for a profile based on follower count:
   * - ≤ 1,000 followers: 8%
   * - 1,000 - 5,000 followers: 5.7%
   * - 5,000 - 10,000 followers: 4%
   * - 10,000 - 100,000 followers: 2.4%
   * - ≥ 100,000 followers: 1.7%
   *
   * @param {number|string} followers
   * @param {number|string} [erPercent=0]
   * @returns {{
   *   benchmark: number,
   *   formatted: string,
   *   tier: string,
   *   aboveBenchmark: boolean,
   *   erBenchmark: number,
   *   erBenchmarkFormatted: string,
   *   erBenchmarkTier: string,
   *   erAboveBenchmark: boolean
   * }}
   */
  function getErBenchmark(followers, erPercent = 0) {
    const f = typeof followers === 'number' ? Math.max(0, followers) : parseCount(followers);
    const rawEr = typeof erPercent === 'string' ? parseFloat(erPercent.replace('%', '')) : Number(erPercent);
    const er = Number.isFinite(rawEr) ? rawEr : 0;

    let benchmark = 8;
    let formatted = '8%';
    let tier = '≤ 1,000';

    if (f <= 1000) {
      benchmark = 8;
      formatted = '8%';
      tier = '≤ 1,000';
    } else if (f <= 5000) {
      benchmark = 5.7;
      formatted = '5.7%';
      tier = '1,000 - 5,000';
    } else if (f <= 10000) {
      benchmark = 4;
      formatted = '4%';
      tier = '5,000 - 10,000';
    } else if (f <= 100000) {
      benchmark = 2.4;
      formatted = '2.4%';
      tier = '10,000 - 100,000';
    } else {
      benchmark = 1.7;
      formatted = '1.7%';
      tier = '≥ 100,000';
    }

    const aboveBenchmark = er >= benchmark;

    return {
      benchmark,
      formatted,
      tier,
      aboveBenchmark,
      erBenchmark: benchmark,
      erBenchmarkFormatted: formatted,
      erBenchmarkTier: tier,
      erAboveBenchmark: aboveBenchmark
    };
  }

  /**
   * Determines whether a normalized or raw API/DOM post object represents a pinned post.
   * @param {object} post
   * @param {Set<string>} [domPinnedShortcodes]
   * @returns {boolean}
   */
  function isPostPinned(post, domPinnedShortcodes) {
    if (!post || typeof post !== 'object') return false;

    if (post.isPinned === true || post.is_pinned === true || post.pinned === true) {
      return true;
    }

    if (Array.isArray(post.pinned_for_users) && post.pinned_for_users.length > 0) {
      return true;
    }

    if (Array.isArray(post.timeline_pinned_user_ids) && post.timeline_pinned_user_ids.length > 0) {
      return true;
    }

    if (Array.isArray(post.clips_tab_pinned_user_ids) && post.clips_tab_pinned_user_ids.length > 0) {
      return true;
    }

    if (
      post.clips_metadata &&
      Array.isArray(post.clips_metadata.clips_tab_pinned_user_ids) &&
      post.clips_metadata.clips_tab_pinned_user_ids.length > 0
    ) {
      return true;
    }

    const shortcode = post.shortcode || post.code || '';
    if (shortcode && domPinnedShortcodes && domPinnedShortcodes.has(shortcode)) {
      return true;
    }

    return false;
  }

  /**
   * Normalizes a post/reel from Instagram Clips API (`rawPost.media`), GraphQL (`rawPost.node`),
   * v1 feed (`rawPost`), or DOM object.
   * @param {object} rawPost
   * @param {Set<string>} [domPinnedShortcodes]
   * @param {number} [index]
   * @returns {{
   *   shortcode: string,
   *   views: number,
   *   likes: number,
   *   likesHidden: boolean,
   *   comments: number,
   *   isPinned: boolean,
   *   isReel: boolean,
   *   isExplicitNonReel: boolean,
   *   timestamp: number,
   *   index: number
   * }}
   */
  function normalizePost(rawPost, domPinnedShortcodes, index = 0) {
    const base = rawPost && typeof rawPost === 'object' ? rawPost : {};
    const node = base.media && typeof base.media === 'object'
      ? base.media
      : base.node && typeof base.node === 'object'
        ? base.node
        : base;

    const shortcode = String(
      node.shortcode || node.code || node.id || base.shortcode || base.code || base.id || ''
    );

    const viewCandidates = [
      node.views,
      node.plays,
      node.play_count,
      node.ig_play_count,
      node.fb_play_count,
      node.view_count,
      node.video_view_count,
      node.video_play_count,
      node.clips_metadata?.play_count,
      node.clips_metadata?.ig_play_count,
      node.clips_metadata?.view_count,
      base.views,
      base.plays,
      base.play_count,
      base.ig_play_count,
      base.fb_play_count,
      base.view_count,
      base.video_view_count,
      base.video_play_count
    ].filter((v) => v !== undefined && v !== null);

    const hasViewField = viewCandidates.length > 0;
    const hasReliableSource = Boolean(
      (node.views !== undefined && node.views !== null && node.hasViews !== false && parseCount(node.views) > 0) ||
      (node.plays !== undefined && node.plays !== null && parseCount(node.plays) > 0) ||
      (node.play_count !== undefined && node.play_count !== null && parseCount(node.play_count) > 0) ||
      (node.ig_play_count !== undefined && node.ig_play_count !== null && parseCount(node.ig_play_count) > 0) ||
      (node.fb_play_count !== undefined && node.fb_play_count !== null && parseCount(node.fb_play_count) > 0) ||
      (node.video_play_count !== undefined && node.video_play_count !== null && parseCount(node.video_play_count) > 0) ||
      (node.clips_metadata?.play_count !== undefined && node.clips_metadata?.play_count !== null && parseCount(node.clips_metadata.play_count) > 0) ||
      (node.clips_metadata?.ig_play_count !== undefined && node.clips_metadata?.ig_play_count !== null && parseCount(node.clips_metadata.ig_play_count) > 0) ||
      (base.views !== undefined && base.views !== null && base.hasViews !== false && parseCount(base.views) > 0) ||
      (base.plays !== undefined && base.plays !== null && parseCount(base.plays) > 0) ||
      (base.play_count !== undefined && base.play_count !== null && parseCount(base.play_count) > 0) ||
      (base.ig_play_count !== undefined && base.ig_play_count !== null && parseCount(base.ig_play_count) > 0) ||
      (base.fb_play_count !== undefined && base.fb_play_count !== null && parseCount(base.fb_play_count) > 0) ||
      (base.video_play_count !== undefined && base.video_play_count !== null && parseCount(base.video_play_count) > 0)
    );
    const hasReliableViews =
      node.hasReliableViews === false || base.hasReliableViews === false
        ? false
        : Boolean(node.hasReliableViews === true || base.hasReliableViews === true || hasReliableSource);

    let rawLikes = 0;
    if (node.likes !== undefined) {
      rawLikes = node.likes;
    } else if (node.like_count !== undefined) {
      rawLikes = node.like_count;
    } else if (node.edge_media_preview_like && node.edge_media_preview_like.count !== undefined) {
      rawLikes = node.edge_media_preview_like.count;
    } else if (node.edge_liked_by && node.edge_liked_by.count !== undefined) {
      rawLikes = node.edge_liked_by.count;
    } else if (base.likes !== undefined) {
      rawLikes = base.likes;
    }
    // Creators can hide the like count: Instagram then sends -1 (or no value) instead of a number.
    // That means "unknown", not zero likes, so it must not be averaged in as 0.
    const likes = parseCount(rawLikes);
    const likesHidden = likes === 0 && Boolean(
      node.likesHidden === true ||
      base.likesHidden === true ||
      node.like_and_view_counts_disabled === true ||
      base.like_and_view_counts_disabled === true ||
      rawLikes === null ||
      Number(rawLikes) < 0
    );

    let rawComments = 0;
    if (node.comments !== undefined) {
      rawComments = node.comments;
    } else if (node.comment_count !== undefined) {
      rawComments = node.comment_count;
    } else if (node.edge_media_to_comment && node.edge_media_to_comment.count !== undefined) {
      rawComments = node.edge_media_to_comment.count;
    } else if (node.edge_media_preview_comment && node.edge_media_preview_comment.count !== undefined) {
      rawComments = node.edge_media_preview_comment.count;
    } else if (base.comments !== undefined) {
      rawComments = base.comments;
    }

    const timestamp = Number(
      node.timestamp ?? node.taken_at_timestamp ?? node.taken_at ?? base.timestamp ?? base.taken_at_timestamp ?? 0
    );

    const pinned =
      isPostPinned(node, domPinnedShortcodes) ||
      (base !== node && isPostPinned(base, domPinnedShortcodes));

    const explicitFalseFlag = Boolean(
      node.isReel === false ||
      node.is_reel === false ||
      base.isReel === false ||
      base.is_reel === false
    );

    const isPhotoOrCarouselType =
      node.media_type === 1 ||
      node.media_type === 8 ||
      node.__typename === 'GraphImage' ||
      node.__typename === 'XDTGraphImage' ||
      node.__typename === 'GraphSidecar' ||
      node.__typename === 'XDTGraphSidecar' ||
      (node.is_video === false && node.product_type !== 'clips' && node.isReel !== true);

    const isExplicitNonReel = Boolean(
      node.isExplicitNonReel === true ||
      base.isExplicitNonReel === true ||
      isPhotoOrCarouselType ||
      explicitFalseFlag
    );

    const parsedViews = viewCandidates.length > 0
      ? Math.max(0, ...viewCandidates.map((v) => roundToWrittenCount(v)))
      : 0;
    const hasReelIndicator = Boolean(
      node.isReel === true ||
      node.is_reel === true ||
      base.isReel === true ||
      base.is_reel === true ||
      node.is_video === true ||
      node.media_type === 2 ||
      node.product_type === 'clips' ||
      node.__typename === 'GraphVideo' ||
      node.__typename === 'XDTGraphVideo' ||
      Array.isArray(node.video_versions) ||
      Boolean(node.video_url) ||
      Boolean(base.media && typeof base.media === 'object') ||
      (hasViewField && (parsedViews > 0 || node.hasViews !== false))
    );

    const isReel = isExplicitNonReel ? false : hasReelIndicator;

    return {
      shortcode,
      views: parsedViews,
      viewsFormatted: formatCompactCount(parsedViews),
      hasReliableViews,
      likes,
      likesHidden,
      comments: parseCount(rawComments),
      isPinned: Boolean(pinned),
      isReel: Boolean(isReel),
      isExplicitNonReel,
      timestamp: Number.isFinite(timestamp) ? timestamp : 0,
      index
    };
  }

  /**
   * Marks any top-3 grid items (index 0..2) whose timestamps are older than
   * subsequent chronological items as pinned.
   * @param {Array<object>} list
   */
  function markTimestampInvertedPins(list) {
    for (let i = 0; i < Math.min(3, list.length); i++) {
      const candidate = list[i];
      if (!candidate.isPinned && candidate.timestamp > 0) {
        const hasNewerSubsequentPost = list
          .slice(i + 1)
          .some((later) => later.timestamp > candidate.timestamp);
        if (hasNewerSubsequentPost) {
          candidate.isPinned = true;
        }
      }
    }
  }

  /**
   * Normalizes an array of raw posts and marks any top-3 grid posts (index 0..2)
   * whose timestamps are older than subsequent chronological posts as pinned.
   * @param {Array<object>} rawPosts
   * @param {Set<string>} [domPinnedShortcodes]
   * @returns {Array<object>}
   */
  function normalizeAndDetectPinnedPosts(rawPosts, domPinnedShortcodes) {
    if (!Array.isArray(rawPosts) || rawPosts.length === 0) return [];
    const normalized = rawPosts.map((p, idx) => normalizePost(p, domPinnedShortcodes, idx));
    markTimestampInvertedPins(normalized);

    const reelsOnly = normalized.filter((p) => p.isReel === true);
    if (reelsOnly.length > 0 && reelsOnly.length < normalized.length) {
      markTimestampInvertedPins(reelsOnly);
    }

    return normalized;
  }

  /**
   * Filters out all pinned posts (and optionally the single most recent post/reel)
   * and selects up to 6 recent non-pinned reels/posts.
   * - If the list contains both explicit reels (`isReel === true`) and non-reels (`isReel === false`),
   *   filters to `isReel === true` first.
   * - If no items have `isReel === true` (e.g. legacy test inputs with only `{ likes, comments }`),
   *   keeps all items for backward compatibility.
   * - Supports `options.excludeMostRecent === true` to skip the #1 newest non-pinned post/reel.
   *
   * @param {Array<object>} rawPosts
   * @param {Set<string>} [domPinnedShortcodes]
   * @param {number|object} [limit=6]
   * @param {{ excludeMostRecent?: boolean, limit?: number }} [options={}]
   * @returns {Array<object>}
   */
  function selectRecentNonPinnedPosts(rawPosts, domPinnedShortcodes, limit = RECENT_POSTS_LIMIT, options = {}) {
    let opts = options || {};
    let effectiveLimit = RECENT_POSTS_LIMIT;
    if (limit && typeof limit === 'object') {
      opts = limit;
      effectiveLimit = typeof opts.limit === 'number' ? opts.limit : RECENT_POSTS_LIMIT;
    } else if (typeof limit === 'number') {
      effectiveLimit = limit;
    }
    effectiveLimit = Math.max(0, effectiveLimit);

    const normalized = normalizeAndDetectPinnedPosts(rawPosts, domPinnedShortcodes);
    if (normalized.length === 0) return [];

    const skipCount = opts && opts.excludeMostRecent === true ? 1 : 0;
    const hasReels = normalized.some((p) => p.isReel === true);
    const pool = hasReels ? normalized.filter((p) => p.isReel === true) : normalized;

    const nonPinned = pool.filter((p) => !p.isPinned);

    // If all posts carry valid positive timestamps, sort descending by timestamp (most recent first)
    const allHaveTimestamps = nonPinned.length > 1 && nonPinned.every((p) => p.timestamp > 0);
    if (allHaveTimestamps) {
      nonPinned.sort((a, b) => b.timestamp - a.timestamp || a.index - b.index);
    }

    return nonPinned.slice(skipCount, skipCount + effectiveLimit);
  }

  /**
   * Calculates engagement & view rate metrics for a profile based on up to 6 recent non-pinned reels/posts.
   * Formulas:
   * - AV VIEW = Math.round(sum(views) / count), formatted in K/M style via formatCompactCount
   * - AV LIKE = Math.round(sum(likes) / count of reels whose likes aren't hidden)
   * - AV COMMENTS = Math.round(sum(comments) / count)
   * - ER (%) = ((AV LIKE + AV COMMENTS) / followers) * 100, rounded to 2 decimal places
   * - V.R. (%) = (AV VIEW / followers) * 100, rounded to 2 decimal places
   * - LIKES PER COMMENT = AV LIKE / AV COMMENTS, rounded to 1 decimal place
   *
   * @param {{
   *   username: string,
   *   followers: number|string,
   *   posts: Array<object>,
   *   domPinnedShortcodes?: Set<string>|Array<string>,
   *   excludeMostRecent?: boolean,
   *   pricePerReel?: string|number
   * }} input
   * @returns {object}
   */
  function calculateProfileMetrics(input) {
    const safeInput = input && typeof input === 'object' ? input : {};
    const cleanUsername = extractCleanUsername(safeInput.username);

    const followers = parseCount(safeInput.followers);
    const rawPosts = Array.isArray(safeInput.posts) ? safeInput.posts : [];
    const domPinned = safeInput.domPinnedShortcodes instanceof Set
      ? safeInput.domPinnedShortcodes
      : new Set(Array.isArray(safeInput.domPinnedShortcodes) ? safeInput.domPinnedShortcodes : []);
    const excludeMostRecent = Boolean(safeInput.excludeMostRecent);

    const normalizedAll = normalizeAndDetectPinnedPosts(rawPosts, domPinned);
    const hasReels = normalizedAll.some((p) => p.isReel === true);
    const pool = hasReels
      ? normalizedAll.filter((p) => p.isReel === true)
      : normalizedAll;

    const pinnedSkipped = normalizedAll.filter((p) => p.isPinned).length;
    const nonPinnedPoolCount = pool.filter((p) => !p.isPinned).length;
    const mostRecentSkipped = excludeMostRecent && nonPinnedPoolCount > 0 ? 1 : 0;

    const recentPosts = selectRecentNonPinnedPosts(rawPosts, domPinned, RECENT_POSTS_LIMIT, {
      excludeMostRecent
    });
    const count = recentPosts.length;

    // Keep the exact reels that were averaged so a wrong row can be inspected and fixed per reel.
    const reels = recentPosts.map((post) => {
      const views = Math.max(0, Math.round(Number(post.views) || 0));
      const likes = Math.max(0, Math.round(Number(post.likes) || 0));
      const comments = Math.max(0, Math.round(Number(post.comments) || 0));
      // A Reel can't have more likes than plays: a "views" value below the likes is a misread
      // tile number (often the comment count) and must not be averaged in as views.
      const viewsSuspect = Boolean(post.isReel && views > 0 && likes > views);
      return {
        shortcode: String(post.shortcode || ''),
        url: buildPostUrl(post.shortcode, post.isReel),
        views: viewsSuspect ? 0 : views,
        likes,
        likesHidden: Boolean(post.likesHidden) && likes === 0,
        comments,
        isReel: Boolean(post.isReel),
        timestamp: Number(post.timestamp) || 0,
        viewsSuspect,
        excluded: false
      };
    });

    const totals = computeReelAverages(reels);
    const derived = deriveRateMetrics(followers, totals.avgViews, totals.avgLikes, totals.avgComments, totals);

    const pricePerReel =
      safeInput.pricePerReel !== undefined && safeInput.pricePerReel !== null
        ? String(safeInput.pricePerReel).trim()
        : '';
    const contactInfo =
      safeInput.contactInfo !== undefined && safeInput.contactInfo !== null
        ? String(safeInput.contactInfo).trim()
        : '';

    return {
      username: cleanUsername,
      profileUrl: cleanUsername ? `https://www.instagram.com/${cleanUsername}/` : 'https://www.instagram.com/',
      followers,
      ...derived,
      pricePerReel,
      contactInfo,
      postsAnalyzed: count,
      pinnedSkipped,
      mostRecentSkipped,
      excludeMostRecent,
      reels,
      dataSource: typeof safeInput.dataSource === 'string' ? safeInput.dataSource : '',
      apiNote: typeof safeInput.apiNote === 'string' ? safeInput.apiNote : '',
      // A fresh scrape replaces a row that came from an imported file: clear the file tag.
      importedFrom: '',
      importedAt: '',
      manuallyEdited: false,
      editedAt: '',
      scrapedAt: new Date().toISOString()
    };
  }

  /**
   * Instagram post URL for a shortcode ('' when the id isn't a real shortcode).
   * @param {string} shortcode
   * @param {boolean} [isReel]
   * @returns {string}
   */
  function buildPostUrl(shortcode, isReel) {
    const code = String(shortcode || '');
    if (!/^[A-Za-z0-9_-]{5,}$/.test(code) || /^\d+$/.test(code) || /^dom_post_/i.test(code)) return '';
    return `https://www.instagram.com/${isReel ? 'reel' : 'p'}/${code}/`;
  }

  /** True when the creator hid this reel's like count (its likes are unknown, not zero). */
  function hasHiddenLikes(reel) {
    return Boolean(reel && reel.likesHidden === true && !(Number(reel.likes) > 0));
  }

  /**
   * Averages views / likes / comments over the reels that are not excluded. Views are averaged
   * only over reels whose play count is known (> 0), likes only over reels that don't hide them.
   * @param {Array<{views:number, likes:number, likesHidden?:boolean, comments:number, excluded?:boolean}>} reels
   */
  function computeReelAverages(reels) {
    const used = (Array.isArray(reels) ? reels : []).filter((r) => r && !r.excluded);
    const count = used.length;
    const totalViews = used.reduce((acc, r) => acc + (Number(r.views) || 0), 0);
    const totalLikes = used.reduce((acc, r) => acc + (Number(r.likes) || 0), 0);
    const totalComments = used.reduce((acc, r) => acc + (Number(r.comments) || 0), 0);
    const withViews = used.filter((r) => (Number(r.views) || 0) > 0).length;
    const withLikes = used.filter((r) => !hasHiddenLikes(r)).length;
    return {
      count,
      likesKnownCount: withLikes,
      totalViews,
      totalLikes,
      totalComments,
      avgViews: withViews > 0 ? Math.round(totalViews / withViews) : 0,
      avgLikes: withLikes > 0 ? Math.round(totalLikes / withLikes) : 0,
      avgComments: count > 0 ? Math.round(totalComments / count) : 0
    };
  }

  /**
   * ER / V.R. / bands / likes-per-comment from followers and the three averages.
   */
  function deriveRateMetrics(followersRaw, avgViewsRaw, avgLikesRaw, avgCommentsRaw, totals) {
    const followers = Math.max(0, Math.round(Number(followersRaw) || 0));
    const avgViews = Math.max(0, Math.round(Number(avgViewsRaw) || 0));
    const avgLikes = Math.max(0, Math.round(Number(avgLikesRaw) || 0));
    const avgComments = Math.max(0, Math.round(Number(avgCommentsRaw) || 0));

    const erRaw = followers > 0 ? ((avgLikes + avgComments) / followers) * 100 : 0;
    const er = Number.isFinite(erRaw) ? Number(erRaw.toFixed(2)) : 0;
    const erBench = getErBenchmark(followers, er);

    const vrRaw = followers > 0 ? (avgViews / followers) * 100 : 0;
    const vr = Number.isFinite(vrRaw) ? Number(vrRaw.toFixed(2)) : 0;
    const vrBandInfo = getViewRateBand(vr);

    const totalLikes = totals && Number(totals.totalLikes) ? Number(totals.totalLikes) : 0;
    const totalComments = totals && Number(totals.totalComments) ? Number(totals.totalComments) : 0;
    // Likes may cover fewer reels than comments (hidden likes): scale so both are per reel.
    const likesScale = totals && totals.likesKnownCount > 0 ? totals.count / totals.likesKnownCount : 1;
    const lpcRaw = avgComments > 0
      ? avgLikes / avgComments
      : totalComments > 0
        ? (totalLikes * likesScale) / totalComments
        : 0;
    const likesPerComment = Number.isFinite(lpcRaw) ? Math.round(lpcRaw * 10) / 10 : 0;

    return {
      er,
      erFormatted: er.toFixed(2) + '%',
      erBenchmark: erBench.benchmark,
      erBenchmarkFormatted: erBench.formatted,
      erBenchmarkTier: erBench.tier,
      erAboveBenchmark: erBench.aboveBenchmark,
      vr,
      vrFormatted: vr.toFixed(2) + '%',
      vrBand: vrBandInfo.band,
      vrBandRange: vrBandInfo.range,
      avgViews,
      avgViewsFormatted: formatCompactCount(avgViews),
      avgLikes,
      avgComments,
      likesPerComment
    };
  }

  /**
   * A row without its reels (imported from a file) may have ER / V.R. / likes per comment that its
   * own counts can't reproduce: the file had no counts, or rounded ones ("5.1K"). Keeps each of
   * them in `derived` unless an edit changed the counts it is made of.
   */
  function keepWrittenRates(base, derived, followers) {
    const same = (key) => (Number(base[key]) || 0) === derived[key];
    const sameFollowers = (Number(base.followers) || 0) === followers;
    const noLikesOrComments = derived.avgLikes === 0 && derived.avgComments === 0;
    const sameLikesAndComments = same('avgLikes') && same('avgComments');

    if (Number(base.er) > 0 && sameLikesAndComments && (sameFollowers || noLikesOrComments)) {
      const bench = getErBenchmark(followers, base.er);
      Object.assign(derived, {
        er: base.er,
        erFormatted: Number(base.er).toFixed(2) + '%',
        erBenchmark: bench.benchmark,
        erBenchmarkFormatted: bench.formatted,
        erBenchmarkTier: bench.tier,
        erAboveBenchmark: bench.aboveBenchmark
      });
    }
    if (Number(base.vr) > 0 && same('avgViews') && (sameFollowers || derived.avgViews === 0)) {
      const band = getViewRateBand(base.vr);
      Object.assign(derived, {
        vr: base.vr,
        vrFormatted: Number(base.vr).toFixed(2) + '%',
        vrBand: band.band,
        vrBandRange: band.range
      });
    }
    if (Number(base.likesPerComment) > 0 && sameLikesAndComments) derived.likesPerComment = base.likesPerComment;
  }

  /**
   * Applies manual corrections to a stored profile and recomputes every derived metric.
   * `edits` may contain followers, avgViews, avgLikes, avgComments, reels (edited copies with
   * `excluded` flags), pricePerReel and contactInfo. Explicit averages win over reel averages.
   * @param {object} profile
   * @param {object} edits
   * @returns {object}
   */
  function recalculateProfileMetrics(profile, edits) {
    const base = profile && typeof profile === 'object' ? profile : {};
    const e = edits && typeof edits === 'object' ? edits : {};
    const num = (v, fallback) => {
      if (v === undefined || v === null || v === '') return fallback;
      const n = typeof v === 'number' ? v : parseCount(String(v));
      return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
    };

    const reels = Array.isArray(e.reels)
      ? e.reels.map((r) => ({
          ...r,
          views: num(r.views, 0),
          likes: num(r.likes, 0),
          likesHidden: Boolean(r.likesHidden) && num(r.likes, 0) === 0,
          comments: num(r.comments, 0),
          excluded: Boolean(r.excluded),
          viewsSuspect: false
        }))
      : Array.isArray(base.reels) ? base.reels : [];
    const reelTotals = computeReelAverages(reels);
    const hasReels = reels.length > 0;

    const followers = num(e.followers, Number(base.followers) || 0);
    const avgViews = num(e.avgViews, hasReels && Array.isArray(e.reels) ? reelTotals.avgViews : Number(base.avgViews) || 0);
    const avgLikes = num(e.avgLikes, hasReels && Array.isArray(e.reels) ? reelTotals.avgLikes : Number(base.avgLikes) || 0);
    const avgComments = num(e.avgComments, hasReels && Array.isArray(e.reels) ? reelTotals.avgComments : Number(base.avgComments) || 0);

    const derived = deriveRateMetrics(followers, avgViews, avgLikes, avgComments, reelTotals);
    if (!hasReels) keepWrittenRates(base, derived, followers);
    const text = (v, fallback) => (v === undefined || v === null ? fallback : String(v).trim());

    return {
      ...base,
      followers,
      ...derived,
      reels,
      postsAnalyzed: hasReels ? reelTotals.count : Number(base.postsAnalyzed) || 0,
      pricePerReel: text(e.pricePerReel, base.pricePerReel || ''),
      contactInfo: text(e.contactInfo, base.contactInfo || ''),
      manuallyEdited: true,
      editedAt: new Date().toISOString()
    };
  }

  /**
   * Flags rows that are probably mis-scraped so they can be checked / fixed.
   * @param {object} profile
   * @returns {{ level: 'ok'|'warn', issues: string[] }}
   */
  function assessProfileQuality(profile) {
    const p = profile && typeof profile === 'object' ? profile : {};
    const issues = [];
    const followers = Number(p.followers) || 0;
    const avgViews = Number(p.avgViews) || 0;
    const avgLikes = Number(p.avgLikes) || 0;
    const avgComments = Number(p.avgComments) || 0;
    const posts = Number(p.postsAnalyzed) || 0;

    if (followers <= 0) issues.push('Follower count is missing.');
    if (posts > 0 && posts < QUALITY_LIMITS.minPostsForConfidence) {
      issues.push(`Only ${posts} reel(s) could be read.`);
    }
    if (avgViews > 0 && avgLikes > avgViews) issues.push('Average likes are higher than average views.');
    if (avgViews > 0 && avgComments > 0 && avgViews === avgComments) {
      issues.push('Average views equal average comments — views were probably misread.');
    }
    if (avgViews <= 0 && posts > 0) issues.push('Reel views could not be read.');
    if ((Number(p.vr) || 0) > QUALITY_LIMITS.maxPlausibleVr) {
      issues.push('V.R. is unusually high — check that the right reels were used.');
    }
    if ((Number(p.er) || 0) > QUALITY_LIMITS.maxPlausibleEr) issues.push('ER is unusually high.');
    if (Array.isArray(p.reels) && p.reels.some((r) => r && r.viewsSuspect)) {
      issues.push('Some reel view counts looked wrong and were ignored.');
    }
    const usedReels = Array.isArray(p.reels) ? p.reels.filter((r) => r && !r.excluded) : [];
    const hiddenLikes = usedReels.filter(hasHiddenLikes).length;
    if (hiddenLikes > 0 && hiddenLikes < usedReels.length) {
      issues.push(
        `Likes are hidden on ${hiddenLikes} of ${usedReels.length} reels — AV LIKE and ER use the other ${usedReels.length - hiddenLikes}.`
      );
    } else if (hiddenLikes > 0 && avgLikes <= 0) {
      issues.push('Likes are hidden on every reel — AV LIKE is unknown and ER counts comments only.');
    }
    if (p.dataSource === 'tiles') {
      issues.push(
        p.apiNote
          ? `Numbers were read from the page tiles (less reliable): ${p.apiNote}.`
          : 'Numbers were read from the page tiles (Instagram API unavailable) — less reliable.'
      );
    }
    return { level: issues.length > 0 && !p.manuallyEdited ? 'warn' : 'ok', issues };
  }

  /**
   * Formats an integer with thousand commas (e.g. 373760 -> "373,760").
   * @param {number} num
   * @returns {string}
   */
  function formatNumberWithCommas(num) {
    const n = Number(num) || 0;
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * Formats Likes Per Comment (e.g. 88.7 -> "88.7", 185 -> "185").
   * @param {number} num
   * @returns {string}
   */
  function formatLikesPerComment(num) {
    const n = Number(num) || 0;
    const rounded = Math.round(n * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  /**
   * Escapes a CSV cell value.
   * @param {string|number} val
   * @returns {string}
   */
  function escapeCsvCell(val) {
    let str = String(val ?? '');
    // Neutralize spreadsheet formula injection (e.g. a Price/REEL typed as "=HYPERLINK(...)").
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  const PHONE_LIKE_REGEX = /^\+?[\d\s().-]{5,}$/;

  /**
   * CSV cell for ID/Phone. Phone numbers ("+98 912 000 0000", "0912…") are written as a quoted
   * text literal (="…") so spreadsheets neither treat the leading "+" as a formula nor drop
   * leading zeros. Anything else goes through the normal formula-injection guard.
   */
  function escapeCsvContactCell(val) {
    const str = String(val ?? '').trim();
    if (str && PHONE_LIKE_REGEX.test(str)) {
      return '"=""' + str + '"""';
    }
    return escapeCsvCell(str);
  }

  /**
   * Text for an ID/Phone cell written to Google Sheets with USER_ENTERED semantics: a leading
   * apostrophe makes Sheets store "+98 …" / "=…" / "-…" / "@…" as plain text (the apostrophe is
   * hidden) instead of trying to evaluate it.
   */
  function toSheetTextValue(val) {
    const str = String(val ?? '').trim();
    return /^[=+\-@]/.test(str) ? "'" + str : str;
  }

  /** Like toSheetTextValue, for ID/Phone: "09121234567" stays text too, or Sheets drops the zero. */
  function toSheetContactValue(val) {
    const str = String(val ?? '').trim();
    return PHONE_LIKE_REGEX.test(str) ? "'" + str : toSheetTextValue(str);
  }

  /**
   * Generates a UTF-8 CSV string matching the 10 columns:
   * USERNAME, Follower, ER, V.R., AV VIEW, AV LIKE, AV COMMENTS, LIKES PER COMMENT, Price/REEL
   * Includes UTF-8 BOM so Microsoft Excel opens it with proper encoding.
   * @param {Array<object>} profiles
   * @returns {string}
   */
  function generateCsvContent(profiles) {
    const headers = SHEET_COLUMNS.slice();
    const rows = [headers.map(escapeCsvCell).join(',')];

    const list = Array.isArray(profiles) ? profiles : [];
    for (const item of list) {
      const username = String(item.username || '').trim();
      const followersStr = formatNumberWithCommas(item.followers);
      const erStr = typeof item.erFormatted === 'string'
        ? item.erFormatted
        : Number(item.er || 0).toFixed(2) + '%';
      const vrStr = typeof item.vrFormatted === 'string'
        ? item.vrFormatted
        : Number(item.vr || 0).toFixed(2) + '%';
      const avgViewsStr = (typeof item.avgViewsFormatted === 'string' && item.avgViewsFormatted)
        ? item.avgViewsFormatted
        : formatCompactCount(item.avgViews);
      const avgLikesStr = formatNumberWithCommas(item.avgLikes);
      const avgCommentsStr = formatNumberWithCommas(item.avgComments);
      const lpcStr = formatLikesPerComment(item.likesPerComment);
      const priceStr = item.pricePerReel !== undefined && item.pricePerReel !== null
        ? String(item.pricePerReel).trim()
        : '';
      const contactStr = item.contactInfo !== undefined && item.contactInfo !== null
        ? String(item.contactInfo).trim()
        : '';

      rows.push(
        [username, followersStr, erStr, vrStr, avgViewsStr, avgLikesStr, avgCommentsStr, lpcStr, priceStr]
          .map(escapeCsvCell)
          .concat(escapeCsvContactCell(contactStr))
          .join(',')
      );
    }

    return '\uFEFF' + rows.join('\r\n') + '\r\n';
  }

  // ============================================================================
  // Native OpenXML (.xlsx) Generator with Clickable Username Hyperlinks & Styling
  // ============================================================================

  function escapeXml(str) {
    return String(str ?? '')
      // Control characters (e.g. pasted into Price/REEL) are illegal in XML 1.0 and made Excel
      // reject the whole .xlsx as corrupt.
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * escapeXml for text that Excel shows. Excel reads "_x2020_" in it as the character U+2020, so
   * a name like "ali_x2020_" needs its underscore written as "_x005F_".
   */
  function escapeXlsxText(str) {
    return escapeXml(str).replace(/_(?=x[0-9a-f]{4}_)/gi, '_x005F_');
  }

  // Precomputed CRC32 table for ZIP archive creation
  const CRC32_TABLE = (function () {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function stringToUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    return Uint8Array.from(Buffer.from(str, 'utf8'));
  }

  /**
   * Packs an array of { name: string, data: Uint8Array } into a valid ZIP Uint8Array (Store method).
   * @param {Array<{ name: string, data: Uint8Array }>} files
   * @returns {Uint8Array}
   */
  function createZipArchive(files) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
      const nameBytes = stringToUtf8Bytes(file.name);
      const dataBytes = file.data;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (30 bytes + file name)
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true); // signature
      lv.setUint16(4, 20, true);         // version needed (2.0)
      lv.setUint16(6, 0x0800, true);     // general purpose bit flag (UTF-8)
      lv.setUint16(8, 0, true);          // compression method (0 = Store)
      lv.setUint16(10, 0, true);         // last mod file time
      lv.setUint16(12, 0x5421, true);    // last mod file date
      lv.setUint32(14, crc, true);       // crc-32
      lv.setUint32(18, size, true);      // compressed size
      lv.setUint32(22, size, true);      // uncompressed size
      lv.setUint16(26, nameBytes.length, true); // file name length
      lv.setUint16(28, 0, true);         // extra field length
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      // Central directory file header (46 bytes + file name)
      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true); // signature
      cv.setUint16(4, 20, true);         // version made by
      cv.setUint16(6, 20, true);         // version needed
      cv.setUint16(8, 0x0800, true);     // general purpose bit flag (UTF-8)
      cv.setUint16(10, 0, true);         // compression method (0 = Store)
      cv.setUint16(12, 0, true);         // last mod time
      cv.setUint16(14, 0x5421, true);    // last mod date
      cv.setUint32(16, crc, true);       // crc-32
      cv.setUint32(20, size, true);      // compressed size
      cv.setUint32(24, size, true);      // uncompressed size
      cv.setUint16(28, nameBytes.length, true); // file name length
      cv.setUint16(30, 0, true);         // extra field length
      cv.setUint16(32, 0, true);         // file comment length
      cv.setUint16(34, 0, true);         // disk number start
      cv.setUint16(36, 0, true);         // internal file attributes
      cv.setUint32(38, 0, true);         // external file attributes
      cv.setUint32(42, offset, true);    // relative offset of local header
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + size;
    }

    const centralSize = centralParts.reduce((acc, arr) => acc + arr.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);          // EOCD signature
    ev.setUint16(4, 0, true);                   // disk number
    ev.setUint16(6, 0, true);                   // central dir start disk
    ev.setUint16(8, files.length, true);        // entries on disk
    ev.setUint16(10, files.length, true);       // total entries
    ev.setUint32(12, centralSize, true);        // size of central directory
    ev.setUint32(16, offset, true);             // offset of central directory
    ev.setUint16(20, 0, true);                  // comment length

    const totalLength = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLength);
    let pos = 0;
    for (const part of localParts) {
      out.set(part, pos);
      pos += part.length;
    }
    for (const part of centralParts) {
      out.set(part, pos);
      pos += part.length;
    }
    out.set(eocd, pos);
    return out;
  }

  /**
   * Generates a complete, valid OpenXML (.xlsx) binary file (as Uint8Array) with 9 columns:
   * - USERNAME: Sky Blue (#78C8F0), clickable hyperlink to https://www.instagram.com/<username>/
   * - Follower: Green (#92D050), #,##0
   * - ER: Purple/Pink (#D878D8), 0.00%
   * - V.R.: Purple/Pink (#D878D8), 0.00%
   * - AV VIEW, AV LIKE, AV COMMENTS: Orange/Peach (#F4B084), #,##0
   * - LIKES PER COMMENT: Orange/Peach (#F4B084), numeric
   * - Price/REEL: Orange/Peach (#F4B084), empty cell at end of row by default (or shared string if set)
   *
   * @param {Array<object>} profiles
   * @returns {Uint8Array}
   */
  function generateXlsxBytes(profiles) {
    const list = Array.isArray(profiles) ? profiles : [];

    // Build shared strings table
    const sharedStrings = [];
    const sharedStringMap = new Map();
    function getSharedStringIndex(text) {
      const str = String(text ?? '');
      if (sharedStringMap.has(str)) {
        return sharedStringMap.get(str);
      }
      const idx = sharedStrings.length;
      sharedStrings.push(str);
      sharedStringMap.set(str, idx);
      return idx;
    }

    const headers = SHEET_COLUMNS.slice();
    // Header style IDs: 1=Blue, 2=Green, 3=Purple, 4=Orange
    const headerStyles = [1, 2, 3, 3, 4, 4, 4, 4, 4, 4];
    const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

    const sheetRowsXml = [];

    // Row 1: Header row
    const headerCellsXml = headers.map((h, cIdx) => {
      const sIdx = getSharedStringIndex(h);
      const ref = `${colLetters[cIdx]}1`;
      const styleId = headerStyles[cIdx];
      return `<c r="${ref}" t="s" s="${styleId}"><v>${sIdx}</v></c>`;
    });
    sheetRowsXml.push(`<row r="1" ht="22" customHeight="1">${headerCellsXml.join('')}</row>`);

    const hyperlinksXml = [];
    const sheetRelsXml = [];

    // Data rows (2 .. list.length + 1)
    list.forEach((item, idx) => {
      const rowNum = idx + 2;
      const rId = `rId${idx + 1}`;
      const username = String(item.username || '').trim();
      const profileUrl = item.profileUrl || (username ? `https://www.instagram.com/${username}/` : 'https://www.instagram.com/');
      const followers = Number(item.followers) || 0;
      const erDecimal = Number(((Number(item.er) || 0) / 100).toFixed(6));
      const vrDecimal = Number(((Number(item.vr) || 0) / 100).toFixed(6));
      const avgViewsText = (typeof item.avgViewsFormatted === 'string' && item.avgViewsFormatted)
        ? item.avgViewsFormatted
        : formatCompactCount(item.avgViews);
      const avgLikes = Number(item.avgLikes) || 0;
      const avgComments = Number(item.avgComments) || 0;
      const lpc = Math.round((Number(item.likesPerComment) || 0) * 10) / 10;
      const priceText = item.pricePerReel !== undefined && item.pricePerReel !== null
        ? String(item.pricePerReel).trim()
        : '';

      const uStrIdx = getSharedStringIndex(username);
      const avgViewsStrIdx = getSharedStringIndex(avgViewsText);
      const priceCellXml = priceText
        ? `<c r="I${rowNum}" t="s" s="8"><v>${getSharedStringIndex(priceText)}</v></c>`
        : `<c r="I${rowNum}" s="8"/>`;
      const contactText = item.contactInfo !== undefined && item.contactInfo !== null
        ? String(item.contactInfo).trim()
        : '';
      // Stored as text (shared string) so phone numbers keep leading zeros / "+".
      const contactCellXml = contactText
        ? `<c r="J${rowNum}" t="s" s="8"><v>${getSharedStringIndex(contactText)}</v></c>`
        : `<c r="J${rowNum}" s="8"/>`;

      const cells = [
        // Col A: USERNAME (shared string + hyperlink style 5)
        `<c r="A${rowNum}" t="s" s="5"><v>${uStrIdx}</v></c>`,
        // Col B: Follower (integer format #,##0 style 6)
        `<c r="B${rowNum}" s="6"><v>${Math.round(followers)}</v></c>`,
        // Col C: ER (percentage format 0.00% style 7)
        `<c r="C${rowNum}" s="7"><v>${erDecimal}</v></c>`,
        // Col D: V.R. (percentage format 0.00% style 7)
        `<c r="D${rowNum}" s="7"><v>${vrDecimal}</v></c>`,
        // Col E: AV VIEW (compact K/M shared string style 8)
        `<c r="E${rowNum}" t="s" s="8"><v>${avgViewsStrIdx}</v></c>`,
        // Col F: AV LIKE (integer format #,##0 style 6)
        `<c r="F${rowNum}" s="6"><v>${Math.round(avgLikes)}</v></c>`,
        // Col G: AV COMMENTS (integer format #,##0 style 6)
        `<c r="G${rowNum}" s="6"><v>${Math.round(avgComments)}</v></c>`,
        // Col H: LIKES PER COMMENT (general numeric style 8)
        `<c r="H${rowNum}" s="8"><v>${lpc}</v></c>`,
        // Col I: Price/REEL (empty cell by default)
        priceCellXml,
        // Col J: ID/Phone (empty cell by default at the end of the row)
        contactCellXml
      ];

      sheetRowsXml.push(`<row r="${rowNum}" ht="19" customHeight="1">${cells.join('')}</row>`);

      hyperlinksXml.push(
        `<hyperlink ref="A${rowNum}" r:id="${rId}" display="${escapeXlsxText(username)}" tooltip="Open @${escapeXlsxText(username)} on Instagram"/>`
      );
      sheetRelsXml.push(
        `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escapeXml(profileUrl)}" TargetMode="External"/>`
      );
    });

    const lastRow = Math.max(1, list.length + 1);
    const dimensionRef = `A1:J${lastRow}`;

    const contentTypesXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '  <Default Extension="xml" ContentType="application/xml"/>',
      '  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
      '  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
      '  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
      '  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>',
      '</Types>'
    ].join('\n');

    const rootRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
      '</Relationships>'
    ].join('\n');

    const workbookXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
      '  <sheets>',
      '    <sheet name="Crow Scrapper" sheetId="1" r:id="rId1"/>',
      '  </sheets>',
      '</workbook>'
    ].join('\n');

    const workbookRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>',
      '  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      '  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>',
      '</Relationships>'
    ].join('\n');

    const stylesXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
      '  <numFmts count="2">',
      '    <numFmt numFmtId="164" formatCode="#,##0"/>',
      '    <numFmt numFmtId="165" formatCode="0.00%"/>',
      '  </numFmts>',
      '  <fonts count="3">',
      '    <font><sz val="11"/><color rgb="FF000000"/><name val="Arial"/><family val="2"/></font>',
      '    <font><b/><sz val="11"/><color rgb="FF000000"/><name val="Arial"/><family val="2"/></font>',
      '    <font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Arial"/><family val="2"/></font>',
      '  </fonts>',
      '  <fills count="6">',
      '    <fill><patternFill patternType="none"/></fill>',
      '    <fill><patternFill patternType="gray125"/></fill>',
      '    <fill><patternFill patternType="solid"><fgColor rgb="FF78C8F0"/><bgColor indexed="64"/></patternFill></fill>',
      '    <fill><patternFill patternType="solid"><fgColor rgb="FF92D050"/><bgColor indexed="64"/></patternFill></fill>',
      '    <fill><patternFill patternType="solid"><fgColor rgb="FFD878D8"/><bgColor indexed="64"/></patternFill></fill>',
      '    <fill><patternFill patternType="solid"><fgColor rgb="FFF4B084"/><bgColor indexed="64"/></patternFill></fill>',
      '  </fills>',
      '  <borders count="2">',
      '    <border><left/><right/><top/><bottom/><diagonal/></border>',
      '    <border>',
      '      <left style="thin"><color rgb="FF000000"/></left>',
      '      <right style="thin"><color rgb="FF000000"/></right>',
      '      <top style="thin"><color rgb="FF000000"/></top>',
      '      <bottom style="thin"><color rgb="FF000000"/></bottom>',
      '      <diagonal/>',
      '    </border>',
      '  </borders>',
      '  <cellStyleXfs count="1">',
      '    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>',
      '  </cellStyleXfs>',
      '  <cellXfs count="9">',
      '    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
      '    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="0" fontId="1" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
      '  </cellXfs>',
      '</styleSheet>'
    ].join('\n');

    const sharedStringsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">`,
      ...sharedStrings.map((s) => `  <si><t>${escapeXlsxText(s)}</t></si>`),
      '</sst>'
    ].join('\n');

    const hyperlinksSection = hyperlinksXml.length > 0
      ? `  <hyperlinks>\n    ${hyperlinksXml.join('\n    ')}\n  </hyperlinks>\n`
      : '';

    const sheet1Xml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
      `  <dimension ref="${dimensionRef}"/>`,
      '  <sheetViews><sheetView workbookViewId="0"/></sheetViews>',
      '  <sheetFormatPr defaultRowHeight="19"/>',
      '  <cols>',
      '    <col min="1" max="1" width="22" customWidth="1"/>',
      '    <col min="2" max="2" width="16" customWidth="1"/>',
      '    <col min="3" max="3" width="14" customWidth="1"/>',
      '    <col min="4" max="4" width="14" customWidth="1"/>',
      '    <col min="5" max="5" width="16" customWidth="1"/>',
      '    <col min="6" max="6" width="16" customWidth="1"/>',
      '    <col min="7" max="7" width="18" customWidth="1"/>',
      '    <col min="8" max="8" width="22" customWidth="1"/>',
      '    <col min="9" max="9" width="16" customWidth="1"/>',
      '    <col min="10" max="10" width="22" customWidth="1"/>',
      '  </cols>',
      '  <sheetData>',
      '    ' + sheetRowsXml.join('\n    '),
      '  </sheetData>',
      hyperlinksSection.trimEnd(),
      '</worksheet>'
    ].filter(Boolean).join('\n');

    const zipEntries = [
      { name: '[Content_Types].xml', data: stringToUtf8Bytes(contentTypesXml) },
      { name: '_rels/.rels', data: stringToUtf8Bytes(rootRelsXml) },
      { name: 'xl/workbook.xml', data: stringToUtf8Bytes(workbookXml) },
      { name: 'xl/_rels/workbook.xml.rels', data: stringToUtf8Bytes(workbookRelsXml) },
      { name: 'xl/styles.xml', data: stringToUtf8Bytes(stylesXml) },
      { name: 'xl/sharedStrings.xml', data: stringToUtf8Bytes(sharedStringsXml) },
      { name: 'xl/worksheets/sheet1.xml', data: stringToUtf8Bytes(sheet1Xml) }
    ];

    if (sheetRelsXml.length > 0) {
      const sheet1RelsContent = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
        '  ' + sheetRelsXml.join('\n  '),
        '</Relationships>'
      ].join('\n');
      zipEntries.push({
        name: 'xl/worksheets/_rels/sheet1.xml.rels',
        data: stringToUtf8Bytes(sheet1RelsContent)
      });
    }

    return createZipArchive(zipEntries);
  }

  /**
   * Extracts the Instagram profile username from a URL pathname if it is a profile page.
   * Returns null for non-profile routes (like /p/, /reel/, /reels/, /explore/, /direct/, /stories/, etc.).
   * @param {string} pathname
   * @returns {string|null}
   */
  function extractProfileUsernameFromPath(pathname) {
    if (!pathname || typeof pathname !== 'string') return null;
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return null;

    const reserved = new Set([
      'p', 'reel', 'reels', 'tv', 'stories', 'explore', 'direct',
      'accounts', 'challenges', 'directory', 'about', 'legal',
      'developer', 'privacy', 'terms', 'session', 'api', 'graphql',
      'archive', 'saved', 'settings', 'your_activity', 'nametag'
    ]);

    const first = segments[0].toLowerCase();
    if (reserved.has(first)) return null;

    // Allow /<username>/ or /<username>/tagged/ or /<username>/reels/
    if (segments.length > 2) return null;
    if (segments.length === 2 && !['reels', 'tagged', 'feed', 'channel'].includes(segments[1].toLowerCase())) {
      return null;
    }

    // Valid Instagram username pattern: letters, digits, periods, underscores (1..30 chars)
    const candidate = segments[0];
    if (!/^[a-zA-Z0-9._]{1,30}$/.test(candidate)) return null;

    return candidate;
  }

  // ============================================================================
  // Shared Google Sheet Connection & Strict Profile Deduplication
  // ============================================================================

  /**
   * Extracts a clean username string (preserving original casing) from any username representation:
   * "@MMD.Fate", "https://www.instagram.com/mmd.fate/", "instagram.com/@mmd.fate",
   * '=HYPERLINK("https://www.instagram.com/mmd.fate/", "mmd.fate")', or '=HYPERLINK("https://www.instagram.com/mmd.fate/")'.
   * @param {string|null|undefined} raw
   * @returns {string}
   */
  function extractCleanUsername(raw) {
    if (raw === null || raw === undefined) return '';
    let str = String(raw).trim();
    if (!str) return '';

    // Unwrap Google Sheets =HYPERLINK("url", "label") or =HYPERLINK("url"; "label") or =HYPERLINK("url")
    const hyperlinkLabelMatch = str.match(/^=\s*HYPERLINK\s*\(\s*"[^"]*"\s*[,;]\s*"([^"]+)"\s*\)$/i);
    if (hyperlinkLabelMatch && hyperlinkLabelMatch[1]) {
      str = hyperlinkLabelMatch[1].trim();
    } else {
      const hyperlinkUrlMatch = str.match(/^=\s*HYPERLINK\s*\(\s*"([^"]+)"/i);
      if (hyperlinkUrlMatch && hyperlinkUrlMatch[1]) {
        str = hyperlinkUrlMatch[1].trim();
      }
    }

    str = str
      .replace(/^@+/, '')
      // "m." is the mobile site, "/_u/<name>" the form that opens the app.
      .replace(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:_u\/)?/i, '')
      .replace(/^@+/, '')
      .replace(/[/?#].*$/, '')
      .replace(/^@+/, '')
      .trim();

    return str;
  }

  /**
   * Normalizes any username representation (e.g. "@MMD.Fate", "https://www.instagram.com/mmd.fate/",
   * '=HYPERLINK("https://www.instagram.com/mmd.fate/", "mmd.fate")') into a canonical lowercase key.
   * @param {string|null|undefined} raw
   * @returns {string}
   */
  function normalizeUsernameKey(raw) {
    return extractCleanUsername(raw).toLowerCase();
  }

  /**
   * Strictly deduplicates an array of profile objects by normalized username key.
   * Preserves order of first appearance, updates metrics with the latest entry,
   * and preserves any non-empty `pricePerReel` if the newer entry has an empty `pricePerReel`.
   * @param {Array<object>} profiles
   * @returns {Array<object>}
   */
  function deduplicateProfiles(profiles) {
    if (!Array.isArray(profiles)) return [];
    const indexByKey = new Map();
    const result = [];

    for (const item of profiles) {
      if (!item || typeof item !== 'object') continue;
      const key = normalizeUsernameKey(item.username || item.profileUrl);
      if (!key) continue;

      const cleanUsername = extractCleanUsername(item.username || item.profileUrl) || key;

      const incomingPrice = item.pricePerReel !== undefined && item.pricePerReel !== null
        ? String(item.pricePerReel).trim()
        : '';
      const incomingContact = item.contactInfo !== undefined && item.contactInfo !== null
        ? String(item.contactInfo).trim()
        : '';

      const avgViewsFormatted = (typeof item.avgViewsFormatted === 'string' && item.avgViewsFormatted)
        ? item.avgViewsFormatted
        : formatCompactCount(item.avgViews);

      if (indexByKey.has(key)) {
        const existingIdx = indexByKey.get(key);
        const prev = result[existingIdx];
        const prevPrice = prev.pricePerReel !== undefined && prev.pricePerReel !== null
          ? String(prev.pricePerReel).trim()
          : '';
        const prevContact = prev.contactInfo !== undefined && prev.contactInfo !== null
          ? String(prev.contactInfo).trim()
          : '';
        const canonicalName = prev.username || cleanUsername.toLowerCase();
        result[existingIdx] = {
          ...prev,
          ...item,
          username: canonicalName,
          profileUrl: prev.profileUrl || item.profileUrl || `https://www.instagram.com/${canonicalName}/`,
          avgViewsFormatted,
          pricePerReel: incomingPrice || prevPrice,
          contactInfo: incomingContact || prevContact
        };
      } else {
        indexByKey.set(key, result.length);
        result.push({
          ...item,
          username: cleanUsername,
          profileUrl: item.profileUrl || `https://www.instagram.com/${cleanUsername}/`,
          avgViewsFormatted,
          pricePerReel: incomingPrice,
          contactInfo: incomingContact
        });
      }
    }

    return result;
  }

  /**
   * Parses a Shared Google Sheet URL or raw spreadsheet ID to extract `spreadsheetId` and `gid`.
   * @param {string} urlOrId
   * @returns {{ spreadsheetId: string, gid: number, isValid: boolean }}
   */
  function parseGoogleSheetUrl(urlOrId) {
    const str = String(urlOrId || '').trim();
    if (!str) {
      return { spreadsheetId: '', gid: 0, isValid: false };
    }

    // "/u/1/" is there when several Google accounts are signed in. "/d/e/…" is a published copy:
    // it has no spreadsheet ID and can't be written to.
    const urlMatch = str.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/(?!e\/)([a-zA-Z0-9-_]+)/);
    const gidMatch = str.match(/[?#&]gid=(\d+)/);
    const gid = gidMatch ? Number(gidMatch[1]) || 0 : 0;

    if (urlMatch && urlMatch[1]) {
      return {
        spreadsheetId: urlMatch[1],
        gid,
        isValid: true
      };
    }

    if (/^[a-zA-Z0-9-_]{15,120}$/.test(str)) {
      return {
        spreadsheetId: str,
        gid: 0,
        isValid: true
      };
    }

    return { spreadsheetId: '', gid: 0, isValid: false };
  }

  /**
   * Formats a profile record into the 9-column Google Sheet row array:
   * [ '=HYPERLINK("...", "...")', followers, erFormatted, vrFormatted, avgViewsFormatted, avgLikes, avgComments, likesPerComment, pricePerReel ]
   * @param {object} profile
   * @param {string} [fallbackPricePerReel='']
   * @returns {Array<string|number>}
   */
  function formatProfileForSheetRow(profile, fallbackPricePerReel = '', fallbackContactInfo = '') {
    const item = profile && typeof profile === 'object' ? profile : {};
    const cleanUsername = extractCleanUsername(item.username || item.profileUrl);
    // Always build the link from the validated username and escape quotes, so no stored value can
    // break out of the HYPERLINK() string literals and inject a different formula.
    const profileUrl = cleanUsername ? `https://www.instagram.com/${cleanUsername}/` : 'https://www.instagram.com/';
    const hyperlinkFormula = `=HYPERLINK("${profileUrl.replace(/"/g, '""')}", "${String(cleanUsername).replace(/"/g, '""')}")`;

    const followers = Math.round(Number(item.followers) || 0);
    const erFormatted = typeof item.erFormatted === 'string' && item.erFormatted
      ? item.erFormatted
      : Number(item.er || 0).toFixed(2) + '%';
    const vrFormatted = typeof item.vrFormatted === 'string' && item.vrFormatted
      ? item.vrFormatted
      : Number(item.vr || 0).toFixed(2) + '%';
    const avgViewsFormatted = typeof item.avgViewsFormatted === 'string' && item.avgViewsFormatted
      ? item.avgViewsFormatted
      : formatCompactCount(item.avgViews);
    const avgLikes = Math.round(Number(item.avgLikes) || 0);
    const avgComments = Math.round(Number(item.avgComments) || 0);
    const likesPerComment = Math.round((Number(item.likesPerComment) || 0) * 10) / 10;

    // The extension's own copy is neutralized like ID/Phone: a Price/REEL such as
    // "=IMPORTDATA(…)" (typed, or coming from an imported file) must never run as a formula in
    // the user's sheet (USER_ENTERED evaluates it).
    const ownPrice = item.pricePerReel !== undefined && item.pricePerReel !== null
      ? toSheetTextValue(item.pricePerReel)
      : '';
    const existingPrice = fallbackPricePerReel !== undefined && fallbackPricePerReel !== null
      ? String(fallbackPricePerReel).trim()
      : '';
    // The sheet is the shared source of truth for Price/REEL (README: "preserves any Price/REEL
    // value you already entered"): a value typed in the sheet wins over the extension's copy.
    const pricePerReel = existingPrice || ownPrice || '';

    const ownContact = item.contactInfo !== undefined && item.contactInfo !== null
      ? String(item.contactInfo).trim()
      : '';
    const existingContact = fallbackContactInfo !== undefined && fallbackContactInfo !== null
      ? String(fallbackContactInfo).trim()
      : '';
    // Same rule as Price/REEL: an ID/Phone typed in the sheet wins over the extension's copy.
    const contactInfo = toSheetContactValue(existingContact || ownContact || '');

    const row = [
      hyperlinkFormula,
      followers,
      erFormatted,
      vrFormatted,
      avgViewsFormatted,
      avgLikes,
      avgComments,
      likesPerComment,
      pricePerReel,
      contactInfo
    ];

    Object.defineProperties(row, {
      values: { value: row, enumerable: false },
      row: { value: row, enumerable: false },
      username: { value: cleanUsername, enumerable: false }
    });

    return row;
  }

  /**
   * Plans a Google Sheet sync (upsert without duplicates) given existing sheet rows and scraped profiles.
   * - Deduplicates `profiles` first.
   * - Maps existing Google Sheet usernames (ignoring header row 1) by `normalizeUsernameKey(row[0])`.
   * - Updates existing profiles in place at their exact 1-based `rowIndex` (preserving existing `Price/REEL` in Col I if empty).
   * - Appends only genuinely new profiles that are not yet in the sheet.
   *
   * @param {Array<Array<any>>} existingSheetRows
   * @param {Array<object>} profiles
   * @returns {{
   *   headers: Array<string>,
   *   needsHeader: boolean,
   *   updates: Array<{ rowIndex: number, range: string, username: string, values: Array<any>, row: Array<any>, filledColumns: Array<number> }>,
   *   appends: Array<Array<any>>,
   *   duplicateSheetRowIndices: Array<number>,
   *   totalProfiles: number
   * }}
   */
  function planGoogleSheetSync(existingSheetRows, profiles) {
    const rows = Array.isArray(existingSheetRows) ? existingSheetRows : [];
    const dedupedProfiles = deduplicateProfiles(profiles);

    const existingMap = new Map();
    const duplicateSheetRowIndices = [];

    const firstRowKey = rows.length > 0 && Array.isArray(rows[0]) ? normalizeUsernameKey(rows[0][0]) : '';
    const hasHeaderRow = firstRowKey === 'username';
    const startIdx = hasHeaderRow ? 1 : (rows.length > 0 && !firstRowKey ? 1 : 0);

    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i];
      if (!Array.isArray(r) || r.length === 0) continue;
      const key = normalizeUsernameKey(r[0]);
      if (!key || key === 'username') continue;

      const rowIndex = i + 1; // 1-based sheet row number
      const cellPrice = r[8] !== undefined && r[8] !== null ? String(r[8]).trim() : '';
      const cellContact = r[9] !== undefined && r[9] !== null ? String(r[9]).trim() : '';

      if (!existingMap.has(key)) {
        existingMap.set(key, {
          rowIndex,
          existingPricePerReel: cellPrice,
          existingContactInfo: cellContact,
          filledColumns: [cellPrice && 8, cellContact && 9].filter(Boolean)
        });
      } else {
        duplicateSheetRowIndices.push(rowIndex);
        const prevEntry = existingMap.get(key);
        if (!prevEntry.existingPricePerReel && cellPrice) {
          // This one is written into another cell: as text, like the extension's own copy.
          prevEntry.existingPricePerReel = toSheetTextValue(cellPrice);
        }
        if (!prevEntry.existingContactInfo && cellContact) {
          prevEntry.existingContactInfo = cellContact;
        }
      }
    }

    const updates = [];
    const appends = [];

    for (const profile of dedupedProfiles) {
      const key = normalizeUsernameKey(profile.username);
      if (!key) continue;

      if (existingMap.has(key)) {
        const existing = existingMap.get(key);
        const rowValues = formatProfileForSheetRow(
          profile,
          existing.existingPricePerReel,
          existing.existingContactInfo
        );
        updates.push({
          rowIndex: existing.rowIndex,
          range: `A${existing.rowIndex}:J${existing.rowIndex}`,
          username: profile.username,
          values: rowValues,
          row: rowValues,
          filledColumns: existing.filledColumns
        });
      } else {
        const rowValues = formatProfileForSheetRow(profile, '');
        appends.push(rowValues);
      }
    }

    return {
      headers: SHEET_COLUMNS.slice(),
      needsHeader: !hasHeaderRow,
      updates,
      appends,
      duplicateSheetRowIndices,
      totalProfiles: dedupedProfiles.length
    };
  }

  /**
   * Generates a ready-to-paste Google Apps Script (doPost + doGet) for zero-OAuth shared Google Sheet syncing.
   * Automatically formats the 9 headers, removes duplicate rows in the sheet, updates existing profiles
   * in place (preserving Price/REEL), and appends new profiles.
   * @param {string} [defaultSheetUrl='']
   * @returns {string}
   */
  function generateGoogleAppsScriptCode(defaultSheetUrl = '', syncToken = '') {
    const escapedUrl = String(defaultSheetUrl || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const escapedToken = String(syncToken || '').replace(/[^A-Za-z0-9_-]/g, '');
    return [
      '/**',
      ' * Crow Scrapper (by @mhrshadfm) — Shared Google Sheet Sync Web App Script',
      ' * 1. In your Google Sheet, click Extensions > Apps Script',
      ' * 2. Paste this code and click Deploy > New deployment > Web app',
      ' * 3. Set "Execute as: Me" and "Who has access: Anyone", then copy the Web App URL into the extension.',
      ' */',
      `const DEFAULT_SHEET_URL = '${escapedUrl}';`,
      '// Shared secret: only requests carrying this token may write to your sheet.',
      `const SYNC_TOKEN = '${escapedToken}';`,
      "const USERNAME_RE = /^[A-Za-z0-9._]{1,30}$/;",
      "const HEADERS = ['USERNAME', 'Follower', 'ER', 'V.R.', 'AV VIEW', 'AV LIKE', 'AV COMMENTS', 'LIKES PER COMMENT', 'Price/REEL', 'ID/Phone'];",
      'const NUM_COLS = HEADERS.length;',
      '',
      'function normalizeKey(val) {',
      "  if (!val) return '';",
      '  var s = String(val).trim();',
      '  var m = s.match(/^=\\s*HYPERLINK\\s*\\(\\s*"[^"]*"\\s*[,;]\\s*"([^"]+)"\\s*\\)$/i);',
      '  if (m && m[1]) {',
      '    s = m[1].trim();',
      '  } else {',
      '    var mu = s.match(/^=\\s*HYPERLINK\\s*\\(\\s*"([^"]+)"/i);',
      '    if (mu && mu[1]) s = mu[1].trim();',
      '  }',
      "  return s.replace(/^@+/, '').replace(/^(?:https?:\\/\\/)?(?:www\\.|m\\.)?instagram\\.com\\/(?:_u\\/)?/i, '').replace(/^@+/, '').replace(/[/?#].*$/, '').replace(/^@+/, '').trim().toLowerCase();",
      '}',
      '',
      'function formatCompact(val) {',
      '  if (typeof val === "string" && /[KMB]$/i.test(val.trim())) return val.trim().toUpperCase();',
      '  var n = Math.round(Number(val) || 0);',
      '  if (n <= 0) return "0";',
      '  if (n >= 1e9) {',
      '    var b = Math.round((n / 1e9) * 10) / 10;',
      '    return (b % 1 === 0 ? String(b) : b.toFixed(1)) + "B";',
      '  }',
      '  if (n >= 1e6) {',
      '    var m = Math.round((n / 1e6) * 10) / 10;',
      '    if (m >= 1000) return "1B";',
      '    return (m % 1 === 0 ? String(m) : m.toFixed(1)) + "M";',
      '  }',
      '  if (n >= 1e3) {',
      '    var k = (n >= 1e5 && n % 100 !== 0) ? Math.round(n / 1e3) : Math.round((n / 1e3) * 10) / 10;',
      '    if (k >= 1000) return "1M";',
      '    return (k % 1 === 0 ? String(k) : k.toFixed(1)) + "K";',
      '  }',
      '  return String(n);',
      '}',
      '',
      'function ensureStyledHeaders(sheet) {',
      '  // Never overwrite row 1 of a sheet that holds something else.',
      '  if (sheet.getLastRow() >= 1) {',
      '    var a1 = String(sheet.getRange(1, 1, 1, 1).getValues()[0][0] || "").trim();',
      '    if (a1 && a1.toUpperCase() !== "USERNAME") {',
      '      throw new Error("Row 1 of the target sheet is not a Crow Scrapper header (A1 must be USERNAME). Use an empty sheet/tab.");',
      '    }',
      '  }',
      '  var headerRange = sheet.getRange(1, 1, 1, NUM_COLS);',
      '  headerRange.setValues([HEADERS]);',
      "  headerRange.setFontWeight('bold').setHorizontalAlignment('center');",
      "  sheet.getRange(1, 1).setBackground('#78C8F0');",
      "  sheet.getRange(1, 2).setBackground('#92D050');",
      "  sheet.getRange(1, 3, 1, 2).setBackground('#D878D8');",
      "  sheet.getRange(1, 5, 1, NUM_COLS - 4).setBackground('#F4B084');",
      '}',
      '',
      'function doPost(e) {',
      '  var lock = LockService.getScriptLock();',
      '  var locked = false;',
      '  try {',
      '    lock.waitLock(25000);',
      '    locked = true;',
      "    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');",
      '    if (SYNC_TOKEN && payload.token !== SYNC_TOKEN) {',
      '      throw new Error("Unauthorized: sync token mismatch. Copy the script again from Crow Scrapper and redeploy.");',
      '    }',
      '    // The target is fixed by this script (the URL baked in when it was copied, or the sheet the',
      '    // script is bound to). It is never taken from the request: anyone holding the /exec URL',
      '    // could otherwise point it at any other spreadsheet the owner can edit.',
      '    var ss = DEFAULT_SHEET_URL ? SpreadsheetApp.openByUrl(DEFAULT_SHEET_URL) : SpreadsheetApp.getActiveSpreadsheet();',
      '    var sheet = payload.sheetName ? (ss.getSheetByName(payload.sheetName) || ss.getSheets()[0]) : ss.getSheets()[0];',
      '',
      '    ensureStyledHeaders(sheet);',
      '',
      '    var lastRow = sheet.getLastRow();',
      '    var existingMap = {};',
      '    var mergedPrices = {};',
      '    var mergedContacts = {};',
      '    var duplicateRows = [];',
      '    if (lastRow >= 2) {',
      '      var formulas = sheet.getRange(2, 1, lastRow - 1, 1).getFormulas();',
      '      var values = sheet.getRange(2, 1, lastRow - 1, NUM_COLS).getValues();',
      '      for (var i = 0; i < values.length; i++) {',
      '        var rawUser = formulas[i][0] || values[i][0];',
      '        var key = normalizeKey(rawUser);',
      '        if (!key || key === "username") continue;',
      '        var rowNum = i + 2;',
      '        var existingPrice = values[i][8] !== undefined && values[i][8] !== null ? String(values[i][8]).trim() : "";',
      '        var existingContact = values[i][9] !== undefined && values[i][9] !== null ? String(values[i][9]).trim() : "";',
      '        if (!existingMap[key]) {',
      '          existingMap[key] = { rowIndex: rowNum, pricePerReel: existingPrice, contactInfo: existingContact, hasPrice: existingPrice !== "", hasContact: existingContact !== "" };',
      '        } else {',
      '          duplicateRows.push(rowNum);',
      '          if (!existingMap[key].pricePerReel && existingPrice) existingMap[key].pricePerReel = existingPrice;',
      '          if (!existingMap[key].contactInfo && existingContact) existingMap[key].contactInfo = existingContact;',
      '        }',
      '        mergedPrices[key] = existingMap[key].pricePerReel;',
      '        mergedContacts[key] = existingMap[key].contactInfo;',
      '      }',
      '    }',
      '',
      '    // Remove any pre-existing duplicate rows from bottom to top',
      '    for (var d = duplicateRows.length - 1; d >= 0; d--) {',
      '      sheet.deleteRow(duplicateRows[d]);',
      '    }',
      '',
      '    // Re-index after deleting duplicates if any were removed',
      '    if (duplicateRows.length > 0) {',
      '      existingMap = {};',
      '      lastRow = sheet.getLastRow();',
      '      if (lastRow >= 2) {',
      '        var f2 = sheet.getRange(2, 1, lastRow - 1, 1).getFormulas();',
      '        var v2 = sheet.getRange(2, 1, lastRow - 1, NUM_COLS).getValues();',
      '        for (var j = 0; j < v2.length; j++) {',
      '          var k2 = normalizeKey(f2[j][0] || v2[j][0]);',
      '          if (k2 && !existingMap[k2]) {',
      '            var cell = v2[j][8] !== undefined && v2[j][8] !== null ? String(v2[j][8]).trim() : "";',
      '            var cellContact = v2[j][9] !== undefined && v2[j][9] !== null ? String(v2[j][9]).trim() : "";',
      '            existingMap[k2] = { rowIndex: j + 2, pricePerReel: mergedPrices[k2] || cell, contactInfo: mergedContacts[k2] || cellContact, hasPrice: cell !== "", hasContact: cellContact !== "" };',
      '          }',
      '        }',
      '      }',
      '    }',
      '',
      '    var profiles = Array.isArray(payload.profiles) ? payload.profiles : [];',
      '    var seenIncoming = {};',
      '    var updatedCount = 0;',
      '    var appendedCount = 0;',
      '',
      '    for (var p = 0; p < profiles.length; p++) {',
      '      var item = profiles[p] || {};',
      '      var uKey = normalizeKey(item.username);',
      '      if (!uKey || seenIncoming[uKey]) continue;',
      '      seenIncoming[uKey] = true;',
      '',
      '      var cleanUser = String(item.username || uKey).trim().replace(/^@+/, "");',
      '      if (!USERNAME_RE.test(cleanUser)) continue;',
      '      var profileUrl = "https://www.instagram.com/" + cleanUser + "/";',
      '      var prevPrice = existingMap[uKey] ? existingMap[uKey].pricePerReel : "";',
      '      // A price typed in the sheet wins; otherwise use the one from the extension.',
      '      var price = String(prevPrice || item.pricePerReel || "").trim();',
      '      // Same for Price/REEL: a value like "=IMPORTDATA(…)" is stored as text, never run.',
      '      if (/^[=+\\-@]/.test(price)) price = "\'" + price;',
      '      var prevContact = existingMap[uKey] ? existingMap[uKey].contactInfo : "";',
      '      var contact = String(prevContact || item.contactInfo || "").trim();',
      '      // Leading apostrophe = store as text, so "+98 912 …" is not evaluated as a formula and',
      '      // "0912…" keeps its zero.',
      '      if (/^[=+\\-@]/.test(contact) || /^[\\d\\s().-]{5,}$/.test(contact)) contact = "\'" + contact;',
      '',
      '      var rowVals = [',
      '        \'=HYPERLINK("\' + profileUrl + \'", "\' + cleanUser + \'")\',',
      '        Number(item.followers) || 0,',
      '        item.erFormatted || ((Number(item.er) || 0).toFixed(2) + "%"),',
      '        item.vrFormatted || ((Number(item.vr) || 0).toFixed(2) + "%"),',
      '        item.avgViewsFormatted || formatCompact(item.avgViews),',
      '        Number(item.avgLikes) || 0,',
      '        Number(item.avgComments) || 0,',
      '        Math.round((Number(item.likesPerComment) || 0) * 10) / 10,',
      '        price,',
      '        contact',
      '      ];',
      '',
      '      if (existingMap[uKey]) {',
      '        var row = existingMap[uKey];',
      '        sheet.getRange(row.rowIndex, 1, 1, 8).setValues([rowVals.slice(0, 8)]);',
      '        // A filled Price/REEL or ID/Phone cell is left alone: writing its value back would turn',
      '        // your formula into a fixed value and "0912…" into a number.',
      '        if (!row.hasPrice && price) sheet.getRange(row.rowIndex, 9, 1, 1).setValues([[price]]);',
      '        if (!row.hasContact && contact) sheet.getRange(row.rowIndex, 10, 1, 1).setValues([[contact]]);',
      '        updatedCount++;',
      '      } else {',
      '        sheet.appendRow(rowVals);',
      '        existingMap[uKey] = { rowIndex: sheet.getLastRow(), pricePerReel: price, contactInfo: contact };',
      '        appendedCount++;',
      '      }',
      '    }',
      '',
      '    return ContentService.createTextOutput(JSON.stringify({',
      '      ok: true,',
      '      updatedCount: updatedCount,',
      '      appendedCount: appendedCount,',
      '      duplicateRowsRemoved: duplicateRows.length',
      "    })).setMimeType(ContentService.MimeType.JSON);",
      '  } catch (err) {',
      '    return ContentService.createTextOutput(JSON.stringify({',
      '      ok: false,',
      '      error: String(err && err.message ? err.message : err)',
      "    })).setMimeType(ContentService.MimeType.JSON);",
      '  } finally {',
      '    if (locked) lock.releaseLock();',
      '  }',
      '}',
      '',
      'function doGet() {',
      '  return ContentService.createTextOutput(JSON.stringify({ ok: true, status: "Crow Scrapper by @mhrshadfm — Google Sheet Connector Ready" }))',
      '    .setMimeType(ContentService.MimeType.JSON);',
      '}'
    ].join('\n');
  }

  /**
   * Synchronizes the scraped profiles list to a shared Google Sheet using either:
   * - Mode 1: Google Apps Script Web App URL (`config.webAppUrl`)
   * - Mode 2: Direct Google Sheets API v4 (`config.sheetUrl` + `config.accessToken` / `config.apiToken`)
   * Strictly deduplicates profiles so existing rows are updated in place and only new profiles are appended.
   *
   * @param {Array<object>} profiles
   * @param {{ sheetUrl?: string, webAppUrl?: string, accessToken?: string, apiToken?: string, sheetName?: string }} config
   * @param {Function} [fetchImpl]
   * @returns {Promise<{ ok: boolean, mode?: string, updatedCount?: number, appendedCount?: number, totalSynced?: number, error?: string }>}
   */
  async function syncProfilesToGoogleSheet(profiles, config, fetchImpl) {
    const nativeFetch = typeof fetch === 'function'
      ? fetch.bind(typeof globalThis !== 'undefined' ? globalThis : this)
      : null;
    // A hung request must not block the (serialized) sync queue forever.
    const fetchWithTimeout = nativeFetch
      ? (url, init) => {
          if (typeof AbortController !== 'function') return nativeFetch(url, init);
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 60000);
          return nativeFetch(url, { ...(init || {}), signal: ctrl.signal }).finally(() => clearTimeout(timer));
        }
      : null;
    const fetcher = typeof fetchImpl === 'function' ? fetchImpl : fetchWithTimeout;

    if (!fetcher) {
      return { ok: false, error: 'Fetch API is not available in this environment.' };
    }

    const cfg = config && typeof config === 'object' ? config : {};
    const deduped = deduplicateProfiles(profiles);
    if (deduped.length === 0) {
      return { ok: false, error: 'No profiles to sync.' };
    }

    const webAppUrl = String(cfg.webAppUrl || '').trim();
    const sheetUrl = String(cfg.sheetUrl || '').trim();
    const accessToken = String(cfg.accessToken || cfg.apiToken || '').trim();
    const sheetName = String(cfg.sheetName || '').trim();

    // Mode 1: Google Apps Script Web App URL
    if (webAppUrl) {
      const parsedSheet = parseGoogleSheetUrl(sheetUrl);
      const response = await fetcher(webAppUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify({
          sheetUrl,
          spreadsheetId: parsedSheet.spreadsheetId,
          sheetName,
          token: String(cfg.syncToken || ''),
          profiles: deduped,
          removeSheetDuplicates: true
        })
      });

      if (!response || !response.ok) {
        return {
          ok: false,
          error: `Google Sheet Web App returned HTTP ${response ? response.status : 'error'}.`
        };
      }

      let resultJson = null;
      try {
        resultJson = await response.json();
      } catch (_err) {
        resultJson = null;
      }
      if (!resultJson || typeof resultJson !== 'object') {
        // Apps Script answers uncaught errors / stale deployments with an HTML page (HTTP 200).
        // Treating that as success reported "synced" when nothing was written.
        return {
          ok: false,
          error: 'The Apps Script Web App did not return a valid response. Paste the latest script from Crow Scrapper, then Deploy → Manage deployments → New version (access: Anyone).'
        };
      }

      if (resultJson && resultJson.ok === false) {
        return { ok: false, error: resultJson.error || 'Apps Script reported an error.' };
      }

      return {
        ok: true,
        mode: 'webapp',
        updatedCount: Number(resultJson.updatedCount) || 0,
        appendedCount: Number(resultJson.appendedCount) || 0,
        duplicateRowsRemoved: Number(resultJson.duplicateRowsRemoved) || 0,
        totalSynced: deduped.length
      };
    }

    // Mode 2: Direct Google Sheets v4 REST API (Shared Google Sheet URL + OAuth Access Token)
    const parsed = parseGoogleSheetUrl(sheetUrl);
    if (!parsed.isValid || !parsed.spreadsheetId) {
      return {
        ok: false,
        error: 'Please enter a valid Shared Google Sheet URL or Apps Script Web App URL.'
      };
    }

    if (!accessToken) {
      return {
        ok: false,
        error: 'Please provide either an Apps Script Web App URL (recommended, 1-click setup) or a Google OAuth Access Token.'
      };
    }

    const spreadsheetId = parsed.spreadsheetId;
    const rangePrefix = sheetName ? `'${sheetName.replace(/'/g, "''")}'!` : '';
    // Open-ended: a row that isn't read here would be appended again on every sync.
    const readRange = `${rangePrefix}A1:J`;
    const authHeaders = {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    };

    const getUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(readRange)}?valueRenderOption=FORMULA`;
    const getRes = await fetcher(getUrl, {
      method: 'GET',
      headers: authHeaders
    });

    if (!getRes || !getRes.ok) {
      return {
        ok: false,
        error: describeSheetFailure('read Google Sheet', getRes)
      };
    }

    const getJson = await getRes.json();
    const existingRows = Array.isArray(getJson && getJson.values) ? getJson.values : [];
    const plan = planGoogleSheetSync(existingRows, deduped);

    const firstRowKey = existingRows.length > 0 && Array.isArray(existingRows[0])
      ? normalizeUsernameKey(existingRows[0][0])
      : '';
    const canWriteHeaderAtRow1 =
      (existingRows.length === 0 || !firstRowKey || firstRowKey === 'username') &&
      !plan.updates.some((u) => u.rowIndex === 1);

    const batchData = [
      ...(canWriteHeaderAtRow1
        ? [
            {
              range: `${rangePrefix}A1:J1`,
              values: [plan.headers]
            }
          ]
        : []),
      // null = leave the cell as it is. A Price/REEL or ID/Phone that the sheet already has must not
      // be sent back: text such as "=IMPORTDATA(…)" is read without its apostrophe, so writing it
      // again would run it, and "0912…" would become a number.
      ...plan.updates.map((u) => ({
        range: `${rangePrefix}${u.range}`,
        values: [u.values.map((v, col) => (u.filledColumns.includes(col) ? null : v))]
      }))
    ];

    if (batchData.length > 0) {
      const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`;
      const batchRes = await fetcher(batchUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: batchData
        })
      });

      if (!batchRes || !batchRes.ok) {
        return {
          ok: false,
          error: describeSheetFailure('update existing rows in Google Sheet', batchRes)
        };
      }
    }

    if (plan.appends.length > 0) {
      const appendRange = `${rangePrefix}A1:J1`;
      const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
      const appendRes = await fetcher(appendUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          values: plan.appends
        })
      });

      if (!appendRes || !appendRes.ok) {
        return {
          ok: false,
          error: describeSheetFailure('append new rows to Google Sheet', appendRes)
        };
      }
    }

    return {
      ok: true,
      mode: 'sheets_api',
      updatedCount: plan.updates.length,
      appendedCount: plan.appends.length,
      totalSynced: plan.totalProfiles,
      // Sheets API mode can't delete rows without extra scopes; report what it found instead of
      // claiming "0 duplicates".
      duplicateRowsFound: plan.duplicateSheetRowIndices.length
    };
  }

  /** Why the Sheets API refused a request, and what helps. */
  function describeSheetFailure(what, response) {
    const status = response ? response.status : 'error';
    const hints = {
      401: ' The access token is wrong or has expired; Google\'s tokens last about an hour. Paste a new one and sync again.',
      403: ' The account of this access token can\'t edit the sheet, or the Google Sheets API is turned off in its project.',
      404: ' There is no sheet with this URL. Check the link.'
    };
    return `Failed to ${what} (HTTP ${status}).${hints[status] || ''}`;
  }

  /** Port name used to ask the background worker for the list lock (see background.js). */
  const LIST_LOCK_PORT = 'crow-list-lock';

  /**
   * Returns a function that runs read-modify-write tasks on the stored list one at a time: in this
   * page, and across all Instagram tabs, the popup and the full view. The background worker hands
   * the lock to one page after another; a closed page gives it back.
   * @returns {(task: () => any) => Promise<any>}
   */
  function createListLock() {
    let chain = Promise.resolve();
    const acquire = () => new Promise((resolve) => {
      let port;
      try {
        port = chrome.runtime.connect({ name: LIST_LOCK_PORT });
      } catch (_err) {
        resolve(() => {}); // plain page, or a tab from before an extension update
        return;
      }
      const go = () => {
        clearTimeout(timer);
        resolve(() => {
          try {
            port.disconnect();
          } catch (_err) {
            // the extension was updated or reloaded meanwhile
          }
        });
        void (chrome.runtime && chrome.runtime.lastError); // read, or Chrome logs it as an error
      };
      // A worker that doesn't answer must not block saving.
      const timer = setTimeout(go, 15000);
      port.onMessage.addListener(go);
      port.onDisconnect.addListener(go);
    });
    return (task) => {
      const locked = async () => {
        const release = await acquire();
        try {
          return await task();
        } finally {
          release();
        }
      };
      const run = chain.then(locked, locked);
      chain = run.catch(() => {});
      return run;
    };
  }

  // ============================================================================
  // Import (v1.3): read .xlsx / .csv files made somewhere else (another computer,
  // a teammate's export, a Google Sheet download) into the profile list.
  // Zero dependencies: a small ZIP + DEFLATE reader and a minimal OOXML parser.
  // ============================================================================

  const IMPORT_MAX_ROWS = 50000;
  const IMPORT_MAX_BYTES = 40 * 1024 * 1024;

  // ---------- DEFLATE (RFC 1951) decoder -------------------------------------

  const INFLATE_LENGTH_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const INFLATE_LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const INFLATE_DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const INFLATE_DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const INFLATE_CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  /** Canonical Huffman table: number of codes per bit length + symbols in code order. */
  function buildHuffmanTable(lengths, offset, count) {
    const counts = new Uint16Array(16);
    const symbols = new Uint16Array(count);
    for (let i = 0; i < count; i++) counts[lengths[offset + i]]++;
    counts[0] = 0;
    const next = new Uint16Array(16);
    for (let len = 1; len < 16; len++) next[len] = next[len - 1] + counts[len - 1];
    for (let i = 0; i < count; i++) {
      const len = lengths[offset + i];
      if (len) symbols[next[len]++] = i;
    }
    return { counts, symbols };
  }

  const FIXED_HUFFMAN = (function () {
    const lit = new Uint8Array(288);
    for (let i = 0; i < 144; i++) lit[i] = 8;
    for (let i = 144; i < 256; i++) lit[i] = 9;
    for (let i = 256; i < 280; i++) lit[i] = 7;
    for (let i = 280; i < 288; i++) lit[i] = 8;
    const dist = new Uint8Array(30).fill(5);
    return { lit: buildHuffmanTable(lit, 0, 288), dist: buildHuffmanTable(dist, 0, 30) };
  })();

  function inflateReadBits(s, n) {
    if (n === 0) return 0;
    while (s.bitCount < n) {
      if (s.pos >= s.src.length) throw new Error('The compressed data ended too early (damaged file).');
      s.bitBuf |= s.src[s.pos++] << s.bitCount;
      s.bitCount += 8;
    }
    const val = s.bitBuf & ((1 << n) - 1);
    s.bitBuf >>>= n;
    s.bitCount -= n;
    return val;
  }

  function inflateDecodeSymbol(s, table) {
    let base = 0;
    let offs = 0;
    for (let len = 1; len < 16; len++) {
      offs = 2 * offs + inflateReadBits(s, 1);
      const c = table.counts[len];
      if (offs < c) return table.symbols[base + offs];
      base += c;
      offs -= c;
    }
    throw new Error('Invalid compressed data (bad Huffman code).');
  }

  function inflateReadDynamicTables(s) {
    const hlit = inflateReadBits(s, 5) + 257;
    const hdist = inflateReadBits(s, 5) + 1;
    const hclen = inflateReadBits(s, 4) + 4;
    const codeLengths = new Uint8Array(19);
    for (let i = 0; i < hclen; i++) codeLengths[INFLATE_CODE_LENGTH_ORDER[i]] = inflateReadBits(s, 3);
    const codeTable = buildHuffmanTable(codeLengths, 0, 19);
    const total = hlit + hdist;
    const lengths = new Uint8Array(total);
    let n = 0;
    while (n < total) {
      const sym = inflateDecodeSymbol(s, codeTable);
      if (sym < 16) {
        lengths[n++] = sym;
        continue;
      }
      let value = 0;
      let repeat;
      if (sym === 16) {
        if (n === 0) throw new Error('Invalid compressed data (repeat with no previous length).');
        value = lengths[n - 1];
        repeat = 3 + inflateReadBits(s, 2);
      } else if (sym === 17) {
        repeat = 3 + inflateReadBits(s, 3);
      } else {
        repeat = 11 + inflateReadBits(s, 7);
      }
      if (n + repeat > total) throw new Error('Invalid compressed data (code lengths overflow).');
      while (repeat-- > 0) lengths[n++] = value;
    }
    return { lit: buildHuffmanTable(lengths, 0, hlit), dist: buildHuffmanTable(lengths, hlit, hdist) };
  }

  /**
   * Decompresses raw DEFLATE data (ZIP compression method 8).
   * @param {Uint8Array|ArrayBuffer} input
   * @param {number} [expectedSize] uncompressed size when known (pre-allocates the output)
   * @returns {Uint8Array}
   */
  function inflateRaw(input, expectedSize) {
    const src = input instanceof Uint8Array ? input : new Uint8Array(input);
    let out = new Uint8Array(expectedSize > 0 ? expectedSize : Math.max(1024, src.length * 4));
    let outLen = 0;
    const ensure = (extra) => {
      if (outLen + extra <= out.length) return;
      let size = out.length * 2;
      while (size < outLen + extra) size *= 2;
      const bigger = new Uint8Array(size);
      bigger.set(out.subarray(0, outLen));
      out = bigger;
    };
    const s = { src, pos: 0, bitBuf: 0, bitCount: 0 };

    let isFinal = 0;
    do {
      isFinal = inflateReadBits(s, 1);
      const type = inflateReadBits(s, 2);
      if (type === 0) {
        // Stored block: skip to the next byte boundary (fewer than 8 bits are ever buffered).
        s.bitBuf = 0;
        s.bitCount = 0;
        if (s.pos + 4 > src.length) throw new Error('The compressed data ended too early (damaged file).');
        const len = src[s.pos] | (src[s.pos + 1] << 8);
        const nlen = src[s.pos + 2] | (src[s.pos + 3] << 8);
        if (len !== (~nlen & 0xffff)) throw new Error('Invalid compressed data (stored block length).');
        s.pos += 4;
        if (s.pos + len > src.length) throw new Error('The compressed data ended too early (damaged file).');
        ensure(len);
        out.set(src.subarray(s.pos, s.pos + len), outLen);
        outLen += len;
        s.pos += len;
      } else if (type === 1 || type === 2) {
        const tables = type === 1 ? FIXED_HUFFMAN : inflateReadDynamicTables(s);
        for (;;) {
          const sym = inflateDecodeSymbol(s, tables.lit);
          if (sym < 256) {
            ensure(1);
            out[outLen++] = sym;
          } else if (sym === 256) {
            break;
          } else {
            const li = sym - 257;
            if (li >= 29) throw new Error('Invalid compressed data (length code).');
            const length = INFLATE_LENGTH_BASE[li] + inflateReadBits(s, INFLATE_LENGTH_EXTRA[li]);
            const di = inflateDecodeSymbol(s, tables.dist);
            if (di >= 30) throw new Error('Invalid compressed data (distance code).');
            const dist = INFLATE_DIST_BASE[di] + inflateReadBits(s, INFLATE_DIST_EXTRA[di]);
            if (dist > outLen) throw new Error('Invalid compressed data (distance too far back).');
            ensure(length);
            for (let i = 0; i < length; i++) {
              out[outLen] = out[outLen - dist];
              outLen++;
            }
          }
        }
      } else {
        throw new Error('Invalid compressed data (block type 3).');
      }
    } while (!isFinal);

    return out.subarray(0, outLen);
  }

  // ---------- ZIP container ---------------------------------------------------

  function utf8BytesToString(bytes) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(bytes);
    return Buffer.from(bytes).toString('utf8');
  }

  /**
   * Lists the files inside a ZIP archive (an .xlsx is a ZIP of XML files).
   * @param {Uint8Array|ArrayBuffer} input
   * @returns {{ names: string[], has: (name: string) => boolean, read: (name: string) => Uint8Array, readText: (name: string) => string }}
   */
  function readZipArchive(input) {
    const data = input instanceof Uint8Array ? input : new Uint8Array(input);
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let eocd = -1;
    for (let i = data.length - 22; i >= 0 && i >= data.length - 22 - 0xffff; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error('This file is not a valid .xlsx workbook (its ZIP directory is missing — the file may be damaged).');
    const count = view.getUint16(eocd + 10, true);
    const dirOffset = view.getUint32(eocd + 16, true);
    if (dirOffset === 0xffffffff || count === 0xffff) {
      throw new Error('This workbook is too large (ZIP64) — save it as CSV and import that instead.');
    }

    const entries = new Map();
    let p = dirOffset;
    for (let i = 0; i < count; i++) {
      if (p + 46 > data.length || view.getUint32(p, true) !== 0x02014b50) {
        throw new Error('This .xlsx file is damaged (bad ZIP directory).');
      }
      const flags = view.getUint16(p + 8, true);
      const method = view.getUint16(p + 10, true);
      const compSize = view.getUint32(p + 20, true);
      const size = view.getUint32(p + 24, true);
      const nameLen = view.getUint16(p + 28, true);
      const extraLen = view.getUint16(p + 30, true);
      const commentLen = view.getUint16(p + 32, true);
      const localOffset = view.getUint32(p + 42, true);
      const name = utf8BytesToString(data.subarray(p + 46, p + 46 + nameLen)).replace(/\\/g, '/').replace(/^\/+/, '');
      entries.set(name.toLowerCase(), { name, flags, method, compSize, size, localOffset });
      p += 46 + nameLen + extraLen + commentLen;
    }

    function find(name) {
      return entries.get(String(name || '').replace(/^\/+/, '').toLowerCase()) || null;
    }

    function read(name) {
      const e = find(name);
      if (!e) throw new Error(`"${name}" is missing from the workbook.`);
      if (e.flags & 1) throw new Error('This workbook is password-protected — remove the password (or save as CSV) and import again.');
      const lo = e.localOffset;
      if (lo + 30 > data.length || view.getUint32(lo, true) !== 0x04034b50) {
        throw new Error('This .xlsx file is damaged (bad ZIP entry).');
      }
      const start = lo + 30 + view.getUint16(lo + 26, true) + view.getUint16(lo + 28, true);
      const raw = data.subarray(start, start + e.compSize);
      if (e.method === 0) return raw;
      if (e.method === 8) return inflateRaw(raw, e.size);
      throw new Error(`Unsupported compression in the workbook (method ${e.method}) — save it as CSV and import that instead.`);
    }

    return {
      names: Array.from(entries.values()).map((e) => e.name),
      has: (name) => Boolean(find(name)),
      read,
      readText: (name) => utf8BytesToString(read(name))
    };
  }

  // ---------- Minimal OOXML (.xlsx) parsing ------------------------------------

  function decodeXmlText(str) {
    return String(str || '')
      .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, ent) => {
        const e = ent.toLowerCase();
        if (e === 'amp') return '&';
        if (e === 'lt') return '<';
        if (e === 'gt') return '>';
        if (e === 'quot') return '"';
        if (e === 'apos') return "'";
        const code = e.startsWith('#x') ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
      })
      // OOXML escapes control characters in strings as _xHHHH_.
      .replace(/_x([0-9a-f]{4})_/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  /** Drops namespace prefixes from element names (<x:row> → <row>) so one set of patterns fits all writers. */
  function stripXmlPrefixes(xml) {
    return String(xml || '').replace(/<(\/?)[A-Za-z_][\w.-]*:(?=[A-Za-z_])/g, '<$1');
  }

  function parseXmlAttributes(str) {
    const attrs = {};
    const re = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let m;
    while ((m = re.exec(str || ''))) {
      attrs[m[1]] = decodeXmlText(m[2] !== undefined ? m[2] : m[3]);
    }
    return attrs;
  }

  /** Text of every <t> inside an <si> / <is> (rich-text runs joined; phonetic runs skipped). */
  function readXmlRichText(xml) {
    const clean = String(xml || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
    let out = '';
    const re = /<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g;
    let m;
    while ((m = re.exec(clean))) out += m[1] ? decodeXmlText(m[1]) : '';
    return out;
  }

  function columnLettersToIndex(letters) {
    let n = 0;
    for (const ch of String(letters || '').toUpperCase()) {
      if (ch < 'A' || ch > 'Z') break;
      n = n * 26 + (ch.charCodeAt(0) - 64);
    }
    return n - 1;
  }

  function readSharedStrings(zip) {
    const path = zip.has('xl/sharedStrings.xml') ? 'xl/sharedStrings.xml' : '';
    if (!path) return [];
    const xml = stripXmlPrefixes(zip.readText(path));
    const out = [];
    const re = /<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g;
    let m;
    while ((m = re.exec(xml))) out.push(m[1] ? readXmlRichText(m[1]) : '');
    return out;
  }

  /** Which cell styles (cellXfs index) show numbers as percentages. */
  function readPercentStyles(zip) {
    if (!zip.has('xl/styles.xml')) return [];
    const xml = stripXmlPrefixes(zip.readText('xl/styles.xml'));
    const customPercent = new Set();
    const fmtRe = /<numFmt\b([^>]*?)\/?>/g;
    let m;
    while ((m = fmtRe.exec(xml))) {
      const a = parseXmlAttributes(m[1]);
      // A % outside quoted literals ("…") makes it a percentage format.
      if (String(a.formatCode || '').replace(/"[^"]*"/g, '').includes('%')) customPercent.add(Number(a.numFmtId));
    }
    const xfsBlock = (xml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/) || [])[1] || '';
    const out = [];
    const xfRe = /<xf\b([^>]*?)(?:\/>|>[\s\S]*?<\/xf>)/g;
    while ((m = xfRe.exec(xfsBlock))) {
      const id = Number(parseXmlAttributes(m[1]).numFmtId || 0);
      out.push(id === 9 || id === 10 || customPercent.has(id));
    }
    return out;
  }

  /** Workbook sheets in tab order, with the path of each sheet's XML. */
  function readWorkbookSheets(zip) {
    const sheets = [];
    if (zip.has('xl/workbook.xml')) {
      const wb = stripXmlPrefixes(zip.readText('xl/workbook.xml'));
      const rels = {};
      if (zip.has('xl/_rels/workbook.xml.rels')) {
        const relXml = stripXmlPrefixes(zip.readText('xl/_rels/workbook.xml.rels'));
        const relRe = /<Relationship\b([^>]*?)\/?>/g;
        let r;
        while ((r = relRe.exec(relXml))) {
          const a = parseXmlAttributes(r[1]);
          if (a.Id && a.Target) rels[a.Id] = a.Target;
        }
      }
      const sheetRe = /<sheet\b([^>]*?)\/?>/g;
      let m;
      while ((m = sheetRe.exec(wb))) {
        const a = parseXmlAttributes(m[1]);
        const relId = a['r:id'] || a.id || Object.keys(a).map((k) => (/:id$/i.test(k) ? a[k] : '')).find(Boolean) || '';
        let target = rels[relId] || '';
        if (!target) continue;
        if (/^\w+:\/\//.test(target)) continue; // external link, not a sheet in this file
        target = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
        // Resolve "xl/../x" style paths.
        const parts = [];
        for (const seg of target.split('/')) {
          if (seg === '..') parts.pop();
          else if (seg && seg !== '.') parts.push(seg);
        }
        sheets.push({ name: a.name || `Sheet${sheets.length + 1}`, path: parts.join('/'), hidden: /hidden/i.test(a.state || '') });
      }
    }
    if (sheets.length === 0) {
      zip.names
        .filter((n) => /^xl\/worksheets\/[^/]+\.xml$/i.test(n))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .forEach((path, i) => sheets.push({ name: `Sheet${i + 1}`, path, hidden: false }));
    }
    return sheets.filter((s) => zip.has(s.path));
  }

  function formatPercentCellValue(raw) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return String(raw);
    const pct = Math.round(n * 100 * 1e6) / 1e6;
    return `${pct}%`;
  }

  /**
   * A number cell's value. Whole numbers stay text (long IDs keep every digit); decimals and
   * "1.2E+5" become real numbers, because as text 12.125 looks like the count "12.125" = 12,125.
   */
  function readNumericCell(v) {
    return v !== '' && !/^-?\d+$/.test(v) && Number.isFinite(Number(v)) ? Number(v) : v;
  }

  /** One worksheet's cells as rows of text, or numbers for decimals (rows[i] is spreadsheet row i + 1). */
  function readWorksheetRows(xmlText, sharedStrings, percentStyles, maxRows) {
    const xml = stripXmlPrefixes(xmlText);
    const dataBlock = (xml.match(/<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/) || [])[1] || '';
    const rows = [];
    const rowRe = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let nextRow = 1;
    let m;
    while ((m = rowRe.exec(dataBlock))) {
      const rowAttrs = parseXmlAttributes(m[1]);
      const rowNum = Number(rowAttrs.r) > 0 ? Number(rowAttrs.r) : nextRow;
      nextRow = rowNum + 1;
      if (rowNum > maxRows) break;
      const cells = [];
      let nextCol = 0;
      let c;
      cellRe.lastIndex = 0;
      const rowXml = m[2] || '';
      while ((c = cellRe.exec(rowXml))) {
        const a = parseXmlAttributes(c[1]);
        const refCol = a.r ? columnLettersToIndex(a.r.replace(/\d+$/, '')) : -1;
        const col = refCol >= 0 ? refCol : nextCol;
        nextCol = col + 1;
        if (col > 200) continue;
        const inner = c[2] || '';
        const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        const v = vMatch ? decodeXmlText(vMatch[1]) : '';
        const type = a.t || 'n';
        let value = '';
        if (type === 's') {
          value = sharedStrings[Number(v)] !== undefined ? sharedStrings[Number(v)] : '';
        } else if (type === 'inlineStr') {
          const is = inner.match(/<is\b[^>]*>([\s\S]*?)<\/is>/);
          value = is ? readXmlRichText(is[1]) : v;
        } else if (type === 'b') {
          value = v === '1' ? 'TRUE' : v === '0' ? 'FALSE' : v;
        } else if (type === 'e') {
          value = '';
        } else if (type === 'str' || type === 'd') {
          value = v;
        } else {
          value = v !== '' && percentStyles[Number(a.s) || 0] ? formatPercentCellValue(v) : readNumericCell(v);
        }
        if (!vMatch && type !== 'inlineStr') {
          // No cached value (some generators): show a HYPERLINK's label / URL instead of nothing.
          const f = inner.match(/<f\b[^>]*>([\s\S]*?)<\/f>/);
          const formula = f ? decodeXmlText(f[1]) : '';
          const link = formula.match(/^\s*HYPERLINK\s*\(\s*"([^"]*)"\s*(?:[,;]\s*"([^"]*)")?/i);
          if (link) value = link[2] || link[1];
        }
        cells[col] = value;
      }
      for (let i = 0; i < cells.length; i++) if (cells[i] === undefined) cells[i] = '';
      rows[rowNum - 1] = cells;
    }
    for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
    return rows;
  }

  /**
   * Reads every sheet of an .xlsx / .xlsm workbook as rows of text.
   * @param {Uint8Array|ArrayBuffer} bytes
   * @returns {{ sheets: Array<{ name: string, hidden: boolean, rows: Array<Array<string|number>> }> }}
   */
  function parseXlsxWorkbook(bytes, options) {
    const maxRows = (options && options.maxRows) || IMPORT_MAX_ROWS + 50;
    const zip = readZipArchive(bytes);
    if (!zip.has('xl/workbook.xml') && !zip.names.some((n) => /^xl\/worksheets\//i.test(n))) {
      throw new Error('This ZIP file is not an Excel workbook. Import an .xlsx or .csv file.');
    }
    const shared = readSharedStrings(zip);
    const percentStyles = readPercentStyles(zip);
    const sheets = readWorkbookSheets(zip).map((s) => ({
      name: s.name,
      hidden: s.hidden,
      rows: readWorksheetRows(zip.readText(s.path), shared, percentStyles, maxRows)
    }));
    if (sheets.length === 0) throw new Error('No worksheet was found in this workbook.');
    return { sheets };
  }

  // ---------- CSV -----------------------------------------------------------

  /** Guesses the CSV separator from the first lines (comma, semicolon, tab or pipe). */
  function detectCsvDelimiter(text) {
    const candidates = [',', ';', '\t', '|'];
    const lines = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < text.length && lines.length < 6; i++) {
      const ch = text[i];
      if (ch === '"') inQuotes = !inQuotes;
      if (!inQuotes && (ch === '\n' || ch === '\r')) {
        if (current.trim()) lines.push(current);
        current = '';
        continue;
      }
      if (!inQuotes) current += ch;
    }
    if (current.trim() && lines.length < 6) lines.push(current);
    if (lines.length === 0) return ',';
    let best = ',';
    let bestScore = 0;
    for (const d of candidates) {
      const counts = lines.map((l) => l.split(d).length - 1);
      const first = counts[0];
      if (first === 0) continue;
      const consistent = counts.filter((c) => c === first).length;
      const score = first * 10 + consistent;
      if (score > bestScore) {
        best = d;
        bestScore = score;
      }
    }
    return best;
  }

  /**
   * Parses CSV text into rows (RFC 4180 quoting, CRLF/LF, BOM, Excel's "sep=;" hint).
   * @param {string} text
   * @param {string} [delimiter] auto-detected when omitted
   * @returns {string[][]}
   */
  function parseCsvText(text, delimiter) {
    let str = String(text || '');
    if (str.charCodeAt(0) === 0xfeff) str = str.slice(1);
    let delim = delimiter;
    const sepHint = str.match(/^sep=(.)\r?\n/i);
    if (sepHint) {
      delim = sepHint[1];
      str = str.slice(sepHint[0].length);
    }
    if (!delim) delim = detectCsvDelimiter(str);

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let fieldStarted = false;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inQuotes) {
        if (ch === '"') {
          if (str[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
        continue;
      }
      if (ch === '"' && !fieldStarted) {
        inQuotes = true;
        fieldStarted = true;
      } else if (ch === delim) {
        row.push(field);
        field = '';
        fieldStarted = false;
      } else if (ch === '\r' || ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        fieldStarted = false;
        if (ch === '\r' && str[i + 1] === '\n') i++;
        if (rows.length > IMPORT_MAX_ROWS + 50) break;
      } else {
        field += ch;
        fieldStarted = true;
      }
    }
    if (field !== '' || row.length > 0 || fieldStarted) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  /** Bytes of a text file → string (UTF-8/UTF-16 with BOM, UTF-8, else Windows-1256 for Persian/Arabic Excel CSVs). */
  function decodeTextFileBytes(input) {
    const b = input instanceof Uint8Array ? input : new Uint8Array(input);
    const tryDecode = (label, bytes, fatal) => {
      try {
        return new TextDecoder(label, fatal ? { fatal: true } : undefined).decode(bytes);
      } catch (_err) {
        return null;
      }
    };
    if (typeof TextDecoder === 'undefined') return Buffer.from(b).toString('utf8');
    if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return tryDecode('utf-8', b.subarray(3)) || '';
    if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return tryDecode('utf-16le', b.subarray(2)) || '';
    if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return tryDecode('utf-16be', b.subarray(2)) || '';
    const utf8 = tryDecode('utf-8', b, true);
    if (utf8 !== null) return utf8;
    return tryDecode('windows-1256', b) || tryDecode('utf-8', b) || '';
  }

  // ---------- Column mapping & profile building --------------------------------

  const IMPORT_FIELDS = [
    'username', 'followers', 'er', 'vr', 'avgViews', 'avgLikes', 'avgComments',
    'likesPerComment', 'pricePerReel', 'contactInfo'
  ];

  const IMPORT_FIELD_LABELS = {
    username: 'USERNAME',
    followers: 'Follower',
    er: 'ER',
    vr: 'V.R.',
    avgViews: 'AV VIEW',
    avgLikes: 'AV LIKE',
    avgComments: 'AV COMMENTS',
    likesPerComment: 'LIKES PER COMMENT',
    pricePerReel: 'Price/REEL',
    contactInfo: 'ID/Phone'
  };

  // Header names are compared after normalizeImportHeader() (lowercase, letters/digits only).
  const IMPORT_HEADER_ALIASES = {
    // Surest names first: when a file has several of these columns ("Page name", "Username"),
    // the earliest name in this list is used. Display names come last.
    username: [
      'username', 'usernames', 'handle', 'instagramusername', 'instagramhandle', 'instagramid',
      'igusername', 'ighandle', 'igid', 'نامکاربری', 'یوزرنیم', 'آیدیپیج', 'ایدیپیج', 'pageid',
      'instagramlink', 'instagramurl', 'profilelink', 'profileurl', 'لینکپیج', 'آدرسپیج',
      'instagram', 'instagramaccount', 'instagrampage', 'igaccount', 'user', 'یوزر',
      'link', 'url', 'لینک',
      'account', 'profile', 'page', 'پیج', 'اکانت', 'حساب', 'accountname', 'profilename', 'pagename'
    ],
    followers: [
      'follower', 'followers', 'followercount', 'followerscount', 'nooffollowers', 'numberoffollowers', 'fans',
      'فالوور', 'فالوئر', 'فالور', 'فالوورها', 'تعدادفالوور', 'دنبالکننده', 'دنبالکنندگان'
    ],
    er: [
      'er', 'engagementrate', 'engagement', 'engagementratepercent', 'eng', 'engrate', 'erpercent',
      'نرختعامل', 'تعامل', 'انگیجمنت', 'نرخانگیجمنت'
    ],
    vr: ['vr', 'viewrate', 'viewsrate', 'vrpercent', 'نرخبازدید', 'ویوریت'],
    avgViews: [
      'avview', 'avviews', 'avgview', 'avgviews', 'averageview', 'averageviews', 'avplays', 'avgplays',
      'averageplays', 'views', 'view', 'plays', 'reelviews', 'میانگینبازدید', 'بازدید', 'ویو', 'میانگینویو'
    ],
    avgLikes: [
      'avlike', 'avlikes', 'avglike', 'avglikes', 'averagelike', 'averagelikes', 'likes', 'like',
      'میانگینلایک', 'لایک'
    ],
    avgComments: [
      'avcomment', 'avcomments', 'avgcomment', 'avgcomments', 'averagecomment', 'averagecomments',
      'comments', 'comment', 'میانگینکامنت', 'کامنت'
    ],
    likesPerComment: ['likespercomment', 'likepercomment', 'lpc', 'likescomment', 'likestocomments', 'likecommentratio'],
    pricePerReel: [
      'pricereel', 'priceperreel', 'price', 'pricereels', 'reelprice', 'cost', 'rate', 'fee',
      'قیمت', 'قیمتریل', 'تعرفه', 'هزینه'
    ],
    contactInfo: [
      'idphone', 'phone', 'phonenumber', 'contact', 'contactinfo', 'email', 'mail', 'mobile', 'whatsapp',
      'telegram', 'number', 'تلفن', 'شماره', 'شمارهتماس', 'تماس', 'موبایل', 'آیدیتلفن', 'راهارتباطی', 'ایمیل'
    ]
  };
  // "ID" / "آیدی" is the handle when there is no other username column, else the contact.
  const AMBIGUOUS_ID_HEADERS = ['id', 'آیدی', 'ایدی'];

  const IMPORT_HEADER_LOOKUP = (function () {
    const map = new Map();
    for (const field of IMPORT_FIELDS) {
      for (const alias of IMPORT_HEADER_ALIASES[field] || []) map.set(alias, field);
    }
    return map;
  })();

  const NON_PROFILE_PATHS = new Set([
    'p', 'reel', 'reels', 'tv', 'stories', 'explore', 'direct', 'accounts', 'about', 'legal', 'developer',
    'privacy', 'terms', 'api', 'graphql', 'web', 'emails', 'session'
  ]);
  const SUMMARY_ROW_WORDS = new Set(['total', 'totals', 'sum', 'average', 'avg', 'mean', 'median', 'جمع', 'مجموع', 'میانگین']);

  function normalizeLocaleDigits(str) {
    return String(str || '')
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[٫٫]/g, '.')
      .replace(/[٬٬]/g, ',');
  }

  function normalizeImportHeader(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/ي/g, 'ی') // Arabic yeh → Persian
      .replace(/ك/g, 'ک') // Arabic kaf → Persian
      .replace(/[ً-ٰٟ]/g, '') // Arabic diacritics
      .replace(/[^a-z0-9؀-ۿ]+/g, '');
  }

  /**
   * Cleans one imported cell: invisible marks, CSV text literals (="+98 …") and the apostrophe
   * that exports put before formula-looking text.
   */
  function cleanImportedCell(raw) {
    if (raw === null || raw === undefined) return '';
    let s = String(raw).replace(/[​‎‏‪-‮⁦-⁩﻿]/g, '').trim();
    const literal = s.match(/^="([\s\S]*)"$/);
    if (literal) s = literal[1].replace(/""/g, '"').trim();
    if (/^'[=+\-@]/.test(s)) s = s.slice(1);
    return s;
  }

  /** "21.11%", "21,11 %", "21.11", "٪۲۱٫۱۱" → { value, hasPercent } (null when not a number). */
  function parseImportedPercent(raw) {
    const s = normalizeLocaleDigits(cleanImportedCell(raw)).replace(/[٪‰]/g, '%');
    if (!s) return null;
    const hasPercent = s.includes('%');
    let num = s.replace(/[%\s ]/g, '');
    if (num.includes(',') && !num.includes('.')) num = num.replace(',', '.');
    else num = num.replace(/,/g, '');
    if (!/^\d*\.?\d+(?:e[+-]?\d+)?$/i.test(num)) return null;
    const value = Number(num);
    return Number.isFinite(value) && value >= 0 ? { value, hasPercent } : null;
  }

  /**
   * Picks the percentage for ER / V.R.: a value written with "%" is used as is (except a 0 that
   * the row's own counts contradict); a bare fraction
   * like 0.2111 (a percent cell saved without its format) is read as 21.11% when that matches the
   * figure computed from the row's own counts better.
   */
  function resolveImportedPercent(parsed, computed) {
    if (!parsed) return null;
    let v = parsed.value;
    // "0.00%" next to real counts is an empty export, not a measurement: keep the computed rate.
    if (v === 0 && computed > 0) return null;
    if (!parsed.hasPercent && v > 0 && v < 1.5 && computed > 0 &&
      Math.abs(v * 100 - computed) < Math.abs(v - computed)) {
      v *= 100;
    }
    return Number(v.toFixed(2));
  }

  function parseImportedDecimal(raw) {
    const p = parseImportedPercent(String(cleanImportedCell(raw)).replace(/%/g, ''));
    return p ? p.value : null;
  }

  function isValidInstagramUsername(name) {
    return /^[A-Za-z0-9._]{1,30}$/.test(name) && !NON_PROFILE_PATHS.has(name.toLowerCase());
  }

  /** Maps the cells of a candidate header row to fields. */
  function mapImportHeaderRow(cells) {
    const columns = {};
    const ambiguousId = [];
    let usernameRank = Infinity;
    (Array.isArray(cells) ? cells : []).forEach((cell, idx) => {
      const key = normalizeImportHeader(cell);
      if (!key) return;
      const field = IMPORT_HEADER_LOOKUP.get(key);
      if (field === 'username') {
        const rank = IMPORT_HEADER_ALIASES.username.indexOf(key);
        if (rank < usernameRank) {
          usernameRank = rank;
          columns.username = idx;
        }
      } else if (field && columns[field] === undefined) columns[field] = idx;
      else if (!field && AMBIGUOUS_ID_HEADERS.includes(key)) ambiguousId.push(idx);
    });
    if (ambiguousId.length > 0) {
      if (columns.username === undefined) columns.username = ambiguousId.shift();
      if (ambiguousId.length > 0 && columns.contactInfo === undefined) columns.contactInfo = ambiguousId.shift();
    }
    return columns;
  }

  function looksLikeUsernameCell(raw) {
    const s = cleanImportedCell(raw);
    if (!s || /\s/.test(s.replace(/^\s+|\s+$/g, ''))) return false;
    const u = extractCleanUsername(s);
    return isValidInstagramUsername(u) && (/[a-z_.]/i.test(u) || /instagram\.com|^@/i.test(s));
  }

  /**
   * Finds the header row and the column of every known field in a sheet.
   * @returns {{ headerIndex: number, columns: object, headerless: boolean } | null}
   */
  function detectImportLayout(rows) {
    const limit = Math.min(rows.length, 25);
    let usernameOnly = null;
    for (let i = 0; i < limit; i++) {
      const columns = mapImportHeaderRow(rows[i]);
      if (columns.username === undefined) continue;
      const layout = { headerIndex: i, columns, headerless: false };
      if (Object.keys(columns).length > 1) return layout;
      // A title such as "Instagram" above the table reads as a username header too: use it only
      // when no row below has more known columns.
      if (!usernameOnly) usernameOnly = layout;
    }
    if (usernameOnly) return usernameOnly;
    // No header: accept a plain list of usernames / profile links in the first column.
    const sample = rows.slice(0, 30).map((r) => (Array.isArray(r) ? r[0] : '')).filter((v) => cleanImportedCell(v));
    if (sample.length > 0 && sample.filter(looksLikeUsernameCell).length / sample.length >= 0.6) {
      return { headerIndex: -1, columns: { username: 0 }, headerless: true };
    }
    return null;
  }

  /**
   * Builds a stored profile row from the values of one imported row. The file's ER / V.R. /
   * likes-per-comment are kept as written; anything missing is computed from the counts.
   */
  function buildImportedProfile(values, meta) {
    const v = values || {};
    const m = meta || {};
    const count = (raw) => parseCount(typeof raw === 'number' ? raw : cleanImportedCell(raw));
    const username = extractCleanUsername(cleanImportedCell(v.username));
    const followers = count(v.followers);
    const avgViews = count(v.avgViews);
    const avgLikes = count(v.avgLikes);
    const avgComments = count(v.avgComments);
    const derived = deriveRateMetrics(followers, avgViews, avgLikes, avgComments, null);

    const computedEr = followers > 0 && (avgLikes > 0 || avgComments > 0) ? derived.er : 0;
    const computedVr = followers > 0 && avgViews > 0 ? derived.vr : 0;
    const er = resolveImportedPercent(parseImportedPercent(v.er), computedEr);
    if (er !== null) {
      const bench = getErBenchmark(followers, er);
      Object.assign(derived, {
        er,
        erFormatted: er.toFixed(2) + '%',
        erBenchmark: bench.benchmark,
        erBenchmarkFormatted: bench.formatted,
        erBenchmarkTier: bench.tier,
        erAboveBenchmark: bench.aboveBenchmark
      });
    }
    const vr = resolveImportedPercent(parseImportedPercent(v.vr), computedVr);
    if (vr !== null) {
      const band = getViewRateBand(vr);
      Object.assign(derived, { vr, vrFormatted: vr.toFixed(2) + '%', vrBand: band.band, vrBandRange: band.range });
    }
    const lpc = parseImportedDecimal(v.likesPerComment);
    if (lpc !== null) derived.likesPerComment = Math.round(lpc * 10) / 10;

    return {
      username,
      profileUrl: `https://www.instagram.com/${username}/`,
      followers,
      ...derived,
      pricePerReel: cleanImportedCell(v.pricePerReel),
      contactInfo: cleanImportedCell(v.contactInfo),
      postsAnalyzed: 0,
      pinnedSkipped: 0,
      mostRecentSkipped: 0,
      excludeMostRecent: false,
      reels: [],
      dataSource: 'import',
      apiNote: '',
      importedFrom: String(m.fileName || 'imported file'),
      importedAt: m.importedAt || new Date().toISOString(),
      manuallyEdited: false,
      editedAt: '',
      scrapedAt: ''
    };
  }

  /**
   * One row per username from rows read from one or more files. The later row wins, but one
   * without followers (a phone or price list) only adds its Price/REEL and ID/Phone to a row
   * that has numbers.
   */
  function combineImportedProfiles(profiles) {
    const withNumbers = new Map();
    return deduplicateProfiles((Array.isArray(profiles) ? profiles : []).map((item) => {
      const key = normalizeUsernameKey(item && item.username);
      if (item && Number(item.followers) > 0) withNumbers.set(key, item);
      const known = withNumbers.get(key);
      return known && known !== item
        ? { ...known, pricePerReel: item.pricePerReel, contactInfo: item.contactInfo }
        : item;
    }));
  }

  /**
   * Turns the rows of one sheet into profile rows.
   * @param {string[][]} rows
   * @param {{ fileName?: string, importedAt?: string, sheetName?: string }} [meta]
   */
  function importProfilesFromRows(rows, meta) {
    const list = Array.isArray(rows) ? rows : [];
    const layout = detectImportLayout(list);
    if (!layout) {
      return {
        ok: false,
        error: 'No USERNAME column was found. The first row should have headers such as USERNAME, Follower, ER, V.R., AV VIEW … (or the first column should be a list of usernames / profile links).',
        profiles: [],
        skipped: [],
        columns: [],
        missingColumns: IMPORT_FIELDS.slice()
      };
    }
    const columns = layout.columns;
    const found = IMPORT_FIELDS.filter((f) => columns[f] !== undefined);
    const profiles = [];
    const skipped = [];
    let dataRows = 0;
    for (let i = layout.headerIndex + 1; i < list.length; i++) {
      const row = Array.isArray(list[i]) ? list[i] : [];
      if (!row.some((cell) => cleanImportedCell(cell))) continue;
      const rawUser = cleanImportedCell(row[columns.username]);
      if (!layout.headerless && normalizeImportHeader(rawUser) === normalizeImportHeader(list[layout.headerIndex][columns.username])) {
        continue; // a repeated header row
      }
      dataRows++;
      if (dataRows > IMPORT_MAX_ROWS) {
        skipped.push({ row: i + 1, reason: `Only the first ${IMPORT_MAX_ROWS.toLocaleString('en-US')} rows are imported.` });
        break;
      }
      if (!rawUser) {
        skipped.push({ row: i + 1, reason: 'The username cell is empty.' });
        continue;
      }
      if (SUMMARY_ROW_WORDS.has(normalizeImportHeader(rawUser))) {
        skipped.push({ row: i + 1, reason: `"${rawUser}" looks like a summary row, not a profile.` });
        continue;
      }
      const username = extractCleanUsername(rawUser);
      if (!isValidInstagramUsername(username)) {
        skipped.push({ row: i + 1, reason: `"${rawUser.slice(0, 40)}" is not a valid Instagram username.` });
        continue;
      }
      const values = {};
      for (const field of found) values[field] = row[columns[field]];
      profiles.push(buildImportedProfile(values, meta));
    }
    const unique = combineImportedProfiles(profiles);
    return {
      ok: true,
      headerless: layout.headerless,
      headerRow: layout.headerIndex + 1,
      profiles: unique,
      duplicatesInFile: profiles.length - unique.length,
      skipped,
      columns: found,
      missingColumns: IMPORT_FIELDS.filter((f) => columns[f] === undefined)
    };
  }

  /**
   * Reads an imported file (.xlsx / .xlsm / .csv / .tsv / .txt) and returns its profiles.
   * Never throws: problems come back as { ok: false, error }.
   * @param {Uint8Array|ArrayBuffer|string} input file bytes (or CSV text)
   * @param {string} fileName
   * @param {{ importedAt?: string }} [options]
   */
  function parseImportFile(input, fileName, options) {
    const name = String(fileName || 'imported file');
    const importedAt = (options && options.importedAt) || new Date().toISOString();
    const base = { fileName: name, importedAt };
    try {
      let sheets;
      let kind;
      if (typeof input === 'string') {
        kind = 'csv';
        sheets = [{ name: name, hidden: false, rows: parseCsvText(input) }];
      } else {
        const bytes = input instanceof Uint8Array ? input : new Uint8Array(input || []);
        if (bytes.length === 0) throw new Error('The file is empty.');
        if (bytes.length > IMPORT_MAX_BYTES) throw new Error('The file is larger than 40 MB.');
        const lower = name.toLowerCase();
        if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
          kind = 'xlsx';
          sheets = parseXlsxWorkbook(bytes).sheets;
        } else if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
          throw new Error('Old Excel 97-2003 (.xls) files and password-protected workbooks can\'t be read. In Excel use File → Save As → "Excel Workbook (.xlsx)" or "CSV UTF-8", then import that file.');
        } else if (/\.(xlsx|xlsm|xltx)$/.test(lower)) {
          throw new Error('This .xlsx file is damaged or is not really an Excel workbook.');
        } else if (/\.(ods|numbers|pdf|json)$/.test(lower)) {
          throw new Error('Only Excel (.xlsx) and CSV files can be imported. Save the file as .xlsx or CSV first.');
        } else {
          const text = decodeTextFileBytes(bytes);
          const sample = text.slice(0, 4000);
          if ((sample.match(/\u0000/g) || []).length > 4) {
            throw new Error('This doesn\'t look like a CSV text file. Import an Excel (.xlsx) or CSV file.');
          }
          kind = 'csv';
          sheets = [{ name: name, hidden: false, rows: parseCsvText(text) }];
        }
      }

      // Use the first (visible) sheet that has a USERNAME column.
      const ordered = sheets.filter((s) => !s.hidden).concat(sheets.filter((s) => s.hidden));
      let firstError = '';
      for (const sheet of ordered) {
        const res = importProfilesFromRows(sheet.rows, { ...base, sheetName: sheet.name });
        if (res.ok && (res.profiles.length > 0 || res.skipped.length > 0 || !res.headerless)) {
          return { ...res, ...base, kind, sheetName: sheet.name, sheetCount: sheets.length };
        }
        if (!firstError) firstError = res.error || '';
      }
      return {
        ok: false,
        ...base,
        kind,
        error: firstError || 'No profiles were found in this file.',
        profiles: [],
        skipped: [],
        columns: [],
        missingColumns: IMPORT_FIELDS.slice()
      };
    } catch (err) {
      return {
        ok: false,
        ...base,
        error: (err && err.message) || String(err),
        profiles: [],
        skipped: [],
        columns: [],
        missingColumns: IMPORT_FIELDS.slice()
      };
    }
  }

  /**
   * Merges imported rows into the stored list.
   * - mode 'merge' (default): new usernames are added; for usernames already in the list the
   *   current row is kept and only an empty Price/REEL or ID/Phone is filled from the file — or,
   *   with `overwrite`, the file's numbers replace the row (a typed Price/ID is kept when the file
   *   has none; a file row without followers never wipes a scraped one).
   * - mode 'replace': the list becomes the file's rows.
   * @returns {{ list: object[], added: number, updated: number, unchanged: number, removed: number, total: number }}
   */
  function mergeImportedProfiles(existingList, importedList, options) {
    const opts = options || {};
    const existing = deduplicateProfiles(existingList);
    const incoming = combineImportedProfiles(importedList);
    if (opts.mode === 'replace') {
      return { list: incoming, added: incoming.length, updated: 0, unchanged: 0, removed: existing.length, total: incoming.length };
    }
    const text = (v) => (v === undefined || v === null ? '' : String(v).trim());
    const indexByKey = new Map(existing.map((p, i) => [normalizeUsernameKey(p.username), i]));
    const list = existing.slice();
    let added = 0;
    let updated = 0;
    let unchanged = 0;
    for (const item of incoming) {
      const key = normalizeUsernameKey(item.username);
      if (!key) continue;
      if (!indexByKey.has(key)) {
        indexByKey.set(key, list.length);
        list.push(item);
        added++;
        continue;
      }
      const idx = indexByKey.get(key);
      const prev = list[idx];
      const prevPrice = text(prev.pricePerReel);
      const prevContact = text(prev.contactInfo);
      if (opts.overwrite && Number(item.followers) > 0) {
        list[idx] = {
          ...item,
          username: prev.username || item.username,
          pricePerReel: text(item.pricePerReel) || prevPrice,
          contactInfo: text(item.contactInfo) || prevContact
        };
        updated++;
        continue;
      }
      const price = prevPrice || text(item.pricePerReel);
      const contact = prevContact || text(item.contactInfo);
      if (price !== prevPrice || contact !== prevContact) {
        list[idx] = { ...prev, pricePerReel: price, contactInfo: contact };
        updated++;
      } else {
        unchanged++;
      }
    }
    return { list, added, updated, unchanged, removed: 0, total: list.length };
  }

  // ---------- Where each row came from (scraped here vs. an imported file) ------

  function getProfileSource(profile) {
    const p = profile && typeof profile === 'object' ? profile : {};
    if (p.dataSource === 'import') {
      const file = String(p.importedFrom || 'imported file');
      return { key: `file:${file}`, kind: 'import', label: file };
    }
    return { key: 'scraped', kind: 'scraped', label: 'Scraped on Instagram' };
  }

  /** Sources present in the list (scraped first, then files, newest import first), with counts. */
  function summarizeProfileSources(profiles) {
    const map = new Map();
    for (const p of Array.isArray(profiles) ? profiles : []) {
      const src = getProfileSource(p);
      const entry = map.get(src.key) || { ...src, count: 0, latest: 0 };
      entry.count++;
      entry.latest = Math.max(entry.latest, Date.parse(p.importedAt || '') || 0);
      map.set(src.key, entry);
    }
    return Array.from(map.values()).sort((a, b) =>
      (a.kind === 'scraped' ? -1 : 0) - (b.kind === 'scraped' ? -1 : 0) || b.latest - a.latest || a.label.localeCompare(b.label)
    );
  }

  /** key: 'all' | 'scraped' | 'imported' (any file) | 'file:<name>' */
  function filterProfilesBySource(profiles, key) {
    const list = Array.isArray(profiles) ? profiles : [];
    if (!key || key === 'all') return list;
    if (key === 'imported') return list.filter((p) => getProfileSource(p).kind === 'import');
    return list.filter((p) => getProfileSource(p).key === key);
  }

  /** The time a row was last scraped, edited or imported (ms; 0 when unknown). */
  function getProfileTimestamp(profile) {
    const p = profile || {};
    return Date.parse(p.editedAt || p.scrapedAt || p.importedAt || '') || 0;
  }

  return {
    EXTENSION_NAME,
    EXTENSION_OWNER,
    EXTENSION_OWNER_URL,
    CROW_WHITE_DATA_URI,
    RECENT_POSTS_LIMIT,
    SHEET_COLUMNS,
    parseCount,
    formatCompactCount,
    roundToWrittenCount,
    getViewRateBand,
    getErBenchmark,
    isPostPinned,
    normalizePost,
    normalizeAndDetectPinnedPosts,
    selectRecentNonPinnedPosts,
    calculateProfileMetrics,
    computeReelAverages,
    hasHiddenLikes,
    deriveRateMetrics,
    recalculateProfileMetrics,
    assessProfileQuality,
    buildPostUrl,
    formatNumberWithCommas,
    formatLikesPerComment,
    generateCsvContent,
    generateXlsxBytes,
    extractProfileUsernameFromPath,
    normalizeUsernameKey,
    deduplicateProfiles,
    parseGoogleSheetUrl,
    formatProfileForSheetRow,
    planGoogleSheetSync,
    generateGoogleAppsScriptCode,
    syncProfilesToGoogleSheet,
    LIST_LOCK_PORT,
    createListLock,
    // v1.3 import
    IMPORT_FIELDS,
    IMPORT_FIELD_LABELS,
    IMPORT_MAX_ROWS,
    inflateRaw,
    readZipArchive,
    parseXlsxWorkbook,
    parseCsvText,
    detectCsvDelimiter,
    decodeTextFileBytes,
    normalizeImportHeader,
    cleanImportedCell,
    parseImportedPercent,
    detectImportLayout,
    buildImportedProfile,
    importProfilesFromRows,
    parseImportFile,
    combineImportedProfiles,
    mergeImportedProfiles,
    getProfileSource,
    summarizeProfileSources,
    filterProfilesBySource,
    getProfileTimestamp
  };
});
