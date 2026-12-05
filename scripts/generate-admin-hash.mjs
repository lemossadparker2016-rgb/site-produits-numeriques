import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

export const MIN_ADMIN_PASSWORD_LENGTH = 16;

export function hashAdminPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < MIN_ADMIN_PASSWORD_LENGTH
  ) {
    throw new Error(
      `Le mot de passe administrateur doit contenir au moins ${MIN_ADMIN_PASSWORD_LENGTH} caractères.`,
    );
  }
  const N = 16384;
  const r = 8;
  const p = 1;
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64, {
    N,
    r,
    p,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${N}$${r}$${p}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

function readHiddenPasswordFromTty() {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write("Mot de passe administrateur (min. 16 caractères) : ");

    if (!stdin.isTTY) {
      let data = "";
      stdin.setEncoding("utf8");
      stdin.on("data", (chunk) => {
        data += chunk;
      });
      stdin.on("end", () => {
        resolve(data.replace(/\r?\n$/, ""));
      });
      return;
    }

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    const onData = (ch) => {
      if (ch === "\n" || ch === "\r" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(value);
        return;
      }
      if (ch === "\u0003") {
        stdin.setRawMode(false);
        stdout.write("\n");
        process.exit(1);
      }
      if (ch === "\u0008" || ch === "\u007f") {
        if (value.length > 0) {
          value = value.slice(0, -1);
        }
        return;
      }
      value += ch;
    };
    stdin.on("data", onData);
  });
}

async function runCli() {
  let password;
  if (process.stdin.isTTY) {
    password = await readHiddenPasswordFromTty();
  } else {
    const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
    const lines = [];
    for await (const line of rl) {
      lines.push(line);
      break;
    }
    password = lines[0] ?? "";
  }

  try {
    const hash = hashAdminPassword(password);
    console.log(`ADMIN_PASSWORD_HASH=${hash}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

const isMain =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  void runCli();
}
