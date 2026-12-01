import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'Teacher' | 'Student';
  avatarUrl?: string;
  bio?: string;
  createdAt?: string;
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('learnity_session');
  if (!sessionCookie?.value) return null;
  try {
    const parsed = JSON.parse(sessionCookie.value);
    if (!parsed?.id || !parsed?.email || !parsed?.role) return null;
    return parsed as SessionUser;
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, user: SessionUser) {
  response.cookies.set('learnity_session', JSON.stringify(user), {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}
