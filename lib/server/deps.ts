// Shared wiring for the API routes: real database, counters, email and the site address.

import { getSql } from "../db/client";
import { sendReportEmail } from "../email/resend";
import type { ServiceDeps } from "../leads/service";
import { siteUrl } from "../site";
import { getCounterStore, ipSalt } from "./stores";

export function serviceDeps(): ServiceDeps {
  return {
    sql: getSql(),
    store: getCounterStore(),
    ipSalt: ipSalt(),
    siteUrl: siteUrl(),
    today: new Date().toISOString().slice(0, 10),
    sendEmail: (email) => sendReportEmail(email),
  };
}
