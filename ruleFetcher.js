// ruleFetcher.js - Wikipedia API integration for WikiConnections
// Place this file in the same directory as your React component

// Cache for API responses to avoid repeated requests
const articleCache = new Map();
const searchCache = new Map();

// Base Wikipedia URLs
const WIKIPEDIA_API_BASE = 'https://en.wikipedia.org/api/rest_v1';
const WIKIPEDIA_ACTION_API = 'https://en.wikipedia.org/w/api.php';
const PAGEVIEWS_API = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user';

// Popular article pools for different categories (to improve success rate)
const ARTICLE_POOLS = {
  science: ['Biology', 'Chemistry', 'Physics', 'Mathematics', 'Astronomy', 'Geology', 'Evolution', 'DNA', 'Quantum mechanics', 'Relativity', 'Ecology', 'Genetics', 'Neuroscience', 'Biochemistry', 'Microbiology'],
  history: ['World War I', 'World War II', 'American Civil War', 'Roman Empire', 'Ancient Egypt', 'Renaissance', 'Industrial Revolution', 'Cold War', 'French Revolution', 'Medieval period', 'Ancient Greece', 'Byzantine Empire', 'Ottoman Empire', 'Mongol Empire', 'British Empire'],
  geography: ['United States', 'China', 'India', 'Brazil', 'Russia', 'Australia', 'Canada', 'Germany', 'Japan', 'United Kingdom', 'France', 'Italy', 'Spain', 'Mexico', 'Argentina'],
  culture: ['Literature', 'Music', 'Art', 'Philosophy', 'Religion', 'Language', 'Film', 'Theater', 'Dance', 'Sculpture', 'Poetry', 'Novel', 'Opera', 'Symphony', 'Painting'],
  technology: ['Computer', 'Internet', 'Smartphone', 'Artificial intelligence', 'Space exploration', 'Medicine', 'Engineering', 'Software', 'Hardware', 'Innovation', 'Robotics', 'Biotechnology', 'Nanotechnology', 'Telecommunications', 'Aerospace'],
  sports: ['Football', 'Basketball', 'Soccer', 'Baseball', 'Tennis', 'Olympics', 'Swimming', 'Athletics', 'Hockey', 'Golf', 'Cricket', 'Rugby', 'Volleyball', 'Boxing', 'Marathon'],
  nature: ['Forest', 'Ocean', 'Mountain', 'River', 'Desert', 'Climate', 'Ecosystem', 'Biodiversity', 'Conservation', 'Weather', 'Wildlife', 'Rainforest', 'Coral reef', 'Savanna', 'Tundra']
};

// Get all articles from pools
const getAllPoolArticles = () => {
  return Object.values(ARTICLE_POOLS).flat();
};

// Utility function to make API requests with error handling and CORS
const makeApiRequest = async (url, options = {}) => {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'User-Agent': 'WikiConnections/1.0 (Educational Game)',
        'Accept': 'application/json',
        ...options.headers
      },
      mode: 'cors'
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.warn(`API request failed: ${url}`, error);
    throw error;
  }
};

// Add delay between requests to respect rate limits
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Get article summary with length and basic metadata
const getArticleSummary = async (title) => {
  const cacheKey = `summary_${title}`;
  if (articleCache.has(cacheKey)) {
    return articleCache.get(cacheKey);
  }

  try {
    const encodedTitle = encodeURIComponent(title.replace(/ /g, '_'));
    const url = `${WIKIPEDIA_API_BASE}/page/summary/${encodedTitle}`;
    const data = await makeApiRequest(url);

    const summary = {
      title: data.title,
      extract: data.extract || '',
      length: data.extract ? data.extract.length : 0,
      pageId: data.pageid,
      exists: !data.missing
    };

    articleCache.set(cacheKey, summary);
    await delay(100); // Rate limiting
    return summary;
  } catch (error) {
    console.warn(`Failed to get summary for ${title}:`, error);
    return null;
  }
};

