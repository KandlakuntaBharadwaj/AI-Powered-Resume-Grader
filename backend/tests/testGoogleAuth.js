const assertModule = require('assert');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Resume = require('../models/Resume');
const {
  registerUser,
  loginUser,
  googleAuth,
  getUserProfile,
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

let passCount = 0;
let failCount = 0;

const assert = (condition, label) => {
  if (condition) {
    console.log(`  PASS: ${label}`);
    passCount++;
  } else {
    console.error(`  FAIL: ${label}`);
    failCount++;
  }
};

// Mock Express res builder
const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

// In-memory store backing mocked Mongoose User & Resume methods
const usersStore = [];
let nextId = 1;

const wrapUserDoc = (obj) => {
  const doc = {
    ...obj,
    async save() {
      const idx = usersStore.findIndex((u) => u._id === doc._id);
      if (idx !== -1) {
        usersStore[idx] = { ...doc };
      }
      return doc;
    },
  };
  return doc;
};

// Save originals to restore cleanly
const origFindOne = User.findOne;
const origFindById = User.findById;
const origCreate = User.create;
const origResumeCount = Resume.countDocuments;
const origVerifyIdToken = OAuth2Client.prototype.verifyIdToken;

User.findOne = async (query) => {
  const found = usersStore.find((u) => {
    if (query.googleId && u.googleId !== query.googleId) return false;
    if (query.email && u.email !== query.email.toLowerCase()) return false;
    return true;
  });
  return found ? wrapUserDoc(found) : null;
};

User.findById = (id) => {
  const found = usersStore.find((u) => u._id === id);
  const result = found ? wrapUserDoc(found) : null;
  const queryObj = {
    select(fields) {
      if (!result) return Promise.resolve(null);
      if (fields === '-password') {
        const copy = { ...result };
        delete copy.password;
        return Promise.resolve(copy);
      }
      return Promise.resolve(result);
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return queryObj;
};

User.create = async (data) => {
  if (usersStore.some((u) => u.email === data.email.toLowerCase())) {
    const err = new Error('Duplicate email');
    err.code = 11000;
    throw err;
  }
  const newUser = {
    _id: `user_${nextId++}`,
    name: data.name,
    email: data.email.toLowerCase(),
    password: data.password,
    googleId: data.googleId,
    profilePicture: data.profilePicture || '',
    authProvider: data.authProvider || 'local',
    createdAt: new Date(),
  };
  usersStore.push(newUser);
  return wrapUserDoc(newUser);
};

Resume.countDocuments = async ({ user }) => {
  return user ? 3 : 0;
};

const runTests = async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_123';
  process.env.GOOGLE_CLIENT_ID = '1234567890-test.apps.googleusercontent.com';

  console.log('=== RUNNING GOOGLE AUTHENTICATION INTEGRATION TESTS ===\n');

  // 1. Missing Google Client ID check
  console.log('Test 1: Missing or Placeholder GOOGLE_CLIENT_ID');
  const prevCid = process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID = '';
  let res = createMockRes();
  await googleAuth({ body: { idToken: 'abc' } }, res);
  assert(res.statusCode === 503 && res.body.success === false, 'Rejects request with 503 when GOOGLE_CLIENT_ID is missing');
  process.env.GOOGLE_CLIENT_ID = prevCid;

  // 2. Missing ID Token
  console.log('\nTest 2: Missing ID Token');
  res = createMockRes();
  await googleAuth({ body: {} }, res);
  assert(res.statusCode === 400 && res.body.success === false, 'Rejects missing Google ID token with 400');

  // 3. Invalid / Expired / Audience-Mismatched ID Token
  console.log('\nTest 3: Invalid / Expired ID Token');
  OAuth2Client.prototype.verifyIdToken = async () => {
    throw new Error('Token used too late or wrong audience');
  };
  res = createMockRes();
  await googleAuth({ body: { idToken: 'bad_token' } }, res);
  assert(res.statusCode === 401 && res.body.success === false, 'Rejects invalid/expired token with 401 without exposing internal errors');

  // 4. Unverified Google Email
  console.log('\nTest 4: Unverified Google Email');
  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({
      sub: 'g_unverified_1',
      email: 'unverified@example.com',
      email_verified: false,
      name: 'Unverified User',
    }),
  });
  res = createMockRes();
  await googleAuth({ body: { idToken: 'unverified_tok' } }, res);
  assert(res.statusCode === 403 && res.body.success === false, 'Rejects unverified Google email with 403');
  assert(usersStore.length === 0, 'Does not create user for unverified email');

  // 5. Scenario A: New Google User Registration + JWT + Middleware Compatibility
  console.log('\nTest 5: Scenario A - New Google User Registration');
  OAuth2Client.prototype.verifyIdToken = async ({ idToken, audience }) => {
    assertModule.strictEqual(audience, process.env.GOOGLE_CLIENT_ID);
    assertModule.strictEqual(idToken, 'valid_google_tok_1');
    return {
      getPayload: () => ({
        sub: 'google_sub_101',
        email: 'NewUser@Gmail.com',
        email_verified: true,
        name: 'Alice Google',
        picture: 'https://lh3.googleusercontent.com/a/alice',
      }),
    };
  };
  res = createMockRes();
  await googleAuth({ body: { idToken: 'valid_google_tok_1' } }, res);
  assert(res.statusCode === 201 && res.body.success === true, 'Creates new Google user with 201 status');
  assert(res.body.isNewUser === true, 'Marks isNewUser true on initial Google signup');
  assert(res.body.user.email === 'newuser@gmail.com', 'Normalizes email to lowercase');
  assert(res.body.user.authProvider === 'google', 'Sets authProvider to google');
  assert(res.body.user.profilePicture === 'https://lh3.googleusercontent.com/a/alice', 'Stores profilePicture');
  const decoded1 = jwt.verify(res.body.token, process.env.JWT_SECRET);
  assert(decoded1.id === res.body.user.id, 'Issues valid JWT signed with JWT_SECRET matching Mongo user ID');

  // Verify protect middleware works for Google user
  const protectedReq = { headers: { authorization: `Bearer ${res.body.token}` } };
  const protectedRes = createMockRes();
  let nextCalled = false;
  await protect(protectedReq, protectedRes, () => { nextCalled = true; });
  assert(nextCalled === true && protectedReq.user && protectedReq.user._id === res.body.user.id, 'Google user JWT passes existing protect middleware');

  // Verify profile endpoint works for Google user
  const profRes = createMockRes();
  await getUserProfile({ user: { id: res.body.user.id } }, profRes);
  assert(profRes.statusCode === 200 && profRes.body.data.authProvider === 'google' && profRes.body.data.totalAnalyses === 3, 'getUserProfile returns Google user info & analysis count');

  // Verify Google-only user attempting password login gets friendly 401 (no crash)
  const badPassRes = createMockRes();
  await loginUser({ body: { email: 'newuser@gmail.com', password: 'somepassword' } }, badPassRes);
  assert(badPassRes.statusCode === 401 && badPassRes.body.message.includes('Google'), 'Handles password login attempt on Google-only account gracefully with 401');

  // 6. Scenario B: Existing Google User Signs In Again (No Duplicate)
  console.log('\nTest 6: Scenario B - Existing Google User Signs In Again');
  res = createMockRes();
  await googleAuth({ body: { idToken: 'valid_google_tok_1' } }, res);
  assert(res.statusCode === 200 && res.body.isNewUser === false, 'Authenticates existing Google user with 200 status');
  assert(usersStore.length === 1, 'Does not create duplicate user records');

  // 7. Scenario C: Existing Email/Password User Links Verified Google Account
  console.log('\nTest 7: Scenario C - Existing Email/Password User Links Verified Google Account');
  const regRes = createMockRes();
  await registerUser({
    body: {
      name: 'Bob Local',
      email: 'bob@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    },
  }, regRes);
  assert(regRes.statusCode === 201 && regRes.body.user.authProvider === 'local', 'Existing email/password registration succeeds');
  const originalPasswordHash = usersStore.find((u) => u.email === 'bob@example.com').password;

  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({
      sub: 'google_sub_bob_202',
      email: 'bob@example.com',
      email_verified: true,
      name: 'Bob On Google',
      picture: 'https://lh3.googleusercontent.com/a/bob',
    }),
  });
  const linkRes = createMockRes();
  await googleAuth({ body: { idToken: 'valid_bob_tok' } }, linkRes);
  assert(linkRes.statusCode === 200 && linkRes.body.success === true, 'Links Google account to existing local user');
  assert(usersStore.length === 2, 'Does not create duplicate account when linking existing email');
  assert(linkRes.body.user.authProvider === 'both', 'Updates authProvider to both when local account links Google');
  assert(linkRes.body.user.name === 'Bob Local', 'Preserves existing user name rather than overwriting');
  const updatedBob = usersStore.find((u) => u.email === 'bob@example.com');
  assert(updatedBob.password === originalPasswordHash, 'Preserves existing password hash untouched');
  assert(updatedBob.googleId === 'google_sub_bob_202', 'Stores verified googleId on linked account');

  // 8. Existing Email/Password User Still Logs In with Password After Linking Google
  console.log('\nTest 8: Password Login Still Works After Linking Google');
  const passLoginRes = createMockRes();
  await loginUser({ body: { email: 'bob@example.com', password: 'password123' } }, passLoginRes);
  assert(passLoginRes.statusCode === 200 && passLoginRes.body.user.id === linkRes.body.user.id, 'Existing email/password login still works seamlessly after Google link');

  // 9. Account Conflict Guard (Same Email, Different googleId)
  console.log('\nTest 9: Account Conflict Guard');
  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({
      sub: 'different_google_sub_999',
      email: 'bob@example.com',
      email_verified: true,
      name: 'Spoofed Bob',
    }),
  });
  const conflictRes = createMockRes();
  await googleAuth({ body: { idToken: 'conflict_tok' } }, conflictRes);
  assert(conflictRes.statusCode === 409 && conflictRes.body.success === false, 'Rejects mismatched googleId for already-linked email with 409');

  // Restore mocks
  User.findOne = origFindOne;
  User.findById = origFindById;
  User.create = origCreate;
  Resume.countDocuments = origResumeCount;
  OAuth2Client.prototype.verifyIdToken = origVerifyIdToken;

  console.log(`\n========================================`);
  console.log(`TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
  console.log(`========================================\n`);

  if (failCount > 0) process.exit(1);
};

runTests().catch((err) => {
  console.error('Test runner error:', err);
  process.exit(1);
});
