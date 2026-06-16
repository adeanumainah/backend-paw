import pool from "../Config/db.js";

export const createMedicalRecord = async (req, res) => {
  try {
    const { pet_id, diagnosis, treatment, notes, record_date } = req.body;

    const userId = req.user.id;

    if (!pet_id || !diagnosis || !record_date) {
      return res.status(400).json({
        success: false,
        message: "Pet, diagnosis, dan tanggal wajib diisi",
      });
    }

    const pet = await pool.query("SELECT * FROM pets WHERE id = $1", [pet_id]);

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
            INSERT INTO medical_records
            (
                pet_id,
                diagnosis,
                treatment,
                notes,
                record_date
            )
            VALUES
            ($1,$2,$3,$4,$5)
            RETURNING *
            `,
      [pet_id, diagnosis, treatment, notes, record_date],
    );

    res.status(201).json({
      success: true,
      message: "Medical record berhasil ditambahkan",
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

export const getMyMedicalRecords = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = 6;
    const search = req.query.search || "";
    const offset = (page - 1) * limit;

    // Hitung total data
    const totalResult = await pool.query(
      `
            SELECT COUNT(*)
            FROM medical_records m
            JOIN pets p ON m.pet_id = p.id
            WHERE p.user_id = $1
            AND (
                LOWER(m.diagnosis) LIKE LOWER($2)
                OR LOWER(m.treatment) LIKE LOWER($2)
                OR LOWER(p.name) LIKE LOWER($2)
            )
            `,
      [userId, `%${search}%`],
    );

    const total = parseInt(totalResult.rows[0].count);

    const result = await pool.query(
      `
  SELECT
      m.id,
      m.pet_id,
      m.diagnosis,
      m.treatment,
      m.notes,

      TO_CHAR(
          m.record_date,
          'YYYY-MM-DD'
      ) AS record_date,

      m.created_at,

      p.name AS pet_name,
      p.species AS pet_species

  FROM medical_records m
  JOIN pets p
      ON m.pet_id = p.id

  WHERE p.user_id = $1
  AND (
      LOWER(m.diagnosis) LIKE LOWER($2)
      OR LOWER(m.treatment) LIKE LOWER($2)
      OR LOWER(p.name) LIKE LOWER($2)
  )

  ORDER BY m.record_date DESC, m.id DESC

  LIMIT $3
  OFFSET $4
  `,
      [userId, `%${search}%`, limit, offset],
    );
    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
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

export const updateMedicalRecord = async (req, res) => {
  try {
    const medicalId = req.params.id;
    const { diagnosis, treatment, notes, record_date } = req.body;

    const userId = req.user.id;

    const medical = await pool.query(
      `
            SELECT
                m.*,
                p.user_id
            FROM medical_records m
            JOIN pets p ON m.pet_id = p.id
            WHERE m.id = $1
            `,
      [medicalId],
    );

    if (medical.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Medical record tidak ditemukan",
      });
    }

    if (medical.rows[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak",
      });
    }

    const result = await pool.query(
      `
            UPDATE medical_records
            SET
                diagnosis = $1,
                treatment = $2,
                notes = $3,
                record_date = $4,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $5
            RETURNING *
            `,
      [diagnosis, treatment, notes, record_date, medicalId],
    );

    res.status(200).json({
      success: true,
      message: "Medical record berhasil diupdate",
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

export const deleteMedicalRecord = async (req, res) => {
  try {
    const medicalId = req.params.id;
    const userId = req.user.id;

    const medical = await pool.query(
      `
            SELECT
                m.*,
                p.user_id
            FROM medical_records m
            JOIN pets p ON m.pet_id = p.id
            WHERE m.id = $1
            `,
      [medicalId],
    );

    if (medical.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Medical record tidak ditemukan",
      });
    }

    if (medical.rows[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak",
      });
    }

    await pool.query("DELETE FROM medical_records WHERE id = $1", [medicalId]);

    res.status(200).json({
      success: true,
      message: "Medical record berhasil dihapus",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
