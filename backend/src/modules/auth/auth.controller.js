import * as service from "./auth.service.js";

export async function register(req, res, next) {
    try {
        res.status(201).json(await service.register(req.body));
    } catch (error) {
        next(error);
    }
}

export async function login(req, res, next) {
    try {
        res.status(200).json(await service.login(req.body));
    } catch (error) {
        next(error);
    }
}

export async function profile(req, res, next) {
    try {
        res.status(200).json(await service.profile(req.lawyer.id));
    } catch (error) {
        next(error);
    }
}