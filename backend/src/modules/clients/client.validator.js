function isValidBody(body) {
    return (
        body !== null &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
}

function cleanOptionalString(value) {
    if (typeof value !== "string") return null;

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : null;
}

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



function validateClientBody(body) {
    const errors = [];
    const allowedFields = ["name", "phone", "village", "district", "address", "notes"];

    if (!isValidBody(body)) {
        return {
            valid: false,
            errors: ["Request body must be an object"]
        };
    }

    for (const key of Object.keys(body)) {
        if (!allowedFields.includes(key)) {
            errors.push("Unknown field: " + key);
        }
    }

    const { name, phone, village, district, address, notes } = body;

    if (typeof name !== "string" || name.trim().length === 0) {
        errors.push("Must provide a name");
    }

    const phoneCheck = validateAndCleanPhone(phone);

    if (!phoneCheck.valid) {
        errors.push(phoneCheck.error);
    }

    const optionalFields = [
        "village",
        "district",
        "address",
        "notes"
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

    if (errors.length > 0) {
        return {
            valid: false,
            errors
        };
    }

    const data = {
        name: name.trim(),
        phone: phoneCheck.value,
        village: cleanOptionalString(village),
        district: cleanOptionalString(district),
        address: cleanOptionalString(address),
        notes: cleanOptionalString(notes)
    };

    return {
        valid: true,
        data
    };
}

export function validateCreateClient(body) {
    const result = validateClientBody(body);

    if (!result.valid) {
        return {
            valid: false,
            errors: result.errors
        };
    }

    return {
        valid: true,
        data: result.data
    };
}


// export function validateUpdateClient(body) {

//     // TODO 1: Validate body structure
//     const errors = [];
//     const allowedFields = ["name", "phone", "village", "district", "address"];


//     if (!isValidBody(body)) {
//         return {
//             valid: false,
//             errors: ["Request body must be an object"]
//         };
//     }

//     // TODO 2: Reject unknown fields
//     for (const key of Object.keys(body)) {
//         if (!allowedFields.includes(key)) {
//             return {
//                  valid: false,
//                 errors: ["only known field required"]
//             };
//         }
//     }

//     // TODO 3: Reject empty request body
//     if (Object.keys(body).length === 0) {
//     return {
//         valid: false,
//         errors: ["Provide at least one field to update"]
//     };
// }

//     const updates = {};

//     // TODO 4: If name is provided,
//     //         validate and normalize it
//     const { name, phone, village, district, address } = body;

//     // if ((Object.keys(body).includes("name")) &&( typeof name !== "string" || name.trim().length === 0) ){
//     //     errors.push("Must provide a name");
//     // }
//     if (name !== undefined) {
//     // Validate name
//     if ( typeof name !== "string" || name.trim().length === 0){
//         updates.name  = name.trim();
//     }else{
//         errors.push("invalid name");
//         }
//     }

//     // TODO 5: If phone is provided,
//     //         validate and normalize it

//     // if(Object.keys.includes("phone")){
//     //      const phoneCheck = validateAndCleanPhone(phone);
//     //     if (!phoneCheck.valid) {
//     //     errors.push(phoneCheck.error);
//     // }
//     // }
//     if (phone !== undefined) {
//     const phoneCheck = validateAndCleanPhone(phone);

//     if (!phoneCheck.valid) {
//         errors.push(phoneCheck.error);
//     } else {
//         updates.phone = phoneCheck.value;
//     }
// }


   
//     const optionalFields = [
//         "village",
//         "district",
//         "address"
//     ];

//     for (const field of optionalFields) {
//         if (
//             body[field] !== undefined &&
//             body[field] !== null &&
//             typeof body[field] !== "string"
//         ) {
//             errors.push(field + " must be a string or null");
//         }
//     }
    

//     // TODO 6: Normalize supplied optional fields

//     // TODO 7: Return validated updates
//     if(errors.length > 0){
//         return {
//             valid: false,
//             errors
//         };
//     }else{
//         return {
//             valid: true,
//             data: updates
//         };
//     }

// }


export function validateUpdateClient(body) {

    const errors = [];
    const updates = {};

    const allowedFields = [
        "name",
        "phone",
        "village",
        "district",
        "address",
        "notes"
    ];

    // 1. Validate body structure
    if (!isValidBody(body)) {
        return {
            valid: false,
            errors: ["Request body must be an object"]
        };
    }

    // 2. Reject unknown fields
    for (const key of Object.keys(body)) {
        if (!allowedFields.includes(key)) {
            errors.push("Unknown field: " + key);
        }
    }

    // 3. Reject empty request body
    if (Object.keys(body).length === 0) {
        errors.push("Provide at least one field to update");
    }

    const { name, phone } = body;

    // 4. Validate and normalize name
    if (name !== undefined) {

        if (
            typeof name !== "string" ||
            name.trim().length === 0
        ) {
            errors.push("Name cannot be blank");
        } else {
            updates.name = name.trim();
        }
    }

    // 5. Validate and normalize phone
    if (phone !== undefined) {

        const phoneCheck = validateAndCleanPhone(phone);

        if (!phoneCheck.valid) {
            errors.push(phoneCheck.error);
        } else {
            updates.phone = phoneCheck.value;
        }
    }

    // 6. Validate and normalize optional fields
    const optionalFields = [
        "village",
        "district",
        "address",
        "notes"
    ];

    for (const field of optionalFields) {

        if (body[field] === undefined) {
            continue;
        }

        if (
            body[field] !== null &&
            typeof body[field] !== "string"
        ) {
            errors.push(field + " must be a string or null");
        } else {
            updates[field] = cleanOptionalString(body[field]);
        }
    }

    // 7. Return validation errors
    if (errors.length > 0) {
        return {
            valid: false,
            errors
        };
    }

    // 8. Return validated updates
    return {
        valid: true,
        data: updates
    };
}

export function parsePositiveId(rawId) {
   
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



export function validateListQuery(query) {

    const { search, page, limit } = query;
    const errors = [];
    const MAX_LIMIT = 100;

    // 1. Validate search type
    if (
        search !== undefined &&
        typeof search !== "string"
    ) {
        errors.push("Search must be a string");
    }

    // 2. Normalize search string
    const cleanedSearch =
        typeof search === "string"
            ? search.trim()
            : "";

    // 3. Parse page and limit
    const parsedPage =
        page !== undefined
            ? parsePositiveId(page)
            : 1;

    const parsedLimit =
        limit !== undefined
            ? parsePositiveId(limit)
            : 10;

    // 4. Validate page and limit
    if (!parsedPage) {
        errors.push("Page must be a positive integer");
    }

    if (!parsedLimit || parsedLimit > MAX_LIMIT) {
        errors.push("Limit must be between 1 and 100");
    }

    // Return errors before calculating offset
    if (errors.length > 0) {
        return {
            valid: false,
            errors
        };
    }

    // 5. Calculate pagination offset
    const offset = (parsedPage - 1) * parsedLimit;

    if (!Number.isSafeInteger(offset + parsedLimit)) {
        return {
            valid: false,
            errors: ["Pagination offset is too large"]
        };
    }

    // 6. Return validated query options
    return {
        valid: true,
        data: {
            search: cleanedSearch,
            page: parsedPage,
            limit: parsedLimit,
            offset: offset
        }
    };
}
