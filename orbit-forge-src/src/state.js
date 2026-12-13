// Game state that several modules change. ES modules can't assign to each other's variables,
// so these live on one shared object, GS (game state): GS.stack is the vessel's parts, GS.warp the time-warp step, and so on.
export const GS = {};
