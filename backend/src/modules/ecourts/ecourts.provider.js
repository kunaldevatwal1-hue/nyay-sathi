// Clearly labelled mock adapter. No live eCourts endpoint or credentials are configured.
export function isMockConfigured() {
    return process.env.ECOURTS_MOCK === "1";
}

export async function fetchCaseByCnr(cnr, { signal } = {}) {
    if (process.env.ECOURTS_MOCK !== "1") {
        throw new Error("eCourts mock is disabled");
    }
    if (process.env.ECOURTS_PROVIDER_URL) {
        throw new Error("Live eCourts provider adapter is not configured; endpoint contract required");
    }
    if (process.env.ECOURTS_MOCK_TIMEOUT === "1") {
        throw new Error("Mock provider timeout");
    }
    await new Promise(resolve => setTimeout(resolve, 10));
    if (process.env.ECOURTS_MOCK_INVALID_RESPONSE === "1") {
        return { mock: true };
    }
    const response = {
        mock: true,
        cnr_number: cnr,
        case_number: `MOCK-${cnr.slice(-6)}`,
        case_title: "Mock Party v Mock Respondent",
        court_name: "Mock Court",
        case_status: "Pending",
        current_stage: "Mock hearing",
        parties: [{ party_name: "Mock Petitioner", party_type: "petitioner" }],
        hearings: [{ hearing_date: "2026-01-15", case_stage: "Mock stage", status: "completed", external_reference: `mock-${cnr}-h1` }],
        orders: [{ order_date: "2026-01-15", order_title: "Mock order", external_reference: `mock-${cnr}-o1` }]
    };
    validateProviderResponse(response);
    return response;
}

export function validateProviderResponse(response) {
    if (!response || typeof response !== "object" || !response.cnr_number) {
        throw new Error("Invalid provider response: cnr_number is required");
    }
    if (!/^[A-Za-z0-9]{16}$/.test(response.cnr_number)) {
        throw new Error("Invalid provider response: invalid CNR");
    }
    return response;
}
