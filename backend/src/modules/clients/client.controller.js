import { pool } from "../../config/db.js";

export async function getClients(req, res) {
    try {
        const result = await pool.query(
            "SELECT * FROM clients"
        );

        res.status(200).json(result.rows);

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: "Failed to retrieve clients"
        });
    }
}

export async function getClientsbyId(req,res){
    try{
        const {id} = req.params;

        const result = await pool.query(
           `SELECT * FROM clients WHERE id = $1`,[id]
        );

        if(result.rows.length === 0){
            return res.status(404).json({
                message: "Client does not exist"
            });
        }

        res.status(200).json(result.rows[0]);
    }
    catch(error){
        console.log(error.message);

        res.status(500).json({
            message: "Failed to retrieve client"
        });

    }
}
export async function postClients(req,res){
    try{
        const {name, phone, village, address} = req.body || {};

        if (typeof name != "string" || !name.trim()){
            return res.status(400).json({
                message: "Name is required"
            });
        }

        if (phone !== undefined && phone !== null && phone !== "") {
            if (typeof phone !== "string" && typeof phone !== "number") {
                return res.status(400).json({
                    message: "Phone must be a string or number"
                });
            }
            const phoneString = String(phone).trim();
            if (!/^\d{10}$/.test(phoneString)) {
                return res.status(400).json({
                    message: "Phone must be exactly 10 digits"
                });
            }
        }

        for (const [field, value] of Object.entries({ phone, village, address })) {
            if (value !== undefined && value !== null && typeof value !== "string" && field !== "phone") {
                return res.status(400).json({
                    message: `${field.charAt(0).toUpperCase()}${field.slice(1)} must be a string`
                });
            }
        }

        const result = await pool.query(
            `insert into clients
            (name, phone, village, address)
            values ($1,$2,$3,$4)
            returning *`,
            [name.trim(), phone === undefined || phone === null || String(phone).trim() === "" ? null : String(phone).trim(), village ?? null, address ?? null]
            
        );

        return res.status(201).json({
            message: "Client created successfully",
            clients: result.rows[0]
        });
    }
    catch(error){
        console.log(error.message)

        return res.status(500).json({
            message: "Failed to create client"
        });
    }
}
export async function updateClient(req,res){
    try{
        const {id} = req.params;
        const {name, phone, village, address} = req.body || {};

        if (name !== undefined && (typeof name !== "string" || !name.trim())) {
            return res.status(400).json({ message: "Name cannot be blank" });
        }
        if (phone !== undefined && phone !== null && phone !== "") {
            if (typeof phone !== "string" && typeof phone !== "number") {
                return res.status(400).json({ message: "Phone must be a string or number" });
            }
            if (!/^\d{10}$/.test(String(phone).trim())) {
                return res.status(400).json({ message: "Phone must be exactly 10 digits" });
            }
        }
        for (const field of ["village", "address"]) {
            if (req.body[field] !== undefined && req.body[field] !== null && typeof req.body[field] !== "string") {
                return res.status(400).json({
                    message: `${field.charAt(0).toUpperCase()}${field.slice(1)} must be a string`
                });
            }
        }

        const result = await pool.query(
                `UPDATE clients
                SET name = COALESCE($1, name),
                phone = COALESCE($2, phone),
                village = COALESCE($3, village),
                address = COALESCE($4, address)
                WHERE id = $5
                 RETURNING *`,
                [name === undefined ? null : name.trim(), phone === undefined || phone === null || String(phone).trim() === "" ? null : String(phone).trim(), village, address, id]

        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Client does not exist" });
        }

        return res.status(200).json({
            message: "Client updated successfully",
            client: result.rows[0]
        });
    }
    catch(error){
        console.log(error.message)

        return res.status(500).json({
            message: "Failed to update client"
        });
    }
}
// export {postClients,getClients}