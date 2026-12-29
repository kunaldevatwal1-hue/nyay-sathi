import * as provider from "./ecourts.provider.js";
import * as repo from "./ecourts.repository.js";
import { parsePositiveId } from "../clients/client.validator.js";

function fail(next,status,message) {
    next(Object.assign(new Error(message), { statusCode: status }));
}

function validCnr(value) {
    return /^[A-Za-z0-9]{16}$/.test(value || "");
}

function mockEnabled(next) {
    if (process.env.ECOURTS_MOCK !== "1") {
        fail(next,403,"eCourts mock is disabled");
        return false;
    }
    return true;
}

export async function preview(req,res,next) {
    if (!mockEnabled(next)) return;
    if (!validCnr(req.params.cnr)) return fail(next,400,"CNR must be 16 alphanumeric characters");
    try {
        res.status(200).json(await provider.fetchCaseByCnr(req.params.cnr));
    } catch (error) {
        next(error);
    }
}

export async function importCase(req,res,next) {
    if (!mockEnabled(next)) return;
    if (!validCnr(req.body?.cnr)) return fail(next,400,"CNR must be 16 alphanumeric characters");
    try {
        const data=await provider.fetchCaseByCnr(req.body.cnr);
        const row=await repo.importCase(req.lawyer.id,data);
        res.status(200).json({ mock: provider.isMockConfigured(), case: row });
    } catch (error) {
        next(error);
    }
}

export async function sync(req,res,next) {
    if (!mockEnabled(next)) return;
    const caseId=parsePositiveId(req.params.id);
    if (!caseId) return fail(next,400,"Invalid case ID");
    try {
        const cnr=await repo.getImportedCnr(req.lawyer.id,caseId);
        if (!cnr) return fail(next,404,"Imported case not found");
        const data=await provider.fetchCaseByCnr(cnr);
        const row=await repo.importCase(req.lawyer.id,data);
        res.status(200).json({ mock: provider.isMockConfigured(), case: row });
    } catch (error) {
        next(error);
    }
}

export async function syncHistory(req,res,next) {
    const caseId=parsePositiveId(req.params.id);
    if (!caseId) return fail(next,400,"Invalid case ID");
    try {
        res.status(200).json(await repo.history(req.lawyer.id,caseId));
    } catch (error) {
        next(error);
    }
}
