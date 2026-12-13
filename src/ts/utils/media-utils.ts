import { MouCollectionAssetTypeEnum } from "../apps/collection";
import MouConfig from "../constants";
import { AnyDict } from "../types";

/**
 * A utility class for working with media files.
 */
export default class MouMediaUtils {

  /**
   * Decodes a given URI string. If the decoding process fails, it returns the original URI.
   *
   * @remarks URI might be encoded or not. It typically fails if URI is not encoded and contains a % character.
   * 
   * @param uri - The URI string to be decoded.
   * @returns The decoded URI string, or the original URI if decoding fails.
   */
  static getCleanURI(uri: string) {
    try {
      return decodeURIComponent(uri);
    } catch (e) {
      return uri;
    }
  }

  /**
   * Encodes a URL by replacing each instance of certain characters by one, two, three, or four escape sequences representing the UTF-8 encoding of the character.
   *
   * @param uri - The URI to be encoded.
   * @returns The encoded URI.
   */
  static encodeURL(url: string) {
    if(url.startsWith("https")) {
      return "https://" + url.substring(8).split('/').map((el) => encodeURIComponent(el)).join('/')
    } else {
      return url.split('/').map(encodeURIComponent).join('/')
    }
  }

  /**
   * Encodes the path of a remote asset URL, leaving its query string (signature) untouched.
   * Required for paths with reserved characters: a raw "#" would be handled as the URL fragment.
   * Paths that are already encoded are not encoded twice.
   *
   * @param url - The asset URL, with or without query string.
   * @returns The URL with an encoded path.
   */
  static encodeAssetURL(url: string) {
    const queryIdx = url.indexOf("?")
    const path = queryIdx < 0 ? url : url.substring(0, queryIdx)
    const query = queryIdx < 0 ? "" : url.substring(queryIdx)
    return MouMediaUtils.encodeURL(MouMediaUtils.getCleanURI(path)) + query
  }

