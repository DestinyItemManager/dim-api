/** 
 * Compatible superset of Little Light wishlist format for DIM.
 *
 * Any Little Light wish list is a valid `WishList`, and Little Light can read
 * the rolls in `data` from a `WishList`, ignoring anything it doesn't know
 * about. `api/test/wishlist-types.ts` enforces this at compile time.
 *
 * Note: This describes a future, theoretical wish list format that IS NOT IMPLEMENTED in DIM today.
 */

import { DestinyItemSubType } from 'bungie-api-ts/destiny2';

export type ItemHash = number;
export type StatHash = number;

export interface WishList {
  /**
   * Indicates that this JSON file is in the format described by this schema. If
   * the format is changed in a non-backwards-compatible way this string will be
   * changed. It otherwise has no semantic meaning.
   *
   * This is optional because Little Light wish lists don't have it. If it's
   * missing, treat the file as 'wishlist.v1'.
   */
  format?: 'wishlist.v1';

  /**
   * The name of the wish list itself, as a plain string. e.g. "Voltron".
   */
  name?: string;
  /** The description of the wish list itself, as a plain string. */
  description?: string;

  /** Information about the author(s) of this wish list. */
  authors?: Author[];

  /**
   * URLs of other wish lists that are transitively included into this wishlist.
   * This allows wish lists to be composed of other wish lists, which are then
   * fetched individually. A wish list may specify multiple includes, and no
   * rolls of its own (an empty `data`). Wish lists may be in this format, in
   * Little Light's format, or in the legacy DIM wish list format.
   */
  include?: string[];

  /**
   * UNIX timestamp (milliseconds) representing when this wish list was first
   * created, for display to humans.
   */
  createdTime?: number;
  /**
   * UNIX timestamp (milliseconds) representing when this wish list was last
   * updated, for display to humans. This shouldn't be used to manage cache
   * freshness - use HTTP headers for that.
   */
  updatedTime?: number;

  /*
  * Rolls - these are the various rules that match weapons and perks in order to
    make recommendations. Multiple rolls may apply to a single weapon, and all
    of them will be shown. The order of rolls is not significant.
  */

  /**
   * Per-item-hash rolls - each one specifies one or more rolls that are
   * specific to a particular DestinyInventoryItem. E.g. "These are the god
   * rolls for The Messenger"
   *
   * This is called `data` to match Little Light, which only reads these rolls.
   */
  data: ItemRoll[];
  /**
   * Perk rolls match specific plug combinations, but without specifying an
   * item. E.g. "Outlaw + Kill Clip is always good"
   */
  perkRolls?: Roll[];
  /**
   * Rolls that apply to any weapons in a specific category. E.g. "Shotguns with
   * Shot Package + Slideshot are always good".
   *
   * If you specify the intrinsic perk hash, you can also specify things like
   * "Adaptive Frame Scout Rifles with Surplus + Demolitionist are good"
   */
  categoryRolls?: CategoryRoll[];

  /** Only here for compatibility with Little Light, which doesn't use it. */
  versionRedirects?: { [key: string]: string };
}

/**
 * DIM's tags. How good a roll is and what it's for are separate tags, unlike in
 * Little Light. Any string is allowed, so Little Light's tags are still valid,
 * but they should be normalized to these when loading a wish list (ignoring
 * case):
 * - GodPvE, God-PvE => Godroll + PvE
 * - GodPvP, God-PvP => Godroll + PvP
 * - MnK => Mouse
 *
 * PvE, PvP, Mouse, Controller, and Trash are the same in both. Little Light's
 * Curated (or Bungie) has no equivalent, so it's kept as a user-defined tag.
 * Little Light ignores any of our tags it doesn't recognize.
 */
