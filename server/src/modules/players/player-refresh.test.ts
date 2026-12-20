import {test} from "node:test";
import assert from "node:assert/strict";
import {playerChanges} from "./player-refresh";

const saved: any = {
    name: "Max", currentClub: "Old FC", value: "10000000", currency: "€", height: 180,
    transfermarktId: "1", transfermarktLastSeason: "2024", titles: [{name: "Cup", number: 1}],
};

test("changed provider values are written, unchanged ones are not", () => {
    const changes = playerChanges(saved, {
        ...saved, currentClub: "New FC", value: "25000000", transfermarktLastSeason: "2025",
        titles: [{name: "Cup", number: 2}],
    });
    assert.equal(changes.currentClub, "New FC");
    assert.equal(changes.value, "25000000");
    assert.equal(changes.transfermarktLastSeason, "2025");
    assert.deepEqual(changes.titles, [{name: "Cup", number: 2}]);
    assert.equal("height" in changes, false);
    assert.equal("name" in changes, false);
});

test("an older season never overwrites newer saved data", () => {
    const changes = playerChanges(saved, {...saved, currentClub: "Stale FC", transfermarktLastSeason: "2023"});
    assert.equal("currentClub" in changes, false);
});

test("empty provider values keep saved data", () => {
    const changes = playerChanges(saved, {...saved, currentClub: "", value: "0"});
    assert.deepEqual(changes, {});
});
