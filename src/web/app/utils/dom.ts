/**
 * Set the style properties of an element
 */
function set(element: HTMLElement | null, properties: Record<string, string>): void {
  if (element) {
    Object.keys(properties).forEach((property: string) => {
      element.style.setProperty(property, properties[property]);
    });
  }
}

/**
 * Unset the style properties of an element
 */
function unset(element: HTMLElement | null, property: string): void {
  if (element) {
    element.style.removeProperty(property);
  }
}

/**
 * Prevent form submission on Enter key press
 */
function preventSubmit(e: React.KeyboardEvent<HTMLInputElement>): void {
  if (e.key === 'Enter') {
    e.preventDefault();
  }
}

export { set, unset, preventSubmit };
