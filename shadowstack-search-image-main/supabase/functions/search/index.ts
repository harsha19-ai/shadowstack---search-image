import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ImageResult {
  id: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  source: string;
  license: string;
  generated: boolean;
  author: string;
  downloadUrl: string;
  alt?: string;
}

const cache = new Map<string, { data: ImageResult[], timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000;

// Comprehensive character/anime keywords database
const animeKeywords = [
  // Naruto
  'naruto', 'sasuke', 'itachi', 'kakashi', 'sakura', 'hinata', 'madara', 'obito', 'minato', 'jiraiya', 'tsunade', 'orochimaru', 'gaara', 'rock lee', 'neji', 'shikamaru', 'ino', 'choji', 'kiba', 'shino', 'kurama', 'akatsuki', 'pain', 'konan', 'deidara', 'sasori', 'hidan', 'kakuzu', 'kisame', 'zetsu', 'tobi', 'hokage', 'uchiha', 'uzumaki', 'hyuga', 'sharingan', 'rinnegan', 'byakugan', 'rasengan', 'chidori',
  // Dragon Ball
  'goku', 'vegeta', 'gohan', 'goten', 'trunks', 'frieza', 'cell', 'buu', 'broly', 'piccolo', 'krillin', 'android 18', 'android 17', 'beerus', 'whis', 'jiren', 'hit', 'zamasu', 'black goku', 'super saiyan', 'ultra instinct', 'kamehameha', 'dragon ball', 'shenron', 'bulma', 'chi-chi',
  // One Piece
  'luffy', 'zoro', 'sanji', 'nami', 'robin', 'chopper', 'usopp', 'franky', 'brook', 'jinbe', 'ace', 'sabo', 'shanks', 'whitebeard', 'blackbeard', 'kaido', 'big mom', 'doflamingo', 'law', 'kid', 'boa hancock', 'mihawk', 'crocodile', 'straw hat', 'one piece', 'gear 5', 'nika',
  // Bleach
  'ichigo', 'rukia', 'aizen', 'byakuya', 'kenpachi', 'ulquiorra', 'grimmjow', 'orihime', 'uryu', 'chad', 'renji', 'toshiro', 'urahara', 'yoruichi', 'hollow', 'shinigami', 'bankai', 'zanpakuto', 'espada', 'soul reaper',
  // Attack on Titan
  'eren', 'mikasa', 'levi', 'armin', 'titan', 'annie', 'reiner', 'bertholdt', 'historia', 'ymir', 'erwin', 'hange', 'jean', 'connie', 'sasha', 'attack titan', 'colossal titan', 'armored titan', 'founding titan', 'survey corps', 'aot', 'shingeki',
  // My Hero Academia
  'deku', 'bakugo', 'todoroki', 'allmight', 'all might', 'shigaraki', 'endeavor', 'hawks', 'dabi', 'toga', 'uraraka', 'iida', 'kirishima', 'momo', 'jiro', 'tokoyami', 'aizawa', 'one for all', 'quirk', 'mha', 'bnha',
  // Demon Slayer
  'tanjiro', 'nezuko', 'zenitsu', 'inosuke', 'muzan', 'rengoku', 'tengen', 'mitsuri', 'shinobu', 'gyomei', 'sanemi', 'obanai', 'giyu', 'muichiro', 'hashira', 'demon slayer', 'kimetsu', 'breathing', 'nichirin',
  // Jujutsu Kaisen
  'gojo', 'sukuna', 'yuji', 'megumi', 'nobara', 'todo', 'nanami', 'maki', 'panda', 'inumaki', 'yuta', 'kenjaku', 'mahito', 'jogo', 'hanami', 'cursed energy', 'domain expansion', 'jjk',
  // One Punch Man
  'saitama', 'genos', 'garou', 'tatsumaki', 'fubuki', 'king', 'bang', 'boros', 'sonic', 'watchdog man', 'metal bat', 'one punch', 'opm',
  // Death Note
  'light', 'ryuk', 'death note', 'l lawliet', 'misa', 'near', 'mello', 'shinigami', 'kira',
  // Fullmetal Alchemist
  'edward', 'alphonse', 'mustang', 'fullmetal', 'roy mustang', 'winry', 'scar', 'bradley', 'greed', 'envy', 'pride', 'homunculus', 'alchemy', 'automail', 'fma',
  // Pokemon
  'pikachu', 'pokemon', 'charizard', 'mewtwo', 'mew', 'eevee', 'gengar', 'dragonite', 'lucario', 'greninja', 'rayquaza', 'arceus', 'ash ketchum', 'misty', 'brock', 'pokeball', 'trainer',
  // Gaming characters
  'mario', 'luigi', 'zelda', 'link', 'kirby', 'sonic', 'tails', 'knuckles', 'shadow', 'peach', 'bowser', 'donkey kong', 'samus', 'mega man', 'cloud strife', 'sephiroth', 'kratos', 'master chief', 'geralt', 'lara croft', 'crash bandicoot', 'spyro', 'ratchet', 'nathan drake',
  // Marvel/DC
  'spiderman', 'spider-man', 'batman', 'superman', 'ironman', 'iron man', 'hulk', 'thor', 'deadpool', 'joker', 'harley', 'harley quinn', 'thanos', 'wolverine', 'captain america', 'black panther', 'doctor strange', 'scarlet witch', 'vision', 'ant-man', 'flash', 'aquaman', 'wonder woman', 'green lantern', 'cyborg', 'nightwing', 'robin', 'catwoman', 'venom', 'carnage', 'loki', 'hela', 'ultron', 'magneto', 'professor x', 'storm', 'cyclops', 'jean grey', 'gambit', 'rogue', 'beast',
  // Other anime
  'anime', 'manga', 'waifu', 'chibi', 'otaku', 'kawaii', 'sensei', 'senpai', 'shounen', 'seinen', 'sailor moon', 'gintoki', 'gintama', 'mob', 'mob psycho', 'saitama', 'lelouch', 'code geass', 'spike spiegel', 'cowboy bebop', 'edward elric', 'natsu', 'fairy tail', 'erza', 'gray', 'lucy', 'kirito', 'asuna', 'sword art', 'sao', 'rem', 're zero', 'emilia', 'subaru', 'ainz', 'overlord', 'goblin slayer', 'violet evergarden', 'zero two', 'darling', 'franxx', 'chainsaw man', 'denji', 'power', 'makima', 'aki', 'spy family', 'anya', 'yor', 'loid', 'bocchi', 'frieren', 'fern', 'himmel',
  // Studio Ghibli
  'totoro', 'ghibli', 'spirited away', 'chihiro', 'no face', 'howl', 'calcifer', 'kiki', 'mononoke', 'ashitaka', 'san', 'ponyo', 'sosuke', 'laputa', 'nausicaa',
];

// Detect if query is likely a character/anime search
function isCharacterSearch(query: string): boolean {
  const lower = query.toLowerCase();
  return animeKeywords.some(keyword => lower.includes(keyword));
}

// Smart query enhancement based on search type
function enhanceQuery(query: string): string[] {
  const lower = query.toLowerCase().trim();
  const queries: string[] = [];
  
  if (isCharacterSearch(query)) {
    queries.push(`${query} anime character`);
    queries.push(`${query} manga art`);
    queries.push(`${query} fanart illustration`);
    queries.push(`${query} wallpaper hd`);
    queries.push(query);
  } else {
    queries.push(query);
    queries.push(`${query} hd photo`);
    queries.push(`${query} wallpaper`);
    queries.push(`${query} high resolution`);
  }
  
  return queries.slice(0, 5);
}

async function fetchUnsplash(queries: string[]): Promise<ImageResult[]> {
  const apiKey = Deno.env.get('UNSPLASH_ACCESS_KEY');
  if (!apiKey) return [];

  try {
    const allResults: ImageResult[] = [];
    
    const responses = await Promise.all(
      queries.slice(0, 3).map(q => 
        fetch(
          `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=20&order_by=relevant`,
          { headers: { Authorization: `Client-ID ${apiKey}` } }
        ).then(r => r.ok ? r.json() : { results: [] }).catch(() => ({ results: [] }))
      )
    );
    
    for (const data of responses) {
      for (const img of (data.results || [])) {
        allResults.push({
          id: `unsplash-${img.id}`,
          thumbUrl: img.urls.small,
          fullUrl: img.urls.regular,
          width: img.width,
          height: img.height,
          source: 'Unsplash',
          license: 'Unsplash License',
          generated: false,
          author: img.user?.name || 'Unknown',
          downloadUrl: img.urls.full,
          alt: img.description || img.alt_description || '',
        });
      }
    }
    
    return allResults;
  } catch (error) {
    console.error('Unsplash error:', error);
    return [];
  }
}

async function fetchPexels(queries: string[]): Promise<ImageResult[]> {
  const apiKey = Deno.env.get('PEXELS_API_KEY');
  if (!apiKey) return [];

  try {
    const allResults: ImageResult[] = [];
    
    const responses = await Promise.all(
      queries.slice(0, 3).map(q =>
        fetch(
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=20`,
          { headers: { Authorization: apiKey } }
        ).then(r => r.ok ? r.json() : { photos: [] }).catch(() => ({ photos: [] }))
      )
    );
    
    for (const data of responses) {
      for (const img of (data.photos || [])) {
        allResults.push({
          id: `pexels-${img.id}`,
          thumbUrl: img.src.medium,
          fullUrl: img.src.large,
          width: img.width,
          height: img.height,
          source: 'Pexels',
          license: 'Pexels License',
          generated: false,
          author: img.photographer || 'Unknown',
          downloadUrl: img.src.original,
          alt: img.alt || '',
        });
      }
    }
    
    return allResults;
  } catch (error) {
    console.error('Pexels error:', error);
    return [];
  }
}

async function fetchPixabay(queries: string[], isCharacter: boolean): Promise<ImageResult[]> {
  const apiKey = Deno.env.get('PIXABAY_API_KEY');
  if (!apiKey) return [];

  try {
    const allResults: ImageResult[] = [];
    const requests: Promise<any>[] = [];
    
    for (const q of queries.slice(0, 4)) {
      if (isCharacter) {
        // Prioritize illustrations and vectors for character searches
        requests.push(
          fetch(`https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(q)}&image_type=illustration&per_page=25&safesearch=true&order=popular`)
            .then(r => r.ok ? r.json() : { hits: [] }).catch(() => ({ hits: [] }))
        );
        requests.push(
          fetch(`https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(q)}&image_type=vector&per_page=15&safesearch=true&order=popular`)
            .then(r => r.ok ? r.json() : { hits: [] }).catch(() => ({ hits: [] }))
        );
      } else {
        requests.push(
          fetch(`https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(q)}&image_type=photo&per_page=25&safesearch=true&order=popular`)
            .then(r => r.ok ? r.json() : { hits: [] }).catch(() => ({ hits: [] }))
        );
        requests.push(
          fetch(`https://pixabay.com/api/?key=${apiKey}&q=${encodeURIComponent(q)}&image_type=illustration&per_page=15&safesearch=true&order=popular`)
            .then(r => r.ok ? r.json() : { hits: [] }).catch(() => ({ hits: [] }))
        );
      }
    }
    
    const responses = await Promise.all(requests);
    
    for (const data of responses) {
      for (const img of (data.hits || [])) {
        allResults.push({
          id: `pixabay-${img.id}`,
          thumbUrl: img.webformatURL,
          fullUrl: img.largeImageURL,
          width: img.imageWidth,
          height: img.imageHeight,
          source: 'Pixabay',
          license: 'Pixabay License',
          generated: false,
          author: img.user || 'Unknown',
          downloadUrl: img.largeImageURL,
          alt: img.tags || '',
        });
      }
    }
    
    return allResults;
  } catch (error) {
    console.error('Pixabay error:', error);
    return [];
  }
}

