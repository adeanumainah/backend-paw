import pool from "../Config/db.js";

// Get all food recommendations (for admin)
export const getAllFoods = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = "", species = "", status = "all" } = req.query;
        const offset = (page - 1) * limit;
        
        let conditions = [];
        let values = [];
        
        // Search condition
        if (search) {
            values.push(`%${search}%`);
            conditions.push(`(brand_name ILIKE $${values.length} OR product_name ILIKE $${values.length} OR description ILIKE $${values.length})`);
        }
        
        // Species filter
        if (species && species !== "all") {
            values.push(species);
            conditions.push(`species = $${values.length}`);
        }
        
        // Status filter
        if (status !== "all") {
            values.push(status === "active");
            conditions.push(`is_active = $${values.length}`);
        }
        
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        
        // Get total count
        const totalResult = await pool.query(
            `SELECT COUNT(*) FROM food_recommendations ${whereClause}`,
            values
        );
        const total = parseInt(totalResult.rows[0].count);
        
        // Get paginated data
        values.push(limit, offset);
        const result = await pool.query(
            `
            SELECT f.*, u.username as author_name
            FROM food_recommendations f
            LEFT JOIN users u ON f.created_by = u.id
            ${whereClause}
            ORDER BY f.rating DESC, f.id DESC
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

// Get active recommendations for user dashboard
export const getActiveFoods = async (req, res) => {
    try {
        const { limit = 6, species = "all" } = req.query;
        
        let conditions = [`is_active = true`];
        let values = [];
        
        if (species && species !== "all") {
            values.push(species);
            conditions.push(`(species = $${values.length} OR species = 'both')`);
        }
        
        const whereClause = `WHERE ${conditions.join(" AND ")}`;
        
        values.push(Number(limit));
        const result = await pool.query(
            `
            SELECT id, brand_name, product_name, species, price_range, image_url, affiliate_link, rating, description
            FROM food_recommendations
            ${whereClause}
            ORDER BY rating DESC, id DESC
            LIMIT $${values.length}
            `,
            values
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

// Get single food recommendation
export const getFoodById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `
            SELECT f.*, u.username as author_name
            FROM food_recommendations f
            LEFT JOIN users u ON f.created_by = u.id
            WHERE f.id = $1
            `,
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Rekomendasi makanan tidak ditemukan" });
        }
        
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create food recommendation
export const createFood = async (req, res) => {
    try {
        const { 
            brand_name, product_name, species, life_stage, 
            price_range, image_url, affiliate_link, rating, description, is_active 
        } = req.body;
        const userId = req.user.id;
        
        if (!brand_name || !species) {
            return res.status(400).json({
                success: false,
                message: "Nama brand dan species wajib diisi"
            });
        }
        
        const result = await pool.query(
            `
            INSERT INTO food_recommendations 
            (brand_name, product_name, species, life_stage, price_range, image_url, affiliate_link, rating, description, is_active, created_by)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING *
            `,
            [
                brand_name, 
                product_name || null, 
                species, 
                life_stage || null,
                price_range || null,
                image_url || null,
                affiliate_link || null,
                rating || 0,
                description || null,
                is_active !== undefined ? is_active : true,
                userId
            ]
        );
        
        res.status(201).json({
            success: true,
            message: "Rekomendasi makanan berhasil ditambahkan",
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Update food recommendation
export const updateFood = async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            brand_name, product_name, species, life_stage, 
            price_range, image_url, affiliate_link, rating, description, is_active 
        } = req.body;
        
        const checkResult = await pool.query("SELECT * FROM food_recommendations WHERE id = $1", [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Rekomendasi makanan tidak ditemukan" });
        }
        
        const result = await pool.query(
            `
            UPDATE food_recommendations
            SET brand_name = COALESCE($1, brand_name),
                product_name = COALESCE($2, product_name),
                species = COALESCE($3, species),
                life_stage = COALESCE($4, life_stage),
                price_range = COALESCE($5, price_range),
                image_url = COALESCE($6, image_url),
                affiliate_link = COALESCE($7, affiliate_link),
                rating = COALESCE($8, rating),
                description = COALESCE($9, description),
                is_active = COALESCE($10, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $11
            RETURNING *
            `,
            [
                brand_name, product_name, species, life_stage, 
                price_range, image_url, affiliate_link, rating, description, is_active, id
            ]
        );
        
        res.json({
            success: true,
            message: "Rekomendasi makanan berhasil diupdate",
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete food recommendation
export const deleteFood = async (req, res) => {
    try {
        const { id } = req.params;
        
        const checkResult = await pool.query("SELECT * FROM food_recommendations WHERE id = $1", [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Rekomendasi makanan tidak ditemukan" });
        }
        
        await pool.query("DELETE FROM food_recommendations WHERE id = $1", [id]);
        
        res.json({
            success: true,
            message: "Rekomendasi makanan berhasil dihapus"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Toggle status
export const toggleFoodStatus = async (req, res) => {
    try {
        const { id } = req.params;
        
        const food = await pool.query("SELECT is_active FROM food_recommendations WHERE id = $1", [id]);
        if (food.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Rekomendasi makanan tidak ditemukan" });
        }
        
        const newStatus = !food.rows[0].is_active;
        const result = await pool.query(
            "UPDATE food_recommendations SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *",
            [newStatus, id]
        );
        
        res.json({
            success: true,
            message: `Rekomendasi makanan ${newStatus ? "diaktifkan" : "dinonaktifkan"}`,
            data: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};