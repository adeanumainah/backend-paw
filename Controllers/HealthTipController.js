import pool from "../Config/db.js";

// Get all tips (for admin - with pagination & search)
export const getAllTips = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = "", status = "all" } = req.query;
        const offset = (page - 1) * limit;
        
        let conditions = [];
        let values = [];
        
        // Search condition
        if (search) {
            values.push(`%${search}%`);
            conditions.push(`(title ILIKE $${values.length} OR tip_content ILIKE $${values.length})`);
        }
        
        // Status filter
        if (status !== "all") {
            values.push(status === "active");
            conditions.push(`is_active = $${values.length}`);
        }
        
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        
        // Get total count
        const totalResult = await pool.query(
            `SELECT COUNT(*) FROM health_tips ${whereClause}`,
            values
        );
        const total = parseInt(totalResult.rows[0].count);
        
        // Get paginated data
        values.push(limit, offset);
        const result = await pool.query(
            `
            SELECT h.*, u.username as author_name
            FROM health_tips h
            LEFT JOIN users u ON h.created_by = u.id
            ${whereClause}
            ORDER BY h.priority ASC, h.id DESC
            LIMIT $${values.length - 1}
            OFFSET $${values.length}
            `,
            values
        );
        
        res.json({
            success: true,
            data: result.rows,
            pagination: {
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get active tips for user dashboard
export const getActiveTips = async (req, res) => {
    try {
        const { limit = 6 } = req.query;
        
        const result = await pool.query(
            `
            SELECT id, title, tip_content, icon, priority
            FROM health_tips
            WHERE is_active = true
            ORDER BY priority ASC, id DESC
            LIMIT $1
            `,
            [Number(limit)]
        );
        
        res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get single tip
export const getTipById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `
            SELECT h.*, u.username as author_name
            FROM health_tips h
            LEFT JOIN users u ON h.created_by = u.id
            WHERE h.id = $1
            `,
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Tip tidak ditemukan" });
        }
        
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create tip
export const createTip = async (req, res) => {
    try {
        const { title, tip_content, icon, priority, is_active } = req.body;
        const userId = req.user.id;
        
        if (!title || !tip_content) {
            return res.status(400).json({
                success: false,
                message: "Judul dan konten tips wajib diisi"
            });
        }
        
        const result = await pool.query(
            `
            INSERT INTO health_tips (title, tip_content, icon, priority, is_active, created_by)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
            `,
            [title, tip_content, icon || '🐾', priority || 1, is_active !== undefined ? is_active : true, userId]
        );
        
        res.status(201).json({
            success: true,
            message: "Tips kesehatan berhasil ditambahkan",
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Update tip
export const updateTip = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, tip_content, icon, priority, is_active } = req.body;
        
        const checkResult = await pool.query("SELECT * FROM health_tips WHERE id = $1", [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Tip tidak ditemukan" });
        }
        
        const result = await pool.query(
            `
            UPDATE health_tips
            SET title = COALESCE($1, title),
                tip_content = COALESCE($2, tip_content),
                icon = COALESCE($3, icon),
                priority = COALESCE($4, priority),
                is_active = COALESCE($5, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $6
            RETURNING *
            `,
            [title, tip_content, icon, priority, is_active, id]
        );
        
        res.json({
            success: true,
            message: "Tips kesehatan berhasil diupdate",
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete tip
export const deleteTip = async (req, res) => {
    try {
        const { id } = req.params;
        
        const checkResult = await pool.query("SELECT * FROM health_tips WHERE id = $1", [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Tip tidak ditemukan" });
        }
        
        await pool.query("DELETE FROM health_tips WHERE id = $1", [id]);
        
        res.json({
            success: true,
            message: "Tips kesehatan berhasil dihapus"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Toggle tip status (activate/deactivate)
export const toggleTipStatus = async (req, res) => {
    try {
        const { id } = req.params;
        
        const tip = await pool.query("SELECT is_active FROM health_tips WHERE id = $1", [id]);
        if (tip.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Tip tidak ditemukan" });
        }
        
        const newStatus = !tip.rows[0].is_active;
        const result = await pool.query(
            "UPDATE health_tips SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *",
            [newStatus, id]
        );
        
        res.json({
            success: true,
            message: `Tips ${newStatus ? "diaktifkan" : "dinonaktifkan"}`,
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};