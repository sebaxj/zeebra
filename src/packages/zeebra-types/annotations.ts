export function Optional() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function defineTypeMetadata(target: any, propertyKey: string) {
    const type = Reflect.getMetadata('design:type', target, propertyKey);
    Reflect.defineMetadata('property-type', type.name, target, propertyKey);
  };
}
