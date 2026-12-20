import { createApp } from "./app.js";
import { env } from "./lib/env.js";

createApp().listen(env.API_PORT, () => {
  console.log(`API Panier Solidaire 91 sur http://localhost:${env.API_PORT}/api/v1`);
});
