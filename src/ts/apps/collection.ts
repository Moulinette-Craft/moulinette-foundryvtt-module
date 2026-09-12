import { AnyDict } from "../types"

export enum MouCollectionAssetTypeEnum {
  Scene = 1,
  Map = 2,
  Image = 3,
  PDF = 4,
  Actor = 5,
  Item = 6,
  Audio = 7,
  JournalEntry = 8,
  Playlist = 9,
  Macro = 10,
  RollTable = 11,
  Adventure = 12,
  Icon = 97,
  ScenePacker = 98,
  Undefined = 99
}

export interface MouCollectionAssetType {
  id: MouCollectionAssetTypeEnum
  assetsCount: number
}

export interface MouCollectionAssetMeta {
  icon?: string,
  text: string,
  hint: string
}

export interface MouCollectionAsset {
  id: string                               // asset unique identifier
  url: string                              // asset's full url
  previewUrl: string                       // asset's preview url
  type: number                             // asset type
  format: string                           // asset format (small, large)
  creator: string | null                   // asset creator
  creatorUrl: string | null                // asset creator url
  pack: string | null                      // asset pack
  pack_id: string | null                   // asset pack id
  name: string                             // asset name
  meta: MouCollectionAssetMeta[]           // asset metadata
  icon: string | null,                     // FA icon representing the asset
  icons?: {descr: string, icon: string}[]  // additional icons
  iconTL?: {descr: string, icon?: string, text?: string}; // icon to be displayed in top left corner
  iconTR?: {descr: string, icon?: string, text?: string}; // icon to be displayed in top right corner
  background_color?: string,               // background color
  draggable?: boolean,                     // is draggable
  flags: AnyDict                           // asset flags (e.g. is hasAudioPreview)
  collection?: string                      // collection the asset belongs to
}

export interface MouCollectionCreator {
  id: string
  name: string
  assetsCount: number
}

export interface MouCollectionPack {
  id: string
  name: string
  creator?: string
  assetsCount: number
}

export interface MouCollectionSearchResults {
  types: MouCollectionAssetType[],
  creators: MouCollectionCreator[],
  packs: MouCollectionPack[],
  assets: MouCollectionAsset[]
}

export interface MouCollectionFilters {
  creator?: string,
  pack?: string,
  type?: number,
  searchTerms?: string,
  wholeWord?: boolean,
  folder?: string
}

export interface MouCollectionAction {
  id: number,
  name: string,
  icon: string,
  small?: boolean,
  drag?: boolean,
  browsePack?: boolean   // handled by the browser itself: filter by the asset's creator and pack
}

export interface MouCollectionActionHint {
  name: string,
  description: string
}

export interface MouCollectionDragData {
  moulinette: {
    asset: string,
    collection: string
  },
  type: string
  uuid?: string
  data?: any
}

export interface MouCollection {
  
  /** Returns the collection unique identifier */
  getId(): string;

  /** Returns the collection name */
  getName(): string;

  /** Returns the collection description */
  getDescription(): string;

  /** Initializes the collection (retrieving data if required) */
  initialize(): Promise<void>

  /** Configure source for picker mode (disable non-accessible assets) */
  setPickerMode(pickerMode: boolean): void
  
  /** Returns the list of supported types */
  getSupportedTypes(): MouCollectionAssetTypeEnum[]

  /** Returns the list of folders */
  getFolders(filters: MouCollectionFilters): Promise<string[]>

  /** Returns the total number of assets based on filters */
  getAssetsCount(filters: MouCollectionFilters): Promise<number>

  /** Returns the results including facets */
  searchAssets(filters: MouCollectionFilters, page: number): Promise<MouCollectionSearchResults>

  /** Returns the list of available action  */
  getActions(asset: MouCollectionAsset): MouCollectionAction[]

  /** Returns the hint associated to specified action  */
  getActionHint(asset: MouCollectionAsset, actionId: number) : MouCollectionActionHint | null

  /** Executes the action */
  executeAction(actionId: number, asset: MouCollectionAsset): Promise<void>

  /** Fills the data from desired asset */
  fromDropData(assetId: string, data: MouCollectionDragData): Promise<void>

  /** Fills the data from desired asset */
  dropDataCanvas(canvas: Canvas, selAsset: MouCollectionAsset, data: AnyDict): Promise<void>

  /** Must return true if source has configurations/options */
  isConfigurable(): boolean

  /** Must return true if source is browsable (without searching) */
  isBrowsable(): boolean

  /** Opens UI for configuring source settings */
  configure(callback: Function): void

  /** Must return an error message if something is going wrong with the collection. Or null if everything is fine. */
  getCollectionError(): string | null

  /** Must return true if collection supports the type */
  supportsType(type: MouCollectionAssetTypeEnum): boolean

  /** Must download or handle selected asset and return its path or relevant text to copy */
  selectAsset(asset: MouCollectionAsset): Promise<string | null>

  /** Downloads the desired asset and returns its path */
  //getAssetPath(selAsset: MouCollectionAsset): Promise<String>

}


export class MouCollectionUtils {
  static getTranslatedType(value: number): string {
    const key : string = MouCollectionAssetTypeEnum[value];    
    return key ? (game as Game).i18n!.localize(`MOU.type_${key.toLowerCase()}`) : "Unknown" + value;
  }

  static findType(key: string): MouCollectionAssetTypeEnum | null {
    return MouCollectionAssetTypeEnum[key as keyof typeof MouCollectionAssetTypeEnum];
  }

  /**
   * Checks whether `term` is found in `haystack`.
   *
   * Used by collections that filter search results locally (rather than delegating to
   * the Moulinette Cloud API, which applies the same logic server-side).
   *
   * @param wholeWord - When true, `term` must match a whole word in `haystack` (surrounded
   * by the start/end of the string or a non-alphanumeric character) rather than any substring.
   */
  static matchesSearchTerm(haystack: string, term: string, wholeWord?: boolean): boolean {
    const lcHaystack = haystack.toLocaleLowerCase()
    const lcTerm = term.toLocaleLowerCase()
    if(!wholeWord) {
      return lcHaystack.indexOf(lcTerm) >= 0
    }
    const escapedTerm = lcTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    return new RegExp(`(^|[^a-z0-9])${escapedTerm}([^a-z0-9]|$)`, "i").test(lcHaystack)
  }
}