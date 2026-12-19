import type {PlayerType, Transfer} from "../modules/players/player.model";

export type Row = Record<string, string>;
type PlayerStats = NonNullable<PlayerType["performance"]>;
type Member = {id: string; minutes: number};
type Game = {
    date: string;
    home: string;
    away: string;
    result: number;
    competition: string;
    homePlayers: Member[];
    awayPlayers: Member[];
    league?: League;
    final: boolean;
};
type League = {
    competition: string;
    fixtures: Set<string>;
    teams: Map<string, {points: number; round: number; place: number; players: Set<string>}>;
    goals: Map<string, number>;
    complete: boolean;
    goalsCovered: boolean;
};
type Counts = Map<string, number>;
type RecordCard = {
    stats: PlayerStats;
    rating: number;
    ratedMinutes: number;
    titles: Counts;
    awards: Counts;
    transfers: Transfer[];
    shirt?: {date: string; number: number};
};

function newCard(): RecordCard {
    return {
        stats: {
            asOf: "",
            appearances: 0,
            minutes: 0,
            goals: 0,
            assists: 0,
            yellowCards: 0,
            redCards: 0,
            ratedGames: 0,
            starts: 0,
            captainGames: 0,
            wins: 0,
            scoringGames: 0,
            cardFree: 0,
        },
        rating: 1500,
        ratedMinutes: 0,
        titles: new Map(),
        awards: new Map(),
        transfers: [],
    };
}

function add(counts: Counts, label: string, value = 1) {
    counts.set(label, (counts.get(label) ?? 0) + value);
}

function asList(counts: Counts) {
    return Array.from(counts, ([name, value]) => ({name, number: String(value)}));
}

function expected(rating: number, opponent: number) {
    return 1 / (1 + 10 ** ((opponent - rating) / 400));
}

export function eloChange(rating: number, opponent: number, result: number, minutes: number) {
    return 20 * (result - expected(rating, opponent)) * Math.min(1, minutes / 90);
}

// Each axis is a recorded rate scaled to 0–100.
function attributes(stats: PlayerStats) {
    if (stats.minutes < 450 || stats.appearances < 5) return [];
    const metrics = [
        ["Goals / 90", (90 * stats.goals) / stats.minutes],
        ["Assists / 90", (90 * stats.assists) / stats.minutes],
        ["Mins / game", stats.minutes / (90 * stats.appearances)],
        ["No cards", stats.cardFree / stats.appearances],
        ["Team wins", stats.wins / stats.appearances],
        ["Scored", stats.scoringGames / stats.appearances],
    ] as const;
    return metrics.map(([name, fraction]) => ({name, value: String(Math.round(Math.min(1, fraction) * 100))}));
}

// Only competitions with a conventional home/away league table are eligible.
const leagueNames: Record<string, string> = {
    L1: "Bundesliga",
    ES1: "La Liga",
    FR1: "Ligue 1",
    GB1: "Premier League",
    IT1: "Serie A",
    NL1: "Eredivisie",
    PO1: "Liga Portugal",
    TR1: "Süper Lig",
    RU1: "Russian Premier League",
    BRA1: "Brasileirão",
    SA1: "Saudi Pro League",
};

export class PerformanceBuilder {
    private readonly clubs = new Map<string, string>();
    private readonly players = new Map<string, RecordCard>();
    private readonly games = new Map<string, Game>();
    private readonly leagues = new Map<string, League>();
    private readonly names = new Map<string, string>();
    private lastDate = "";

    private card(id: string) {
        let card = this.players.get(id);
        if (!card) {
            card = newCard();
            this.players.set(id, card);
        }
        return card;
    }

    competition(row: Row) {
        const name = row.name
            .split("-")
            .map((word) =>
                /^(uefa|dfb|afc|knvb|fa)$/.test(word)
                    ? word.toUpperCase()
                    : /^(del|des|de)$/.test(word)
                      ? word
                      : word.charAt(0).toUpperCase() + word.slice(1),
            )
            .join(" ");
        this.names.set(row.competition_id, leagueNames[row.competition_id] ?? name);
    }

    player(row: Row) {
        if (row.current_club_id) this.clubs.set(row.player_id, row.current_club_id);
    }

    lineup(row: Row) {
        const card = this.players.get(row.player_id);
        const game = this.games.get(row.game_id);
        if (!card || !game || (row.club_id !== game.home && row.club_id !== game.away)) return;
        const side = game.home === row.club_id ? game.homePlayers : game.awayPlayers;
        if (!side.some((p) => p.id === row.player_id)) return;
        if (row.type === "starting_lineup") card.stats.starts++;
        if (row.team_captain === "1") card.stats.captainGames++;
        const number = Number(row.number);
        if (
            this.clubs.get(row.player_id) === row.club_id &&
            number > 0 &&
            (!card.shirt || card.shirt.date < game.date)
        ) {
            card.shirt = {date: game.date, number};
        }
    }

