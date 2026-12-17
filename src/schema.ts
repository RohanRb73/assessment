import { loadFilesSync } from "@graphql-tools/load-files";
import { mergeResolvers } from "@graphql-tools/merge";
import { makeExecutableSchema } from "@graphql-tools/schema";
import path from "path";

const schemaDir = path.join(__dirname, "schema");

export const genSchema = async () => {
  const modulesTypedefs = loadFilesSync("**/*.graphql", {
    globOptions: { cwd: schemaDir },
  });


  const resolverFiles = loadFilesSync("**/resolvers.?s", {
    globOptions: { cwd: schemaDir },
  });

  const modulesResolvers = mergeResolvers(resolverFiles);

  const schema = makeExecutableSchema({
    typeDefs: [modulesTypedefs],
    resolvers: [modulesResolvers],
  });
  return schema;
};
