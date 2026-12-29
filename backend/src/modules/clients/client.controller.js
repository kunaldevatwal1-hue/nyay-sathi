import * as service from "./client.service.js";
import { validateCreateClient, validateUpdateClient, validateListQuery, parsePositiveId } from "./client.validator.js";

function error(next, statusCode, message) {
    next(Object.assign(new Error(message), { statusCode }));
}

export async function create(req, res, next) {
    const validation = validateCreateClient(req.body);
    if (!validation.valid) return error(next, 400, validation.errors.join(", "));
    try {
        const client = await service.createClient(req.lawyer.id, validation.data);
        res.status(201).location(`/api/clients/${client.id}`).json(client);
    } catch (caught) {
        next(caught);
    }
}

export async function list(req, res, next) {
    const validation = validateListQuery(req.query);
    if (!validation.valid) return error(next, 400, validation.errors.join(", "));
    try {
        res.status(200).json(await service.getAllClients(req.lawyer.id, validation.data));
    } catch (caught) {
        next(caught);
    }
}

export async function getOne(req, res, next) {
    const id = parsePositiveId(req.params.id);
    if (!id) return error(next, 400, "Client ID must be a positive integer");
    try {
        const client = await service.getClientById(req.lawyer.id, id);
        if (!client) return error(next, 404, "Client not found");
        res.status(200).json(client);
    } catch (caught) {
        next(caught);
    }
}

export async function update(req, res, next) {
    const id = parsePositiveId(req.params.id);
    if (!id) return error(next, 400, "Client ID must be a positive integer");
    const validation = validateUpdateClient(req.body);
    if (!validation.valid) return error(next, 400, validation.errors.join(", "));
    try {
        const client = await service.updateClient(req.lawyer.id, id, validation.data);
        if (!client) return error(next, 404, "Client not found");
        res.status(200).json(client);
    } catch (caught) {
        next(caught);
    }
}

export async function remove(req, res, next) {
    const id = parsePositiveId(req.params.id);
    if (!id) return error(next, 400, "Client ID must be a positive integer");
    try {
        const client = await service.deleteClient(req.lawyer.id, id);
        if (!client) return error(next, 404, "Client not found");
        res.status(204).end();
    } catch (caught) {
        next(caught);
    }
}
