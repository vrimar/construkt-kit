#!/usr/bin/env node
// @construkt-kit/api api-gen bin — fetches OpenAPI spec, runs kubb codegen, cleans up

import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";

import { register } from "tsx/esm/api";

// --- Parse CLI args --------------------------------------------------------

const args = process.argv.slice(2);

function getArg(flag) {
  const idx = args.indexOf(flag);
  if (idx === -1) return null;

  const value = args[idx + 1];
  if (!value || value.startsWith("--")) {
    console.error(`Error: ${flag} requires a value.`);
    process.exit(1);
  }

  return value;
}

const configFile = getArg("--config") ?? "api.config.ts";
const urlArg = getArg("--url");
const inputArg = getArg("--input");

// --- Load the TypeScript config file via tsx --------------------------------

const configPath = path.resolve(process.cwd(), configFile);
const unregister = register();
const configModule = await import(pathToFileURL(configPath).href);
await unregister();

// Without "type": "module", tsx compiles the config to CJS and its exports arrive as `default`.
const { default: kubbConfig, specUrl: configSpecUrl } = configModule.default?.__esModule
  ? configModule.default
  : configModule;

const resolvedConfig = typeof kubbConfig === "function" ? await kubbConfig() : kubbConfig;

const configInput =
  typeof resolvedConfig.input === "string" ? resolvedConfig.input : resolvedConfig.input?.path;
const inputPath = path.resolve(process.cwd(), inputArg ?? configInput ?? "./src/api/openapi.json");

let specUrl;
if (!inputArg) {
  const specBaseUrl = urlArg ?? process.env.API_URL ?? configSpecUrl;
  if (!specBaseUrl) {
    console.error(
      "Error: API base URL is required.\n" +
        "  Set the API_URL environment variable, pass --url <url>, pass --input <file>,\n" +
        "  or export `specUrl` from your api.config.ts.",
    );
    process.exit(1);
  }

  const specBase = new URL(specBaseUrl);
  if (!specBase.pathname.endsWith("/")) specBase.pathname += "/";
  specUrl = new URL("openapi/v1.json", specBase).toString();
}

// --- Run kubb code generation -----------------------------------------------

const { createKubb, defineConfig } = await import("kubb");

let result;
try {
  if (specUrl) {
    console.log(`Fetching OpenAPI spec from ${specUrl}`);
    await fetchSpec(specUrl, inputPath);
  }

  const config = defineConfig({ ...resolvedConfig, input: inputPath });
  const kubb = createKubb(config);
  try {
    result = await kubb.generate();
  } finally {
    kubb.dispose();
  }
  if (result.success) {
    resolveRuntimeExports(config);
    writeOperations(inputPath, config);
  }
} finally {
  if (!inputArg) fs.rmSync(inputPath, { force: true });
}

for (const diagnostic of result.diagnostics) {
  if (diagnostic.severity !== "error" && diagnostic.severity !== "warning") continue;
  console.error(`${diagnostic.severity} ${diagnostic.code}: ${diagnostic.message}`);
  if (diagnostic.help) console.error(`  ${diagnostic.help}`);
}

if (!result.success) process.exit(1);

console.log("API generation complete.");

// ---------------------------------------------------------------------------

function outputDirOf(config) {
  return path.resolve(process.cwd(), config.root ?? ".", config.output.path);
}

// Kubb writes the client's `export * from './sse.ts'` as a literal footer, which its parser never rewrites.
function resolveRuntimeExports(config) {
  const parser = config.parsers?.find((each) => each.extNames?.includes(".ts"));
  if (!parser) return;
  const extension = parser.options?.extension?.[".ts"] || "";
  const clientPath = path.join(outputDirOf(config), ".kubb", "client.ts");
  if (!fs.existsSync(clientPath)) return;
  const source = fs.readFileSync(clientPath, "utf8");
  const resolved = source.replace(
    /(\bfrom\s+(["']))(\.{1,2}\/[^"'\n]+)\.ts\2/g,
    (_, from, quote, specifier) => `${from}${specifier}${extension}${quote}`,
  );
  if (resolved !== source) fs.writeFileSync(clientPath, resolved);
}

function writeOperations(specPath, config) {
  const readMethods = new Set(["get", "head", "options"]);
  const httpMethods = new Set([
    "get",
    "put",
    "post",
    "delete",
    "options",
    "head",
    "patch",
    "trace",
  ]);
  const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
  const operations = Object.entries(spec.paths ?? {}).flatMap(([route, item]) =>
    Object.entries(item)
      .filter(([method]) => httpMethods.has(method))
      .map(([method, operation]) => ({
        method: method.toUpperCase(),
        path: route,
        ...(operation.operationId ? { operationId: operation.operationId } : {}),
        read: readMethods.has(method) || operation["x-read-only"] === true,
        writeOnly: writeOnlyMembers(spec, operation.requestBody),
      })),
  );
  const lines = operations.map((operation) => `  ${JSON.stringify(operation)},`);
  fs.writeFileSync(
    path.join(outputDirOf(config), "operations.ts"),
    `export const operations = [\n${lines.join("\n")}\n] as const;\n`,
  );
}

function writeOnlyMembers(spec, requestBody) {
  const target = (ref) =>
    typeof ref === "string" && ref.startsWith("#/")
      ? ref
          .slice(2)
          .split("/")
          .reduce((node, key) => node?.[key.replaceAll("~1", "/").replaceAll("~0", "~")], spec)
      : undefined;
  const isWriteOnly = (schema, seen = new Set()) => {
    if (!schema || seen.has(schema)) return false;
    seen.add(schema);
    return (
      schema.writeOnly === true ||
      isWriteOnly(target(schema.$ref), seen) ||
      (schema.allOf ?? []).some((part) => isWriteOnly(part, seen))
    );
  };
  const names = new Set();
  const collect = (schema, seen = new Set()) => {
    if (!schema || seen.has(schema)) return;
    seen.add(schema);
    for (const [name, property] of Object.entries(schema.properties ?? {})) {
      if (isWriteOnly(property)) names.add(name);
    }
    for (const part of [
      target(schema.$ref),
      ...[schema.allOf, schema.oneOf, schema.anyOf].flat(),
    ]) {
      collect(part, seen);
    }
  };

  let body = requestBody;
  const bodies = new Set();
  while (body?.$ref && !bodies.has(body)) {
    bodies.add(body);
    body = target(body.$ref);
  }
  for (const media of Object.values(body?.content ?? {})) collect(media.schema);
  return [...names];
}

async function fetchSpec(url, outputPath) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (res.status !== 200) {
    throw new Error(`Failed to fetch OpenAPI spec: HTTP ${res.status}`);
  }

  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(outputPath));
}
