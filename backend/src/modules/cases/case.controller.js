import * as repo from "./case.repository.js";
import { isValidDate } from "../../utils/date.js";

function fail(next, statusCode, message) {
    next(Object.assign(new Error(message), { statusCode }));
}

function parseId(value) {
    return /^\d+$/.test(value || "") ? Number(value) : null;
}

export async function create(req, res, next) {
    try {
        const cnr = req.body?.cnr_number;
        if (cnr && !/^[A-Za-z0-9]{16}$/.test(cnr)) return fail(next, 400, "CNR must be 16 alphanumeric characters");
        const dateFields = ["filing_date","registration_date","next_hearing_date","disposal_date"];
        if (dateFields.some(field => req.body?.[field] !== undefined && req.body[field] !== null && !isValidDate(req.body[field]))) return fail(next,400,"Invalid date");
        const created = await repo.createCase(req.lawyer.id, req.body || {});
        if (!created) return fail(next, 400, "Primary client does not belong to authenticated lawyer");
        res.status(201).location(`/api/cases/${created.id}`).json(created);
    } catch (error) {
        next(error);
    }
}

export async function list(req, res, next) {
    const limit = Number(req.query.limit || 20);
    const page = Number(req.query.page || 1);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(page) || page < 1) {
        return fail(next, 400, "Invalid pagination");
    }
    try {
        res.status(200).json(await repo.listCases(req.lawyer.id, {
            search: req.query.search || "",
            court: req.query.court || "",
            status: req.query.status || "",
            limit,
            offset: (page - 1) * limit
        }));
    } catch (error) {
        next(error);
    }
}

export async function getOne(req, res, next) {
    const id = parseId(req.params.id);
    if (!id) return fail(next, 400, "Invalid case ID");
    try {
        const found = await repo.getCase(req.lawyer.id, id);
        if (!found) return fail(next, 404, "Case not found");
        res.status(200).json(found);
    } catch (error) {
        next(error);
    }
}

export async function update(req, res, next) {
    const id = parseId(req.params.id);
    if (!id) return fail(next, 400, "Invalid case ID");
    if (req.body?.cnr_number && !/^[A-Za-z0-9]{16}$/.test(req.body.cnr_number)) {
        return fail(next, 400, "CNR must be 16 alphanumeric characters");
    }
    const dateFields = ["filing_date","registration_date","next_hearing_date","disposal_date"];
    if (dateFields.some(field => req.body?.[field] !== undefined && req.body[field] !== null && !isValidDate(req.body[field]))) return fail(next,400,"Invalid date");
    try {
        const updated = await repo.updateCase(req.lawyer.id, id, req.body || {});
        if (!updated) return fail(next, 404, "Case not found or client is not owned by lawyer");
        res.status(200).json(updated);
    } catch (error) {
        next(error);
    }
}

export async function remove(req, res, next) {
    const id = parseId(req.params.id);
    if (!id) return fail(next, 400, "Invalid case ID");
    try {
        const deleted = await repo.deleteCase(req.lawyer.id, id);
        if (!deleted) return fail(next, 404, "Case not found");
        res.status(204).end();
    } catch (error) {
        next(error);
    }
}

export async function addClient(req, res, next) {
    const caseId = parseId(req.params.id);
    const clientId = parseId(req.params.clientId);
    if (!caseId || !clientId) return fail(next, 400, "Invalid case or client ID");
    try {
        const row = await repo.addCaseClient(req.lawyer.id, caseId, clientId);
        if (!row) return fail(next, 404, "Case or client not found");
        res.status(201).json(row);
    } catch (error) {
        next(error);
    }
}

export async function listClients(req, res, next) {
    const caseId = parseId(req.params.id);
    if (!caseId) return fail(next, 400, "Invalid case ID");
    try {
        res.status(200).json(await repo.listCaseClients(req.lawyer.id, caseId));
    } catch (error) {
        next(error);
    }
}

export async function addParty(req, res, next) {
    const caseId = parseId(req.params.id);
    if (!caseId) return fail(next, 400, "Invalid case ID");
    if (!req.body?.party_name || !req.body?.party_type) return fail(next, 400, "party_name and party_type are required");
    try {
        const row = await repo.addCaseParty(req.lawyer.id, caseId, req.body);
        if (!row) return fail(next, 404, "Case or client not found");
        res.status(201).json(row);
    } catch (error) {
        next(error);
    }
}

export async function listParties(req, res, next) {
    const caseId = parseId(req.params.id);
    if (!caseId) return fail(next, 400, "Invalid case ID");
    try {
        res.status(200).json(await repo.listCaseParties(req.lawyer.id, caseId));
    } catch (error) {
        next(error);
    }
}
