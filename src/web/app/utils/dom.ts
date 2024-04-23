function set(element: HTMLElement | null, properties: Record<string, string>): void {
  if (element) {
    Object.keys(properties).forEach((property: string) => {
      element.style.setProperty(property, properties[property]);
    });
  }
}

function unset(element: HTMLElement | null, property: string): void {
  if (element) {
    element.style.removeProperty(property);
  }
}

function preventSubmit(e: React.KeyboardEvent<HTMLInputElement>): void {
  if (e.key === 'Enter') {
    e.preventDefault();
  }
}

export { set, unset, preventSubmit };