function deduplicateImages(images: ImageResult[]): ImageResult[] {
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();
  const unique: ImageResult[] = [];
  
  for (const img of images) {
    const urlKey = img.fullUrl.split('?')[0];
    if (!seenUrls.has(urlKey) && !seenIds.has(img.id)) {
      seenUrls.add(urlKey);
      seenIds.add(img.id);
      unique.push(img);
    }
  }
  
  return unique;
}

function rankImages(images: ImageResult[], query: string, isCharacter: boolean): ImageResult[] {
  const queryLower = query.toLowerCase().trim();
  const queryTerms = queryLower.split(/\s+/).filter(t => t.length > 1);
  
  return images.map(img => {
    let score = 0;
    const altLower = (img.alt || '').toLowerCase();
    const authorLower = (img.author || '').toLowerCase();
    
    // Exact full query match (highest priority)
    if (altLower.includes(queryLower)) {
      score += 200;
    }
    
    // All query terms present
    const allTermsPresent = queryTerms.every(term => altLower.includes(term));
    if (allTermsPresent && queryTerms.length > 0) {
      score += 100;
    }
    
    // Primary keyword match
    if (queryTerms.length > 0 && altLower.includes(queryTerms[0])) {
      score += 50;
    }
    
    // Individual term matches
    queryTerms.forEach(term => {
      if (altLower.includes(term)) score += 20;
    });
    
    // For character searches, boost illustrations
    if (isCharacter && img.source === 'Pixabay') {
      score += 30;
    }
    
    // Character-related keywords in alt text
    if (isCharacter) {
      const characterKeywords = ['anime', 'manga', 'character', 'cartoon', 'illustration', 'art', 'drawing', 'fanart', 'hero', 'warrior', 'comic'];
      characterKeywords.forEach(kw => {
        if (altLower.includes(kw)) score += 15;
      });
    }
    
    // Resolution bonus (higher res = better)
    const megapixels = (img.width * img.height) / 1000000;
    if (megapixels >= 4) score += 15;
    else if (megapixels >= 2) score += 10;
    else if (megapixels >= 1) score += 5;
    
    // Aspect ratio bonus for wallpaper-like images
    const aspectRatio = img.width / img.height;
    if (aspectRatio >= 1.5 && aspectRatio <= 2) score += 5;
    
    return { img, score };
  })
  .sort((a, b) => b.score - a.score)
  .map(item => item.img);
}

