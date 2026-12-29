import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";

const testEnvPath = ".env.test";
if (!fs.existsSync(testEnvPath)) {
    throw new Error("Refusing integration tests: backend/.env.test is required");
}
const envFile = dotenv.parse(fs.readFileSync(testEnvPath));
for (const [key, value] of Object.entries(envFile)) {
    process.env[key] = value;
}
if (process.env.DB_NAME !== "nyay_sathi_test") {
    throw new Error("Refusing integration tests: DB_NAME must be nyay_sathi_test");
}
process.env.JWT_EXPIRES_IN = "1h";
process.env.BCRYPT_ROUNDS = "4";
process.env.ECOURTS_MOCK = "1";

const [{ default: app }, { default: pool, withTransaction }, ecourtsModule] = await Promise.all([
    import("../../src/app.js"),
    import("../../src/config/db.js"),
    import("../../src/modules/ecourts/ecourts.repository.js")
]);

if ((await pool.query("SELECT current_database()")).rows[0].current_database !== "nyay_sathi_test") {
    throw new Error("Refusing integration tests: connected database is not nyay_sathi_test");
}

let server;
let baseUrl;

async function request(path, { method = "GET", token, body, headers = {} } = {}) {
    const result = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            ...(body !== undefined ? { "content-type": "application/json" } : {}),
            ...(token ? { authorization: `Bearer ${token}` } : {}),
            ...headers
        },
        body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await result.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch {}
    return { status: result.status, body: json, text };
}

