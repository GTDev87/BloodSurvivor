// Builds the server for the machine it runs on: node server/linux.mjs makes build/server-linux, one x86-64 file that needs no library.
// On a Mac, with `brew install llvm lld`. What the linker lacks there (musl, and the ends that GCC adds to a program) comes from two packages of Debian, taken from its archive and checked.
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
import { ROOT, blood, env } from '../tools/blood.mjs';
const ARCHIVE = 'https://snapshot.debian.org/archive/debian/20261201T000000Z/pool/main/', PACKAGES = {
  'm/musl/musl-dev_1.2.5-3.1~deb13u1_amd64.deb': 'a3f7d47e452129bb65aae201d6c115abf4d5d3efb136b38b7c6b4fa03ec065e9',
  'g/gcc-14/libgcc-14-dev_14.2.0-19_amd64.deb': 'ca6f2d36d96b19b3eb71405b0b80134d8c89380b02204a2512e5c58ceb090628',
};
const root = path.join(ROOT, 'build/linux'), done = path.join(root, 'done');
if (!fs.existsSync(done)) {
  fs.rmSync(root, { recursive: true, force: true }); fs.mkdirSync(root, { recursive: true });
  for (const [name, sum] of Object.entries(PACKAGES)) {
    const answer = await fetch(ARCHIVE + name); if (!answer.ok) throw Error(`${name}: ${answer.status}`);
    const bytes = Buffer.from(await answer.arrayBuffer()); if (createHash('sha256').update(bytes).digest('hex') !== sum) throw Error(`${name} is not the file it should be`);
    const file = path.join(root, path.basename(name)); fs.writeFileSync(file, bytes);
    execFileSync('tar', ['xf', file, '-C', root, 'data.tar.xz']); execFileSync('tar', ['xf', path.join(root, 'data.tar.xz'), '-C', root]);
  }
  const lib = path.join(root, 'usr/lib');
  for (const f of ['crtbeginT.o', 'crtend.o', 'libgcc.a', 'libgcc_eh.a']) fs.copyFileSync(path.join(lib, 'gcc/x86_64-linux-gnu/14', f), path.join(lib, 'x86_64-linux-musl', f));
  fs.writeFileSync(done, '');
}
env.BLOOD_MUSL_SYSROOT = root;
blood(['build', 'server.main', '--target', 'x86_64-unknown-linux-musl', '-o', 'build/server-linux']);
