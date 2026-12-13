export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^\+?[0-9]{7,15}$/;

export function validateEmailAddress(email) {
  const trimmed = email.trim();
  if (!trimmed) return "Email address is required.";
  if (!EMAIL_REGEX.test(trimmed) || trimmed.length > 254) {
    return "Please enter a valid email address.";
  }
  return "";
}

export function validateLoginFields({ email, password }) {
  const errors = {};
  const emailError = validateEmailAddress(email);
  if (emailError) errors.email = emailError;

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length > 128) {
    errors.password = "Password must be at most 128 characters.";
  }

  return errors;
}

export function validateRegistrationFields({
  fullName,
  email,
  phone,
  password,
  confirmPassword,
}) {
  const errors = {};
  const trimmedName = fullName.trim();
  const trimmedPhone = phone.trim();

  if (!trimmedName) {
    errors.fullName = "Full name is required.";
  } else if (trimmedName.length < 2 || trimmedName.length > 100) {
    errors.fullName = "Full name must be between 2 and 100 characters.";
  }

  const emailError = validateEmailAddress(email);
  if (emailError) errors.email = emailError;

  if (!trimmedPhone) {
    errors.phone = "Phone number is required.";
  } else if (!PHONE_REGEX.test(trimmedPhone)) {
    errors.phone = "Enter 7–15 digits (optional leading +).";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 8 || password.length > 128) {
    errors.password = "Password must be between 8 and 128 characters.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export const RESET_TOKEN_REGEX = /^[0-9a-f]{64}$/i;

export function validateResetPasswordFields({ password, confirmPassword }) {
  const errors = {};

  if (!password) {
    errors.password = "New password is required.";
  } else if (password.length < 8 || password.length > 128) {
    errors.password = "Password must be between 8 and 128 characters.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your new password.";
  } else if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}
