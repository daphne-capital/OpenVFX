// One row per accepted comparison, not one win per batch. A unit normal prior on each log
// strength keeps Bradley-Terry finite for undefeated entries and disconnected early draws.
const sigmoid = x => 1 / (1 + Math.exp(-x));

// Small fields (normally 6-12). Invert the positive definite information matrix by row operations.
function inverse(matrix) {
  const n = matrix.length;
  const rows = matrix.map((row, i) => [...row, ...row.map((_, j) => Number(i === j))]);
  for (let i = 0; i < n; i++) {
    const pivot = rows[i][i];
    rows[i] = rows[i].map(x => x / pivot);
    for (let j = 0; j < n; j++) if (j !== i) {
      const f = rows[j][i];
      rows[j] = rows[j].map((x, k) => x - f * rows[i][k]);
    }
  }
  return rows.map(row => row.slice(n));
}

export function rate(ids, votes) {
  const index = new Map(ids.map((id, i) => [id, i]));
  const scores = ids.map(() => 0);
  const games = votes.map(({ winner, loser, confidence }) => [index.get(winner), index.get(loser), (1 + confidence) / 2]);
  let cov;
  for (let step = 0; step < 30; step++) {
    const gradient = scores.map(s => -s);
    const info = ids.map((_, i) => ids.map((_, j) => Number(i === j)));
    for (const [i, j, weight] of games) {
      const p = sigmoid(scores[i] - scores[j]);
      const w = weight * p * (1 - p);
      gradient[i] += weight * (1 - p);
      gradient[j] -= weight * (1 - p);
      info[i][i] += w;
      info[j][j] += w;
      info[i][j] -= w;
      info[j][i] -= w;
    }
    cov = inverse(info);
    const delta = cov.map(row => row.reduce((sum, x, i) => sum + x * gradient[i], 0));
    if (Math.max(...delta.map(Math.abs)) < 1e-7) break;
    delta.forEach((d, i) => { scores[i] += d; });
  }
  const rows = ids.map((id, i) => ({ id, i, score: scores[i], sd: Math.sqrt(cov[i][i]),
    games: games.filter(([a, b]) => i === a || i === b).length })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const variance = (i, j) => cov[i][i] + cov[j][j] - 2 * cov[i][j];
  const z = (a, b) => (a.score - b.score) / Math.sqrt(variance(a.i, b.i));
  const rivals = rows.slice(1).sort((a, b) => z(rows[0], a) - z(rows[0], b));
  // With independent priors, two disconnected groups have exactly zero cross-covariance.
  // Until they meet there is no evidence about their relative order, even after many wins.
  const connected = rows.length > 1 && cov[rows[0].i].every(x => x > 0);
  const margin = connected ? z(rows[0], rivals[0]) : 0;
  const rival = rivals.find(r => cov[rows[0].i][r.i] === 0) ?? rivals[0];
  return { rows, variance, margin, settled: margin >= 1.645, rival, cov };
}

// Scenario, not a guarantee: give the current leader a win against its least certain rival,
// refit and repeat. Split decisions can require many more, or change the leader completely.
export function forecast(ids, votes) {
  if (ids.length < 2) return null;
  const trial = [...votes];
  for (let n = 0; n <= 200; n++) {
    const { rows, settled, rival } = rate(ids, trial);
    if (settled) return n;
    trial.push({ winner: rows[0].id, loser: rival.id, confidence: 0.8 });
  }
  return Infinity;
}

// Expected information of a comparison: uncertain difference times logistic curvature. Prefer
// contenders and fresh matchups. Spread a batch over different entries before repeating one.
export function choosePairs(ids, votes, limit = 3) {
  const { rows, variance, settled, cov } = rate(ids, votes);
  if (settled) return [];
  const choices = [];
  for (const [k, a] of rows.entries()) for (const b of rows.slice(k + 1)) {
    const p = sigmoid(a.score - b.score);
    const repeats = votes.filter(v => (v.winner === a.id && v.loser === b.id) || (v.winner === b.id && v.loser === a.id)).length;
    const bridge = cov[a.i][b.i] === 0 ? 2 : 0;
    const gain = bridge + variance(a.i, b.i) * p * (1 - p) / ((1 + repeats) * (1 + rows[0].score - a.score));
    choices.push({ pair: [a.id, b.id], gain });
  }
  const pairs = [];
  while (pairs.length < limit && choices.length) {
    choices.sort((a, b) => b.gain - a.gain);
    const { pair } = choices.shift();
    pairs.push(pair);
    for (const c of choices) if (c.pair.some(id => pair.includes(id))) c.gain *= 0.3;
  }
  return pairs;
}
