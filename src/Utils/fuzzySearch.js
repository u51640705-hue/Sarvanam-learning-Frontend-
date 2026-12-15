// Fuzzy (typo-tolerant) search scoring — frontend mirror of the backend
// algorithm in backend/src/features/training-videos/fuzzySearch.ts.
//
// Ranking per token (lower is better):
//   0 = exact word match
//   1 = starts-with match
//   2 = partial-word match (middle text)
//   3 = fuzzy match (Damerau-Levenshtein within allowance, or token is a
//       subsequence of the candidate word, e.g. "prnt" in "printing")
// Typo allowance by token length: up to 8 chars -> 1, longer -> 2.
// Every query token must match somewhere (strict AND semantics).

export function normalizeWords(text) {
  return (text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

export function tokenizeQuery(query) {
  return (query || "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

// Optimal-string-alignment (Damerau) distance.
export function damerauDistance(a, b) {
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;

  const dist = Array.from({ length: al + 1 }, (_, i) =>
    Array.from({ length: bl + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dist[i][j] = Math.min(
        dist[i - 1][j] + 1,
        dist[i][j - 1] + 1,
        dist[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dist[i][j] = Math.min(dist[i][j], dist[i - 2][j - 2] + 1);
      }
    }
  }
  return dist[al][bl];
}

const typoAllowance = (tokenLength) => (tokenLength > 8 ? 2 : 1);

function isSubsequence(needle, haystack) {
  let i = 0;
  for (const ch of haystack) {
    if (ch === needle[i]) i++;
    if (i === needle.length) return true;
  }
  return i === needle.length;
}

// Best rank (0..3) for one token against candidate words, or Infinity.
export function tokenRank(token, words) {
  let best = Infinity;
  for (const word of words) {
    if (word === token) return 0;
    if (word.startsWith(token)) best = Math.min(best, 1);
    else if (word.includes(token)) best = Math.min(best, 2);
    else if (token.length >= 2) {
      const allowed = typoAllowance(token.length);
      if (
        Math.abs(word.length - token.length) <= allowed &&
        damerauDistance(token, word) <= allowed
      ) {
        best = Math.min(best, 3);
      } else if (
        token.length >= 3 &&
        word.length > token.length &&
        isSubsequence(token, word)
      ) {
        best = Math.min(best, 3);
      }
    }
  }
  return best;
}

// Score one item. titleText is the primary field (tiebreak), otherTexts are
// secondary fields. Returns null when any token fails to match.
export function fuzzyScore(query, titleText, otherTexts = []) {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return { maxRank: 0, sumRank: 0, titleSum: 0 };

  const titleWords = normalizeWords(titleText);
  const otherWords = otherTexts.flatMap((t) => normalizeWords(t));

  let maxRank = 0;
  let sumRank = 0;
  let titleSum = 0;
  for (const token of tokens) {
    const tRank = tokenRank(token, titleWords);
    const oRank = tokenRank(token, otherWords);
    const rank = Math.min(tRank, oRank);
    if (!isFinite(rank)) return null;
    maxRank = Math.max(maxRank, rank);
    sumRank += rank;
    titleSum += isFinite(tRank) ? tRank : 3;
  }
  return { maxRank, sumRank, titleSum };
}

function compareScores(a, b) {
  if (a.maxRank !== b.maxRank) return a.maxRank - b.maxRank;
  if (a.sumRank !== b.sumRank) return a.sumRank - b.sumRank;
  return a.titleSum - b.titleSum;
}

// Filter + relevance-sort items. Empty query returns items unchanged
// (original order preserved for default/first-5 display).
export function fuzzyFilterSort(items, query, getTitle, getOthers) {
  const trimmed = (query || "").trim();
  if (!trimmed) return items;

  const scored = [];
  items.forEach((item, index) => {
    const score = fuzzyScore(trimmed, getTitle(item), getOthers(item));
    if (score) scored.push({ item, score, index });
  });
  scored.sort((a, b) => compareScores(a.score, b.score) || a.index - b.index);
  return scored.map((s) => s.item);
}