  /**
   * Escapes "#" in a local path, which FoundryVTT would otherwise handle as the URL fragment.
   * Other characters are left as they are (the browser encodes them).
   */
  static escapeHash(path: string) {
    return path.replace(/#/g, "%23")
  }

  /**
   * Replaces all #DEP# placeholders of an entity by the folder the dependencies were downloaded to.
   *
   * @param entity - The entity (JSON string).
   * @param deps - The paths of the dependencies, with or without query string.
   * @param targetPath - The folder of the dependencies (without trailing slash).
   * @returns The entity (JSON string) with resolved paths.
   */
  static resolveDependencies(entity: string, deps: string[], targetPath: string) {
    for(const dep of new Set(deps.map(d => d.split("?")[0]))) {
      if(dep.includes("#")) {
        entity = entity.split(`#DEP#${dep}`).join(`#DEP#${MouMediaUtils.escapeHash(dep)}`)
      }
    }
    return entity.split("#DEP#").join(MouMediaUtils.escapeHash(targetPath) + "/")
  }

  /**
   * Removes the file extension from a given file path.
   *
   * @param filepath - The full path of the file.
   * @returns The file path without its extension.
   */
  static getBasePath(filepath: string) {
    return filepath.replace(/\.[^/.]+$/, "")
  }

  /**
   * Generates a human-readable name from a given file path.
   * 
   * This function performs the following transformations:
   * 1. Extracts the filename from the full file path.
   * 2. Replaces underscores and hyphens with spaces.
   * 3. Capitalizes the first letter of each word.
   * 
   * @param filepath - The full path of the media file.
   * @returns A prettified version of the media file name. If the filename cannot be determined, returns the original file path.
   */
  static prettyMediaName(filepath: string) {
    const cleanPath = MouMediaUtils.getCleanURI(filepath)
    const basepath = MouMediaUtils.getBasePath(cleanPath)
    const ext = cleanPath.split('.').pop() || ""          // keep extension only
    let name = basepath.split("/").pop()                  // keep filename only (not entire path)
    name = name?.replace(/[-_]/g, " ")                    // replace _ and - by spaces
    name = name?.split(' ')                               // capitalize the first letter of each word
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    name += ` (${ext})`
    return name ? name : cleanPath
  }

  
  /**
   * Converts a filesize in bytes to a human-readable string with appropriate units (B, KB, MB).
   *
   * @param filesize - The size of the file in bytes.
   * @param decimals - The number of decimal places to include in the formatted string. Defaults to 1.
   * @returns A string representing the filesize in a human-readable format.
   */
  static prettyFilesize(filesize : number, decimals = 1) {
    if(filesize < 1024) {
      return `< 1KB`
    } else if(filesize < 1024*1024) {
      const size = filesize / 1024
      if(decimals == 0) {
        return `${Math.round(size).toLocaleString()} KB`
      } else {
        return `${size.toFixed(decimals).toLocaleString()} KB`
      }
    } else {
      const size = filesize / (1024*1024)
      if(decimals == 0) {
        return `${Math.round(size).toLocaleString()} MB`
      } else {
        return `${size.toFixed(decimals).toLocaleString()} MB`
      }
    }
  }

  
  /**
   * Formats a number into a more readable string representation.
   * 
   * @param number - The number to format.
   * @param full - If true, returns the full number with commas as thousand separators.
   *               If false, returns a shortened version with 'K' for thousands and 'M' for millions.
   * 
   * @returns A string representing the formatted number.
   */
  static prettyNumber(number : number, full: boolean) {
    if(full) {
      return number.toLocaleString()
    }
    // short version (K,M)
    if(number < 1000) {
      return number 
    }
    else if(number < 1000000) {
      return `${(number / 1000).toFixed(1)}K`
    } else {
      return `${(number / 1000000).toFixed(1)}M`
    }
  }

  /**
   * Converts a duration in seconds to a human-readable string format.
   * 
   * The format will be `MM:SS` if the duration is less than an hour,
   * and `HH:MM:SS` if the duration is an hour or more.
   * 
   * @param seconds - The duration in seconds to be converted.
   * @returns A string representing the formatted duration.
   */
  static prettyDuration(seconds: number) {
    seconds = Math.round(seconds)
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    // Format MM:SS for duration less than 1 hour
    if (hours === 0) {
      return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    } else {
      return `${hours}:${minutes < 10 ? '0' : ''}${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    }
  }

  /**
   * Copies the provided string data to the clipboard.
   *
   * @param data - The string data to be copied to the clipboard.
   *
   * @remarks
   * Foundry's `game.clipboard.copyPlainText` is used first: unlike `navigator.clipboard.writeText`
   * it also works when Foundry is served over plain HTTP (insecure context, e.g. a LAN IP) or when
   * the document is not focused, both of which otherwise make the copy silently fail. A legacy
   * `execCommand("copy")` fallback is kept for older/edge environments.
   * A success or warning notification is displayed depending on the outcome.
   *
   * @example
   * ```typescript
   * const text = "Hello, World!";
   * copyToClipboard(text);
   * ```
   */
  static async copyToClipboard(data: string) {
    if(!data) return
    try {
      const clipboard = (game as AnyDict).clipboard
      if(clipboard?.copyPlainText) {
        await clipboard.copyPlainText(data)
      } else if(navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(data)
      } else if(!MouMediaUtils.legacyCopyToClipboard(data)) {
        throw new Error("No clipboard mechanism available")
      }
      ui.notifications?.info((game as Game).i18n!.localize("MOU.clipboard_copy_success"))
    } catch(e) {
      console.warn("Moulinette | Unable to copy to clipboard", e)
      ui.notifications?.warn((game as Game).i18n!.localize("MOU.clipboard_copy_failed"))
    }
  }

  /**
   * Legacy clipboard copy using a hidden textarea and `document.execCommand("copy")`.
   * Returns true if the copy command reported success.
   */
  private static legacyCopyToClipboard(data: string): boolean {
    const textarea = document.createElement("textarea")
    textarea.value = data
    textarea.setAttribute("readonly", "")
    textarea.style.position = "absolute"
    textarea.style.left = "-9999px"
    document.body.appendChild(textarea)
    textarea.select()
    let success = false
    try {
      success = document.execCommand("copy")
    } catch (e) {
      success = false
    }
    document.body.removeChild(textarea)
    return success
  }

  /**
   * Returns the appropriate Font Awesome icon class for a given asset type.
   * 
   * @param type - The type of the asset.
   * @returns The Font Awesome icon class for the given asset type.
   */
  static getIcon(type: MouCollectionAssetTypeEnum): string | null {
    switch(type) {
      case MouCollectionAssetTypeEnum.Actor: return "fa-solid fa-user";
      case MouCollectionAssetTypeEnum.Playlist:
      case MouCollectionAssetTypeEnum.Audio: return "fa-solid fa-music";
      case MouCollectionAssetTypeEnum.Item: return "fa-solid fa-suitcase";
      case MouCollectionAssetTypeEnum.JournalEntry: return "fa-solid fa-book-open";
      case MouCollectionAssetTypeEnum.Image: return "fa-solid fa-image";
      case MouCollectionAssetTypeEnum.Scene:
      case MouCollectionAssetTypeEnum.Map: return "fa-solid fa-map";
      case MouCollectionAssetTypeEnum.PDF: return "fa-solid fa-file-pdf";
      case MouCollectionAssetTypeEnum.Macro: return "fa-solid fa-code";
    }
    return null
  }

  /**
   * Returns the appropriate color for a given asset type.
   * 
   * @param type - The type of the asset.
   * @returns The color for the given asset type.
   */
  static async getMetadataFromMedia(url: string): Promise<{ width: number, height: number }> {
    if(url.endsWith(".mp4") || url.endsWith(".webm")) {
      return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.onloadedmetadata = () => {
          resolve({ width: video.videoWidth, height: video.videoHeight });
        };
        video.onerror = reject;
        video.src = url;
      });
    }
    else {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          resolve({ width: img.width, height: img.height });
        };
        img.onerror = reject;
        img.src = url;
      });
    }
  } 

  /**
   * Returns the appropriate color for a given asset type.
   * 
   * @param type - The type of the asset.
   * @returns The color for the given asset type.
   */
  static async getMetadataFromAudio(url: string): Promise<{ duration: number }> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        resolve({ duration: Math.round(audio.duration) }); // Durée en secondes
      };
      audio.onerror = reject;
      audio.src = url;
    });
  }

  
  /**
   * Determines if the given dimensions correspond to a map.
   *
   * @param width - The width of the media.
   * @param height - The height of the media.
   * @returns `true` if the dimensions indicate a map, `false` otherwise.
   */
  static isMap(width: number, height: number) {
    return width != height && width >= MouConfig.MEDIA_MAP_THRESHOLD && height >= MouConfig.MEDIA_MAP_THRESHOLD
  }
}