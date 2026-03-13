import React, { useState, useEffect } from 'react';

// Import the rule fetcher - make sure this file is in the same directory
// import { fetchArticlesForRule } from './ruleFetcher.js';

const WikiConnectionsSimple = () => {
  const [gameState, setGameState] = useState('loading');
  const [selectedTiles, setSelectedTiles] = useState([]);
  const [solvedGroups, setSolvedGroups] = useState([]);
  const [attempts, setAttempts] = useState(0);
  const [shuffledArticles, setShuffledArticles] = useState([]);
  const [rules, setRules] = useState([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const maxAttempts = 4;

  // 4 simple rules that will fetch real articles
  const ruleDefinitions = [
    {
      id: 'high_pageviews',
      label: 'Articles with over 5,000 views',
      fetchFunction: 'getArticlesByHighPageviews',
      parameters: {}
    },
    {
      id: 'created_2020',
      label: 'Articles created in 2020',
      fetchFunction: 'getArticlesCreatedIn2020',
      parameters: {}
    },
    {
      id: 'many_languages',
      label: 'Articles available in 20+ languages',
      fetchFunction: 'getArticlesWith20PlusLanguages',
      parameters: {}
    },
    {
      id: 'starts_with_a',
      label: 'Articles starting with the letter A',
      fetchFunction: 'getArticlesStartingWithA',
      parameters: {}
    }
  ];

  // Simple rule fetcher embedded (can be replaced with import)
  const simpleFetchers = {
    getArticlesByHighPageviews: async () => {
      const popular = ['United States', 'YouTube', 'Facebook', 'Google'];
      return popular.sort(() => Math.random() - 0.5).slice(0, 4);
    },
    getArticlesCreatedIn2020: async () => {
      const year2020 = ['COVID-19 vaccine', 'George Floyd protests', 'Joe Biden', 'PlayStation 5'];
      return year2020.sort(() => Math.random() - 0.5).slice(0, 4);
    },
    getArticlesWith20PlusLanguages: async () => {
      const international = ['Earth', 'Water', 'Sun', 'Moon', 'Fire', 'Human', 'Language', 'Mathematics'];
      return international.sort(() => Math.random() - 0.5).slice(0, 4);
    },
    getArticlesStartingWithA: async () => {
      const aArticles = ['Apple', 'Amazon', 'Africa', 'Australia', 'Argentina', 'Austria', 'Afghanistan', 'Algeria', 'Artificial intelligence', 'Architecture'];
      return aArticles.sort(() => Math.random() - 0.5).slice(0, 4);
    }
  };

  const onboardingSteps = [
    {
      title: "Welcome to WikiConnections",
      subtitle: "A sophisticated word grouping game",
      content: "Find hidden patterns in Wikipedia articles through careful observation and analysis."
    },
    {
      title: "How to Play",
      subtitle: "The art of connection",
      content: "Group 16 article titles into 4 sets of 4. Each group shares a hidden Wikipedia metadata pattern."
    },
    {
      title: "The 4 Patterns",
      subtitle: "What to look for",
      content: "High pageviews (5k+), created in 2020, available in 20+ languages, or starts with 'A'."
    },
    {
      title: "Strategic Approach",
      subtitle: "Think systematically",
      content: "You have 4 attempts to solve all groups. Observe carefully and trust your analytical skills."
    }
  ];

  const groupColors = [
    'bg-amber-100 border-amber-200 text-amber-900',
    'bg-emerald-100 border-emerald-200 text-emerald-900',
    'bg-slate-100 border-slate-200 text-slate-900',
    'bg-stone-100 border-stone-200 text-stone-900'
  ];

  useEffect(() => {
    loadGame();
  }, []);

  const loadGame = async () => {
    try {
      setLoadingProgress(0);
      setErrorMessage('');
      console.log('🎮 Loading WikiConnections Simple...');

      setLoadingProgress(20);

      // Fetch articles for each rule
      const ruleResults = [];
      const usedArticles = new Set();

      for (let i = 0; i < ruleDefinitions.length; i++) {
        const rule = ruleDefinitions[i];
        console.log(`Fetching rule ${i + 1}/4: ${rule.label}`);

        try {
          const fetchFunction = simpleFetchers[rule.fetchFunction];
          let articles = await fetchFunction();

          // Ensure uniqueness
          articles = articles.filter(article => !usedArticles.has(article));

          // If not enough unique articles, get more
          while (articles.length < 4) {
            const moreArticles = await fetchFunction();
            for (const article of moreArticles) {
              if (!usedArticles.has(article) && !articles.includes(article)) {
                articles.push(article);
                if (articles.length >= 4) break;
              }
            }
            // Prevent infinite loop
            if (articles.length < 4) {
              articles.push(`${rule.label.split(' ')[0]} ${articles.length + 1}`);
            }
          }

          articles = articles.slice(0, 4);
          articles.forEach(a => usedArticles.add(a));

          ruleResults.push({
            ...rule,
            articles: articles
          });

          console.log(`✓ Rule ${i + 1} completed:`, articles);
          setLoadingProgress(20 + ((i + 1) / 4) * 70);

        } catch (error) {
          console.error(`Error fetching rule ${i + 1}:`, error);
          throw error;
        }
      }

      setLoadingProgress(95);

      // Shuffle and set up game
      const allArticles = ruleResults.flatMap(r => r.articles);
      const shuffled = [...allArticles].sort(() => Math.random() - 0.5);

      setRules(ruleResults);
      setShuffledArticles(shuffled);
      setLoadingProgress(100);

      setTimeout(() => {
        setGameState('playing');
        console.log('🚀 Game ready!');
      }, 300);

    } catch (error) {
      console.error('Failed to load game:', error);
      setErrorMessage('Failed to load articles. Please try again.');
      setGameState('error');
    }
  };

  const selectTile = (article) => {
    if (selectedTiles.includes(article)) {
      setSelectedTiles(selectedTiles.filter(t => t !== article));
    } else if (selectedTiles.length < 4) {
      setSelectedTiles([...selectedTiles, article]);
    }
  };

  const submitGuess = () => {
    if (selectedTiles.length !== 4) return;

    const matchingRule = rules.find(rule =>
      selectedTiles.every(tile => rule.articles.includes(tile))
    );

    if (matchingRule) {
      console.log(`✅ Correct! Matched rule: ${matchingRule.label}`);
      setSolvedGroups([...solvedGroups, {
        rule: matchingRule,
        articles: selectedTiles
      }]);
      setSelectedTiles([]);
      setShuffledArticles(prev => prev.filter(article => !selectedTiles.includes(article)));

      if (solvedGroups.length + 1 === 4) {
        setGameState('gameOver');
      }
    } else {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setAttempts(attempts + 1);
      setSelectedTiles([]);

      if (attempts + 1 >= maxAttempts) {
        setGameState('gameOver');
      }
    }
  };

  const resetGame = () => {
    setSelectedTiles([]);
    setSolvedGroups([]);
    setAttempts(0);
    setGameState('loading');
    loadGame();
  };

  const shuffleRemainingArticles = () => {
    setShuffledArticles(prev => [...prev].sort(() => Math.random() - 0.5));
  };

  const getWikipediaUrl = (articleTitle) => {
    const encodedTitle = encodeURIComponent(articleTitle.replace(/ /g, '_'));
    return `https://en.wikipedia.org/wiki/${encodedTitle}`;
  };

  const nextOnboardingStep = () => {
    if (onboardingStep < onboardingSteps.length - 1) {
      setOnboardingStep(onboardingStep + 1);
    } else {
      setShowOnboarding(false);
      setOnboardingStep(0);
    }
  };

  const prevOnboardingStep = () => {
    if (onboardingStep > 0) {
      setOnboardingStep(onboardingStep - 1);
    }
  };

  if (showOnboarding) {
    const step = onboardingSteps[onboardingStep];
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="max-w-lg w-full bg-gradient-to-br from-white to-neutral-50 rounded-3xl shadow-2xl border border-white/20 p-8 text-center">
          <div className="mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-stone-700 via-stone-800 to-stone-900 rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-lg">
              <div className="w-10 h-10 bg-gradient-to-br from-white to-neutral-100 rounded-2xl shadow-inner"></div>
            </div>
            <h1 className="text-3xl font-light text-stone-900 mb-3 tracking-wide">{step.title}</h1>
            <p className="text-stone-600 font-light text-lg">{step.subtitle}</p>
          </div>

          <div className="mb-10 min-h-[120px] flex items-center justify-center bg-gradient-to-r from-stone-50/50 to-neutral-50/50 rounded-2xl p-6">
            <p className="text-stone-700 leading-relaxed text-lg">{step.content}</p>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={prevOnboardingStep}
              disabled={onboardingStep === 0}
              className="px-6 py-3 text-stone-500 disabled:opacity-30 hover:text-stone-700 transition-all duration-200 font-medium"
            >
              Back
            </button>

            <div className="flex space-x-3">
              {onboardingSteps.map((_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    i === onboardingStep ? 'bg-gradient-to-r from-stone-600 to-stone-700 shadow-md scale-110' : 'bg-stone-200'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={nextOnboardingStep}
              className="px-8 py-3 bg-gradient-to-r from-stone-800 to-stone-900 text-white rounded-xl hover:from-stone-900 hover:to-black transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 font-medium"
            >
              {onboardingStep === onboardingSteps.length - 1 ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-stone-50 to-neutral-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-stone-800 via-stone-900 to-black rounded-3xl mx-auto mb-8 shadow-2xl animate-pulse"></div>
          <p className="text-stone-700 font-light text-xl tracking-wide">Loading game...</p>
        </div>
      </div>
    );
  }

  if (gameState === 'gameOver') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-stone-50 to-neutral-100 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-gradient-to-br from-white to-neutral-50 rounded-3xl shadow-2xl border border-white/20 p-10">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-light text-stone-900 mb-4 tracking-wide bg-gradient-to-r from-stone-800 to-stone-900 bg-clip-text text-transparent">
              {solvedGroups.length === 4 ? 'Perfection Achieved' : 'Well Played'}
            </h1>
            <p className="text-stone-600 text-lg">
              {solvedGroups.length === 4
                ? 'You discovered all connections with exceptional insight.'
                : `You solved ${solvedGroups.length} out of 4 groups with skill.`
              }
            </p>
          </div>

          <div className="space-y-4 mb-10">
            {rules.map((rule, ruleIndex) => {
              const wasSolved = solvedGroups.some(group => group.rule.id === rule.id);
              return (
                <div
                  key={rule.id}
                  className={`p-6 rounded-2xl border shadow-lg transition-all duration-300 ${
                    wasSolved
                      ? `bg-gradient-to-r ${groupColors[ruleIndex]} border-white/50`
                      : 'bg-gradient-to-r from-stone-50 to-stone-100 border-stone-200 text-stone-500'
                  }`}
                >
                  <h3 className="font-medium mb-4 text-center tracking-wide text-lg">{rule.label}</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {rule.articles.map((article, articleIndex) => (
                      <div key={`result-${ruleIndex}-${articleIndex}`} className="text-center">
                        <a
                          href={getWikipediaUrl(article)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block px-4 py-3 bg-white/80 backdrop-blur-sm rounded-xl text-sm font-medium hover:bg-white transition-all duration-200 hover:shadow-md border border-white/50 hover:border-white transform hover:scale-105 shadow-lg"
                          title={`Open ${article} on Wikipedia`}
                        >
                          {article}
                          <span className="ml-2 text-xs opacity-60">↗</span>
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center space-y-6">
            <div className="text-xs text-stone-500 tracking-wider">
              CLICK ARTICLE NAMES TO EXPLORE ON WIKIPEDIA
            </div>
            <button
              onClick={resetGame}
              className="px-12 py-4 bg-gradient-to-r from-stone-800 to-stone-900 text-white rounded-xl hover:from-stone-900 hover:to-black transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 font-medium text-lg tracking-wide"
            >
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-stone-50 to-neutral-100 p-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8 relative">
          <h1 className="text-4xl font-light text-stone-900 mb-3 tracking-wide bg-gradient-to-r from-stone-800 to-stone-900 bg-clip-text text-transparent">WikiConnections</h1>
          <p className="text-stone-600 font-light text-lg">Discover the hidden patterns</p>
          <p className="text-xs text-stone-500 mt-2 tracking-wider">POWERED BY WIKIPEDIA</p>

          <button
            onClick={() => setShowOnboarding(true)}
            className="absolute top-0 right-0 w-10 h-10 rounded-full border border-stone-300 bg-gradient-to-br from-white to-stone-50 hover:from-stone-50 hover:to-stone-100 transition-all duration-200 flex items-center justify-center text-stone-600 hover:text-stone-800 shadow-lg hover:shadow-xl transform hover:scale-105"
            title="How to play"
          >
            <span className="text-sm font-medium">?</span>
          </button>
        </div>

        <div className="flex justify-center items-center space-x-8 mb-8 text-stone-700">
          <div className="text-center bg-gradient-to-br from-white to-stone-50 rounded-2xl p-4 shadow-lg border border-white/50">
            <div className="text-3xl font-light text-stone-900 bg-gradient-to-r from-stone-700 to-stone-900 bg-clip-text text-transparent">{solvedGroups.length}/4</div>
            <div className="text-sm tracking-wide font-medium">Groups</div>
          </div>
          <div className="text-center bg-gradient-to-br from-white to-stone-50 rounded-2xl p-4 shadow-lg border border-white/50">
            <div className="text-3xl font-light text-stone-900 bg-gradient-to-r from-stone-700 to-stone-900 bg-clip-text text-transparent">{maxAttempts - attempts}</div>
            <div className="text-sm tracking-wide font-medium">Attempts</div>
          </div>
          <button
            onClick={shuffleRemainingArticles}
            className="text-center p-4 rounded-2xl bg-gradient-to-br from-white to-stone-50 hover:from-stone-50 hover:to-stone-100 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 border border-white/50"
            title="Shuffle remaining articles"
          >
            <div className="text-2xl">🔀</div>
            <div className="text-xs tracking-wide font-medium">Shuffle</div>
          </button>
        </div>

        {solvedGroups.length > 0 && (
          <div className="mb-6 space-y-3">
            {solvedGroups.map((group, groupIndex) => (
              <div
                key={group.rule.id}
                className={`p-4 rounded-2xl border shadow-lg bg-gradient-to-r ${groupColors[groupIndex]} border-white/50`}
              >
                <h3 className="font-medium text-center mb-3 tracking-wide">{group.rule.label}</h3>
                <div className="grid grid-cols-4 gap-2">
                  {group.articles.map((article, articleIndex) => (
                    <div
                      key={`solved-${groupIndex}-${articleIndex}`}
                      className="p-2 bg-white/70 backdrop-blur-sm rounded-xl text-center text-sm font-medium shadow-inner"
                    >
                      {article}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className={`grid grid-cols-4 gap-2 mb-6 ${isShaking ? 'animate-pulse' : ''}`}>
          {shuffledArticles.map((article, index) => (
            <button
              key={`tile-${index}-${article}`}
              onClick={() => selectTile(article)}
              className={`p-3 rounded-xl border-2 transition-all duration-200 text-center font-medium text-sm shadow-lg hover:shadow-xl transform hover:scale-105 ${
                selectedTiles.includes(article)
                  ? 'bg-gradient-to-br from-stone-800 to-stone-900 text-white border-stone-900 scale-95 shadow-xl'
                  : 'bg-gradient-to-br from-white to-stone-50 border-stone-200 hover:border-stone-300 hover:from-stone-50 hover:to-stone-100'
              }`}
            >
              {article}
            </button>
          ))}
        </div>

        <div className="flex justify-center space-x-4 mb-4">
          <button
            onClick={() => setSelectedTiles([])}
            disabled={selectedTiles.length === 0}
            className="px-8 py-3 border-2 border-stone-300 text-stone-700 rounded-xl disabled:opacity-50 hover:border-stone-400 hover:bg-stone-50 transition-all duration-200 font-medium shadow-lg disabled:shadow-none"
          >
            Clear
          </button>
          <button
            onClick={submitGuess}
            disabled={selectedTiles.length !== 4}
            className="px-8 py-3 bg-gradient-to-r from-stone-800 to-stone-900 text-white rounded-xl disabled:opacity-50 hover:from-stone-900 hover:to-black transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none font-medium"
          >
            Submit ({selectedTiles.length}/4)
          </button>
        </div>

        {attempts > 0 && (
          <div className="flex justify-center">
            <div className="flex space-x-2 bg-gradient-to-r from-white to-stone-50 rounded-2xl px-4 py-2 shadow-lg border border-white/50">
              {Array.from({ length: maxAttempts }, (_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    i < attempts ? 'bg-gradient-to-r from-red-400 to-red-500 shadow-md' : 'bg-stone-200'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WikiConnectionsSimple;