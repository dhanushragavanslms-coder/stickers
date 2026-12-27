export interface AdminAuthStatus {
  configured: boolean;
  envOverride: boolean;
  updatedAt: string | null;
}

export interface AdminLoginResponse {
  token: string;
  expiresAt: number;
  envOverride?: boolean;
  message?: string;
}

export async function getAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/admin/status');
  if (!res.ok) {
    throw new Error('Could not check admin login status.');
  }
  return (await res.json()) as AdminAuthStatus;
}

export async function setupInitialAdminPassword(password: string): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as AdminLoginResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not set initial admin password.');
  }
  return data;
}

export async function loginAdminWithPassword(password: string): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as AdminLoginResponse & { error?: string; needsSetup?: boolean };
  if (!res.ok) {
    throw new Error(data.error || 'Login failed.');
  }
  return data;
}

export async function verifyAdminSession(token: string): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = (await res.json()) as AdminLoginResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not update password.');
  }
  return data;
}

export async function uploadStickerFileToServer(
  token: string,
  file: Blob,
  contentType: 'image/webp' | 'image/png'
): Promise<{ url: string; storagePath: string; format: 'webp' | 'png'; fileSizeBytes: number }> {
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': contentType,
    },
    body: file,
  });
  const data = (await res.json()) as {
    url: string;
    storagePath: string;
    format: 'webp' | 'png';
    fileSizeBytes: number;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Image upload failed.');
  }
  return data;
}
