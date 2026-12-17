
import express from "express";

const app = express();

app.use(express.json());

const clients = new Map();
let nextId = 1;

const MAX_LIMIT = 100;

const allowedFields = [
    "name",
    "phone",
    "village",
    "district",
    "address"
];

// ================================
// HELPER FUNCTIONS
// ================================

// Validate request body
function isValidBody(body) {
    return (
        body !== null &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
}

// Normalize optional strings
function cleanOptionalString(value) {
    if (typeof value !== "string") return null;

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : null;
}

// Validate phone number
function validateAndCleanPhone(phone) {
    if (typeof phone !== "string") {
        return {
            valid: false,
            error: "Phone number must be a string"
        };
    }

    const trimmed = phone.trim();

    if (!/^\d{10}$/.test(trimmed)) {
        return {
            valid: false,
            error: "Phone must be exactly 10 digits"
        };
    }

    return {
        valid: true,
        value: trimmed
    };
}

// Validate positive integers
function parsePositiveId(rawId) {
    if (
        typeof rawId !== "string" ||
        !/^\d+$/.test(rawId)
    ) {
        return null;
    }

    const num = Number(rawId);

    return Number.isSafeInteger(num) && num > 0
        ? num
        : null;
}

// Validate allowed fields and optional field types
function parseCreateUser(body) {
    const errors = [];

    if (!isValidBody(body)) {
        return {
            errors: ["Request body must be an object"]
        };
    }

    const keys = Object.keys(body).sort();

    for (const key of keys) {
        if (!allowedFields.includes(key)) {
            errors.push("Unknown field: " + key);
        }
    }

    const optionalFields = [
        "village",
        "district",
        "address"
    ];

    for (const field of optionalFields) {
        if (
            body[field] !== undefined &&
            body[field] !== null &&
            typeof body[field] !== "string"
        ) {
            errors.push(field + " must be a string or null");
        }
    }

    return { errors };
}

// ================================
// 1. CREATE CLIENT
// ================================

app.post("/api/clients", (req, res) => {

    const { errors } = parseCreateUser(req.body);

    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    const {
        name,
        phone,
        village,
        district,
        address
    } = req.body;

    if (
        typeof name !== "string" ||
        name.trim().length === 0
    ) {
        return res.status(400).json({
            error: "Name is required and cannot be blank"
        });
    }

    const phoneCheck = validateAndCleanPhone(phone);

    if (!phoneCheck.valid) {
        return res.status(400).json({
            error: phoneCheck.error
        });
    }

    const id = nextId++;

    const client = {
        id,
        name: name.trim(),
        phone: phoneCheck.value,
        village: cleanOptionalString(village),
        district: cleanOptionalString(district),
        address: cleanOptionalString(address),
        createdAt: new Date().toISOString()
    };

    clients.set(id, client);

    return res
        .status(201)
        .location(`/api/clients/${id}`)
        .json(client);
});

// ================================
// 2. GET ALL CLIENTS
// Search and pagination
// ================================

app.get("/api/clients", (req, res) => {

    const { search, page, limit } = req.query;

    let results = Array.from(clients.values());

    // Search validation
    if (
        search !== undefined &&
        typeof search !== "string"
    ) {
        return res.status(400).json({
            error: "Search must be a string"
        });
    }

    // Search
    if (
        typeof search === "string" &&
        search.trim().length > 0
    ) {
        const query = search.trim().toLowerCase();

        results = results.filter((client) => {

            const fields = [
                client.name,
                client.phone,
                client.village,
                client.district
            ];

            return fields.some(
                (val) =>
                    typeof val === "string" &&
                    val.toLowerCase().includes(query)
            );
        });
    }

    // Pagination
    if (page !== undefined || limit !== undefined) {

        const parsedPage =
            page !== undefined
                ? parsePositiveId(page)
                : 1;

        const parsedLimit =
            limit !== undefined
                ? parsePositiveId(limit)
                : 10;

        if (
            !parsedPage ||
            !parsedLimit ||
            parsedLimit > MAX_LIMIT
        ) {
            return res.status(400).json({
                error:
                    "Page must be positive and limit must be between 1 and 100"
            });
        }

        const startIndex =
            (parsedPage - 1) * parsedLimit;

        const endIndex =
            startIndex + parsedLimit;

        if (!Number.isSafeInteger(endIndex)) {
            return res.status(400).json({
                error: "Pagination offset is too large"
            });
        }

        results = results.slice(startIndex, endIndex);
    }

    return res.status(200).json(results);
});

// ================================
// 3. GET CLIENT BY ID
// ================================

app.get("/api/clients/:id", (req, res) => {

    const id = parsePositiveId(req.params.id);

    if (!id) {
        return res.status(400).json({
            error: "Client ID must be a positive integer"
        });
    }

    const client = clients.get(id);

    if (!client) {
        return res.status(404).json({
            error: "Client not found"
        });
    }

    return res.status(200).json(client);
});

// ================================
// 4. UPDATE CLIENT
// ================================

app.patch("/api/clients/:id", (req, res) => {

    const id = parsePositiveId(req.params.id);

    if (!id) {
        return res.status(400).json({
            error: "Client ID must be a positive integer"
        });
    }

    const { errors } = parseCreateUser(req.body);

    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    if (Object.keys(req.body).length === 0) {
        return res.status(400).json({
            error: "Provide at least one field to update"
        });
    }

    const existing = clients.get(id);

    if (!existing) {
        return res.status(404).json({
            error: "Client not found"
        });
    }

    const {
        name,
        phone,
        village,
        district,
        address
    } = req.body;

    const updates = {};

    if (name !== undefined) {

        if (
            typeof name !== "string" ||
            name.trim().length === 0
        ) {
            return res.status(400).json({
                error: "Name cannot be blank"
            });
        }

        updates.name = name.trim();
    }

    if (phone !== undefined) {

        const phoneCheck = validateAndCleanPhone(phone);

        if (!phoneCheck.valid) {
            return res.status(400).json({
                error: phoneCheck.error
            });
        }

        updates.phone = phoneCheck.value;
    }

    if (village !== undefined) {
        updates.village = cleanOptionalString(village);
    }

    if (district !== undefined) {
        updates.district = cleanOptionalString(district);
    }

    if (address !== undefined) {
        updates.address = cleanOptionalString(address);
    }

    const updatedClient = {
        ...existing,
        ...updates,
        id: existing.id,
        createdAt: existing.createdAt
    };

    clients.set(id, updatedClient);

    return res.status(200).json(updatedClient);
});

// ================================
// 5. DELETE CLIENT
// ================================

app.delete("/api/clients/:id", (req, res) => {

    const id = parsePositiveId(req.params.id);

    if (!id) {
        return res.status(400).json({
            error: "Client ID must be a positive integer"
        });
    }

    if (!clients.has(id)) {
        return res.status(404).json({
            error: "Client not found"
        });
    }

    clients.delete(id);

    return res.status(204).end();
});

// ================================
// UNKNOWN ROUTES
// ================================

app.use((req, res) => {
    return res.status(404).json({
        error: "Route not found"
    });
});

export default app;