// STRICT filtering - only exact matches allowed
function filterToExactMatches(images: ImageResult[], query: string, isCharacter: boolean): ImageResult[] {
  const queryLower = query.toLowerCase().trim();
  const queryTerms = queryLower.split(/\s+/).filter(t => t.length > 1);
  
  if (queryTerms.length === 0) return images;
  
  // Primary keyword is the most important term
  const primaryKeyword = queryTerms[0];
  
  return images.filter(img => {
    const altLower = (img.alt || '').toLowerCase();
    const authorLower = (img.author || '').toLowerCase();
    const combinedText = `${altLower} ${authorLower}`;
    
    // Check if primary keyword exists
    const hasPrimaryInAlt = altLower.includes(primaryKeyword);
    const hasPrimaryInAuthor = authorLower.includes(primaryKeyword);
    
    // For character searches, be more flexible but still require relevance
    if (isCharacter) {
      // Check for any anime keyword match in alt
      const hasAnimeContext = animeKeywords.some(kw => 
        altLower.includes(kw) && queryLower.includes(kw)
      );
      
      // Must have primary keyword OR matching anime context
      if (!hasPrimaryInAlt && !hasPrimaryInAuthor && !hasAnimeContext) {
        return false;
      }
      
      return true;
    }
    
    // For non-character searches, strict primary keyword requirement
    if (!hasPrimaryInAlt) {
      return false;
    }
    
    // If multiple terms, require at least half present
    if (queryTerms.length > 1) {
      const matchCount = queryTerms.filter(term => altLower.includes(term)).length;
      return matchCount >= Math.ceil(queryTerms.length / 2);
    }
    
    return true;
  });
}

