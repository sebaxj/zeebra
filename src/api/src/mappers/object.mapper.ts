export default class ObjectMapper {
  /**
   * Static method to delete null or undefined values in an object
   * @param {object} obj - the object to delete null or undefined values from
   * @returns {object} - the object with null or undefined values deleted
   */
  public static deleteNullUndefinedValues(obj: object): typeof obj {
    Object.keys(obj).forEach((key: string) => {
      // eslint-disable-next-line
      obj[key as keyof typeof obj] != null ? {} : delete obj[key as keyof typeof obj];
    });
    return obj;
  }

  /**
   * Static method to sanitize an DTO object
   * @param {T extends Record<string, any>} instance - instance of destination class
   * @param {object} data - the object to sanitize
   * @returns {T extends Record<string, any>} - the sanitized object
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public static sanitizeObject<T extends Record<string, any>>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    instance: Record<string, any>,
    data: Record<string, unknown>,
  ): T {
    const newInstance = instance;
    const classFields: string[] = Object.getOwnPropertyNames(instance).filter(
      (field: string) => !field.includes('Type'),
    );
    const optionalClassFields: string[] = classFields.filter((field: string) => {
      return typeof instance[field] === 'undefined';
    });

    // for each clas field, populate from data object
    classFields.forEach((field: string) => {
      if (instance[field] !== undefined && data[field] === undefined) {
        // field is not optional but isn't present in data
        throw new Error(`data is missing required key ${field}`);
      }
      if (
        (typeof instance[field] !== typeof data[field] && !optionalClassFields.includes(field)) ||
        (optionalClassFields.includes(field) &&
          (Reflect.getMetadata('property-type', instance, field) as string).toLowerCase() !==
            typeof data[field] &&
          typeof data[field] !== 'undefined')
      ) {
        // inconsistent types
        throw new Error(
          `type ${typeof data[field]} is inconsistent with required type ${
            typeof instance[field] === 'undefined'
              ? `${(
                  Reflect.getMetadata('property-type', instance, field) as string
                ).toLowerCase()} | undefined`
              : typeof instance[field]
          } on property ${field}`,
        );
      }
      newInstance[field] = data[field];
    });

    return this.deleteNullUndefinedValues(newInstance) as T;
  }
}
