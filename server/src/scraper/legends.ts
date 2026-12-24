import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {promisify} from "node:util";
import {gunzip} from "node:zlib";
import {z} from "zod";
import {AwardSchema, ImageCreditSchema, TransferSchema} from "../modules/players/player.model";
import logger from "../logger/logger";

// This file belongs to the repository: the server needs no request to Wikidata.
export const legendsFile = () => resolve(process.env.LEGENDS_FILE || "src/scraper/legends.json.gz");

const legends = z.array(
    z.object({
        transfermarktId: z.string().regex(/^\d+$/),
        /** Number of Wikipedia languages with an article. */
        popularity: z.number(),
        name: z.string().min(1),
        fullName: z.string().min(1),
        born: z.string(),
        deceased: z.boolean(),
        country: z.string(),
        height: z.number(),
        position: z.string(),
        preferredFoot: z.string(),
        caps: z.string(),
        transfers: z.array(TransferSchema),
        awards: z.array(AwardSchema),
        image: z.string().regex(/^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//).optional(),
        imageCredit: ImageCreditSchema.optional(),
    }),
);
export type Legend = z.infer<typeof legends>[number];
export const parseLegends = (data: unknown) => legends.parse(data);

export async function readLegends(): Promise<Legend[]> {
    try {
        return parseLegends(JSON.parse((await promisify(gunzip)(await readFile(legendsFile()))).toString("utf8")));
    } catch (error) {
        logger.warn("Cannot load former players: " + (error as Error).message);
        return [];
    }
}
