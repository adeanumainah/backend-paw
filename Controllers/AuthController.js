
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../Config/db.js";
import fs from "fs";
import path from "path";

export const register = async (req, res) => {
    try {
        const { 
            username, 
            email, 
            password,
            full_name,
            phone,
            address 
        } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Username, email, dan password wajib diisi",
            });
        }

        const existingUser = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Email sudah digunakan",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await pool.query(
            `INSERT INTO users
            (username, email, password, role, full_name, phone, address)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, username, email, role, full_name, phone, address`,
            [username, email, hashedPassword, "user", full_name || null, phone || null, address || null]
        );

        res.status(201).json({
            success: true,
            message: "Register berhasil",
            data: newUser.rows[0],
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Email tidak ditemukan",
            });
        }

        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(401).json({
                success: false,
                message: "Password salah",
            });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
        });

        res.status(200).json({
            success: true,
            message: "Login berhasil",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                full_name: user.full_name,
                phone: user.phone,
                address: user.address,
                profile_picture: user.profile_picture,
            },
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

export const profile = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, username, email, role, full_name, phone, address, profile_picture, created_at
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            data: result.rows[0],
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Fungsi untuk menghapus file lama
const deleteOldFile = (filePath) => {
    if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};

export const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { full_name, phone, address, username } = req.body;
        
        console.log("Received update request for user:", userId);
        console.log("Body:", req.body);
        console.log("File:", req.file);
        
        // Ambil data user lama untuk cek foto lama
        const oldUser = await pool.query(
            "SELECT profile_picture FROM users WHERE id = $1",
            [userId]
        );

        if (oldUser.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User tidak ditemukan",
            });
        }

        let profile_picture = null;
        
        // Handle upload profile picture
        if (req.file) {
            profile_picture = req.file.filename;
            console.log("New profile picture:", profile_picture);
            
            // Hapus foto lama jika ada
            if (oldUser.rows[0].profile_picture) {
                const oldFilePath = path.join(process.cwd(), "uploads/profiles", oldUser.rows[0].profile_picture);
                if (fs.existsSync(oldFilePath)) {
                    fs.unlinkSync(oldFilePath);
                    console.log("Deleted old file:", oldFilePath);
                }
            }
        }

        // Build update query dynamically
        let updateFields = [];
        let queryParams = [];
        let paramIndex = 1;

        if (full_name !== undefined) {
            updateFields.push(`full_name = $${paramIndex++}`);
            queryParams.push(full_name || null);
        }
        if (phone !== undefined) {
            updateFields.push(`phone = $${paramIndex++}`);
            queryParams.push(phone || null);
        }
        if (address !== undefined) {
            updateFields.push(`address = $${paramIndex++}`);
            queryParams.push(address || null);
        }
        if (username !== undefined) {
            updateFields.push(`username = $${paramIndex++}`);
            queryParams.push(username || null);
        }
        if (profile_picture !== null) {
            updateFields.push(`profile_picture = $${paramIndex++}`);
            queryParams.push(profile_picture);
        }

        updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
        queryParams.push(userId);

        if (updateFields.length === 1) {
            return res.status(400).json({
                success: false,
                message: "Tidak ada data yang diupdate",
            });
        }

        const query = `
            UPDATE users 
            SET ${updateFields.join(", ")}
            WHERE id = $${paramIndex}
            RETURNING id, username, email, role, full_name, phone, address, profile_picture
        `;

        console.log("Query:", query);
        console.log("Params:", queryParams);

        const result = await pool.query(query, queryParams);

        res.status(200).json({
            success: true,
            message: "Profile berhasil diupdate",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error in updateProfile:", error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const logout = async (req, res) => {
    res.clearCookie("token");
    res.status(200).json({
        success: true,
        message: "Logout berhasil",
    });
};