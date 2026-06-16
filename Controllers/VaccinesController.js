import pool from "../Config/db.js";

export const createVaccine = async (req, res) => {
    try {
        const {
            pet_id,
            vaccine_name,
            doctor,
            vaccine_date,
            next_vaccine_date,
            notes,
        } = req.body;

        const userId = req.user.id;

        if (!pet_id || !vaccine_name || !vaccine_date) {
            return res.status(400).json({
                success: false,
                message: "Pet, nama vaksin, dan tanggal vaksin wajib diisi",
            });
        }

        const pet = await pool.query(
            "SELECT * FROM pets WHERE id = $1",
            [pet_id]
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

        const result = await pool.query(
            `
            INSERT INTO vaccinations
            (
                pet_id,
                vaccine_name,
                doctor,
                vaccine_date,
                next_vaccine_date,
                notes
            )
            VALUES
            ($1,$2,$3,$4,$5,$6)
            RETURNING *
            `,
            [
                pet_id,
                vaccine_name,
                doctor,
                vaccine_date,
                next_vaccine_date,
                notes,
            ]
        );

        res.status(201).json({
            success: true,
            message: "Vaksin berhasil ditambahkan",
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


export const updateVaccine = async (req, res) => {
    try {
        const vaccineId = req.params.id;

        const {
            vaccine_name,
            doctor,
            vaccine_date,
            next_vaccine_date,
            notes,
        } = req.body;

        const userId = req.user.id;

        const vaccine = await pool.query(
            `
            SELECT
                v.*,
                p.user_id
            FROM vaccinations v
            JOIN pets p
                ON v.pet_id = p.id
            WHERE v.id = $1
            `,
            [vaccineId]
        );

        if (vaccine.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data vaksin tidak ditemukan",
            });
        }

        if (vaccine.rows[0].user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Akses ditolak",
            });
        }

        const result = await pool.query(
            `
            UPDATE vaccinations
            SET
                vaccine_name = $1,
                doctor = $2,
                vaccine_date = $3,
                next_vaccine_date = $4,
                notes = $5
            WHERE id = $6
            RETURNING *
            `,
            [
                vaccine_name,
                doctor,
                vaccine_date,
                next_vaccine_date,
                notes,
                vaccineId,
            ]
        );

        res.status(200).json({
            success: true,
            message: "Vaksin berhasil diupdate",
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



export const getMyVaccines = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = 6;

    const search = req.query.search || "";
    const offset = (page - 1) * limit;

    const totalResult = await pool.query(
      `
      SELECT COUNT(*)
      FROM vaccinations v
      JOIN pets p
        ON v.pet_id = p.id
      WHERE p.user_id = $1
      AND LOWER(v.vaccine_name)
      LIKE LOWER($2)
      `,
      [userId, `%${search}%`]
    );

    const total = parseInt(totalResult.rows[0].count);

    const result = await pool.query(
      `
    

    SELECT
  v.id,
  v.pet_id,
  v.vaccine_name,
  v.doctor,

  TO_CHAR(
    v.vaccine_date,
    'YYYY-MM-DD'
  ) AS vaccine_date,

  TO_CHAR(
    v.next_vaccine_date,
    'YYYY-MM-DD'
  ) AS next_vaccine_date,

  v.notes,
  v.created_at,

  p.name AS pet_name
      FROM vaccinations v
      JOIN pets p
        ON v.pet_id = p.id
      WHERE p.user_id = $1
      AND LOWER(v.vaccine_name)
      LIKE LOWER($2)
      ORDER BY v.id DESC
      LIMIT $3
      OFFSET $4
      `,
      [
        userId,
        `%${search}%`,
        limit,
        offset
      ]
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const deleteVaccine = async (req, res) => {
    try {
        const vaccineId = req.params.id;

        const userId = req.user.id;

        const vaccine = await pool.query(
            `
            SELECT
                v.*,
                p.user_id
            FROM vaccinations v
            JOIN pets p
                ON v.pet_id = p.id
            WHERE v.id = $1
            `,
            [vaccineId]
        );

        if (vaccine.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data vaksin tidak ditemukan",
            });
        }

        if (vaccine.rows[0].user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "Akses ditolak",
            });
        }

        await pool.query(
            `
            DELETE FROM vaccinations
            WHERE id = $1
            `,
            [vaccineId]
        );

        res.status(200).json({
            success: true,
            message: "Vaksin berhasil dihapus",
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};