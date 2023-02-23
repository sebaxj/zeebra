/**
 * Debouncing function
 * @param {(string[]): Promise<void>} callback
 * @param {number} delay
 */
export default function debounce(callback: (...args: string[]) => Promise<void>, delay: number) {
  let timeOutId: NodeJS.Timeout;
  return (...args: string[]) => {
    if (timeOutId) clearTimeout(timeOutId);
    timeOutId = setTimeout(() => callback(...args), delay);
  };
}
