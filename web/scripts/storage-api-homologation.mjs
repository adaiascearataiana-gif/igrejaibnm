import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(url && anonKey && serviceKey, "Local Supabase endpoints/keys are required");

const bucket = "igreja-publico";
const privateBucket = "homolog-private-api";
const password = "Local-Storage-Test-2027!";
const suffix = randomUUID();
const principalEmail = "principal-storage@example.invalid";
const principalId = "00000000-0000-4000-8000-000000000123";

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const principal = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const users = [];
const objects = [];
let passed = 0;

function pass(label) {
  passed += 1;
  process.stdout.write("PASS " + label + "\n");
}

async function allowed(label, operation) {
  const { error } = await operation;
  assert.equal(error, null, label + ": expected success, got " + (error?.message ?? "unknown"));
  pass(label);
}

async function denied(label, operation) {
  const { error } = await operation;
  assert.ok(error, label + ": expected Storage API denial but operation succeeded");
  pass(label);
}

async function makeUser(tag) {
  const email = "storage-" + tag + "-" + suffix + "@example.invalid";
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nome: "Synthetic " + tag },
  });
  assert.equal(error, null, "create synthetic " + tag + ": " + (error?.message ?? "unknown"));
  users.push(data.user.id);
  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const login = await client.auth.signInWithPassword({ email, password });
  assert.equal(login.error, null, "sign in synthetic " + tag + ": " + (login.error?.message ?? "unknown"));
  return { id: data.user.id, client };
}

async function upload(client, path, contents, upsert = false) {
  objects.push(path);
  return client.storage.from(bucket).upload(
    path,
    new Blob([contents], { type: "text/plain" }),
    { contentType: "text/plain", upsert },
  );
}

try {
  const principalLogin = await principal.auth.signInWithPassword({
    email: principalEmail,
    password,
  });
  assert.equal(principalLogin.error, null, "principal sign in: " + (principalLogin.error?.message ?? "unknown"));
  assert.equal(principalLogin.data.user.id, principalId, "principal UUID must match migration fixture");

  const publisher = await makeUser("publisher");
  const member = await makeUser("member");

  const { error: grantError } = await principal.rpc("ibnm_salvar_acessos", {
    p_user_id: publisher.id,
    p_chaves: ["conteudo"],
  });
  assert.equal(grantError, null, "grant synthetic content role: " + (grantError?.message ?? "unknown"));
  pass("principal grants synthetic Conteúdo section through authenticated RPC");

  const memberOwn = "perfis/" + member.id + "/profile-" + suffix + ".txt";
  const memberOwnMoved = "perfis/" + member.id + "/profile-renamed-" + suffix + ".txt";
  const publisherGeneral = "geral/publisher-" + suffix + ".txt";
  const memberGeneral = "geral/member-" + suffix + ".txt";
  const anotherProfile = "perfis/" + publisher.id + "/foreign-" + suffix + ".txt";

  await allowed("member uploads to own profile prefix", upload(member.client, memberOwn, "member-profile"));
  await denied("member cannot upload to another user's profile prefix", upload(member.client, anotherProfile, "foreign"));
  await denied("member cannot upload to general publication prefix", upload(member.client, memberGeneral, "not-authorized"));

  const ownDownload = await member.client.storage.from(bucket).download(memberOwn);
  assert.equal(ownDownload.error, null, "download own public object: " + (ownDownload.error?.message ?? "unknown"));
  assert.equal(await ownDownload.data.text(), "member-profile", "downloaded object content must match");
  pass("member downloads own object through real Storage API");

  const { error: ownMoveError } = await member.client.storage.from(bucket).move(memberOwn, memberOwnMoved);
  assert.equal(ownMoveError, null, "rename inside own prefix: " + (ownMoveError?.message ?? "unknown"));
  pass("member renames object inside own profile prefix");
  objects.push(memberOwnMoved);

  await denied(
    "member cannot move own object into general publication prefix",
    member.client.storage.from(bucket).move(memberOwnMoved, "geral/moved-" + suffix + ".txt"),
  );

  await allowed("Conteúdo publisher uploads to general prefix", upload(publisher.client, publisherGeneral, "published-v1"));
  await allowed(
    "Conteúdo publisher replaces a general object (upsert)",
    upload(publisher.client, publisherGeneral, "published-v2", true),
  );

  const publicUrl = member.client.storage.from(bucket).getPublicUrl(publisherGeneral).data.publicUrl;
  const publicRead = await fetch(publicUrl);
  assert.equal(publicRead.status, 200, "published public object should be readable over HTTP");
  assert.equal(await publicRead.text(), "published-v2", "public object content must reflect replacement");
  pass("published object served by actual public Storage HTTP endpoint");

  const { error: bucketError } = await admin.storage.createBucket(privateBucket, { public: false });
  assert.ok(!bucketError || /already exists/i.test(bucketError.message), "create private test bucket: " + (bucketError?.message ?? "unknown"));
  const privatePath = "private-" + suffix + ".txt";
  const privateUpload = await admin.storage.from(privateBucket).upload(
    privatePath,
    new Blob(["signed-private-content"], { type: "text/plain" }),
    { contentType: "text/plain", upsert: true },
  );
  assert.equal(privateUpload.error, null, "service-role private upload: " + (privateUpload.error?.message ?? "unknown"));
  const signed = await admin.storage.from(privateBucket).createSignedUrl(privatePath, 60);
  assert.equal(signed.error, null, "create signed URL: " + (signed.error?.message ?? "unknown"));
  const signedResponse = await fetch(signed.data.signedUrl);
  assert.equal(signedResponse.status, 200, "signed URL should serve private object");
  assert.equal(await signedResponse.text(), "signed-private-content");
  pass("private object signed URL served by actual Storage HTTP endpoint");

  process.stdout.write("Storage API homologation: " + passed + " assertions passed.\n");
} finally {
  for (const path of [...new Set(objects)]) {
    await admin.storage.from(bucket).remove([path]).catch(() => {});
  }
  await admin.storage.from(privateBucket).remove(["private-" + suffix + ".txt"]).catch(() => {});
  await admin.storage.deleteBucket(privateBucket).catch(() => {});
  for (const userId of users) {
    await admin.auth.admin.deleteUser(userId).catch(() => {});
  }
}
