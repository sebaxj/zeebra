/**
 * Debouncing function
 * @param {(...args: string[]) => Promise<void>} callback
 * @param {number} delay
 */
function debounce(
  callback: (...args: string[]) => Promise<void>,
  delay: number,
): (...args: string[]) => void {
  let timeOutId: NodeJS.Timeout;
  return (...args: string[]) => {
    clearTimeout(timeOutId);
    timeOutId = setTimeout(() => {
      callback(...args).catch(() => {});
    }, delay);
  };
}

export { debounce };