async function generateFallbackWithLovable(query: string, count: number): Promise<ImageResult[]> {
  const apiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) {
    console.log('LOVABLE_API_KEY not available for fallback generation');
    return [];
  }

  try {
    const results: ImageResult[] = [];
    
    for (let i = 0; i < count; i++) {
      const prompt = `Generate a high-quality, detailed illustration of ${query}. Make it visually stunning, professional quality, suitable as a wallpaper or art piece.`;
      
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-image-preview',
          messages: [{ role: 'user', content: prompt }],
          modalities: ['image', 'text'],
        }),
      });

      if (!response.ok) {
        console.error('Lovable AI generation failed:', response.status);
        continue;
      }

      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (imageUrl) {
        results.push({
          id: `generated-${Date.now()}-${i}`,
          thumbUrl: imageUrl,
          fullUrl: imageUrl,
          width: 1920,
          height: 1080,
          source: 'AI Generated',
          license: 'Generated',
          generated: true,
          author: 'ShadowStock AI',
          downloadUrl: imageUrl,
          alt: query,
        });
      }
    }
    
    return results;
  } catch (error) {
    console.error('Lovable AI fallback generation failed:', error);
    return [];
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const query = url.searchParams.get('q')?.trim() || '';
    
    if (!query) {
      return new Response(
        JSON.stringify({ error: 'Query parameter required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cacheKey = `search-${query.toLowerCase()}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log('Returning cached results for:', query);
      return new Response(
        JSON.stringify({ images: cached.data }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isCharacter = isCharacterSearch(query);
    const enhancedQueries = enhanceQuery(query);
    
    console.log('Searching for:', query, '| isCharacter:', isCharacter, '| queries:', enhancedQueries.slice(0, 3));

    const [unsplashImages, pexelsImages, pixabayImages] = await Promise.all([
      fetchUnsplash(enhancedQueries),
      fetchPexels(enhancedQueries),
      fetchPixabay(enhancedQueries, isCharacter),
    ]);

    console.log(`Raw results: Unsplash=${unsplashImages.length}, Pexels=${pexelsImages.length}, Pixabay=${pixabayImages.length}`);

    // Prioritize Pixabay for character searches (better illustration coverage)
    let allImages = isCharacter 
      ? [...pixabayImages, ...pexelsImages, ...unsplashImages]
      : [...unsplashImages, ...pexelsImages, ...pixabayImages];
    
    allImages = deduplicateImages(allImages);
    allImages = filterToExactMatches(allImages, query, isCharacter);
    allImages = rankImages(allImages, query, isCharacter);

    console.log(`After filtering: ${allImages.length} exact matches`);

    // Generate fallback if very few results for character searches
    if (allImages.length < 3 && isCharacter) {
      console.log('Generating AI fallback images for:', query);
      const fallbackImages = await generateFallbackWithLovable(query, 2);
      allImages = [...fallbackImages, ...allImages];
    }

    cache.set(cacheKey, { data: allImages, timestamp: Date.now() });

    return new Response(
      JSON.stringify({ images: allImages }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Search error:', error);
    return new Response(
      JSON.stringify({ error: 'Search failed', details: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
