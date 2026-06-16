import pool from "../Config/db.js";

// Get all articles (for admin - with pagination & search)
export const getAllArticles = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = "", category = "" } = req.query;
        const offset = (page - 1) * limit;
        
        let conditions = [];
        let values = [];
        
        // Search condition
        if (search) {
            values.push(`%${search}%`);
            conditions.push(`(title ILIKE $${values.length} OR summary ILIKE $${values.length})`);
        }
        
        // Category filter
        if (category && category !== "all") {
            values.push(category);
            conditions.push(`category = $${values.length}`);
        }
        
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        
        // Get total count
        const totalResult = await pool.query(
            `SELECT COUNT(*) FROM articles ${whereClause}`,
            values
        );
        const total = parseInt(totalResult.rows[0].count);
        
        // Get paginated data
        values.push(limit, offset);
        const result = await pool.query(
            `
            SELECT a.*, u.username as author_name
            FROM articles a
            LEFT JOIN users u ON a.created_by = u.id
            ${whereClause}
            ORDER BY a.published_at DESC, a.id DESC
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

// Get published articles for user dashboard
export const getPublishedArticles = async (req, res) => {
    try {
        const { limit = 6, category = "" } = req.query;
        
        let conditions = [`is_published = true`];
        let values = [];
        
        if (category && category !== "all") {
            values.push(category);
            conditions.push(`category = $${values.length}`);
        }
        
        const whereClause = `WHERE ${conditions.join(" AND ")}`;
        
        const result = await pool.query(
            `
            SELECT id, title, summary, external_link, image_url, category, published_at
            FROM articles
            ${whereClause}
            ORDER BY published_at DESC
            LIMIT $${values.length + 1}
            `,
            [...values, Number(limit)]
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

// Get single article
export const getArticleById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `
            SELECT a.*, u.username as author_name
            FROM articles a
            LEFT JOIN users u ON a.created_by = u.id
            WHERE a.id = $1
            `,
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Artikel tidak ditemukan" });
        }
        
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create article
export const createArticle = async (req, res) => {
    try {
        const { title, summary, external_link, image_url, category, published_at } = req.body;
        const userId = req.user.id;
        
        if (!title || !external_link || !category) {
            return res.status(400).json({
                success: false,
                message: "Judul, link, dan kategori wajib diisi"
            });
        }
        
        const result = await pool.query(
            `
            INSERT INTO articles (title, summary, external_link, image_url, category, published_at, created_by)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
            `,
            [title, summary || null, external_link, image_url || null, category, published_at || new Date(), userId]
        );
        
        res.status(201).json({
            success: true,
            message: "Artikel berhasil ditambahkan",
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Update article
export const updateArticle = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, summary, external_link, image_url, category, is_published, published_at } = req.body;
        
        const checkResult = await pool.query("SELECT * FROM articles WHERE id = $1", [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Artikel tidak ditemukan" });
        }
        
        const result = await pool.query(
            `
            UPDATE articles
            SET title = COALESCE($1, title),
                summary = COALESCE($2, summary),
                external_link = COALESCE($3, external_link),
                image_url = COALESCE($4, image_url),
                category = COALESCE($5, category),
                is_published = COALESCE($6, is_published),
                published_at = COALESCE($7, published_at),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *
            `,
            [title, summary, external_link, image_url, category, is_published, published_at, id]
        );
        
        res.json({
            success: true,
            message: "Artikel berhasil diupdate",
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete article
export const deleteArticle = async (req, res) => {
    try {
        const { id } = req.params;
        
        const checkResult = await pool.query("SELECT * FROM articles WHERE id = $1", [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Artikel tidak ditemukan" });
        }
        
        await pool.query("DELETE FROM articles WHERE id = $1", [id]);
        
        res.json({
            success: true,
            message: "Artikel berhasil dihapus"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get categories list
export const getCategories = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT DISTINCT category FROM articles ORDER BY category"
        );
        res.json({
            success: true,
            data: result.rows.map(r => r.category)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};