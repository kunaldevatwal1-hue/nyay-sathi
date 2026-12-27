import test from "node:test";
import assert from "node:assert/strict";
import { validateCreateClient, validateUpdateClient } from "../../src/modules/clients/client.validator.js";

test("create client validates and trims input", () => {
    const result = validateCreateClient({ name: "  Test  ", phone: "9876543210" });
    assert.equal(result.valid, true);
    assert.equal(result.data.name, "Test");
});

test("create client rejects invalid phone", () => {
    assert.equal(validateCreateClient({ name: "Test", phone: "123" }).valid, false);
});

test("update client rejects empty body", () => {
    assert.equal(validateUpdateClient({}).valid, false);
});
