import "dotenv/config";
import { Client } from "pg";

/** Remove os registros criados pelos testes E2E (clientes com nome iniciado por "E2E "). */
export default async function teardown() {
  const url = (process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL)?.split("?")[0];
  if (!url) return;
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{ id: string }>(`SELECT a.id FROM "Appointment" a JOIN "Customer" c ON c.id = a."customerId" WHERE c.name LIKE 'E2E %'`);
    const ids = rows.map((r) => r.id);
    if (ids.length) {
      await client.query(`DELETE FROM "Notification" WHERE "dedupeKey" = ANY($1::text[]) OR href = ANY($2::text[])`, [ids.map((id) => `booking:${id}`), ids.map((id) => `/admin/agenda/${id}`)]);
      await client.query(`DELETE FROM "FinancialTransaction" WHERE "appointmentId" = ANY($1::text[])`, [ids]);
      await client.query(`DELETE FROM "Payment" WHERE "appointmentId" = ANY($1::text[])`, [ids]);
      await client.query(`UPDATE "InventoryMovement" SET "appointmentId" = NULL WHERE "appointmentId" = ANY($1::text[])`, [ids]);
      await client.query(`DELETE FROM "Appointment" WHERE id = ANY($1::text[])`, [ids]);
    }
    await client.query(`DELETE FROM "Customer" WHERE name LIKE 'E2E %'`);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    await client.end();
  }
}
