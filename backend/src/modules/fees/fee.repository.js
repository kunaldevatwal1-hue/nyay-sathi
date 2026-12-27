import pool from "../../config/db.js";
async function caseOwned(lawyerId,caseId,client){const r=await client.query("SELECT id FROM cases WHERE id=$1 AND lawyer_id=$2",[caseId,lawyerId]);return r.rows[0];}
export async function setFee(lawyerId,caseId,amount,description){
 const c=await pool.connect();try{await c.query("BEGIN");if(!await caseOwned(lawyerId,caseId,c))return null;const r=await c.query(`INSERT INTO case_fees(case_id,agreed_amount,description) VALUES($1,$2,$3) RETURNING *`,[caseId,amount,description||null]);await c.query("COMMIT");return r.rows[0];}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
export async function addPayment(lawyerId,caseId,data){
 const c=await pool.connect();try{await c.query("BEGIN");if(!await caseOwned(lawyerId,caseId,c))return null;if(data.fee_id){const f=await c.query("SELECT id FROM case_fees WHERE id=$1 AND case_id=$2",[data.fee_id,caseId]);if(!f.rows[0])return null;}const r=await c.query(`INSERT INTO payments(case_id,fee_id,amount,payment_date,payment_method) VALUES($1,$2,$3,$4,$5) RETURNING *`,[caseId,data.fee_id||null,data.amount,data.payment_date,data.payment_method||null]);await c.query("COMMIT");return r.rows[0];}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
}
export async function caseSummary(lawyerId,caseId){
 const r=await pool.query(`SELECT c.id case_id,
 COALESCE((SELECT SUM(f.agreed_amount) FROM case_fees f WHERE f.case_id=c.id),0) total_fees,
 COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.case_id=c.id),0) total_paid
 FROM cases c WHERE c.lawyer_id=$1 AND c.id=$2`,[lawyerId,caseId]);if(!r.rows[0])return null;const x=r.rows[0];return {...x,outstanding:Number(x.total_fees)-Number(x.total_paid)};
}
export async function payments(lawyerId,caseId){
 const r=await pool.query(`SELECT p.* FROM payments p JOIN cases c ON c.id=p.case_id WHERE c.lawyer_id=$1 AND p.case_id=$2 ORDER BY p.payment_date DESC,p.id DESC`,[lawyerId,caseId]);return r.rows;
}
export async function clientSummary(lawyerId,clientId){
 const r=await pool.query(`SELECT cl.id client_id,
 COALESCE((SELECT SUM(f.agreed_amount) FROM case_fees f JOIN cases c ON c.id=f.case_id WHERE c.client_id=cl.id),0) total_fees,
 COALESCE((SELECT SUM(p.amount) FROM payments p JOIN cases c ON c.id=p.case_id WHERE c.client_id=cl.id),0) total_paid
 FROM clients cl WHERE cl.lawyer_id=$1 AND cl.id=$2`,[lawyerId,clientId]);return r.rows[0]||null;
}
