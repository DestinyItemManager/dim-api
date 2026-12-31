/**
 * The Little Light JSON wishlist format, as read by the Little Light app and
 * exported from https://wishlists.littlelight.club.
 *
 * There's no published schema, so this is based on Little Light's own model and
 * parser, plus the wishlists they publish:
 * - https://github.com/LittleLightForDestiny/littlelight/blob/main/lib/models/littlelight_wishlist.dart
 * - https://github.com/LittleLightForDestiny/littlelight/blob/main/lib/services/littlelight/parsers/littlelight_wishlist.parser.dart
 * - https://github.com/LittleLightForDestiny/littlelight_wishlists
 */

export interface LittleLightWishList {
  /** The name of the wish list itself. */
  name?: string;
  /** The description of the wish list itself. */
  description?: string;
  /** All the rolls in this wish list. An item may have multiple rolls. */
  data: LittleLightWishListBuild[];
  /**
   * This is declared in Little Light's model, but its wishlist parser doesn't
   * use it and none of their published wishlists include it.
   */
  versionRedirects?: { [key: string]: string };
}

/** A single recommended (or anti-recommended) roll for a specific item. */
export interface LittleLightWishListBuild {
  /** A display name for this roll. */
  name?: string;
  /** Notes about this roll. */
  description?: string;
  /** Inventory item hash this roll applies to. */
  hash: number;
  /**
   * Plug item hashes, in groups. Hashes within a group are alternatives (OR),
   * and every group must be matched (AND). Published wishlists occasionally
   * contain an empty list of plugs, or empty groups.
   */
  plugs: number[][];
  /** This is required, but may be empty. */
  tags: LittleLightWishListTag[];
  /** Names of the authors of this roll. */
  authors?: string[];
  /** The name of the wish list this roll originally came from. */
  originalWishlist?: string;
}

/**
 * The tags Little Light recognizes. Little Light matches tags
 * case-insensitively, and published wishlists vary in their casing (e.g. both
 * "GodPVE" and "GodPvE"), so normalize case before comparing. Unrecognized tags
 * are ignored.
 */
export type LittleLightWishListTag =
  /** God roll for PvE. "God-PvE" is also accepted. */
  | 'GodPvE'
  /** God roll for PvP. "God-PvP" is also accepted. */
  | 'GodPvP'
  /** Good roll for PvE */
  | 'PvE'
  /** Good roll for PvP */
  | 'PvP'
  /** The curated roll from Bungie. "Bungie" is also accepted. */
  | 'Curated'
  /** A roll that's not worth keeping */
  | 'Trash'
  /** Good for mouse+keyboard users. "MnK" is also accepted. */
  | 'Mouse'
  /** Good for controller users */
  | 'Controller'
  // Other casings, aliases, and unrecognized tags. The `& {}` preserves
  // autocomplete for the known tags.
  | (string & {});
