import type { Auth } from '../game/account';

/** Apple login only works on iPhone, so the browser version has no accounts. */
export const auth: Auth | null = null;
