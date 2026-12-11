import { AuditLog } from '../models/AuditLog.js';
import { sessionOpts } from '../config/db.js';

export async function recordAudit({ actor, action, entityType, entityId = '', details = {}, session = null }) {
  try {
    await AuditLog.create(
      [
        {
          actorId: actor?._id || null,
          actorRole: actor?.role || 'system',
          actorName: actor?.name || 'System',
          action,
          entityType,
          entityId: String(entityId || ''),
          details,
        },
      ],
      sessionOpts(session)
    );
  } catch (err) {
    console.error('Audit log write warning:', err.message);
  }
}
