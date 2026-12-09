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
                message: "Client dosent exist"
            });
        }

        res.status(200).json(result.rows);
    }
    catch(error){
        console.log(error.message);

        res.status(500).json({
            message: "Client not exist"
        });

    }
}

export async function postClients(req,res){
    try{
        const {name, phone, village, address} = req.body;

        if (typeof name != "string" || !name.trim()){
            return res.status(400).json({
                message: "Name is required"
            });
        }

        const result = await pool.query(
            `insert into clients
            (name, phone, village, address)
            values ($1,$2,$3,$4)
            returning *`,
            [name, phone, village, address]
            
        );

        res.status(201).json({
            message: "client created succefully",
            clients: result.rows[0]
        })
    }
    catch(error){
        console.log(error.message)

        res.status(500).json({
            message: "Failed to create client"
        });
    }
}
export async function updateClient(req,res){
    try{
        const {id} = req.params;
        console.log("it is here", id);
        const {name, phone, village, address} = req.body;
         console.log("it is here", name);


       

        const result = await pool.query(
                `UPDATE clients
                SET name = COALESCE($1, name),
                phone = COALESCE($2, phone),
                village = COALESCE($3, village),
                address = COALESCE($4, address)
                WHERE id = $5
                 RETURNING *`,
                [name, phone, village, address, id]

        );

        res.status(201).json({
            message: "client updated succefully",
            client: result.rows[0]
        })
    }
    catch(error){
        console.log(error.message)

        res.status(500).json({
            message: "Failed to create client"
        });
    }
}
// export {postClients,getClients}