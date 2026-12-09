import fs from "node:fs";
import path from "node:path";

const BODY_LIMIT = 16 * 1024;
const RANGES = {
  size: [0.3, 3],
  x: [-60, 60],
  y: [-1500, 1500],
  finalTilt: [-45, 45],
  entryTilt: [-45, 45],
};
const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function failure(code, status = 400) {
  return Object.assign(new Error(code), { status });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let oversized = false;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        oversized = true;
        chunks.length = 0;
        reject(failure("BODY_TOO_LARGE", 413));
      } else if (!oversized) chunks.push(chunk);
    });
    req.on("end", () => {
      if (oversized) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(failure("INVALID_JSON"));
      }
    });
    req.on("error", () => reject(failure("REQUEST_READ_FAILED")));
    req.on("aborted", () => reject(failure("REQUEST_ABORTED")));
  });
}

// Which targets may be saved, from which device profiles.
const TARGETS = {
  "category-statue": ["phone"],
};

/** Validate a `{ target: { profiles: { profile: values } } }` patch. */
function profilePatch(body) {
  if (!isObject(body)) throw failure("INVALID_JSON");
  const ids = Object.keys(body);
  if (ids.length !== 1 || !Object.hasOwn(TARGETS, ids[0]) || !isObject(body[ids[0]]))
    throw failure("INVALID_TARGET");
  const id = ids[0];
  const target = body[id];
  if (
    Object.keys(target).length !== 1 ||
    !Object.hasOwn(target, "profiles") ||
    !isObject(target.profiles)
  )
    throw failure("RELOAD_PROFILE_AWARE_CONTROLLER", 409);
  const profiles = Object.keys(target.profiles);
  if (profiles.length !== 1 || !TARGETS[id].includes(profiles[0]))
    throw failure("PROFILE_NOT_ALLOWED", 403);
  const profile = profiles[0];
  const values = target.profiles[profile];
  if (!isObject(values) || Object.keys(values).length === 0)
    throw failure("INVALID_PROFILE");
  for (const [field, value] of Object.entries(values)) {
    if (!Object.hasOwn(RANGES, field)) throw failure("UNKNOWN_FIELD");
    const [min, max] = RANGES[field];
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < min ||
      value > max
    )
      throw failure("VALUE_OUT_OF_RANGE");
  }
  return { id, profile, values };
}

function sendJson(res, body, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

/** Development-only, same-origin phone tuning through localhost or its tunnel. */
export function liveTunePlugin() {
  let filePath;
  const readTune = () => {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (!isObject(data)) throw new Error("Invalid saved tune file");
      return data;
    } catch (error) {
      if (error.code === "ENOENT") return {};
      throw failure("SAVED_VALUES_READ_FAILED", 500);
    }
  };
  const writeTune = (data) => {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const temporary = `${filePath}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(temporary, `${JSON.stringify(data, null, 2)}\n`);
      fs.renameSync(temporary, filePath);
    } catch {
      fs.rmSync(temporary, { force: true });
      throw failure("SAVED_VALUES_WRITE_FAILED", 500);
    }
  };
  return {
    name: "live-tune",
    apply: "serve",
    configResolved(config) {
      filePath = path.resolve(config.root, "tmp/live-tune.json");
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split("?")[0] !== "/__live-tune") return next();
        try {
          if (req.method === "GET") return sendJson(res, readTune());
          if (req.method !== "POST") {
            res.setHeader("Allow", "GET, POST");
            return sendJson(res, { error: "METHOD_NOT_ALLOWED" }, 405);
          }
          const { id, profile, values } = profilePatch(await readBody(req));
          const data = readTune();
          const current = data[id];
          // Merge only the submitted profile; other targets and profiles stay.
          data[id] = {
            ...current,
            profiles: {
              ...current?.profiles,
              [profile]: { ...current?.profiles?.[profile], ...values },
            },
          };
          writeTune(data);
          sendJson(res, data);
        } catch (error) {
          sendJson(
            res,
            { error: error.message || "SAVE_FAILED" },
            error.status || 500,
          );
        }
      });
    },
  };
}
