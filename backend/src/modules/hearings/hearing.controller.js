import * as repo from "./hearing.repository.js";
import { validateHearing } from "./hearing.validator.js";

function fail(next,status,message){next(Object.assign(new Error(message),{statusCode:status}));}
const id = value => /^\d+$/.test(value||"") ? Number(value) : null;

export async function create(req,res,next) {
    const caseId=id(req.params.caseId); const validation=validateHearing(req.body);
    if(!caseId)return fail(next,400,"Invalid case ID");
    if(!validation.valid)return fail(next,400,validation.errors.join(", "));
    try { const row=await repo.createHearing(req.lawyer.id,caseId,validation.data); if(!row)return fail(next,404,"Case not found"); res.status(201).json(row); } catch(e){next(e);}
}
export async function update(req,res,next) {
    const caseId=id(req.params.caseId), hearingId=id(req.params.hearingId); const validation=validateHearing(req.body,{partial:true});
    if(!caseId||!hearingId)return fail(next,400,"Invalid ID");
    if(!validation.valid)return fail(next,400,validation.errors.join(", "));
    try { const row=await repo.updateHearing(req.lawyer.id,caseId,hearingId,validation.data); if(!row)return fail(next,404,"Hearing or case not found"); res.status(200).json(row); } catch(e){next(e);}
}
export async function history(req,res,next) {
    const caseId=id(req.params.caseId); if(!caseId)return fail(next,400,"Invalid case ID");
    try { res.status(200).json(await repo.history(req.lawyer.id,caseId)); } catch(e){next(e);}
}
export async function upcoming(req,res,next) {
    try { res.status(200).json(await repo.upcoming(req.lawyer.id,req.query.from||null,req.query.to||null)); } catch(e){next(e);}
}
