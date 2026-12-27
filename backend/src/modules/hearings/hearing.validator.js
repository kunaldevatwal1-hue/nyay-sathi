export function validateHearing(body, { partial = false } = {}) {
    const errors = [];
    if (!body || typeof body !== "object" || Array.isArray(body)) return { valid: false, errors: ["Body must be an object"] };
    if (!partial && !body.hearing_date) errors.push("hearing_date is required");
    if (body.hearing_date && !/^\d{4}-\d{2}-\d{2}$/.test(body.hearing_date)) errors.push("hearing_date must be YYYY-MM-DD");
    if (body.next_hearing_date && !/^\d{4}-\d{2}-\d{2}$/.test(body.next_hearing_date)) errors.push("next_hearing_date must be YYYY-MM-DD");
    if (body.status && !["scheduled", "completed", "cancelled"].includes(body.status)) errors.push("Invalid hearing status");
    const allowed = ["hearing_date","case_stage","purpose","proceedings","next_hearing_date","lawyer_notes","source","external_reference","status"];
    Object.keys(body).forEach(key => { if (!allowed.includes(key)) errors.push(`Unknown field: ${key}`); });
    return errors.length ? { valid: false, errors } : { valid: true, data: body };
}
