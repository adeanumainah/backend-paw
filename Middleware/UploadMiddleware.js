import multer from "multer";
import path from "path";
import fs from "fs";

const ensureDirectoryExists = (dir) => {
  const fullPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`Created directory: ${fullPath}`);
  }
};

// Konfigurasi untuk upload PETS
const petStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/pets";
    ensureDirectoryExists(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "pet-" + uniqueSuffix + ext);
  },
});

// Konfigurasi untuk upload PROFILE
const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/profiles";
    ensureDirectoryExists(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "profile-" + uniqueSuffix + ext);
  },
});

// Filter file type
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error("Hanya file gambar yang diperbolehkan (jpeg, jpg, png, gif, webp)"));
  }
};

// Upload middleware dengan error handling
const uploadPet = multer({
  storage: petStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: fileFilter,
});

const uploadProfile = multer({
  storage: profileStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: fileFilter,
});

// Export middleware dengan fungsi yang jelas
export const uploadPetPhoto = uploadPet.single('photo');
export const uploadProfilePicture = uploadProfile.single('profile_picture');

// Default export untuk kompatibilitas
const upload = {
  single: (fieldName) => {
    if (fieldName === "photo") {
      return uploadPet.single(fieldName);
    } else if (fieldName === "profile_picture") {
      return uploadProfile.single(fieldName);
    }
    return uploadPet.single(fieldName);
  },
};

export default upload;
