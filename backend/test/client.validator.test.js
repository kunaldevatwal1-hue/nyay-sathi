import test from "node:test";
import assert from "node:assert/strict";

import {
    validateListQuery
} from "../src/modules/clients/client.validator.js";

test("default pagination", () => {
    assert.deepEqual(validateListQuery({}), {
        valid: true,
        data: { search: "", page: 1, limit: 10, offset: 0 }
    });
});

test("valid search and pagination", () => {
    assert.deepEqual(validateListQuery({ search: "  Ramesh  ", page: "2", limit: "10" }), {
        valid: true,
        data: { search: "Ramesh", page: 2, limit: 10, offset: 10 }
    });
});

test("invalid page", () => assert.equal(validateListQuery({ page: "0" }).valid, false));

test("excessive limit", () => assert.equal(validateListQuery({ limit: "101" }).valid, false));

test("invalid search type", () => assert.equal(validateListQuery({ search: 123 }).valid, false));

test("invalid page type", () => assert.equal(validateListQuery({ page: "abc" }).valid, false));