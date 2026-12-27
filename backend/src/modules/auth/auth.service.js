import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as repo from "./auth.repository.js";

function validateRegistration(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw Object.assign(new Error("Request body must be an object"), { statusCode: 400 });
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (!name || !email || !password) throw Object.assign(new Error("Name, email and password are required"), { statusCode: 400 });
    if (password.length < 8) throw Object.assign(new Error("Password must be at least 8 characters"), { statusCode: 400 });
    return { name, email, password, phone };
}

export async function register(body) {
    const data = validateRegistration(body);
    if (await repo.findLawyerByEmail(data.email)) {
        throw Object.assign(new Error("Email already registered"), { statusCode: 409 });
    }
    const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
    const passwordHash = await bcrypt.hash(data.password, rounds);
    return repo.createLawyer({ ...data, passwordHash });
}

export async function login(body) {
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password) throw Object.assign(new Error("Email and password are required"), { statusCode: 400 });
    const lawyer = await repo.findLawyerByEmail(email);
    if (!lawyer || !(await bcrypt.compare(password, lawyer.password_hash))) {
        throw Object.assign(new Error("Invalid credentials"), { statusCode: 401 });
    }
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
    const token = jwt.sign({ sub: String(lawyer.id) }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "1h"
    });
    return {
        token,
        lawyer: { id: lawyer.id, name: lawyer.name, email: lawyer.email, phone: lawyer.phone }
    };
}

export function profile(id) {
    return repo.findLawyerById(id);
}