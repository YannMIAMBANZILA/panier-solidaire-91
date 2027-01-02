// Démarrage en recette : remplit la base avec les données de démo seulement si elle est vide,
// pour qu'un redémarrage (mise en veille de l'offre gratuite Render) n'efface pas les essais en cours.
import pg from "pg";

if (process.env.SEED_IF_EMPTY !== "true") process.exit(1);

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows } = await client.query('SELECT count(*)::int AS n FROM "app_user"');
await client.end();
process.exit(rows[0].n === 0 ? 0 : 1);