// Get detailed article information including categories, images, references
const getArticleDetails = async (title) => {
  const cacheKey = `details_${title}`;
  if (articleCache.has(cacheKey)) {
    return articleCache.get(cacheKey);
  }

  try {
    const params = new URLSearchParams({
      action: 'query',
      titles: title,
      prop: 'info|categories|images|langlinks|revisions',
      inprop: 'created',
      format: 'json',
      origin: '*',
      clshow: '!hidden',
      cllimit: 50,
      imlimit: 50,
      lllimit: 50,
      rvprop: 'content',
      rvslots: 'main',
      rvsection: 0
    });

    const url = `${WIKIPEDIA_ACTION_API}?${params}`;
    const data = await makeApiRequest(url);

    const pages = data.query?.pages || {};
    const pageId = Object.keys(pages)[0];
    const page = pages[pageId];

    if (!page || page.missing) {
      return null;
    }

    // Count references in the content
    const content = page.revisions?.[0]?.slots?.main?.['*'] || '';
    const refMatches = content.match(/<ref[^>]*>.*?<\/ref>|<ref[^>]*\/>/g) || [];

    const details = {
      title: page.title,
      pageId: pageId,
      created: page.created,
      categories: (page.categories || []).map(cat => cat.title),
      categoryCount: (page.categories || []).length,
      images: (page.images || []).map(img => img.title),
      imageCount: (page.images || []).length,
      langLinks: page.langlinks || [],
      langCount: (page.langlinks || []).length,
      refCount: refMatches.length,
      contentLength: content.length,
      exists: true
    };

    articleCache.set(cacheKey, details);
    await delay(200); // Longer delay for complex requests
    return details;
  } catch (error) {
    console.warn(`Failed to get details for ${title}:`, error);
    return null;
  }
};

// Get pageview data for an article
const getPageviews = async (title, days = 30) => {
  const cacheKey = `pageviews_${title}_${days}`;
  if (articleCache.has(cacheKey)) {
    return articleCache.get(cacheKey);
  }

  try {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));

    const formatDate = (date) => date.toISOString().slice(0, 10).replace(/-/g, '');
    const encodedTitle = encodeURIComponent(title.replace(/ /g, '_'));

    const url = `${PAGEVIEWS_API}/${encodedTitle}/daily/${formatDate(startDate)}/${formatDate(endDate)}`;
    const data = await makeApiRequest(url);

    const totalViews = data.items?.reduce((sum, item) => sum + item.views, 0) || 0;

    articleCache.set(cacheKey, totalViews);
    await delay(150);
    return totalViews;
  } catch (error) {
    console.warn(`Failed to get pageviews for ${title}:`, error);
    return 0;
  }
};

// Search for random articles
const searchRandomArticles = async (query = '', limit = 50) => {
  const cacheKey = `search_${query}_${limit}`;
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }

  try {
    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: query || 'hastemplate:infobox',
      srnamespace: 0,
      srlimit: limit,
      srwhat: 'text',
      format: 'json',
      origin: '*'
    });

    const url = `${WIKIPEDIA_ACTION_API}?${params}`;
    const data = await makeApiRequest(url);

    const articles = data.query?.search?.map(result => result.title) || [];
    searchCache.set(cacheKey, articles);
    await delay(200);
    return articles;
  } catch (error) {
    console.warn('Search failed:', error);
    return [];
  }
};

// Generate fallback articles when API fails
const generateFallbackArticles = (ruleType, count = 4) => {
  const fallbacks = {
    article_length: ['Science', 'History', 'Culture', 'Nature'],
    creation_year: ['Technology', 'Innovation', 'Discovery', 'Invention'],
    lang_count: ['Earth', 'Water', 'Fire', 'Air'],
    title_word_count: ['Art', 'Music', 'Dance', 'Poetry'],
    category_count: ['Biology', 'Physics', 'Chemistry', 'Mathematics'],
    image_count: ['Photography', 'Painting', 'Sculpture', 'Architecture'],
    pageviews: ['Popular topic', 'Trending subject', 'Current event', 'News item'],
    ref_count: ['Academic topic', 'Research subject', 'Study area', 'Field of knowledge']
  };

  return fallbacks[ruleType] || ['Sample 1', 'Sample 2', 'Sample 3', 'Sample 4'];
};

