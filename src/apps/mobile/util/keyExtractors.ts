/**
 * Flatlist key extractor for users.
 * @param {User} user - The user to extract the key from.
 * @returns {string} - The key for the user.
 */
export function userKeyExtractor(user: User): string {
  return user._id;
}
