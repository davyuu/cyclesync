const { createRequire } = require('node:module');

const requireFunctions = createRequire(require.resolve('../../functions/package.json'));
const { initializeApp } = requireFunctions('firebase-admin/app');
const { getAuth } = requireFunctions('firebase-admin/auth');

async function main() {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('Refusing to create a test user without the Firebase Auth Emulator.');
  }

  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    throw new Error('Usage: create-emulator-user.cjs <email> <password>');
  }

  const projectId =
    process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT || 'cyclesync-e2e';
  const app = initializeApp({ projectId }, `cyclesync-e2e-${Date.now()}`);
  const user = await getAuth(app).createUser({ email, password, emailVerified: true });
  process.stdout.write(
    JSON.stringify({ uid: user.uid, email: user.email, emailVerified: user.emailVerified }),
  );
  await app.delete();
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
