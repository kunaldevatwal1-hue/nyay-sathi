import pool from "../src/config/db.js";

import {
    createClient,
    getClientById,
    getAllClients,
    deleteClient
} from "../src/modules/clients/client.repository.js";

async function test() {
    try {
        const data = {
            name: "Rahul Sharma",
            phone: "9876543210",
            village: "Sundarpur",
            district: "Shajapur",
            address: "Main Road"
        };

        const client = await createClient(1, data);

        console.log("Created client:", client);

         const found = await getClientById(1, client.id);

        console.log("Found client:", found);

        const clients = await getAllClients(1);

        console.log("All clients:", clients);

        const unauthorized = await getClientById(2, client.id);

        console.log("Unauthorized access:", unauthorized);

        const deleted = await deleteClient(1, client.id);



        console.log("Deleted client:", deleted);

        const check = await getClientById(1, client.id);

        console.log("After deletion:", check);

    } catch (error) {
        console.error(error.message);
    } finally {
        await pool.end();
    }
}

test();