    game(row: Row) {
        if (!row.home_club_goals || !row.away_club_goals || !row.date) return;
        const home = row.home_club_id,
            away = row.away_club_id;
        const result = (Math.sign(Number(row.home_club_goals) - Number(row.away_club_goals)) + 1) / 2;
        if (!home || !away || !Number.isFinite(result)) return;
        if (row.date > this.lastDate) this.lastDate = row.date;
        const competition = row.competition_id;
        const game: Game = {
            home,
            away,
            competition,
            result,
            date: row.date,
            homePlayers: [],
            awayPlayers: [],
            final: row.round === "Final",
        };
        this.games.set(row.game_id, game);
        if (!leagueNames[competition]) return;
        const key = competition + ":" + row.season;
        let league = this.leagues.get(key);
        if (!league) {
            league = {
                competition,
                fixtures: new Set(),
                teams: new Map(),
                goals: new Map(),
                complete: true,
                goalsCovered: true,
            };
            this.leagues.set(key, league);
        }
        game.league = league;
        const pair = home + ":" + away;
        const round = Number(row.round.match(/^(\d+)\. Matchday$/)?.[1]);
        if (!round || league.fixtures.has(pair)) league.complete = false;
        league.fixtures.add(pair);
        for (const [club, score, position] of [
            [home, result, row.home_club_position],
            [away, 1 - result, row.away_club_position],
        ] as const) {
            const team = league.teams.get(club) ?? {points: 0, round: 0, place: 0, players: new Set<string>()};
            team.points += score === 1 ? 3 : score === 0.5 ? 1 : 0;
            if (round > team.round) {
                team.round = round;
                team.place = Number(position);
            }
            league.teams.set(club, team);
        }
    }

    appearance(row: Row) {
        const game = this.games.get(row.game_id);
        const minutes = Number(row.minutes_played);
        const club = row.player_club_id,
            id = row.player_id;
        if (!game || !id || !(minutes > 0 && minutes <= 130) || (club !== game.home && club !== game.away)) return;
        const home = game.home === club;
        const side = home ? game.homePlayers : game.awayPlayers;
        if (side.some((p) => p.id === id)) return;
        side.push({id, minutes});
        const card = this.card(id);
        const stats = card.stats;
        if (stats.asOf < game.date) stats.asOf = game.date;
        stats.appearances++;
        stats.minutes += minutes;
        stats.goals += Number(row.goals) || 0;
        stats.assists += Number(row.assists) || 0;
        stats.yellowCards += Number(row.yellow_cards) || 0;
        stats.redCards += Number(row.red_cards) || 0;
        if (Number(row.red_cards) === 0 && Number(row.yellow_cards) === 0) stats.cardFree++;
        if (game.result === (home ? 1 : 0)) stats.wins++;
        if (Number(row.goals) > 0) stats.scoringGames++;
        const cup = this.names.get(game.competition);
        if (cup && game.final && game.result === (home ? 1 : 0)) add(card.titles, cup);
        if (game.league) {
            game.league.teams.get(club)!.players.add(id);
            if (Number(row.goals) > 0) add(game.league.goals, id, Number(row.goals));
        }
    }

    transfer(row: Row) {
        if (!row.transfer_date || row.transfer_date > this.lastDate || !row.player_id || !row.to_club_name) return;
        const amount = Number(row.transfer_fee);
        this.card(row.player_id).transfers.push({
            season: row.transfer_date,
            team: row.to_club_name,
            amount: amount > 0 ? amount.toLocaleString("en-GB") : "",
        });
    }

    award(id: string, label: string, count: number) {
        add(this.card(id).awards, label, count);
    }

    private rate(side: Member[], score: number, opponent: number) {
        for (const {id, minutes} of side) {
            const card = this.card(id);
            card.rating += eloChange(card.rating, opponent, score, minutes);
            card.stats.ratedGames++;
            card.ratedMinutes += minutes;
        }
    }

    private strength(side: Member[]) {
        const total = side.reduce((sum, player) => sum + player.minutes, 0);
        if (side.length < 9 || total < 810) return undefined;
        return side.reduce((sum, p) => sum + this.card(p.id).rating * p.minutes, 0) / total;
    }

    private leagueHonours(league: League) {
        const n = league.teams.size;
        if (!league.complete || n < 8 || league.fixtures.size !== n * (n - 1)) return;
        const table = [...league.teams.values()];
        if (table.some((t) => t.round !== 2 * (n - 1))) return;
        const leaders = table.filter((t) => t.place === 1);
        const title = leagueNames[league.competition];
        if (leaders.length === 1 && leaders[0].points === Math.max(...table.map((t) => t.points))) {
            for (const id of leaders[0].players) add(this.card(id).titles, title);
        }
        if (!league.goalsCovered) return;
        const most = Math.max(...league.goals.values());
        for (const [id, goals] of league.goals) {
            if (goals === most) add(this.card(id).awards, title + " top scorer (recorded goals)");
        }
    }

    *finish() {
        for (const game of [...this.games.values()].sort((a, b) => a.date.localeCompare(b.date))) {
            // Compute both pre-match strengths before updating either side.
            const home = this.strength(game.homePlayers),
                away = this.strength(game.awayPlayers);
            if (!home || !away) {
                if (game.league) game.league.goalsCovered = false;
                continue;
            }
            this.rate(game.homePlayers, game.result, away);
            this.rate(game.awayPlayers, 1 - game.result, home);
        }
        for (const league of this.leagues.values()) this.leagueHonours(league);
        for (const [id, card] of this.players) {
            const stats = card.stats;
            const rated = stats.ratedGames >= 5 && card.ratedMinutes >= 450;
            if (rated) stats.rawElo = Math.round(card.rating);
            const playerAttributes = attributes(stats);
            stats.matchIndicators = playerAttributes.length > 0;
            yield [
                id,
                {
                    number: card.shirt?.number ?? 0,
                    performance: stats.appearances ? stats : undefined,
                    elo: rated ? Math.round(100 * expected(card.rating, 1500)) : 0,
                    playerAttributes,
                    titles: asList(card.titles),
                    awards: asList(card.awards),
                    transfers: card.transfers.sort((a, b) => b.season.localeCompare(a.season)),
                },
            ] as const;
        }
    }
}
