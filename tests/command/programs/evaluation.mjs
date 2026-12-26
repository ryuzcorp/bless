// A module that waits runs its first part at once, and what stands beside it does not wait for the rest.
import { seen } from "./modules/waits.mjs"; console.log(seen);
const said = []; const again = import("./modules/waits.mjs").then(() => said.push("module")); let tick = Promise.resolve(); for (let i = 0; i < 3; i++) tick = tick.then(() => said.push(i)); await again; console.log(said);
