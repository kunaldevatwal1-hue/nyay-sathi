import test from "node:test";
import assert from "node:assert/strict";
import { validateProviderResponse } from "../../src/modules/ecourts/ecourts.provider.js";

test("provider response accepts a 16-character CNR", () => {
    assert.equal(validateProviderResponse({ cnr_number: "ABCDEFGH12345678" }).cnr_number, "ABCDEFGH12345678");
});

test("provider response rejects missing CNR", () => {
    assert.throws(() => validateProviderResponse({}), /cnr_number/i);
});

test("provider response rejects invalid CNR", () => {
    assert.throws(() => validateProviderResponse({ cnr_number: "short" }), /CNR/i);
});
