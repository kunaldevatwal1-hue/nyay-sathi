import { isValidDate } from "../../utils/date.js";

export function validateHearing(body, { partial = false } = {}) {
    const errors = [];
    if (!body || typeof body !== "object" || Array.isArray(body)) return { valid: false, errors: ["Body must be an object"] };
    if (!partial && !body.hearing_date) errors.push("hearing_date is required");
    if (body.hearing_date !== undefined && !isValidDate(body.hearing_date)) errors.push("hearing_date must be a valid YYYY-MM-DD");
    if (body.next_hearing_date !== undefined && body.next_hearing_date !== null && !isValidDate(body.next_hearing_date)) errors.push("next_hearing_date must be a valid YYYY-MM-DD");
    if (body.hearing_date && body.next_hearing_date && body.next_hearing_date <= body.hearing_date) errors.push("next_hearing_date must be after hearing_date");
    if (body.status && !["scheduled", "completed", "cancelled"].includes(body.status)) errors.push("Invalid hearing status");
    const allowed = ["hearing_date","case_stage","purpose","proceedings","next_hearing_date","lawyer_notes","source","external_reference","status"];
    Object.keys(body).forEach(key => { if (!allowed.includes(key)) errors.push(`Unknown field: ${key}`); });
    return errors.length ? { valid: false, errors } : { valid: true, data: body };
}
