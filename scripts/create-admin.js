#!/usr/bin/env node
const { PrismaClient } = require("@prisma/client");
const argon = require("argon2");

const usage = `Usage: node scripts/create-admin.js <email> <name> [--staff] [--password <pw>]

Creates (or promotes) an organiser account. SUPERUSER by default, STAFF with --staff.
The password is read from --password, the ADMIN_PASSWORD env var, or prompted for.
An existing account with the same email is promoted and its password is replaced.`;

const readHidden = (question) =>
  new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      let data = "";
      stdin.on("data", (c) => (data += c));
      stdin.on("end", () => resolve(data.trim()));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    stdin.on("data", function onData(ch) {
      if (ch === "\u0003") process.exit(130);
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (ch === "\u007f") value = value.slice(0, -1);
      else value += ch;
    });
  });

async function main() {
  const args = process.argv.slice(2);
  const flagValue = (flag) => {
    const i = args.indexOf(flag);
    return i === -1 ? undefined : args.splice(i, 2)[1];
  };
  const password0 = flagValue("--password");
  const staffIdx = args.indexOf("--staff");
  const role = staffIdx === -1 ? "SUPERUSER" : "STAFF";
  if (staffIdx !== -1) args.splice(staffIdx, 1);
  const [emailRaw, ...nameParts] = args;
  const name = nameParts.join(" ").trim();

  if (!emailRaw || !name || emailRaw.startsWith("-")) {
    console.error(usage);
    process.exit(1);
  }
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error("That does not look like an email address.");
    process.exit(1);
  }

  const password = password0 ?? process.env.ADMIN_PASSWORD ?? (await readHidden("Password: "));
  if (password.length < 8) {
    console.error("The password must be at least 8 characters.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const hash = await argon.hash(password);
    const user = await prisma.user.upsert({
      where: { email },
      create: { email, role, isCompleted: true, isOTPVerified: true },
      update: { role, isCompleted: true, isOTPVerified: true, needsManualVerification: false },
    });
    await prisma.profile.upsert({
      where: { email },
      create: { userId: user.id, email, name, password: hash },
      update: { name, password: hash },
    });
    console.log(`${role} account ready for ${email}. Sign in at the site and you will land on the admin dashboard.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
