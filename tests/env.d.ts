/** The one Node call the tests make, declared here so the package needs no `@types/node`. */
declare module "node:fs" {
  export function readFileSync(path: string, encoding: "utf8"): string;
}
