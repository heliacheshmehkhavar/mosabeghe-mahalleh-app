export type TeamDistributionMode = 'mixed' | 'same-team' | 'random';

export interface MainTeamDef {
  id: string;
  name: string;
  color: string;
  softBg: string;
}

export interface PlayerEntry {
  id: string;
  name: string;
  mainTeamId: string;
}

export interface GeneratedTeam {
  index: number;
  name: string;
  members: PlayerEntry[];
  breakdown: Array<{ team: MainTeamDef; count: number }>;
}

export interface TeamGenerationResult {
  teams: GeneratedTeam[];
  leftovers: PlayerEntry[];
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Splits players into `teamCount` output teams of up to `teamSize` members.
 * - 'mixed': Balanced mix across main teams (e.g. 1 Red + 1 Blue per team).
 * - 'same-team': All members of each output team come randomly from the same main team
 *   (e.g. 3 random pairs from Team A + 3 random pairs from Team B).
 * - 'random': Pure random across all players.
 */
export function generateTeams(
  players: PlayerEntry[],
  mainTeams: MainTeamDef[],
  teamCount: number,
  teamSize: number,
  mode: TeamDistributionMode = 'mixed'
): TeamGenerationResult {
  const safeCount = Math.max(1, Math.min(20, Math.floor(teamCount)));
  const safeSize = Math.max(1, Math.min(20, Math.floor(teamSize)));
  const maxCapacity = safeCount * safeSize;

  let buckets: PlayerEntry[][] = Array.from({ length: safeCount }, () => []);
  let leftovers: PlayerEntry[] = [];

  if (mode === 'same-team') {
    const groups = mainTeams.map((mt) =>
      shuffleArray(players.filter((p) => p.mainTeamId === mt.id))
    );
    const knownIds = new Set(mainTeams.map((m) => m.id));
    const unknown = shuffleArray(players.filter((p) => !knownIds.has(p.mainTeamId)));
    if (unknown.length > 0) groups.push(unknown);

    const formedTeams: PlayerEntry[][] = [];
    const remainderPool: PlayerEntry[] = [];

    for (const grp of groups) {
      let idx = 0;
      while (idx + safeSize <= grp.length && formedTeams.length < safeCount) {
        formedTeams.push(grp.slice(idx, idx + safeSize));
        idx += safeSize;
      }
      if (idx < grp.length) {
        remainderPool.push(...grp.slice(idx));
      }
    }

    // Fill formed teams into buckets, and put any leftover players into empty slots only if needed or leftovers
    for (let i = 0; i < formedTeams.length && i < safeCount; i++) {
      buckets[i] = formedTeams[i];
    }

    // If there are still empty team buckets (< safeCount) and remainderPool has players from same team chunks
    let remIdx = 0;
    for (let b = formedTeams.length; b < safeCount && remIdx < remainderPool.length; b++) {
      const chunk = remainderPool.slice(remIdx, remIdx + safeSize);
      buckets[b] = chunk;
      remIdx += chunk.length;
    }
    if (remIdx < remainderPool.length) {
      leftovers = remainderPool.slice(remIdx);
    }
  } else if (mode === 'mixed') {
    const shuffledGroups = shuffleArray(mainTeams).map((mt) =>
      shuffleArray(players.filter((p) => p.mainTeamId === mt.id))
    );
    const knownIds = new Set(mainTeams.map((m) => m.id));
    const unknownGroup = shuffleArray(players.filter((p) => !knownIds.has(p.mainTeamId)));
    if (unknownGroup.length > 0) {
      shuffledGroups.push(unknownGroup);
    }

    const selectedFromGroups: PlayerEntry[][] = shuffledGroups.map(() => []);
    let selectedTotal = 0;
    const cursors = shuffledGroups.map(() => 0);

    while (selectedTotal < maxCapacity) {
      let progressed = false;
      for (let g = 0; g < shuffledGroups.length; g++) {
        if (selectedTotal >= maxCapacity) break;
        const idx = cursors[g];
        if (idx < shuffledGroups[g].length) {
          selectedFromGroups[g].push(shuffledGroups[g][idx]);
          cursors[g]++;
          selectedTotal++;
          progressed = true;
        }
      }
      if (!progressed) break;
    }

    const orderedPool = selectedFromGroups.flat();
    for (let g = 0; g < shuffledGroups.length; g++) {
      for (let i = cursors[g]; i < shuffledGroups[g].length; i++) {
        leftovers.push(shuffledGroups[g][i]);
      }
    }

    let cursor = 0;
    for (let slot = 0; slot < safeSize; slot++) {
      for (let t = 0; t < safeCount; t++) {
        if (cursor >= orderedPool.length) break;
        buckets[t].push(orderedPool[cursor]);
        cursor++;
      }
    }
  } else {
    const shuffled = shuffleArray(players);
    const orderedPool = shuffled.slice(0, maxCapacity);
    leftovers = shuffled.slice(maxCapacity);

    let cursor = 0;
    for (let slot = 0; slot < safeSize; slot++) {
      for (let t = 0; t < safeCount; t++) {
        if (cursor >= orderedPool.length) break;
        buckets[t].push(orderedPool[cursor]);
        cursor++;
      }
    }
  }

  const teams: GeneratedTeam[] = buckets.map((members, idx) => {
    const breakdown = mainTeams
      .map((mt) => ({
        team: mt,
        count: members.filter((m) => m.mainTeamId === mt.id).length,
      }))
      .filter((item) => item.count > 0);

    return {
      index: idx,
      name: `تیم ${idx + 1}`,
      members,
      breakdown,
    };
  });

  return { teams, leftovers };
}
