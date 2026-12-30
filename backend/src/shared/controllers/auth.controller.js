const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/prisma');
const { sendOtpEmail } = require('../utils/mailer');
const otpStore = require('../utils/otpStore');
const {
  ROLES,
  normalizeRole,
  EMAIL_REGEX,
  OTP_REGEX,
  TAX_CODE_REGEX,
  BCRYPT_SALT_ROUNDS,
  OTP_EXPIRES_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
} = require('../constants');
const { maskEmail, generateOtpCode } = require('../utils/helpers');
const {
  validateFullName,
  validateEmailAddress,
  validatePasswordStrength,
} = require('../validators/auth.validator.js');

const signAccessToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('Thiếu biến môi trường JWT_SECRET.');
  }

  return jwt.sign(
    {
      id_nguoidung: Number(user.id_nguoidung),
      email: user.email,
      vai_tro: normalizeRole(user.vai_tro?.ten_vaitro || user.ten_vaitro || user.vai_tro),
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const formatUserResponse = (row) => {
  const tenVaitro = row.vai_tro?.ten_vaitro || row.ten_vaitro;
  const ncc = row.ho_so_ncc || null;
  return {
    id_nguoidung: Number(row.id_nguoidung),
    id_vaitro: Number(row.id_vaitro),
    ho_ten: row.ho_ten,
    email: row.email,
    sdt: row.sdt || null,
    avatar: row.avatar || null,
    ten_vaitro: tenVaitro,
    vai_tro: normalizeRole(tenVaitro),
    trang_thai_tk: row.trang_thai_tk,
    ho_so_ncc: ncc
      ? {
          id_ncc: Number(ncc.id_ncc),
          ten_doanh_nghiep: ncc.ten_doanh_nghiep,
          ma_so_thue: ncc.ma_so_thue,
          so_tai_khoan: ncc.so_tai_khoan,
          ty_le_chiet_khau: Number(ncc.ty_le_chiet_khau),
          trang_thai_duyet: ncc.trang_thai_duyet,
        }
      : null,
  };
};

const findRoleInDb = async (tx, targetRole) => {
  const roles = await tx.vai_tro.findMany();
  return roles.find((r) => normalizeRole(r.ten_vaitro) === targetRole) || null;
};

/**
 * POST /api/auth/register
 * Đăng ký tài khoản bằng Họ tên + Email + Mật khẩu mạnh (không yêu cầu SĐT), xác thực OTP qua Email.
 */
const register = async (req, res, next) => {
  try {
    const {
      ho_ten,
      email,
      mat_khau,
      xac_nhan_mat_khau,
      vai_tro = ROLES.USER,
      ten_doanh_nghiep = null,
      ma_so_thue = null,
      so_tai_khoan = null,
    } = req.body;

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const trimmedName = String(ho_ten || '').trim();
    const requestedRole = normalizeRole(vai_tro || ROLES.USER);

    const missingFields = [];
    if (!trimmedName) missingFields.push('Họ và tên');
    if (!normalizedEmail) missingFields.push('Email');
    if (!mat_khau) missingFields.push('Mật khẩu');

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Bạn đã nhập thiếu thông tin (${missingFields.join(', ')}). Vui lòng nhập đầy đủ và thử lại.`,
      });
    }

    const nameCheck = validateFullName(trimmedName, 'Họ và tên');
    if (!nameCheck.valid) {
      return res.status(400).json({
        success: false,
        message: `${nameCheck.message}. Vui lòng nhập lại.`,
      });
    }

    const emailCheck = validateEmailAddress(normalizedEmail, 'Email');
    if (!emailCheck.valid) {
      return res.status(400).json({
        success: false,
        message: `${emailCheck.message}. Vui lòng kiểm tra và nhập lại.`,
      });
    }

    const passwordCheck = validatePasswordStrength(mat_khau);
    if (!passwordCheck.valid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message,
      });
    }

    if (xac_nhan_mat_khau !== undefined && String(xac_nhan_mat_khau) !== String(mat_khau)) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.',
      });
    }

    if (![ROLES.USER, ROLES.VENDOR].includes(requestedRole)) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ được phép đăng ký với vai trò Khách hàng hoặc Nhà cung cấp.',
      });
    }

    const trimmedBizName = String(ten_doanh_nghiep || '').trim();
    const trimmedTaxCode = String(ma_so_thue || '').trim();
    const trimmedBankAcc = String(so_tai_khoan || '').trim();

    if (requestedRole === ROLES.VENDOR) {
      const missingVendor = [];
      if (!trimmedBizName) missingVendor.push('Tên doanh nghiệp');
      if (!trimmedTaxCode) missingVendor.push('Mã số thuế');
      if (!trimmedBankAcc) missingVendor.push('Số tài khoản ngân hàng');

      if (missingVendor.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Bạn đã nhập thiếu thông tin doanh nghiệp (${missingVendor.join(', ')}). Vui lòng nhập đầy đủ và thử lại.`,
        });
      }

      if (trimmedBizName.length < 2 || trimmedBizName.length > 150) {
        return res.status(400).json({
          success: false,
          message: 'Tên doanh nghiệp phải từ 2 đến 150 ký tự.',
        });
      }

      if (!TAX_CODE_REGEX.test(trimmedTaxCode)) {
        return res.status(400).json({
          success: false,
          message: 'Mã số thuế không hợp lệ (gồm 10 chữ số, hoặc 10 chữ số kèm "-XXX").',
        });
      }

      if (trimmedBankAcc.length < 6 || trimmedBankAcc.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Số tài khoản ngân hàng phải từ 6 đến 100 ký tự.',
        });
      }
    }

    const hashedPassword = await bcrypt.hash(String(mat_khau), BCRYPT_SALT_ROUNDS);
    const otp = generateOtpCode();

    const registeredUser = await prisma.$transaction(async (tx) => {
      const roleRow = await findRoleInDb(tx, requestedRole);
      if (!roleRow) {
        const err = new Error(
          `Không tìm thấy vai trò "${requestedRole}" trong bảng vai_tro. Hãy chạy lệnh "npm run seed" để khởi tạo dữ liệu vai trò.`
        );
        err.statusCode = 500;
        throw err;
      }

      const existing = await tx.nguoi_dung.findFirst({
        where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
        select: { id_nguoidung: true, trang_thai_tk: true },
      });

      if (requestedRole === ROLES.VENDOR) {
        const taxDup = await tx.ho_so_ncc.findFirst({
          where: {
            ma_so_thue: trimmedTaxCode,
            ...(existing ? { id_nguoidung: { not: existing.id_nguoidung } } : {}),
          },
          select: { id_ncc: true },
        });
        if (taxDup) {
          const err = new Error(
            'Thông tin của người đăng ký đã bị trùng (mã số thuế doanh nghiệp đã tồn tại). Vui lòng kiểm tra và nhập lại.'
          );
          err.statusCode = 409;
          throw err;
        }
      }

      let userRecord;
      if (existing) {
        if (String(existing.trang_thai_tk || '').toUpperCase() !== 'CHO_XAC_THUC') {
          const err = new Error(
            'Thông tin của người đăng ký đã bị trùng (email này đã được đăng ký trước đó). Vui lòng kiểm tra và nhập lại.'
          );
          err.statusCode = 409;
          throw err;
        }

        userRecord = await tx.nguoi_dung.update({
          where: { id_nguoidung: existing.id_nguoidung },
          data: {
            ho_ten: trimmedName,
            mat_khau: hashedPassword,
            id_vaitro: roleRow.id_vaitro,
            trang_thai_tk: 'CHO_XAC_THUC',
          },
        });
      } else {
        userRecord = await tx.nguoi_dung.create({
          data: {
            id_vaitro: roleRow.id_vaitro,
            ho_ten: trimmedName,
            email: normalizedEmail,
            mat_khau: hashedPassword,
            sdt: null,
            trang_thai_tk: 'CHO_XAC_THUC',
          },
        });
      }

      if (requestedRole === ROLES.VENDOR) {
        await tx.ho_so_ncc.upsert({
          where: { id_nguoidung: userRecord.id_nguoidung },
          create: {
            id_nguoidung: userRecord.id_nguoidung,
            ten_doanh_nghiep: trimmedBizName,
            ma_so_thue: trimmedTaxCode,
            so_tai_khoan: trimmedBankAcc,
            trang_thai_duyet: 'CHO_DUYET',
          },
          update: {
            ten_doanh_nghiep: trimmedBizName,
            ma_so_thue: trimmedTaxCode,
            so_tai_khoan: trimmedBankAcc,
            trang_thai_duyet: 'CHO_DUYET',
          },
        });
      }

      return {
        id_nguoidung: Number(userRecord.id_nguoidung),
        ho_ten: trimmedName,
        email: normalizedEmail,
        vai_tro: requestedRole,
      };
    });

    const otpRecord = otpStore.setOtp({
      email: registeredUser.email,
      purpose: 'REGISTER',
      otp,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
    });
    otpRecord.channel = 'EMAIL';

    await sendOtpEmail({
      to: registeredUser.email,
      fullName: registeredUser.ho_ten,
      otp,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
      purpose: 'REGISTER',
    });

    return res.status(201).json({
      success: true,
      message: `Đăng ký thành công. Mã OTP xác thực 6 chữ số đã được gửi tới email ${registeredUser.email}.`,
      data: {
        id_nguoidung: registeredUser.id_nguoidung,
        email: registeredUser.email,
        masked_email: maskEmail(registeredUser.email),
        vai_tro: registeredUser.vai_tro,
        otp_channel: 'EMAIL',
        otp_expires_minutes: OTP_EXPIRES_MINUTES,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/verify-otp
 */
const verifyOtp = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const otpInput = String(req.body.otp || '').trim();

    if (!normalizedEmail || !otpInput) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp email và mã OTP.',
      });
    }

    if (!OTP_REGEX.test(otpInput)) {
      return res.status(400).json({
        success: false,
        message: 'Mã OTP phải gồm đúng 6 chữ số.',
      });
    }

    const user = await prisma.nguoi_dung.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      include: { vai_tro: true, ho_so_ncc: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản với email này.',
      });
    }

    if (String(user.trang_thai_tk || '').toUpperCase() === 'HOAT_DONG') {
      return res.status(400).json({
        success: false,
        message: 'Tài khoản này đã được xác thực trước đó. Bạn có thể đăng nhập ngay.',
      });
    }

    const verification = otpStore.verifyAndConsumeOtp({
      email: normalizedEmail,
      purpose: 'REGISTER',
      otpInput,
    });

    if (!verification.valid) {
      const reasonMessages = {
        EXPIRED_OR_MISSING: 'Mã OTP không tồn tại hoặc đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.',
        EXPIRED: 'Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.',
        TOO_MANY_ATTEMPTS: 'Bạn đã nhập sai OTP quá số lần quy định. Vui lòng yêu cầu gửi lại mã mới.',
        INVALID: 'Mã OTP không chính xác.',
      };
      return res.status(400).json({
        success: false,
        message: reasonMessages[verification.reason] || 'Xác thực OTP thất bại.',
      });
    }

    await prisma.nguoi_dung.update({
      where: { id_nguoidung: user.id_nguoidung },
      data: { trang_thai_tk: 'HOAT_DONG' },
    });

    user.trang_thai_tk = 'HOAT_DONG';
    const token = signAccessToken(user);

    return res.status(200).json({
      success: true,
      message: 'Xác thực OTP thành công.',
      data: {
        token,
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/resend-otp
 */
const resendOtp = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp email hợp lệ.' });
    }

    const user = await prisma.nguoi_dung.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      select: { id_nguoidung: true, ho_ten: true, email: true, trang_thai_tk: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản với email này.',
      });
    }

    if (String(user.trang_thai_tk || '').toUpperCase() !== 'CHO_XAC_THUC') {
      return res.status(400).json({
        success: false,
        message: 'Tài khoản đã được xác thực. Vui lòng đăng nhập.',
      });
    }

    const waitSeconds = otpStore.getResendWaitSeconds({
      email: normalizedEmail,
      purpose: 'REGISTER',
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
    if (waitSeconds > 0) {
      return res.status(429).json({
        success: false,
        message: `Vui lòng chờ ${waitSeconds} giây trước khi yêu cầu gửi lại mã OTP qua Email.`,
      });
    }

    const otp = generateOtpCode();
    const record = otpStore.setOtp({
      email: user.email,
      purpose: 'REGISTER',
      otp,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
    });
    record.channel = 'EMAIL';

    await sendOtpEmail({
      to: user.email,
      fullName: user.ho_ten,
      otp,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
      purpose: 'REGISTER',
    });

    return res.status(200).json({
      success: true,
      message: `Mã OTP mới đã được gửi tới email ${user.email}. Vui lòng kiểm tra hộp thư.`,
      data: {
        otp_channel: 'EMAIL',
        masked_email: maskEmail(user.email),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.mat_khau || '');

    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ email và mật khẩu.',
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng email không hợp lệ.',
      });
    }

    const user = await prisma.nguoi_dung.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      include: { vai_tro: true, ho_so_ncc: true },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.mat_khau);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    const status = String(user.trang_thai_tk || '').toUpperCase();
    if (status === 'BI_KHOA') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.',
      });
    }

    if (status === 'CHO_XAC_THUC') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản chưa được xác thực OTP. Vui lòng xác thực email trước khi đăng nhập.',
        requireVerification: true,
        email: user.email,
      });
    }

    const token = signAccessToken(user);
    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công.',
      data: {
        token,
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};

