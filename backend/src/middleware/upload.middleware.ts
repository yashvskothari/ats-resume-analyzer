import multer from "multer";
import path from "path";
import type { NextFunction, Request, Response } from "express";

const storage = multer.memoryStorage();

const fileFilter: multer.Options["fileFilter"] = (
  _req,
  file,
  callback
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const allowedExtensions = [".pdf", ".docx"];

  const allowedMimeTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  // Browsers/OSes disagree on the MIME type of .docx (often octet-stream or
  // empty), so the extension is the gate here and the real check is the file
  // signature in `validateResumeSignature` below.
  const genericMimeTypes = [
    "application/octet-stream",
    "application/zip",
    "application/x-zip-compressed",
    "",
  ];

  if (
    allowedExtensions.includes(extension) &&
    (allowedMimeTypes.includes(file.mimetype) ||
      genericMimeTypes.includes(file.mimetype))
  ) {
    callback(null, true);
  } else {
    callback(
      new Error("Only PDF and DOCX resume files are allowed.")
    );
  }
};

export const uploadResume = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

/**
 * Verifies the uploaded bytes really are a PDF ("%PDF") or a DOCX (a ZIP
 * container, "PK\x03\x04"), so a renamed file is rejected early.
 */
export const validateResumeSignature = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const file = req.file;
  if (!file) return next();

  const ext = path.extname(file.originalname).toLowerCase();
  const head = file.buffer.subarray(0, 5);
  const isPdf = head.subarray(0, 4).toString("latin1") === "%PDF";
  const isZip = head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;

  if ((ext === ".pdf" && isPdf) || (ext === ".docx" && isZip)) return next();

  res.status(400).json({
    success: false,
    message: "The file content does not match its extension. Upload a valid PDF or DOCX.",
  });
};
