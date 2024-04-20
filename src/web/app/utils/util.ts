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

function deleteNullUndefinedValues<T extends Record<string, any>>(obj: T): T {
  Object.keys(obj).forEach((key: string) => {
    // eslint-disable-next-line
    obj[key as keyof typeof obj] != null ? {} : delete obj[key as keyof typeof obj];
  });
  return obj;
}

function getErrorMessage(err: unknown): string | null {
  if (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    typeof err.response === 'object' &&
    err.response !== null &&
    'errors' in err.response &&
    Array.isArray(err.response.errors) &&
    err.response.errors[0] !== null
  ) {
    const errObj: unknown = err.response.errors.pop();

    if (
      typeof errObj === 'object' &&
      errObj !== null &&
      'message' in errObj &&
      typeof errObj.message === 'string'
    ) {
      return errObj.message;
    }
  }

  return null;
}

export { debounce, deleteNullUndefinedValues, getErrorMessage };
