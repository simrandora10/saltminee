const Summary = require('../models/Summary');
const sanitizeHtml = require('sanitize-html');
const OpenAI = require('openai');
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Helper: extract first numeric price-like value from text
function extractPriceFromText(text) {
  if (!text) return null;
  const cleaned = text.replace(/,/g, '');
  const re = /(?:\$|USD\s*)?(\d{1,3}(?:[\d,]*\d)?(?:\.\d+)?)/g;
  const matches = [];
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    matches.push(parseFloat(m[1]));
  }
  return matches.length ? matches[0] : null;
}

// Try to safely parse JSON from model output
function tryParseJSON(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch (e) {
    // try to extract first JSON object substring
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch (e2) { return null; }
    }
    return null;
  }
}

// Build a clear instruction prompt for OpenAI Responses API.
function buildPrompt(productPayload) {
  return `You are a concise product summarizer.\nRespond ONLY with valid JSON (no markdown, no explanation).\nMake sure the JSON keys exist exactly as: title (string), heading (string), bullets (array of short strings), pros (array), cons (array), price (number|null), recommendation (string).\nIf you can detect a price, return it as a number (no currency symbol). If not, use null.\nMake bullets short (one-line each), 3-6 bullets. Pros and cons should be 2 items max each. The recommendation should be 1 short sentence.\n\nProduct data (use this to extract fields):\n${productPayload}\n\nOutput JSON now:`;
}

async function callOpenAIAndParse(payloadText) {
  if (!process.env.OPENAI_API_KEY) {
    // No key configured, return null to fallback to mock
    return null;
  }
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const prompt = buildPrompt(payloadText);
  try {
    const response = await client.responses.create({
      model,
      input: prompt,
      temperature: 0.1,
      max_output_tokens: 600
    });
    // response.output_text is a convenience flattened text when available
    const text = response.output_text || (response.output && response.output.length ? response.output.map(o => (o.content || []).map(c=>c.text).join('')).join('\n') : null);
    if (!text) return null;
    const parsed = tryParseJSON(text);
    if (parsed) return { parsed, raw: text };
    // sometimes the model returns multiple json blocks; try to find JSON substring
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try { return { parsed: JSON.parse(jsonMatch[0]), raw: text }; } catch (e) { return { parsed: null, raw: text }; }
    }
    // fallback null
    return { parsed: null, raw: text };
  } catch (err) {
    console.error('OpenAI call error', err && err.message ? err.message : err);
    return null;
  }
}

// Fallback mock summarizer used if OpenAI isn't configured or parsing fails
function mockSummarize(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return { title: 'No input', heading: '', bullets: ['No input provided.'], pros: [], cons: [], price: null, recommendation: '' };
  const sentences = cleaned.split(/[\.\!\?]+/).map(s => s.trim()).filter(Boolean);
  const title = sentences[0] || cleaned.slice(0,60);
  const bullets = sentences.slice(0,5).map(s => s.length>140? s.slice(0,137)+'...': s);
  const pros = bullets.slice(0,2);
  const cons = bullets.slice(2,4);
  const price = extractPriceFromText(text);
  return { title, heading: title, bullets, pros, cons, price: price || null, recommendation: 'Recommended if the features match your needs.' };
}

const createSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const { inputType, input, sourceUrl } = req.body;
    if (!inputType || !input) return res.status(400).json({ error: 'Missing input' });
    // Sanitize and limit size
    const safe = sanitizeHtml(String(input).slice(0, 20000));

    // If the input is valid JSON, use fields
    let payloadObj = null;
    try { payloadObj = JSON.parse(safe); } catch (e) { payloadObj = null; }
    const payloadText = payloadObj ? JSON.stringify(payloadObj) : safe;

    // Call OpenAI
    const aiResult = await callOpenAIAndParse(payloadText);
    let parsed = null;
    let rawText = null;
    if (aiResult && aiResult.parsed) {
      parsed = aiResult.parsed;
      rawText = aiResult.raw || null;
    } else if (aiResult && aiResult.raw) {
      rawText = aiResult.raw;
      parsed = null;
    } else {
      // OpenAI not configured or failed — use mock
      parsed = mockSummarize(payloadText);
    }

    // Ensure shape and defaults
    const final = {
      title: parsed && parsed.title ? String(parsed.title).slice(0,300) : (payloadObj && payloadObj.title) || (payloadText.split('\n')[0] || '').slice(0,300),
      heading: parsed && parsed.heading ? String(parsed.heading).slice(0,200) : '',
      bullets: parsed && Array.isArray(parsed.bullets) ? parsed.bullets.slice(0,8) : (parsed && parsed.aiSummary) || [],
      pros: parsed && Array.isArray(parsed.pros) ? parsed.pros.slice(0,4) : [],
      cons: parsed && Array.isArray(parsed.cons) ? parsed.cons.slice(0,4) : [],
      price: parsed && (typeof parsed.price === 'number' ? parsed.price : extractPriceFromText(payloadText)) || null,
      recommendation: parsed && parsed.recommendation ? String(parsed.recommendation).slice(0,500) : ''
    };

    const s = await Summary.create({
      userId,
      sourceUrl: sourceUrl || null,
      rawInput: safe,
      extracted: { title: final.title, rawLength: safe.length, sourceUrl },
      aiSummary: final.bullets,
      aiMetadata: { parsed: final, raw_ai_text: rawText || (aiResult && aiResult.raw) || null, model: process.env.OPENAI_MODEL || null, mocked: (!process.env.OPENAI_API_KEY) }
    });

    res.json({ summaryId: s._id, parsed: final, aiMetadata: s.aiMetadata });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const listSummaries = async (req, res) => {
  try {
    const userId = req.user.id;
    const summaries = await Summary.find({ userId }).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ summaries });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    const s = await Summary.findOne({ _id: id, userId }).lean();
    if (!s) return res.status(404).json({ error: 'Not found' });
    res.json({ summary: s });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const deleteSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;
    await Summary.deleteOne({ _id: id, userId });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Improved compare: uses parsed price and simple keyword matching for features
const compareSummaries = async (req, res) => {
  try {
    const userId = req.user.id;
    const { summaryIds, criteria } = req.body;
    if (!Array.isArray(summaryIds) || summaryIds.length < 2) return res.status(400).json({ error: 'Provide 2+ summaryIds' });
    const summaries = await Summary.find({ _id: { $in: summaryIds }, userId }).lean();

    // gather prices
    const prices = summaries.map(s => (s.aiMetadata && s.aiMetadata.parsed && s.aiMetadata.parsed.price) || extractPriceFromText(s.rawInput) || null).filter(p=>typeof p==='number');
    const minPrice = prices.length ? Math.min(...prices) : null;
    const maxPrice = prices.length ? Math.max(...prices) : null;

    const wantFeatures = (criteria && Array.isArray(criteria.desiredFeatures)) ? criteria.desiredFeatures.map(f=>String(f).toLowerCase()) : [];
    const budget = criteria && criteria.budget ? Number(criteria.budget) : null;

    const results = summaries.map(s => {
      const parsed = (s.aiMetadata && s.aiMetadata.parsed) || {};
      const title = parsed.title || s.extracted && s.extracted.title || '';
      const price = (typeof parsed.price === 'number') ? parsed.price : extractPriceFromText(s.rawInput);
      // price score (higher is better if budget >= price; otherwise penalize)
      let priceScore = 0.5;
      if (budget && price) {
        priceScore = price <= budget ? 1 : Math.max(0, 1 - ((price - budget) / (budget * 2)));
      } else if (minPrice !== null && maxPrice !== null && price) {
        priceScore = 1 - ((price - minPrice) / Math.max(1, (maxPrice - minPrice)));
      }

      // feature score (count matches in rawInput and aiSummary)
      const txt = ((s.rawInput||'') + ' ' + (s.aiSummary||[]).join(' ')).toLowerCase();
      let matched = 0;
      wantFeatures.forEach(f => { if (txt.includes(f)) matched++; });
      const featureScore = wantFeatures.length ? (matched / wantFeatures.length) : 0.5;

      // base quality score from presence of bullets/ratings
      const qualityScore = (s.aiSummary && s.aiSummary.length) ? Math.min(1, s.aiSummary.length/6) : 0.5;

      // weights: user can supply weights in criteria.weights (price, features, quality)
      const weights = (criteria && criteria.weights) ? criteria.weights : { price: 0.4, features: 0.4, quality: 0.2 };
      const finalScore = Math.round(((priceScore * weights.price) + (featureScore * weights.features) + (qualityScore * weights.quality)) * 100);

      return {
        id: s._id,
        title,
        price: price || null,
        score: finalScore,
        aiSummary: s.aiSummary,
        parsed: s.aiMetadata && s.aiMetadata.parsed ? s.aiMetadata.parsed : null
      };
    });

    results.sort((a,b) => b.score - a.score);
    res.json({ ranking: results, recommendedId: results[0] && results[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { createSummary, listSummaries, getSummary, compareSummaries, deleteSummary };
