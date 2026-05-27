import bcrypt from 'bcryptjs';

const users = new Map();

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function findUserByEmail(email) {
  return users.get(normalizeEmail(email)) || null;
}

export async function createUser({ email, password, name }) {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    throw new Error('Email is required');
  }
  if (users.has(normalized)) {
    throw new Error('An account with this email already exists');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const record = {
    email: normalized,
    name: name?.trim() || normalized.split('@')[0],
    passwordHash,
    authMethod: 'local',
    createdAt: new Date().toISOString()
  };

  users.set(normalized, record);
  return toSessionUser(record);
}

export async function verifyUser(email, password) {
  const record = findUserByEmail(email);
  if (!record) {
    throw new Error('Invalid email or password');
  }

  const valid = await bcrypt.compare(password, record.passwordHash);
  if (!valid) {
    throw new Error('Invalid email or password');
  }

  return toSessionUser(record);
}

export function toSessionUser(record) {
  return {
    email: record.email,
    name: record.name,
    authMethod: record.authMethod
  };
}
