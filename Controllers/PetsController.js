import pool from "../Config/db.js";

export const createPet = async (req, res) => {
    try {
        const {
            name,
            species,
            breed,
            gender,
            age,
            weight,
        } = req.body;

        const userId = req.user.id;

        if (!name || !species) {
            return res.status(400).json({
                success: false,
                message: "Name dan species wajib diisi",
            });
        }

        const photo = req.file ? req.file.filename : null;

        const result = await pool.query(
            `
            INSERT INTO pets
            (
                user_id,
                name,
                species,
                breed,
                gender,
                age,
                weight,
                photo
            )
            VALUES
            ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING *
            `,
            [
                userId,
                name,
                species,
                breed,
                gender,
                age || null,
                weight || null,
                photo
            ]
        );

        res.status(201).json({
            success: true,
            message: "Pet berhasil ditambahkan",
            data: result.rows[0],
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getMyPets = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            page = 1,
            limit = 12,
            search = "",
            species,
        } = req.query;

        const offset = (page - 1) * limit;

        let conditions = [`user_id = $1`, `name ILIKE $2`];
        let values = [userId, `%${search}%`];

        if (species) {
            values.push(species);
            conditions.push(`species = $${values.length}`);
        }

        const whereClause = `WHERE ${conditions.join(" AND ")}`;

        const result = await pool.query(
            `
            SELECT *
            FROM pets
            ${whereClause}
            ORDER BY id DESC
            LIMIT $${values.length + 1}
            OFFSET $${values.length + 2}
            `,
            [...values, Number(limit), Number(offset)]
        );

        const totalResult = await pool.query(
            `
            SELECT COUNT(*)
            FROM pets
            ${whereClause}
            `,
            values
        );

        res.status(200).json({
            success: true,
            data: result.rows,
            pagination: {
                total: Number(totalResult.rows[0].count),
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(totalResult.rows[0].count / limit),
            },
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updatePet = async (req, res) => {
    try {
        const petId = req.params.id;
        const userId = req.user.id;
        const {
            name,
            species,
            breed,
            gender,
            age,
            weight,
        } = req.body;

        const pet = await pool.query(
            "SELECT * FROM pets WHERE id = $1",
            [petId]
        );

        if (pet.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pet tidak ditemukan",
            });
        }

        if (pet.rows[0].user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Akses ditolak",
            });
        }

        // Proses update dengan photo jika ada
        let photo = pet.rows[0].photo;
        if (req.file) {
            photo = req.file.filename;
        }

        const result = await pool.query(
            `
            UPDATE pets
            SET
                name = $1,
                species = $2,
                breed = $3,
                gender = $4,
                age = $5,
                weight = $6,
                photo = $7,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *
            `,
            [
                name,
                species,
                breed,
                gender,
                age || null,
                weight || null,
                photo,
                petId,
            ]
        );

        res.status(200).json({
            success: true,
            message: "Pet berhasil diupdate",
            data: result.rows[0],
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const deletePet = async (req, res) => {
    try {
        const petId = req.params.id;
        const userId = req.user.id;

        const pet = await pool.query(
            "SELECT * FROM pets WHERE id = $1",
            [petId]
        );

        if (pet.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pet tidak ditemukan",
            });
        }

        if (pet.rows[0].user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Akses ditolak",
            });
        }

        await pool.query(
            "DELETE FROM pets WHERE id = $1",
            [petId]
        );

        res.status(200).json({
            success: true,
            message: "Pet berhasil dihapus",
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