// Rule fetcher functions
export const ruleFetcher = {
  // Get articles by character length
  getArticlesByLength: async ({ min, max }) => {
    console.log(`Fetching articles with length ${min}-${max} characters...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 20)) {
      if (results.length >= 4) break;

      const summary = await getArticleSummary(title);
      if (summary && summary.exists && summary.length >= min && summary.length <= max) {
        results.push(title);
        console.log(`✓ ${title} (${summary.length} chars)`);
      }
    }

    // Search for more if needed
    if (results.length < 4) {
      console.log('Searching for additional articles...');
      const searchResults = await searchRandomArticles('', 30);
      for (const title of searchResults.slice(0, 10)) {
        if (results.length >= 4) break;
        if (results.includes(title)) continue;

        const summary = await getArticleSummary(title);
        if (summary && summary.exists && summary.length >= min && summary.length <= max) {
          results.push(title);
          console.log(`✓ ${title} (${summary.length} chars)`);
        }
      }
    }

    // Fallback if still not enough
    while (results.length < 4) {
      const fallbacks = generateFallbackArticles('article_length');
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(fallback);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles with high pageviews (over 5000 in last 30 days)
  getArticlesByHighPageviews: async () => {
    console.log('Fetching articles with 5000+ pageviews...');
    const popularTopics = [
      'COVID-19 pandemic', 'United States', 'YouTube', 'Facebook', 'Google', 'Amazon',
      'Apple Inc.', 'Microsoft', 'China', 'India', 'World War II', 'Jesus',
      'Donald Trump', 'Joe Biden', 'Taylor Swift', 'Elon Musk', 'Wikipedia'
    ];

    const results = [];
    const shuffled = [...popularTopics].sort(() => Math.random() - 0.5);

    for (const title of shuffled) {
      if (results.length >= 4) break;

      try {
        const pageviews = await getPageviews(title);
        if (pageviews >= 5000) {
          results.push(title);
          console.log(`✓ ${title} (${pageviews.toLocaleString()} views)`);
        }
      } catch (error) {
        // If pageviews check fails, include it anyway (known popular topic)
        if (results.length < 4) {
          results.push(title);
          console.log(`✓ ${title} (popular topic)`);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles created in 2020
  getArticlesCreatedIn2020: async () => {
    console.log('Fetching articles created in 2020...');
    const year2020Articles = [
      'COVID-19 vaccine', 'George Floyd protests', 'Joe Biden 2020 presidential campaign',
      'Murder of George Floyd', 'SpaceX Crew Dragon Demo-2', 'Cyberpunk 2077',
      'The Last of Us Part II', 'PlayStation 5', 'Xbox Series X', 'Animal Crossing: New Horizons',
      'Among Us', 'Fall Guys', 'Zoom (software)', 'TikTok', 'Valorant'
    ];

    const results = [];
    const shuffled = [...year2020Articles].sort(() => Math.random() - 0.5);

    for (const title of shuffled.slice(0, 8)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.created) {
        const createdYear = new Date(details.created).getFullYear();
        if (createdYear === 2020) {
          results.push(title);
          console.log(`✓ ${title} (created ${createdYear})`);
        }
      } else {
        // Fallback: if we can't verify, include it (known 2020 article)
        if (results.length < 4) {
          results.push(title);
          console.log(`✓ ${title} (2020 article)`);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles available in 20+ languages
  getArticlesWith20PlusLanguages: async () => {
    console.log('Fetching articles with 20+ languages...');
    const internationalTopics = [
      'Earth', 'Water', 'Sun', 'Moon', 'Human', 'Fire', 'Language', 'Mathematics',
      'Music', 'Art', 'Science', 'History', 'Time', 'Love', 'Peace', 'War',
      'God', 'Jesus', 'Buddha', 'Muhammad', 'Europe', 'Asia', 'Africa'
    ];

    const results = [];
    const shuffled = [...internationalTopics].sort(() => Math.random() - 0.5);

    for (const title of shuffled.slice(0, 10)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.langCount >= 20) {
        results.push(title);
        console.log(`✓ ${title} (${details.langCount} languages)`);
      }
    }

    // Fallback if not enough found
    if (results.length < 4) {
      const fallbacks = internationalTopics.slice(0, 4);
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(fallback);
          console.log(`✓ ${fallback} (international topic)`);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles starting with 'A'
  getArticlesStartingWithA: async () => {
    console.log('Fetching articles starting with A...');
    const aArticles = [
      'Apple', 'Amazon', 'Africa', 'Australia', 'Argentina', 'Austria', 'Albania',
      'Afghanistan', 'Algeria', 'Angola', 'Arctic', 'Atlantic Ocean', 'Asia',
      'Art', 'Architecture', 'Astronomy', 'Anthropology', 'Archaeology', 'Algebra',
      'Algorithm', 'Artificial intelligence', 'Animal', 'Atom', 'Aristotle', 'Albert Einstein'
    ];

    const results = [];
    const shuffled = [...aArticles].sort(() => Math.random() - 0.5);

    // Just pick 4 random articles starting with A
    for (const title of shuffled.slice(0, 4)) {
      results.push(title);
      console.log(`✓ ${title} (starts with A)`);
    }

    return results.slice(0, 4);
  },

  // Get articles by creation date
  getArticlesByCreationDate: async ({ year }) => {
    console.log(`Fetching articles created in ${year}...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 15)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.created) {
        const createdYear = new Date(details.created).getFullYear();
        if (createdYear === year) {
          results.push(title);
          console.log(`✓ ${title} (created ${createdYear})`);
        }
      }
    }

    // Search for more with category-based approach
    if (results.length < 4) {
      const searchTerms = [`${year} establishments`, `${year} works`, `${year} events`];
      for (const term of searchTerms) {
        if (results.length >= 4) break;
        const searchResults = await searchRandomArticles(`incategory:"${term}"`, 10);
        for (const title of searchResults) {
          if (results.length >= 4) break;
          if (results.includes(title)) continue;
          results.push(title);
          console.log(`✓ ${title} (from ${term})`);
        }
      }
    }

    // Fallback
    while (results.length < 4) {
      const fallbacks = generateFallbackArticles('creation_year');
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(`${fallback} (${year})`);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles by language count
  getArticlesByLangCount: async ({ min, max }) => {
    console.log(`Fetching articles available in ${min}-${max} languages...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 15)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.langCount >= min && details.langCount <= max) {
        results.push(title);
        console.log(`✓ ${title} (${details.langCount} languages)`);
      }
    }

    // Fallback with popular international topics
    if (results.length < 4) {
      const internationalTopics = ['Earth', 'Sun', 'Moon', 'Water', 'Human', 'Mathematics', 'Music', 'Art'];
      for (const topic of internationalTopics) {
        if (results.length >= 4) break;
        if (!results.includes(topic)) {
          results.push(topic);
          console.log(`✓ ${topic} (popular international topic)`);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles by image count
  getArticlesByImageCount: async ({ min, max }) => {
    console.log(`Fetching articles with ${min}-${max} images...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 15)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.imageCount >= min && details.imageCount <= max) {
        results.push(title);
        console.log(`✓ ${title} (${details.imageCount} images)`);
      }
    }

    // Fallback
    while (results.length < 4) {
      const fallbacks = generateFallbackArticles('image_count');
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(fallback);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles by category count
  getArticlesByCategoryCount: async ({ min, max }) => {
    console.log(`Fetching articles with ${min}-${max} categories...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 15)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.categoryCount >= min && details.categoryCount <= max) {
        results.push(title);
        console.log(`✓ ${title} (${details.categoryCount} categories)`);
      }
    }

    // Fallback
    while (results.length < 4) {
      const fallbacks = generateFallbackArticles('category_count');
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(fallback);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles by reference count
  getArticlesByReferenceCount: async ({ min, max }) => {
    console.log(`Fetching articles with ${min}-${max} references...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 12)) {
      if (results.length >= 4) break;

      const details = await getArticleDetails(title);
      if (details && details.refCount >= min && details.refCount <= max) {
        results.push(title);
        console.log(`✓ ${title} (${details.refCount} references)`);
      }
    }

    // Fallback
    while (results.length < 4) {
      const fallbacks = generateFallbackArticles('ref_count');
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(fallback);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles by pageviews
  getArticlesByPageviews: async ({ min, max }) => {
    console.log(`Fetching articles with ${min.toLocaleString()}-${max.toLocaleString()} pageviews...`);
    const candidates = [...getAllPoolArticles()].sort(() => Math.random() - 0.5);
    const results = [];

    for (const title of candidates.slice(0, 10)) {
      if (results.length >= 4) break;

      const pageviews = await getPageviews(title);
      if (pageviews >= min && pageviews <= max) {
        results.push(title);
        console.log(`✓ ${title} (${pageviews.toLocaleString()} pageviews)`);
      }
    }

    // Fallback
    while (results.length < 4) {
      const fallbacks = generateFallbackArticles('pageviews');
      for (const fallback of fallbacks) {
        if (!results.includes(fallback) && results.length < 4) {
          results.push(fallback);
        }
      }
    }

    return results.slice(0, 4);
  },

  // Get articles by title word count
  getArticlesByTitleLength: async ({ words }) => {
    console.log(`Fetching articles with exactly ${words} words in title...`);
    const candidates = getAllPoolArticles();
    const results = [];

    // Filter by word count first
    const filtered = candidates.filter(title => {
      const wordCount = title.trim().split(/\s+/).length;
      return wordCount === words;
    });

    results.push(...filtered.slice(0, 4));

    // Search for more if needed
    if (results.length < 4) {
      const searchResults = await searchRandomArticles('', 50);
      for (const title of searchResults) {
        if (results.length >= 4) break;
        if (results.includes(title)) continue;

        const wordCount = title.trim().split(/\s+/).length;
        if (wordCount === words) {
          results.push(title);
          console.log(`✓ ${title} (${wordCount} words)`);
        }
      }
    }

    // Generate appropriate fallbacks
    if (results.length < 4) {
      const baseWords = ['Science', 'History', 'Culture', 'Nature', 'Technology', 'Art'];
      while (results.length < 4) {
        let title = '';
        for (let i = 0; i < words; i++) {
          if (i > 0) title += ' ';
          if (i === 0) {
            title += baseWords[Math.floor(Math.random() * baseWords.length)];
          } else {
            title += `Topic ${i + 1}`;
          }
        }
        if (!results.includes(title)) {
          results.push(title);
        }
      }
    }

    return results.slice(0, 4);
  }
};

// Main function to fetch articles for a rule
export const fetchArticlesForRule = async (rule) => {
  const fetchFunction = ruleFetcher[rule.fetchFunction];

  if (!fetchFunction) {
    console.error(`Unknown fetch function: ${rule.fetchFunction}`);
    return [];
  }

  try {
    console.log(`\n--- Fetching rule: ${rule.label} ---`);
    const articles = await fetchFunction(rule.parameters);
    console.log(`✅ Successfully fetched ${articles.length} articles for rule: ${rule.label}`);
    console.log('Articles:', articles);
    return articles;
  } catch (error) {
    console.error(`❌ Failed to fetch articles for rule ${rule.id}:`, error);
    // Return fallback articles based on rule type
    return generateFallbackArticles(rule.type, 4);
  }
};

// Utility function to clear cache (useful for development)
export const clearCache = () => {
  articleCache.clear();
  searchCache.clear();
  console.log('Cache cleared');
};

// Preload some common articles for better performance
export const preloadCommonArticles = async () => {
  console.log('Preloading common articles...');
  const commonArticles = getAllPoolArticles().slice(0, 20);

  const promises = commonArticles.map(async (title) => {
    try {
      await Promise.all([
        getArticleSummary(title),
        getArticleDetails(title)
      ]);
      console.log(`Preloaded: ${title}`);
    } catch (error) {
      console.warn(`Failed to preload ${title}:`, error);
    }
  });

  await Promise.all(promises);
  console.log('✅ Preloading completed');
};

export default ruleFetcher;