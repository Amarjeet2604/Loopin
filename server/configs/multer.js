import multer from 'multer';

// Files are kept in memory and streamed straight to ImageKit.
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB (stories may contain video)
});

export default upload;
