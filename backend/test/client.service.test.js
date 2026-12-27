import * as service from "../src/modules/clients/client.service.js";
import pool from "../src/config/db.js";

try {
    const clients = await service.getAllClients(1);

    console.log(clients);

} catch (error) {
    console.error(error.message);

} finally {
    await pool.end();
}