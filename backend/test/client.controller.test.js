import test from "node:test";
import assert from "node:assert/strict";
import { pool } from "../src/config/db.js";
import {
    getClientsbyId,
    postClients,
    updateClient
} from "../src/modules/clients/client.controller.js";

function mockResponse() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

test("POST /api/clients creates a trimmed client", async () => {
    const originalQuery = pool.query;
    pool.query = async (sql, values) => {
        assert.match(sql, /insert into clients/i);
        assert.deepEqual(values, ["Asha Rao", "9876543210", "Pune", "123 Test Road"]);
        return { rows: [{ id: 1, name: values[0], phone: values[1], village: values[2], address: values[3] }] };
    };

    try {
        const res = mockResponse();
        await postClients({
            body: { name: "  Asha Rao ", phone: " 9876543210 ", village: "Pune", address: "123 Test Road" }
        }, res);

        assert.equal(res.statusCode, 201);
        assert.equal(res.body.clients.name, "Asha Rao");
    } finally {
        pool.query = originalQuery;
    }
});

test("POST /api/clients rejects blank name", async () => {
    const originalQuery = pool.query;
    let queried = false;
    pool.query = async () => {
        queried = true;
    };

    try {
        const res = mockResponse();
        await postClients({ body: { name: "   " } }, res);
        assert.equal(res.statusCode, 400);
        assert.equal(queried, false);
    } finally {
        pool.query = originalQuery;
    }
});

test("POST /api/clients rejects invalid phone", async () => {
    const res = mockResponse();
    await postClients({ body: { name: "Asha", phone: "123" } }, res);
    assert.equal(res.statusCode, 400);
});

test("POST /api/clients rejects array phone values", async () => {
    const res = mockResponse();
    await postClients({ body: { name: "Asha", phone: ["9876543210"] } }, res);
    assert.equal(res.statusCode, 400);
});

test("GET /api/clients/:id returns one client object", async () => {
    const originalQuery = pool.query;
    pool.query = async (sql, values) => {
        assert.match(sql, /where id = \$1/i);
        assert.deepEqual(values, ["7"]);
        return { rows: [{ id: 7, name: "Asha" }] };
    };

    try {
        const res = mockResponse();
        await getClientsbyId({ params: { id: "7" } }, res);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, { id: 7, name: "Asha" });
    } finally {
        pool.query = originalQuery;
    }
});

test("PATCH /api/clients/:id returns 404 for missing client", async () => {
    const originalQuery = pool.query;
    pool.query = async () => ({ rows: [] });

    try {
        const res = mockResponse();
        await updateClient({ params: { id: "999" }, body: { name: "Asha" } }, res);
        assert.equal(res.statusCode, 404);
    } finally {
        pool.query = originalQuery;
    }
});

test("PATCH /api/clients/:id returns 200 for an updated client", async () => {
    const originalQuery = pool.query;
    pool.query = async () => ({ rows: [{ id: 7, name: "Asha", phone: null }] });

    try {
        const res = mockResponse();
        await updateClient({ params: { id: "7" }, body: { name: "Asha" } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.client.name, "Asha");
    } finally {
        pool.query = originalQuery;
    }
});
