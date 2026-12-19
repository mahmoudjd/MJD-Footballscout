import {copyFile, mkdir, rename, unlink, writeFile} from "node:fs/promises";
import {dirname} from "node:path";
import {catalogueFile, readCatalogue} from "./transfermarkt";

const source = "https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz";

async function sync() {
    const target = catalogueFile();
    const temp = `${target}.${process.pid}.tmp`;
    await mkdir(dirname(target), {recursive: true});
    try {
        if (process.argv[2]) {
            await copyFile(process.argv[2], temp);
        } else {
            const response = await fetch(source, {signal: AbortSignal.timeout(60000)});
            if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);
            await writeFile(temp, Buffer.from(await response.arrayBuffer()));
        }
        const catalogue = await readCatalogue(temp);
        await rename(temp, target);
        console.log(`Validated ${catalogue.size} players in ${target}. Restart the API to load this catalogue.`);
    } finally {
        await unlink(temp).catch(() => undefined);
    }
}

sync().catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
});