/**
 * PUT /api/auth/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const trimmedName = String(req.body.ho_ten || '').trim();
    const nameCheck = validateFullName(trimmedName, 'Họ và tên');
    if (!nameCheck.valid) {
      return res.status(400).json({
        success: false,
        message: `${nameCheck.message}. Vui lòng nhập lại.`,
      });
    }

    const data = { ho_ten: trimmedName };
    if (req.body.avatar !== undefined) {
      data.avatar = req.body.avatar ? String(req.body.avatar).trim() : null;
    }

    const updated = await prisma.nguoi_dung.update({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
      data,
      include: { vai_tro: true, ho_so_ncc: true },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ cá nhân thành công.',
      data: { user: formatUserResponse(updated) },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const emailCheck = validateEmailAddress(normalizedEmail, 'Email');
    if (!emailCheck.valid) {
      return res.status(400).json({
        success: false,
        message: `${emailCheck.message}. Vui lòng kiểm tra và nhập lại.`,
      });
    }

    const user = await prisma.nguoi_dung.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      select: { id_nguoidung: true, ho_ten: true, email: true, trang_thai_tk: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản nào được đăng ký với email này.',
      });
    }

    if (String(user.trang_thai_tk || '').toUpperCase() === 'BI_KHOA') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản này đang bị khóa, không thể khôi phục mật khẩu.',
      });
    }

    const waitSeconds = otpStore.getResendWaitSeconds({
      email: normalizedEmail,
      purpose: 'RESET_PASSWORD',
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });
    if (waitSeconds > 0) {
      return res.status(429).json({
        success: false,
        message: `Vui lòng chờ ${waitSeconds} giây trước khi yêu cầu gửi lại mã OTP.`,
      });
    }

    const otp = generateOtpCode();
    otpStore.setOtp({
      email: user.email,
      purpose: 'RESET_PASSWORD',
      otp,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
    });

    await sendOtpEmail({
      to: user.email,
      fullName: user.ho_ten,
      otp,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
      purpose: 'RESET_PASSWORD',
    });

    return res.status(200).json({
      success: true,
      message: `Mã OTP khôi phục mật khẩu 6 chữ số đã được gửi tới email ${user.email}.`,
      data: {
        email: user.email,
        masked_email: maskEmail(user.email),
        otp_expires_minutes: OTP_EXPIRES_MINUTES,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/reset-password
 */
