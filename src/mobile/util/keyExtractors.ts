/**
 * Flatlist key extractor.
 * @param {User | Feature} obj - The object to extract the key from.
 * @returns {string} - The key for the user.
 */
export default function keyExtractor(obj: User | Feature): string {
  if ('_id' in obj) {
    return obj._id;
  }
  if ('properties' in obj) {
    return obj.properties.place_id.toString();
  }
  return '';
}
