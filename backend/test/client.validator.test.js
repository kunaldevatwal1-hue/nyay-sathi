import assert from "node:assert/strict";

import {
    validateListQuery
} from "../src/modules/clients/client.validator.js";

// Test 1: Default pagination
assert.deepEqual(
    validateListQuery({}),
    {
        valid: true,
        data: {
            search: "",
            page: 1,
            limit: 10,
            offset: 0
        }
    }
);

// Test 2: Valid search and pagination
assert.deepEqual(
    validateListQuery({
        search: "  Ramesh  ",
        page: "2",
        limit: "10"
    }),
    {
        valid: true,
        data: {
            search: "Ramesh",
            page: 2,
            limit: 10,
            offset: 10
        }
    }
);

// Test 3: Invalid page
assert.equal(
    validateListQuery({ page: "0" }).valid,
    false
);

// Test 4: Excessive limit
assert.equal(
    validateListQuery({ limit: "101" }).valid,
    false
);

// Test 5: Invalid search type
assert.equal(
    validateListQuery({ search: 123 }).valid,
    false
);

// Test 6: Invalid page type
assert.equal(
    validateListQuery({ page: "abc" }).valid,
    false
);

console.log("All list query validation tests passed");