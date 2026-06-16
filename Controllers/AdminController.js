import pool from "../Config/db.js";

export const getDashboard = async (req, res) => {
  try {
    const totalUsers = await pool.query(
      "SELECT COUNT(*) FROM users"
    );

    const totalPets = await pool.query(
      "SELECT COUNT(*) FROM pets"
    );

    const totalVaccinations =
      await pool.query(
        "SELECT COUNT(*) FROM vaccinations"
      );

    const totalMedicalRecords =
      await pool.query(
        "SELECT COUNT(*) FROM medical_records"
      );

    const totalSchedules =
      await pool.query(
        "SELECT COUNT(*) FROM schedules"
      );

    res.status(200).json({
      success: true,
      data: {
        totalUsers:
          totalUsers.rows[0].count,

        totalPets:
          totalPets.rows[0].count,

        totalVaccinations:
          totalVaccinations.rows[0].count,

        totalMedicalRecords:
          totalMedicalRecords.rows[0].count,

        totalSchedules:
          totalSchedules.rows[0].count,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// export const getAllUsers =
//   async (req, res) => {
//     try {

//       const {
//         search = "",
//       } = req.query;

//       const result =
//         await pool.query(
//           `
//           SELECT
//             id,
//             username,
//             email,
//             role,
//             created_at
//           FROM users
//           WHERE username ILIKE $1
//           ORDER BY id DESC
//           `,
//           [`%${search}%`]
//         );

//       res.status(200).json({
//         success: true,
//         data: result.rows,
//       });

//     } catch (error) {

//       res.status(500).json({
//         success: false,
//         message: error.message,
//       });

//     }
//   };

export const getAllUsers = async (req, res) => {
  try {
    const { search = "" } = req.query;

    const result = await pool.query(
      `
      SELECT 
        id, 
        username, 
        email, 
        role, 
        full_name, 
        phone, 
        address, 
        profile_picture,
        created_at
      FROM users 
      WHERE username ILIKE $1 OR email ILIKE $1
      ORDER BY id DESC
      `,
      [`%${search}%`]
    );

    res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const getAllPets = async (
  req,
  res
) => {
  try {

    const {
      page = 1,
      limit = 12,
      search = "",
      species,
    } = req.query;

    const offset =
      (page - 1) * limit;

    let conditions = [];
    let values = [];

    values.push(
      `%${search}%`
    );

    conditions.push(
      `p.name ILIKE $${values.length}`
    );

    if (species) {

      values.push(species);

      conditions.push(
        `p.species = $${values.length}`
      );
    }

    const whereClause =
      `WHERE ${conditions.join(
        " AND "
      )}`;

    values.push(limit);
    values.push(offset);

    const result =
      await pool.query(
        `
        SELECT
          p.*,
          u.username
        FROM pets p
        JOIN users u
          ON p.user_id = u.id

        ${whereClause}

        ORDER BY p.id DESC

        LIMIT $${values.length - 1}
        OFFSET $${values.length}
        `,
        values
      );

    const totalResult =
      await pool.query(
        `
        SELECT COUNT(*)
        FROM pets p
        ${whereClause}
        `,
        values.slice(
          0,
          values.length - 2
        )
      );

    res.status(200).json({
      success: true,

      data: result.rows,

      pagination: {
        total:
          Number(
            totalResult.rows[0]
              .count
          ),

        page: Number(page),

        limit: Number(limit),

        totalPages:
          Math.ceil(
            totalResult.rows[0]
              .count / limit
          ),
      },
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};


export const deleteUser = async (
  req,
  res
) => {
  try {
    const userId = req.params.id;

    await pool.query(
      `
      DELETE FROM users
      WHERE id = $1
      `,
      [userId]
    );

    res.status(200).json({
      success: true,
      message:
        "User berhasil dihapus",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const deletePetByAdmin =
  async (req, res) => {
    try {
      const petId = req.params.id;

      await pool.query(
        `
        DELETE FROM pets
        WHERE id = $1
        `,
        [petId]
      );

      res.status(200).json({
        success: true,
        message:
          "Pet berhasil dihapus",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  // ============= VACCINATIONS ADMIN =============
export const getAllVaccinations = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 6,
      search = "",
    } = req.query;

    const offset = (page - 1) * limit;
    let conditions = [];
    let values = [];

    values.push(`%${search}%`);
    conditions.push(`(v.vaccine_name ILIKE $${values.length} OR p.name ILIKE $${values.length})`);

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    values.push(Number(limit), Number(offset));

    const result = await pool.query(
      `
      SELECT 
        v.*,
        p.name AS pet_name,
        p.user_id,
        u.username AS owner_name
      FROM vaccinations v
      JOIN pets p ON v.pet_id = p.id
      JOIN users u ON p.user_id = u.id
      ${whereClause}
      ORDER BY v.id DESC
      LIMIT $${values.length - 1}
      OFFSET $${values.length}
      `,
      values
    );

    const totalResult = await pool.query(
      `
      SELECT COUNT(*)
      FROM vaccinations v
      JOIN pets p ON v.pet_id = p.id
      ${whereClause}
      `,
      values.slice(0, values.length - 2)
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total: Number(totalResult.rows[0].count),
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(totalResult.rows[0].count / limit)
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

// ============= MEDICAL RECORDS ADMIN =============
export const getAllMedicalRecords = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 6,
      search = "",
    } = req.query;

    const offset = (page - 1) * limit;
    let conditions = [];
    let values = [];

    values.push(`%${search}%`);
    conditions.push(`(m.diagnosis ILIKE $${values.length} OR p.name ILIKE $${values.length})`);

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    values.push(Number(limit), Number(offset));

    const result = await pool.query(
      `
      SELECT 
        m.*,
        p.name AS pet_name,
        p.user_id,
        u.username AS owner_name
      FROM medical_records m
      JOIN pets p ON m.pet_id = p.id
      JOIN users u ON p.user_id = u.id
      ${whereClause}
      ORDER BY m.id DESC
      LIMIT $${values.length - 1}
      OFFSET $${values.length}
      `,
      values
    );

    const totalResult = await pool.query(
      `
      SELECT COUNT(*)
      FROM medical_records m
      JOIN pets p ON m.pet_id = p.id
      ${whereClause}
      `,
      values.slice(0, values.length - 2)
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total: Number(totalResult.rows[0].count),
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(totalResult.rows[0].count / limit)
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

// ============= SCHEDULES ADMIN =============
export const getAllSchedules = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 6,
      search = "",
      status = "all",
    } = req.query;

    const offset = (page - 1) * limit;
    let conditions = [];
    let values = [];

    values.push(`%${search}%`);
    conditions.push(`(s.title ILIKE $${values.length} OR p.name ILIKE $${values.length})`);

    if (status !== "all") {
      values.push(status);
      conditions.push(`s.status = $${values.length}`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    values.push(Number(limit), Number(offset));

    const result = await pool.query(
      `
      SELECT 
        s.*,
        p.name AS pet_name,
        p.user_id,
        u.username AS owner_name,
        to_char(s.schedule_date, 'YYYY-MM-DD') as schedule_date_str
      FROM schedules s
      JOIN pets p ON s.pet_id = p.id
      JOIN users u ON p.user_id = u.id
      ${whereClause}
      ORDER BY s.schedule_date ASC, s.id DESC
      LIMIT $${values.length - 1}
      OFFSET $${values.length}
      `,
      values
    );

    const totalResult = await pool.query(
      `
      SELECT COUNT(*)
      FROM schedules s
      JOIN pets p ON s.pet_id = p.id
      ${whereClause}
      `,
      values.slice(0, values.length - 2)
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const data = result.rows.map(schedule => {
      const scheduleDate = new Date(schedule.schedule_date_str);
      const daysRemaining = Math.ceil((scheduleDate - today) / (1000 * 60 * 60 * 24));
      
      let finalStatus = schedule.status;
      if (schedule.status === "Pending" && scheduleDate < today) {
        finalStatus = "Overdue";
      }
      
      return { 
        ...schedule, 
        status: finalStatus, 
        daysRemaining,
        schedule_date: schedule.schedule_date_str
      };
    });

    res.status(200).json({
      success: true,
      data,
      pagination: {
        total: Number(totalResult.rows[0].count),
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(totalResult.rows[0].count / limit)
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

// ============= DELETE BY ADMIN =============
export const deleteVaccinationByAdmin = async (req, res) => {
  try {
    const vaccinationId = req.params.id;
    await pool.query("DELETE FROM vaccinations WHERE id = $1", [vaccinationId]);
    res.status(200).json({ success: true, message: "Vaksinasi berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMedicalRecordByAdmin = async (req, res) => {
  try {
    const recordId = req.params.id;
    await pool.query("DELETE FROM medical_records WHERE id = $1", [recordId]);
    res.status(200).json({ success: true, message: "Medical record berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteScheduleByAdmin = async (req, res) => {
  try {
    const scheduleId = req.params.id;
    await pool.query("DELETE FROM schedules WHERE id = $1", [scheduleId]);
    res.status(200).json({ success: true, message: "Schedule berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};