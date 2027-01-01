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
 * When `balanceMainTeams` is true, players from each main team are shuffled
 * separately and dealt round-robin across output teams so every output team
 * gets an even mix (e.g. 1 from Red + 1 from Blue).
 */
export function generateTeams(
  players: PlayerEntry[],
  mainTeams: MainTeamDef[],
  teamCount: number,
  teamSize: number,
  balanceMainTeams: boolean
): TeamGenerationResult {
  const safeCount = Math.max(1, Math.min(20, Math.floor(teamCount)));
  const safeSize = Math.max(1, Math.min(20, Math.floor(teamSize)));
  const maxCapacity = safeCount * safeSize;

  let orderedPool: PlayerEntry[] = [];
  let leftovers: PlayerEntry[] = [];

  if (balanceMainTeams) {
    const shuffledGroups = shuffleArray(mainTeams).map((mt) =>
      shuffleArray(players.filter((p) => p.mainTeamId === mt.id))
    );

    const knownIds = new Set(mainTeams.map((m) => m.id));
    const unknownGroup = shuffleArray(players.filter((p) => !knownIds.has(p.mainTeamId)));
    if (unknownGroup.length > 0) {
      shuffledGroups.push(unknownGroup);
    }

    // Take players proportionally across main teams up to maxCapacity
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

    // Concatenate group-by-group so slot-by-slot dealing pairs 1 from each main team
    orderedPool = selectedFromGroups.flat();

    for (let g = 0; g < shuffledGroups.length; g++) {
      for (let i = cursors[g]; i < shuffledGroups[g].length; i++) {
        leftovers.push(shuffledGroups[g][i]);
      }
    }
  } else {
    const shuffled = shuffleArray(players);
    orderedPool = shuffled.slice(0, maxCapacity);
    leftovers = shuffled.slice(maxCapacity);
  }

  const buckets: PlayerEntry[][] = Array.from({ length: safeCount }, () => []);
  let cursor = 0;

  // Deal slot-by-slot across all output teams
  for (let slot = 0; slot < safeSize; slot++) {
    for (let t = 0; t < safeCount; t++) {
      if (cursor >= orderedPool.length) break;
      buckets[t].push(orderedPool[cursor]);
      cursor++;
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
