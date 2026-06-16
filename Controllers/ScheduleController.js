import pool from "../Config/db.js";

// Helper function untuk parse tanggal dengan aman
const parseDate = (dateString) => {
  if (!dateString) return null;
  // Parse YYYY-MM-DD ke Date object tanpa timezone offset
  const [year, month, day] = dateString.split('-');
  return new Date(Date.UTC(year, month - 1, day));
};

const formatDateForDB = (dateString) => {
  // Kirim langsung sebagai string YYYY-MM-DD, biarkan database yang handle
  return dateString;
};

export const createSchedule = async (req, res) => {
  try {
    const { pet_id, title, description, schedule_date, status, reminder_days } = req.body;

    const userId = req.user.id;

    if (!pet_id || !title || !schedule_date) {
      return res.status(400).json({
        success: false,
        message: "Pet, title, dan tanggal wajib diisi",
      });
    }

    // PERBAIKAN: Validasi tanggal dengan UTC
    const today = new Date();
    const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const scheduleDateUTC = parseDate(schedule_date);
    
    if (scheduleDateUTC < todayUTC) {
      return res.status(400).json({
        success: false,
        message: "Tanggal schedule tidak boleh di masa lalu",
      });
    }

    const allowedStatus = ["Pending", "Completed", "Cancelled"];
    if (status && !allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status tidak valid",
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

    // PERBAIKAN: Kirim schedule_date sebagai string langsung, tidak diubah
    const result = await pool.query(
      `
      INSERT INTO schedules
      (
        pet_id,
        title,
        description,
        schedule_date,
        status,
        reminder_days
      )
      VALUES
      ($1,$2,$3,$4::DATE,$5,$6)
      RETURNING *
      `,
      [
        pet_id,
        title,
        description || null,
        schedule_date, // Kirim langsung string YYYY-MM-DD
        status || "Pending",
        reminder_days || 1
      ]
    );

    res.status(201).json({
      success: true,
      message: "Schedule berhasil ditambahkan",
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

export const getMySchedules = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = 6;
    const search = req.query.search || "";
    const status = req.query.status || "all";
    const offset = (page - 1) * limit;

    let baseQuery = `
      FROM schedules s
      JOIN pets p ON s.pet_id = p.id
      WHERE p.user_id = $1
    `;
    let queryParams = [userId];
    let paramIndex = 2;

    if (search) {
      baseQuery += ` AND (LOWER(s.title) LIKE LOWER($${paramIndex}) OR LOWER(s.description) LIKE LOWER($${paramIndex}) OR LOWER(p.name) LIKE LOWER($${paramIndex}))`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (status !== "all") {
      baseQuery += ` AND s.status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    const totalResult = await pool.query(
      `SELECT COUNT(*) ${baseQuery}`,
      queryParams
    );
    const total = parseInt(totalResult.rows[0].count);

    const result = await pool.query(
      `
      SELECT
        s.*,
        p.name AS pet_name,
        p.species AS pet_species,
        to_char(s.schedule_date, 'YYYY-MM-DD') as schedule_date_str
      ${baseQuery}
      ORDER BY s.schedule_date ASC, s.id DESC
      LIMIT $${paramIndex}
      OFFSET $${paramIndex + 1}
      `,
      [...queryParams, limit, offset]
    );

    const today = new Date();
    const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));

    const data = result.rows.map((schedule) => {
      // PERBAIKAN: Gunakan schedule_date_str untuk mendapatkan tanggal dalam format YYYY-MM-DD
      const scheduleDateUTC = parseDate(schedule.schedule_date_str);
      const daysRemaining = scheduleDateUTC ? Math.ceil((scheduleDateUTC - todayUTC) / (1000 * 60 * 60 * 24)) : null;
      
      let finalStatus = schedule.status;
      if (schedule.status === "Pending" && scheduleDateUTC && scheduleDateUTC < todayUTC) {
        finalStatus = "Overdue";
      }
      
      return { 
        ...schedule, 
        status: finalStatus, 
        daysRemaining,
        schedule_date: schedule.schedule_date_str // Kirim sebagai string YYYY-MM-DD
      };
    });

    res.status(200).json({
      success: true,
      data,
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

export const updateSchedule = async (req, res) => {
  try {
    const scheduleId = req.params.id;
    const { title, description, schedule_date, status, reminder_days } = req.body;
    const userId = req.user.id;

    const allowedStatus = ["Pending", "Completed", "Cancelled"];
    if (status && !allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status tidak valid",
      });
    }

    const schedule = await pool.query(
      `
      SELECT s.*, p.user_id
      FROM schedules s
      JOIN pets p ON s.pet_id = p.id
      WHERE s.id = $1
      `,
      [scheduleId]
    );

    if (schedule.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Schedule tidak ditemukan",
      });
    }

    if (schedule.rows[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak",
      });
    }

    // Validasi tanggal jika ada perubahan
    if (status !== "Completed" && schedule_date) {
      const todayUTC = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
      const scheduleDateUTC = parseDate(schedule_date);
      
      if (scheduleDateUTC < todayUTC) {
        return res.status(400).json({
          success: false,
          message: "Tanggal schedule tidak boleh di masa lalu",
        });
      }
    }

    const result = await pool.query(
      `
      UPDATE schedules
      SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        schedule_date = COALESCE($3::DATE, schedule_date),
        status = COALESCE($4, status),
        reminder_days = COALESCE($5, reminder_days)
      WHERE id = $6
      RETURNING *
      `,
      [
        title,
        description,
        schedule_date,
        status,
        reminder_days,
        scheduleId,
      ]
    );

    res.status(200).json({
      success: true,
      message: "Schedule berhasil diupdate",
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

export const getUpcomingSchedules = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    const result = await pool.query(
      `
      SELECT
        s.*,
        p.name AS pet_name,
        p.species AS pet_species,
        to_char(s.schedule_date, 'YYYY-MM-DD') as schedule_date_str
      FROM schedules s
      JOIN pets p ON s.pet_id = p.id
      WHERE p.user_id = $1
      AND s.status = 'Pending'
      AND s.schedule_date >= CURRENT_DATE
      ORDER BY s.schedule_date ASC
      LIMIT $2
      `,
      [userId, limit]
    );

    const todayUTC = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
    
    const data = result.rows.map(schedule => {
      const scheduleDateUTC = parseDate(schedule.schedule_date_str);
      const daysRemaining = scheduleDateUTC ? Math.ceil((scheduleDateUTC - todayUTC) / (1000 * 60 * 60 * 24)) : null;
      return { 
        ...schedule, 
        daysRemaining,
        schedule_date: schedule.schedule_date_str
      };
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteSchedule = async (req, res) => {
  try {
    const scheduleId = req.params.id;
    const userId = req.user.id;

    const schedule = await pool.query(
      `
      SELECT s.*, p.user_id
      FROM schedules s
      JOIN pets p ON s.pet_id = p.id
      WHERE s.id = $1
      `,
      [scheduleId]
    );

    if (schedule.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Schedule tidak ditemukan",
      });
    }

    if (schedule.rows[0].user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak",
      });
    }

    await pool.query("DELETE FROM schedules WHERE id = $1", [scheduleId]);

    res.status(200).json({
      success: true,
      message: "Schedule berhasil dihapus",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