type Tag =
  /** This roll is intended for use in PVE */
  | 'PvE'
  /** This roll is intended for use in PVP */
  | 'PvP'
  /** This roll is specifically good for mouse+keyboard users */
  | 'Mouse'
  /** This roll is specifically good for controller users */
  | 'Controller'
  /**
   * God Roll - "don't you dare throw this away" - not all guns need to have one
   * of these!
   */
  | 'Godroll'
  /**
   * Good Roll - "this is worth keeping/trying" - for guns you would tell
   * someone to seek out/grind for. if your review of X gun is "you should go
   * get Y gun instead", then X gun doesn't need a Good Roll
   */
  | 'Good'
  /**
   * Perk Recommendation - "if you want this gun, here are the perks you should
   * use" - if you're a wishlist maker, you should write some of these for each
   * gun
   */
  | 'Recommended'
  /**
   * Trash - this sucks, these perks clash - controversial. Makes people very
   * sad when they see it, but like the roll. Allowing users to uncheck tags
   * when importing wish lists may make using this viable.
   */
  | 'Trash'
  // Users are free to specify any other tag
  | string;

interface Roll {
  /** A display name for this roll. */
  name?: string;

  /**
   * An explanation about this roll. Usually contains a general explanation of
   * the good and bad parts of this weapon.
   */
  description?: string; // e.g. notes
  
  /**
   * Describe a combination of perks, which are really plugs for sockets.
   *
   * ItemHash is the `DestinyInventoryItem` hash for a socket plug. You do not 
   * need to, and should not, include "enhanced" versions of plugs - they will 
   * automatically be matched when you use the hash for the unenhanced version.
   *
   * Each element in the top-level array represents a "group" of perks. The 
   * weapon must have one or more of the perks in each group. In general it is 
   * intended that groups correspond to sockets, but they don't need to.
   * The order of perks in groups, or between groups, is not meaningful. Do not 
   * include empty groups.
   *
   * For a hash in the same group, their relation is OR. For different groups,
   * their relation is AND. (e.g. `[[1, 2], [3, 4, 5]]` means `(1 OR 2) AND (3 OR
   * 4 OR 5)`).
   *
   * Masterworks, Weapon Mod, Shader, and other non-Perk plugs *should not* be
   * included.
   *
   * e.g. For `"Randy's Throwing Knife" <3292795429>`,
   * - `[[247725512, 2387244414]]` is a valid value meaning "the weapon must
   *   have plug 247725512 or 2387244414 available on it".
   *   - Implementers should iterate the groups in `socketEntries`'s `plugSet`
   *     info to determine the actual socket. (Recommended)
   * - `[[247725512], [2387244414]]` is a valid value meaning "the weapon must
   *   have plug 247725512 and 2387244414 available on it on different sockets".
   *
   * Implementers must ignore any invalid combination they can't match either 
   * because the hashes are invalid or the plug set does not include those plugs.
   *
   * Some existing Little Light wish lists do contain empty groups, or no plugs
   * at all. Implementers should ignore empty groups, and skip any roll that has
   * no plugs left, rather than matching every copy of the weapon.
   */
  plugs: ItemHash[][];

  /**
   * Optionally, one or more masterwork stats can be chosen which must also be
   * present for this roll to match. This is more convenient than having to
   * specify 10 plug hashes per masterwork stat.
   *
   * Little Light ignores this, so it will match the roll on `plugs` alone.
   */
  masterworkStats?: StatHash[];

  /**
   * Tag for the current combination. This can be used to show special flair on
   * the item, as a search filter, or to allow users to select which types of
   * tags they want to import from a wishlist.
   *
   * Any tags not listed in `Tag` should be treated as user-defined tags.
   */
  tags?: Tag[];

  /** Names of the authors of this roll, if different from the wish list's. */
  authors?: string[];

  /** The name of the wish list this roll originally came from. */
  originalWishlist?: string;
}

interface ItemRoll extends Roll {
  /** Inventory item hash this roll applies to. */
  hash: ItemHash;
  /** Little Light requires this for item rolls, but it may be empty. */
  tags: Tag[];
}

interface CategoryRoll extends Roll {
  /**
   * The subtypes of items this roll applies to. This allows targeting rolls to
   * "Shotguns" for example.
   */
  categories: DestinyItemSubType[];
  /**
   * Optional intrinsic perk hash, used to narrow this to a specific archetype.
   *
   * If you specify the intrinsic perk hash, you can also specify things like
   * "Adaptive Frame Scout Rifles with Surplus + Demolitionist are good".
   */
  intrinsic?: ItemHash;
}

interface Author {
  /** The name of one of the authors of this wish list. */
  name: string;
  /** An optional URL to a public profile or home page for the author. */
  url?: string;
}
