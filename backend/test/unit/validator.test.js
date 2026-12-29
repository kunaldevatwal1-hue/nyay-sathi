import test from "node:test";
import assert from "node:assert/strict";
import { validateCreateClient, validateUpdateClient } from "../../src/modules/clients/client.validator.js";
import { validateHearing } from "../../src/modules/hearings/hearing.validator.js";
import { isValidDate, isValidAmount } from "../../src/utils/date.js";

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

test("client create and update accept exact notes", () => {
    assert.equal(validateCreateClient({ name: "Test", phone: "9876543210", notes: "Exact note" }).data.notes, "Exact note");
    assert.equal(validateUpdateClient({ notes: "Updated exact note" }).data.notes, "Updated exact note");
});

test("strict date and amount validation", () => {
    assert.equal(isValidDate("2026-02-30"), false);
    assert.equal(isValidDate("2026-02-28"), true);
    assert.equal(isValidAmount("abc"), false);
    assert.equal(isValidAmount("2500.50"), true);
    assert.equal(validateHearing({ hearing_date: "2026-02-30", status: "scheduled" }).valid, false);
});