test("Nyay Sathi integration workflow", async t => {
    await t.test("start isolated test server", async () => {
        await pool.query("TRUNCATE TABLE case_sync_logs, payments, case_fees, orders, hearings, case_parties, case_clients, cases, clients, lawyers RESTART IDENTITY CASCADE");
        await new Promise(resolve => {
            server = app.listen(0, "127.0.0.1", resolve);
        });
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        assert.equal((await request("/api/db-test")).status, 401);
        const migration = await pool.query("SELECT filename FROM schema_migrations WHERE filename='001_initial.sql'");
        assert.equal(migration.rows[0].filename, "001_initial.sql");
    });

    await t.test("transaction helper commits, rolls back and releases", async () => {
        await pool.query("DROP TABLE IF EXISTS transaction_helper_commit");
        await pool.query("DROP TABLE IF EXISTS transaction_helper_rollback");
        const commitResult = await withTransaction(async client => {
            await client.query("CREATE TABLE transaction_helper_commit(value integer NOT NULL)");
            await client.query("INSERT INTO transaction_helper_commit(value) VALUES(7)");
            return 7;
        });
        assert.equal(commitResult, 7);
        assert.equal((await pool.query("SELECT value FROM transaction_helper_commit")).rows[0].value, 7);

        const earlyReturnResult = await withTransaction(async client => {
            await client.query("CREATE TABLE transaction_helper_rollback(value integer NOT NULL)");
            return null;
        });
        assert.equal(earlyReturnResult, null);
        assert.equal((await pool.query("SELECT to_regclass('transaction_helper_rollback')::text regclass")).rows[0].regclass, "transaction_helper_rollback");

        await assert.rejects(
            withTransaction(async client => {
                await client.query("INSERT INTO transaction_helper_rollback(value) VALUES(9)");
                throw new Error("exact rollback error");
            }),
            error => error.message === "exact rollback error"
        );
        assert.equal((await pool.query("SELECT count(*)::int count FROM transaction_helper_rollback")).rows[0].count, 0);
        await pool.query("DROP TABLE transaction_helper_commit");
        await pool.query("DROP TABLE transaction_helper_rollback");
    });

    let lawyerA, lawyerB, tokenA, tokenB, clientA, clientB, caseA, hearingA, hearingB, orderA;

    await t.test("registration, login and auth security", async () => {
        let response = await request("/api/auth/register", { method: "POST", body: { name: "Lawyer A", email: "lawyer-a@test.local", password: "StrongPass123", phone: "9876543210" } });
        assert.equal(response.status, 201);
        lawyerA = response.body;
        assert.ok(!("password_hash" in response.body));

        response = await request("/api/auth/register", { method: "POST", body: { name: "Lawyer B", email: "lawyer-b@test.local", password: "StrongPass123" } });
        assert.equal(response.status, 201);
        lawyerB = response.body;

        response = await request("/api/auth/login", { method: "POST", body: { email: "lawyer-a@test.local", password: "StrongPass123" } });
        assert.equal(response.status, 200);
        tokenA = response.body.token;
        response = await request("/api/auth/login", { method: "POST", body: { email: "lawyer-b@test.local", password: "StrongPass123" } });
        assert.equal(response.status, 200);
        tokenB = response.body.token;

        assert.equal((await request("/api/auth/me")).status, 401);
        assert.equal((await request("/api/auth/me", { token: "invalid" })).status, 401);
        const expired = jwt.sign({ sub: String(lawyerA.id) }, process.env.JWT_SECRET, { expiresIn: -1 });
        assert.equal((await request("/api/auth/me", { token: expired })).status, 401);
        assert.equal((await request("/api/auth/me", { token: tokenA })).status, 200);

        assert.equal((await request("/api/auth/register", { method: "POST", body: { name: "Duplicate", email: "lawyer-a@test.local", password: "StrongPass123" } })).status, 409);
        assert.equal((await request("/api/auth/login", { method: "POST", body: { email: "lawyer-a@test.local", password: "WrongPassword" } })).status, 401);
    });

    await t.test("client CRUD and cross-lawyer isolation", async () => {
        let response = await request("/api/clients", { method: "POST", token: tokenA, body: { name: "Asha Rao", phone: "9876500001", village: "Raipur", notes: "Initial note" } });
        assert.equal(response.status, 201);
        clientA = response.body;
        assert.equal(clientA.notes, "Initial note");
        response = await request(`/api/clients/${clientA.id}`, { method: "PATCH", token: tokenA, body: { notes: "Updated note" } });
        assert.equal(response.status, 200);
        assert.equal(response.body.notes, "Updated note");
        response = await request("/api/clients", { method: "POST", token: tokenB, body: { name: "B Client", phone: "9876500002" } });
        assert.equal(response.status, 201);
        clientB = response.body;

        assert.equal((await request(`/api/clients/${clientA.id}`, { token: tokenB })).status, 404);
        assert.equal((await request(`/api/clients/${clientA.id}`, { method: "PATCH", token: tokenB, body: { name: "Hacked" } })).status, 404);
        assert.equal((await request(`/api/clients/${clientA.id}`, { method: "DELETE", token: tokenB })).status, 404);
        assert.equal((await request("/api/clients?search=Asha&page=1&limit=10", { token: tokenA })).status, 200);
        assert.equal((await request("/api/clients?page=0", { token: tokenA })).status, 400);
    });

    await t.test("case CRUD, relationships and cross-lawyer isolation", async () => {
        let response = await request("/api/cases", { method: "POST", token: tokenA, body: { case_number: "CS-1", court_name: "District Court", cnr_number: "ABCDEFGH12345678" } });
        assert.equal(response.status, 201);
        caseA = response.body;
        assert.equal((await request(`/api/cases/${caseA.id}`, { token: tokenB })).status, 404);
        assert.equal((await request(`/api/cases/${caseA.id}`, { method: "PATCH", token: tokenB, body: { case_number: "Hacked" } })).status, 404);
        assert.equal((await request(`/api/cases/${caseA.id}`, { method: "DELETE", token: tokenB })).status, 404);

        assert.equal((await request(`/api/cases/${caseA.id}/clients/${clientB.id}`, { method: "POST", token: tokenA })).status, 404);
        assert.equal((await request(`/api/cases/${caseA.id}/clients/${clientA.id}`, { method: "POST", token: tokenA })).status, 201);
        assert.equal((await request(`/api/cases/${caseA.id}/clients`, { token: tokenA })).body.length, 1);

        response = await request(`/api/cases/${caseA.id}/parties`, { method: "POST", token: tokenA, body: { party_name: "Asha Rao", party_type: "petitioner", client_id: clientA.id } });
        assert.equal(response.status, 201);
        assert.equal((await request(`/api/cases/${caseA.id}/parties`, { token: tokenA })).body.length, 1);

        await assert.rejects(
            pool.query("INSERT INTO cases(lawyer_id,client_id,case_number) VALUES($1,$2,$3)", [lawyerA.id, clientB.id, "CROSS-PRIMARY"]),
            /primary client does not belong/
        );
        await assert.rejects(
            pool.query("INSERT INTO case_clients(case_id,client_id) VALUES($1,$2)", [caseA.id, clientB.id]),
            /case client does not belong/
        );
        await assert.rejects(
            pool.query("INSERT INTO case_parties(case_id,client_id,party_name,party_type) VALUES($1,$2,$3,$4)", [caseA.id, clientB.id, "Cross party", "respondent"]),
            /party client does not belong/
        );
    });

    await t.test("digital diary workflow", async () => {
        let response = await request(`/api/cases/${caseA.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-05-15", status: "scheduled", case_stage: "Arguments" } });
        assert.equal(response.status, 201);
        hearingA = response.body;
        assert.equal(hearingA.hearing_date, "2026-05-15");
        assert.equal((await request("/api/diary?date=2026-05-15", { token: tokenA })).status, 200);

        response = await request(`/api/cases/${caseA.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-05-15", status: "scheduled", case_stage: "Arguments" } });
        assert.equal(response.status >= 400, true);

        response = await request(`/api/cases/${caseA.id}/hearings/${hearingA.id}`, { method: "PATCH", token: tokenA, body: { status: "completed", proceedings: "Arguments heard", next_hearing_date: "2026-06-05", case_stage: "Evidence" } });
        assert.equal(response.status, 200);
        response = await request(`/api/cases/${caseA.id}/hearings/${hearingA.id}`, { method: "PATCH", token: tokenA, body: { next_hearing_date: "2026-06-05" } });
        assert.equal(response.status, 200);
        assert.equal((await pool.query("SELECT count(*)::int count FROM hearings WHERE case_id=$1 AND hearing_date=$2 AND status='scheduled'", [caseA.id, "2026-06-05"])).rows[0].count, 1);
        assert.equal((await request(`/api/cases/${caseA.id}/hearings/${hearingA.id}`, { method: "PATCH", token: tokenA, body: { next_hearing_date: "2026-05-15" } })).status, 400);
        const diary = await request("/api/diary?date=2026-06-05", { token: tokenA });
        assert.equal(diary.status, 200);
        assert.equal(diary.body.some(row => row.case_id === caseA.id), true);
        assert.equal(diary.body.filter(row => row.case_id === caseA.id).length, 1);
        assert.equal(diary.body.find(row => row.case_id === caseA.id).hearing_date, "2026-06-05");
        assert.equal((await request("/api/diary?date=2026-06-06", { token: tokenA })).body.length, 0);
        assert.equal((await request("/api/diary?date=2026-06-05", { token: tokenB })).body.length, 0);
        response = await request(`/api/cases/${caseA.id}/hearings/${hearingA.id}`, { method: "PATCH", token: tokenA, body: { next_hearing_date: "2026-06-10" } });
        assert.equal(response.status, 200);
        assert.equal((await pool.query("SELECT count(*)::int count FROM hearings WHERE case_id=$1 AND hearing_date=$2 AND status='scheduled'", [caseA.id, "2026-06-05"])).rows[0].count, 1);
        assert.equal((await pool.query("SELECT count(*)::int count FROM hearings WHERE case_id=$1 AND hearing_date=$2 AND status='scheduled'", [caseA.id, "2026-06-10"])).rows[0].count, 1);
        assert.equal((await request(`/api/cases/${caseA.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-07-01", status: "scheduled", next_hearing_date: "2026-07-15" } })).status, 201);
        assert.equal((await pool.query("SELECT count(*)::int count FROM hearings WHERE case_id=$1 AND hearing_date=$2 AND status='scheduled'", [caseA.id, "2026-07-15"])).rows[0].count, 1);
        assert.equal((await request(`/api/cases/${caseA.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-06-06", status: "cancelled" } })).status, 201);
        assert.equal((await request("/api/diary?date=2026-06-06", { token: tokenA })).body.length, 0);
        assert.equal((await request(`/api/cases/${caseA.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-02-30", status: "scheduled" } })).status, 400);
    });

    await t.test("orders, fees and payments", async () => {
        let response = await request(`/api/cases/${caseA.id}/orders`, { method: "POST", token: tokenA, body: { order_date: "2026-05-15", order_title: "Test order" } });
        assert.equal(response.status, 201);
        orderA = response.body;
        assert.equal((await request(`/api/cases/${caseA.id}/orders/${orderA.id}`, { token: tokenB })).status, 404);

        response = await request(`/api/cases/${caseA.id}/fees`, { method: "POST", token: tokenA, body: { agreed_amount: "10000", description: "Retainer" } });
        assert.equal(response.status, 201);
        response = await request(`/api/cases/${caseA.id}/fees`, { method: "POST", token: tokenA, body: { agreed_amount: "12000", description: "Updated retainer" } });
        assert.equal(response.status, 201);
        assert.equal(response.body.agreed_amount, "12000.00");
        assert.equal((await pool.query("SELECT count(*)::int count FROM case_fees WHERE case_id=$1", [caseA.id])).rows[0].count, 1);
        assert.equal((await request(`/api/cases/${caseA.id}/payments`, { method: "POST", token: tokenA, body: { amount: "-1", payment_date: "2026-05-16" } })).status, 400);
        assert.equal((await request(`/api/cases/${caseA.id}/payments`, { method: "POST", token: tokenA, body: { amount: "abc", payment_date: "2026-05-16" } })).status, 400);
        assert.equal((await request(`/api/cases/${caseA.id}/payments`, { method: "POST", token: tokenA, body: { amount: "2500", payment_date: "2026-05-16" } })).status, 201);
        const summary = await request(`/api/cases/${caseA.id}/fees/summary`, { token: tokenA });
        assert.equal(summary.status, 200);
        assert.equal(Number(summary.body.total_paid), 2500);
        assert.equal(Number(summary.body.outstanding), 9500);
        const primaryCase = await request("/api/cases", { method: "POST", token: tokenA, body: { case_number: "PRIMARY-LINK", client_id: clientA.id } });
        assert.equal(primaryCase.status, 201);
        assert.equal((await request(`/api/cases/${primaryCase.body.id}/fees`, { method: "POST", token: tokenA, body: { agreed_amount: "300" } })).status, 201);
        assert.equal((await request(`/api/cases/${primaryCase.body.id}/payments`, { method: "POST", token: tokenA, body: { amount: "100", payment_date: "2026-05-17" } })).status, 201);
        const clientSummary = await request(`/api/clients/${clientA.id}/fees/summary`, { token: tokenA });
        assert.equal(clientSummary.status, 200);
        assert.equal(clientSummary.body.total_fees, "12300.00");
        assert.equal(clientSummary.body.total_paid, "2600.00");
    });

    await t.test("eCourts mock preview, import and idempotency", async () => {
        const cnr = "ZZZZZZZZ12345678";
        delete process.env.ECOURTS_MOCK;
        assert.equal((await request(`/api/ecourts/preview/${cnr}`, { token: tokenA })).status, 403);
        process.env.ECOURTS_MOCK = "1";
        assert.equal((await request(`/api/ecourts/preview/${cnr}`, { token: tokenA })).status, 200);
        let response = await request("/api/ecourts/import", { method: "POST", token: tokenA, body: { cnr } });
        assert.equal(response.status, 200);
        response = await request("/api/ecourts/import", { method: "POST", token: tokenA, body: { cnr } });
        assert.equal(response.status, 200);
        const rows = await pool.query("SELECT count(*)::int count FROM cases WHERE lawyer_id=$1 AND cnr_number=$2", [lawyerA.id, cnr]);
        assert.equal(rows.rows[0].count, 1);
        const importedCase = await pool.query("SELECT id FROM cases WHERE lawyer_id=$1 AND cnr_number=$2", [lawyerA.id, cnr]);
        const duplicateCounts = await Promise.all([
            pool.query("SELECT count(*)::int count FROM hearings WHERE case_id=$1", [importedCase.rows[0].id]),
            pool.query("SELECT count(*)::int count FROM orders WHERE case_id=$1", [importedCase.rows[0].id])
        ]);
        assert.equal(duplicateCounts[0].rows[0].count, 1);
        assert.equal(duplicateCounts[1].rows[0].count, 1);

        process.env.ECOURTS_MOCK_TIMEOUT = "1";
        assert.equal((await request(`/api/ecourts/preview/${cnr}`, { token: tokenA })).status, 500);
        delete process.env.ECOURTS_MOCK_TIMEOUT;
        process.env.ECOURTS_MOCK_INVALID_RESPONSE = "1";
        assert.equal((await request("/api/ecourts/import", { method: "POST", token: tokenA, body: { cnr: "YYYYYYYY12345678" } })).status, 500);
        delete process.env.ECOURTS_MOCK_INVALID_RESPONSE;
    });

    await t.test("cross-lawyer hearing, order, payment, diary and sync authorization", async () => {
        assert.equal((await request(`/api/cases/${caseA.id}/hearings`, { token: tokenB })).body.length, 0);
        assert.equal((await request(`/api/cases/${caseA.id}/hearings/${hearingA.id}`, { method: "PATCH", token: tokenB, body: { proceedings: "unauthorized" } })).status, 404);

        assert.equal((await request(`/api/cases/${caseA.id}/orders`, { token: tokenB })).body.length, 0);
        assert.equal((await request(`/api/cases/${caseA.id}/orders/${orderA.id}`, { token: tokenB })).status, 404);
        assert.equal((await request(`/api/cases/${caseA.id}/orders/${orderA.id}`, { method: "PATCH", token: tokenB, body: { order_title: "unauthorized" } })).status, 404);
        assert.equal((await request(`/api/cases/${caseA.id}/orders/${orderA.id}`, { method: "DELETE", token: tokenB })).status, 404);

        assert.equal((await request(`/api/cases/${caseA.id}/payments`, { token: tokenB })).body.length, 0);
        assert.equal((await request(`/api/cases/${caseA.id}/payments`, { method: "POST", token: tokenB, body: { amount: "100", payment_date: "2026-05-16" } })).status, 404);
        assert.equal((await request(`/api/cases/${caseA.id}/fees/summary`, { token: tokenB })).status, 404);
        assert.equal((await request("/api/diary?date=2026-06-05", { token: tokenB })).body.length, 0);
        assert.equal((await request(`/api/ecourts/cases/${caseA.id}/sync-history`, { token: tokenB })).body.length, 0);
    });

    await t.test("synchronization preserves manual data", async () => {
        const cnr = "MANUALSYNC123456";
        let response = await request("/api/cases", { method: "POST", token: tokenA, body: { cnr_number: cnr, case_number: "MANUAL-1", court_name: "Manual Court" } });
        assert.equal(response.status, 201);
        const manualCase = response.body;
        assert.equal((await request(`/api/cases/${manualCase.id}/clients/${clientA.id}`, { method: "POST", token: tokenA })).status, 201);
        assert.equal((await request(`/api/cases/${manualCase.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-07-15", status: "scheduled", case_stage: "Manual stage", lawyer_notes: "Preserve this manual note" } })).status, 201);
        assert.equal((await request(`/api/cases/${manualCase.id}/fees`, { method: "POST", token: tokenA, body: { agreed_amount: "5000" } })).status, 201);
        assert.equal((await request(`/api/cases/${manualCase.id}/payments`, { method: "POST", token: tokenA, body: { amount: "1250", payment_date: "2026-07-01" } })).status, 201);

        response = await request("/api/ecourts/import", { method: "POST", token: tokenA, body: { cnr } });
        assert.equal(response.status, 200);
        assert.equal((await request(`/api/cases/${manualCase.id}/clients`, { token: tokenA })).body.length, 1);
        assert.equal((await request(`/api/cases/${manualCase.id}/fees/summary`, { token: tokenA })).body.total_fees >= 5000, true);
        assert.equal((await request(`/api/cases/${manualCase.id}/payments`, { token: tokenA })).body.length, 1);
        const history = await request(`/api/cases/${manualCase.id}/hearings`, { token: tokenA });
        assert.equal(history.body.some(row => row.lawyer_notes === "Preserve this manual note"), true);
    });

    await t.test("transaction rollback and concurrent duplicate protection", async () => {
        const rollbackCnr = "ROLLBACK12345678";
        await assert.rejects(
            ecourtsModule.importCase(lawyerA.id, {
                cnr_number: rollbackCnr,
                case_number: "ROLLBACK",
                parties: [{ party_name: null, party_type: "petitioner" }],
                hearings: [],
                orders: []
            }),
            /not-null|party_name/i
        );
        assert.equal((await pool.query("SELECT count(*)::int count FROM cases WHERE cnr_number=$1", [rollbackCnr])).rows[0].count, 0);

        const concurrentCnr = "CONCURRENT123456";
        const imports = await Promise.allSettled([
            request("/api/ecourts/import", { method: "POST", token: tokenA, body: { cnr: concurrentCnr } }),
            request("/api/ecourts/import", { method: "POST", token: tokenA, body: { cnr: concurrentCnr } })
        ]);
        assert.equal(imports.filter(result => result.status === "fulfilled" && result.value.status === 200).length >= 1, true);
        assert.equal((await pool.query("SELECT count(*)::int count FROM cases WHERE lawyer_id=$1 AND cnr_number=$2", [lawyerA.id, concurrentCnr])).rows[0].count, 1);

        const response = await request("/api/cases", { method: "POST", token: tokenA, body: { case_number: "CONCURRENT-H", court_name: "Test Court" } });
        assert.equal(response.status, 201);
        const hearingResults = await Promise.allSettled([
            request(`/api/cases/${response.body.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-08-15", status: "scheduled", case_stage: "Concurrent" } }),
            request(`/api/cases/${response.body.id}/hearings`, { method: "POST", token: tokenA, body: { hearing_date: "2026-08-15", status: "scheduled", case_stage: "Concurrent" } })
        ]);
        assert.equal(hearingResults.filter(result => result.status === "fulfilled" && result.value.status === 201).length >= 1, true);
        assert.equal((await pool.query("SELECT count(*)::int count FROM hearings WHERE case_id=$1 AND hearing_date=$2", [response.body.id, "2026-08-15"])).rows[0].count, 1);
    });

    await t.test("close test server", async () => {
        await new Promise(resolve => server.close(resolve));
        await pool.end();
    });
});
