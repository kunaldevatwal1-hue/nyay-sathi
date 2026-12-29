import * as repo from "./fee.repository.js";
import { isValidAmount, isValidDate } from "../../utils/date.js";
function fail(next,status,message){next(Object.assign(new Error(message),{statusCode:status}));}
const id=v=>/^\d+$/.test(v||"")?Number(v):null;
export async function setFee(req,res,next){const cid=id(req.params.caseId);if(!cid||!isValidAmount(req.body?.agreed_amount))return fail(next,400,"Invalid case or amount");try{const r=await repo.setFee(req.lawyer.id,cid,req.body.agreed_amount,req.body.description);if(!r)return fail(next,404,"Case not found");res.status(201).json(r);}catch(e){next(e);}}
export async function addPayment(req,res,next){const cid=id(req.params.caseId);if(!cid||!isValidAmount(req.body?.amount)||!isValidDate(req.body?.payment_date))return fail(next,400,"Invalid payment");try{const r=await repo.addPayment(req.lawyer.id,cid,req.body);if(!r)return fail(next,404,"Case or fee not found");res.status(201).json(r);}catch(e){next(e);}}
export async function summary(req,res,next){const cid=id(req.params.caseId);if(!cid)return fail(next,400,"Invalid case ID");try{const r=await repo.caseSummary(req.lawyer.id,cid);if(!r)return fail(next,404,"Case not found");res.status(200).json(r);}catch(e){next(e);}}
export async function payments(req,res,next){const cid=id(req.params.caseId);if(!cid)return fail(next,400,"Invalid case ID");try{res.status(200).json(await repo.payments(req.lawyer.id,cid));}catch(e){next(e);}}
export async function clientSummary(req,res,next){const clid=id(req.params.clientId);if(!clid)return fail(next,400,"Invalid client ID");try{const r=await repo.clientSummary(req.lawyer.id,clid);if(!r)return fail(next,404,"Client not found");res.status(200).json(r);}catch(e){next(e);}}
