import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';

export interface AdminRecord {
  id: number;
  uid: string | null;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminUser?: AdminRecord;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const email = (req.user?.email ?? '').trim().toLowerCase();
  const uid = req.user?.uid ?? '';
  if (!email || !uid) {
    res.status(403).json({ error: 'Admin access requires a verified email account.' });
    return;
  }

  try {
    const existingRows = await db
      .select()
      .from(adminUsers)
      .where(sql`lower(${adminUsers.email}) = ${email}`)
      .limit(1);

    let admin = existingRows[0];

    if (!admin) {
      // Check if an explicit ADMIN_EMAIL env var matches
      const envAdmin = (process.env['ADMIN_EMAIL'] ?? '').trim().toLowerCase();
      if (envAdmin && envAdmin === email) {
        const inserted = await db
          .insert(adminUsers)
          .values({
            uid,
            email,
            name: req.user?.name ?? 'Agency Owner',
            role: 'super_admin',
            isActive: true,
          })
          .onConflictDoUpdate({
            target: adminUsers.email,
            set: { uid, isActive: true, updatedAt: new Date() },
          })
          .returning();
        admin = inserted[0];
      }
    }

    if (!admin || !admin.isActive) {
      res.status(403).json({
        error: `Access denied for ${email}. Please sign in with an authorized agency admin account.`,
      });
      return;
    }

    // Bind Firebase UID on first verified sign-in
    if (admin.uid !== uid) {
      const updated = await db
        .update(adminUsers)
        .set({
          uid,
          name: admin.name || req.user?.name || 'Agency Admin',
          updatedAt: new Date(),
        })
        .where(eq(adminUsers.id, admin.id))
        .returning();
      admin = updated[0] ?? admin;
    }

    req.adminUser = {
      id: admin.id,
      uid: admin.uid,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      isActive: admin.isActive,
    };
    next();
  } catch (error) {
    console.error('Admin verification failed:', error);
    res.status(500).json({ error: 'Unable to verify admin authorization.' });
  }
};

export const requireSuperAdminOrAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  const role = req.adminUser?.role;
  if (role === 'super_admin' || role === 'admin') {
    next();
    return;
  }
  res.status(403).json({ error: 'This action requires admin privileges.' });
};
