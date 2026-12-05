import { type Mailer } from "@/emails/mailer";
import { type Logger } from "winston";

import { type UserDTO } from "@/dto";

import { type DataAccessScope } from "@/db/scope";
import { type DB } from "@/db/types";

import { type Session } from "@/lib/auth/types";
import { type AuditFn, LogLevels } from "@/lib/logging/logger";
import { type IMatchingService } from "@/lib/services/matching";
import { type IReaderAllocator } from "@/lib/services/reader-allocation/types";

export type CreateContextOpts = {
  /** The authenticated user. Recorded as the authorizer in audit logs. */
  real: UserDTO;
  /** The user being acted as: the mask when masquerading or `real`. */
  user: UserDTO;
  db: DB;
  sc: DataAccessScope;
  mailer: Mailer;
  logger: Logger;
  matching: IMatchingService;
  readerAllocator: IReaderAllocator;
  source?: string;
};

/**
 * Builds a tRPC context from explicit dependencies.
 *
 * IT has no Next.js dependencies, so tests and scripts can call it directly
 */
export function createContext({
  real,
  user,
  db,
  sc,
  mailer,
  logger,
  matching,
  readerAllocator,
  source = "unknown",
}: CreateContextOpts) {
  logger.log(LogLevels.TRIVIAL, "tRPC Request", { source });

  const session: Session = { user };

  const audit: AuditFn = function audit(message, ...meta) {
    const data = meta.reduce((acc, val) => ({ ...acc, ...val }), {
      authorizer: real,
      mask: user,
    });

    logger.log(LogLevels.AUDIT, message, data);
  };

  return {
    session,
    user: session.user,
    db,
    mailer,
    logger,
    matching,
    readerAllocator,
    audit,
    sc,
  };
}