const resetPassword = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const otpInput = String(req.body.otp || '').trim();
    const newPassword = String(req.body.mat_khau_moi || '');
    const confirmNewPassword = req.body.xac_nhan_mat_khau_moi;

    if (!normalizedEmail || !otpInput || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ email, mã OTP và mật khẩu mới.',
      });
    }

    if (!OTP_REGEX.test(otpInput)) {
      return res.status(400).json({
        success: false,
        message: 'Mã OTP phải gồm đúng 6 chữ số.',
      });
    }

    const passwordCheck = validatePasswordStrength(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message,
      });
    }

    if (confirmNewPassword !== undefined && String(confirmNewPassword) !== newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu xác nhận không khớp.',
      });
    }

    const verification = otpStore.verifyAndConsumeOtp({
      email: normalizedEmail,
      purpose: 'RESET_PASSWORD',
      otpInput,
    });

    if (!verification.valid) {
      const reasonMessages = {
        EXPIRED_OR_MISSING: 'Mã OTP không tồn tại hoặc đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.',
        EXPIRED: 'Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.',
        TOO_MANY_ATTEMPTS: 'Bạn đã nhập sai OTP quá số lần quy định. Vui lòng yêu cầu gửi lại mã mới.',
        INVALID: 'Mã OTP không chính xác.',
      };
      return res.status(400).json({
        success: false,
        message: reasonMessages[verification.reason] || 'Mã OTP không hợp lệ hoặc đã hết hạn.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    const updated = await prisma.nguoi_dung.updateMany({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
      data: { mat_khau: hashedPassword },
    });

    if (updated.count === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/auth/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const oldPassword = String(req.body.mat_khau_cu || '');
    const newPassword = String(req.body.mat_khau_moi || '');
    const confirmNewPassword = req.body.xac_nhan_mat_khau_moi;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.',
      });
    }

    const passwordCheck = validatePasswordStrength(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({
        success: false,
        message: passwordCheck.message,
      });
    }

    if (confirmNewPassword !== undefined && String(confirmNewPassword) !== newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới xác nhận không khớp. Vui lòng kiểm tra lại.',
      });
    }

    if (oldPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới không được trùng với mật khẩu cũ.',
      });
    }

    const userId = BigInt(req.user.id_nguoidung);
    const user = await prisma.nguoi_dung.findUnique({
      where: { id_nguoidung: userId },
      select: { mat_khau: true },
    });

    const isMatch = await bcrypt.compare(oldPassword, user.mat_khau);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu cũ không chính xác.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await prisma.nguoi_dung.update({
      where: { id_nguoidung: userId },
      data: { mat_khau: hashedPassword },
    });

    return res.status(200).json({
      success: true,
      message: 'Đổi mật khẩu thành công.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  changePassword,
};
