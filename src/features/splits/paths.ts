export const SPLITS_PATH = "/splits";

export const splitPath = (id: string) => `${SPLITS_PATH}/${encodeURIComponent(id)}`;
