import { authResolvers } from './auth.resolver.js';
import { repositoryResolvers } from './repository.resolver.js';
import { explanationResolvers } from './explanation.resolver.js';
import { GraphQLScalarType, Kind } from 'graphql';

// Custom DateTime scalar
const DateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'DateTime scalar type (ISO 8601)',
  serialize(value: any) {
    return value instanceof Date ? value.toISOString() : value;
  },
  parseValue(value: any) {
    return new Date(value);
  },
  parseLiteral(ast: any) {
    if (ast.kind === Kind.STRING) {
      return new Date(ast.value);
    }
    return null;
  },
});

// Custom JSON scalar
const JSONScalar = new GraphQLScalarType({
  name: 'JSON',
  description: 'Arbitrary JSON value',
  serialize(value: any) {
    return value;
  },
  parseValue(value: any) {
    return value;
  },
  parseLiteral(ast: any) {
    switch (ast.kind) {
      case Kind.STRING:
        return ast.value;
      case Kind.INT:
        return parseInt(ast.value, 10);
      case Kind.FLOAT:
        return parseFloat(ast.value);
      case Kind.BOOLEAN:
        return ast.value;
      case Kind.OBJECT:
        return ast.fields.reduce((acc: any, field: any) => {
          acc[field.name.value] = JSONScalar.parseLiteral!(field.value, {});
          return acc;
        }, {});
      case Kind.LIST:
        return ast.values.map((v: any) => JSONScalar.parseLiteral!(v, {}));
      case Kind.NULL:
        return null;
      default:
        return null;
    }
  },
});

// Merge all resolvers
function mergeResolvers(...resolvers: any[]) {
  const merged: any = {};

  for (const resolver of resolvers) {
    for (const [typeName, typeResolvers] of Object.entries(resolver) as any) {
      if (!merged[typeName]) {
        merged[typeName] = {};
      }
      Object.assign(merged[typeName], typeResolvers);
    }
  }

  return merged;
}

export const resolvers = mergeResolvers(
  {
    DateTime: DateTimeScalar,
    JSON: JSONScalar,
  },
  authResolvers,
  repositoryResolvers,
  explanationResolvers
);
