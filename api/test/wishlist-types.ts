/**
 * Compile-time checks that DIM's `WishList` stays a compatible superset of
 * Little Light's format. There's nothing to run here - Jest doesn't typecheck,
 * so these are enforced by `pnpm build:api`, which fails if any of them break.
 */

import { LittleLightWishList } from '../shapes/littlelight-wishlist.js';
import { WishList } from '../shapes/wishlist.js';

type Expect<T extends true> = T;
type IsAssignable<From, To> = [From] extends [To] ? true : false;

type LittleLightItemRoll = LittleLightWishList['data'][number];
type DimItemRoll = WishList['data'][number];

/** Any Little Light wish list is a valid DIM wish list. */
export type LittleLightIsValidDim = Expect<IsAssignable<LittleLightWishList, WishList>>;

// Assignability doesn't notice missing optional properties, so check those by
// name.

export type HasAllWishListProperties = Expect<
  IsAssignable<keyof LittleLightWishList, keyof WishList>
>;

/** We use `include` instead of `originalWishlist`. */
export type HasAllRollProperties = Expect<
  IsAssignable<Exclude<keyof LittleLightItemRoll, 'originalWishlist'>, keyof DimItemRoll>
>;
