import pool, { withTransaction } from "../../config/db.js";

export async function importCase(lawyerId,data){
 if (!data || !/^[A-Za-z0-9]{16}$/.test(data.cnr_number || "")) {
   throw new Error("Invalid provider response: cnr_number is required");
 }
 return withTransaction(async c=>{
  let found=await c.query("SELECT * FROM cases WHERE lawyer_id=$1 AND cnr_number=$2",[lawyerId,data.cnr_number]);
  let caseRow=found.rows[0];
  if(!caseRow){
   const r=await c.query(`INSERT INTO cases(lawyer_id,cnr_number,case_number,case_title,court_name,case_status,current_stage,source,last_synced_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,'ecourts',NOW()) RETURNING *`,
    [lawyerId,data.cnr_number,data.case_number||null,data.case_title||null,data.court_name||null,data.case_status||null,data.current_stage||null]);
   caseRow=r.rows[0];
  } else {
   await c.query(`UPDATE cases SET case_number=COALESCE($1,case_number),case_title=COALESCE($2,case_title),
    court_name=COALESCE($3,court_name),case_status=COALESCE($4,case_status),current_stage=COALESCE($5,current_stage),
    last_synced_at=NOW(),updated_at=NOW() WHERE id=$6`,[data.case_number||null,data.case_title||null,data.court_name||null,data.case_status||null,data.current_stage||null,caseRow.id]);
  }
  for(const p of data.parties||[]){
   await c.query(`INSERT INTO case_parties(case_id,party_name,party_type,advocate_name,address)
    SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS
     (SELECT 1 FROM case_parties WHERE case_id=$1 AND party_name=$2::varchar AND party_type=$3::varchar)`,
    [caseRow.id,p.party_name,p.party_type||"unknown",p.advocate_name||null,p.address||null]);
  }
  for(const h of data.hearings||[]){
   await c.query(`INSERT INTO hearings(case_id,hearing_date,case_stage,proceedings,lawyer_notes,source,external_reference,status)
    SELECT $1,$2,$3,$4,NULL,'ecourts',$5,'completed'
    WHERE NOT EXISTS(SELECT 1 FROM hearings WHERE case_id=$1 AND external_reference=$5::varchar)`,
    [caseRow.id,h.hearing_date,h.case_stage||null,h.proceedings||null,h.external_reference||null]);
  }
  for(const o of data.orders||[]){
   await c.query(`INSERT INTO orders(case_id,order_date,order_title,order_type,order_summary,document_url,source,external_reference)
    SELECT $1,$2,$3,$4,$5,$6,'ecourts',$7
    WHERE NOT EXISTS(SELECT 1 FROM orders WHERE case_id=$1 AND external_reference=$7::varchar)`,
    [caseRow.id,o.order_date||null,o.order_title||null,o.order_type||null,o.order_summary||null,o.document_url||null,o.external_reference||null]);
  }
  await c.query("INSERT INTO case_sync_logs(case_id,sync_status,completed_at) VALUES($1,'succeeded',NOW())",[caseRow.id]);
  return caseRow;
 });
}

export async function history(lawyerId,caseId){
 const r=await pool.query(`SELECT l.* FROM case_sync_logs l JOIN cases c ON c.id=l.case_id WHERE c.lawyer_id=$1 AND l.case_id=$2 ORDER BY l.started_at DESC`,[lawyerId,caseId]);return r.rows;
}

export async function getImportedCnr(lawyerId,caseId) {
 const r=await pool.query("SELECT cnr_number FROM cases WHERE id=$1 AND lawyer_id=$2",[caseId,lawyerId]);
 return r.rows[0]?.cnr_number||null;
}
